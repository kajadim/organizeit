using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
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

        private static DateTime NowBelgrade()
        {
            var tz = TimeZoneInfo.FindSystemTimeZoneById("Central Europe Standard Time");
            return TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz);
        }

        public async Task<List<Event>> GetByOrganizerId (string organizerId)
        {
            var list = await _events.Find(e => e.OrganizerId == organizerId).ToListAsync();
            return await EnsureFreshStatusList(list);
        }

        public async Task<Event> GetById(string id)
        {
            var e = await _events.Find(e => e.Id == id).FirstOrDefaultAsync();
            return await EnsureFreshStatus(e);
        }

        public async Task<MinimalEventView?> GetMinimalViewById(string eventId)
        {
            if (string.IsNullOrEmpty(eventId) || !ObjectId.TryParse(eventId, out _))
                return null;

            var ev = await _events.Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (ev == null) return null;

            ev = await EnsureFreshStatus(ev);

            return new MinimalEventView
            {
                Id = ev.Id,
                Name = ev.Name,
                Location = ev.Location,
                StartDate = ev.StartDate,
                StartTime = ev.StartTime,
                EndDate = ev.EndDate,
                EndTime = ev.EndTime,
                IsFree = ev.IsFree,
                Status = ev.Status
            };
        }

        public async Task<List<Event>> GetAll()
        {
            var list = await _events.Find(_ => true).ToListAsync();
            return await EnsureFreshStatusList(list);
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
                MaxPeople = dto.IsFree ? 0 : dto.MaxPeople,
                Status = EventStatus.Upcoming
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
                
                var tz = TimeZoneInfo.FindSystemTimeZoneById("Central Europe Standard Time");
                var local = new DateTime(d.Year, d.Month, d.Day, t.Hour, t.Minute, 0, DateTimeKind.Unspecified);
                dt = TimeZoneInfo.ConvertTimeToUtc(local, tz);
                return true;

            }
            dt = default;
            return false;
        }

        private static EventStatus ComputeTemporalStatus(Event e, DateTime nowLocal)
        {
            if (e.Status == EventStatus.Cancelled) return EventStatus.Cancelled;

            if (!TryParseEventDateTime(e.StartDate, e.StartTime, out var starts) ||
                !TryParseEventDateTime(e.EndDate, e.EndTime, out var ends))
            {
                
                return e.Status;
            }

            if (nowLocal < starts) return EventStatus.Upcoming;
            if (nowLocal >= starts && nowLocal <= ends) return EventStatus.Active;
            return EventStatus.Ended;
        }

        private async Task<Event> EnsureFreshStatus(Event e)
        {
            if (e == null) return null;


            var nowLocal = NowBelgrade();
            var computed = ComputeTemporalStatus(e, nowLocal);
            if (computed != e.Status)
            {
                var update = Builders<Event>.Update.Set(x => x.Status, computed);
                await _events.UpdateOneAsync(x => x.Id == e.Id, update);
                e.Status = computed;
            }
            return e;
        }

        private async Task<List<Event>> EnsureFreshStatusList(List<Event> items)
        {
            if (items == null || items.Count == 0) return items;

            var nowLocal = NowBelgrade();
            var writes = new List<WriteModel<Event>>();

            foreach (var e in items)
            {
                var computed = ComputeTemporalStatus(e, nowLocal);
                if (computed != e.Status)
                {
                    e.Status = computed; // osveži i u vraćenom objektu
                    writes.Add(new UpdateOneModel<Event>(
                        Builders<Event>.Filter.Eq(x => x.Id, e.Id),
                        Builders<Event>.Update.Set(x => x.Status, computed)
                    ));
                }
            }

            if (writes.Count > 0)
                await _events.BulkWriteAsync(writes);

            return items;
        }

        public async Task<bool> SetStatusToCancelled(string eventId)
        {
            if (string.IsNullOrEmpty(eventId))
                return false;

            var filter = Builders<Event>.Filter.Eq(e => e.Id, eventId);
            var update = Builders<Event>.Update.Set(e => e.Status, EventStatus.Cancelled);

            var result = await _events.UpdateOneAsync(filter, update);
            return result.ModifiedCount > 0;
        }

    }
}
