using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using System.Net.Sockets;

namespace backend_obe_ap.Models
{
    public class Event
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; }

        [BsonElement("OrganizerId")]
        public string OrganizerId { get; set; }

        [BsonElement("Name")]
        public string Name { get; set; }

        [BsonElement("Type")]
        public string Type { get; set; }

        [BsonElement("Description")]
        public string Description { get; set; }

        [BsonElement("Location")]
        public string Location { get; set; }

        [BsonElement("Latitude")]
        public double? Latitude { get; set; }

        [BsonElement("Longitude")]
        public double? Longitude { get; set; }

        [BsonElement("MaxPeople")]
        public int MaxPeople { get; set; }

        [BsonElement("StartDate")]
        public string StartDate { get; set; }

        [BsonElement("StartTime")]
        public string StartTime { get; set; }

        [BsonElement("EndDate")]
        public string EndDate { get; set; }

        [BsonElement("EndTime")]
        public string EndTime { get; set; }

        [BsonElement("IsFree")]
        public bool IsFree { get; set; }

        [BsonElement("TicketTypes")]
        public List<TicketType> TicketTypes { get; set; }

    }

    public class TicketType
    {
        [BsonElement("Type")]
        public string Type { get; set; }

        [BsonElement("Price")]
        public decimal Price { get; set; }

        [BsonElement("Quantity")]
        public int Quantity { get; set; }
    }
}
