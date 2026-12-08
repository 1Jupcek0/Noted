# Noted

Plánovač úkolů, projektů a kalendáře. Semestrální práce KTWA2.

Repozitář obsahuje dvě samostatné aplikace:

| Aplikace | Složka | Technologie | Ke spuštění je potřeba |
|---|---|---|---|
| **React aplikace** (semestrální práce KTWA2) | `frontend/` | React, TypeScript, Vite | pouze **Node.js** |
| **Java aplikace** | `src/` | Spring Boot, Thymeleaf, Oracle DB | Java, Maven, přístup k databázi |

Aplikace se spouštějí odděleně. Pro semestrální práci KTWA2 se spouští React aplikace; Java ani databáze nejsou potřeba.

---

## Spuštění React aplikace

### 1. Instalace Node.js
Z adresy <https://nodejs.org> se stáhne a nainstaluje verze **LTS**. Po instalaci je vhodné terminál zavřít a otevřít znovu.
Správnou instalaci ověří příkaz:

```
node -v
```

Vypíše se číslo verze (např. `v24.x`).

### 2. Přechod do složky `frontend`
```
cd frontend
```
V IntelliJ IDEA lze použít záložku **Terminal**, ve Windows pravé tlačítko na složce `frontend` a volbu *Otevřít v terminálu*.

### 3. Instalace knihoven (pouze při prvním spuštění)
```
npm install
```
Instalace chvíli trvá a končí hláškou `found 0 vulnerabilities`.

### 4. Spuštění aplikace
```
npm run dev
```

### 5. Otevření v prohlížeči
**<http://localhost:5173>**

Terminál musí zůstat otevřený, po jeho zavření aplikace přestane běžet. Ukončení aplikace: `Ctrl + C`.

### 6. Registrace
- Na přihlašovací stránce se zvolí **„Nemáte účet? Zaregistrujte se“**.
- Vyplní se uživatelské jméno, e-mail a heslo (alespoň 8 znaků, písmeno a číslice, např. `Heslo1234`).
- Nový účet obsahuje ukázkové úkoly a projekty.

> Data se ukládají do `localStorage` prohlížeče, databáze není potřeba. Každý prohlížeč má vlastní data,
> po smazání dat webu je nutné se znovu zaregistrovat.

---

## Spuštění testů

Příkazy se zadávají ve složce `frontend`:

| Příkaz | Účel | Očekávaný výsledek |
|---|---|---|
| `npm test` | Unit a komponentní testy (Vitest, Testing Library) | `63 passed` |
| `npx playwright install chromium` | Stažení prohlížeče pro e2e testy, **pouze poprvé** | stažení proběhne |
| `npm run e2e` | E2E testy (Playwright), samy spustí aplikaci a procházejí ji | `6 passed` |

Další příkazy:

| Příkaz | Účel |
|---|---|
| `npm run build` | Produkční sestavení do `frontend/dist` včetně kontroly typů |
| `npm run preview` | Spuštění produkčního sestavení na <http://localhost:4173> |
| `npm run typecheck` | Samostatná kontrola TypeScriptu |

---

## Obsah React aplikace

Osm obrazovek, mezi kterými se přechází bez opětovného načítání stránky:

1. **Přihlášení a registrace** – `/login`
2. **Schránka** – `/inbox` – úkoly ve sloupcích, přetahování myší
3. **Projekty** – `/projects` – karty s procentem splnění, oblíbené, filtry
4. **Detail projektu** – `/projects/:id` – vlastní sloupce a úkoly
5. **Kalendář** – `/calendar` – měsíční a týdenní zobrazení, přesun úkolu na jiný den
6. **Reporty** – `/reports` – přehledy podle stavu, priority a projektu
7. **Hledání** – `/search` – vyhledávání bez ohledu na diakritiku
8. **Účet** – `/account` – jméno, motiv, změna hesla

Použité knihovny: **React 19, TypeScript, Vite, react-router, zustand**.

---

## Časté potíže

| Potíž | Řešení |
|---|---|
| `npm` není rozpoznán | Node.js není nainstalován, nebo je po instalaci potřeba restartovat terminál |
| Stránka se neotevře | V terminálu musí běžet `npm run dev` a adresa musí být přesně `http://localhost:5173` |
| Port je obsazený | Ukončit jiný běžící `npm run dev` (`Ctrl + C`) a spustit znovu |
| Zmizela data nebo účet | Data jsou uložena v daném prohlížeči, je nutná nová registrace |
| `npm run e2e` hlásí chybějící prohlížeč | Jednorázově spustit `npx playwright install chromium` |

---

## Dokumentace (složka `Documentation/`)

Ve složce `Documentation/` je více dokumentů. **K semestrální práci KTWA2 patří tučně označené řádky.**

| Soubor | Obsah | Patří k |
|---|---|---|
| [**KTWA2 - Technická dokumentace.pdf**](Documentation/KTWA2%20-%20Technick%C3%A1%20dokumentace.pdf) | **Dokumentace semestrální práce (2 strany): struktura, komponenty, stav a data, testování** | **React aplikaci (KTWA2)** |
| [**lighthouse/**](Documentation/lighthouse) | **Reporty Lighthouse pro všech 8 obrazovek (soubory `*.report.html`, otevírají se v prohlížeči)** | **React aplikaci (KTWA2)** |
| [25_KTWA2 - Požadavky na tvorbu semestrální práce.pdf](Documentation/25_KTWA2%20-%20Po%C5%BEadavky%20na%20tvorbu%20semestr%C3%A1ln%C3%AD%20pr%C3%A1ce.pdf) | Zadání semestrální práce | zadání |
| [SRS.docx](Documentation/SRS.docx) | Specifikace požadavků | Java aplikaci |
| [SDD.docx](Documentation/SDD.docx) | Návrh aplikace | Java aplikaci |
| [Uživatelská příručka.docx](Documentation/U%C5%BEivatelsk%C3%A1%20p%C5%99%C3%ADru%C4%8Dka.docx) | Uživatelská příručka | Java aplikaci |
| [Administrátorká příručka.docx](Documentation/Administr%C3%A1tork%C3%A1%20p%C5%99%C3%ADru%C4%8Dka.docx) | Příručka správce | Java aplikaci |
| [Produktový list.png](Documentation/Produktov%C3%BD%20list.png) | Produktový list | Java aplikaci |

---

## Java aplikace

Spring Boot, Thymeleaf a **Oracle DB**. Databázové skripty jsou v `src/main/resources/db/`
(`OracleSQL.sql`, `calendar_schema.sql`, `reports_schema.sql`; `PostgresSQL.sql` pro provoz na PostgreSQL).
Spuštění: `./mvnw spring-boot:run` (vyžaduje přístup k Oracle DB nastavený v `application.properties`).
