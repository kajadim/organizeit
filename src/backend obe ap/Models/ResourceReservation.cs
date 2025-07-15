using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;

namespace backend_obe_ap.Models
{
    public class ResourceReservation
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; }
        public string EventId { get; set; }
        public string ResourceId { get; set; }
        public int Amount { get; set; }
        public string? Location { get; set; }
        public string? TimeFrom { get; set; }
        public string? TimeTo { get; set; }
        public string? Subevent { get; set; }
    }
}
