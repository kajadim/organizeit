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

- Otvoriti pregledač i posetiti zvanični sajt: [https://nodejs.org/en/download/](https://nodejs.org/en/download/)

- Preuzeti **LTS (Long Term Support)** verziju za Windows (instalacioni `.msi` fajl).

- Pokrenuti preuzeti fajl i pratiti dalje korake:  

  - Kliknuti "Next"  
  - Prihvatiti licencni ugovor  
  - Izabrati lokaciju instalacije ili ostaviti podrazumevanu  
  - Kliknuti "Next" do završetka instalacije

- Nakon instalacije, otvoriti **Command Prompt** ili **PowerShell** i proveriti da li su Node.js i npm uspešno instalirani:

  - node -v
  - npm -v

Ako su obe komande uspešne i prikazuju verziju, instalacija je uspešna.

### 3.1.2 macOS

- Najjednostavniji način je korišćenje Homebrew paketa (instalirati ga sa https://brew.sh/):

- Otvoriti Terminal i uneti:

  - brew install node

- Kada se instalacija završi, proveriti verzije:

  - node -v
  - npm -v

Ako su obe komande uspešne i prikazuju verziju, instalacija je uspešna.

Alternativno, možete skinuti Node.js instalacioni paket direktno sa nodejs.org i instalirati ga kao na Windowsu.

### 3.1.3 Linux (Ubuntu)

- Otvoriti terminal.

- Ažurirati listu paketa:

  - sudo apt update

- Instalirati Node.js (koristi LTS verziju):

- Najbolji način je instalacija preko NodeSource repozitorijuma:

  - curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
  - sudo apt-get install -y nodejs

- Proveriti instalaciju Node.js i npm:

  - node -v 
  - npm -v

Ako su obe komande uspešne i prikazuju verziju, instalacija je uspešna.

---

## 4. Kreiranje React Projekta

### 4.1 Create React App (CRA)

Create React App (CRA) je zvanični alat za brzo postavljanje React projekata. Automatski konfiguriše sve neophodne alate kao što su Webpack, Babel i ESLint.

- Otvoriti terminal ili komandnu liniju.

- Preći u direktorijum gde želite da kreirate projekat, npr:

  - cd ~/Documents

- Kreirati novi React projekat komandom:

  - npx create-react-app ime-projekta
  - npx pokreće alat bez potrebe za globalnom instalacijom.

- Ući u direktorijum projekta:

  - cd ime-projekta

- Pokrenuti razvojni server:

  - npm start

Otvoriti u browseru adresu: http://localhost:3000 ili zadržati Ctrl i kliknuti mišem na link server-a u terminal-u

### 4.2 Kreiranje React projekta sa Vite

[Vite](https://vitejs.dev/) je moderan alat za brzu izgradnju frontend aplikacija. Pruža brže pokretanje i rad u razvoju u poređenju sa Create React App (CRA).

- Otvoriti terminal ili komandnu liniju.

- Preći u direktorijum gde želite da kreirate projekat, npr:

  - cd ~/Documents

- Kreirati novi React projekat komandom:

  - npm create vite@latest ime-projekta

- Ući u direktorijum projekta:

  - cd ime-projekta

- Instalirati zavisnosti:

  - npm install

- Pokrenuti razvojni server:

  - npm run dev

Otvoriti u browseru adresu http://localhost:5173 ili zadržati Ctrl i kliknuti mišem na link server-a u terminalu.

### 4.3 Struktura osnovnog React projekta

Nakon kreiranja projekta se možе videti sledeća struktura:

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

src/App.js — glavna React komponenta koja se može menjati.

---

## 5. Osnovni React Koncepti

### JSX (JavaScript XML)

  - JSX je poseban sintaksni dodatak za JavaScript koji omogućava da u kodu pišeš HTML u React komponentama.
  - To nije klasičan HTML – pre nego što dođe do browsera, JSX se transpajluje u React.createElement pozive.

    - const element = <h1>Zdravo, svete!</h1>;

  - Ovo je isto što i:

    - const element = React.createElement('h1', null, 'Zdravo, svete!');

  - Zašto koristimo JSX?

    - Lakše se pišu i čitaju strukture komponenti.

    - Pišemo izgled interfejsa unutar JavaScript-a na prirodan način.

### Komponente

  - Komponente su delovi korisničkog interfejsa (UI) koje možeš da koristiš više puta.

  - Mogu biti:

    - funkcijske komponente (najčešće se koriste)

    - klasne komponente (ređe, stariji način)

  - Primer funkcijske komponente:

    function Pozdrav() 
    {
      return <h1>Zdravo!</h1>;
    }

  - Kako se koristi:

    - <Pozdrav />

  - Zašto komponente?

    - Organizuju kod u manje, nezavisne delove.
    - Omogućavaju ponovno korišćenje koda.


### Props (Properties)

  - Props su podaci koje šalješ iz roditeljske komponente u dečiju komponentu.
  - One su read-only (ne mogu se menjati u komponenti koja ih prima).

  - Primer:

    function Pozdrav(props) 
    {
      return <h1>Zdravo, {props.ime}!</h1>;
    }

  - Korišćenje:

    - <Pozdrav ime="Ana" />
    - <Pozdrav ime="Marko" />

  - Zašto props?

    - Omogućavaju komponentama da budu dinamične i prilagodljive.

  
### State (Stanje)

  - State je interni podatak komponente koji može da se menja tokom vremena.
  - Kad se state promeni → React osveži UI.

  - Primer:

    import { useState } from 'react';

    function Brojac() 
    {
        const [broj, setBroj] = useState(0);

        return (
          <div>
            <p>Broj: {broj}</p>
            <button onClick={() => setBroj(broj + 1)}>Povećaj</button>
          </div>
        );
      }

  - Zašto state?

    - Omogućava komponentama da pamte i menjaju podatke u toku rada aplikacije.

### Event Handling

  - To je način da reaguješ na korisničke akcije (klikovi, unosi, hover...).

  - Primer:

    function Dugme() 
    {
      function klik() 
      {
        alert('Kliknuto!');
      }

      return <button onClick={klik}>Klikni me</button>;
    }

  - Napomena:

    - Koristi se camelCase (onClick, onChange, onSubmit…).
    - Funkcija se najčešće daje kao referenca (ne pozivaš je odmah).

  
### Conditional Rendering

  - To je uslovno prikazivanje elemenata na osnovu nekog stanja ili props-a.

  - Primer:

    function Prikaz({ ulogovan }) 
    {
      if (ulogovan) 
      {
        return <h1>Dobrodošao nazad!</h1>;
      } 
      else 
      {
        return <h1>Molim prijavite se.</h1>;
      }
    }

  - Ili kraće (ternarni operator):

    - <h1>{ulogovan ? 'Dobrodošao nazad!' : 'Molim prijavite se.'}</h1>

  - Zašto conditional rendering?

    - Omogućava da prikažeš različit sadržaj u zavisnosti od podataka ili stanja.

---

## 6. Zaključak i Resursi

ReactJS u kombinaciji sa modernim alatima poput Vite-a (alat za razvoj web aplikacija), Tailwind CSS-a (framework za brže pisanje stilova) i VS Code-a predstavlja snažan temelj za izgradnju savremenih frontend aplikacija. Omogućava komponentno baziran razvoj, efikasno upravljanje stanjima i laku integraciju sa dizajnerskim rešenjima iz alata kao što je Figma. Zahvaljujući velikoj zajednici i bogatom ekosistemu dodataka, React omogućava brzo prototipisanje, lakše održavanje koda i bržu isporuku funkcionalnih proizvoda spremnih za produkciju.

---

## 7. Preporučeni linkovi:

- [Zvanična dokumentacija ReactJS](https://reactjs.org/)
- [Create React App GitHub](https://github.com/facebook/create-react-app)
- [Node.js download](https://nodejs.org/en/download/)
- [Homebrew (macOS)](https://brew.sh/)