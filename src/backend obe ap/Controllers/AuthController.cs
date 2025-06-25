using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace backend_obe_ap.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IMongoCollection<Organizer> _organizers;
        private readonly IMongoCollection<Supplier> _suppliers;
        private readonly IMongoCollection<User> _users;
        private readonly IConfiguration _config;

        public AuthController(IConfiguration config)
        {
            var connectionString = config["MongoDbSettings:ConnectionString"];
            var databaseName = config["MongoDbSettings:DatabaseName"];

            var organizersCollectionName = config["MongoDbSettings:OrganizersCollectionName"];
            var suppliersCollectionName = config["MongoDbSettings:SuppliersCollectionName"];
            var usersCollectionName = config["MongoDbSettings:UsersCollectionName"];

            var client = new MongoClient(connectionString);
            var db = client.GetDatabase(databaseName);

            _organizers = db.GetCollection<Organizer>(organizersCollectionName);
            _suppliers = db.GetCollection<Supplier>(suppliersCollectionName);
            _users = db.GetCollection<User>(usersCollectionName);

            _config = config;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto dto)
        {
            string role = dto.Role.ToLower();
            string appType = Request.Headers["X-App-Type"].ToString().ToLower();

            if (appType == "web" && role == "customer")
                return BadRequest("Customers must register via mobile app");

            if (appType == "mobile" && (role == "organizer" || role == "supplier"))
                return BadRequest("Organizers and suppliers must register via web app");

            if (await EmailExistsInAnyCollection(dto.Email))
                return BadRequest("Email already exists");

            string passwordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);

            switch (role)
            {
                case "organizer":
                    await _organizers.InsertOneAsync(new Organizer
                    {
                        Name = dto.Name,
                        Surname = dto.Surname,
                        Email = dto.Email,
                        PasswordHash = passwordHash
                    });
                    break;

                case "supplier":
                    await _suppliers.InsertOneAsync(new Supplier
                    {
                        Name = dto.Name,
                        Surname = dto.Surname,
                        Email = dto.Email,
                        PasswordHash = passwordHash
                    });
                    break;

                case "customer":
                case "user":
                    await _users.InsertOneAsync(new User
                    {
                        Name = dto.Name,
                        Surname = dto.Surname,
                        Email = dto.Email,
                        PasswordHash = passwordHash
                    });
                    break;

                default:
                    return BadRequest("Invalid role");
            }

            return Ok("Registration successful");
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            string appType = Request.Headers["X-App-Type"].ToString().ToLower();

            var org = await _organizers.Find(x => x.Email == dto.Email).FirstOrDefaultAsync();
            if (org != null && BCrypt.Net.BCrypt.Verify(dto.Password, org.PasswordHash))
            {
                if (appType != "web") return Unauthorized("Organizer login only from web");

                return Ok(new
                {
                    token = GenerateJwtToken(org.Id, org.Email, "organizer"),
                    userId = org.Id,
                    role = "organizer"
                });
            }

            var sup = await _suppliers.Find(x => x.Email == dto.Email).FirstOrDefaultAsync();
            if (sup != null && BCrypt.Net.BCrypt.Verify(dto.Password, sup.PasswordHash))
            {
                if (appType != "web") return Unauthorized("Supplier login only from web");

                return Ok(new
                {
                    token = GenerateJwtToken(sup.Id, sup.Email, "supplier"),
                    userId = sup.Id,
                    role = "supplier"
                });
            }

            var usr = await _users.Find(x => x.Email == dto.Email).FirstOrDefaultAsync();
            if (usr != null && BCrypt.Net.BCrypt.Verify(dto.Password, usr.PasswordHash))
            {
                if (appType != "mobile") return Unauthorized("Customer login only from mobile");

                return Ok(new
                {
                    token = GenerateJwtToken(usr.Id, usr.Email, "customer"),
                    userId = usr.Id,
                    role = "customer"
                });
            }

            return Unauthorized("Invalid credentials");
        }

        private async Task<bool> EmailExistsInAnyCollection(string email)
        {
            return await _organizers.Find(x => x.Email == email).AnyAsync()
                || await _suppliers.Find(x => x.Email == email).AnyAsync()
                || await _users.Find(x => x.Email == email).AnyAsync();
        }

        private string GenerateJwtToken(string id, string email, string role)
        {
            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, id),
                new Claim(ClaimTypes.Email, email),
                new Claim(ClaimTypes.Role, role)
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: _config["Jwt:Issuer"],
                audience: _config["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddHours(2),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
