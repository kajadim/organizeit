using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;

namespace backend_obe_ap.Models
{
    public class TicketType
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; }

        [BsonElement("EventId")]
        public string EventId { get; set; }

        [BsonElement("Type")]
        public string Type { get; set; }

        [BsonElement("Price")]
        public decimal Price { get; set; }

        [BsonElement("Quantity")]
        public int Quantity { get; set; }

        [BsonElement("Sold")]
        public int Sold { get; set; } = 0;
    }
}
