using backend_obe_ap.Models;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using System.Threading.Tasks;
using System.Collections.Generic;
using backend_obe_ap.DTOs;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ResourceController : ControllerBase
    {
        private readonly ResourceService _resourceService;

        public ResourceController(ResourceService resourceService)
        {
            _resourceService = resourceService;
        }

        [Authorize(Roles = "supplier")]
        [HttpPost]
        public async Task<ActionResult> AddResource([FromBody] AddResourceDto dto)
        {
            var supplierId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            try
            {
                var resource = await _resourceService.AddResource(dto, supplierId);
                return Ok(resource);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new { error = "An unexpected error occurred." });
            }
        }

        [Authorize(Roles = "supplier")]
        [HttpGet("{resourceId}")]
        public async Task<ActionResult>GetById(string resourceId)
        {
            var resource = await _resourceService.GetById(resourceId);
            if (resource == null) return NotFound();
            return Ok(resource);
        }

        [Authorize(Roles = "supplier")]
        [HttpGet("supplier/{supplierId}")]
        public async Task<ActionResult> GetBySupplierId(string supplierId)
        {
            var resource = await _resourceService.GetBySupplierIdRaw(supplierId);
            if (resource == null) return NotFound();
            return Ok(resource);
        }

        [Authorize(Roles = "supplier")]
        [HttpPut("{id}")]
        public async Task<IActionResult> EditResource(string id, [FromBody] EditResourceDto dto)
        {
            var supplierId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var result = await _resourceService.EditResourceAmount(id, dto.TotalAmount, supplierId);
            if (!result)
                return BadRequest("Can only increase amount, or resource not found.");
            return Ok();
        }

        [Authorize(Roles = "supplier")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteResource(string id)
        {
            var supplierId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var result = await _resourceService.DeleteResource(id, supplierId);
            if (!result)
                return BadRequest("Resource is reserved or not found.");
            return NoContent();
        }

    }
}
