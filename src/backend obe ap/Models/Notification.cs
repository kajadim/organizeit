using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace backend_obe_ap.Models
{
    public class Notification
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; }
        [BsonElement("UserId")]
        public string UserId { get; set; } = null!;
        [BsonElement("Message")]
        public string Message { get; set; } = null!;
        [BsonElement("Type")]
        public string Type { get; set; }
        [BsonElement("EventId")]
        public string EventId { get; set; }
        [BsonElement("Timestamp")]
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;   

    }
}
