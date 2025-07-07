namespace backend_obe_ap.DTOs
{
    public class ReserveResourceDto
    {
        public string ResourceId { get; set; }
        public int Amount { get; set; }
        public string EventId { get; set; }
        public string? Location { get; set; }
        public string? TimeFrom { get; set; }
        public string? TimeTo { get; set; }
        public string? Subevent { get; set; }
        public string? Description { get; set; }
    }
}
