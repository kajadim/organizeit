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

        [BsonElement("UserTicketSelection")]
        public List<UserTicketType>? UserTicketSelection { get; set; } = new();

        [BsonElement("UserResourceSelection")]
        public List<UserResource>? UserResourceSelection { get; set; } = new();
    }

    public class UserResource
    {
        [BsonElement("ResourceReservationId")]
        public string ResourceReservationId { get; set; }

        [BsonElement("AmountReserved")]
        public int AmountReserved { get; set; }
    }

    public class UserTicketType
    {
        [BsonElement("TicketTypeId")]
        public string TicketTypeId { get; set; }

        [BsonElement("AmountReserved")]
        public int AmountReserved { get; set; }
    }

}