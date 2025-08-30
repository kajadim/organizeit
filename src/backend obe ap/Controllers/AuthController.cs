using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Data;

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

            if (await EmailExistsInAnyCollection(dto.Email))
                return BadRequest("Email already exists");

            string passwordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);

            object createdUser = null;

            switch (role)
            {
                case "organizer":
                    var org = new Organizer
                    {
                        Name = dto.Name,
                        Surname = dto.Surname,
                        Email = dto.Email,
                        PasswordHash = passwordHash
                    };
                    await _organizers.InsertOneAsync(org);
                    createdUser = org;
                    break;

                case "supplier":
                    var sup = new Supplier
                    {
                        Name = dto.Name,
                        Surname = dto.Surname,
                        Email = dto.Email,
                        PasswordHash = passwordHash
                    };
                    await _suppliers.InsertOneAsync(sup);
                    createdUser = sup;
                    break;

                case "customer":
                case "user":
                    var usr = new User
                    {
                        Name = dto.Name,
                        Surname = dto.Surname,
                        Email = dto.Email,
                        PasswordHash = passwordHash
                    };
                    await _users.InsertOneAsync(usr);
                    createdUser = usr;
                    break;

                default:
                    return BadRequest("Invalid role");
            }

            string userId = "";
            string email = dto.Email;
            string retRole = "";

            if (createdUser is Organizer o)
            {
                userId = o.Id;
                retRole = "organizer";
            }
            else if (createdUser is Supplier s)
            {
                userId = s.Id;
                retRole = "supplier";
            }
            else if (createdUser is User u)
            {
                userId = u.Id;
                retRole = "customer";
            }

            return Ok(new
            {
                token = GenerateJwtToken(userId, email, retRole),
                userId = userId,
                role = retRole
            });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            var ua = Request.Headers["User-Agent"].ToString();
            bool isMobileClient = IsMobileUserAgent(ua);

            var org = await _organizers.Find(x => x.Email == dto.Email).FirstOrDefaultAsync();
            if (org != null && BCrypt.Net.BCrypt.Verify(dto.Password, org.PasswordHash))
            {
                if (isMobileClient)
                    return Unauthorized( "Organizer accounts are supported on the web application only." );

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
                if (isMobileClient)
                    return Unauthorized("Supplier accounts are supported on the web application only.");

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
                if (!isMobileClient)
                    return Unauthorized(new { message = "This account type is supported on the mobile app only." });

                return Ok(new
                {
                    token = GenerateJwtToken(usr.Id, usr.Email, "customer"),
                    userId = usr.Id,
                    role = "customer"
                });
            }

            return Unauthorized(new { message = "Invalid credentials" });
        }

        private static bool IsMobileUserAgent(string ua)
        {
            if (string.IsNullOrWhiteSpace(ua)) return false;
            ua = ua.ToLowerInvariant();

           
            string[] mobileHints =
            {
                "okhttp",       
                "dalvik",       
                "android",      
                "expo",         
                "reactnative",  
                "mobile"        
            };

           
            string[] browserHints =
            {
                "mozilla", "chrome", "safari", "firefox", "edg", "trident", "gecko",
                "brave", "opr", "opera"   
            };

            bool looksMobile = mobileHints.Any(h => ua.Contains(h));
            bool looksBrowser = browserHints.Any(h => ua.Contains(h));

            return looksMobile && !looksBrowser;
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
