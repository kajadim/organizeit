# ReactJS - Detaljan Vodič za Instalaciju, Podešavanje i Razvoj
 
---

## 1. Uvod u ReactJS

ReactJS je moderna i efikasna JavaScript biblioteka kreirana za izgradnju korisničkih interfejsa (UI) u web aplikacijama. Razvio ju je tim iz Facebook-a kako bi olakšao pravljenje dinamičnih, interaktivnih i responzivnih korisničkih elemenata koji se lako održavaju i ponovo koriste kroz koncept komponenti. React koristi deklarativni pristup koji omogućava programerima da definišu kako UI treba da izgleda u određenom trenutku, a biblioteka automatski upravlja promenama u prikazu na osnovu promena podataka.

---

## 2. Tehnički zahtevi

- Operativni sistem: Windows 10+, macOS 10.14+, Ubuntu 18.04+
- Node.js: Verzija 16+ (LTS)
- RAM: Minimum 4 GB (preporučeno 8 GB+)
- Browser: Google Chrome ili Firefox
- Editor: Visual Studio Code sa pluginima (React Snippets, ESLint, Prettier)

---

## 3. Instalacija i Podešavanje Okruženja

### 3.1 Instalacija Node.js i npm

Node.js i njegov paket menadžer npm su neophodni za pokretanje React aplikacija.

### 3.1.1 Windows

- Otvori pregledač i poseti zvanični sajt: [https://nodejs.org/en/download/](https://nodejs.org/en/download/)

- Preuzmi **LTS (Long Term Support)** verziju za Windows (instalacioni `.msi` fajl).

- Pokreni preuzeti fajl i prati dalje korake:  

  - Klikni "Next"  
  - Prihvati licencni ugovor  
  - Izaberi lokaciju instalacije ili ostavi podrazumevanu  
  - Klikni "Next" do završetka instalacije

- Nakon instalacije, otvori **Command Prompt** ili **PowerShell** i proveri da li su Node.js i npm uspešno instalirani:

  - node -v
  - npm -v

Ako su obe komande uspešne i prikazuju verziju, instalacija je uspešna.

### 3.1.2 macOS

- Najjednostavniji način je korišćenje Homebrew paketa (ako nemaš Homebrew, instaliraj ga sa https://brew.sh/):

- Otvori Terminal i unesi:

  - brew install node

- Kada se instalacija završi, proveri verzije:

  - node -v
  - npm -v

Ako su obe komande uspešne i prikazuju verziju, instalacija je uspešna.

Alternativno, možeš skinuti Node.js instalacioni paket direktno sa nodejs.org i instalirati ga kao na Windowsu.

### 3.1.3 Linux (Ubuntu)

- Otvori terminal.

- Ažuriraj listu paketa:

  - sudo apt update
  

- Instaliraj Node.js (koristi LTS verziju):

- Najbolji način je instalacija preko NodeSource repozitorijuma:

  - curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
  - sudo apt-get install -y nodejs

- Proveri instalaciju Node.js i npm:

  - node -v 
  - npm -v

Ako su obe komande uspešne i prikazuju verziju, instalacija je uspešna.

---

## 4. Kreiranje React Projekta

### 4.1 Create React App (CRA)

Create React App (CRA) je zvanični alat za brzo postavljanje React projekata. Automatski konfiguriše sve neophodne alate kao što su Webpack, Babel i ESLint.

- Otvori terminal ili komandnu liniju.

- Navigiraj do foldera gde želiš da kreiraš projekat, npr:

  - cd ~/Documents

- Kreiraj novi React projekat komandom:

  - npx create-react-app ime-projekta
  - npx pokreće alat bez potrebe za globalnom instalacijom.

- Uđi u direktorijum projekta:

  - cd ime-projekta

- Pokreni razvojni server:

  - npm start

Otvori u browseru adresu: http://localhost:3000 ili zadrži Ctrl i klikni mišem na link server-a u terminal-u

- Struktura osnovnog React projekta

Nakon kreiranja projekta videćeš sledeću strukturu:

ime-projekta/
├── node_modules/       # Instalirani paketi
├── public/             # Javne datoteke (index.html, favicon)
├── src/                # Izvorni kod aplikacije
│   ├── App.js          # Glavna React komponenta
│   ├── index.js        # Ulazna tačka aplikacije
│   └── ...             # Ostale komponente i fajlovi
├── package.json        # Opis projekta i zavisnosti
└── README.md           # Automatski generisani fajl sa informacijama

src/index.js — pokreće React aplikaciju i renderuje je u public/index.html.

src/App.js — glavni React komponent koji se može menjati.

---

## 5. Osnovni React Koncepti

- JSX (JavaScript XML)
- Komponente
- Props (Properties)
- State (Stanje)
- Event Handling
- Conditional Rendering

---

## 6. Zaključak i Resursi

ReactJS u kombinaciji sa modernim alatima poput Vite-a, Tailwind CSS-a i VS Code-a predstavlja snažan temelj za izgradnju savremenih frontend aplikacija. Omogućava komponentno baziran razvoj, efikasno upravljanje stanjima i laku integraciju sa dizajnerskim rešenjima iz alata kao što je Figma. Zahvaljujući velikoj zajednici i bogatom ekosistemu dodataka, React omogućava brzo prototipisanje, lakše održavanje koda i bržu isporuku funkcionalnih proizvoda spremnih za produkciju.

---

## 7. Preporučeni linkovi:

- [Zvanična dokumentacija ReactJS](https://reactjs.org/)
- [Create React App GitHub](https://github.com/facebook/create-react-app)
- [Node.js download](https://nodejs.org/en/download/)
- [Homebrew (macOS)](https://brew.sh/)