namespace backend_obe_ap.DTOs
{
    public class SupplierResourceView
    {
        public string Id { get; set; }
        public string SupplierId { get; set; }
        public string Type { get; set; }
        public string Description { get; set; }
        public int TotalAmount { get; set; }
        public int ReservedAmount { get; set; }
        public int AvailableAmount { get; set; }
    }
}
