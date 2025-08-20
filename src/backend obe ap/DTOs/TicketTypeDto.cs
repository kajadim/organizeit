namespace backend_obe_ap.DTOs
{
    public class TicketTypeDto
    {
        public string EventId { get; set; }
        public string Type { get; set; }
        public decimal Price { get; set; }
        public int Quantity { get; set; }
        public int Sold { get; set; } = 0;
    }
}
