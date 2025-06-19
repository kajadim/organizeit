using Microsoft.Extensions.Options;
using MongoDB.Driver;
using MongoDbProductAPI.Domain.Constract;
using MongoDbProductAPI.Domain.Model;

namespace MongoDbProductAPI.Data
{
    public class AppDbContext
    {
        public IMongoCollection<Product> ProductColletion {  get; }

        public AppDbContext(IOptions<MongoDBSettings> settings)//podesavanja za bazu
        {

            //konekcioni string

            MongoClient client = new MongoClient(settings.Value.ConnectionURI);
            
            //databaza name

            IMongoDatabase database =client.GetDatabase(settings.Value.DatabaseName);
            
            //kolekcija ime

            ProductColletion = database.GetCollection<Product>(settings.Value.CollectionName);





        }
    }
}
