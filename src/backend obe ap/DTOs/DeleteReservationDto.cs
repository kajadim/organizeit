using System.ComponentModel.DataAnnotations;

namespace backend_obe_ap.DTOs
{
    public class DeleteReservationDto
    {
        [Required]
        public string ResourceId { get; set; }
        public string EventId { get; set; }
        [Required]
        public string Subevent { get; set; }
        public string TimeFrom { get; set; }
        [Required]
        public string TimeTo { get; set; }
        public string Location { get; set; }
    }
}
