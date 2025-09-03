using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public class TicketTypeService
    {
        private readonly IMongoCollection<TicketType> _ticketTypes;

        public TicketTypeService(IOptions<MongoDbSettings> settings)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var db = client.GetDatabase(settings.Value.DatabaseName);
            _ticketTypes = db.GetCollection<TicketType>("TicketTypes");
        }
        public async Task<List<TicketType>> GetAvailableByEvent(string eventId)
        {
            var filter = Builders<TicketType>.Filter.And(
                Builders<TicketType>.Filter.Eq(tt => tt.EventId, eventId),
                Builders<TicketType>.Filter.Where(tt => tt.Quantity > tt.Sold)
            );

            return await _ticketTypes.Find(filter).ToListAsync();
        }

        public async Task<TicketStatsDto> GetStatsByEventAsync(string eventId)
        {
            var filter = Builders<TicketType>.Filter.Eq(tt => tt.EventId, eventId);
            var types = await _ticketTypes.Find(filter).ToListAsync();

            var totalSold = types.Sum(tt => tt.Sold);
            var totalQuantity = types.Sum(tt => tt.Quantity);
            var totalRevenue = types.Sum(tt => tt.Sold * tt.Price);
            var totalRemaining = totalQuantity - totalSold;

            return new TicketStatsDto
            {
                TotalSold = totalSold,
                TotalRemaining = totalRemaining,
                TotalRevenue = totalRevenue
            };
        }


        public async Task AddManyAsync(List<TicketTypeDto> ticketDtos)
        {
            var tickets = ticketDtos.Select(t => new TicketType
            {
                EventId = t.EventId,
                Type = t.Type,
                Price = t.Price,
                Quantity = t.Quantity,
                Sold = t.Sold
            }).ToList();
            await _ticketTypes.InsertManyAsync(tickets);
        }

        public async Task<List<TicketType>> GetByEventId(string eventId)
        {
            return await _ticketTypes.Find(t => t.EventId == eventId).ToListAsync();
        }

        public async Task<TicketType> GetById(string ticketTypeId)
        {
            return await _ticketTypes.Find(t => t.Id == ticketTypeId).FirstOrDefaultAsync();
        }

        public async Task<bool> TryIncrementSold(IClientSessionHandle session, string id, int amount)
        {
            var tt = await _ticketTypes.Find(session, x => x.Id == id).FirstOrDefaultAsync();
            if (tt == null || tt.Sold + amount > tt.Quantity)
                return false;   // nema dovoljno karata

            var oldSold = tt.Sold;

            //
            var filter = Builders<TicketType>.Filter.And(
                Builders<TicketType>.Filter.Eq(x => x.Id, id),
                Builders<TicketType>.Filter.Eq(x => x.Sold, oldSold)
            );
            var update = Builders<TicketType>.Update.Inc(x => x.Sold, amount);

            var res = await _ticketTypes.UpdateOneAsync(session, filter, update);
            return res.ModifiedCount > 0;
        }


        public async Task<TicketType> GetByIdTrans(IClientSessionHandle session, string id)
        {
            return await _ticketTypes.Find(session, tt => tt.Id == id).FirstOrDefaultAsync();
        }

        public async Task<bool> DeleteByEventId(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId) || !ObjectId.TryParse(eventId, out _))
                return false;

            try
            {
                var filter = Builders<TicketType>.Filter.Eq(t => t.EventId, eventId);
                var result = await _ticketTypes.DeleteManyAsync(filter);
                return result.IsAcknowledged; // true čak i kad je DeletedCount = 0
            }
            catch
            {
                return false;
            }
        }
        public async Task<long> GetTotalSoldByEventId(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId) || !ObjectId.TryParse(eventId, out _))
                return 0;

            var filter = Builders<TicketType>.Filter.Eq(t => t.EventId, eventId);

            var tickets = await _ticketTypes.Find(filter).ToListAsync();

            long totalSold = 0;
            foreach (var ticket in tickets)
            {
                totalSold += ticket.Sold;
            }

            return totalSold;
        }

        public async Task<bool> UpdateTypeAndQuantityAsync(string id, string newType, int newQuantity)
        {
            var tt = await _ticketTypes.Find(x => x.Id == id).FirstOrDefaultAsync();
            if (tt == null) return false;

            // PRE: if (newQuantity <= tt.Sold) return false;
            // POSLE: dozvoli JEDNAKO sold
            if (newQuantity < tt.Sold) return false;

            var update = Builders<TicketType>.Update
                .Set(x => x.Type, newType)
                .Set(x => x.Quantity, newQuantity);

            var res = await _ticketTypes.UpdateOneAsync(x => x.Id == id, update);
            return res.ModifiedCount > 0;
        }
        public async Task<bool> ResetTicketsByEventId(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId) || !ObjectId.TryParse(eventId, out _))
                return false;

            try
            {
                var tickets = await _ticketTypes.Find(t => t.EventId == eventId).ToListAsync();
                if (!tickets.Any()) return false;

                foreach (var t in tickets)
                {
                    var filter = Builders<TicketType>.Filter.Eq(x => x.Id, t.Id);
                    var update = Builders<TicketType>.Update
                        .Set(x => x.Quantity, t.Quantity + t.Sold)
                        .Set(x => x.Sold, 0);

                    await _ticketTypes.UpdateOneAsync(filter, update);
                }

                return true;
            }
            catch (Exception ex)
            {
                return false;
            }
        }

    }
}
