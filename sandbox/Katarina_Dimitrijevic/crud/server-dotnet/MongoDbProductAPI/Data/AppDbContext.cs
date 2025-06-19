using Microsoft.Extensions.Options;
using MongoDB.Driver;
using MongoDbProductAPI.Domain.Contract;
using MongoDbProductAPI.Domain.Model;

namespace MongoDbProductAPI.Data
{
    public class AppDbContext
    {
        public IMongoCollection<Product> ProductCollection { get; }

        public AppDbContext(IOptions<MongoDBSettings> settings )
        {
            MongoClient client = new MongoClient(settings.Value.ConnectionURI);
            IMongoDatabase database = client.GetDatabase(settings.Value.DatabaseName);
            ProductCollection = database.GetCollection<Product>(settings.Value.CollectionName);
        }
    }
}
