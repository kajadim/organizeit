using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using MongoDB.Bson;
using MongoDB.Driver;
using System.Runtime.CompilerServices;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class EventsController : ControllerBase
    {
        private readonly EventService _eventService;
        private readonly UserService _userService;
        private readonly TicketInstanceService _ticketInstanceService;
        private readonly ResourceReservationService _resourceReservationService;
        private readonly TicketTypeService _ticketTypeService;
        private readonly SubeventService _subeventService;

        public EventsController(EventService eventService, UserService userService, TicketInstanceService ticketInstanceService, ResourceReservationService resourceReservationService, TicketTypeService ticketTypeService, SubeventService subeventService)
        {
            _eventService = eventService;
            _userService = userService;
            _ticketInstanceService = ticketInstanceService;
            _ticketTypeService = ticketTypeService;
            _resourceReservationService = resourceReservationService;
            _subeventService = subeventService;
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateEventDto dto)
        {
            if (dto == null) return BadRequest();

            var newEvent = await _eventService.Create(dto);
            return Ok(new { message = "Event created successfully", eventId = newEvent.Id });
        }

        [HttpGet("organizer/{organizerId}")]
        public async Task<IActionResult> GetForOrganizer(string organizerId)
        {
            var events = await _eventService.GetByOrganizerId(organizerId);
            return Ok(events);
        }

        [HttpGet]
        public async Task<IActionResult> GetAllEvents()
        {
            var events = await _eventService.GetAll();
            return Ok(events);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var ev = await _eventService.GetById(id);
            if (ev == null) return NotFound();
            return Ok(ev);
        }

        [Authorize(Roles = "organizer")]
        [HttpPost("{id}/cancel")]
        public async Task<IActionResult> Cancel(string id)
        {
            var ev = await _eventService.GetMinimalViewById(id);
            if (ev == null)
                return NotFound();

            var successStatus = await _eventService.SetStatusToCancelled(id); 
            if (!successStatus)
                return BadRequest("Failed to set status.");

            var invalidated = await _ticketInstanceService.InvalidateByEventId(id);
            if (!invalidated)
                return BadRequest("Failed to set qr.");

            var successUserRefund = await _userService.CancelEventAndRefund(id, ev.IsFree);
            if (!successUserRefund)
                return BadRequest("Failed to refund.");

            bool successUser = await _userService.NotifyUsersAboutCancelEvent(ev);
            if (!successUser)
                return BadRequest("Failed to notify users.");

            return NoContent(); // 204
        }

        [Authorize(Roles = "organizer")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var deleted = await _eventService.Delete(id);
            if (!deleted)
                return BadRequest("Event can be deleted only if it is cancelled or already ended.");

            var deletedRes = await _resourceReservationService.DeleteByEventId(id);
            if (!deletedRes)
                return BadRequest("Failed to delete resource reservations.");

            var deletedTic = await _ticketTypeService.DeleteByEventId(id);
            if (!deletedTic)
                return BadRequest("Failed to delete ticket types.");

            var deletedSub = await _subeventService.DeleteByEventId(id);
            if (!deletedSub)
                return BadRequest("Failed to delete subevents.");

            return NoContent(); // 204
        }
    }
}
