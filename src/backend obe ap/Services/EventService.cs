using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public class EventService
    {
        private readonly IMongoCollection<Event> _events;
        
        public EventService(IOptions<MongoDbSettings> settings)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var db = client.GetDatabase(settings.Value.DatabaseName);
            _events = db.GetCollection<Event>(settings.Value.EventsCollectionName);
        }

        public async Task<List<Event>> GetByOrganizerId (string organizerId)
        {
            return await _events.Find(e => e.OrganizerId == organizerId).ToListAsync();
        }

        public async Task<Event> GetById(string id)
        {
            return await _events.Find(e => e.Id == id).FirstOrDefaultAsync();
        }

        public async Task<List<Event>> GetAll()
        {
            return await _events.Find(_ => true).ToListAsync();
        }

        public async Task<Event> Create (CreateEventDto dto)
        {
            var newEvent = new Event
            {
                OrganizerId = dto.OrganizerId,
                Name = dto.Name,
                Type = dto.Type,
                Description = dto.Description,
                Location = dto.Location,
                Latitude = dto.Latitude,
                Longitude = dto.Longitude,
                StartDate = dto.StartDate,
                StartTime = dto.StartTime,
                EndDate = dto.EndDate,
                EndTime = dto.EndTime,
                IsFree = dto.IsFree,
                TicketTypes = dto.IsFree ? new List<TicketType>() : dto.TicketTypes.Select(t => new TicketType
                {
                    Type = t.Type,
                    Price = t.Price,
                    Quantity = t.Quantity
                }).ToList(),
                MaxPeople = dto.IsFree ? 0 : dto.MaxPeople
            };
            await _events.InsertOneAsync(newEvent);
            return newEvent;
        }

        public async Task<bool> Update (string id, Event updatedEvent, string organizerId)
        {
            var result = await _events.ReplaceOneAsync(e => e.Id == id && e.OrganizerId == organizerId, updatedEvent);
            return result.ModifiedCount > 0;
        }

        public async Task <bool> Delete (string id, string organizerId)
        {
            var result = await _events.DeleteOneAsync(e => e.Id == id && e.OrganizerId == organizerId);
            return result.DeletedCount > 0;
        }
    }
}
