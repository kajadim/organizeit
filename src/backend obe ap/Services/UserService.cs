using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;
using backend_obe_ap.Helpers;

namespace backend_obe_ap.Services
{
    public class UserService
    {
        private readonly MongoClient _client;
        private readonly IMongoDatabase _db;
        private readonly IMongoCollection<User> _users;
        private readonly TicketTypeService _ticketTypeService;
        private readonly ResourceReservationService _resourceReservationService;
        private readonly ResourceService _resourceService; 
        private readonly NotificationService _notificationService;

        private readonly TicketInstanceService _ticketInstanceService;
        private readonly EventService _eventService;
        private readonly IEmailService _emailService;

        private readonly IOptions<TicketLinkSettings> _ticketLinkOptions;

        public UserService(IOptions<MongoDbSettings> settings, TicketTypeService ticketTypeService, ResourceReservationService resourceReservationService,  ResourceService resourceService, NotificationService notificationService, TicketInstanceService ticketInstanceService,  EventService eventService,IEmailService emailService, IOptions<TicketLinkSettings> ticketLinkOptions)
        {
            _client = new MongoClient(settings.Value.ConnectionString);
            _db = _client.GetDatabase(settings.Value.DatabaseName);
            _users = _db.GetCollection<User>(settings.Value.UsersCollectionName);
            _ticketTypeService = ticketTypeService;
            _resourceReservationService = resourceReservationService;
            _notificationService = notificationService;
            _resourceService = resourceService;
            _ticketInstanceService = ticketInstanceService;
            _eventService = eventService;
            _emailService = emailService;
            _ticketLinkOptions = ticketLinkOptions;
        }

        public async Task<UserDto> GetById(string id)
        {
            var user = await _users.Find(u => u.Id == id).FirstOrDefaultAsync();
            if (user == null) return null;

            return new UserDto
            {
                Id = id,
                Name = user.Name,
                Surname = user.Surname,
                Email = user.Email,
                Balance = user.Balance,
                UserTicket = user.UserTicket
            };
        }

        public async Task<List<UserDto>> GetAll()
        {
            var allUsers = await _users.Find(_ => true).ToListAsync();


            var dtos = allUsers
                .Select(u => new UserDto
                {
                    Id = u.Id,
                    Name = u.Name,
                    Surname = u.Surname,
                    Email = u.Email,
                    Balance = u.Balance,
                    UserTicket = u.UserTicket
                })
                .ToList();

            return dtos;
        }

        public async Task<long> CountUsersOnFreeEvent(string eventId)
        {
            
            var elemMatch = Builders<UserTicket>.Filter.And(
                Builders<UserTicket>.Filter.Eq(ut => ut.EventId, eventId),
                Builders<UserTicket>.Filter.Size(ut => ut.UserTicketSelection, 0)
            );

            var userFilter = Builders<User>.Filter.ElemMatch(u => u.UserTicket, elemMatch);

            
            return await _users.CountDocumentsAsync(userFilter);
        }

        public async Task<int> CountUserReservationsForReservationId(string reservationId)
        {
            
            var filter = Builders<User>.Filter.ElemMatch(
                u => u.UserTicket,
                Builders<UserTicket>.Filter.ElemMatch(
                    t => t.UserResourceSelection,
                    r => r.ResourceReservationId == reservationId
                )
            );

            var users = await _users.Find(filter).ToListAsync();

            int total = 0;

            foreach (var user in users)
            {
                foreach (var ticket in user.UserTicket ?? new List<UserTicket>())
                {
                    foreach (var res in ticket.UserResourceSelection ?? new List<UserResource>())
                    {
                        if (res.ResourceReservationId == reservationId)
                            total += res.AmountReserved;
                    }
                }
            }

            return total;
        }

