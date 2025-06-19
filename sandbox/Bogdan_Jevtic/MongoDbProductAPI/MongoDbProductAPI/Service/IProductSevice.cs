
using MongoDB.Driver;
using MogoDbProductAPI.Domain.Contracts;
namespace MongoDbProductAPI.Service

{
    public interface IProductSevice
    {
        Task<ProductDto?> GetProductByIdAsync(string id);
        Task<IEnumerable<ProductDto>> GetProductsAsync();
        Task<ProductDto> CeateProductAsync(CreateProductDto createProductDto);
        Task<ProductDto> UpdateProductAsync(string Id, UpdateProductDto updateProductDto);
        
        Task <bool> DeleteProductAsync(string id);
    }

    
}
