using backend_obe_ap.Models;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;

namespace backend_obe_ap.DTOs
{
    public class TicketPurchaseDto
    {
        public string UserId { get; set; }
        public string EventId { get; set; }
        public List<UserTicketType>? UserTicketSelection { get; set; }
        public List<UserResource>? UserResourceSelection { get; set; }
    }
}
