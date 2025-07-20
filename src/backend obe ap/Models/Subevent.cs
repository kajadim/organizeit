using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;

namespace backend_obe_ap.Models
{
    public class Subevent
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; }

        [BsonElement("EventId")]
        [BsonRepresentation(BsonType.ObjectId)]
        public string EventId { get; set; }

        [BsonElement("Name")]
        public string Name { get; set; }

        [BsonElement("Latitude")]  
        public double Latitude { get; set; }

        [BsonElement("Longitude")]    
        public double Longitude { get; set; }

        [BsonElement("DateFrom")]
        public string DateFrom { get; set; } 
        
        [BsonElement("DateTo")]
        public string DateTo { get; set; }   

        [BsonElement("TimeFrom")]
        public string TimeFrom { get; set; } 

        [BsonElement("TimeTo")]
        public string TimeTo { get; set; }   
    }
}
