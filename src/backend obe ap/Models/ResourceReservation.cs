using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;

namespace backend_obe_ap.Models
{
    public class ResourceReservation
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; }
        [BsonElement("EventId")]
        public string EventId { get; set; }
        [BsonElement("ResourceId")]
        public string ResourceId { get; set; }
        [BsonElement("Amount")]
        public int Amount { get; set; }
        [BsonElement("Sold")]
        public int Sold { get; set; } = 0;
        [BsonElement("Location")]
        public string Location { get; set; }
        [BsonElement("Latitude")]
        public double Latitude { get; set; }
        [BsonElement("Longitude")]
        public double Longitude { get; set; }
        [BsonElement("TimeFrom")]
        public string? TimeFrom { get; set; }
        [BsonElement("TimeTo")]
        public string? TimeTo { get; set; }
        [BsonElement("SubeventId")]
        public string? SubeventId { get; set; }
        [BsonElement("DateFrom")]
        public string? DateFrom { get; set; }
        [BsonElement("DateTo")]
        public string? DateTo { get; set; }
        [BsonElement("IsForPurchase")]
        public bool IsForPurchase { get; set; }
        [BsonElement("IsFree")]

        public bool IsFree { get; set; }
        [BsonElement("Price")]

        public decimal Price { get; set; }
    }
}
