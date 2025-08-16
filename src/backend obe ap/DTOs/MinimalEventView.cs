using backend_obe_ap.Models;
using MongoDB.Bson.Serialization.Attributes;

namespace backend_obe_ap.DTOs
{
    public class MinimalEventView
    {
        public string Id { get; set; }
        public string Name { get; set; }
        public string Location { get; set; }
        public string StartDate { get; set; }
        public string StartTime { get; set; }
        public string EndDate { get; set; }
        public string EndTime { get; set; }
        public bool IsFree { get; set; }
        public EventStatus Status { get; set; }
    }
}
