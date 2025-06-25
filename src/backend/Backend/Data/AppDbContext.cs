using Backend.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace Backend.Data
{
    public class AppDbContext
    {
        public IMongoCollection<Organizer> OrganizerCollection { get; }

        public AppDbContext(IOptions<MongoDBSettings> settings)
        {
            MongoClient client = new MongoClient(settings.Value.ConnectionURI);
            IMongoDatabase database = client.GetDatabase(settings.Value.DatabaseName);
            OrganizerCollection = database.GetCollection<Organizer>(settings.Value.CollectionName);
        }
    }
}
