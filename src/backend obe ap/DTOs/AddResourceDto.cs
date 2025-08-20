using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;
using System.ComponentModel.DataAnnotations;

namespace backend_obe_ap.DTOs
{
    public class AddResourceDto
    {
        [Required]
        public string Type { get; set; }
        public string Description { get; set; }
        [Required]
        public int TotalAmount { get; set; }
    }

}
