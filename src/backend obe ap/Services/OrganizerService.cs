using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public class OrganizerService
    {
        private readonly IMongoCollection<Organizer> _organizers;
        private readonly EventService _eventService;
        private readonly TicketTypeService _ticketTypeService;
        private readonly ResourceReservationService _resourceReservationService;



        public OrganizerService(IOptions<MongoDbSettings> settings, EventService eventService, TicketTypeService ticketTypeService, ResourceReservationService resourceReservationService)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var db = client.GetDatabase(settings.Value.DatabaseName);
            _organizers = db.GetCollection<Organizer>(settings.Value.OrganizersCollectionName);
            _eventService = eventService;
            _ticketTypeService = ticketTypeService;
            _resourceReservationService = resourceReservationService;
        }

       
        public async Task<Organizer?> GetById(string id)
        {
            if (!ObjectId.TryParse(id, out var objectId))
                return null;

            var filter = Builders<Organizer>.Filter.Eq("_id", objectId);
            return await _organizers.Find(filter).FirstOrDefaultAsync();
        }
        public async Task<SalesSummaryView> GetSalesSummaryAsync(string organizerId)
        {
            var summary = new SalesSummaryView();
            if (string.IsNullOrWhiteSpace(organizerId) || !ObjectId.TryParse(organizerId, out _))
                return summary;

            var events = await _eventService.GetByOrganizerId(organizerId);
            if (events == null || events.Count == 0)
                return summary;

            long ticketsSold = 0;
            decimal totalIncome = 0m;

            foreach (var ev in events)
            {
                
                if (!ev.IsFree)
                {
                    var ticketTypes = await _ticketTypeService.GetByEventId(ev.Id);
                    if (ticketTypes?.Count > 0)
                    {
                        ticketsSold += ticketTypes.Sum(tt => (long)tt.Sold);
                        totalIncome += ticketTypes.Sum(tt => tt.Price * tt.Sold);
                    }
                }

                
                var rrRaw = await _resourceReservationService.GetAllByEventIdRaw(ev.Id) ?? new List<ResourceReservation>();
                if (rrRaw.Count > 0)
                {
                    totalIncome += rrRaw.Where(rr => !rr.IsFree)
                                        .Sum(rr => rr.Price * (rr.Sold-rr.Amount));
                }
            }

            summary.TicketsSold = ticketsSold;
            summary.TotalIncome = totalIncome;
            return summary;
        }

    }
}
