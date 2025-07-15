namespace backend_obe_ap.DTOs
{
    public class EditReservationDto
    {
        public string ReservationId { get; set; }
        public string? Location { get; set; }
        public string? TimeFrom { get; set; }
        public string? TimeTo { get; set; }
        public string? Subevent { get; set; }
    }
}