        private async Task<decimal> CalculateTotalCost(TicketPurchaseDto dto)
        {
            decimal totalCost = 0m;

            if (dto.UserTicketSelection != null)
            {
                foreach (var sel in dto.UserTicketSelection)
                {
                    var tt = await _ticketTypeService.GetById(sel.TicketTypeId);
                    if (tt == null)
                        throw new Exception("Invalid ticket type.");

                    totalCost += tt.Price * sel.AmountReserved;
                }
            }

            if (dto.UserResourceSelection != null)
            {
                foreach (var sel in dto.UserResourceSelection)
                {
                    var rr = await _resourceReservationService.GetById(sel.ResourceReservationId);
                    if (rr == null)
                        throw new Exception("Invalid resource reservation.");

                    totalCost += rr.Price * sel.AmountReserved;
                }
            }

            return totalCost;
        }

        public async Task<bool> BuyTicket(TicketPurchaseDto dto)
        {
            var userTotal = await _users.Find(u => u.Id == dto.UserId).FirstOrDefaultAsync();
            if (userTotal == null)
                return false;

            var totalCost = await CalculateTotalCost(dto);

            if (userTotal.Balance < totalCost)
            {
                Console.WriteLine("[BuyTicket] ERROR: Insufficient balance.");
                return false;
            }

            var evt = await _eventService.GetById(dto.EventId);
            var eventName = evt?.Name ?? "(Event)";

            using var session = await _client.StartSessionAsync();
            session.StartTransaction();

            var instancesToInsert = new List<TicketInstance>();
            var emailAttachments = new List<EmailAttachment>();

            try
            {
                // učitaj korisnika
                var user = await _users.Find(session, u => u.Id == dto.UserId).FirstOrDefaultAsync();
                if (user == null)
                {
                    await session.AbortTransactionAsync();
                    return false;
                }

                // vidi postoji li već tiket za taj event
                var tickets = user.UserTicket ?? new List<UserTicket>();
                var existing = tickets.FirstOrDefault(t => t.EventId == dto.EventId);

                bool ok;
                if (existing == null)
                {
                    ok = await CreateTicketInternal(session, user, dto, eventName, instancesToInsert, emailAttachments);
                }
                else
                {
                    ok = await TopUpTicketInternal(session, user, existing, dto, eventName, instancesToInsert, emailAttachments);
                }

                if (!ok)
                {
                    await session.AbortTransactionAsync();
                    return false;
                }

                // Ako ima karata (ne samo resursi), upiši TicketInstance dokumenta u transakciji
                if (instancesToInsert.Count > 0)
                {
                    await _ticketInstanceService.InsertManyTrans(session, instancesToInsert);
                }

                await session.CommitTransactionAsync();


                if (instancesToInsert.Count > 0)
                {
                    var subject = $"Your tickets for {eventName}";
                    var body = $"Hi,\n\n" +
                               $"Thank you for your purchase. Attached are your tickets for \"{eventName}\".\n" +
                               $"Each PDF contains a unique QR code. Please have it ready at the entrance.\n\n" +
                               $"Best regards,\nOrganizeIt Team";

                    try
                    {
                        await _emailService.SendEmailAsync(user.Email, subject, body, emailAttachments);
                    }
                    catch (Exception mailEx)
                    {
                        // Kupovina je uspešna; loguj ali nemoj rušiti tok
                        Console.WriteLine($"[BuyTicket][MAIL] WARN: {mailEx.Message}");
                    }
                }

                return true;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[BuyTicket] ERROR: {ex.GetType().Name}: {ex.Message}");
                await session.AbortTransactionAsync();
                return false;
            }
        }

