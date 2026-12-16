# Kontrollsenter – varetelling Tungesvik Bygg

Administrasjonsdashbord for varetellinga. Det les og skriv same data som teljeappen, så endringar går begge vegar: det du rettar her, dukkar opp i appane ved neste synk, og det teljarane registrerer, dukkar opp her utan at du treng å laste sida på nytt.

**Adresse:** https://kristoffertungesvik-stack.github.io/Tungesvik-Bygg-dashboard/

## Installer som app

Kontrollsenteret kan installerast som eigen app med ikonet «TB Kontroll» (mørkt ikon med måleur og søyler – teljeappen har det oransje t-ikonet):

- **Android / Chrome / Edge:** «Installer som app» nedst i sidemenyen eller under Innstillingar → App, eller menyen ⋮ → «Installer app».
- **iPhone / iPad:** Safari → Del → «Legg til på Heim-skjerm». Appen på heimeskjermen har eige lager, så første gong må du kople til på nytt (lim inn koplingslenkja frå teljeappen eller skriv nøkkelen) og skrive PIN-koden.

`manifest.webmanifest` (snarvegar til Varer utan pris, Live og Avvik) og `sw.js` (skalet blir lagra så appen opnar raskt; dataa frå GitHub blir aldri lagra i service workeren). Auk `VER` i `sw.js` for å tømme lagra filer.

## Sidene

| Side | Innhald |
|---|---|
| Oversikt | Kostverdi med verdigrunnlag, klikkbare nøkkeltal, framdrift, tempo i dag, seksjonar som krev oppfølging, siste hendingar, sjekkliste, mest verdifulle varer |
| Live varetelling | Kven tel no, kvar dei er og siste vare, seksjonar som pågår, straum av hendingar, stillstand |
| Seksjonar | Fliser eller tabell med status i farge (grå ikkje starta, blå pågår, grøn ferdig, oransje krev oppfølging, raud feil). Detaljside per seksjon med linjer, avvik, historikk og knappar for *Merk ferdig*, *Godkjenn* og *Opne att* (grunn påkravd) |
| Teljarar | Linjer, varer, seksjonar, kostverdi og tempo per person. Detaljside med linjene og historikken |
| Alle varer | Linjer eller per vare. Søk, filter (seksjon, gruppe, tellar, eining, pris, merke), sortering, kolonneval, fast tabellhovud, summar, sider, redigering i cella (mengd og pris), fleirval med masseendring (flytt, ukurant, slett, pris, varegruppe), Excel/CSV av det som er filtrert. Trykk på ei vare for alle linjene, prishistorikk og historikk |
| Varer utan pris | Arbeidsflate: skriv pris, trykk Enter, neste vare. Viser verdien med ein gong og kor mykje totalen aukar. **0 kr tel som manglande pris** |
| Økonomi | Verdigrunnlaget forklart, fordeling per varegruppe, område, seksjon og tellar, per mva-sats, dei 25 mest verdifulle varene |
| Avvik og kontroll | Feil og avvik med handlingar (rett linja, legg inn pris, sjå linjene, merk kontrollert med notat, angre) |
| Rapportar | Full varetelling, økonomisk rapport, per seksjon, per tellar, per varegruppe, utan pris, avvik, endringshistorikk – Excel, PDF og CSV |
| Aktivitetslogg | Alle hendingar med gamal og ny verdi, filter på type, person, seksjon og periode, Excel |
| Ferdigstilling | Sjekkliste, godkjenning av seksjonar, *Godkjenn og lås* (PIN), *Opne att* (PIN og grunn), sluttrapport, historikk |
| Innstillingar | Namn, tema, oppdateringsintervall, kontrollgrenser, PIN-kode, drift og backup, einingar |

## Kontrollane

Ugyldig eller 0 mengd, linjer utan seksjon eller namn, ukjend eining, eining ulik varelista, unormalt høg mengd eller verdi, uvanleg høg einingspris, same vare talt av fleire i same seksjon, same vare registrert fleire gonger innan 10 minutt, tidspunkt fram i tid (feil klokke), filer som ikkje kan lesast, påbyrja seksjonar utan aktivitet. **Same vare i ulike seksjonar er normalt** og blir berre vist som info. Grensene kan endrast under Innstillingar.

## Lagring

| Fil i data-repoet | Kva |
|---|---|
| `data/vareliste.json` | Innkjøpspris (med `prisHist`: kven, når, frå og til), varegruppe |
| `data/telling-<id>/<seksjon>__dashbord.json` | Retta, flytta og sletta linjer. Kvar endring lagrar førre verdi i `hist` på linja |
| `data/telling-<id>/_meta__dashbord.json` | Seksjonsstatus (ferdig, godkjend, opna med grunn) og låsing av teljinga |
| `data/dashbord.json` | PIN-kode (hash), kontrollerte avvik, kontrollgrenser, logg og historikk for låsing |

Appane slår saman per linje, vare og seksjon etter `updatedAt` – nyaste vinn. Kvar lagring les fila rett før og prøver på nytt om nokon har lagra samstundes. Har nokon endra ei linje medan du redigerte, får du spørsmål før noko blir skrive over.

Ved låsing blir dagens innkjøpspris frosen på kvar linje, slik appen òg gjer.

## Tryggleik

- Repoet inneheld **berre kode** – ingen tal, prisar eller varelister.
- Kontrollsenteret er berre for administrator og krev PIN-kode (SHA-256 med salt). Låsing og opning av teljinga krev PIN på nytt.
- Tilsette ser ikkje prisar i appen, og kan ikkje opne ein seksjon som er godkjend.
- Nøkkelen blir berre lagra i nettlesaren. Er data-repoet offentleg, viser kontrollsenteret ei raud åtvaring.

## Avgrensingar (ærleg)

- Det finst ingen eigen tenar. «Sanntid» er at sida spør GitHub kvart 15. sekund (kan endrast). Uendra data kostar ingenting takka vere ETag.
- Roller: PIN-koden skil administrator frå andre på same eining, men all tilgang går gjennom GitHub-nøkkelen. Den som har nøkkelen, kan lese repoet direkte.
- Validering skjer i kontrollsenteret og appen. Backup-sjekken på GitHub (kvar 3. time) er einaste kontroll på tenarsida.
- Lageravvik mot førre teljing kan ikkje reknast ut før det finst ei tidlegare teljing i repoet.

## Kode

```
index.html          skal
manifest.webmanifest, sw.js, ikon-*.png, apple-touch-icon.png, favicon-32.png   installerbar app
css/app.css         utsjånad (lys og mørk)
js/util.js          formatering
js/data.js          reknekjerna: samanslåing, verdi, avvik, aktivitetslogg (rein, testa)
js/gh.js            GitHub-klient med ETag og trygg skriving
js/store.js         henting, tilstand, lagring, PIN
js/ui.js            tabell, dialog, skuff, diagram, eksport
js/main.js          ruter, sidemeny, hendingar, sanntid
js/views/*.js       sidene
tests/              node --test tests/*.test.mjs
```

## Oppsett av GitHub Pages

Settings → Pages → Build and deployment → Source: **Deploy from a branch** → Branch: **main** / **(root)** → Save.
