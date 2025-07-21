using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Xml;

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

        public async Task<Resource> AddResource(AddResourceDto dto, string supplierId)
        {
            if (dto.TotalAmount < 0)
                throw new ArgumentException( "Resource amount must be non‑negative.", nameof(dto.TotalAmount));

            var filter = Builders<Resource>.Filter.And(
                Builders<Resource>.Filter.Eq(x => x.SupplierId, supplierId),
                Builders<Resource>.Filter.Eq(x => x.Type, dto.Type),
                Builders<Resource>.Filter.Eq(x => x.Description, dto.Description)
            );

            var existing = await _resources.Find(filter).FirstOrDefaultAsync();

            if (existing != null)
            {
                var update = Builders<Resource>.Update.Inc(x => x.TotalAmount, dto.TotalAmount);
                await _resources.UpdateOneAsync(filter, update);
                existing.TotalAmount += dto.TotalAmount;
                return existing;
            }
            else
            {
                var resource = new Resource
                {
                    SupplierId = supplierId,
                    Type = dto.Type,
                    Description = dto.Description,
                    TotalAmount = dto.TotalAmount
                };
                await _resources.InsertOneAsync(resource);
                return resource;
            }
        }

        public async Task<List<Resource>> GetBySupplierIdRaw(string supplierId)
        {
            if (!ObjectId.TryParse(supplierId, out _))
                return null;
            return await _resources.Find(r => r.SupplierId == supplierId).ToListAsync();
        }


        public async Task<Resource> GetById(string resourceId)
        {
            return await _resources.Find(u => u.Id == resourceId).FirstOrDefaultAsync();
        }
        
    }

}


