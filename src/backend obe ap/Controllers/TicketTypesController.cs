using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/ticket-types")]
    public class TicketTypesController : ControllerBase
    {
        private readonly TicketTypeService _ticketTypeService;

        public TicketTypesController(TicketTypeService ticketTypeService)
        {
            _ticketTypeService = ticketTypeService;
        }

        [HttpPost]
        public async Task<IActionResult> AddMany([FromBody] List<TicketTypeDto> dto)
        {
            await _ticketTypeService.AddManyAsync(dto);
            return Ok(new { message = "Tickets added" });
        }

        [HttpGet("event/{eventId}")]
        public async Task<IActionResult> GetForEvent(string eventId)
        {
            var tickets = await _ticketTypeService.GetByEventId(eventId);
            return Ok(tickets);
        }

        [HttpGet("{ticketId}")]
        public async Task<ActionResult<TicketType>> GetById(string ticketId)
        {
            var ticket = await _ticketTypeService.GetById(ticketId);
            if (ticket == null)
                return NotFound();

            return ticket;  
        }

        [HttpGet("by-event/available/{eventId}")]
        public async Task<IActionResult> GetAvailable(string eventId)
        {
            
            if (!ObjectId.TryParse(eventId, out _))
                return BadRequest(new { message = "Nevažeći format eventId." });

            var types = await _ticketTypeService.GetAvailableByEvent(eventId);

            return Ok(types);
        }

        [HttpGet("stats/{eventId}")]
        public async Task<IActionResult> GetStats(string eventId)
        {
            if (!ObjectId.TryParse(eventId, out _))
                return BadRequest(new { message = "Nevažeći format eventId." });

            TicketStatsDto stats = await _ticketTypeService.GetStatsByEventAsync(eventId);

            return Ok(stats);
        }
        [HttpGet("events/{eventId}/tickets-sold-total")]
        public async Task<ActionResult<long>> GetTotalSold(string eventId)
        {
            var total = await _ticketTypeService.GetTotalSoldByEventId(eventId);
            return Ok(total);
        }
    }
}
