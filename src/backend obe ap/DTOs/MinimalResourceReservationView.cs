namespace backend_obe_ap.DTOs
{
    public class MinimalResourceReservationView
    {
        public string ReservationId { get; set; }
        public string ResourceDescription { get; set; }
        public string ResourceType { get; set; }
        public bool IsFree { get; set; }
        public decimal Price { get; set; }
        public bool IsForPurchase { get; set; }
        public string EventName { get; set; }
    }
}
