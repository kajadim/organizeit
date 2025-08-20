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

        public SupplierService(IOptions<MongoDbSettings> settings)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var database = client.GetDatabase(settings.Value.DatabaseName);

            _suppliers = database.GetCollection<Supplier>(settings.Value.SuppliersCollectionName);
        }

        public async Task<Supplier?> GetById(string id)
        {
            if (!ObjectId.TryParse(id, out var objectId))
                return null;

            var filter = Builders<Supplier>.Filter.Eq("_id", objectId);
            return await _suppliers.Find(filter).FirstOrDefaultAsync();
        }

        public async Task<Supplier?> GetByEmail(string email)
        {

            return await _suppliers.Find(s => s.Email == email).FirstOrDefaultAsync();
        }

        public async Task<List<Supplier>> GetAllSuppliers()
        {
            return await _suppliers.Find(_ => true).ToListAsync();
        }
    }
}
