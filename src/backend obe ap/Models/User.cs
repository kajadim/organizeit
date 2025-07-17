using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace backend_obe_ap.Models
{
    public class User
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; }

        [BsonElement("Name")]
        public string Name { get; set; }

        [BsonElement("Surname")]
        public string Surname { get; set; }

        [BsonElement("Email")]
        public string Email { get; set; }

        [BsonElement("PasswordHash")]
        public string PasswordHash { get; set; }
        [BsonElement("Balance")]
        public decimal Balance { get; set; } = 10000;
        public List<UserTicket>? UserTicket { get; set; } = new();
    }

    public class UserTicket
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string Id { get; set; }
        [BsonElement("UserId")]
        public string UserId { get; set; }
        [BsonElement("EventId")]
        public string EventId { get; set; }
        [BsonElement("TicketTypeId")] // make it a list
        public string TicketTypeId { get; set; }
        public List<UserTicketResource>? ReservedItem { get; set; } = new();
    }

    public class UserTicketResource
    {
        [BsonElement("UserTicketId")]
        public string UserTicketId { get; set; }
        [BsonElement("ResourceReservationId")]
        public string ResourceReservationId { get; set; }

        [BsonElement("AmountReserved")]
        public int AmountReserved { get; set; }
        
    }
}