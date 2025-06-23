using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;
using MongoDB.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

namespace Backend.Models
{
    [Collection("organizer")]
    public class Organizer
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        [Required]
        public string Id { get; set; }

       
        [Required(ErrorMessage = "You must provide a name")]
        [BsonElement("name")]
        public string? Name { get; set; }

        
        [Required(ErrorMessage = "You must provide a surname")]
        [BsonElement("surname")]
        public string? Surname { get; set; }


        [Required(ErrorMessage = "You must provide a email")]
        [BsonElement("email")]
        public string? Email { get; set; }


        [Required(ErrorMessage = "You must provide a password")]
        [BsonElement("password")]
        public string? Password { get; set; }


    }
}
