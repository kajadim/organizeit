using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Backend.DTOs
{
    public class OrganizerDTO
    {
        [JsonPropertyName("_id")]
        public string Id { get; init; }

        [JsonPropertyName("name")]
        public string Name { get; init; }

        [JsonPropertyName("surname")]
        public string Surname { get; init; }

        [JsonPropertyName("email")]
        public string Email { get; init; }

         //[JsonPropertyName("password")]
         //public string Password { get; init; }
    }

}



