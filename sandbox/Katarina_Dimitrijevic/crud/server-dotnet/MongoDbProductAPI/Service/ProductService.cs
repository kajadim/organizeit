using Microsoft.AspNetCore.Mvc.ModelBinding.Binders;
using MongoDB.Driver;
using MongoDbProductAPI.Data;
using MongoDbProductAPI.Domain.Contracts;
using MongoDbProductAPI.Domain.Model;
//using static MongoDbProductAPI.Domain.Contracts.ProductContract;

namespace MongoDbProductAPI.Service
{
    public class ProductService : IProductService
    {
        private readonly AppDbContext _context;
       

        public ProductService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<ProductContract.ProductDto> CreateProductAsync(ProductContract.CreateProductDto createProductDto)
        {
            ValidateCreateDto(createProductDto);
            var product = new Product
            {
                Name = createProductDto.Name,
                Description = createProductDto.Description,
                Price = createProductDto.Price
            };

            try
            {
                await _context.ProductCollection.InsertOneAsync(product);
                return MapToDto(product);
            }
            catch (Exception ex)
            {
                throw new MongoException($"Failed to create product : {ex.Message}");
            }

        }
        public async Task<IEnumerable<ProductContract.ProductDto>> GetAllProductsAsync()
        {
            try
            {
                var products = await _context.ProductCollection.Find(Builders<Product>.Filter.Empty).ToListAsync();
                return products.Select(MapToDto);
            }
            catch (Exception ex)
            {
                throw new MongoException($"Failed to retrieve product {ex.Message}");
            }
        }
        public async Task<ProductContract.ProductDto?> GetProductByIDAsync(string id)
        {
            ValidateObjectId(id);
            try
            {
                var filter = Builders<Product>.Filter.Eq(p => p.Id, id);
                var product = await _context.ProductCollection.Find(filter).FirstOrDefaultAsync() ?? throw new MongoException("$Product with {id} not found");
                return MapToDto(product);
            }
            catch(Exception ex) when (ex is not MongoException)
            {
                throw new MongoException($"Database error {ex.Message}");
            }
        }

        public async Task<ProductContract.ProductDto> UpdateProductAsync(string id, ProductContract.UpdateProductDto updateProductDto)
        {
            ValidateObjectId(id);
            ValidateUpdateDto(updateProductDto);

            try
            {
                var update = Builders<Product>.Update
                   .Set(p => p.Name, updateProductDto.Name)
                   .Set(p => p.Description, updateProductDto.Description)
                   .Set(p => p.Price, updateProductDto.Price);

                var product = await _context.ProductCollection.FindOneAndUpdateAsync(
                   Builders<Product>.Filter.Eq(p => p.Id, id),
                   update,
                   new FindOneAndUpdateOptions<Product> { ReturnDocument = ReturnDocument.After }
               ) ?? throw new MongoException($"Product with ID {id} not found");

                return MapToDto(product);
            }
            catch (Exception ex) when (ex is not MongoException)
            {
                throw new MongoException($"Failed to update product: {ex.Message}");
            }
        }

        public async Task<bool> DeleteProductAsync(string id)
        {
            ValidateObjectId(id);
            try
            {
                var objectId = MongoDB.Bson.ObjectId.Parse(id); // ← ovo je ključna linija
                var result = await _context.ProductCollection.DeleteOneAsync(p => p.Id == objectId.ToString());
               // var result = await _context.ProductCollection.DeleteOneAsync(p => p.Id == id);
                if (result.DeletedCount == 0)
                    throw new MongoException($"Product with ID {id} not found");

                return true;
            }
            catch (Exception ex) when (ex is not MongoException)
            {
                throw new MongoException($"Failed to delete product: {ex.Message}");
            }
        }

      

        private static void ValidateObjectId(string id)
        {
            if (string.IsNullOrWhiteSpace(id))
                throw new MongoException("Product ID cannot be empty");
            if (!MongoDB.Bson.ObjectId.TryParse(id, out _))
                throw new MongoException("Invalid MongoDB ObjectID format");
        }
        private static void ValidateCreateDto(ProductContract.CreateProductDto dto)
        {
            if (dto == null)
                throw new MongoException("Product data is required");
            if (string.IsNullOrEmpty(dto.Name))
                throw new MongoException("Product name is required");
        }

        private static void ValidateUpdateDto(ProductContract.UpdateProductDto dto)
        {
            if (dto == null)
                throw new MongoException("Update data is required.");
            if (string.IsNullOrEmpty(dto.Name))
                throw new MongoException("Product name is required");
        }

        private static ProductContract.ProductDto MapToDto(Product product) => new()
        { 
            Id = product.Id,
            Name = product.Name,
            Description = product.Description,
            Price = product.Price
        };

        // dodala
        public async Task<bool> TestConnectionAsync()
        {
            try
            {
                // Pokušava da pročita jedan dokument iz kolekcije
                var result = await _context.ProductCollection.Find(_ => true).FirstOrDefaultAsync();
                return true;
            }
            catch
            {
                return false;
            }
        }

    }
}
