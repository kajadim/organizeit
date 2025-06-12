
## .NET - Instalacija i Podešavanje Okruženja

## 1. Preuzimanje i Instalacija .NET SDK

Da biste mogli da pravite .NET aplikacije, potrebno je da instalirate .NET SDK (Software Development Kit).

## Zvanični link:
[https://dotnet.microsoft.com/en-us/download](https://dotnet.microsoft.com/en-us/download)

## Kako znati koji SDK vam treba:
- Ako pravite **web aplikaciju**, birajte verziju koja podržava **ASP.NET Core**.
- Preporučena verzija: `.NET 8` (ili najnovija LTS verzija).

## Instalacija:
1. Otvori link iznad i izaberi svoj operativni sistem.
2. Preuzmi i pokreni instalaciju `.NET SDK`.
3. Nakon instalacije proveri da li je uspešna:
   ```bash
   dotnet --version
   ```

---

## 2. Kreiranje novog ASP.NET Core Web API projekta

Pokreni terminal i izvrši sledeću komandu:

```bash
dotnet new webapi -n ImeProjekta
cd ImeProjekta
```

Ova komanda kreira folder sa projektom i podrazumevani REST API.

---

## 3. Pokretanje projekta

Da pokreneš aplikaciju:

```bash
dotnet run
```

Podrazumevano će se pokrenuti na `https://localhost:5001` ili `http://localhost:5000`.

---

## 4. Struktura Web API projekta

- **Program.cs** – Ulazna tačka aplikacije
- **Startup.cs** *(u starijim verzijama)* – Konfiguracija servisa i rutiranja
- **Controllers/** – Folder sa kontrolerima (API endpoint-ima)
- **appsettings.json** – Konfiguracija aplikacije

---

## 5. Podešavanje Entity Framework Core (za bazu podataka)

Instaliraj Entity Framework Core za SQL Server:

```bash
dotnet add package Microsoft.EntityFrameworkCore.SqlServer
dotnet add package Microsoft.EntityFrameworkCore.Tools
```

---

## 6. Autentifikacija (osnovno)

Ako želiš da koristiš autentifikaciju, možeš dodati:

```bash
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
```

JWT autentifikacija se koristi za autentifikaciju korisnika

---

## 7. Korisne komande

| Komanda                          | Objašnjenje                            |
|----------------------------------|----------------------------------------|
| `dotnet --version`              | Proveri verziju .NET SDK-a             |
| `dotnet new webapi`             | Kreiraj novi Web API projekat          |
| `dotnet run`                    | Pokreni aplikaciju                     |
| `dotnet build`                  | Build-uj aplikaciju                    |
| `dotnet ef migrations add`      | Kreiraj migraciju                      |
| `dotnet ef database update`     | Ažuriraj bazu podataka                 |

---

## Testiranje API-ja

Možete koristiti **Postman** ili **curl** da testirate vaše endpoint-e.

Primer curl poziva:
```bash
curl https://localhost:5001/weatherforecast
```

---

