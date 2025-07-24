using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public class SubeventService
    {
        private readonly IMongoCollection<Subevent> _subevents;

        public SubeventService(IOptions<MongoDbSettings> settings)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var database = client.GetDatabase(settings.Value.DatabaseName);
            _subevents = database.GetCollection<Subevent>(settings.Value.SubeventsCollectionName);
        }

        public async Task<List<SubeventDto>> GetByEventId(string eventId)
        {
            var subevents = await _subevents.Find(s => s.EventId == eventId).ToListAsync();
            return subevents.Select(s => new SubeventDto
            {
                Id = s.Id,
                EventId = s.EventId,
                Name = s.Name,
                Location = s.Location,
                Latitude = s.Latitude,
                Longitude = s.Longitude,
                DateFrom = s.DateFrom,
                DateTo = s.DateTo,
                TimeFrom = s.TimeFrom,
                TimeTo = s.TimeTo
            }).ToList();
        }

        public async Task<SubeventDto?> GetById(string id)
        {
            var subevent = await _subevents.Find(s => s.Id == id).FirstOrDefaultAsync();
            if (subevent == null) return null;

            return new SubeventDto
            {
                Id = subevent.Id,
                EventId = subevent.EventId,
                Name = subevent.Name,
                Location = subevent.Location,
                Latitude = subevent.Latitude,
                Longitude = subevent.Longitude,
                DateFrom = subevent.DateFrom,
                DateTo = subevent.DateTo,
                TimeFrom = subevent.TimeFrom,
                TimeTo = subevent.TimeTo
            };
        }

        public async Task<SubeventDto> AddSubevent(AddSubeventDto dto)
        {
            var db = _subevents.Database;
            var eventsCollection = db.GetCollection<Event>("Events"); 
            var parentEvent = await eventsCollection.Find(e => e.Id == dto.EventId).FirstOrDefaultAsync();
            if (parentEvent == null)
                throw new Exception("Event not found!");

            var zoneCenter = (parentEvent.Latitude ?? 0, parentEvent.Longitude ?? 0);
            var radius = parentEvent.ZoneRadius ?? 0;
            var pin = (dto.Latitude, dto.Longitude);
            var distance = GetDistanceMeters(zoneCenter, pin);

            if (distance > radius)
                throw new Exception("Subevent location is outside the event zone!");

            var subevent = new Subevent
            {
                EventId = dto.EventId,
                Name = dto.Name,
                Location = dto.Location,
                Latitude = dto.Latitude,
                Longitude = dto.Longitude,
                DateFrom = dto.DateFrom,
                DateTo = dto.DateTo,
                TimeFrom = dto.TimeFrom,
                TimeTo = dto.TimeTo
            };
            await _subevents.InsertOneAsync(subevent);

            return new SubeventDto
            {
                Id = subevent.Id,
                EventId = subevent.EventId,
                Name = subevent.Name,
                Location = subevent.Location,
                Latitude = subevent.Latitude,
                Longitude = subevent.Longitude,
                DateFrom = subevent.DateFrom,
                DateTo = subevent.DateTo,
                TimeFrom = subevent.TimeFrom,
                TimeTo = subevent.TimeTo
            };
        }

        private static double GetDistanceMeters((double lat, double lng) a, (double lat, double lng) b)
        {
            var R = 6371000.0;
            var lat1 = a.lat * Math.PI / 180;
            var lat2 = b.lat * Math.PI / 180;
            var dLat = (b.lat - a.lat) * Math.PI / 180;
            var dLng = (b.lng - a.lng) * Math.PI / 180;
            var aa = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                     Math.Cos(lat1) * Math.Cos(lat2) *
                     Math.Sin(dLng / 2) * Math.Sin(dLng / 2);
            var c = 2 * Math.Atan2(Math.Sqrt(aa), Math.Sqrt(1 - aa));
            return R * c;
        }

    }
}
