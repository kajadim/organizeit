using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace backend_obe_ap.Models
{
    public class Resource
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; }

        [BsonElement("SupplierId")]
        public string SupplierId { get; set; }

        [BsonElement("Type")]
        public string Type { get; set; }

        [BsonElement("TotalAmount")]
        public int TotalAmount { get; set; }

        [BsonElement("Description")]
        public string Description { get; set; }

        [BsonElement("Reservations")]
        public List<ResourceReservation> Reservations { get; set; } = new();
    }
}
