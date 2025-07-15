using MongoDB.Bson.Serialization.Attributes;

namespace backend_obe_ap.DTOs
{
    public class SupplierWithResourcesView
    {
        public string SupplierId { get; set; }
        public string Name { get; set; }
        public string Surname { get; set; }

        public List<AvailableResources> Resources { get; set; }

    }

    public class AvailableResources
    {
        public string ResourceId { get; set; }
        public string Type { get; set; }
        public int TotalAmount { get; set; }
        public int AvailableAmount { get; set; }
        public string Description { get; set; }
    }
}
