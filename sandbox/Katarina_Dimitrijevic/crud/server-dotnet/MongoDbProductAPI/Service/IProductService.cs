using MongoDbProductAPI.Domain.Contracts;
//using static MongoDbProductAPI.Domain.Contracts.ProductContract; //on ovo nema

namespace MongoDbProductAPI.Service
{
    public interface IProductService
    {
        Task<ProductContract.ProductDto?> GetProductByIDAsync(string id);
        Task<IEnumerable<ProductContract.ProductDto>> GetAllProductsAsync();
        Task<ProductContract.ProductDto> CreateProductAsync(ProductContract.CreateProductDto createProducto);
        Task<ProductContract.ProductDto> UpdateProductAsync(string id, ProductContract.UpdateProductDto updateProductDto);
        Task<bool> DeleteProductAsync(string id);
        //dodala
        Task<bool> TestConnectionAsync();

    }
}
