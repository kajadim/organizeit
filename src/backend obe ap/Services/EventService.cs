using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MongoDB.Driver;
using System.Globalization;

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
                ZoneRadius = dto.ZoneRadius,
                StartDate = dto.StartDate,
                StartTime = dto.StartTime,
                EndDate = dto.EndDate,
                EndTime = dto.EndTime,
                IsFree = dto.IsFree,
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

        private static bool TryParseEventDateTime(string dateStr, string timeStr, out DateTime dt)
        {
            var okDate = DateTime.TryParseExact(dateStr, "yyyy-MM-dd", CultureInfo.InvariantCulture,
                DateTimeStyles.None, out var d);
            var okTime = DateTime.TryParseExact(timeStr, "HH:mm", CultureInfo.InvariantCulture,
                DateTimeStyles.None, out var t);

            if (okDate && okTime)
            {
                dt = new DateTime(d.Year, d.Month, d.Day, t.Hour, t.Minute, 0, DateTimeKind.Local);
                return true;
            }

            dt = default;
            return false;
        }
        private static EventStatus ComputeStatusIfNotCancelled(Event e, DateTime nowLocal)
        {
            if (e.Status == EventStatus.Cancelled)
                return EventStatus.Cancelled;

            if (!TryParseEventDateTime(e.StartDate, e.StartTime, out var starts) ||
                !TryParseEventDateTime(e.EndDate, e.EndTime, out var ends))
            {
               
                return e.Status;
            }

            if (nowLocal < starts) return EventStatus.Upcoming;
            if (nowLocal >= starts && nowLocal <= ends) return EventStatus.Active;
            return EventStatus.Ended;
        }

        private static Event WithComputedStatus(Event e)
        {
            var tz = TimeZoneInfo.FindSystemTimeZoneById("Central Europe Standard Time");
            var nowLocal = TimeZoneInfo.ConvertTime(DateTime.UtcNow, tz);
            var computed = ComputeStatusIfNotCancelled(e, nowLocal);
            e.Status = computed;
            return e;
        }

        public async Task<Event> GetByIdWithComputedStatus(string id)
        {
            var e = await GetById(id);
            return e is null ? null : WithComputedStatus(e);
        }

        public async Task<List<Event>> GetAllWithComputedStatus()
        {
            var list = await GetAll();
            return list.Select(WithComputedStatus).ToList();
        }

    }
}
