/* Innstillingar: profil, utsjånad, kontrollgrenser, PIN, drift og backup */
import {S, cfg, dash, lagreDash, lagPin, sjekkPin, lsSet, lsRaw, K, minNamn} from '../store.js';
import {status as ghStatus} from '../gh.js';
import {ik, kort, tom, dialog, toast} from '../ui.js';
import {esc, heil, datoKl, sidan, num} from '../util.js';
import {STANDARD_INNST} from '../data.js';
import {teikn, APP} from '../main.js';

const ghL = (c, sti, t) => `<a href="https://github.com/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}${sti}" target="_blank" rel="noopener">${t}</a>`;
function punkt(k, tittel, tekst){ return `<div class="${k === 'ok' ? 'ok' : ''}"><span class="s-ik" style="${k === 'feil' ? 'background:var(--critical);color:#fff' : k === 'info' ? 'background:var(--info-t);color:var(--info-txt)' : ''}">${k === 'ok' ? '✓' : k === 'feil' ? '✕' : k === 'info' ? 'i' : '!'}</span><span><b>${tittel}</b>${tekst ? `<br><span class="muted liten">${tekst}</span>` : ''}</span></div>`; }

function drift(R, c){
  const p = [];
  p.push(punkt(S.feil ? 'feil' : 'ok', S.feil ? 'Henting feila' : 'Kontakt med data-repoet', S.feil ? esc(S.feil) : `Sist henta ${esc(datoKl(S.sist))}.`));
  if (S.repo) p.push(punkt(S.repo.private === false ? 'feil' : 'ok', S.repo.private === false ? 'Data-repoet er OFFENTLEG' : 'Data-repoet er privat', S.repo.private === false ? 'Tal og innkjøpsprisar kan lesast av alle. Gjer repoet privat med ein gong.' : 'Berre du og nøklane dine kan lese tala og prisane.'));
  const sc = S.commits && S.commits[0];
  if (sc){ const t = sc.commit && sc.commit.author && sc.commit.author.date; p.push(punkt('ok', 'Siste lagring', `${esc(datoKl(t))} (${esc(sidan(t))}): «${esc((sc.commit.message || '').split('\n')[0])}»`)); }
  if (S.runs){
    if (!S.runs.ok) p.push(punkt('info', 'Backup-sjekken (kvar 3. time)', `Nøkkelen kan ikkje lese Actions. Sjå sjølv: ${ghL(c, '/actions/workflows/backup.yml', 'Actions → Backup')}.`));
    else { const r0 = S.runs.liste[0];
      if (!r0) p.push(punkt('varsel', 'Backup-sjekken har ikkje køyrt enno', ghL(c, '/actions/workflows/backup.yml', 'Opne på GitHub')));
      else { const ok = r0.conclusion === 'success', pag = r0.status !== 'completed'; p.push(punkt(pag ? 'info' : ok ? 'ok' : 'feil', pag ? 'Backup køyrer no' : ok ? 'Siste backup gjekk bra' : 'Siste backup feila', `${esc(datoKl(r0.run_started_at || r0.created_at))} · ${ghL(c, '/actions/runs/' + r0.id, 'sjå køyringa')}. Kopien ligg i 30 dagar.`)); } }
  }
  if (S.issues){
    if (!S.issues.ok) p.push(punkt('info', 'Varsel frå backup-sjekken', `Nøkkelen kan ikkje lese saker. Sjå sjølv: ${ghL(c, '/issues?q=is%3Aopen+label%3Abackup-varsel', 'opne varsel')}.`));
    else if (!S.issues.liste.length) p.push(punkt('ok', 'Ingen opne varsel', 'Backup-sjekken har ikkje funne noko som har forsvunne.'));
    else p.push(punkt('feil', `${S.issues.liste.length} ope varsel`, S.issues.liste.map(i => `<a href="${esc(i.html_url)}" target="_blank" rel="noopener">${esc(i.title)}</a>`).join('<br>')));
  }
  if (ghStatus.kvote != null) p.push(punkt(ghStatus.kvote < 800 ? 'varsel' : 'ok', 'GitHub-kvote', `${heil(ghStatus.kvote)} av ${heil(ghStatus.kvoteMax)} kall att denne timen. Uendra data kostar ingenting.`));
  return `<div class="sjekk">${p.join('')}</div>`;
}
function einingar(R){
  const d = Object.values(R.einingar).sort((a, b) => String(b.skrive).localeCompare(String(a.skrive)));
  if (!d.length) return tom('Ingen einingar har lagra enno.', 'info');
  return `<div class="tw" style="max-height:320px"><table class="tab"><thead><tr><th>Eining</th><th>Sist brukt av</th><th>Sist lagra</th></tr></thead><tbody>${d.map(x => `<tr><td><span class="kode">${esc(x.id)}</span></td><td>${esc(x.av)}</td><td class="liten">${esc(datoKl(x.skrive))}</td></tr>`).join('')}</tbody></table></div>`;
}

