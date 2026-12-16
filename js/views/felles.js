/* Delte byggeklossar for sidene: vare- og linjelenkjer, redigering av linjer og prisar, vareskuffa. */
import {S, lagreVarer, lagreLinjer, hent, minNamn, lagreDash} from '../store.js';
import {ik, toast, dialog, skuff, lukkSkuff, kort, chip, kode, tom, tabell, statusMerke, avatar} from '../ui.js';
import {esc, kr, krR, heil, qty, einT, num, fmtIn, datoKl, sidan, EININGAR, natCmp, r2, r3, ms} from '../util.js';
import {teikn} from '../main.js';

export const einV = e => e === 'm' ? 'lm' : e === 'm2' ? 'm²' : (e || 'stk');
export const vareKnapp = (gk, namn, under = '') => `<button data-act="vare" data-gk="${esc(gk)}">${esc(namn || '(utan namn)')}</button>${under ? `<span class="under">${under}</span>` : ''}`;
export const sekLenkje = (id, R) => id ? `<a href="#/seksjonar/${encodeURIComponent(id)}" title="${esc(R && R.sekBy[id] ? R.sekBy[id].namn : '')}">${kode(id)}</a>` : '–';
export const tellLenkje = n => n ? `<a href="#/teljarar/${encodeURIComponent(n)}">${esc(n)}</a>` : '–';
export function taggar(l){
  return `${l.ukurant ? chip('Ukurant', 'ukur') : ''}${l._ny ? chip('Ikkje i varelista', 'bla') : ''}${!l._har ? chip('Manglar pris', 'or') : ''}${l._est ? chip('Anslått pris', '') : ''}`;
}
export const linjeVerktoy = l => `<span class="rad" style="gap:2px;flex-wrap:nowrap">${S.R.last ? '' : `<button class="knapp ikon lite" data-act="linje-red" data-id="${esc(l.id)}" aria-label="Endre linja">${ik('rediger')}</button><button class="knapp ikon lite" data-act="linje-slett" data-id="${esc(l.id)}" aria-label="Slett linja">${ik('slett')}</button>`}</span>`;
export const mengdTekst = l => `${qty(l._a)} ${einT(l.eining)}`;

/* innkjøpspris-felt i tabell (redigerbart på staden) */
export function prisCelle(x, {gk, key, ip, har}){
  if (S.R.last) return har ? kr(ip) : '<span class="or-t">Manglar</span>';
  return `<input class="cell-red ${har ? '' : 'tom'}" id="pris-${esc(gk).replace(/[^\w-]/g, '_')}" data-act="pris-celle" data-gk="${esc(gk)}" inputmode="decimal" autocomplete="off" value="${har ? esc(fmtIn(ip)) : ''}" placeholder="${har ? '' : 'Manglar'}" aria-label="Innkjøpspris eks. mva for ${esc(x)}">`;
}
export function mengdCelle(l){
  if (S.R.last || l.deleted) return qty(l._a);
  return `<input class="cell-red" id="mengd-${esc(l.id)}" data-act="mengd-celle" data-id="${esc(l.id)}" inputmode="decimal" autocomplete="off" value="${esc(fmtIn(l._a))}" aria-label="Mengd for ${esc(l.namn)}">`;
}

/* ---------- validering ---------- */
export function lesPris(v){
  const s = String(v ?? '').trim(); if (!s) return {tom: true};
  const n = num(s);
  if (!Number.isFinite(n)) return {feil: 'Ugyldig tal'};
  if (n < 0) return {feil: 'Prisen kan ikkje vere negativ'};
  if (n === 0) return {feil: '0 kr tel som manglande pris – skriv inn innkjøpsprisen'};
  if (n > 1e6) return {feil: 'Prisen er over 1 000 000 kr – sjekk talet'};
  return {n: r2(n)};
}
export function lesMengd(v){
  const n = num(v);
  if (!Number.isFinite(n)) return {feil: 'Ugyldig tal'};
  if (n <= 0) return {feil: 'Mengda må vere større enn 0 – vil du fjerne linja, bruk «Slett»'};
  if (n > 1e7) return {feil: 'Mengda er urimeleg stor'};
  return {n: r3(n)};
}

