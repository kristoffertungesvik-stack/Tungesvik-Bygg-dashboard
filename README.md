# Dashbord – varetelling Tungesvik Bygg

Live-oversikt over varetellinga: kostverdi talt så langt, framdrift per seksjon og hall, tellarar og kven som tel kvar no, linjene som kjem inn, og ein eigen del for drift og tryggleik (backup, varsel, einingar og kva ein gjer om noko går gale).

**Adresse:** https://kristoffertungesvik-stack.github.io/Tungesvik-Bygg-dashboard/

## Tryggleik

- Dette repoet inneheld **berre kode** – ingen tal, prisar eller varelister.
- Dashbordet **les** frå det private data-repoet (`tungesvik-bygg-data`) via GitHub-API-et og **skriv aldri** noko.
- Oppsettet blir henta frå teljeappen i same nettlesar (same nøkkel som appen), frå ei koplingslenkje (QR-koden «Kople til telefon» i appen), eller frå felt du fyller ut sjølv. Nøkkelen blir berre lagra i nettlesaren.
- Er data-repoet offentleg, viser dashbordet ei raud åtvaring.

## Kva som blir vist

| Del | Innhald |
|---|---|
| Hovudtal | Kostverdi (innkjøpspris eks. mva, same utrekning som appen), linjer, ulike varer, linjer siste time, kor mange som tel no |
| Framdrift | Seksjonar ferdige / påbyrja / ikkje starta |
| Siste linjer | Dei 40 nyaste linjene, nye blinkar |
| Tellarar og «kven tel kvar no» | Linjer og kostverdi per tellar, aktive siste 20 min, åtvaring når fleire tel same stad |
| Linjer per time i dag, kostverdi per område | Tempo og fordeling per hall |
| Seksjonane | Status for kvar tellestad |
| Drift og tryggleik | Kontakt, privat repo, siste lagring, backup-køyring (Actions), opne varsel (issues), einingar, kvar kopiane ligg, kva ein gjer ved feil |

Dashbordet hentar på nytt kvart minutt (berre filer som er endra) og når fana blir vist att.

Backup og varsel blir viste direkte om nøkkelen har lesetilgang til **Actions** og **Issues**. Utan det viser dashbordet lenkjer til sidene på GitHub.

## Oppsett av GitHub Pages

Settings → Pages → Build and deployment → Source: **Deploy from a branch** → Branch: **main** / **(root)** → Save.
