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
       
        public async Task<bool> ReserveResource(ReserveResourceDto dto)
        {
            var resource = await _resources.Find(r => r.Id == dto.ResourceId).FirstOrDefaultAsync();
            if (resource == null)
                return false;

            int sumReserved = resource.Reservations.Sum(r => r.Amount);
            if (resource.TotalAmount - sumReserved < dto.Amount)
                return false;

            var existing = resource.Reservations.FirstOrDefault(r =>
                r.EventId == dto.EventId &&
                r.Subevent == dto.Subevent &&
                r.TimeFrom == dto.TimeFrom &&
                r.TimeTo == dto.TimeTo &&
                r.Location == dto.Location
            );

            if (existing != null)
            {
                var filter = Builders<Resource>.Filter.And(
                    Builders<Resource>.Filter.Eq(r => r.Id, dto.ResourceId),
                    Builders<Resource>.Filter.ElemMatch(r => r.Reservations,
                        x => x.EventId == dto.EventId &&
                             x.Subevent == dto.Subevent &&
                             x.TimeFrom == dto.TimeFrom &&
                             x.TimeTo == dto.TimeTo &&
                             x.Location == dto.Location
                    )
                );
                var update = Builders<Resource>.Update.Inc("Reservations.$.Amount", dto.Amount);
                var res = await _resources.UpdateOneAsync(filter, update);
                return res.ModifiedCount > 0;
            }
            else
            {
                var newReservation = new ResourceReservation
                {
                    EventId = dto.EventId,
                    Amount = dto.Amount,
                    Location = dto.Location,
                    TimeFrom = dto.TimeFrom,
                    TimeTo = dto.TimeTo,
                    Subevent = dto.Subevent
                };
                var update = Builders<Resource>.Update.Push("Reservations", newReservation);
                await _resources.UpdateOneAsync(r => r.Id == dto.ResourceId, update);
                return true;
            }
        }

        public async Task<List<Resource>> GetReservedBySupplier(string supplierId)
        {
            if (!ObjectId.TryParse(supplierId, out _))
                return null;

            var filter = Builders<Resource>.Filter.Eq(r => r.SupplierId, supplierId);
            var all = await _resources.Find(filter).ToListAsync();
            return all.Where(r => r.Reservations.Sum(x => x.Amount) > 0).ToList();
        }
        public async Task<List<Resource>> GetUnreservedBySupplier(string supplierId)
        {
            if (!ObjectId.TryParse(supplierId, out _))
                return null;

            var filter = Builders<Resource>.Filter.Eq(r => r.SupplierId, supplierId);
            var all = await _resources.Find(filter).ToListAsync();
            return all.Where(r => (r.TotalAmount - r.Reservations.Sum(x => x.Amount)) > 0).ToList(); 
        }

        public async Task <List<ResourceReservationView>> GetReservationsByEventId(string eventId)
        {
            if (!ObjectId.TryParse(eventId, out _))
                return null;
            var resources = await _resources.Find(_ => true).ToListAsync();
            var result = new List<ResourceReservationView>();

            foreach (var res in resources)
            {
                int totalReserved = res.Reservations.Sum(x => x.Amount);
                foreach (var rez in res.Reservations.Where(x => x.EventId == eventId))
                {
                    result.Add(new ResourceReservationView
                    {
                        ResourceId = res.Id,
                        ResourceType = res.Type,
                        ResourceDescription = res.Description,
                        Amount = rez.Amount,
                        SupplierId = res.SupplierId,
                        Subevent = rez.Subevent,
                        Location = rez.Location,
                        TimeFrom = rez.TimeFrom,
                        TimeTo = rez.TimeTo,
                        TotalAmount = res.TotalAmount,
                        TotalReserved = totalReserved
                    });
                }
            }
            return result;
        }

        public async Task<List<Resource>> GetBySupplierIdRaw(string supplierId)
        {
            if (!ObjectId.TryParse(supplierId, out _))
                return null;
            return await _resources.Find(r => r.SupplierId == supplierId).ToListAsync();
        }

        public async Task<bool> DeleteReservationAsync(DeleteReservationDto dto)
        {
            var filter = Builders<Resource>.Filter.Eq(r => r.Id, dto.ResourceId);
            var update = Builders<Resource>.Update.PullFilter("Reservations",
                Builders<ResourceReservation>.Filter.And(
                    Builders<ResourceReservation>.Filter.Eq(x => x.Subevent, dto.Subevent),
                    Builders<ResourceReservation>.Filter.Eq(x => x.TimeFrom, dto.TimeFrom),
                    Builders<ResourceReservation>.Filter.Eq(x => x.TimeTo, dto.TimeTo)
                ));
            var result = await _resources.UpdateOneAsync(filter, update);
            return result.ModifiedCount > 0;
        }

        public async Task<bool> EditReservationAsync(EditReservationDto dto)
        {
            var filterFind = Builders<Resource>.Filter.And(
                Builders<Resource>.Filter.Eq(r => r.Id, dto.ResourceId),
                Builders<Resource>.Filter.ElemMatch(r => r.Reservations,
                    x => x.Subevent == dto.OldSubevent &&
                         x.TimeFrom == dto.OldTimeFrom &&
                         x.TimeTo == dto.OldTimeTo &&
                         x.Location == dto.OldLocation
                )
            );
            var resource = await _resources.Find(filterFind).FirstOrDefaultAsync();
            var reservation = resource?.Reservations.FirstOrDefault(x =>
                x.Subevent == dto.OldSubevent &&
                x.TimeFrom == dto.OldTimeFrom &&
                x.TimeTo == dto.OldTimeTo &&
                x.Location == dto.OldLocation
            );

            if (reservation != null &&
                reservation.Location == dto.Location &&
                reservation.TimeFrom == dto.TimeFrom &&
                reservation.TimeTo == dto.TimeTo &&
                reservation.Subevent == dto.Subevent)
            {
                return true;
            }

            var filter = Builders<Resource>.Filter.And(
                Builders<Resource>.Filter.Eq(r => r.Id, dto.ResourceId),
                Builders<Resource>.Filter.ElemMatch(r => r.Reservations,
                    x => x.Subevent == dto.OldSubevent &&
                         x.TimeFrom == dto.OldTimeFrom &&
                         x.TimeTo == dto.OldTimeTo &&
                         x.Location == dto.OldLocation
                )
            );

            var update = Builders<Resource>.Update
                .Set("Reservations.$.Location", dto.Location)
                .Set("Reservations.$.TimeFrom", dto.TimeFrom)
                .Set("Reservations.$.TimeTo", dto.TimeTo)
                .Set("Reservations.$.Subevent", dto.Subevent);

            var result = await _resources.UpdateOneAsync(filter, update);
            return result.ModifiedCount > 0;
        }
    }

}


