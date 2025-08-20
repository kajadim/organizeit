namespace backend_obe_ap.DTOs
{
    public class SubeventDto
    {
        public string Id { get; set; }
        public string EventId { get; set; }
        public string Name { get; set; }
        public string Location { get; set; }
        public double Latitude { get; set; } 
        public double Longitude { get; set; }
        public string DateFrom { get; set; }
        public string DateTo { get; set; }
        public string TimeFrom { get; set; }
        public string TimeTo { get; set; }
    }
}
