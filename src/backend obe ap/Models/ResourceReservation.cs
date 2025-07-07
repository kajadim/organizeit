namespace backend_obe_ap.Models
{
    public class ResourceReservation
    {
        public string EventId { get; set; }
        public int Amount { get; set; }
        public string? Location { get; set; }
        public string? TimeFrom { get; set; }
        public string? TimeTo { get; set; }
        public string? Subevent { get; set; }
    }
}
