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

        [Authorize]
        [HttpPost]
        public async Task<ActionResult> AddResource([FromBody] AddResourceDto dto)
        {
            var supplierId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var resource = await _resourceService.AddResource(dto, supplierId);
            return Ok(resource);
        }

    }
}
