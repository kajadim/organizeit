using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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
        private readonly ResourceReservationService _resourceReservationService;
        private readonly SubeventService _subeventService;
        private readonly TicketTypeService _ticketTypesService;

        public EventsController(EventService eventService, UserService userService, ResourceReservationService resourceReservationService, SubeventService subeventService, TicketTypeService ticketTypesService)
        {
            _eventService = eventService;
            _userService = userService;
            _resourceReservationService = resourceReservationService;
            _subeventService = subeventService;
            _ticketTypesService = ticketTypesService;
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

            if (ev.Status != EventStatus.Upcoming)
                return BadRequest("Only upcoming event can be canceled.");

            var successStatus = await _eventService.SetStatusToCancelled(id);
            if (!successStatus)
                return BadRequest("Failed to set status.");

            var successUserRefund = await _userService.CancelEventAndRefundAsync(id, ev.IsFree);

            //var successResourceReservationDelete = await _resourceReservationService.DeleteByEventId(id);

            //var successSubeventDelete = await _subeventService.DeleteByEventId(id);

            //var successTicketDelete = await _ticketTypesService.DeleteByEventId(id);

            bool successUser = await _userService.NotifyUsersAboutCancelEvent(ev);
            
            // doraditi qr
            if (!successUser)
                return BadRequest("Failed to notify users.");

            return NoContent(); // 204
        }

    }
}
