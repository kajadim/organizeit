using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public enum TicketScanResult
    {
        NotFound,
        MarkedUsed,   // prvo skeniranje – upravo obeleženo kao Used
        AlreadyUsed   // već ranije skenirano
    }

    public class TicketInstanceService
    {
        private readonly IMongoCollection<TicketInstance> _instances;
        public TicketInstanceService(IOptions<MongoDbSettings> settings)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var db = client.GetDatabase(settings.Value.DatabaseName);
            _instances = db.GetCollection<TicketInstance>(settings.Value.TicketInstanceCollectionName);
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

            //  Active -> Used 
            var filter = Builders<TicketInstance>.Filter.Where(t => t.Id == ticketInstanceId && t.Status == "Active");
            var update = Builders<TicketInstance>.Update.Set(t => t.Status, "Used");

            var res = await _instances.UpdateOneAsync(filter, update);
            if (res.ModifiedCount == 1)
                return TicketScanResult.MarkedUsed; // prvo skeniranje

            // 2) Nije modifikovano – proveri da li postoji i da li je već Used
            var doc = await _instances.Find(t => t.Id == ticketInstanceId).FirstOrDefaultAsync();
            if (doc == null) return TicketScanResult.NotFound;
            if (doc.Status == "Used") return TicketScanResult.AlreadyUsed;

            return TicketScanResult.NotFound;
        }

        public async Task<long> InvalidateByEventIdAsync(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId))
                return 0;

            var filter = Builders<TicketInstance>.Filter.Eq(t => t.EventId, eventId);
            var update = Builders<TicketInstance>.Update.Set(t => t.Status, "Invalid");

            var result = await _instances.UpdateManyAsync(filter, update);
            return result.ModifiedCount;
        }
    }
}
