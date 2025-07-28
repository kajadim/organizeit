using backend_obe_ap.DTOs;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/subevent")]
    public class SubeventController : ControllerBase
    {
        private readonly SubeventService _service;
        private readonly ResourceReservationService _reservationService;

        public SubeventController(SubeventService subeventService, ResourceReservationService reservationService)
        {
            _service = subeventService;
            _reservationService = reservationService;
        }

        [HttpGet("by-event/{eventId}")]
        public async Task<IActionResult> GetByEventId(string eventId)
        {
            var res = await _service.GetByEventId(eventId);
            return Ok(res ?? new List<SubeventDto>());
        }

        [HttpPost]
        public async Task<IActionResult> Add([FromBody] AddSubeventDto dto)
        {
            var result = await _service.AddSubevent(dto);
            return Ok(result);
        }

        [HttpPut]
        public async Task<ActionResult> EditSubevent([FromBody] EditSubeventDto dto)
        {
            var ok = await _service.EditSubevent(dto);
            if (!ok) return NotFound();
            return Ok();
        }

    }
}
