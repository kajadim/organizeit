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
        public string EventId { get; set; }
        public string DateFrom { get; set; }
        public string DateTo { get; set; }
        public string TimeFrom { get; set; }
        public string TimeTo { get; set; }
        public string Location { get; set; }
    }
}
