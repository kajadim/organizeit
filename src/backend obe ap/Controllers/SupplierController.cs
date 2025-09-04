using backend_obe_ap.Models;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Authorization;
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

        [HttpGet]
        public async Task<ActionResult> GetAllSuppliers()
        {
            var suppliers = await _supplierService.GetAllSuppliers();
            return Ok(suppliers);
        }

        [Authorize(Roles = "supplier")]
        [HttpGet("{id}")]
        public async Task<ActionResult> GetById(string id)
        {
            var supplier = await _supplierService.GetById(id);
            if (supplier == null) return NotFound();
            return Ok(supplier);
        }

    
        [HttpGet("with-resources")]
        public async Task<ActionResult> GetAllWithResources([FromServices] ResourceService resourceService)
        {
            var suppliers = await _supplierService.GetAllSuppliers();
            var supplierDTOs = new List<object>();
            foreach (var s in suppliers)
            {
                
                var resources = await resourceService.GetBySupplierIdRaw(s.Id);
                supplierDTOs.Add(new
                {
                    id = s.Id,
                    name = s.Name,
                    surname = s.Surname,
                    email = s.Email,
                    resources = resources 
                });
            }
            return Ok(supplierDTOs);
        }



    }
}
