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

## MongoDB Shell (mongosh)

`mongosh` je zvanični komandno-linijski alat za rad sa MongoDB-om.

- Preuzimanje: [https://www.mongodb.com/try/download/shell](https://www.mongodb.com/try/download/shell)
- Instalacija je standardna (`.msi` fajl na Windows-u, `.pkg` na macOS-u, ili `.deb/.rpm` na Linux-u).
- Nakon instalacije, pokreni:

```bash
mongosh
```

Ako je sve u redu, dobićeš prompt:

```bash
test>
```

## GUI alat: MongoDB Compass

1. Preuzmi sa: [https://www.mongodb.com/try/download/compass](https://www.mongodb.com/try/download/compass)
2. Instaliraj i pokreni.
3. Konekcija:

   - Connection String: `mongodb://localhost:27017`
   - Klikni `Connect`.

---

# Konfiguracija Replica Set-a (za transakcije)

Da bi aplikacija mogla da koristi transakcije, MongoDB mora raditi u replica set modu.

Pronađi konfiguracioni fajl (tipično:
C:\Program Files\MongoDB\Server\<verzija>\bin\mongod.cfg)

Izmeni sadržaj tako da uključi podešavanje za replication:

```yaml
# Where and how to store data.

storage:
dbPath: "C:\\mongodb-data"

# Where to write logging data.

systemLog:
destination: file
logAppend: true
path: "C:\\mongodb-data\\mongod.log"

# Network interfaces

net:
port: 27017
bindIp: 127.0.0.1

# Enable replication (required for transactions)

replication:
replSetName: "rs0"
```

Kreiraj folder C:\mongodb-data (ili neki drugi ako promeniš dbPath).

Restartuj MongoDB servis:

```bash
net stop MongoDB
net start MongoDB
```

Pokreni mongosh i inicijalizuj replica set (samo prvi put):

```bash
rs.initiate();
```

Proveri status:

```bash
rs.status();
```

Ako je sve u redu, videćeš set: "rs0" i da je instanca PRIMARY.

## Linux / macOS

Konfig fajl se obično nalazi u:
/etc/mongod.conf

Dodaj deo za replication:

```bash
replication:
replSetName: "rs0"
```

Restartuj MongoDB servis:

```bash
sudo systemctl restart mongod
```

Pokretanje i provera statusa je ista kao i na Windows-u: rs.initiate(); i rs.status();

# Pokretanje MongoDB-a

- Windows

Ako je MongoDB instaliran kao servis, pre pokretanja aplikacije dovoljno je upaliti servis komandom:

```bash
net start MongoDB
```

Ako je već pokrenut, sistem će prikazati poruku da servis radi.

- Linux / macOS

Na Linux-u ili macOS-u koristi se systemd:

```bash
sudo systemctl start mongod
```

Provera statusa:

```bash
sudo systemctl status mongod
```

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
