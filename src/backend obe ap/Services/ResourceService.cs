using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace backend_obe_ap.Services
{
    public class ResourceService
    {
        private readonly IMongoCollection<Resource> _resources;

        public ResourceService(IOptions<MongoDbSettings> settings)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var database = client.GetDatabase(settings.Value.DatabaseName);
            _resources = database.GetCollection<Resource>(settings.Value.ResourcesCollectionName);
        }

        public async Task<List<Resource>> GetResourcesBySupplierId(string supplierId)
        {
            var filter = Builders<Resource>.Filter.Eq(r => r.SupplierId, supplierId);
            return await _resources.Find(filter).ToListAsync();
        }

        public async Task<Resource> CreateResource(Resource resource)
        {
            await _resources.InsertOneAsync(resource);
            return resource;
        }
    }
}
