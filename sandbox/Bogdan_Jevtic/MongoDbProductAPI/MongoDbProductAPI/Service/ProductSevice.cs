
using MongoDB.Driver;
using MongoDbProductAPI.Data;
using MongoDbProductAPI.Domain.Constract;
using MongoDbProductAPI.Domain.Model;
using MongoDB.Driver;
using MogoDbProductAPI.Domain.Contracts;
namespace MongoDbProductAPI.Service
{
    public class ProductSevice : IProductSevice
    {
        private readonly AppDbContext _context;
        public ProductSevice(AppDbContext context)
        {
            _context = context;
        }

        public async Task<ProductDto> CeateProductAsync(CreateProductDto createProductDto)
        {
           ValidateCreateDto(createProductDto);
            var product = new Product
            {
                Name = createProductDto.Name,
                Description = createProductDto.Description,
                Price = createProductDto.Price,
            };

            try
            {
                await _context.ProductColletion.InsertOneAsync(product);
                return MapToDto(product);
            }
            catch (Exception ex) { throw new MongoException($"Fail to create product :{ex.Message}"); }
        }

        public async Task<bool>  DeleteProductAsync(string id)
        {
            ValidateObjectId(id);
            try
            {
                var result = await _context.ProductColletion.DeleteOneAsync(p => p.Id == id);
                if (result.DeletedCount == 0) { throw new MongoException($"Product with ID {id} not found "); }
                return true;
            }
            catch (Exception ex) when (ex is not MongoException){throw new MongoException($"Fail to delete product :{ex.Message}"); }
        }

        public async Task<ProductDto?> GetProductByIdAsync(string id)
        {
             ValidateObjectId(id);
            try
            {
                var filter=Builders<Product>.Filter.Eq(p=>p.Id,id);
                var product = await _context.ProductColletion.Find(filter).FirstOrDefaultAsync()
                ?? throw new MongoException($"Product with {id} not found");
                return MapToDto(product);
            }
            catch (Exception ex) when (ex is not MongoException)
            { throw new MongoException($"Database error:{ex.Message}"); }
        }

        public async Task<IEnumerable<ProductDto>> GetProductsAsync()
        {
            try
            {
                var products=await _context.ProductColletion.Find(Builders<Product>.Filter.Empty).ToListAsync();
                return products.Select(MapToDto);//MAPIRANJE I VRACANJE SQL ZA PRODUKTE
            }
            catch (Exception ex) { throw new MongoException($"Fail to retrive product :{ex.Message}"); }
        }

        public async Task<ProductDto> UpdateProductAsync(string id, UpdateProductDto updateProductDto)
        {
            ValidateObjectId(id);
            ValidateUpdateDto(updateProductDto);
            try
            {
                var update = Builders<Product>.Update
                    .Set(p => p.Name, updateProductDto.Name)
                    .Set(p => p.Description, updateProductDto.Description)
                    .Set(p => p.Price, updateProductDto.Price);
                var product = await _context.ProductColletion.FindOneAndUpdateAsync(Builders<Product>.Filter.Eq(p => p.Id, id), update,
                    new FindOneAndUpdateOptions<Product> { ReturnDocument = ReturnDocument.After }) ?? throw new MongoException($"Product with id {id} not found");
                return MapToDto(product);

            }
            catch (Exception ex) { throw new MongoException($"Fail to update product :{ex.Message}"); }
        }
        //Proveravanje ID
        private static void ValidateObjectId(string id)
        {
            if (string.IsNullOrWhiteSpace(id))
                throw new MongoException("Product ID cannot bre empty");
            if (!MongoDB.Bson.ObjectId.TryParse(id, out _))
            {
                throw new MongoException("Invalid MongoDB ObjectId format");
            }
        }

        //Proveravanje update dto

        private static void ValidateUpdateDto(UpdateProductDto dto)
        {
            if (dto == null)
                throw new MongoException("Update data is requierd");
            if (string.IsNullOrEmpty(dto.Name))
                throw new MongoException("Product name is required");

        }

        //Proveravanje baze
        private static void ValidateCreateDto(CreateProductDto dto)
        {
            if (dto == null)
                throw new MongoException("Product data is requierd");
            if (string.IsNullOrEmpty(dto.Name))
                throw new MongoException("Product name is required");

        }
        //Mapiranje baze
        private static ProductDto MapToDto(Product product) => new()
        {
            Id = product.Id,
            Name = product.Name,
            Description = product.Description,
            Price = product.Price
        };

    }
}
