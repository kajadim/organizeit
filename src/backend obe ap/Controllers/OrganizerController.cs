using backend_obe_ap.Models;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Driver;
using backend_obe_ap.Services;
using backend_obe_ap.DTOs;
using Microsoft.AspNetCore.Authorization;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/organizers")]
    public class OrganizersController : ControllerBase
    {
        private readonly OrganizerService _organizerService;

        public OrganizersController(OrganizerService organizerService)
        {
            _organizerService = organizerService;
        }

        [Authorize(Roles = "organizer,customer")]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            if (!ObjectId.TryParse(id, out var objectId))
                return BadRequest(new { message = "Invalid organizer id format." });
            
            var organizer = await _organizerService.GetById(id);
            if (organizer == null)
                return NotFound(new { message = "Organizer not found or invalid ID." });

            return Ok(organizer);
        }

        [Authorize(Roles = "organizer")]
        [HttpGet("{organizerId}/sales-summary")]
        public async Task<ActionResult<SalesSummaryView>> GetSalesSummary(string organizerId)
        {


            var summary = await _organizerService.GetSalesSummaryAsync(organizerId);

            
            var dto = new SalesSummaryView
            {
                TicketsSold = summary.TicketsSold,
                TotalIncome = summary.TotalIncome
            };

            return Ok(dto);
        }

    }
}
