using Backend.DTOs;
using Backend.Services;
using Backend.Services.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using System.Security.Claims;

namespace Backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class OrganizerController : ControllerBase
    {
        private readonly IOrganizerService _organizatorService;
        private readonly ITokenService _tokenService;
        private readonly ILogger<OrganizerController> _logger;

        public OrganizerController(IOrganizerService organizerServis, ITokenService tokenService,ILogger<OrganizerController> logger)
        {
            _organizatorService = organizerServis;
            _tokenService = tokenService;
            _logger = logger;
        }

        [HttpPost]
        [ProducesResponseType(StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<CreateOrganizerDTO>> CreateOrganizer([FromBody] CreateOrganizerDTO dto)
        {
            try
            {
                var organizer = await _organizatorService.CreateAsync(dto);
                var token = _tokenService.GenerateToken(organizer.Email);
                if (organizer.Email == null)
                {
                    _logger.LogError("Organizer.Email is null!");
                    return StatusCode(500, "Email is null - cannot generate token.");
                }
                return Ok(new { organizer, token });
            }
            catch(MongoException ex)
            {
                _logger.LogError(ex, "Error creating product");
                return BadRequest(ex.Message);
            }
        }

        [HttpGet("{email}")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<OrganizerDTO>> GetOrganizerByEmail([FromRoute] string email)
        {
            try
            {
                var organizer = await _organizatorService.GetByEmailAsync(email);
                if (organizer == null)
                    throw new MongoException($"Organizer with email {email} not found.");
                return Ok(organizer);
            }
            catch (MongoException ex)
            {
                _logger.LogError(ex, "Error retrieving organizator {email}", email);
                return ex.Message.Contains("not found") ? NotFound(ex.Message) : BadRequest(ex.Message);
            }
        }

        // vraca profil ako je korisnik prijavljen
        [HttpGet("profile")]
        [Authorize]
        public async Task<IActionResult> GetProfile()
        {
            var email = User.FindFirst(ClaimTypes.Email)?.Value; ;

            if (string.IsNullOrEmpty(email))
                return Unauthorized("Email claim not found in token.");

            // Dohvati organizatora iz baze po emailu
            var organizer = await _organizatorService.GetByEmailAsync(email);

            if (organizer == null)
                return NotFound($"Organizer with email {email} not found.");

            // Pretpostavljam da organizer ima polja Name i Surname
            var result = new
            {
                organizer.Name,
                organizer.Surname,
                organizer.Email
            };

            return Ok(result);
        }

    }
}
