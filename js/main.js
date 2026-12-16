/* Kontrollsenter – oppstart, ruter, sidemeny, PIN-port, henting og hendingar. */
import {S, cfg, hent, lytt, pinStatus, sjekkPin, lagPin, lsSet, lsRaw, lsJSON, K, minNamn} from './store.js';
import {status as ghStatus} from './gh.js';
import {$, $$, ik, toast, tabAct, lukkSkuff, koplaTips, dialog} from './ui.js';
import {esc, heil, krR, sidan, klokke, num} from './util.js';
import * as V from './views/index.js';

/* ---------- ruter ---------- */
export function rute(){
  const h = location.hash.replace(/^#\/?/, '');
  const [sti, qs] = h.split('?');
  const [side, ...rest] = sti.split('/');
  return {side: side || 'oversikt', id: rest.length ? decodeURIComponent(rest.join('/')) : null, q: new URLSearchParams(qs || '')};
}
export function lenkje(side, id, q){ const qs = q ? new URLSearchParams(Object.entries(q).filter(([, v]) => v !== '' && v != null)).toString() : ''; return `#/${side}${id ? '/' + encodeURIComponent(id) : ''}${qs ? '?' + qs : ''}`; }
/* endre eitt filter i adressa utan ny historikk */
export function settQ(par){
  const r = rute(); for (const k in par){ if (par[k] === '' || par[k] == null) r.q.delete(k); else r.q.set(k, par[k]); }
  const qs = r.q.toString();
  history.replaceState(null, '', `#/${r.side}${r.id ? '/' + encodeURIComponent(r.id) : ''}${qs ? '?' + qs : ''}`);
  teikn();
}

const MENY = [
  {side: 'oversikt', t: 'Oversikt', ik: 'oversikt'},
  {side: 'live', t: 'Live varetelling', ik: 'live', b: R => R.tot.aktive ? [R.tot.aktive, 'gron'] : null},
  {side: 'seksjonar', t: 'Seksjonar', ik: 'seksjonar', b: R => [`${R.framdrift.ferdig}/${R.framdrift.tal}`, R.framdrift.ferdig === R.framdrift.tal && R.framdrift.tal ? 'gron' : '']},
  {side: 'teljarar', t: 'Teljarar', ik: 'teljarar', b: R => Object.keys(R.perTell).length ? [Object.keys(R.perTell).length, ''] : null},
  {skil: true},
  {side: 'varer', t: 'Alle varer', ik: 'varer', b: R => [heil(R.tot.linjer), '']},
  {side: 'utanpris', t: 'Varer utan pris', ik: 'utanpris', b: R => R.tot.utanPrisVarer ? [R.tot.utanPrisVarer, 'or'] : null},
  {side: 'okonomi', t: 'Økonomi', ik: 'okonomi'},
  {side: 'avvik', t: 'Avvik og kontroll', ik: 'avvik', b: R => { const f = R.opne.filter(a => a.alvor === 'feil').length, o = R.opne.filter(a => a.type !== 'pris').length; return f ? [f, 'raud'] : o ? [o, 'or'] : null; }},
  {skil: true},
  {side: 'rapportar', t: 'Rapportar', ik: 'rapportar'},
  {side: 'logg', t: 'Aktivitetslogg', ik: 'logg'},
  {side: 'ferdig', t: 'Ferdigstilling', ik: 'ferdig', b: R => R.last ? ['Låst', 'gron'] : null},
  {side: 'innst', t: 'Innstillingar', ik: 'innst', b: () => S.issues && S.issues.ok && S.issues.liste.length ? ['!', 'raud'] : null}
];

/* ---------- teikning ---------- */
let ventar = false;
function opptekenFokus(){ const a = document.activeElement; return a && $('#innhald') && $('#innhald').contains(a) && ['INPUT', 'SELECT', 'TEXTAREA'].includes(a.tagName) && a.dataset.live !== '1'; }

export function teikn({fraData = false} = {}){
  const c = cfg();
  if (!c) return port('kople');
  if (!S.R && !S.feil) return port('lastar');
  if (!S.R && S.feil) return port('feil');
  const ps = pinStatus();
  if (ps !== 'ok' && !S.pinOk) return port(ps === 'manglar' ? 'ny-pin' : 'pin');
  if (fraData && opptekenFokus()){ ventar = true; return sidemeny(); }
  ventar = false;
  if (!$('#app')) skal();
  const r = rute(), view = V.VIEWS[r.side] || V.VIEWS.oversikt;
  const a = document.activeElement, aId = a && a.id, sel = a && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null;
  const rull = $('.tw') ? $('.tw').scrollTop : 0;
  let html;
  try{ html = view.render(S.R, r); }catch(e){ console.error(e); html = `<div class="kort"><b>Sida kunne ikkje visast.</b><p class="muted">${esc(e.message)}</p></div>`; }
  const tittel = typeof view.tittel === 'function' ? view.tittel(S.R, r) : view.tittel;
  $('#tittel').innerHTML = tittel;
  document.title = `${String(tittel).replace(/<[^>]+>/g, '')} – kontrollsenter Tungesvik Bygg`;
  $('#sti').innerHTML = view.sti ? view.sti(S.R, r) : '';
  $('#banner').innerHTML = banner(S.R);
  $('#innhald').innerHTML = html;
  sidemeny();
  if (aId){ const n = document.getElementById(aId); if (n){ n.focus(); if (sel && n.setSelectionRange) try{ n.setSelectionRange(sel[0], sel[1]); }catch(e){} } }
  if (fraData && $('.tw')) $('.tw').scrollTop = rull;
  koplaTips($('#innhald'));
  if (view.etter) view.etter(S.R, r);
}

function banner(R){
  if (S.feil && S.sist) return `<div class="last-banner feil">${ik('skyAv')}<span>Får ikkje kontakt med GitHub: ${esc(S.feil)}. Det du ser er frå ${klokke(S.sist)}.</span></div>`;
  if (R.last) return `<div class="last-banner">${ik('ferdig')}<span>Varetellinga er godkjend og låst ${esc(R.avslutta.tid ? new Date(R.avslutta.tid).toLocaleString('nb-NO', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'}) : '')} av ${esc(R.avslutta.av || '')}. Tala er endelege.</span></div>`;
  return '';
}

function skal(){
  document.body.innerHTML = `<div class="app" id="app">
    <aside class="side" id="side"><div class="logo"><picture><source srcset="logo-mork.svg" media="(prefers-color-scheme: dark)"><img src="logo.svg" alt="Tungesvik Bygg"></picture></div>
      <nav id="meny" aria-label="Hovudmeny"></nav>
      <div class="side-fot" id="sidefot"></div></aside>
    <main><div class="topp"><button class="knapp ikon menyknapp" data-act="meny" aria-label="Meny">${ik('meny')}</button><div class="flex"><div class="sti" id="sti"></div><h1 id="tittel"></h1></div><div class="rad" id="topp-hogre"></div></div>
      <div id="banner"></div><div id="innhald"></div></main></div>
    <div id="skuff"></div><div id="modal"></div><div id="toast" role="status" aria-live="polite"></div><div id="tip" role="tooltip"></div><div id="print"></div>`;
}

function sidemeny(){
  const R = S.R, r = rute(), m = $('#meny'); if (!m || !R) return;
  m.innerHTML = MENY.map(x => {
    if (x.skil) return '<div class="skil"></div>';
    const b = x.b ? x.b(R) : null, aktiv = r.side === x.side || (!V.VIEWS[r.side] && x.side === 'oversikt');
    return `<a href="#/${x.side}" ${aktiv ? 'aria-current="page"' : ''}>${ik(x.ik)}<span>${x.t}</span>${b ? `<span class="badge ${b[1]}">${b[0]}</span>` : ''}</a>`;
  }).join('');
  const c = cfg(), kl = S.hentar ? 'hent' : S.lagrar ? 'lagrar' : S.feil ? 'feil' : '';
  $('#sidefot').innerHTML = `<div class="synk ${kl}"><span class="prikk"></span><span>${S.lagrar ? 'Lagrar …' : S.hentar ? 'Hentar …' : S.feil ? 'Fråkopla' : `Oppdatert ${klokke(S.sist)}`}</span></div>
    <div>${S.tellingar.length > 1 ? `<label class="vh" for="vel-telling">Varetelling</label><select class="inp" id="vel-telling" data-act="vel-telling" data-live="1" style="width:100%">${S.tellingar.map(t => `<option ${t === S.telling ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : `Telling <b>${esc(S.telling || '–')}</b>`}</div>
    <div>${esc(c.owner)}/${esc(c.repo)}${ghStatus.kvote != null ? ` · kvote ${heil(ghStatus.kvote)}` : ''}</div>
    <div>Innlogga som <b>${esc(minNamn())}</b> · <button class="knapp lenkje lite" data-act="last">Lås</button></div>
    ${!APP.installert && (APP.prompt || APP.ios) ? `<button class="knapp lite" data-act="installer" style="justify-content:flex-start">${ik('last')}Installer som app</button>` : ''}`;
  $('#topp-hogre').innerHTML = `<button class="knapp lite" data-act="oppdater" ${S.hentar ? 'disabled' : ''}>${ik('oppdater')}Oppdater</button>`;
}

/* ---------- inngang: kopling, PIN ---------- */
function port(kva){
  const logo = `<picture><source srcset="logo-mork.svg" media="(prefers-color-scheme: dark)"><img src="logo.svg" alt="Tungesvik Bygg"></picture>`;
  const ramme = inn => { document.body.innerHTML = `<div class="port"><div class="kort">${logo}${inn}</div></div><div id="modal"></div><div id="toast" role="status" aria-live="polite"></div>`; };
  if (kva === 'lastar') return ramme(`<h1>Hentar varetellinga …</h1><p>Les data frå GitHub.</p>`);
  if (kva === 'feil') return ramme(`<h1>Fekk ikkje henta data</h1><p>${esc(S.feil)}</p><div class="rad"><button class="knapp pri" data-act="oppdater">Prøv igjen</button><button class="knapp" data-act="kople-fra">Kople til på nytt</button></div>`);
  if (kva === 'kople'){
    const app = lsJSON('tb-github');
    return ramme(`<h1>Kople til varetellinga</h1>
      <p>Kontrollsenteret les og skriv i data-repoet på GitHub (det same som appen brukar). Nøkkelen blir berre lagra i denne nettlesaren.</p>
      <form id="kople-skjema" autocomplete="off">
        <label class="felt">Eigar (GitHub-brukar)<input id="k-o" value="${esc(app && app.owner || 'kristoffertungesvik-stack')}" required></label>
        <label class="felt">Data-repo<input id="k-r" value="${esc(app && app.repo || 'tungesvik-bygg-data')}" required></label>
        <label class="felt">Fine-grained nøkkel (Contents: Read and write)<input id="k-t" type="password" required></label>
        <button class="knapp pri" style="width:100%;min-height:44px">Kople til</button></form>
      <form id="kople-lenkje" autocomplete="off" style="margin-top:18px"><label class="felt">…eller lim inn koplingslenkja frå teljeappen (QR «Kople til telefon»)<input id="k-l" placeholder="https://…#kople=…" required></label>
        <button class="knapp" style="width:100%;min-height:44px">Kople til med lenkja</button></form>`);
  }
  if (kva === 'ny-pin') return ramme(`<h1>Lag PIN-kode</h1><p>Kontrollsenteret viser innkjøpsprisar og kan endre data. Lag ein PIN-kode på 4–8 siffer som må skrivast inn på kvar ny eining.</p>
    <form id="pin-ny"><label class="felt">Ny PIN-kode<input id="p1" class="pin-inp" inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" type="password" required></label><label class="felt">Gjenta PIN-koden<input id="p2" class="pin-inp" inputmode="numeric" maxlength="8" type="password" required></label><button class="knapp pri" style="width:100%;min-height:44px">Lagre PIN-kode</button></form>`);
  if (kva === 'pin') return ramme(`<h1>Skriv inn PIN-kode</h1><p>Spør administrator om du ikkje har koden.</p><form id="pin-inn"><input id="p" class="inp pin-inp" inputmode="numeric" maxlength="8" type="password" aria-label="PIN-kode" autofocus required style="width:100%"><button class="knapp pri" style="width:100%;min-height:44px;margin-top:12px">Opne kontrollsenteret</button></form><p class="liten"><button class="knapp lenkje lite" data-act="kople-fra">Kople frå denne eininga</button></p>`);
}

let pinFeil = 0;
document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'kople-skjema'){
    lsSet(K.gh, {owner: $('#k-o').value.trim(), repo: $('#k-r').value.trim(), branch: 'main', dir: 'data'}); lsSet(K.tok, $('#k-t').value.trim());
    S.R = null; S.feil = ''; teikn(); await hent({tving: true}); teikn();
  }
  if (f.id === 'kople-lenkje'){
    if (!lesKople($('#k-l').value)) return toast('Fann ingen gyldig koplingskode i lenkja', true);
    S.R = null; S.feil = ''; teikn(); await hent({tving: true}); teikn();
  }
  if (f.id === 'pin-ny'){
    const a = $('#p1').value, b = $('#p2').value;
    if (!/^\d{4,8}$/.test(a)) return toast('PIN-koden må vere 4–8 siffer', true);
    if (a !== b) return toast('PIN-kodane er ulike', true);
    try{ await lagPin(a); S.pinOk = true; toast('PIN-koden er lagra'); teikn(); }catch(x){ toast(x.message, true); }
  }
  if (f.id === 'pin-inn'){
    if (pinFeil >= 5) return toast('For mange forsøk – vent eitt minutt', true);
    if (await sjekkPin($('#p').value)){ lsSet(K.pin, S.filer[cfg().d + '/dashbord.json'].pin.hash); S.pinOk = true; pinFeil = 0; teikn(); }
    else { pinFeil++; if (pinFeil >= 5) setTimeout(() => pinFeil = 0, 60000); $('#p').value = ''; toast('Feil PIN-kode', true); }
  }
});