/* ---------- lagring av pris ----------
   Varer i varelista får prisen i varelista (gjeld alle linjer og framtidige teljingar).
   Linjer utan vare i lista får prisen på linja. */
export async function lagrePris(gk, n){
  const R = S.R, pv = R.perVare[gk]; if (!pv) throw new Error('Fann ikkje vara');
  if (R.last) throw new Error('Teljinga er låst');
  const it = pv.key && R.cat[pv.key] && !R.cat[pv.key].deleted ? R.cat[pv.key] : null;
  const hogt = n >= R.innst.hogPris;
  if (hogt && !await dialog({tittel: 'Uvanleg høg pris', tekst: `${esc(pv.namn)}: <b>${kr(n)} kr</b> per ${esc(einT(pv.eining))}. Stemmer det?`, ok: 'Ja, lagre'})) return false;
  if (it) await lagreVarer({[pv.key]: {innpris: n, innprisEstimert: false}}, `pris ${pv.namn}`);
  else await lagreLinjer(pv.ls.map(l => ({...l, innpris: n})), `pris ${pv.namn}`);
  return true;
}

/* ---------- linjer ---------- */
const finnLinje = id => S.R.alle.find(l => l.id === id);
async function konfliktSjekk(l){
  const basis = l.updatedAt;
  await hent();
  const no = finnLinje(l.id);
  if (no && no.updatedAt !== basis){
    const ok = await dialog({tittel: 'Linja er endra av nokon andre', tekst: `${esc(no.endraAv || no.tellar || 'Ein annan')} endra «${esc(no.namn)}» ${esc(sidan(no.updatedAt))}. No: <b>${esc(qty(no._a))} ${esc(einT(no.eining))}</b> i ${esc(no.sek)}.<br>Vil du likevel lagre endringa di oppå?`, ok: 'Lagre likevel', fare: true});
    return ok ? no : null;
  }
  return no || l;
}
export async function endreLinje(id, endring, tekst){
  const l0 = finnLinje(id); if (!l0) throw new Error('Fann ikkje linja');
  if (S.R.last) throw new Error('Teljinga er låst');
  const l = await konfliktSjekk(l0); if (!l) return false;
  const ny = {...l, ...endring};
  if ('antal' in endring && (l.modus === 'mal' || l.modus === 'vekt')){ ny.modus = 'stk'; ny.mal = null; ny.vekt = null; }
  await lagreLinjer([ny], tekst);
  return true;
}
export async function redigerLinje(id){
  const R = S.R, l = finnLinje(id); if (!l) return toast('Fann ikkje linja', true);
  const sekVal = R.sek.map(s => ({v: s.id, t: `${s.id} – ${s.namn}`}));
  const v = await dialog({tittel: 'Endre linja', tekst: `<b>${esc(l.namn)}</b><br>Talt av ${esc(l.tellar || '–')} ${esc(datoKl(l.tid))}${l.modus === 'mal' ? '<br><span class="or-t">Linja er målt i lengder i appen. Endrar du mengda, blir målinga erstatta av mengda du skriv.</span>' : ''}`, ok: 'Lagre',
    felt: [
      {k: 'antal', t: 'Mengd', v: fmtIn(l._a), inputmode: 'decimal'},
      {k: 'eining', t: 'Eining', type: 'select', v: l.eining || 'stk', val: EININGAR.map(e => ({v: e, t: einV(e)}))},
      {k: 'sek', t: 'Seksjon', type: 'select', v: l.sek, val: sekVal},
      {k: 'namn', t: 'Varenamn', v: l.namn || ''},
      ...(l._ny && !(l.key && R.cat[l.key]) ? [{k: 'innpris', t: 'Innkjøpspris eks. mva (linja)', v: n0p(l.innpris), inputmode: 'decimal'}] : []),
      {k: 'ukurant', t: 'Ukurant', type: 'select', v: l.ukurant ? '1' : '', val: [{v: '', t: 'Nei'}, {v: '1', t: 'Ja – skadd, gammal eller vanskeleg å selje'}]},
      {k: 'merknad', t: 'Merknad', v: l.merknad || ''}
    ]});
  if (!v) return;
  const m = lesMengd(v.antal); if (m.feil) return toast(m.feil, true);
  if (!String(v.namn).trim()) return toast('Varenamnet kan ikkje vere tomt', true);
  const e = {antal: m.n, eining: v.eining, sek: v.sek, namn: v.namn.trim(), ukurant: !!v.ukurant, merknad: v.merknad.trim()};
  if ('innpris' in v){ if (String(v.innpris).trim() === '') e.innpris = null; else { const p = lesPris(v.innpris); if (p.feil) return toast(p.feil, true); e.innpris = p.n; } }
  const endra = Object.keys(e).filter(k => String(e[k] ?? '') !== String((k === 'antal' ? l._a : l[k]) ?? ''));
  if (!endra.length) return toast('Ingen endringar');
  if (await endreLinje(id, e, `endra ${l.namn}`)){ toast('Linja er lagra – appane får endringa ved neste synk'); teikn(); }
}
function n0p(v){ const n = num(v); return Number.isFinite(n) && n > 0 ? fmtIn(n) : ''; }
export async function slettLinjer(ids){
  const R = S.R, ls = ids.map(finnLinje).filter(Boolean);
  if (!ls.length) return;
  if (R.last) return toast('Teljinga er låst', true);
  const v = await dialog({tittel: ls.length === 1 ? 'Slette linja?' : `Slette ${ls.length} linjer?`, tekst: `${ls.slice(0, 6).map(l => `${esc(l.namn)} – ${esc(qty(l._a))} ${esc(einT(l.eining))} i ${esc(l.sek)}`).join('<br>')}${ls.length > 6 ? `<br>… og ${ls.length - 6} til` : ''}<br><br>Linja blir merkt som sletta, så ho forsvinn frå alle einingar. Ho kan hentast fram att frå historikken.`, ok: 'Slett', fare: true,
    felt: [{k: 'grunn', t: 'Grunn (blir logga)', v: ''}]});
  if (!v) return;
  if (!v.grunn.trim()) return toast('Skriv ein grunn – han kjem i aktivitetsloggen', true);
  await lagreLinjer(ls.map(l => ({...l, deleted: true, merknad: l.merknad ? l.merknad : `Sletta i kontrollsenteret: ${v.grunn.trim()}`})), `sletta ${ls.length} linje${ls.length === 1 ? '' : 'r'}`);
  await lagreDash(() => {}, 'logg sletting', {type: 'sletta', tekst: `sletta ${ls.length === 1 ? ls[0].namn : ls.length + ' linjer'}: ${v.grunn.trim()}`, sek: [...new Set(ls.map(l => l.sek))].join(', ')});
  toast(ls.length === 1 ? 'Linja er sletta' : `${ls.length} linjer er sletta`); teikn();
  return true;
}

