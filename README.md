# Dashbord – varetelling Tungesvik Bygg

Live-oversikt over varetellinga: kostverdi talt så langt, framdrift per seksjon og hall, tellarar og kven som tel kvar no, linjene som kjem inn, og ein eigen del for drift og tryggleik (backup, varsel, einingar og kva ein gjer om noko går gale).

**Adresse:** https://kristoffertungesvik-stack.github.io/Tungesvik-Bygg-dashboard/

## Tryggleik

- Dette repoet inneheld **berre kode** – ingen tal, prisar eller varelister.
- Dashbordet **les** frå det private data-repoet (`tungesvik-bygg-data`) via GitHub-API-et og **skriv aldri** noko.
- Oppsettet blir henta frå teljeappen i same nettlesar (same nøkkel som appen), frå ei koplingslenkje (QR-koden «Kople til telefon» i appen), eller frå felt du fyller ut sjølv. Nøkkelen blir berre lagra i nettlesaren.
- Er data-repoet offentleg, viser dashbordet ei raud åtvaring.
- **PIN-kode:** Dashbordet viser prisar og er for administrator. Første gong blir du beden om å lage ein PIN-kode (lagra som SHA-256 med salt i `data/dashbord.json` i det private repoet). Kvar eining må skrive han inn éin gong. Telefonane til dei tilsette er kopla til same data, så PIN-koden hindrar at dei ser prisane ved eit uhell – det er ikkje eit fullt vern, sidan nøkkelen gir tilgang til repoet.

## Lagring frå dashbordet

Under **Kontroll** og **Varer** kan du lagre innkjøpsprisar, rette og godkjenne nye varer frå teljinga og merke store mengder / dobbelteljing som kontrollerte. Dashbordet skriv då til:

| Fil i data-repoet | Kva |
|---|---|
| `data/vareliste.json` | Pris, namn, mva, strekkode og godkjenning per vare (`updatedAt` = no, så appane tek det i bruk) |
| `data/telling-<id>/<seksjon>__dashbord.json` | Retta linjer (namn, pris på linjer utan vare eller når teljinga er avslutta). Appane slår saman per linje, nyaste vinn |
| `data/dashbord.json` | PIN-koden (hash) og kva som er merka kontrollert |

Kvar lagring les fila på nytt rett før og prøver igjen om nokon har lagra samstundes, så ingenting frå appane blir skrive over. Nøkkelen må ha **Contents: Read and write** (same som appen).

## Kva som blir vist

| Del | Innhald |
|---|---|
| Hovudtal | Kostverdi (innkjøpspris eks. mva, same utrekning som appen), linjer, ulike varer, linjer siste time, kor mange som tel no |
| Framdrift | Seksjonar ferdige / påbyrja / ikkje starta |
| Siste linjer | Dei 40 nyaste linjene, nye blinkar |
| Tellarar og «kven tel kvar no» | Linjer og kostverdi per tellar, aktive siste 20 min, åtvaring når fleire tel same stad |
| Linjer per time i dag, kostverdi per område | Tempo og fordeling per hall |
| Seksjonane | Status for kvar tellestad |
| Kontroll | Varer utan innkjøpspris (skriv inn pris), nye varer frå teljinga (rett og godkjenn), store mengder, mogleg dobbelteljing, ukurante |
| Linjer | Alle linjer med søk, filter, sortering og nedlasting til Excel |
| Varer | Søk i heile varelista og endre pris, namn, mva og strekkode |
| Drift og tryggleik | Kontakt, privat repo, siste lagring, backup-køyring (Actions), opne varsel (issues), einingar, kvar kopiane ligg, kva ein gjer ved feil |

Dashbordet hentar på nytt kvart minutt (berre filer som er endra) og når fana blir vist att.

Backup og varsel blir viste direkte om nøkkelen har lesetilgang til **Actions** og **Issues**. Utan det viser dashbordet lenkjer til sidene på GitHub.

## Oppsett av GitHub Pages

Settings → Pages → Build and deployment → Source: **Deploy from a branch** → Branch: **main** / **(root)** → Save.
