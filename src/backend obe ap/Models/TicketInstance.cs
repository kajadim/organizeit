using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace backend_obe_ap.Models
{
    public class TicketInstance
    {
        [BsonId]
        public string Id { get; set; } = ObjectId.GenerateNewId().ToString(); 
        public string UserId { get; set; }           
        public string EventId { get; set; }          
        public string TicketTypeId { get; set; }     
        public string Status { get; set; } = "Active";
    }
    public class TicketLinkSettings
    {
        public string FrontendBaseUrl { get; set; } = "";
    }
}
