namespace backend_obe_ap.DTOs
{
    public class ResourceReservationView
    {
        public string ReservationId { get; set; }
        public string ResourceId { get; set; }
        public string ResourceType { get; set; }
        public string ResourceDescription { get; set; }
        public string SupplierId { get; set; }
        public int Amount { get; set; }
        public string? Location { get; set; }
        public string? TimeFrom { get; set; }
        public string? TimeTo { get; set; }
        public string? Subevent { get; set; }
        public int TotalAmount { get; set; }
        public int TotalReserved { get; set; }
    }
}
