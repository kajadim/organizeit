using backend_obe_ap.DTOs;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UserController : ControllerBase
    {
        private readonly UserService _userService;

        public UserController(UserService userService)
        {
            _userService = userService;
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<UserDto>> GetUserById(string id)
        {
            var user = await _userService.GetById(id);
            if (user == null)
                return NotFound();

            return Ok(user);
        }

        [HttpGet]
        public async Task<ActionResult<List<UserDto>>> GetAll()
        {
            var users = await _userService.GetAll();
            if (users == null || users.Count == 0)
                return NotFound("No users found.");
            return Ok(users);
        }

        [HttpGet("user/count/free-event/{eventId}")]
        public async Task<IActionResult> CountFreeEventUsers(string eventId)
        {
            if (!ObjectId.TryParse(eventId, out _))
                return BadRequest(new { message = "False eventId." });

            var count = await _userService.CountUsersOnFreeEvent(eventId);
            return Ok(new { eventId, attendees = count });
        }

        [HttpGet("user-reservation-count/{reservationId}")]
        public async Task<ActionResult<int>> GetUserReservationCount(string reservationId)
        {
            if (!ObjectId.TryParse(reservationId, out _))
                return BadRequest(new { message = "Bad format reservationId." });

            var count = await _userService.CountUserReservationsForReservationId(reservationId);
            return Ok(count);
        }
        [Authorize(Roles = "customer")]
        [HttpPost("buy")]
        public async Task<IActionResult> Buy([FromBody] TicketPurchaseDto dto)
        {
            if (dto == null || string.IsNullOrEmpty(dto.UserId) || string.IsNullOrEmpty(dto.EventId))
                return BadRequest("Invalid request data.");

            var success = await _userService.BuyTicket(dto);
            if (!success)
                return BadRequest("Purchase failed. Please check your card, resource, or balance status.");

            return Ok(new { message = "Purchase successful." });
        }

        [Authorize(Roles = "customer")]
        [HttpPost("deposit")]
        public async Task<IActionResult> Deposit([FromBody] DepositRequestDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.UserId) || dto.Amount <= 0)
                return BadRequest("Invalid deposit request.");

            var newBalance = await _userService.DepositAsync(dto.UserId, dto.Amount);
            if (newBalance == null)
                return NotFound("User not found.");

            return Ok(new { balance = newBalance });
        }

        [HttpGet("by-event/{eventId}")]
        public async Task<ActionResult<PagedResult<UserByEventView>>> GetUsersByEvent(
            string eventId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            [FromQuery] string? q = null)
        {
            if (!ObjectId.TryParse(eventId, out _))
                return BadRequest(new { message = "False eventId." });

            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, 100);

            var (items, total) = await _userService.GetUsersByEventPaged(eventId, page, pageSize, q);

            return Ok(new PagedResult<UserByEventView>
            {
                Items = items,
                Total = total,
                Page = page,
                PageSize = pageSize
            });
        }
    }
}