/* ---------- hendingar ---------- */
const GLOBAL = {
  meny: () => document.body.classList.toggle('meny-open'),
  oppdater: async () => { await hent({tving: true}); teikn({fraData: true}); },
  last: () => { lsSet(K.pin, null); S.pinOk = false; teikn(); },
  'kople-fra': async () => { if (!await dialog({tittel: 'Kople frå denne eininga?', tekst: 'Nøkkelen og PIN-koden blir fjerna frå denne nettlesaren. Data i repoet blir ikkje rørt.', ok: 'Kople frå', fare: true})) return; [K.gh, K.tok, K.pin].forEach(k => lsSet(k, null)); location.hash = ''; location.reload(); },
  'skuff-lukk': () => lukkSkuff(),
  installer: () => installer(),
  'vel-telling': el => { lsSet(K.tell, el.value); S.treSha = ''; S.R = null; hent({tving: true}).then(() => teikn()); teikn(); }
};
function finnAct(el){
  const a = el.dataset.act, r = rute(), view = V.VIEWS[r.side] || V.VIEWS.oversikt;
  return tabAct[a] ? () => { tabAct[a](el); teikn(); } : (view.act && view.act[a]) ? () => view.act[a](el, S.R, r) : V.FELLES[a] ? () => V.FELLES[a](el, S.R, r) : GLOBAL[a] ? () => GLOBAL[a](el) : null;
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el){ if (!e.target.closest('.kolval')){ let endra = false; for (const id in V.TAB) if (V.TAB[id].kolMeny){ V.TAB[id].kolMeny = false; endra = true; } if (endra) teikn(); } return; }
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) return;
  if (el.tagName === 'A' && el.getAttribute('href') && !el.dataset.act) return;
  const f = finnAct(el); if (!f) return;
  e.preventDefault(); Promise.resolve(f()).catch(x => { console.error(x); toast(x.message || String(x), true); });
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('th[data-act]')){ e.preventDefault(); e.target.click(); }
  if (e.key === 'Escape'){ if ($('#skuff.vis')) lukkSkuff(); document.body.classList.remove('meny-open'); }
  const r = rute(), view = V.VIEWS[r.side];
  if (view && view.tast) view.tast(e, S.R, r);
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-act]'); if (!el || !['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) return;
  const f = finnAct(el); if (f) Promise.resolve(f()).catch(x => { console.error(x); toast(x.message || String(x), true); });
});
let sokT = null;
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.antal && el.dataset.ut){ const o = document.getElementById(el.dataset.ut), n = num(el.value); if (o) o.textContent = Number.isFinite(n) && n > 0 ? `= ${krR(n * +el.dataset.antal)} kr` : ''; }
  if (!el.dataset.q) return;
  clearTimeout(sokT); sokT = setTimeout(() => settQ({[el.dataset.q]: el.value}), 180);
});
document.addEventListener('focusout', () => setTimeout(() => { if (ventar && !opptekenFokus()) teikn({fraData: true}); }, 50));
window.addEventListener('hashchange', () => { document.body.classList.remove('meny-open'); lukkSkuff(); teikn(); scrollTo(0, 0); });

