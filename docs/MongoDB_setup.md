# MongoDB – Instalacija i Podešavanje

Ovaj dokument opisuje kako instalirati i podesiti MongoDB bazu podataka, kao i kako koristiti osnovne alate za rad sa njom (komandna linija i MongoDB Compass).

---

## Instalacija MongoDB-a

### Windows

1. **Preuzimanje:**

   - Idi na zvaničnu stranicu: [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)
   - Izaberi verziju za `Windows`, tip `MSI`, i klikni `Download`.

2. **Instalacija:**

   - Pokreni `.msi` fajl.
   - Izaberi `Complete` instalaciju.
   - Obavezno označi opciju `Install MongoDB as a Service` (automatski start servera).
   - Po želji instaliraj i **MongoDB Compass** – GUI alat.

3. **Završi instalaciju.**

---

## Konektovanje na MongoDB

### Komandna linija (mongo shell)

Pokreni interaktivnu mongo konzolu:

```bash
mongosh
```

Ako se sve instaliralo ispravno, dobićeš prompt:

```bash
test>
```

Tu možeš unositi MongoDB komande.

---

## GUI alat: MongoDB Compass

1. Preuzmi sa: [https://www.mongodb.com/try/download/compass](https://www.mongodb.com/try/download/compass)
2. Instaliraj i pokreni.
3. Konekcija:

   - Connection String: `mongodb://localhost:27017`
   - Klikni `Connect`.

---

## Kreiranje baze i kolekcije

U `mongosh`:

```js
use mojaBaza;

db.korisnici.insertOne({
  ime: "Marko",
  prezime: "Marković",
  email: "marko@example.com"
});
```

- `use mojaBaza` – kreira ili bira bazu
- `db.korisnici` – kolekcija (ekvivalent tabela)
- `insertOne()` – dodaje jedan dokument

---

## Osnovne komande

```js
show dbs               // prikazuje sve baze
use nazivBaze          // bira bazu
show collections       // prikazuje kolekcije u bazi
db.kolekcija.find()    // prikazuje sve dokumente
db.kolekcija.insertOne({ime: "Ana"})    // ubacuje novi dokument
```

---
