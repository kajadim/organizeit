using backend_obe_ap.Models;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;

namespace backend_obe_ap.DTOs
{
    public class UserDto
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

        [BsonElement("Balance")]
        public decimal Balance { get; set; } = 10000;
        public List<UserTicket>? UserTicket { get; set; }
    }
}
