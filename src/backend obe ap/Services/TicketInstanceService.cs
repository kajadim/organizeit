using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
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
    }
}
