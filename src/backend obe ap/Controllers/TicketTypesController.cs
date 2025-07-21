using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Mvc;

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
    }
}
