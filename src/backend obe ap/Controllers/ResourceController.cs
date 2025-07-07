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

        [Authorize(Roles = "organizer")]
        [HttpPost("reserve")]
        public async Task<ActionResult> ReserveResource([FromBody] ReserveResourceDto dto)
        {
            var result = await _resourceService.ReserveResource(dto);
            if (!result) return BadRequest("Cannot reserve this resource!");
            return Ok();
        }

        [Authorize]
        [HttpGet("reserved")]
        public async Task<ActionResult> GetReserved()
        {
            var supplierId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var resources = await _resourceService.GetReservedBySupplier(supplierId);
            return Ok(resources);
        }

        [Authorize]
        [HttpGet("unreserved")]
        public async Task<ActionResult> GetUnreserved()
        {
            var supplierId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var resources = await _resourceService.GetUnreservedBySupplier(supplierId);
            return Ok(resources);
        }

        [HttpGet("by-event/{eventId}")]
        public async Task<ActionResult> GetByEvent(string eventId)
        {
            var reservations = await _resourceService.GetReservationsByEventId(eventId);
            return Ok(reservations);
        }

        [Authorize(Roles = "organizer")]
        [HttpDelete("reservation")]
        public async Task<ActionResult> DeleteReservation(DeleteReservationDto dto)
        {
            var ok = await _resourceService.DeleteReservationAsync(dto);
            if (!ok) return NotFound();
            return Ok();
        }


        [Authorize(Roles = "organizer")]
        [HttpPut("reservation")]
        public async Task<ActionResult> EditReservation([FromBody] EditReservationDto dto)
        {
            var ok = await _resourceService.EditReservationAsync(dto);
            if (!ok) return NotFound();
            return Ok();
        }
    }
}
