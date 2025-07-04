using System.ComponentModel.DataAnnotations;

namespace backend_obe_ap.DTOs
{
    public class CreateEventDto
    {
        [Required]
        public string OrganizerId { get; set; }

        [Required]
        public string Name { get; set; }

        [Required]
        public string Type { get; set; }

        [Required]
        public string Location { get; set; }

        [Required]
        public int MaxPeople { get; set; }

        [Required]
        public string StartDate { get; set; } 

        [Required]
        public string StartTime { get; set; }

        [Required]
        public string EndDate { get; set; }

        [Required]
        public string EndTime { get; set; }

        public string Description { get; set; }

        public bool IsFree { get; set; }

        [Required]
        public List<TicketTypeDto> TicketTypes { get; set; }
    }

    public class TicketTypeDto
    {
        [Required]
        public string Type { get; set; }
        [Required]
        public decimal Price { get; set; }
        [Required]
        public int Quantity { get; set; }
    }
}
