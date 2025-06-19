using Grpc.Core;
using Microsoft.AspNetCore.Mvc;
using MogoDbProductAPI.Domain.Contracts;
using MongoDB.Driver;
using MongoDbProductAPI.Service;

namespace MongoDbProductAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ProductController : ControllerBase
    {
        private readonly IProductSevice _productSevice;
        private readonly ILogger<ProductController> _logger;
        public ProductController(IProductSevice productSevice, ILogger<ProductController> logger)
        {
            _productSevice = productSevice;
            _logger = logger;
        }
        [HttpPost]
        [ProducesResponseType(StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<ProductDto>> CreateProduct([FromBody]
        CreateProductDto productDto)
        {
            try
            {
                var Product = await _productSevice.CeateProductAsync(productDto);
                return CreatedAtAction(nameof(GetProductById), new { id = Product.Id }, Product);
            }
            catch (MongoException ex)
            {
                _logger.LogError(ex, "Error creating product");
                return BadRequest(ex.Message);
            }

        }
        [HttpGet("{id}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<ProductDto>> GetProductById([FromRoute] string id)
        {
            try
            {
                var product = await _productSevice.GetProductByIdAsync(id);
                return Ok(product);
            }
            catch (MongoException ex)
            {
                _logger.LogError(ex, "Error retrieving product {ProductId}", id);
                return ex.Message.Contains("not found") ? NotFound(ex.Message) : BadRequest(ex.Message);
            }
        }

        [HttpGet]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<ActionResult<IEnumerable<ProductDto>>> GetAllProducts()
        {
            try
            {
                var products = await _productSevice.GetProductsAsync();
                return Ok(products);
            }
            catch (MongoException ex)
            {
                _logger.LogError(ex, "Error retrieving all products");
                return BadRequest(ex.Message);
            }
        }
        [HttpPut("{id}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<ProductDto>> UpdateProduct([FromRoute] string id, [FromBody] UpdateProductDto dto)
        {
            try
            {
                var product = await _productSevice.UpdateProductAsync(id, dto);
                return Ok(product);
            }
            catch (MongoException ex)
            {
                _logger.LogError(ex, "Error updating product {ProductId}", id);
                return ex.Message.Contains("not found") ? NotFound(ex.Message) : BadRequest(ex.Message);
            }
        }


        [HttpDelete("{id}")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> DeleteProduct([FromRoute] string id)
        {
            try
            {
                await _productSevice.DeleteProductAsync(id);
                return NoContent();
            }
            catch (MongoException ex)
            {
                _logger.LogError(ex, "Error deleting product {ProductId}", id);
                return ex.Message.Contains("not found") ? NotFound(ex.Message) : BadRequest(ex.Message);
            }
        }
    }
}