        // Prvi put: uvek kreira novi UserTicket, čak i ako su liste prazne
        private async Task<bool> CreateTicketInternal(IClientSessionHandle session, User user, TicketPurchaseDto dto, string eventName, List<TicketInstance> instancesToInsert,List<EmailAttachment> emailAttachments)
        {
            // priprema novog tiketa
            var newTicket = new UserTicket
            {
                Id = ObjectId.GenerateNewId().ToString(),
                UserId = user.Id,
                EventId = dto.EventId,
                UserTicketSelection = new List<UserTicketType>(),
                UserResourceSelection = new List<UserResource>()
            };

            // validacija + rezervacije (karte i resursi) i obračun cene
            var totalCost = await ValidateAndReserveAsync(
        session, dto, newTicket, eventName, instancesToInsert, emailAttachments);

            // oduzima balans
            user.Balance -= totalCost;

            // push novog tiketa i update balansa
            var update = Builders<User>.Update.Set(u => u.Balance, user.Balance).Push(u => u.UserTicket, newTicket);

            var res = await _users.UpdateOneAsync(session, u => u.Id == user.Id, update);

            return res.ModifiedCount > 0;
        }

        // Sledeći put: merge-uje iz DTO u postojeći tiket
        private async Task<bool> TopUpTicketInternal(IClientSessionHandle session, User user, UserTicket existing, TicketPurchaseDto dto, string eventName, List<TicketInstance> instancesToInsert,List<EmailAttachment> emailAttachments)
        {
            // validacija + rezervacije (karte i resursi) i obračun cene
            var totalCost = await ValidateAndReserveAsync(session, dto, existing, eventName, instancesToInsert, emailAttachments);

            // oduzima balans
            user.Balance -= totalCost;

            // zamenjujem celu listu UserTicket, gde je `existing` već izmenjen
            var tickets = user.UserTicket;
            var idx = tickets.FindIndex(t => t.EventId == dto.EventId);
            tickets[idx] = existing;

            var update = Builders<User>.Update.Set(u => u.Balance, user.Balance).Set(u => u.UserTicket, tickets);

            var res = await _users.UpdateOneAsync(session, u => u.Id == user.Id, update);

            return res.ModifiedCount > 0;
        }

        // Zajednička logika: validacija, increment karata i resursa, merge u tiket, vraća totalCost
        private async Task<decimal> ValidateAndReserveAsync(IClientSessionHandle session, TicketPurchaseDto dto, UserTicket ticket, string eventName, List<TicketInstance> instancesToInsert,List<EmailAttachment> emailAttachments)
        {
            decimal totalCost = 0m;

            // karte
            if (dto.UserTicketSelection != null)
            {
                foreach (var sel in dto.UserTicketSelection)
                {
                    var tt = await _ticketTypeService.GetByIdTrans(session, sel.TicketTypeId);
                    if (tt == null || tt.Sold + sel.AmountReserved > tt.Quantity)
                        throw new Exception("Sold out tickets.");

                    // rezervisanje u bazi
                    var ok = await _ticketTypeService.TryIncrementSold(session, sel.TicketTypeId, sel.AmountReserved);
                    if (!ok) throw new Exception("Error increment Ticket Types.");

                    totalCost += tt.Price * sel.AmountReserved;

                    // merge u tiket
                    var existType = ticket.UserTicketSelection.FirstOrDefault(x => x.TicketTypeId == sel.TicketTypeId);
                    if (existType != null)
                        existType.AmountReserved += sel.AmountReserved;
                    else
                        ticket.UserTicketSelection.Add(new UserTicketType
                        {
                            TicketTypeId = sel.TicketTypeId,
                            AmountReserved = sel.AmountReserved
                        });
                    for (int i = 0; i < sel.AmountReserved; i++)
                    {
                        var instance = new TicketInstance
                        {
                            Id = ObjectId.GenerateNewId().ToString(),
                            UserId = ticket.UserId,
                            EventId = ticket.EventId,
                            TicketTypeId = sel.TicketTypeId,
                            Status = "Active"
                        };
                        instancesToInsert.Add(instance);

                        // payload = InstanceId
                        var pdfBytes = TicketPdfHelper.MakeTicketPdf(tt.Type,eventName,instance.Id,_ticketLinkOptions.Value.FrontendBaseUrl);
                        var safeType = string.IsNullOrWhiteSpace(tt.Type) ? "Ticket" : tt.Type.Replace(' ', '_');
                        var fileName = $"{safeType}_{instance.Id}.pdf";

                        emailAttachments.Add(new EmailAttachment(fileName, pdfBytes));
                    }
                }
            }

            // resursi
            if (dto.UserResourceSelection != null)
            {
                foreach (var sel in dto.UserResourceSelection)
                {
                    var rr = await _resourceReservationService.GetByIdTrans(session, sel.ResourceReservationId);
                    if (rr == null || rr.Amount < sel.AmountReserved)
                        throw new Exception("Sold out resurs.");

                    // rezervisanje u bazi
                    var ok = await _resourceReservationService.TryIncrementReserved(session, sel.ResourceReservationId, sel.AmountReserved);
                    if (!ok) throw new Exception("Error increment Resource");

                    totalCost += rr.Price * sel.AmountReserved;

                    // merge u tiket
                    var existRes = ticket.UserResourceSelection
                        .FirstOrDefault(x => x.ResourceReservationId == sel.ResourceReservationId);
                    if (existRes != null)
                        existRes.AmountReserved += sel.AmountReserved;
                    else
                        ticket.UserResourceSelection.Add(new UserResource
                        {
                            ResourceReservationId = sel.ResourceReservationId,
                            AmountReserved = sel.AmountReserved
                        });
                }
            }

            return totalCost;
        }
        
