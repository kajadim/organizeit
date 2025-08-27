using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;
using static System.Runtime.InteropServices.JavaScript.JSType;

namespace backend_obe_ap.Services
{
    public class ResourceReservationService
    {
        private readonly IMongoCollection<ResourceReservation> _reservations;
        private readonly IMongoCollection<Resource> _resources;
        private readonly IMongoCollection<Subevent> _subevents;
        private readonly SupplierService _supplierService;
        private readonly EventService _eventService;

        public ResourceReservationService(IOptions<MongoDbSettings> settings, SupplierService supplierService, EventService eventService)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var database = client.GetDatabase(settings.Value.DatabaseName);
            _reservations = database.GetCollection<ResourceReservation>("ResourceReservations");
            _resources = database.GetCollection<Resource>("Resources");
            _subevents = database.GetCollection<Subevent>("Subevents");
            _supplierService = supplierService;
            _eventService = eventService;
          
        }


        public async Task<List<ResourceReservationView>> GetAvailableForPurchaseByEvent(string eventId)
        {
            if (!ObjectId.TryParse(eventId, out _))
                return null;

            var filter = Builders<ResourceReservation>.Filter.And(
                Builders<ResourceReservation>.Filter.Eq(rr => rr.EventId, eventId),
                Builders<ResourceReservation>.Filter.Eq(rr => rr.IsForPurchase, true),
                Builders<ResourceReservation>.Filter.Where(rr => rr.Amount > 0)
            );

            var reservations = await _reservations.Find(filter).ToListAsync();

            var resourceIds = reservations.Select(r => r.ResourceId).Distinct().ToList();

            var resources = await _resources.Find(r => resourceIds.Contains(r.Id)).ToListAsync();

            var result = new List<ResourceReservationView>();

            foreach (var res in reservations)
            {
                var resource = resources.FirstOrDefault(r => r.Id == res.ResourceId);
                if (resource == null) continue;

                int totalReserved = reservations
                .Where(r => r.ResourceId == res.ResourceId)
                .Sum(r => r.Sold);

                result.Add(new ResourceReservationView
                {
                    ReservationId = res.Id,
                    ResourceId = res.ResourceId,
                    ResourceType = resource.Type,
                    ResourceDescription = resource.Description,
                    SupplierId = resource.SupplierId,
                    Amount = res.Amount,
                    Location = res.Location,
                    Latitude = res.Latitude,
                    Longitude = res.Longitude,
                    TimeFrom = res.TimeFrom,
                    TimeTo = res.TimeTo,
                    DateFrom = res.DateFrom,
                    DateTo = res.DateTo,
                    SubeventId = res.SubeventId,
                    TotalAmount = resource.TotalAmount,
                    TotalReserved = totalReserved,
                    Price = res.Price,
                    IsForPurchase = res.IsForPurchase,
                    IsFree = res.IsFree
                });
            }

            return result;

        }

        public async Task<ResourceReservation> GetById(string resourceReservationId)
        {
            return await _reservations.Find(u => u.Id == resourceReservationId).FirstOrDefaultAsync();
        }

        public async Task<ResourceReservation> GetByIdTrans(IClientSessionHandle session,string resourceReservationId)
        {
            return await _reservations.Find(session,u => u.Id == resourceReservationId).FirstOrDefaultAsync();
        }

        public async Task<bool> TryIncrementReserved(IClientSessionHandle session, string id, int amount)
        {
            var rr = await _reservations.Find(session, x => x.Id == id).FirstOrDefaultAsync();
            if (rr == null || rr.Amount < amount)
                return false;

            var oldAmt = rr.Amount;
            var filter = Builders<ResourceReservation>.Filter.And(
                Builders<ResourceReservation>.Filter.Eq(x => x.Id, id),
                Builders<ResourceReservation>.Filter.Eq(x => x.Amount, oldAmt)
            );
            var update = Builders<ResourceReservation>.Update.Inc(x => x.Amount, -amount);

            var res = await _reservations.UpdateOneAsync(session, filter, update);
            return res.ModifiedCount > 0;
        }

