# OrganizeIt

## Aplikacija

- Web aplikacija se moze naći na adresi:
  [http://softeng.pmf.kg.ac.rs:11042/](http://softeng.pmf.kg.ac.rs:11042/)
- Mobilna aplikacija se može preuzeti na adresi:
  [http://softeng.pmf.kg.ac.rs:11043/download](http://softeng.pmf.kg.ac.rs:11043/download)
- Port backenda : 11041

## Opis projekta

OrganizeIt je full-stack platforma koja povezuje organizatore događaja, dobavljače resursa i učesnike na jednom mestu. Organizatori mogu da kreiraju i upravljaju događajima, dobavljači mogu da nude resurse, dok učesnici mogu da kupuju karte i rezervišu dodatne resurse.

```text
## Struktura direktorijuma

Nakon kloniranja repozitorijuma, vidite sledeću strukturu u projektu:
organizeit/
├── README.md
├── docs/
├── src/
│ ├── backend obe ap/ # .NET 8 backend projekat
│ │ └── backend obe ap.csproj
│ ├── frontend-web/ # React web aplikacija (Vite)
│ │ └── package.json
│ └── frontendMob/
│ └── MobilnaApl/ # React Native + Expo mobilna aplikacija
│ └── app.json
└── sandbox/
```

## Preduslovi

Pre pokretanja projekta potrebno je instalirati sledeći softver:

- Git (za kloniranje repozitorijuma)  
  [https://git-scm.com/downloads](https://git-scm.com/downloads)
- .NET 8 SDK (za backend)  
  [https://dotnet.microsoft.com/download/dotnet/8.0](https://dotnet.microsoft.com/download/dotnet/8.0)
- Node.js (LTS verzija, npr. v18.x ili v20.x)
  [https://nodejs.org/en/download/](https://nodejs.org/en/download/)
- Expo CLI (za mobilnu aplikaciju):

```bash
  npm install -g expo-cli
```

- MongoDB Community Server (baza podataka)
  [https://www.mongodb.com/try/download/compass](https://www.mongodb.com/try/download/compass)
- MongoDB Shell (mongosh)
  [https://www.mongodb.com/try/download/shell](https://www.mongodb.com/try/download/shell)
- ExpoGo (aplikacija na telefonu za pokretanje i testiranje)
  Android / iOS prodavnice

## Konfiguracija okruženja

### Backend konfiguracija

Sva podešavanja za konekciju sa bazom podataka i JWT autentikaciju već su uključena u src/backend obe ap/appsettings.json (i appsettings.Development.json). Potrebno je samo da proverite sledeće sekcije i, ukoliko želite, prilagodite vrednosti:

- MongoDbSettings: konekcioni string za replika set, naziv baze i kolekcija

```json
"MongoDbSettings": {
  "ConnectionString": "mongodb://localhost:27017/?replicaSet=rs0",
  "DatabaseName": "OrganizeITDB",
  "OrganizersCollectionName": "Organizers",
  "SuppliersCollectionName": "Suppliers",
  "UsersCollectionName": "Users",
  "EventsCollectionName": "Events",
  "ResourcesCollectionName": "Resources",
  "TicketTypesCollectionName": "TicketTypes",
  "ResourceReservationsCollectionName": "ResourceReservations",
  "NotificationCollectionName": "Notifications",
  "TicketInstanceCollectionName": "TicketInstances"
}
```

- Jwt: ključ, issuer i audience.

```json
"Jwt": {
  "Key": "my_super_secret_key_123456789012345678901234567890",
  "Issuer": "event-api",
  "Audience": "event-client"
}
```

- Osnovni URL frontend aplikacije koji se koristi za generisanje QR kodova.

```json
"TicketLinks": {
  "FrontendBaseUrl": "http://<vaša-IP-adresa>:<port>"
}
```

Umesto <vaša-IP-adresa>, zamenite lokalnom IP adresom računara na kome pokrećete frontend.  
Umesto <port>, podesiti onaj koji koristi Vite (dev server za React). 5173 je default port kod Vite projekata.

### Frontend (web) konfiguracija

U folderu src/frontend-web kreirati .env fajl sa sledećim sadržajem:

```json
VITE_API_URL = http://localhost:5148/api
VITE_VERIFY_TICKET_URL = http://<vaša-IP-adresa>:7155/api/TicketInstance/verify/
```

U VITE_API_URL postaviti svoj localhost port koji služi za pristup backendu sa svog računara.  
U VITE_VERIFY_TICKET_URL postaviti svoju <vaša-IP-adresa> na lokalnu IP adresu i mrežni port.

### Frontend (mob) konfiguracija

-Frontend (mob):U folderu src/frontendMob/MobilnaApl kreirati .env fajl sa sledećim sadržajem:

```json
API_URL=http://<vaša-IP-adresa>:<backend-port>/api
```

Umesto <vaša-IP-adresa>, podesiti lokalnu IP adresu računara.  
Port je isti kao onaj koji se koristi za backend API (npr. 7155).  
IP adresu se može pronaći komandom:

- Windows:

```bash
ipconfig (pogledati IPv4 address)
```

- macOS/Linux:

```bash
ifconfig
```

Mobilni telefon i računar moraju biti na istoj Wi-Fi mreži, kako bi Expo aplikacija mogla da pristupi backendu.

### Konfiguracija baze

Kako bi aplikacija mogla da koristi **transakcije**, potrebno je omogućiti **replica set** u MongoDB-u.

1. Pronađite MongoDB konfiguracioni fajl (npr. u putanji:  
   `C:\Program Files\MongoDB\Server\8.0\bin\mongod.cfg`)

2. Izmenite sadržaj tako da uključi podešavanje za **replication** i podesite `dbPath` i `log` putanje prema vašem računaru:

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

3. Kreirajte folder C:\mongodb-data (ili bilo koju drugu putanju koju navedete u dbPath).

4. Sačuvajte fajl i restartujte MongoDB servis.

5. Nakon restartovanja, pokrenite mongosh i inicijalizujte replica set komandom:

```js
rs.initiate();
```

6. Proverite status:

```js
rs.status();
```

## Instalacija i pokretanje

1. Kloniranje repozitorijuma

```bash
git clone http://gitlab.pmf.kg.ac.rs/si2025/organizeit.git
cd organizeit
```

2. Backend

```bash
cd 'src\backend obe ap\'
dotnet restore
dotnet build
dotnet run # development
```

Aplikacija će biti dostupna na:

- http://localhost:5148

3. Web frontend

```bash
cd src/frontend-web
npm install
npm run dev # development
```

Frontend će biti dostupan na portu definisanom u vite.config.js (po defaultu 5173).

- http://localhost:5173/

4. Mobilna aplikacija

```bash
cd src/frontendMob/MobilnaApl
npm install
npx expo start # development
```

Otvara se Expo dev alat sa QR kodom. Potrebno je skenirati QR kod preko Expo Go aplikacije.

5. Baza

```bash
net start MongoDb
```

Pokrenuti pre backend dela.
