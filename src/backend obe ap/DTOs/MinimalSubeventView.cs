using MongoDB.Bson.Serialization.Attributes;
using MongoDB.Bson;

namespace backend_obe_ap.DTOs
{
    public class MinimalSubeventView
    {

        public string EventId { get; set; }
        public string EventName { get; set; }
        public string Name { get; set; }
        public string Location { get; set; }
        public string DateFrom { get; set; }
        public string DateTo { get; set; }
        public string TimeFrom { get; set; }
        public string TimeTo { get; set; }
    }
}
