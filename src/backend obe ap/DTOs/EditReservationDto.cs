namespace backend_obe_ap.DTOs
{
    public class EditReservationDto
    {
        public string ResourceId { get; set; }
        public string EventId { get; set; }
        public string OldSubevent { get; set; }
        public string OldTimeFrom { get; set; }
        public string OldTimeTo { get; set; }
        public string OldLocation { get; set; }

        public string Subevent { get; set; }
        public string Location { get; set; }
        public string TimeFrom { get; set; }
        public string TimeTo { get; set; }
    }
}