        public async Task<List<ResourceReservationView>> GetReservationsByEventId(string eventId)
        {
            if (!ObjectId.TryParse(eventId, out _))
                return null;

            var reservations = await _reservations.Find(r => r.EventId == eventId).ToListAsync();

            var resourceIds = reservations.Select(r => r.ResourceId).Distinct().ToList();

            var resources = await _resources.Find(r => resourceIds.Contains(r.Id)).ToListAsync();

            var result = new List<ResourceReservationView>();

            foreach (var res in reservations)
            {
                var resource = resources.FirstOrDefault(r => r.Id == res.ResourceId);
                if (resource == null) continue;

                int totalReserved = reservations
                .Where(r => r.ResourceId == res.ResourceId)
                .Sum(r => r.Sold);

                result.Add(new ResourceReservationView
                {
                    ReservationId = res.Id,
                    ResourceId = res.ResourceId,
                    ResourceType = resource.Type,
                    ResourceDescription = resource.Description,
                    SupplierId = resource.SupplierId,
                    Amount = res.Amount,
                    Sold = res.Sold,
                    Location = res.Location,
                    Latitude = res.Latitude,
                    Longitude = res.Longitude,
                    TimeFrom = res.TimeFrom,
                    TimeTo = res.TimeTo,
                    DateFrom = res.DateFrom,
                    DateTo = res.DateTo,
                    SubeventId = res.SubeventId,
                    TotalAmount = resource.TotalAmount,
                    TotalReserved = totalReserved,
                    Price = res.Price,
                    IsForPurchase = res.IsForPurchase,
                    IsFree = res.IsFree
                });
            }

            return result;
        }
        public async Task<MinimalResourceReservationView?> GetMinimalViewById(string reservationId)
        {
            if (!ObjectId.TryParse(reservationId, out _))
                return null;

            var reservation = await _reservations.Find(r => r.Id == reservationId).FirstOrDefaultAsync();
            if (reservation == null)
                return null;

            var resource = await _resources.Find(r => r.Id == reservation.ResourceId).FirstOrDefaultAsync();
            if (resource == null)
                return null;

            var evt = await _eventService.GetById(reservation.EventId);
            var eventName = evt?.Name ?? "(Unknown Event)";


            return new MinimalResourceReservationView
            {
                ReservationId = reservation.Id,
                ResourceDescription = resource.Description,
                ResourceType = resource.Type,
                IsFree = reservation.IsFree,
                Price = reservation.Price,
                IsForPurchase = reservation.IsForPurchase,
                EventName = eventName,
                EventId = reservation.EventId,
                DateFrom = reservation.DateFrom,
                DateTo = reservation.DateTo,
                TimeFrom = reservation.TimeFrom,
                TimeTo = reservation.TimeTo,
                Location = reservation.Location
            };
        }
        public async Task<bool> ReserveResource(AddResourceReservationDto dto)
        {
            var resource = await _resources.Find(r => r.Id == dto.ResourceId).FirstOrDefaultAsync();
            if (resource == null) return false;

            var alreadySold = await _reservations
                .Find(r => r.ResourceId == dto.ResourceId)
                .Project(r => r.Sold)
                .ToListAsync();
            var sumSold = alreadySold.Sum();

            if (dto.Amount <= 0) return false;
            if (sumSold + dto.Amount > resource.TotalAmount) return false;

            if (!string.IsNullOrEmpty(dto.SubeventId))
            {
                var db = _resources.Database;
                var subevents = db.GetCollection<Subevent>("Subevents");
                var subevent = await subevents.Find(s => s.Id == dto.SubeventId).FirstOrDefaultAsync();
                if (subevent != null)
                {
                    dto.Latitude = subevent.Latitude;
                    dto.Longitude = subevent.Longitude;
                    dto.Location = subevent.Location;
                }
            }

            var newReservation = new ResourceReservation
            {
                EventId = dto.EventId,
                ResourceId = dto.ResourceId,
                Amount = dto.Amount,       
                Sold = dto.Amount,        
                Location = dto.Location,
                Latitude = dto.Latitude,
                Longitude = dto.Longitude,
                TimeFrom = dto.TimeFrom,
                TimeTo = dto.TimeTo,
                DateFrom = dto.DateFrom,
                DateTo = dto.DateTo,
                SubeventId = dto.SubeventId,
                IsForPurchase = dto.IsForPurchase,
                IsFree = dto.IsFree,
                Price = dto.IsFree ? 0 : dto.Price
            };

            await _reservations.InsertOneAsync(newReservation);
            return true;
        }

