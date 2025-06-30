using backend_obe_ap.Models;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Driver;
using backend_obe_ap.Services;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/organizers")]
    public class OrganizersController : ControllerBase
    {
        private readonly OrganizerService _organizerServise;

        public OrganizersController(OrganizerService organizerService)
        {
            _organizerServise = organizerService;
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            if (!ObjectId.TryParse(id, out var objectId))
                return BadRequest(new { message = "Invalid organizer id format." });
            
            var organizer = await _organizerServise.GetById(id);
            if (organizer == null)
                return NotFound(new { message = "Organizer not found or invalid ID." });

            return Ok(organizer);
        }

    }
}
