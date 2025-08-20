using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public class SubeventService
    {
        private readonly IMongoCollection<Subevent> _subevents;
        private readonly IMongoCollection<ResourceReservation> _reservations;
        private readonly EventService _eventService;

        public SubeventService(IOptions<MongoDbSettings> settings, EventService eventService)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var database = client.GetDatabase(settings.Value.DatabaseName);
            _subevents = database.GetCollection<Subevent>(settings.Value.SubeventsCollectionName);
            _reservations = database.GetCollection<ResourceReservation>("ResourceReservations");
            _eventService = eventService;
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
            var parentEvent = await _eventService.GetById(dto.EventId); 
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

        public async Task<bool> EditSubevent(EditSubeventDto dto)
        {
            var filter = Builders<Subevent>.Filter.Eq(s => s.Id, dto.Id);
            var update = Builders<Subevent>.Update
                .Set(s => s.Name, dto.Name)
                .Set(s => s.DateFrom, dto.DateFrom)
                .Set(s => s.DateTo, dto.DateTo)
                .Set(s => s.TimeFrom, dto.TimeFrom)
                .Set(s => s.TimeTo, dto.TimeTo)
                .Set(s => s.Latitude, dto.Latitude)
                .Set(s => s.Longitude, dto.Longitude)
                .Set(s => s.Location, dto.Location);

            var result = await _subevents.UpdateOneAsync(filter, update);

            var reservationFilter = Builders<ResourceReservation>.Filter.Eq(r => r.SubeventId, dto.Id);
            var reservationUpdate = Builders<ResourceReservation>.Update
                .Set(r => r.Location, dto.Location)
                .Set(r => r.Latitude, dto.Latitude)
                .Set(r => r.Longitude, dto.Longitude);

            await _reservations.UpdateManyAsync(reservationFilter, reservationUpdate);

            return result.ModifiedCount > 0;
        }

        public async Task<bool> DeleteSubevent(string subeventId)
        {
            var result = await _subevents.DeleteOneAsync(s => s.Id == subeventId);
            return result.DeletedCount > 0;
        }

        public async Task<MinimalSubeventView> GetMinimalSubeventView(string subeventId)
        {
            var subevent = await _subevents.Find(s => s.Id == subeventId).FirstOrDefaultAsync();
            if (subevent == null)
                return null;
            var eventName = _eventService.GetById(subevent.EventId).Result.Name;

            var minimalSubevent = new MinimalSubeventView
            {
                EventId = subevent.EventId,
                EventName = eventName,
                Name = subevent.Name,
                Location = subevent.Location,
                DateFrom = subevent.DateFrom,
                DateTo = subevent.DateTo,
                TimeFrom = subevent.TimeFrom,
                TimeTo = subevent.TimeTo
            };

            return minimalSubevent;
        }

        public async Task<bool> DeleteByEventId(string eventId)
        {
            // Ako koristiš ObjectId za EventId, validiraj ga;
            // ako ti je EventId plain string, slobodno ukloni TryParse deo.
            if (string.IsNullOrWhiteSpace(eventId) || !ObjectId.TryParse(eventId, out _))
                return false;

            try
            {
                var filter = Builders<Subevent>.Filter.Eq(s => s.EventId, eventId);
                var result = await _subevents.DeleteManyAsync(filter);

                // Vraćamo true čim je operacija ACK-ovana,
                // bez obzira na DeletedCount (može biti 0 i to nije greška).
                return result.IsAcknowledged;
            }
            catch
            {
                return false;
            }
        }
    }
}
