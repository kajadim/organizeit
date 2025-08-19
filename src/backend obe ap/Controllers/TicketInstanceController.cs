using backend_obe_ap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TicketInstanceController : ControllerBase 
    {
        private readonly TicketInstanceService _tickets;
        private readonly EventService _events;
        public TicketInstanceController(TicketInstanceService tickets, EventService events)
        {
            _tickets = tickets;
            _events = events;
        }

        // GET /api/ticketinstance/verify/{ticketId}
        [AllowAnonymous]
        [HttpGet("verify/{ticketId}")]
        public async Task<IActionResult> VerifyAndConsume(string ticketId)
        {
            if (string.IsNullOrWhiteSpace(ticketId) || !MongoDB.Bson.ObjectId.TryParse(ticketId, out _))
                return Ok(new { status = "Invalid", reason = "Neispravan ID." });

            var result = await _tickets.TryScanAsync(ticketId);

            // Mapiranje u statuse koje front očekuje:
            return result switch
            {
                TicketScanResult.MarkedUsed => Ok(new { status = "Active" }), // PRVI SKEN → VALIDNA
                TicketScanResult.AlreadyUsed => Ok(new { status = "Used" }), // SLEDEĆI SKENOVI
                TicketScanResult.Invalid => Ok(new { status = "Invalid", reason = "Događaj nije aktivan ili karta ne važi." }),
                TicketScanResult.NotFound => Ok(new { status = "NotFound" }),
                _ => Ok(new { status = "Invalid" })
            };
        }
    }
}
