using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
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

        public async Task<bool> TryIncrementSoldAsync(string ticketTypeId)
        {
            var filter = Builders<TicketType>.Filter.And(
                Builders<TicketType>.Filter.Eq(t => t.Id, ticketTypeId),
                Builders<TicketType>.Filter.Where(t => t.Sold < t.Quantity)
            );

            var update = Builders<TicketType>.Update.Inc(t => t.Sold, 1);

            var result = await _ticketTypes.FindOneAndUpdateAsync(filter, update);

            return result != null; // null -> nije uspeo
        }
    }
}
