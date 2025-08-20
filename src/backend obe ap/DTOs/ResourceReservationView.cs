using MongoDB.Bson.Serialization.Attributes;

namespace backend_obe_ap.DTOs
{
    public class ResourceReservationView
    {
        public string ReservationId { get; set; }
        public string ResourceId { get; set; }
        public string ResourceType { get; set; }
        public string ResourceDescription { get; set; }
        public int Amount { get; set; }
        public int Sold { get; set; }
        public string SupplierId { get; set; }
        public string SubeventId { get; set; }
        public string Location { get; set; }
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public string DateFrom { get; set; }
        public string DateTo { get; set; }
        public string TimeFrom { get; set; }
        public string TimeTo { get; set; }
        public int TotalAmount { get; set; }
        public int TotalReserved { get; set; }
        public bool IsForPurchase { get; set; } 
        public bool IsFree { get; set; }
        public decimal Price { get; set; }
    }
}
