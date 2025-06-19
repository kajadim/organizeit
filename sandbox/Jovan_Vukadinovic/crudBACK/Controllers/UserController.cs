using CRUDAppBackend.Models;
using CRUDAppBackend.Services;
using Microsoft.AspNetCore.Mvc;

namespace CRUDAppBackend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly UserService _service;

    public UserController(UserService service) => _service = service;

    [HttpGet]
    public ActionResult<List<User>> Get() => _service.Get();

    [HttpPost]
    public ActionResult<User> Post(User user) => _service.Create(user);

    [HttpPut("{id}")]
    public IActionResult Put(string id, User user)
    {
        var existing = _service.Get(id);
        if (existing == null) return NotFound();
        user.Id = id;
        _service.Update(id, user);
        return NoContent();
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(string id)
    {
        var existing = _service.Get(id);
        if (existing == null) return NotFound();
        _service.Delete(id);
        return NoContent();
    }
}
