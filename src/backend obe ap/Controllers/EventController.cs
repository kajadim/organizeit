using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Driver;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class EventsController : ControllerBase
    {
        private readonly EventService _eventService;

        public EventsController(EventService eventService)
        {
            _eventService = eventService;
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateEventDto dto)
        {
            if (dto == null) return BadRequest();

            var newEvent = new Event
            {
                OrganizerId = dto.OrganizerId,
                Name = dto.Name,
                Type = dto.Type,
                Description = dto.Description,
                Location = dto.Location,
                StartDate = dto.StartDate,
                StartTime = dto.StartTime,
                EndDate = dto.EndDate,
                EndTime = dto.EndTime,
                IsFree = dto.IsFree,
                TicketTypes = dto.IsFree ? new List<TicketType>() : dto.TicketTypes.Select(t => new TicketType
                {
                    Type = t.Type,
                    Price = t.Price,
                    Quantity = t.Quantity
                }).ToList(),
                MaxPeople = dto.IsFree ? 0 : dto.MaxPeople
            };

            await _eventService.Create(newEvent);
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
    }
}
