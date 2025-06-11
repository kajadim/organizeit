# React Native - Detaljan Vodič za Instalaciju, Podešavanje i Razvoj

---

## 1. Uvod u React Native

React Native je open-source framework razvijen od strane Facebook-a koji omogućava pravljenje mobilnih aplikacija za iOS i Android koristeći JavaScript i React paradigmu. Omogućava pisanje aplikacija koje koriste nativne komponente, čime se postiže visok nivo performansi i korisničkog iskustva, a istovremeno se koristi jedan zajednički kod za više platformi.

---

## 2. Tehnički zahtevi

- Operativni sistem: Windows 10+, macOS 10.14+ (za iOS razvoj neophodan je macOS)
- Node.js: Verzija 16+ (LTS)
- RAM: Minimum 8 GB (preporučeno 16 GB+ za emulatore)
- Android Studio (za Android emulatore i build)
- Xcode (za iOS razvoj, samo na macOS)
- Editor: Visual Studio Code sa pluginima (React Native Tools, ESLint, Prettier)

---

## 3. Instalacija i Podešavanje Okruženja

### 3.1 Instalacija Node.js i npm

Node.js i npm su osnovni alati za rad sa React Native.

### 3.2 Instalacija React Native CLI

React Native CLI se koristi za kreiranje i upravljanje projektima.

- npm install -g react-native-cli

### 3.3 Instalacija Android Studio (Windows/macOS/Linux)

1. Preuzeti i instalirati Android Studio sa [https://developer.android.com/studio](https://developer.android.com/studio)

2. Tokom instalacije, obavezno izabrati instalaciju Android SDK, Android SDK Platform i Android Virtual Device (AVD).

3. Postaviti ANDROID_HOME promenljivu okruženja:

    - Na Windowsu:

        - setx ANDROID_HOME "C:\Users\<tvoj-korisnik>\AppData\Local\Android\Sdk"

    - Na macOS/Linux:

        - export ANDROID_HOME=$HOME/Library/Android/sdk
        - export PATH=$PATH:$ANDROID_HOME/emulator
        - export PATH=$PATH:$ANDROID_HOME/tools
        - export PATH=$PATH:$ANDROID_HOME/tools/bin
        - export PATH=$PATH:$ANDROID_HOME/platform-tools

    - Instalacija Xcode (samo macOS)

        - Preuzeti i instalirati Xcode iz Mac App Store.
        - Otvoriti Xcode i instalirati dodatne alate (Command Line Tools).

---

## 4. Kreiranje React Native Projekta

### 4.1 Kreiranje projekta pomoću React Native CLI

- Otvoriti terminal ili komandnu liniju.

- Kreirati novi projekat komandom:

    - react-native init ImeProjekta

- Ući u direktorijum projekta:

    - cd ImeProjekta

- Pokretanje projekta:

    - Za Android:

        - npx react-native run-android

    - Za iOS (samo na macOS):

        - npx react-native run-ios

Napomena: Pre pokretanja emulacije, proveriti da li je Android emulator ili iOS simulator pokrenut.

- Struktura osnovnog React Native projekta

ImeProjekta/
├── android/ # Android specifični fajlovi i konfiguracije
├── ios/ # iOS specifični fajlovi i konfiguracije
├── node_modules/ # Instalirani paketi
├── src/ # Izvorni kod aplikacije (preporučeno)
│ ├── components/ # Komponente
│ ├── screens/ # Ekrani
│ └── ... # Ostali fajlovi
├── App.js # Glavna React Native komponenta
├── package.json # Opis projekta i zavisnosti
└── README.md # Informacije o projektu

---

## 5. Osnovni React Native Koncepti

- JSX (JavaScript XML)
- Komponente
- Props (Properties)
- State (Stanje)
- StyleSheet (stilizacija u React Native)
- Navigation (React Navigation ili druge biblioteke)
- Event Handling
- Platform-specific code (pisanje koda specifičnog za iOS ili Android)

---

## 6. Zaključak i Resursi

React Native omogućava efikasan razvoj multiplatformskih mobilnih aplikacija koristeći poznate React paradigme i JavaScript. Sa bogatom zajednicom, brojnim bibliotekama i alatima, kao i podrškom za nativne module, predstavlja odličan izbor za brzo i kvalitetno pravljenje mobilnih rešenja.

---

## 7. Preporučeni linkovi:

- [Zvanična dokumentacija React Native](https://reactnative.dev/)
- [React Native GitHub](https://github.com/facebook/react-native)
- [Node.js download](https://nodejs.org/en/download/)
- [Android Studio download](https://developer.android.com/studio)
- [Xcode (macOS)](https://developer.apple.com/xcode/)
- [Expo (alat za razvoj React Native aplikacija)](https://expo.dev/)