        public async Task<bool> EditReservation(EditReservationDto dto)
        {
            var rr = await _reservations.Find(r => r.Id == dto.ReservationId).FirstOrDefaultAsync();
            if (rr == null) return false;

            var resource = await _resources.Find(r => r.Id == rr.ResourceId).FirstOrDefaultAsync();
            if (resource == null) return false;

            var purchased = rr.Sold - rr.Amount;
            if (purchased < 0) purchased = 0; 

            var otherSold = await _reservations
                .Find(r => r.ResourceId == rr.ResourceId && r.Id != rr.Id)
                .Project(r => r.Sold)
                .ToListAsync();
            var sumOtherSold = otherSold.Sum();

            var maxSold = resource.TotalAmount - sumOtherSold;
            var minSold = purchased;

            if (dto.Sold < minSold || dto.Sold > maxSold)
            {
                return false;
            }

            var newAmount = dto.Sold - purchased;
            if (newAmount < 0) newAmount = 0;

            var filter = Builders<ResourceReservation>.Filter.Eq(r => r.Id, dto.ReservationId);

            var update = Builders<ResourceReservation>.Update
                .Set(r => r.Location, dto.Location)
                .Set(r => r.Latitude, dto.Latitude)
                .Set(r => r.Longitude, dto.Longitude)
                .Set(r => r.TimeFrom, dto.TimeFrom)
                .Set(r => r.TimeTo, dto.TimeTo)
                .Set(r => r.SubeventId, dto.SubeventId)
                .Set(r => r.DateFrom, dto.DateFrom)
                .Set(r => r.DateTo, dto.DateTo)
                .Set(r => r.Sold, dto.Sold)
                .Set(r => r.Amount, newAmount);

            var result = await _reservations.UpdateOneAsync(filter, update);
            return result.ModifiedCount > 0;
        }

        public async Task<bool> DeleteReservation(string reservationId)
        {
            if (!ObjectId.TryParse(reservationId, out _))
                return false;

            var result = await _reservations.DeleteOneAsync(r => r.Id == reservationId);
            return result.DeletedCount > 0;
        }


