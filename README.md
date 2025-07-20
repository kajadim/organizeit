# OrganizeIt

## Opis projekta

OrganizeIt je full-stack platforma koja povezuje organizatore događaja, dobavljače resursa i učesnike na jednom mestu. Organizatori mogu da kreiraju i upravljaju događajima, dobavljači mogu da nude resurse, dok učesnici mogu da kupuju karte i rezervišu dodatne resurse.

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
└── sandbox/ # pomoćni fajlovi

## Preduslovi

Pre pokretanja projekta potrebno je instalirati sledeći softver:

- Git (za kloniranje repozitorijuma)

- .NET 8 SDK (za backend)

- Node.js (LTS verzija, npr. v18.x ili v20.x)

- npm (dolazi uz Node.js)

- Expo CLI (za mobilnu aplikaciju):

  npm install -g expo-cli

- MongoDB (lokalna instalacija) i pokrenut replika set:

  mongod --dbpath <putanja_do_baze> --replSet rs0 --bind_ip localhost
  mongo --eval "rs.initiate()"

## Konfiguracija okruženja

Sva podešavanja za konekciju sa bazom podataka i JWT autentikaciju već su uključena u src/backend obe ap/appsettings.json (i appsettings.Development.json). Potrebno je samo da proverite sledeće sekcije i, ukoliko želite, prilagodite vrednosti:

- MongoDbSettings: konekcioni string za replika set, naziv baze i kolekcija
- Jwt: ključ, issuer i audience.
  Ukoliko želite da promenite ove vrednosti bez izmene fajlova, možete da postavite odgovarajuće promenljive okruženja (npr. MongoDbSettings**ConnectionString, Jwt**Key).

## Instalacija i pokretanje

1. Kloniranje repozitorijuma

git clone http://gitlab.pmf.kg.ac.rs/si2025/organizeit.git
cd organizeit

2. Backend

cd 'src\backend obe ap\'
dotnet restore
dotnet build
dotnet run # development

Aplikacija će biti dostupna na URL-ovima definisanim u launchSettings.json, na primer:

- http://localhost:5148
- https://localhost:7155

3. Web frontend

cd src/frontend-web
npm install
npm run dev # development

Frontend će biti dostupan na portu definisanom u vite.config.js (po defaultu 5173).

- http://localhost:5173/

4. Mobilna aplikacija

cd src/frontendMob/MobilnaApl
npm install
expo start # development

Pratite uputstva u CLI-ju za pokretanje na simulatoru ili uređaju.

## Korišćeni portovi

Podrazumevani portovi u development okruženju (preuzeti iz launchSettings.json i vite.config.js):

- Backend API (HTTP): 5148

- Backend API (HTTPS): 7155

- Web frontend: 5173

- Expo dev tools: 19000

U produkciji portovi mogu biti drugačiji, u zavisnosti od hosting okruženja i reverse proxy konfiguracije.
