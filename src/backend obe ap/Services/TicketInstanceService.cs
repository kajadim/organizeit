using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public enum TicketScanResult
    {
        NotFound,
        MarkedUsed,   
        AlreadyUsed,
        Invalid
    }

    public class TicketInstanceService
    {
        private readonly IMongoCollection<TicketInstance> _instances;
        private readonly EventService _eventService;
        public TicketInstanceService(IOptions<MongoDbSettings> settings, EventService eventService)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var db = client.GetDatabase(settings.Value.DatabaseName);
            _instances = db.GetCollection<TicketInstance>(settings.Value.TicketInstanceCollectionName);
            _eventService = eventService;
        }
        public async Task InsertManyTrans(IClientSessionHandle session, IEnumerable<TicketInstance> docs)
        => await _instances.InsertManyAsync(session, docs.ToList());

        public async Task<TicketInstance?> GetById(string id)
        {
            if (!ObjectId.TryParse(id, out _))
                return null;

            return await _instances.Find(t => t.Id == id).FirstOrDefaultAsync();
        }

        public async Task<long> UpdateStatusByEventAsync(string eventId, string newStatus)
        {
            if (string.IsNullOrWhiteSpace(eventId) || !ObjectId.TryParse(eventId, out _))
                return 0;

            var result = await _instances.UpdateManyAsync(
                Builders<TicketInstance>.Filter.Eq(t => t.EventId, eventId),
                Builders<TicketInstance>.Update.Set(t => t.Status, newStatus)
            );

            return result.ModifiedCount;
        }

        public async Task<TicketScanResult> TryScanAsync(string ticketInstanceId)
        {
            if (string.IsNullOrWhiteSpace(ticketInstanceId) || !ObjectId.TryParse(ticketInstanceId, out _))
                return TicketScanResult.NotFound;

            var doc = await _instances.Find(t => t.Id == ticketInstanceId).FirstOrDefaultAsync();
            if (doc == null)
                return TicketScanResult.NotFound;

            if (!await _eventService.IsActiveAsync(doc.EventId))
                return TicketScanResult.Invalid;

            var filter = Builders<TicketInstance>.Filter.Where(t => t.Id == ticketInstanceId && t.Status == "Active");
            var update = Builders<TicketInstance>.Update.Set(t => t.Status, "Used");

            var res = await _instances.UpdateOneAsync(filter, update);
            if (res.ModifiedCount == 1) return TicketScanResult.MarkedUsed;

            doc = await _instances.Find(t => t.Id == ticketInstanceId).FirstOrDefaultAsync();
            if (doc == null) return TicketScanResult.NotFound;
            if (doc.Status == "Used") return TicketScanResult.AlreadyUsed;

            return TicketScanResult.Invalid;
        }

        public async Task<bool> InvalidateByEventId(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId) || !ObjectId.TryParse(eventId, out _))
                return false;

            try
            {
                var filter = Builders<TicketInstance>.Filter.Eq(t => t.EventId, eventId);
                var update = Builders<TicketInstance>.Update.Set(t => t.Status, "Invalid");

                var result = await _instances.UpdateManyAsync(filter, update);
                return result.ModifiedCount > 0;
            }
            catch
            {
                return false;
            }
        }
    }
}