        //za dobavljaca
        public async Task<List<SupplierResourceView>> GetReservedBySupplier(string supplierId)
        {
            if (!ObjectId.TryParse(supplierId, out _))
                return null;

            var resources = await _resources.Find(r => r.SupplierId == supplierId).ToListAsync();
            var resourceIds = resources.Select(r => r.Id).ToList();

            
            var reservations = await _reservations
                .Find(r => resourceIds.Contains(r.ResourceId))
                .ToListAsync();


            var result = new List<SupplierResourceView>();

            foreach (var res in resources)
            {
                int reserved = reservations
                    .Where(rz => rz.ResourceId == res.Id)
                    .Sum(rz => rz.Sold);

                if (reserved > 0)
                {
                    result.Add(new SupplierResourceView
                    {
                        Id = res.Id,
                        SupplierId = res.SupplierId,
                        Type = res.Type,
                        Description = res.Description,
                        TotalAmount = res.TotalAmount,
                        ReservedAmount = reserved,
                        AvailableAmount = res.TotalAmount - reserved
                    });
                }
            }

            return result;
        }
        public async Task<List<SupplierResourceView>> GetUnreservedBySupplier(string supplierId)
        {
            if (!ObjectId.TryParse(supplierId, out _))
                return null;

            var resources = await _resources.Find(r => r.SupplierId == supplierId).ToListAsync();
            var resourceIds = resources.Select(r => r.Id).ToList();

            var reservations = await _reservations
                .Find(r => resourceIds.Contains(r.ResourceId))
                .ToListAsync();

            var result = new List<SupplierResourceView>();

            foreach (var res in resources)
            {
                int reserved = reservations
                    .Where(rz => rz.ResourceId == res.Id)
                    .Sum(rz => rz.Sold);

                int available = res.TotalAmount - reserved;

                if (available > 0)
                {
                    result.Add(new SupplierResourceView
                    {
                        Id = res.Id,
                        SupplierId = res.SupplierId,
                        Type = res.Type,
                        Description = res.Description,
                        TotalAmount = res.TotalAmount,
                        ReservedAmount = reserved,
                        AvailableAmount = available
                    });
                }
            }

            return result;
        }
        public async Task<List<SupplierWithResourcesView>> GetAllSuppliersWithAvailableResources()
        {
            var suppliers = await _supplierService.GetAllSuppliers();

            var allResources = await _resources.Find(_ => true).ToListAsync();
            var allReservations = await _reservations.Find(_ => true).ToListAsync();

            var result = new List<SupplierWithResourcesView>();

            foreach (var supplier in suppliers)
            {
                var supplierResources = allResources.Where(r => r.SupplierId == supplier.Id).ToList();

                var availableResources = new List<AvailableResources>();

                foreach (var res in supplierResources)
                {
                    int reserved = allReservations
                        .Where(rz => rz.ResourceId == res.Id)
                        .Sum(rz => rz.Sold);

                    int available = res.TotalAmount - reserved;

                    if (available > 0)
                    {
                        availableResources.Add(new AvailableResources
                        {
                            ResourceId = res.Id,
                            Type = res.Type,
                            TotalAmount = res.TotalAmount,
                            AvailableAmount = available,
                            Description = res.Description
                        });
                    }
                }

                if (availableResources.Any())
                {
                    result.Add(new SupplierWithResourcesView
                    {
                        SupplierId = supplier.Id,
                        Name = supplier.Name,
                        Surname = supplier.Surname,
                        Resources = availableResources
                    });
                }
            }

            return result;
        }
        public async Task<bool> ExistsWithSubeventId(string subeventId)
        {
            return await _reservations.Find(r => r.SubeventId == subeventId).AnyAsync();
        }

        public async Task<bool> MergeReservationsToMainEventAndDeleteSubevent(string eventId, string subeventId)
        {
            var subeventReservations = await _reservations.Find(r =>
                r.EventId == eventId && r.SubeventId == subeventId
            ).ToListAsync();

            foreach (var subRes in subeventReservations)
            {
                var filterMain = Builders<ResourceReservation>.Filter.And(
                    Builders<ResourceReservation>.Filter.Eq(r => r.EventId, eventId),
                    Builders<ResourceReservation>.Filter.Eq(r => r.SubeventId, null),
                    Builders<ResourceReservation>.Filter.Eq(r => r.ResourceId, subRes.ResourceId),
                    Builders<ResourceReservation>.Filter.Eq(r => r.DateFrom, subRes.DateFrom),
                    Builders<ResourceReservation>.Filter.Eq(r => r.DateTo, subRes.DateTo),
                    Builders<ResourceReservation>.Filter.Eq(r => r.TimeFrom, subRes.TimeFrom),
                    Builders<ResourceReservation>.Filter.Eq(r => r.TimeTo, subRes.TimeTo),
                    Builders<ResourceReservation>.Filter.Eq(r => r.Location, subRes.Location),
                    Builders<ResourceReservation>.Filter.Eq(r => r.IsForPurchase, subRes.IsForPurchase),
                    Builders<ResourceReservation>.Filter.Eq(r => r.IsFree, subRes.IsFree),
                    Builders<ResourceReservation>.Filter.Eq(r => r.Price, subRes.Price)
                );
                var mainRes = await _reservations.Find(filterMain).FirstOrDefaultAsync();

                if (mainRes != null)
                {
                    var update = Builders<ResourceReservation>.Update
                        .Set(r => r.Amount, mainRes.Amount + subRes.Amount);
                    await _reservations.UpdateOneAsync(
                        Builders<ResourceReservation>.Filter.Eq(r => r.Id, mainRes.Id), update);

                    await _reservations.DeleteOneAsync(r => r.Id == subRes.Id);
                }
                else
                {
                    var update = Builders<ResourceReservation>.Update
                        .Set(r => r.SubeventId, null);
                    await _reservations.UpdateOneAsync(
                        Builders<ResourceReservation>.Filter.Eq(r => r.Id, subRes.Id), update);
                }
            }

            await _subevents.DeleteOneAsync(s => s.Id == subeventId);

            return true;
        }

