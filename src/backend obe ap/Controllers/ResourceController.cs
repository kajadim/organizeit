using backend_obe_ap.Models;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using System.Threading.Tasks;
using System.Collections.Generic;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/suppliers/{id}/resources")]
    public class ResourceController : ControllerBase
    {
        private readonly ResourceService _resourceService;

        public ResourceController(ResourceService resourceService)
        {
            _resourceService = resourceService;
        }

        [HttpGet]
        public async Task<ActionResult<List<Resource>>> GetResources(string id)
        {
            if (!ObjectId.TryParse(id, out _))
                return BadRequest(new { message = "Invalid supplier id format." });

            var resources = await _resourceService.GetResourcesBySupplierId(id);
            return Ok(resources);
        }

        [HttpPost]
        public async Task<IActionResult> CreateResource(string id, [FromBody] Resource resource)
        {
            if (!ObjectId.TryParse(id, out _))
                return BadRequest(new { message = "Invalid supplier id format." });

            // Debug - da vidiš šta primaš
            Console.WriteLine($"Received resource: {System.Text.Json.JsonSerializer.Serialize(resource)}");

            resource.SupplierId = id;
            resource.IsReserved = false; // default vrednost

            var created = await _resourceService.CreateResource(resource);
            return CreatedAtAction(nameof(GetResources), new { id = id }, created);
        }
    }
}
