using System.ComponentModel.DataAnnotations;

namespace backend_obe_ap.DTOs
{
    public class CreateEventDto
    {
        
        public string? OrganizerId { get; set; }

        [Required]
        public string? Name { get; set; }

        [Required]
        public string? Type { get; set; }

        [Required]
        public string? Location { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public int? ZoneRadius { get; set; }

        [Required]
        public int MaxPeople { get; set; }

        [Required]
        public string? StartDate { get; set; } 

        [Required]
        public string? StartTime { get; set; }

        [Required]
        public string? EndDate { get; set; }

        [Required]
        public string? EndTime { get; set; }

        public string? Description { get; set; }

        public bool IsFree { get; set; }

        public IFormFile? Image { get; set; }

    }


}
