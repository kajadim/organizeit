using Microsoft.AspNetCore.Mvc;
using CrudDotnetApi.Models;
using CrudDotnetApi.Services;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CrudDotnetApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ItemsController : ControllerBase
    {
        private readonly ItemService _itemService;

        public ItemsController(ItemService itemService)
        {
            _itemService = itemService;
        }

        [HttpGet]
        public async Task<ActionResult<List<Item>>> GetAll()
        {
            var items = await _itemService.GetAllAsync();
            return Ok(items);
        }

        [HttpPost]
        public async Task<IActionResult> Create(Item item)
        {
            await _itemService.CreateAsync(item);
            return CreatedAtAction(nameof(GetAll), new { id = item.Id }, item);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var result = await _itemService.DeleteAsync(id);
            if (!result)
            {
                return NotFound();
            }

            return NoContent();
        }
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, Item updatedItem)
        {
            updatedItem.Id = id;
            var success = await _itemService.UpdateAsync(id, updatedItem);
            if (!success)
            {
                return NotFound();
            }
            return NoContent();
        }

    }
}
