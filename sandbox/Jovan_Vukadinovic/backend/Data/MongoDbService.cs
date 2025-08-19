using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace backend.Data
{
    public class MongoDbService
    {
        public IMongoDatabase Database { get; }

        public MongoDbService(IConfiguration config)
        {
            var client = new MongoClient(config["MongoDbSettings:ConnectionString"]);
            Database = client.GetDatabase(config["MongoDbSettings:DatabaseName"]);
        }
    }
}