        public async Task<decimal?> DepositAsync(string userId, decimal amount)
        {
            if (string.IsNullOrEmpty(userId) || amount <= 0)
                return null;

            var filter = Builders<User>.Filter.Eq(u => u.Id, userId);
            var update = Builders<User>.Update.Inc(u => u.Balance, amount);

            var options = new FindOneAndUpdateOptions<User>
            {
                ReturnDocument = ReturnDocument.After
            };

            var updatedUser = await _users.FindOneAndUpdateAsync(filter, update, options);
            return updatedUser?.Balance;
        }

        public async Task<bool> NotifyUsersAboutReservationDelete(MinimalResourceReservationView reservation)
        {
            try
            {
                var users = await _users.Find(
                    Builders<User>.Filter.ElemMatch(
                        u => u.UserTicket,
                        Builders<UserTicket>.Filter.ElemMatch(
                            t => t.UserResourceSelection,
                            r => r.ResourceReservationId == reservation.ReservationId
                        )
                    )).ToListAsync();

                var affectedUserIds = new List<string>();

                foreach (var user in users)
                {
                    bool changed = false;

                    foreach (var ticket in user.UserTicket ?? new List<UserTicket>())
                    {
                        var toRemove = ticket.UserResourceSelection?
                            .FirstOrDefault(r => r.ResourceReservationId == reservation.ReservationId);

                        if (toRemove != null)
                        {
                            changed = true;
                            ticket.UserResourceSelection.Remove(toRemove);

                            if (!reservation.IsFree)
                            {
                                user.Balance += reservation.Price * toRemove.AmountReserved;
                            }

                            affectedUserIds.Add(user.Id);
                        }
                    }

                    if (changed)
                    {
                        var updateDef = new List<UpdateDefinition<User>>
                {
                    Builders<User>.Update.Set(u => u.UserTicket, user.UserTicket)
                };

                        if (!reservation.IsFree)
                        {
                            updateDef.Add(Builders<User>.Update.Set(u => u.Balance, user.Balance));
                        }

                        var update = Builders<User>.Update.Combine(updateDef);
                        await _users.UpdateOneAsync(u => u.Id == user.Id, update);
                    }
                }

                if (affectedUserIds.Any())
                {
                    string message = reservation.IsFree
                        ? $"Resource {reservation.ResourceType} - {reservation.ResourceDescription} you reserved for event {reservation.EventName} from {reservation.DateFrom} ({reservation.TimeFrom}h) to {reservation.DateTo} ({reservation.TimeTo}h) at {reservation.Location} has been cancelled."
                        : $"Resource {reservation.ResourceType} - {reservation.ResourceDescription} you reserved for event {reservation.EventName} from {reservation.DateFrom} ({reservation.TimeFrom}h) to {reservation.DateTo} ({reservation.TimeTo}h) at {reservation.Location} has been cancelled. A refund has been issued to your balance.";
                    var type = "resource_delete";
                    await _notificationService.AddNotifications(affectedUserIds.Distinct().ToList(), message, type, reservation.EventId );
                }

                return true;
            }
            catch (Exception ex)
            {

                return false;
            }
        }


