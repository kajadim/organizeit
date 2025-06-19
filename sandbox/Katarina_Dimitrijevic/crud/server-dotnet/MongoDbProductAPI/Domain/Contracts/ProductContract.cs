using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;


namespace MongoDbProductAPI.Domain.Contracts
{
    public class ProductContract
    {
         public record CreateProductDto
        {
            [Required(ErrorMessage = "Name is required")]
            [JsonPropertyName("name")]
            public string Name { get; set; }

            [Required(ErrorMessage = "Description is required")]
            [JsonPropertyName("description")]
            public string Description{ get; set; }

            [Required(ErrorMessage = "Price is required")]
            [JsonPropertyName("price")]
            public double? Price { get; set; }

        }
        public record UpdateProductDto
        {
            [Required]
            [JsonPropertyName("name")]
            public string Name { get; set; }

            [Required]
            [JsonPropertyName("description")]
            public string Description { get; set; }

            [Required]
            [JsonPropertyName("price")]
            public double? Price { get; set; }

        }
        public record ProductDto
        {
            [JsonPropertyName("id")]
            public string Id { get; set; }

            [JsonPropertyName("name")]
            public string Name { get; init; }

            [JsonPropertyName("description")]
            public string Description { get; init; }

            [JsonPropertyName("price")]
            public double? Price { get; init; }

        }

        public record DeleteProduct
        {
            [JsonPropertyName("id")]
            public string Id { get; init; }
        }
    }
}
