namespace backend_obe_ap.DTOs
{
    public class ReservationLimitsDto
    {
        public int MinSold { get; set; }
        public int MaxSold { get; set; }
        public int Purchased { get; set; }
        public int TotalAmount { get; set; }
    }
}
