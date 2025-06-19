.NET – Instalacija i Podešavanje Okruženja

1. Preuzimanje i instalacija .NET SDK
   Za razvoj .NET aplikacija potrebno je instalirati .NET SDK (Software Development Kit).

Zvanični link za preuzimanje:
https://dotnet.microsoft.com/en-us/download

Odabir verzije SDK-a:
– Za razvoj web aplikacija preporučuje se verzija koja podržava ASP.NET Core
– Preporučena verzija: .NET 8 (ili najnovija LTS verzija)

Koraci instalacije:

Otvoriti zvanični link i izabrati odgovarajući operativni sistem

Preuzeti i pokrenuti instalaciju .NET SDK

Nakon instalacije proveriti verziju sledećom komandom: dotnet --version 2. Kreiranje novog ASP.NET Core Web API projekta
U terminalu se izvršava sledeća komanda:

dotnet new webapi -n ImeProjekta
cd ImeProjekta
Navedenom komandom se kreira novi folder sa osnovnom strukturom REST API projekta.

3. Pokretanje projekta
   Aplikacija se pokreće komandom:
   dotnet run
   Po pokretanju, aplikacija je dostupna na https://localhost:5001 ili http://localhost:5000.

4. Struktura Web API projekta
   Program.cs – Ulazna tačka aplikacije

Startup.cs (u starijim verzijama) – Konfiguracija servisa i rutiranja

Controllers/ – Folder koji sadrži kontrolere (API endpoint-e)

appsettings.json – Fajl za konfiguraciju aplikacije

5. Kontroleri
   Kontroleri predstavljaju komponente koje primaju HTTP zahteve i vraćaju odgovore. U .NET Web API aplikacijama svaki kontroler nasleđuje ControllerBase i koristi atribute za definisanje ruta.

Primer jednostavnog kontrolera:

[ApiController]
[Route("[controller]")]
public class ProductController : ControllerBase
{
[HttpGet]
public IActionResult GetAll()
{
return Ok(new[] { "Proizvod 1", "Proizvod 2" });
}
}
Objašnjenje:

[ApiController] – Omogućava dodatne validacije i automatski model binding

[Route("[controller]")] – Definiše osnovnu rutu na osnovu imena klase (npr. /product)

[HttpGet] – Određuje da metoda odgovara na GET zahteve

Ok(...) – Vraća status 200 (OK) sa podacima

Kontroleri se po pravilu nalaze u Controllers folderu. Svaki može sadržati više metoda koje odgovaraju na različite HTTP zahteve kao što su GET, POST, PUT i DELETE.

6. Podešavanje MongoDB konekcije
   Za rad sa MongoDB bazom koristi se zvanični MongoDB .NET Driver.

Instalacija paketa:

dotnet add package MongoDB.Driver
Podešavanje konekcije:
U appsettings.json treba dodati konekcioni string i naziv baze:

"MongoDbSettings": {
"ConnectionString": "mongodb://localhost:27017",
"DatabaseName": "ProizvodiDB"
} 7. Pristup bazi podataka (model, servis i kontroler)
Definisanje modela:

public class Product
{
[BsonId]
[BsonRepresentation(BsonType.ObjectId)]
public string Id { get; set; }

    public string Name { get; set; }

}
Podešavanje servisne klase:

public class ProductService
{
private readonly IMongoCollection<Product> \_products;

    public ProductService(IConfiguration configuration)
    {
        var client = new MongoClient(configuration["MongoDbSettings:ConnectionString"]);
        var database = client.GetDatabase(configuration["MongoDbSettings:DatabaseName"]);
        _products = database.GetCollection<Product>("Products");
    }

    public List<Product> GetAll() => _products.Find(_ => true).ToList();

}
Registracija servisa u Program.cs:

builder.Services.AddSingleton<ProductService>();
Korišćenje servisa u kontroleru:

[ApiController]
[Route("[controller]")]
public class ProductController : ControllerBase
{
private readonly ProductService \_service;

    public ProductController(ProductService service)
    {
        _service = service;
    }

    [HttpGet]
    public IActionResult Get()
    {
        var proizvodi = _service.GetAll();
        return Ok(proizvodi);
    }

}

7. Autentifikacija (osnovno)

Za zaštitu API-ja koristi se JWT (JSON Web Token) autentifikacija. Nakon prijave, korisniku se izdaje token koji se koristi pri svakom narednom zahtevu.

Neophodni paketi:
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
Osnovna konfiguracija:
U Program.cs potrebno je registrovati autentifikaciju:

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
.AddJwtBearer(options =>
{
options.TokenValidationParameters = new TokenValidationParameters
{
ValidateIssuer = true,
ValidateAudience = true,
ValidIssuer = "issuer",
ValidAudience = "audience",
IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("tajni-kljuc"))
};
});

app.UseAuthentication();
app.UseAuthorization();

Primer generisanja JWT tokena:
[HttpPost("login")]
public IActionResult Login(string username, string password)
{
if (username == "admin" && password == "lozinka")
{
var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes("tajni-kljuc"));
var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: "api-issuer",
            audience: "api-audience",
            expires: DateTime.Now.AddHours(1),
            signingCredentials: creds
        );

        return Ok(new { token = new JwtSecurityTokenHandler().WriteToken(token) });
    }

    return Unauthorized();

}

Zaštita ruta:
Dodavanjem [Authorize] iznad metode ili kontrolera, omogućava se pristup samo korisnicima sa važećim tokenom:
[Authorize]
public class ProtectedController : ControllerBase { ... }

U kontroleru se može dodati login metoda koja generiše JWT token, a za testiranje se koristi Authorization: Bearer {token} u zaglavlju HTTP zahteva. Za potpuniju implementaciju, preporučuje se povezivanje sa bazom i proverom korisničkih podataka.

8. Korisne komande
   Komanda Objašnjenje
   dotnet --version Prikazuje verziju instaliranog .NET SDK-a
   dotnet new webapi Kreira novi Web API projekat
   dotnet run Pokreće aplikaciju
   dotnet build Build-uje aplikaciju
   dotnet ef migrations add Kreira migraciju za bazu
   dotnet ef database update Ažurira bazu podataka na osnovu migracija

Testiranje API-ja
Za testiranje API endpoint-a može se koristiti alat kao što su Postman ili komanda curl.

Primer curl zahteva:

curl https://localhost:5001/weatherforecast
Ako je potreban dodatak za povezivanje autentifikacije sa bazom korisnika, to se može dopuniti posebno.
