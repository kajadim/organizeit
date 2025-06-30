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

        public string OrganizerId { get; set; }
        public string Name { get; set; }
        public string Type { get; set; }
        public string Description { get; set; }
        public string Location { get; set; }
        public int MaxPeople { get; set; }
        public string StartDate { get; set; }   // "yyyy-MM-dd"
        public string StartTime { get; set; }   // "HH:mm"
        public string EndDate { get; set; }     // "yyyy-MM-dd"
        public string EndTime { get; set; }     // "HH:mm"
        public List<TicketType> TicketTypes { get; set; }

    }

    public class TicketType
    {
        public string Type { get; set; }
        public decimal Price { get; set; }
        public int Quantity { get; set; }
    }
}