        public async Task<bool> NotifyUsersAboutReservationEdit(MinimalResourceReservationView reservation)
        {
            try
            {
                var users = await _users.Find(
                    Builders<User>.Filter.ElemMatch(
                        u => u.UserTicket,
                        Builders<UserTicket>.Filter.ElemMatch(
                            t => t.UserResourceSelection,
                            r => r.ResourceReservationId == reservation.ReservationId
                        )
                    )).ToListAsync();

                var affectedUserIds = users.Select(u => u.Id).Distinct().ToList();

                if (affectedUserIds.Any())
                {
                    var message = $"Resource {reservation.ResourceType} - {reservation.ResourceDescription} in event {reservation.EventName} has been updated. New schedule: {reservation.DateFrom} ({reservation.TimeFrom}h) to {reservation.DateTo} ({reservation.TimeTo}h) at {reservation.Location}.";
                    var type = "resource_edit";
                    await _notificationService.AddNotifications(affectedUserIds, message, type, reservation.EventId);
                }

                return true; 
            }
            catch (Exception)
            {
                return false;
            }
        }
        public async Task<bool> NotifyUsersAboutSubeventEdit(MinimalSubeventView subevent)
        {
            try
            {
                var users = await _users.Find(
                    Builders<User>.Filter.ElemMatch(
                        u => u.UserTicket,
                        Builders<UserTicket>.Filter.Eq(t => t.EventId, subevent.EventId)
                    )
                ).ToListAsync();

                var affectedUserIds = users.Select(u => u.Id).Distinct().ToList();

                if (affectedUserIds.Any())
                {
                    var message = $"Subevent {subevent.Name} has been updated. New schedule: {subevent.DateFrom} ({subevent.TimeFrom}h) to {subevent.DateTo} ({subevent.TimeTo}h) at {subevent.Location}.";
                    var type = "subevent_edit";
                    await _notificationService.AddNotifications(affectedUserIds, message, type, subevent.EventId);
                }

                return true;
            }
            catch (Exception)
            {
                return false;
            }
        }

        public async Task<bool> NotifyUsersAboutSubeventDelete(MinimalSubeventView subevent)
        {
            try
            {
                var users = await _users.Find(
                    Builders<User>.Filter.ElemMatch(
                        u => u.UserTicket,
                        Builders<UserTicket>.Filter.Eq(t => t.EventId, subevent.EventId)
                    )
                ).ToListAsync();

                var affectedUserIds = users.Select(u => u.Id).Distinct().ToList();

                if (affectedUserIds.Any())
                {
                    var message = $"Subevent {subevent.Name}: {subevent.DateFrom} ({subevent.TimeFrom}h) to {subevent.DateTo} ({subevent.TimeTo}h) at {subevent.Location} has been deleted. In case there were any associated resources, they have been reassigned to the main event.";
                    var type = "subevent_delete";
                    await _notificationService.AddNotifications(affectedUserIds, message, type, subevent.EventId); 
                }

                return true;
            }
            catch (Exception)
            {
                return false;
            }
        }

        public async Task<bool> NotifyUsersAboutEmptySubeventDelete(MinimalSubeventView subevent)
        {
            try
            {
                var users = await _users.Find(
                    Builders<User>.Filter.ElemMatch(
                        u => u.UserTicket,
                        Builders<UserTicket>.Filter.Eq(t => t.EventId, subevent.EventId)
                    )
                ).ToListAsync();

                var affectedUserIds = users.Select(u => u.Id).Distinct().ToList();

                if (affectedUserIds.Any())
                {
                    var message = $"Subevent {subevent.Name}: {subevent.DateFrom} ({subevent.TimeFrom}h) to {subevent.DateTo} ({subevent.TimeTo}h) at {subevent.Location} has been deleted.";
                    var type = "subevent_delete";
                    await _notificationService.AddNotifications(affectedUserIds, message, type, subevent.EventId);
                }

                return true;
            }
            catch (Exception)
            {
                return false;
            }
        }

