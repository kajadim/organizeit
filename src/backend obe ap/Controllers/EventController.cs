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
        [Authorize(Roles = "organizer")]
        [HttpPost]
        public async Task<IActionResult> Create([FromForm] CreateEventDto dto)
        {
            if (dto == null) return BadRequest();

            // Čuvanje slike ako postoji
            string? imageUrl = null;
            if (dto.Image != null && dto.Image.Length > 0)
            {
                var uploadsRoot = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "events");
                if (!Directory.Exists(uploadsRoot))
                    Directory.CreateDirectory(uploadsRoot);

                var ext = Path.GetExtension(dto.Image.FileName);
                var fileName = $"{Guid.NewGuid()}{ext}";
                var filePath = Path.Combine(uploadsRoot, fileName);

                using (var stream = new FileStream(filePath, FileMode.Create))
                    await dto.Image.CopyToAsync(stream);

                imageUrl = $"/uploads/events/{fileName}";
            }

            var newEvent = await _eventService.Create(dto, imageUrl);
            return Ok(new { message = "Event created successfully", eventId = newEvent.Id, imageUrl });
        }
        [Authorize(Roles = "organizer")]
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

            bool successUser = await _userService.NotifyUsersAboutCancelEvent(ev);
            if (!successUser)
                return BadRequest("Failed to notify users.");

            var successUserRefund = await _userService.CancelEventAndRefund(id, ev.IsFree);
            if (!successUserRefund)
                return BadRequest("Failed to refund.");

            var deletedRes = await _resourceReservationService.DeleteByEventId(id);
            if (!deletedRes)
                return BadRequest("Failed to delete resource reservations.");

            var resetTickets = await _ticketTypeService.ResetTicketsByEventId(id);
            if (!resetTickets)
                return BadRequest("Failed to reset ticket types.");

            return NoContent(); // 204
        }

        [Authorize(Roles = "organizer")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var deleted = await _eventService.Delete(id);
            if (!deleted)
                return BadRequest("Event can be deleted only if it is cancelled or already ended.");

            var deletedTic = await _ticketTypeService.DeleteByEventId(id);
            if (!deletedTic)
                return BadRequest("Failed to delete ticket types.");

            var deletedSub = await _subeventService.DeleteByEventId(id);
            if (!deletedSub)
                return BadRequest("Failed to delete subevents.");

            return NoContent(); // 204
        }

        private static double DistanceMeters(double lat1, double lon1, double lat2, double lon2)
        {
            double R = 6371000.0;
            double ToRad(double x) => x * Math.PI / 180.0;

            var dLat = ToRad(lat2 - lat1);
            var dLon = ToRad(lon2 - lon1);
            var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                    Math.Cos(ToRad(lat1)) * Math.Cos(ToRad(lat2)) *
                    Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
            var c = 2 * Math.Asin(Math.Min(1, Math.Sqrt(a)));
            return R * c;
        }

        private static bool IsFinite(double x) => !(double.IsNaN(x) || double.IsInfinity(x));

        [Authorize(Roles = "organizer")]
        [HttpPut("{id}/zone")]
        public async Task<IActionResult> UpdateZone(string id, [FromBody] UpdateEventZoneDto dto)
        {
            if (dto == null) return BadRequest("Invalid payload.");

            var ev = await _eventService.GetById(id);
            if (ev == null) return NotFound("Event not found.");

            if (ev.IsCanceled) return BadRequest("Cannot edit zone of a cancelled event.");
            var isActive = await _eventService.IsActiveAsync(id);
            if (isActive) return BadRequest("Cannot edit zone while the event is ongoing.");

            // 1) Subevent pinovi (imaju lat/lng u DTO-u koji već vraćaš)
            var subevents = await _subeventService.GetByEventId(id); // vraća List<SubeventDto>
            var pins = new List<(double lat, double lng, string kind, string idStr)>();
            if (subevents != null)
            {
                foreach (var s in subevents)
                {
                    if (IsFinite(s.Latitude) && IsFinite(s.Longitude))
                        pins.Add((s.Latitude, s.Longitude, "subevent", s.Id));
                }
            }

            // 2) Resource pinovi koji NISU vezani za subevent (imaju sopstvenu lokaciju)
            var rawReservations = await _resourceReservationService.GetAllByEventIdRaw(id);
            if (rawReservations != null)
            {
                foreach (var r in rawReservations)
                {
                    if (!string.IsNullOrEmpty(r.SubeventId)) continue; // resurs vezan za subevent -> pokriva ga subevent pin
                    if (IsFinite(r.Latitude) && IsFinite(r.Longitude))
                        pins.Add((r.Latitude, r.Longitude, "resource", r.Id));
                }
            }

            // 3) Validacija: svaki pin mora biti unutar kruga (dto.Latitude/dto.Longitude, dto.ZoneRadius)
            foreach (var p in pins)
            {
                var d = DistanceMeters(dto.Latitude, dto.Longitude, p.lat, p.lng);
                if (d > dto.ZoneRadius)
                {
                    // FE će prikazati ovu poruku; "neededRadius" pomaže za "Snap to cover all"
                    return BadRequest(new
                    {
                        message = "Zone does not cover all subevents/resources.",
                        offending = new { p.kind, id = p.idStr, distance = Math.Round(d), neededRadius = Math.Ceiling(d) }
                    });
                }
            }

            // 4) Upis – menja samo centar i radius
            var ok = await _eventService.UpdateZoneAsync(id, dto.Latitude, dto.Longitude, dto.ZoneRadius);
            if (!ok) return BadRequest("Failed to update zone.");

            return NoContent();
        }

    }
}
