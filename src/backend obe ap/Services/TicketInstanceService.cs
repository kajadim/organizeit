using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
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
            _instances = db.GetCollection<TicketInstance>(settings.Value.TicketTypesCollectionName);
        }
        public async Task InsertManyTrans(IClientSessionHandle session, IEnumerable<TicketInstance> docs)
        => await _instances.InsertManyAsync(session, docs.ToList());

    }
}