        public async Task<List<ResourceReservationView>> GetReservationViewsBySubeventId(string subeventId)
        {
            var reservations = await _reservations.Find(r => r.SubeventId == subeventId).ToListAsync();
            if (reservations == null || reservations.Count == 0) return new List<ResourceReservationView>();

            var resourceIds = reservations.Select(r => r.ResourceId).Distinct().ToList();
            var resources = await _resources.Find(r => resourceIds.Contains(r.Id)).ToListAsync();

            var result = new List<ResourceReservationView>();
            foreach (var res in reservations)
            {
                var resource = resources.FirstOrDefault(r => r.Id == res.ResourceId);
                if (resource == null) continue;

                int totalReserved = reservations
                    .Where(r => r.ResourceId == res.ResourceId)
                    .Sum(r => r.Sold);

                result.Add(new ResourceReservationView
                {
                    ReservationId = res.Id,
                    ResourceId = res.ResourceId,
                    ResourceType = resource.Type,
                    ResourceDescription = resource.Description,
                    SupplierId = resource.SupplierId,
                    Amount = res.Amount,
                    Location = res.Location,
                    Latitude = res.Latitude,
                    Longitude = res.Longitude,
                    TimeFrom = res.TimeFrom,
                    TimeTo = res.TimeTo,
                    DateFrom = res.DateFrom,
                    DateTo = res.DateTo,
                    SubeventId = res.SubeventId,
                    TotalAmount = resource.TotalAmount,
                    TotalReserved = totalReserved,
                    IsForPurchase = res.IsForPurchase,
                    IsFree = res.IsFree,
                    Price = res.Price
                });
            }

            return result;
        }

        public async Task<bool> DeleteByEventId(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId))
                return false;

            try
            {
                
                var filter = Builders<ResourceReservation>.Filter.Eq(r => r.EventId, eventId);
               
                var result = await _reservations.DeleteManyAsync(filter);

               
                return result.IsAcknowledged;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[DeleteByEventId] ERROR: {ex.Message}");
                return false;
            }
        }

        public async Task<List<ResourceReservation>> GetAllByEventIdRaw(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId) || !ObjectId.TryParse(eventId, out _))
                return new List<ResourceReservation>();

            return await _reservations.Find(r => r.EventId == eventId).ToListAsync();
        }
        public async Task<ReservationLimitsDto?> GetLimits(string reservationId)
        {
            if (!ObjectId.TryParse(reservationId, out _))
                return null;

            var rr = await _reservations.Find(r => r.Id == reservationId).FirstOrDefaultAsync();
            if (rr == null) return null;

            var resource = await _resources.Find(r => r.Id == rr.ResourceId).FirstOrDefaultAsync();
            if (resource == null) return null;

            var purchased = Math.Max(0, rr.Sold - rr.Amount);

            var otherSold = await _reservations
                .Find(r => r.ResourceId == rr.ResourceId && r.Id != rr.Id)
                .Project(r => r.Sold)
                .ToListAsync();
            var sumOtherSold = otherSold.Sum();

            var maxSold = Math.Max(0, resource.TotalAmount - sumOtherSold);
            var minSold = purchased;

            return new ReservationLimitsDto
            {
                MinSold = minSold,
                MaxSold = maxSold,
                Purchased = purchased,
                TotalAmount = resource.TotalAmount
            };
        }

    }



}
