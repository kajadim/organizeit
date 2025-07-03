using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace backend_obe_ap.Models
{
    public class Resource
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; }

        public string SupplierId { get; set; }
        public string Name { get; set; }
        public string Description { get; set; }

        public string ResourceType { get; set; }
        public int Amount { get; set; }
        public string LocationOnEvent { get; set; }
        public string TimeFrom { get; set; }
        public string TimeTo { get; set; }
        public bool IsReserved { get; set; } = false;
    }
}
