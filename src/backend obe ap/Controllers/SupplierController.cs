using backend_obe_ap.Models;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/suppliers")]
    public class SuppliersController : ControllerBase
    {
        private readonly SupplierService _supplierService;

        public SuppliersController(SupplierService supplierService)
        {
            _supplierService = supplierService;
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            if (!ObjectId.TryParse(id, out var objectId))
                return BadRequest(new { message = "Invalid supplier id format." });

            var supplier = await _supplierService.GetById(id);
            if (supplier == null)
                return NotFound(new { message = "Supplier not found or invalid ID." });

            return Ok(supplier);
        }


        
    }
}