/* ---------- sanntid: hent ofte når sida er synleg (ETag gjer at uendra data ikkje kostar kvote) ---------- */
let timer = null;
function planlegg(){
  clearTimeout(timer);
  const sek = Math.max(10, +(lsRaw(K.intervall) || 15));
  timer = setTimeout(async () => { if (document.visibilityState === 'visible' && cfg() && navigator.onLine !== false){ const f = S.endra; await hent(); if (S.endra !== f || S.feil) teikn({fraData: true}); else sidemeny(); } planlegg(); }, sek * 1000);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && cfg()) hent().then(() => teikn({fraData: true})); });
window.addEventListener('online', () => hent().then(() => teikn({fraData: true})));
lytt(() => sidemeny());

/* ---------- installerbar app ---------- */
export const APP = {prompt: null, installert: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)};
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e)));
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); APP.prompt = e; sidemeny(); if (rute().side === 'innst') teikn(); });
window.addEventListener('appinstalled', () => { APP.prompt = null; APP.installert = true; toast('Kontrollsenteret er installert som app'); sidemeny(); });
export async function installer(){
  if (APP.prompt){ APP.prompt.prompt(); const v = await APP.prompt.userChoice; APP.prompt = null; if (v.outcome === 'accepted') APP.installert = true; teikn(); return; }
  await dialog({tittel: 'Installer som app', ok: 'OK', avbryt: 'Lukk', tekst: APP.ios
    ? 'På iPhone og iPad: trykk <b>Del</b>-knappen i Safari og vel <b>Legg til på Heim-skjerm</b>.<br><br>Appen på heimeskjermen har eige lager, så første gong må du kople til på nytt: lim inn koplingslenkja frå teljeappen (QR «Kople til telefon») eller skriv inn nøkkelen, og så PIN-koden.'
    : 'I Chrome eller Edge: opne menyen (⋮) og vel <b>Installer app</b> eller <b>Legg til på startskjermen</b>. På datamaskin finst det òg eit installer-ikon til høgre i adresselinja.'});
}

/* ---------- start ---------- */
function lesKople(str){
  const m = /[#?&]kople=([A-Za-z0-9_\-+/=]+)/.exec(String(str || '')); if (!m) return false;
  try{
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), u = Uint8Array.from(bin, c => c.charCodeAt(0));
    const j = JSON.parse(new TextDecoder().decode(u));
    if (!(j.o && j.r && j.t)) return false;
    lsSet(K.gh, {owner: j.o, repo: j.r, branch: j.b || 'main', dir: j.d || 'data'}); lsSet(K.tok, j.t); if (j.id) lsSet(K.tell, String(j.id));
    return true;
  }catch(e){ return false; }
}
if (lesKople(location.search + location.hash)) history.replaceState(null, '', location.pathname);
const tema = lsRaw(K.tema); if (tema) document.documentElement.dataset.tema = tema;
teikn();
if (cfg()) hent({tving: true}).then(() => teikn());
planlegg();
window.__KS = {S, teikn, hent};