        public async Task<bool> NotifyUsersAboutCancelEvent(MinimalEventView ev)
        {
            try
            {
                var users = await _users.Find(
                    Builders<User>.Filter.ElemMatch(
                        u => u.UserTicket,
                        Builders<UserTicket>.Filter.Eq(t => t.EventId, ev.Id)
                    )
                ).ToListAsync();

                var affectedUserIds = users.Select(u => u.Id).Distinct().ToList();
                if (!affectedUserIds.Any())
                    return true;

                string schedule = $"{ev.StartDate} ({ev.StartTime}h) – {ev.EndDate} ({ev.EndTime}h) at {ev.Location}";

                string message = ev.IsFree
                    ? $"The event \"{ev.Name}\" has been cancelled. {schedule}. If you purchased any commercial resources, the amount has been refunded to your balance."
                    : $"The event \"{ev.Name}\" has been cancelled. {schedule}. The amount for your purchased tickets and any commercial resources has been refunded to your balance.";

                var type = "event_cancelled";
                await _notificationService.AddNotifications(affectedUserIds, message, type, ev.Id);

                return true;
            }
            catch
            {
                return false;
            }
        }


        public async Task<List<UserByEventView>> GetUsersByEvent(string eventId)
        {
            var filter = Builders<User>.Filter.ElemMatch(u => u.UserTicket, t => t.EventId == eventId);
            var users = await _users.Find(filter).ToListAsync();

            var result = new List<UserByEventView>();

            foreach (var user in users)
            {
                var ticketForEvent = user.UserTicket?.FirstOrDefault(t => t.EventId == eventId);
                if (ticketForEvent == null) continue;

                var ticketInfoList = new List<TicketInfo>();
                foreach (var ticket in ticketForEvent.UserTicketSelection)
                {
                    var ticketType = await _ticketTypeService.GetById(ticket.TicketTypeId);
                    if (ticketType != null)
                    {
                        ticketInfoList.Add(new TicketInfo
                        {
                            TicketTypeId = ticket.TicketTypeId,
                            TicketName = ticketType.Type,
                            AmountReserved = ticket.AmountReserved
                        });
                    }
                }

                var resourceInfoList = new List<ResourceInfo>();
                foreach (var resource in ticketForEvent.UserResourceSelection)
                {
                    var reservation = await _resourceReservationService.GetById(resource.ResourceReservationId);
                    if (reservation != null)
                    {
                        var resourceEntity = await _resourceService.GetById(reservation.ResourceId);
                        if (resourceEntity != null)
                        {
                            resourceInfoList.Add(new ResourceInfo
                            {
                                ResourceReservationId = resource.ResourceReservationId,
                                ResourceName = resourceEntity.Type,
                                AmountReserved = resource.AmountReserved
                            });
                        }
                    }
                }

                result.Add(new UserByEventView
                {
                    UserId = user.Id,
                    Name = user.Name,
                    Surname = user.Surname,
                    Email = user.Email,
                    Tickets = ticketInfoList,
                    Resources = resourceInfoList
                });
            }

            return result;
        }
        public async Task<bool> CancelEventAndRefund(string eventId, bool isFreeEvent)
        {
            try
            {
                var users = await _users.Find(
                    Builders<User>.Filter.ElemMatch(
                        u => u.UserTicket,
                        Builders<UserTicket>.Filter.Eq(t => t.EventId, eventId)
                    )
                ).ToListAsync();

                if (!users.Any()) return true;

                foreach (var user in users)
                {
                    var ticket = user.UserTicket?.FirstOrDefault(t => t.EventId == eventId);
                    if (ticket == null) continue;

                    decimal refund = 0m;
                    if (!isFreeEvent && ticket.UserTicketSelection != null)
                    {
                        foreach (var ttype in ticket.UserTicketSelection)
                        {
                            var tt = await _ticketTypeService.GetById(ttype.TicketTypeId);
                            if (tt != null)
                                refund += tt.Price * ttype.AmountReserved;
                        }
                    }
                    if (ticket.UserResourceSelection != null)
                    {
                        foreach (var res in ticket.UserResourceSelection)
                        {
                            var rr = await _resourceReservationService.GetById(res.ResourceReservationId);
                            if (rr != null && !rr.IsFree)
                                refund += rr.Price * res.AmountReserved;
                        }
                    }

                    user.UserTicket.RemoveAll(t => t.EventId == eventId);

                    if (refund > 0)
                        user.Balance += refund;

                    var update = Builders<User>.Update
                        .Set(u => u.UserTicket, user.UserTicket)
                        .Set(u => u.Balance, user.Balance);

                    await _users.UpdateOneAsync(u => u.Id == user.Id, update);
                }

                return true;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[CancelEventAndRefund] ERROR: {ex.Message}");
                return false;
            }
        }

