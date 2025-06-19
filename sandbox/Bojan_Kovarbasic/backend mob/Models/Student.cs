using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace backend_mob.Models
{
    public class Student
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]

        public string? Id { get; set; }

        [BsonElement("Ime")]
        public string Ime { get; set; } = null!;

        [BsonElement("Prezime")]
        public string Prezime { get; set; } = null!;

        [BsonElement("BrojIndeksa")]
        public int BrojIndeksa { get; set; }

        [BsonElement("GodinaUpisa")]
        public int GodinaUpisa { get; set; }
    }
}