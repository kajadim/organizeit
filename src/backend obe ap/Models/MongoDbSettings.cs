namespace backend_obe_ap.Models
{
    public class MongoDbSettings
    {
        public string ConnectionString { get; set; }
        public string DatabaseName { get; set; }
        public string OrganizersCollectionName { get; set; }
        public string SuppliersCollectionName { get; set; }
        public string UsersCollectionName { get; set; }
        public string EventsCollectionName { get; set; }
        public string ResourcesCollectionName { get; set; }
        public string TicketTypesCollectionName { get; set; }
        public string SubeventsCollectionName { get; set; }
        public string ResourceReservationsCollectionName { get; set; }
        public string NotificationCollectionName { get; set; }
        public string TicketInstanceCollectionName { get; set; }
    }
}
