using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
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
    }
}
