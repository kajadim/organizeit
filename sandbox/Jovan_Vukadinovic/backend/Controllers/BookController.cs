using backend.Data;
using backend.Models;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BookController : ControllerBase
    {
        private readonly BookService _service;

        public BookController(BookService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Book>>> Get()
        {
            var list = await _service.GetAsync();
            return Ok(list);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Book>> Get(string id)
        {
            var book = await _service.GetAsync(id);
            if (book is null) return NotFound();
            return Ok(book);
        }

        [HttpPost]
        public async Task<ActionResult> Post([FromBody] Book book)
        {
            book.Id = null; 
            await _service.CreateAsync(book);
            return CreatedAtAction(nameof(Get), new { id = book.Id }, book);
        }

        [HttpPut("{id}")]
        public async Task<ActionResult> Put(string id, [FromBody] Book book)
        {
            var existing = await _service.GetAsync(id);
            if (existing is null) return NotFound();
            book.Id = id;
            await _service.UpdateAsync(id, book);
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> Delete(string id)
        {
            var existing = await _service.GetAsync(id);
            if (existing is null) return NotFound();
            await _service.RemoveAsync(id);
            return NoContent();
        }
    }
}
