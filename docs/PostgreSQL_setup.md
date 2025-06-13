# PostgreSQL – setup i instalacija

Ovaj dokument opisuje kako instalirati i podesiti PostgreSQL server i PgAdmin alat za lokalni razvoj.

---

## Instalacija PostgreSQL-a (Windows)

1. **Preuzimanje:**

   - Poseti: [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/)
   - Preuzmi Windows instalacioni paket (od EnterpriseDB), najnoviju verziju.

2. **Pokretanje instalacije:**

   - Pokreni `.exe` fajl i prati wizard-a za instalaciju.
   - Izaberi direktorijum za instalaciju.
   - Izaberi komponente: PostgreSQL server, pgAdmin, Command Line Tools, StackBuilder (opciono).
   - Postavi `superuser (postgres)` lozinku.
   - Izaberi port (podrazumevano: `5432`).
   - Postavi locale (DEFAULT).

3. **Završi instalaciju** i restartuj ukoliko je neophodno.

---

## Konektovanje na PostgreSQL

- Pokreni pgAdmin
- Kreiraj novu konekciju:

  - Name: `neko_ime`
  - Host: `localhost`
  - Port: `5432`
  - Username: `postgres`
  - Password: (koju si postavio tokom instalacije)

---

## Kreiranje baze i korisnika

U pgAdmin-u:

Klik na strelicu nadole, nakon toga desni klik na `postgres` i onda klik na `Query tool`

-- Upiši

SELECT version();

Nakon toga klikni F5 ili `play` dugme

```sql
-- Kreiranje baze:
CREATE DATABASE moja_baza;

-- Kreiranje korisnika:
CREATE USER korisnik1 WITH PASSWORD 'lozinka123';

-- Dodela prava:
GRANT ALL PRIVILEGES ON DATABASE moja_baza TO korisnik1;
```

---

## Promena lozinke postojećem korisniku

```sql
ALTER USER postgres WITH PASSWORD 'nova_lozinka';
```

---

## Napomena

- PostgreSQL koristi **role** sistem – korisnici i privilegije funkcionišu kroz role.
