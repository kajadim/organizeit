namespace backend_obe_ap.DTOs
{
    public class EditReservationDto
    {
        public string ReservationId { get; set; }
        public string Location { get; set; }
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public int Amount { get; set; }
        public string? DateFrom { get; set; }
        public string? DateTo { get; set; }
        public string? TimeFrom { get; set; }
        public string? TimeTo { get; set; }
        public string? SubeventId { get; set; }
    }
}