/* ---------- vareskuff (drill-down) ---------- */
export function opneVare(gk){
  const R = S.R, pv = R.perVare[gk];
  if (!pv) return toast('Vara finst ikkje lenger i teljinga', true);
  const it = pv.key ? R.cat[pv.key] : null;
  const hist = R.hendingar().filter(h => (h.key && h.key === pv.key) || (h.linje && pv.ls.some(l => l.id === h.linje))).slice(0, 40);
  const info = `<dl class="kv">
    <dt>Varenr</dt><dd>${esc(it && it.varenr || pv.ls[0].varenr || '–')}</dd>
    <dt>Strekkode</dt><dd>${esc([].concat(it && it.ean || pv.ls[0].ean || []).join(', ') || '–')}</dd>
    <dt>Varegruppe</dt><dd>${esc(pv.gruppe)} ${R.last ? '' : `<button class="knapp lenkje lite" data-act="vare-gruppe" data-gk="${esc(gk)}">Endre</button>`}</dd>
    <dt>Eining</dt><dd>${esc(einT(pv.eining))}${it && it.eining && it.eining !== pv.eining ? ` <span class="or-t">(varelista: ${esc(einT(it.eining))})</span>` : ''}</dd>
    <dt>Innkjøpspris</dt><dd>${pv.har ? `${kr(pv.ip)} kr eks. mva${pv.est ? ' ' + chip('Anslått', 'or') : ''}` : '<span class="or-t">Manglar</span>'} ${R.last ? '' : `<button class="knapp lenkje lite" data-act="pris-dialog" data-gk="${esc(gk)}">${pv.har ? 'Endre' : 'Legg inn'}</button>`}</dd>
    <dt>Kjelde</dt><dd>${esc(it ? (it.manuell ? 'Lagt til under teljinga' : (it.kjelde || 'Varelista')) : 'Ikkje i varelista')}</dd>
    ${it && it.listepris ? `<dt>Listepris</dt><dd>${kr(it.listepris)} kr</dd>` : ''}
    ${it && it.pris ? `<dt>Utsalspris</dt><dd>${kr(it.pris)} kr inkl. mva</dd>` : ''}
  </dl>`;
  const sum = `<div class="nt-rad" style="grid-template-columns:repeat(3,1fr);margin:0">
    <div class="nt"><span class="nt-tal">${qty(pv.antal)}<small>${esc(einT(pv.eining))}</small></span><span class="nt-tekst">Talt totalt</span></div>
    <div class="nt"><span class="nt-tal">${krR(pv.kost)}<small>kr</small></span><span class="nt-tekst">Kostverdi</span></div>
    <div class="nt"><span class="nt-tal">${pv.ls.length}</span><span class="nt-tekst">${pv.ls.length === 1 ? 'linje' : 'linjer'} i ${pv.sek.size} ${pv.sek.size === 1 ? 'seksjon' : 'seksjonar'}</span></div></div>`;
  const ls = [...pv.ls].sort((a, b) => natCmp(a.sek, b.sek) || a._t - b._t);
  const tab = `<div class="tw" style="max-height:none"><table class="tab"><thead><tr><th>Seksjon</th><th class="num">Mengd</th><th>Tellar</th><th>Tid</th><th></th></tr></thead><tbody>${ls.map(l => `<tr><td>${sekLenkje(l.sek, R)}</td><td class="num">${mengdTekst(l)}${l.ukurant ? ' ' + chip('Ukurant', 'ukur') : ''}</td><td>${esc(l.tellar || '–')}</td><td class="liten">${esc(datoKl(l.tid))}</td><td>${linjeVerktoy(l)}</td></tr>`).join('')}</tbody></table></div>`;
  const ph = it && it.prisHist && it.prisHist.length ? `<ul class="liste">${[...it.prisHist].reverse().map(p => `<li class="li"><span class="tid">${esc(datoKl(p.tid))}</span><div class="hm"><span class="diff">${p.fra > 0 ? `<s>${kr(p.fra)}</s> →` : 'Ny:'} <ins>${kr(p.til)} kr</ins></span><div class="muted">${esc(p.av || '')}</div></div></li>`).join('')}</ul>` : '<p class="muted liten">Ingen prisendringar er logga.</p>';
  const hi = hist.length ? `<ul class="liste">${hist.map(h => `<li class="li"><span class="tid">${esc(datoKl(h.tid))}</span><div class="hm"><b>${esc(h.av || 'Ukjend')}</b> ${esc(h.tekst)}</div></li>`).join('')}</ul>` : '<p class="muted liten">Inga historikk.</p>';
  skuff(esc(pv.namn), `${sum}${kort('Om vara', info)}${kort('Linjer', tab, {verktoy: R.last ? '' : `<button class="knapp lite" data-act="vare-slett-alle" data-gk="${esc(gk)}">${ik('slett')}Slett alle</button>`})}${kort('Prishistorikk', ph)}${kort('Historikk', hi)}`);
}
export async function prisDialog(gk){
  const pv = S.R.perVare[gk]; if (!pv) return;
  const v = await dialog({tittel: pv.har ? 'Endre innkjøpspris' : 'Legg inn innkjøpspris', tekst: `<b>${esc(pv.namn)}</b><br>Per ${esc(einT(pv.eining))}, eks. mva. Talt: ${esc(qty(pv.antal))} ${esc(einT(pv.eining))}.${pv.key && S.R.cat[pv.key] ? ' Prisen blir lagra i varelista og gjeld alle linjer.' : ''}`, ok: 'Lagre', felt: [{k: 'p', t: 'Innkjøpspris eks. mva (kr)', v: pv.har ? fmtIn(pv.ip) : '', inputmode: 'decimal'}]});
  if (!v) return;
  const p = lesPris(v.p); if (p.feil || p.tom) return toast(p.feil || 'Skriv inn ein pris', true);
  if (await lagrePris(gk, p.n)){ toast(`Lagra ${kr(p.n)} kr`); teikn(); if (document.querySelector('#skuff.vis')) opneVare(gk); }
}
export async function gruppeDialog(gks){
  const R = S.R, pvs = gks.map(g => R.perVare[g]).filter(Boolean); if (!pvs.length) return;
  const utan = pvs.filter(pv => !(pv.key && R.cat[pv.key]));
  if (utan.length === pvs.length) return toast('Varer som ikkje er i varelista, får gruppe frå namnet', true);
  const grupper = [...new Set([...Object.keys(R.perGruppe), 'Trelast og panel', 'Plater', 'Isolasjon', 'Festemiddel', 'Beslag', 'Dør- og vindaugsbeslag', 'Overflate og kjemi', 'Tak og tekking', 'Takrenner og nedløp', 'Lister og listverk', 'Golv', 'Røyr og ventilasjon', 'Kjetting, tau og løft', 'Verktøy og forbruk', 'Anna'])].sort(natCmp);
  const v = await dialog({tittel: pvs.length === 1 ? 'Endre varegruppe' : `Endre varegruppe for ${pvs.length} varer`, tekst: pvs.length === 1 ? esc(pvs[0].namn) : '', ok: 'Lagre', felt: [{k: 'g', t: 'Varegruppe', type: 'select', v: pvs[0].gruppe, val: grupper.map(g => ({v: g, t: g}))}]});
  if (!v) return;
  const e = {}; pvs.forEach(pv => { if (pv.key && R.cat[pv.key]) e[pv.key] = {gruppe: v.g}; });
  await lagreVarer(e, `varegruppe ${v.g}`);
  toast(`${Object.keys(e).length} ${Object.keys(e).length === 1 ? 'vare' : 'varer'} flytta til «${v.g}»${utan.length ? ` (${utan.length} utan vare i varelista vart ikkje endra)` : ''}`); teikn();
}

