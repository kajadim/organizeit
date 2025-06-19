using CrudDotnetApi.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace CrudDotnetApi.Services
{
    public class ItemService
    {
        private readonly IMongoCollection<Item> _items;

        public ItemService(IOptions<MongoDbSettings> mongoDbSettings)
        {
            var client = new MongoClient(mongoDbSettings.Value.ConnectionString);
            var database = client.GetDatabase(mongoDbSettings.Value.DatabaseName);
            _items = database.GetCollection<Item>(mongoDbSettings.Value.CollectionName);
        }

        public async Task<List<Item>> GetAllAsync()
        {
            return await _items.Find(_ => true).ToListAsync();
        }

        public async Task CreateAsync(Item item)
        {
            item.Id = Guid.NewGuid().ToString();
            await _items.InsertOneAsync(item);
        }

        public async Task<bool> DeleteAsync(string id)
        {
            var result = await _items.DeleteOneAsync(i => i.Id == id);
            return result.DeletedCount > 0;
        }

        public async Task<bool> UpdateAsync(string id, Item updatedItem)
        {
            updatedItem.Id = id; // Obezbeđuje da ID ostane isti
            var result = await _items.ReplaceOneAsync(
                item => item.Id == id,
                updatedItem
            );
            return result.ModifiedCount > 0;
        }
    }
}