        public async Task<(List<UserByEventView> Items, long Total)> GetUsersByEventPaged(
    string eventId, int page, int pageSize, string? q)
        {
            var baseFilter = Builders<User>.Filter.ElemMatch(
                u => u.UserTicket, t => t.EventId == eventId);

            FilterDefinition<User> filter = baseFilter;

            if (!string.IsNullOrWhiteSpace(q))
            {
                var rx = new BsonRegularExpression(q, "i"); 
                filter = Builders<User>.Filter.And(
                    baseFilter,
                    Builders<User>.Filter.Or(
                        Builders<User>.Filter.Regex(u => u.Name, rx),
                        Builders<User>.Filter.Regex(u => u.Surname, rx),
                        Builders<User>.Filter.Regex(u => u.Email, rx)
                    )
                );
            }

            var total = await _users.CountDocumentsAsync(filter);

            var users = await _users.Find(filter)
                .SortBy(u => u.Name)
                .Skip((page - 1) * pageSize)
                .Limit(pageSize)
                .ToListAsync();

            var result = new List<UserByEventView>();

            foreach (var user in users)
            {
                var ticketForEvent = user.UserTicket?.FirstOrDefault(t => t.EventId == eventId);
                if (ticketForEvent == null) continue;

                var ticketInfoList = new List<TicketInfo>();
                foreach (var sel in ticketForEvent.UserTicketSelection ?? new List<UserTicketType>())
                {
                    var tt = await _ticketTypeService.GetById(sel.TicketTypeId);
                    if (tt != null)
                    {
                        ticketInfoList.Add(new TicketInfo
                        {
                            TicketTypeId = sel.TicketTypeId,
                            TicketName = tt.Type,
                            AmountReserved = sel.AmountReserved
                        });
                    }
                }

                var resourceInfoList = new List<ResourceInfo>();
                foreach (var resSel in ticketForEvent.UserResourceSelection ?? new List<UserResource>())
                {
                    var rr = await _resourceReservationService.GetById(resSel.ResourceReservationId);
                    if (rr != null)
                    {
                        var resEntity = await _resourceService.GetById(rr.ResourceId);
                        if (resEntity != null)
                        {
                            resourceInfoList.Add(new ResourceInfo
                            {
                                ResourceReservationId = resSel.ResourceReservationId,
                                ResourceName = resEntity.Type,
                                AmountReserved = resSel.AmountReserved
                            });
                        }
                    }
                }

                result.Add(new UserByEventView
                {
                    UserId = user.Id,
                    Name = user.Name,
                    Surname = user.Surname,
                    Email = user.Email,
                    Tickets = ticketInfoList,
                    Resources = resourceInfoList
                });
            }

            return (result, total);
        }
    }
}
