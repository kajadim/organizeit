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
        private readonly UserService _userService;

        public SubeventController(SubeventService subeventService, ResourceReservationService reservationService, UserService userService)
        {
            _service = subeventService;
            _reservationService = reservationService;
            _userService = userService;
        }

        [Authorize(Roles = "organizer,customer,supplier")]
        [HttpGet("by-event/{eventId}")]
        public async Task<IActionResult> GetByEventId(string eventId)
        {
            var res = await _service.GetByEventId(eventId);
            return Ok(res ?? new List<SubeventDto>());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var subevent = await _service.GetById(id);
            if (subevent == null)
                return NotFound();
            return Ok(subevent);
        }
        [Authorize(Roles = "organizer")]
        [HttpPost]
        public async Task<IActionResult> Add([FromBody] AddSubeventDto dto)
        {
            var result = await _service.AddSubevent(dto);
            return Ok(result);
        }
        [Authorize(Roles = "organizer")]
        [HttpPut]
        public async Task<ActionResult> EditSubevent([FromBody] EditSubeventDto dto)
        {
            var ok = await _service.EditSubevent(dto);
            if (!ok) 
                return NotFound();

            var subevent = await _service.GetMinimalSubeventView(dto.Id);
            if (subevent == null)
                return NotFound();

            var ok_user = await _userService.NotifyUsersAboutSubeventEdit(subevent);

            if (!ok_user) 
                return NotFound();

            return Ok();
        }
        [Authorize(Roles = "organizer")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteSubevent(string id)
        {
            bool isUsed = await _reservationService.ExistsWithSubeventId(id);
            if (isUsed)
                return BadRequest("Cannot delete subevent with assigned resources.");

            var subevent = await _service.GetMinimalSubeventView(id);
            if (subevent == null)
            {
                return NotFound();
            }

            var result = await _service.DeleteSubevent(id);
            if (!result)
                return NotFound();

            var okUser = await _userService.NotifyUsersAboutEmptySubeventDelete(subevent);
            if (!okUser) return NotFound();

            return NoContent();

        }
    }
}
