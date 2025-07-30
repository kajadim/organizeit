namespace backend_obe_ap.DTOs
{
    public class UserByEventView
    {
        public string UserId { get; set; }
        public string Name { get; set; }
        public string Surname { get; set; }
        public string Email { get; set; }

        public List<TicketInfo> Tickets { get; set; } = new();
        public List<ResourceInfo> Resources { get; set; } = new();
    }
    public class TicketInfo
    {
        public string TicketTypeId { get; set; }
        public string TicketName { get; set; }
        public int AmountReserved { get; set; }
    }

    public class ResourceInfo
    {
        public string ResourceReservationId { get; set; }
        public string ResourceName { get; set; }
        public int AmountReserved { get; set; }
    }
}
