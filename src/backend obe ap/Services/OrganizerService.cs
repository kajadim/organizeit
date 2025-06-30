using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public class OrganizerService
    {
        private readonly IMongoCollection<Organizer> _organizers;

        public OrganizerService(IOptions<MongoDbSettings> settings)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var db = client.GetDatabase(settings.Value.DatabaseName);
            _organizers = db.GetCollection<Organizer>(settings.Value.OrganizersCollectionName);
        }

       
        public async Task<Organizer?> GetById(string id)
        {
            if (!ObjectId.TryParse(id, out var objectId))
                return null;

            var filter = Builders<Organizer>.Filter.Eq("_id", objectId);
            return await _organizers.Find(filter).FirstOrDefaultAsync();
        }
    }
}
