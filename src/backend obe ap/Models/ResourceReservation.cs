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
        public int Sold { get; set; } = 0;
        public string Location { get; set; }
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public string? TimeFrom { get; set; }
        public string? TimeTo { get; set; }
        public string? SubeventId { get; set; }
        public string? DateFrom { get; set; }
        public string? DateTo { get; set; }
        public bool IsForPurchase { get; set; }

        public bool IsFree { get; set; }

        public decimal Price { get; set; }
    }
}
