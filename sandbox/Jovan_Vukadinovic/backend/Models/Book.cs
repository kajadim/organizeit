using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace backend.Models
{
    public class Book
    {
        [BsonId]
        [BsonRepresentation(BsonType.ObjectId)]
        public string? Id { get; set; }

        [BsonElement("naziv")]
        public string Naziv { get; set; } = string.Empty;

        [BsonElement("autor")]
        public string Autor { get; set; } = string.Empty;

        [BsonElement("isbn")]
        public string Isbn { get; set; } = string.Empty;

        [BsonElement("godina")]
        public int Godina { get; set; }
    }
}