export const innst = {
  tittel: 'Innstillingar',
  render(R){
    const c = cfg(), i = R.innst, tema = lsRaw(K.tema) || '', iv = lsRaw(K.intervall) || '15';
    const tal = (k, t, v, hjelp) => `<label class="felt">${t}<input class="inp" id="in-${k}" data-g="${k}" inputmode="numeric" value="${esc(v)}">${hjelp ? `<span class="liten muted">${hjelp}</span>` : ''}</label>`;
    return `<div class="grid g2"><div>
      ${kort('Profil og utsjånad', `<dl class="kv"><dt>Namn i loggen</dt><dd>${esc(minNamn())} <button class="knapp lenkje lite" data-act="namn">Endre</button></dd>
          <dt>Tema</dt><dd><div class="seg" role="group" aria-label="Tema">${[['', 'Auto'], ['lys', 'Lyst'], ['mork', 'Mørkt']].map(([k, t]) => `<button data-act="tema" data-v="${k}" aria-pressed="${tema === k}">${t}</button>`).join('')}</div></dd>
          <dt>Oppdater kvar</dt><dd><div class="seg" role="group" aria-label="Oppdateringsintervall">${['10', '15', '30', '60'].map(k => `<button data-act="intervall" data-v="${k}" aria-pressed="${iv === k}">${k} s</button>`).join('')}</div></dd></dl>
          <p class="muted liten">Namn, tema og intervall gjeld berre denne eininga.</p>`)}
      ${kort('App', APP.installert
          ? `<p style="margin-top:0"><b class="gron-t">✓ Opna som installert app.</b> Ikonet «TB Kontroll» ligg på heimeskjermen eller i programlista.</p>`
          : `<p style="margin-top:0">Installer kontrollsenteret som eigen app med ikon på heimeskjermen eller skrivebordet. Det opnar i eige vindauge og startar raskt, men treng nett for å hente tala.</p><button class="knapp pri lite" data-act="installer">${ik('last')}Installer som app</button>${APP.prompt || APP.ios ? '' : '<p class="muted liten">Ser du ikkje installer-valet, bruk menyen i nettlesaren (⋮ → «Installer app» / «Legg til på startskjermen»).</p>'}`)}
      ${kort('Kontrollgrenser', `<form id="grenser" class="grid g2" style="gap:0 12px">
          ${tal('standard', 'Høg mengd, stk/pk o.l.', i.storGrense.standard)}${tal('m', 'Høg mengd, lm', i.storGrense.m)}${tal('m2', 'Høg mengd, m²', i.storGrense.m2)}${tal('kg', 'Høg mengd, kg', i.storGrense.kg)}
          ${tal('storVerdi', 'Høg verdi per linje (kr)', i.storVerdi)}${tal('hogPris', 'Høg einingspris (kr)', i.hogPris)}${tal('stillstandMin', 'Stillstand etter (min)', i.stillstandMin)}</form>
          <div class="rad"><button class="knapp pri lite" data-act="grenser-lagre">Lagre grenser</button><button class="knapp lite" data-act="grenser-std">Standardverdiar</button></div>
          <p class="muted liten">Grensene avgjer kva som blir vist under Avvik og kontroll. Dei blir lagra i data-repoet og gjeld alle som brukar kontrollsenteret.</p>`)}
      ${kort('Tilgang', `<dl class="kv"><dt>PIN-kode</dt><dd>${dash().pin ? `På – sett av ${esc(dash().pin.av || '')} ${esc(datoKl(dash().pin.tid))}` : 'Manglar'}</dd><dt>Data-repo</dt><dd>${esc(c.owner)}/${esc(c.repo)} (${esc(c.branch)})</dd><dt>Kopla via</dt><dd>${c.kjelde === 'app' ? 'appen på same eining' : 'eigen nøkkel'}</dd></dl>
          <div class="rad" style="margin-top:12px"><button class="knapp lite" data-act="pin-endre">Endre PIN-kode</button><button class="knapp lite" data-act="last">Lås denne eininga</button><button class="knapp lite fare" data-act="kople-fra">Kople frå</button></div>
          <p class="muted liten">Kontrollsenteret er berre for administrator. PIN-koden hindrar at andre på same eining ser prisar og gjer endringar, men all tilgang til dataa går gjennom GitHub-nøkkelen. Den som har nøkkelen, kan lese repoet direkte.</p>`)}
    </div><div>
      ${kort('Drift og backup', drift(R, c), {sub: 'Sjekka kvar gong kontrollsenteret hentar'})}
      ${kort('Kvar ligg kopiane', `<div class="sjekk">${punkt('ok', 'På kvar telefon og nettbrett', 'Lagra på eininga med ein gong; appen tek ein kopi kvart 15. minutt.')}${punkt('ok', 'I data-repoet', `Kvar lagring er ein versjon som kan hentast fram att. ${ghL(c, '/commits/' + encodeURIComponent(c.branch), 'Historikk')}.`)}${punkt('ok', 'Backup kvar 3. time', `Full kopi i 30 dagar. ${ghL(c, '/actions/workflows/backup.yml', 'Actions → Backup')}.`)}${punkt('ok', 'Varsel om noko forsvinn', `Sak med e-post til deg. ${ghL(c, '/issues?q=label%3Abackup-varsel', 'Sjå varsel')}.`)}</div>`)}
      ${kort('Einingar', einingar(R), {sub: 'Telefonar og nettbrett som har lagra i denne teljinga'})}
    </div></div>`;
  },
  act: {
    namn: async () => { const v = await dialog({tittel: 'Namn i loggen', tekst: 'Namnet blir lagra med alle endringar du gjer i kontrollsenteret.', ok: 'Lagre', felt: [{k: 'n', t: 'Namn', v: minNamn()}]}); if (v && v.n.trim()){ lsSet(K.namn, v.n.trim()); teikn(); } },
    tema: el => { lsSet(K.tema, el.dataset.v || null); if (el.dataset.v) document.documentElement.dataset.tema = el.dataset.v; else delete document.documentElement.dataset.tema; teikn(); },
    intervall: el => { lsSet(K.intervall, el.dataset.v); teikn(); toast(`Hentar nye data kvart ${el.dataset.v}. sekund`); },
    'grenser-lagre': async () => {
      const g = {}; let feil = '';
      document.querySelectorAll('#grenser [data-g]').forEach(i => { const n = num(i.value); if (!Number.isFinite(n) || n <= 0){ feil = 'Alle grenser må vere tal over 0'; i.classList.add('feil'); } else g[i.dataset.g] = n; });
      if (feil) return toast(feil, true);
      const ny = {storGrense: {standard: g.standard, m: g.m, m2: g.m2, kg: g.kg, l: S.R.innst.storGrense.l}, storVerdi: g.storVerdi, hogPris: g.hogPris, stillstandMin: g.stillstandMin};
      await lagreDash(d => { d.innst = ny; }, 'kontrollgrenser', {type: 'innstilling', tekst: `endra kontrollgrenser: ${Object.entries(g).map(([k, v]) => `${k} ${v}`).join(', ')}`});
      toast('Grensene er lagra'); teikn();
    },
    'grenser-std': async () => { await lagreDash(d => { delete d.innst; }, 'standard kontrollgrenser', {type: 'innstilling', tekst: 'sette kontrollgrensene tilbake til standard'}); toast('Standardverdiar er tekne i bruk'); teikn(); },
    'pin-endre': async () => {
      const v = await dialog({tittel: 'Endre PIN-kode', ok: 'Lagre', felt: [{k: 'gml', t: 'Noverande PIN-kode', type: 'password', inputmode: 'numeric'}, {k: 'a', t: 'Ny PIN-kode (4–8 siffer)', type: 'password', inputmode: 'numeric'}, {k: 'b', t: 'Gjenta ny PIN-kode', type: 'password', inputmode: 'numeric'}]});
      if (!v) return;
      if (!await sjekkPin(v.gml)) return toast('Feil noverande PIN-kode', true);
      if (!/^\d{4,8}$/.test(v.a)) return toast('PIN-koden må vere 4–8 siffer', true);
      if (v.a !== v.b) return toast('Dei nye PIN-kodane er ulike', true);
      await lagPin(v.a); toast('PIN-koden er endra. Andre einingar må skrive den nye koden.'); teikn();
    }
  }
};
