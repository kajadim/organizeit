using backend_obe_ap.Models;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;

namespace backend_obe_ap.DTOs
{
    public class TicketPurchaseDto
    {
        public string UserId { get; set; }
        [BsonElement("EventId")]
        public string EventId { get; set; }
        [BsonElement("TicketTypeId")]
        public string? TicketTypeId { get; set; }
        [BsonElement("TicketPrice")]
        public List<UserTicketResource>? ReservedItem { get; set; } = new();
    }
}