/* prisar lagt inn i denne økta (vist på «Varer utan pris») */
export const OKT = {n: 0, kr: 0};

/* ---------- handlingar som fungerer på alle sider ---------- */
async function lagreCelle(el, kva){
  el.classList.remove('feil', 'lagra');
  if (kva === 'pris'){
    const pv = S.R.perVare[el.dataset.gk]; if (!pv) return;
    const p = lesPris(el.value);
    if (p.tom){ if (!pv.har) return; el.value = fmtIn(pv.ip); return toast('Prisen kan ikkje fjernast her – bruk «Endre» på vara', true); }
    if (p.feil){ el.classList.add('feil'); return toast(p.feil, true); }
    if (pv.har && p.n === r2(pv.ip)) return;
    el.disabled = true;
    const var0 = pv.har;
    try{ if (await lagrePris(el.dataset.gk, p.n)){ el.classList.add('lagra'); if (!var0){ OKT.n++; OKT.kr += p.n * pv.antal; } toast(`${pv.namn}: ${kr(p.n)} kr`); oppdaterTal(); } else el.value = pv.har ? fmtIn(pv.ip) : ''; }
    finally{ el.disabled = false; }
    setTimeout(() => teikn({fraData: true}), 600);
  } else {
    const l = finnLinje(el.dataset.id); if (!l) return;
    const m = lesMengd(el.value);
    if (m.feil){ el.classList.add('feil'); return toast(m.feil, true); }
    if (m.n === l._a) return;
    el.disabled = true;
    try{ if (await endreLinje(l.id, {antal: m.n}, `mengd ${l.namn}`)){ el.classList.add('lagra'); toast(`${l.namn}: ${qty(m.n)} ${einT(l.eining)}`); } else el.value = fmtIn(l._a); }
    finally{ el.disabled = false; }
    setTimeout(() => teikn({fraData: true}), 600);
  }
}
/* oppdater nøkkeltal utan å teikne sida på nytt (fokus blir verande i feltet) */
function oppdaterTal(){
  const R = S.R, sett = (id, tal, sub) => { const e = document.getElementById(id); if (!e) return; const t = e.querySelector('.nt-tal'); if (t) t.innerHTML = tal; if (sub != null){ const u = e.querySelector('.nt-sub'); if (u) u.textContent = sub; } };
  sett('kpi-utan', heil(R.tot.utanPrisVarer), `${heil(R.tot.utanPrisLinjer)} linjer`);
  sett('kpi-kost', `${krR(R.tot.kost)}<small>kr</small>`);
  sett('kpi-okt', heil(OKT.n), OKT.n ? `+${krR(OKT.kr)} kr på totalen` : 'i denne økta');
}
export const FELLES = {
  vare: el => opneVare(el.dataset.gk),
  'linje-red': el => redigerLinje(el.dataset.id),
  'linje-slett': async el => { if (await slettLinjer([el.dataset.id]) && document.querySelector('#skuff.vis')) lukkSkuff(); },
  'pris-dialog': el => prisDialog(el.dataset.gk),
  'vare-gruppe': async el => { await gruppeDialog([el.dataset.gk]); if (document.querySelector('#skuff.vis')) opneVare(el.dataset.gk); },
  'vare-slett-alle': async el => { const pv = S.R.perVare[el.dataset.gk]; if (pv && await slettLinjer(pv.ls.map(l => l.id))) lukkSkuff(); },
  'pris-celle': el => lagreCelle(el, 'pris'),
  'mengd-celle': el => lagreCelle(el, 'mengd')
};
/* Enter i ei redigerbar celle lagrar og hoppar til neste rad */
export function celleTast(e){
  const el = e.target; if (!el.classList || !el.classList.contains('cell-red')) return;
  if (e.key === 'Escape'){ el.blur(); return; }
  if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  if (e.key === 'Enter' && el.value.trim()){
    const v = el.dataset.act === 'pris-celle' ? lesPris(el.value) : lesMengd(el.value);
    if (v.feil){ el.classList.add('feil'); toast(v.feil, true); el.select(); return; }
  }
  const alle = [...document.querySelectorAll(`.cell-red[data-act="${el.dataset.act}"]`)], i = alle.indexOf(el);
  const neste = alle[i + (e.key === 'ArrowUp' ? -1 : 1)];
  if (neste){ neste.focus(); neste.select(); } else el.blur();
}
export {statusMerke, avatar, tom, tabell, kort, chip, kode, ik, minNamn, ms};
