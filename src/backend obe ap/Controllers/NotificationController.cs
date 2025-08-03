using backend_obe_ap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class NotificationController : ControllerBase
    {
        private readonly NotificationService _notificationService;

        public NotificationController(NotificationService notificationService)
        {
            _notificationService = notificationService;
        }

        
        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetUserNotifications(string userId)
        {
            var notifs = await _notificationService.GetNotificationsForUser(userId);
            return Ok(notifs);
        }

        [HttpDelete("user/{userId}")]
        public async Task<IActionResult> DeleteUserNotifications(string userId)
        {
            await _notificationService.DeleteNotificationsForUser(userId);
            return NoContent(); // 204
        }
    }
}
