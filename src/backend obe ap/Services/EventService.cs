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

        public async Task<Event> Create (CreateEventDto dto, string? imageUrl)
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
                ImageUrl = imageUrl,
                IsCanceled = false
            };
            await _events.InsertOneAsync(newEvent);
            return newEvent;
        }

        public async Task<List<Event>> GetByOrganizerId(string organizerId)
        {
            if (string.IsNullOrWhiteSpace(organizerId) || !ObjectId.TryParse(organizerId, out _))
                return new List<Event>();

            try
            {
                return await _events.Find(e => e.OrganizerId == organizerId).ToListAsync();
            }
            catch (Exception)
            {
                return new List<Event>();
            }
        }

        public async Task<Event?> GetById(string id)
        {
            if (string.IsNullOrWhiteSpace(id) || !ObjectId.TryParse(id, out _))
                return null;

            try
            {
                return await _events.Find(e => e.Id == id).FirstOrDefaultAsync();
            }
            catch (Exception)
            {
                return null;
            }
        }

        public async Task<MinimalEventView?> GetMinimalViewById(string eventId)
        {
            if (string.IsNullOrEmpty(eventId) || !ObjectId.TryParse(eventId, out _))
                return null;

            var ev = await _events.Find(e => e.Id == eventId).FirstOrDefaultAsync();
            if (ev == null) return null;

            return new MinimalEventView
            {
                Id = ev.Id,
                Name = ev.Name,
                Location = ev.Location,
                StartDate = ev.StartDate,
                StartTime = ev.StartTime,
                EndDate = ev.EndDate,
                EndTime = ev.EndTime,
                IsFree = ev.IsFree
            };
        }

        public async Task<bool> Update(string id, Event updatedEvent, string organizerId)
        {
            var result = await _events.ReplaceOneAsync(e => e.Id == id && e.OrganizerId == organizerId, updatedEvent);
            return result.ModifiedCount > 0;
        }


        public async Task<List<Event>> GetAll()
        {
            try
            {
                var now = NowBelgrade();
                var today = now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                var nowTime = now.ToString("HH:mm", CultureInfo.InvariantCulture);

                var notCanceled = Builders<Event>.Filter.Eq(e => e.IsCanceled, false);
                var startInFuture = Builders<Event>.Filter.Or(
                    Builders<Event>.Filter.Gt(e => e.StartDate, today),
                    Builders<Event>.Filter.And(
                        Builders<Event>.Filter.Eq(e => e.StartDate, today),
                        Builders<Event>.Filter.Gt(e => e.StartTime, nowTime)
                    )
                );

                var filter = Builders<Event>.Filter.And(notCanceled, startInFuture);
                return await _events.Find(filter).ToListAsync();
            }
            catch
            {
                return new List<Event>();
            }
        }


        public async Task<bool> Delete(string id)
        {
            if (string.IsNullOrWhiteSpace(id) || !ObjectId.TryParse(id, out _))
                return false;
            try
            {
               
                var ev = await _events.Find(e => e.Id == id).FirstOrDefaultAsync();
                if (ev == null) return false;

               
                var canDelete = ev.IsCanceled;

                if (!canDelete)
                {
                    
                    if (!TryParseEventDateTime(ev.EndDate, ev.EndTime, out var endLocal))
                        return false; 

                    var nowLocal = NowBelgrade();
                    canDelete = nowLocal >= endLocal; 
                }

                if (!canDelete) return false;

                var result = await _events.DeleteOneAsync(e => e.Id == id);
                return result.DeletedCount > 0;
            }
            catch
            {
                return false;
            }
        }


        private static DateTime NowBelgrade()
        {
            var tz = TimeZoneInfo.FindSystemTimeZoneById("Central Europe Standard Time");
            return TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz);
        }

        private static bool TryParseEventDateTime(string dateStr, string timeStr, out DateTime dt)
        {
            var okDate = DateTime.TryParseExact(
                dateStr, "yyyy-MM-dd", CultureInfo.InvariantCulture,
                DateTimeStyles.None, out var d);

            var okTime = DateTime.TryParseExact(
                timeStr, "HH:mm", CultureInfo.InvariantCulture,
                DateTimeStyles.None, out var t);

            if (okDate && okTime)
            {
                dt = new DateTime(
                    d.Year, d.Month, d.Day,
                    t.Hour, t.Minute, 0,
                    DateTimeKind.Unspecified);

                return true;
            }

            dt = default;
            return false;
        }

        public async Task<bool> IsActiveAsync(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId) || !ObjectId.TryParse(eventId, out _))
                return false;

            try
            {
                var ev = await _events.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null) return false;

                if (ev.IsCanceled) return false;

                if (!TryParseEventDateTime(ev.StartDate, ev.StartTime, out var startLocal)) return false;
                if (!TryParseEventDateTime(ev.EndDate, ev.EndTime, out var endLocal)) return false;

                var nowLocal = NowBelgrade();

                return nowLocal >= startLocal && nowLocal <= endLocal;
            }
            catch
            {
                return false;
            }
        }

        public async Task<bool> SetStatusToCancelled(string eventId)
        {
            if (string.IsNullOrWhiteSpace(eventId) || !ObjectId.TryParse(eventId, out _))
                return false;

            try
            {
                var ev = await _events.Find(e => e.Id == eventId).FirstOrDefaultAsync();
                if (ev == null) return false;

                if (ev.IsCanceled) return false;

                if (!TryParseEventDateTime(ev.StartDate, ev.StartTime, out var startLocal))
                    return false; 

                var nowLocal = NowBelgrade();

                if (nowLocal >= startLocal)
                    return false;

                var filter = Builders<Event>.Filter.Eq(e => e.Id, eventId);
                var update = Builders<Event>.Update.Set(e => e.IsCanceled, true);

                var result = await _events.UpdateOneAsync(filter, update);
                return result.ModifiedCount > 0;

            }
            catch (Exception)
            {
                return false;
            }
        }

        public async Task<bool> UpdateZoneAsync(string eventId, double latitude, double longitude, int zoneRadius)
        {
            if (string.IsNullOrWhiteSpace(eventId) || !ObjectId.TryParse(eventId, out _))
                return false;

            if (zoneRadius < 0) return false;
            if (latitude < -90 || latitude > 90) return false;
            if (longitude < -180 || longitude > 180) return false;

            var filter = Builders<Event>.Filter.Eq(e => e.Id, eventId);
            var update = Builders<Event>.Update
                .Set(e => e.Latitude, latitude)
                .Set(e => e.Longitude, longitude)
                .Set(e => e.ZoneRadius, zoneRadius);

            var result = await _events.UpdateOneAsync(filter, update);
            return result.IsAcknowledged && result.MatchedCount > 0;
        }


    }
}
