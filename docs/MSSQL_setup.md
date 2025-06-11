### `MSSQL-Setup.md`

# Microsoft SQL Server – Instalacija i Podesavanje

Ovaj dokument opisuje kako instalirati i podesiti Microsoft SQL Server (MS SQL) i SQL Server Management Studio (SSMS).

---

## Instalacija MS SQL Servera

### Windows

1. **Preuzimanje:**

   * Poseti: [https://www.microsoft.com/en-us/sql-server/sql-server-downloads](https://www.microsoft.com/en-us/sql-server/sql-server-downloads)
   * Preuzmi verziju: `Developer` (besplatna i puna funkcionalnost za razvoj).

2. **Pokretanje instalacije:**

   * Pokreni instalacioni fajl i izaberi opciju `Basic` ili `Custom`.
   * Ako izabereš `Custom`, možeš birati gde da instaliraš i koje komponente.
   * Nakon instalacije, zapamti instancu (npr. `MSSQLSERVER`).

3. **Podešavanje autentifikacije:**

   * Preporučuje se da omogućiš `Mixed Mode Authentication` (Windows + SQL Server logovanje).
   * Postavi `sa` (System Administrator) lozinku i zapamti je.

4. **Završi instalaciju** i restartuj sistem ako je potrebno.

---

## Instalacija SQL Server Management Studio (SSMS)

1. Idi na: [https://aka.ms/ssms](https://aka.ms/ssms)
2. Preuzmi i instaliraj **SSMS** (grafički alat za rad sa bazama).
3. Pokreni SSMS i poveži se na instancu servera:

   * Server name: `localhost` ili `localhost\IME_INSTANCE`
   * Authentication: `SQL Server Authentication`
   * Login: `sa`
   * Password: (unesi svoju lozinku)

---

## Provera konekcije

* Ako se uspešno konektuješ, videćeš listu baza.
* Kreiraj test bazu:

```sql
CREATE DATABASE TestBaza;
GO
```

---

## Kreiranje korisnika i dodela privilegija

```sql
-- Kreiraj korisnika:
CREATE LOGIN korisnik1 WITH PASSWORD = 'lozinka123';
GO

-- Dodeli prava nad bazom:
USE TestBaza;
CREATE USER korisnik1 FOR LOGIN korisnik1;
EXEC sp_addrolemember 'db_owner', 'korisnik1';
GO
```

---

## Korisni SQL Server servisi

* **SQL Server Configuration Manager** – za upravljanje instancom i mrežnim podešavanjima.
* **SQL Server Profiler** – alat za praćenje upita i performansi.
* **Services (services.msc)** – proveri da li je `SQL Server (MSSQLSERVER)` servis pokrenut.

