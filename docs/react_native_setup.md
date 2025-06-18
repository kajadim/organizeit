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

### 3.4 Kreiranje i pokretanje React Native CLI projekta

- Kreirati projekat:

    - react-native init ImeProjekta

- Ući u projekat:

    - cd ImeProjekta

- Pokrenuti aplikaciju:

    - Android:

        - npx react-native run-android

    - iOS (samo macOS):

        - npx react-native run-ios
    
Napomena: Pre pokretanja emulacije, proveriti da li je Android emulator ili iOS simulator pokrenut.

### 3.5 Expo (alternativa bez native podešavanja)

Expo je alat koji omogućava pokretanje React Native aplikacije bez native podešavanja.

- Instalacija Expo CLI:

    - npm install -g expo-cli

- Kreiranje Expo projekta:

    - expo init ImeProjekta

- Ući u projekat:

    - cd ImeProjekta
    
- Pokrenuti aplikaciju:

    - expo start

- Povezivanje sa telefonom:

    - Na telefonu instalirati aplikaciju Expo Go iz Play Store / App Store.
    - Kada se pokrene expo start, na računaru će se pojaviti QR kod.
    - Skenirati QR kod telefonom u Expo Go aplikaciji → odmah se vidi aplikacija.

---

## 4. Osnovne strukture React Native Projekata

- Struktura osnovnog React Native CLI projekta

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

- Struktura osnovnog React Native projekta za Expo:

ImeProjekta/
├── src/                  # Preporučeno mesto za kod
├── App.js                # Glavna komponenta
├── app.json              # Expo konfiguracija
├── package.json          # Zavisnosti i skripte
└── ...

---

## 5. Osnovni React Native Koncepti

### JSX (JavaScript XML)

- JSX je sintaksni dodatak za JavaScript koji omogućava da u React/React Native komponentama pišeš kod sličan HTML-u.
- Iako izgleda kao HTML, JSX se transpajluje u obične JavaScript pozive koji kreiraju elemente.

- Primer:

    - const element = <Text>Zdravo, svet!</Text>;
    
- Ovo omogućava lakše i preglednije pisanje UI-a unutar JavaScript koda.

### Komponente

- Komponente su osnovni gradivni blokovi React i React Native aplikacija.
- To su funkcije ili klase koje vraćaju JSX i predstavljaju delove korisničkog interfejsa.

- Primer funkcionalne komponente:

    function Pozdrav() 
    {
        return <Text>Zdravo!</Text>;
    }

- Komponente mogu imati svoj izgled, logiku i stanje.

### Props (Properties)

- Props su svojstva koja se prosleđuju komponentama da bi ih prilagodile.
- Mogu biti podaci, funkcije ili bilo šta što komponenta treba da zna ili koristi.

- Primer:

    function Pozdrav(props) 
    {
        return <Text>Zdravo, {props.ime}!</Text>;
    }

- Korišćenje:

    - <Pozdrav ime="Marko" />

- Props su nepromenljivi (read-only) unutar komponente.

### State (Stanje)

- State predstavlja podatke koji se menjaju unutar komponente i utiču na prikaz.
- Za razliku od props-a, state može komponenta sama menjati.

- Primer sa React Hook-om:

    - const [broj, setBroj] = React.useState(0);

    function Povećaj() 
    {
        setBroj(broj + 1);
    }

    return (
        <View>
            <Text>Broj: {broj}</Text>
            <Button title="Povećaj" onPress={Povećaj} />
        </View>
    );

- Promena state-a pokreće ponovno renderovanje komponente.

### StyleSheet (stilizacija u React Native)

- StyleSheet je način da se definišu stilovi u React Native-u, slični CSS-u, ali kao JavaScript objekti.

- Primer:

    const stilovi = StyleSheet.create({
        naslov: 
        {
            fontSize: 24,
            color: 'blue',
        },
    });

    <Text style={stilovi.naslov}>Naslov</Text>

- StyleSheet omogućava organizovan i efikasan rad sa stilovima.

### Navigation (React Navigation ili druge biblioteke)

- Navigation omogućava prelazak između različitih ekrana u aplikaciji.
- Najpopularnija biblioteka je React Navigation.

- Primer osnovne navigacije:

    - Definisati stack navigator sa ekranima

    - Koristi se navigation.navigate('ImeEkrana') za prelazak

### Event Handling

- Event handling u React Native podrazumeva reagovanje na korisničke akcije poput dodira, unosa teksta itd.

- Primer:

    <Button title="Klikni me" onPress={() => alert('Kliknuto!')} />

- Metoda onPress reaguje na pritisak na dugme.

### Platform-specific code (pisanje koda specifičnog za iOS ili Android)

- React Native omogućava pisanje koda koji se izvršava samo na određenoj platformi.

- Primer:

    import { Platform, Text } from 'react-native';

    <Text>
        {Platform.OS === 'ios' ? 'iOS korisnik' : 'Android korisnik'}
    </Text>

- Takođe, mogu postojati posebni fajlovi Component.ios.js i Component.android.js sa različitim implementacijama.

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