using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using backend_obe_ap.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using MongoDB.Bson;
using System.ComponentModel.Design;
using System.Security.Claims;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ResourceReservationController : ControllerBase
    {
        private readonly ResourceReservationService _reservationService;
        private readonly UserService _userService;
        private readonly SubeventService _subeventService;

        public ResourceReservationController(ResourceReservationService reservationService, UserService userService, SubeventService subeventService)
        {
            _reservationService = reservationService;
            _userService = userService;
            _subeventService = subeventService;
        }

        [HttpGet("by-event/purchasable/{eventId}")]
        public async Task<IActionResult> GetPurchasable(string eventId)
        {
            if (!ObjectId.TryParse(eventId, out _))
                return BadRequest(new { message = "Bad format eventID." });

            var items = await _reservationService.GetAvailableForPurchaseByEvent(eventId);
            return Ok(items);
        }

        [HttpGet("{resourceResId}")]
        public async Task<ActionResult<List<ResourceReservation>>> GetById(string resourceReservationId)
        {
            var reservation = await _reservationService.GetById(resourceReservationId);
            if (reservation == null) return NotFound();
            return Ok(reservation);
        }

        [HttpGet("event/{eventId}")]
        public async Task<ActionResult<List<ResourceReservation>>> GetByEvent(string eventId)
        {
            var reservations = await _reservationService.GetReservationsByEventId(eventId);
            if (reservations == null) return NotFound();
            return Ok(reservations);
        }

        

        [Authorize(Roles = "organizer")]
        [HttpPost("reserve")]
        public async Task<ActionResult> ReserveResource([FromBody] AddResourceReservationDto dto)
        {
            var result = await _reservationService.ReserveResource(dto);
            if (!result) return BadRequest("Cannot reserve this resource!");
            return Ok("Reserved successfully.");
        }


        [Authorize(Roles = "organizer")]
        [HttpPut("reservation")]
        public async Task<ActionResult> EditReservation([FromBody] EditReservationDto dto)
        {
            var ok = await _reservationService.EditReservation(dto);
            if (!ok) return BadRequest("Reservation update violates limits or reservation not found.");

            var reservation = await _reservationService.GetMinimalViewById(dto.ReservationId);
            if (reservation == null) return NotFound();

            bool ok_user = true;
            if (reservation.IsForPurchase)
                ok_user = await _userService.NotifyUsersAboutReservationEdit(reservation);

            if (!ok_user) return BadRequest("Failed to notify users.");
            return Ok();
        }

        [Authorize(Roles = "organizer")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteReservation(string id)
        {
            var reservation = await _reservationService.GetMinimalViewById(id);
            if (reservation == null)
                return NotFound();

            var success = await _reservationService.DeleteReservation(id);
            if (!success)
                return BadRequest("Failed to delete reservation.");

            bool successUser = true;

            if (reservation.IsForPurchase)
            {
                 successUser = await _userService.NotifyUsersAboutReservationDelete(reservation);
            }
            if (!successUser)
                return BadRequest("Failed to notify users.");

            return NoContent(); // 204
        }


        [Authorize(Roles = "organizer,supplier")]
        [HttpGet("reserved/{supplierId}")]
        public async Task<ActionResult> GetReserved(string supplierId)
        {
            //var supplierId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var resources = await _reservationService.GetReservedBySupplier(supplierId);
            return Ok(resources);
        }

        [Authorize(Roles = "organizer,supplier")]
        [HttpGet("unreserved/{supplierId}")]
        public async Task<ActionResult> GetUnreserved(string supplierId)
        {
            //var supplierId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var resources = await _reservationService.GetUnreservedBySupplier(supplierId);
            return Ok(resources);
        }

        [Authorize(Roles = "organizer")]
        [HttpGet("suppliers-with-available-resources")]
        public async Task<ActionResult> GetSuppliersWithAvailableResources()
        {
            var result = await _reservationService.GetAllSuppliersWithAvailableResources();
            return Ok(result);
        }

        [Authorize(Roles = "organizer")]
        [HttpPost("merge-and-delete-subevent")]
        public async Task<ActionResult> MergeAndDeleteSubevent([FromBody] MergeDeleteSubeventDto dto)
        {
            var subevent = await _subeventService.GetMinimalSubeventView(dto.SubeventId);
            if (subevent == null)
            {
                return NotFound();
            }
            var ok = await _reservationService.MergeReservationsToMainEventAndDeleteSubevent(dto.EventId, dto.SubeventId);
            if (!ok) return NotFound();

            var okUser = await _userService.NotifyUsersAboutSubeventDelete(subevent);
            if (!okUser) return NotFound();
            return Ok();
        }

        [Authorize(Roles = "organizer")]
        [HttpGet("by-subevent/{subeventId}")]
        public async Task<IActionResult> GetBySubevent(string subeventId)
        {
            var res = await _reservationService.GetReservationViewsBySubeventId(subeventId);
            return Ok(res ?? new List<ResourceReservationView>());
        }

        [HttpGet("limits/{reservationId}")]
        public async Task<ActionResult> GetReservationLimits(string reservationId)
        {
            var lim = await _reservationService.GetLimits(reservationId);
            if (lim == null) return NotFound();
            return Ok(lim);
        }
    }

}
