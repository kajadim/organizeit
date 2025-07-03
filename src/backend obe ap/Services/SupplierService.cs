using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace backend_obe_ap.Services
{
    public class SupplierService
    {
        private readonly IMongoCollection<Supplier> _suppliers;
        private readonly IMongoCollection<Resource> _resources;

        public SupplierService(IOptions<MongoDbSettings> settings)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var database = client.GetDatabase(settings.Value.DatabaseName);

            _suppliers = database.GetCollection<Supplier>(settings.Value.SuppliersCollectionName);
            _resources = database.GetCollection<Resource>("Resources");
        }

        public async Task<Supplier?> GetById(string id)
        {
            if (!ObjectId.TryParse(id, out var objectId))
                return null;

            var filter = Builders<Supplier>.Filter.Eq("_id", objectId);
            return await _suppliers.Find(filter).FirstOrDefaultAsync();
        }

        public async Task<List<Resource>?> GetResourcesBySupplierId(string supplierId)
        {
            if (!ObjectId.TryParse(supplierId, out var objectId))
                return null;

            var filter = Builders<Resource>.Filter.Eq("SupplierId", supplierId);
            return await _resources.Find(filter).ToListAsync();
        }

        public async Task<Resource> CreateResource(Resource resource)
        {
            await _resources.InsertOneAsync(resource);
            return resource;
        }
    }
}
