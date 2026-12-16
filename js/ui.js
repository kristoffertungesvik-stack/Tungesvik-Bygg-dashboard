/* Gjenbrukbare UI-komponentar: ikon, kort, statusmerke, tabell, skuff, dialog, toast, diagram, eksport, utskrift. */
import {esc, heil, kr, krR, qty, einT, natCmp, sidan, klokke} from './util.js';
import {lsJSON, lsSet, K} from './store.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- ikon (strek, 24×24) ---------- */
const IK = {
  oversikt: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  live: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  seksjonar: '<path d="M3 21V8l9-5 9 5v13"/><path d="M8 21v-6h8v6"/><path d="M3 21h18"/>',
  teljarar: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  varer: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
  utanpris: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  okonomi: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
  avvik: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  rapportar: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 13h8M8 17h5"/>',
  logg: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  ferdig: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  innst: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  sok: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  last: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  meny: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  oppdater: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
  rediger: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  slett: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
  sjekk: '<path d="M20 6 9 17l-5-5"/>',
  hoyre: '<path d="m9 18 6-6-6-6"/>',
  venstre: '<path d="m15 18-6-6 6-6"/>',
  kolonne: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>',
  skriv: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  sky: '<path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 1 0 6 18"/>',
  skyAv: '<path d="m2 2 20 20"/><path d="M5.8 5.8A6 6 0 0 0 6 18h11.5a4.5 4.5 0 0 0 1.7-.3"/><path d="M10 6.2A6 6 0 0 1 16.1 10.2 4.5 4.5 0 0 1 21 14"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>'
};
export const ik = (n, cls = '') => `<svg class="ik ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IK[n] || ''}</svg>`;

/* ---------- små komponentar ---------- */
export const STATUS = {gra: ['Ikkje starta', '○'], bla: ['Pågår', '◔'], gron: ['Ferdig', '✓'], oransje: ['Krev oppfølging', '!'], raud: ['Feil eller avvik', '✕']};
export const statusMerke = (f, tekst) => `<span class="st st-${f}"><i aria-hidden="true">${STATUS[f][1]}</i>${esc(tekst || STATUS[f][0])}</span>`;
export const chip = (t, cls = '') => `<span class="chip ${cls}">${esc(t)}</span>`;
export const kode = s => s ? `<span class="kode">${esc(s)}</span>` : '';
export function nokkeltal({tal, eining = '', tekst, sub = '', lenkje = '', farge = '', ikon = '', id = ''}){
  const inn = `${ikon ? `<span class="nt-ik ${farge}">${ik(ikon)}</span>` : ''}<span class="nt-tal">${tal}${eining ? `<small>${eining}</small>` : ''}</span><span class="nt-tekst">${esc(tekst)}</span>${sub ? `<span class="nt-sub">${sub}</span>` : ''}`;
  const ida = id ? ` id="${id}"` : '';
  return lenkje ? `<a class="nt ${farge ? 'nt-' + farge : ''}"${ida} href="${lenkje}">${inn}</a>` : `<div class="nt ${farge ? 'nt-' + farge : ''}"${ida}>${inn}</div>`;
}
export const kort = (tittel, innhald, {sub = '', verktoy = '', id = '', cls = ''} = {}) =>
  `<section class="kort ${cls}" ${id ? `id="${id}"` : ''}>${tittel ? `<header class="kort-hd"><div><h2>${tittel}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${verktoy ? `<div class="verktoy">${verktoy}</div>` : ''}</header>` : ''}${innhald}</section>`;
export const tom = (t, ikon = 'sjekk') => `<div class="tom">${ik(ikon)}<p>${t}</p></div>`;
export const avatar = (namn, aktiv) => `<span class="av ${aktiv ? 'aktiv' : ''}" aria-hidden="true">${esc(String(namn || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase())}</span>`;
export const meter = (verdi, maks, cls = '') => `<span class="meter ${cls}" role="img" aria-label="${Math.round(maks ? verdi / maks * 100 : 0)} %"><i style="width:${maks ? Math.min(100, verdi / maks * 100) : 0}%"></i></span>`;
export function einingTekst(ein){ return Object.entries(ein || {}).filter(([, v]) => v).sort((a, b) => b[1] - a[1]).map(([e, v]) => `${qty(v)} ${einT(e)}`).join(' · ') || '–'; }

/* liggjande søyler (direkte verdi ved kvar søyle) */
export function hstolpar(rader, {verdi = r => r.kost, tekst = r => r.namn, under = () => '', lenkje = () => '', fmt = v => krR(v) + ' kr'} = {}){
  if (!rader.length) return tom('Ingen data enno', 'info');
  const maks = Math.max(1, ...rader.map(verdi));
  return `<div class="hs">${rader.map(r => { const l = lenkje(r), tag = l ? 'a' : 'div';
    return `<${tag} class="hs-r" ${l ? `href="${l}"` : ''}><span class="hs-n">${esc(tekst(r))}${under(r) ? `<small>${under(r)}</small>` : ''}</span><span class="hs-b"><i style="width:${verdi(r) / maks * 100}%"></i></span><span class="hs-v">${fmt(verdi(r))}</span></${tag}>`; }).join('')}</div>`;
}
/* ståande søyler (éin serie, éin akse) med tooltip og skjult tabell */
export function sstolpar(data, {id, merke = d => d.t, verdi = d => d.n, tip = d => `${d.t}: ${heil(d.n)}`, tittel = ''}){
  const W = 640, H = 200, ml = 34, mr = 6, mt = 10, mb = 24, iw = W - ml - mr, ih = H - mt - mb, bw = iw / Math.max(1, data.length), sw = Math.max(6, Math.min(30, bw * .58));
  const maks = Math.max(4, ...data.map(verdi)), steg = maks <= 10 ? 2 : maks <= 25 ? 5 : maks <= 60 ? 10 : maks <= 150 ? 25 : maks <= 400 ? 50 : 100, topp = Math.ceil(maks / steg) * steg;
  let g = '', b = '', x = '';
  for (let v = 0; v <= topp; v += steg){ const y = mt + ih - v / topp * ih; g += `<line x1="${ml}" x2="${W - mr}" y1="${y}" y2="${y}" class="gl"/><text x="${ml - 6}" y="${y + 4}" text-anchor="end">${v}</text>`; }
  data.forEach((d, i) => {
    const cx = ml + bw * i + bw / 2, h = verdi(d) / topp * ih, y = mt + ih - h, r = Math.min(4, h, sw / 2);
    if (h > 0) b += `<path class="bar" d="M${cx - sw / 2},${y + h}V${y + r}Q${cx - sw / 2},${y} ${cx - sw / 2 + r},${y}H${cx + sw / 2 - r}Q${cx + sw / 2},${y} ${cx + sw / 2},${y + r}V${y + h}Z"/>`;
    b += `<rect class="hit" data-tip="${esc(tip(d))}" x="${ml + bw * i}" y="${mt}" width="${bw}" height="${ih}"/>`;
    if (data.length <= 16 || i % 2 === 0) x += `<text x="${cx}" y="${H - 7}" text-anchor="middle">${esc(merke(d))}</text>`;
  });
  return `<div class="chart" id="${id}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tittel)}">${g}<line x1="${ml}" x2="${W - mr}" y1="${mt + ih}" y2="${mt + ih}" class="akse"/>${b}${x}</svg>
    <table class="vh"><caption>${esc(tittel)}</caption><tbody>${data.map(d => `<tr><th>${esc(merke(d))}</th><td>${esc(tip(d))}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- tabell ----------
   kol: {k, t, num, v: rad → verdi (sort/eksport), vis: rad → html, skjult: standard skjult, fast: kan ikkje skjulast, w}
   Tilstand per tabell (sortering, side, val, kolonnar) blir hugsa medan sida er open. */
export const TAB = {};
export function tabState(id, std = {}){
  if (!TAB[id]){ const lag = (lsJSON(K.kol) || {})[id]; TAB[id] = {sort: std.sort || null, dir: std.dir || 1, side: 0, storleik: std.storleik || 100, valde: new Set(), skjult: lag ? new Set(lag) : null, kolMeny: false}; }
  return TAB[id];
}
export function tabell({id, kol, rader, nokkel = r => r.id, valbar = false, sum = null, tom: tomTekst = 'Ingen rader', masse = '', radAttr = () => '', std = {}, info = '', ekstra = ''}){
  const st = tabState(id, std);
  if (!st.skjult) st.skjult = new Set(kol.filter(k => k.skjult).map(k => k.k));
  const synlege = kol.filter(k => !st.skjult.has(k.k));
  const sk = kol.find(k => k.k === st.sort);
  let r = rader;
  if (sk){ const v = sk.v || (x => x[sk.k]); r = [...rader].sort((a, b) => { const x = v(a), y = v(b); return (typeof x === 'number' && typeof y === 'number' ? x - y : natCmp(x, y)) * st.dir; }); }
  const sider = Math.max(1, Math.ceil(r.length / st.storleik)); if (st.side >= sider) st.side = sider - 1;
  const vis = r.slice(st.side * st.storleik, (st.side + 1) * st.storleik);
  const valdeSynlege = valbar && vis.length && vis.every(x => st.valde.has(nokkel(x)));
  for (const k of [...st.valde]) if (!rader.some(x => nokkel(x) === k)) st.valde.delete(k);
  const kolMeny = `<div class="kolval"><button class="knapp lite" data-act="tab-kolmeny" data-tab="${id}" aria-expanded="${st.kolMeny}">${ik('kolonne')}Kolonnar</button>${st.kolMeny ? `<div class="kolmeny" role="menu">${kol.filter(k => !k.fast).map(k => `<label><input type="checkbox" data-act="tab-kol" data-tab="${id}" data-k="${k.k}" ${st.skjult.has(k.k) ? '' : 'checked'}> ${esc(k.t)}</label>`).join('')}</div>` : ''}</div>`;
  const verktoy = `<div class="tab-vk">${valbar && st.valde.size ? `<span class="valt">${heil(st.valde.size)} valde</span>${masse}<button class="knapp lite" data-act="tab-tomval" data-tab="${id}">Fjern val</button>` : (info || `<span class="muted">${heil(r.length)} ${r.length === 1 ? 'rad' : 'rader'}</span>`)}<span class="flex"></span>${ekstra}${kolMeny}</div>`;
  if (!r.length) return verktoy + tom(tomTekst, 'info');
  const th = k => `<th class="${k.num ? 'num' : ''}${k.v || !k.vis ? ' sort' : ''}" ${k.w ? `style="width:${k.w}"` : ''} ${(k.v || !k.vis) ? `data-act="tab-sort" data-tab="${id}" data-k="${k.k}" aria-sort="${st.sort === k.k ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'}" tabindex="0"` : ''}>${esc(k.t)}</th>`;
  const summ = sum ? `<tfoot><tr>${valbar ? '<td></td>' : ''}${synlege.map((k, i) => `<td class="${k.num ? 'num' : ''}">${i === 0 ? `Sum (${heil(r.length)})` : (sum[k.k] ? sum[k.k](r) : '')}</td>`).join('')}</tr></tfoot>` : '';
  return `${verktoy}<div class="tw"><table class="tab"><thead><tr>${valbar ? `<th class="velg"><input type="checkbox" aria-label="Vel alle på sida" data-act="tab-velalle" data-tab="${id}" ${valdeSynlege ? 'checked' : ''}></th>` : ''}${synlege.map(th).join('')}</tr></thead>
    <tbody>${vis.map(x => { const n = nokkel(x); return `<tr ${radAttr(x)} class="${st.valde.has(n) ? 'vald' : ''}">${valbar ? `<td class="velg"><input type="checkbox" aria-label="Vel rad" data-act="tab-vel" data-tab="${id}" data-n="${esc(n)}" ${st.valde.has(n) ? 'checked' : ''}></td>` : ''}${synlege.map(k => `<td class="${k.num ? 'num' : ''}">${k.vis ? k.vis(x) : esc(k.v ? k.v(x) : x[k.k])}</td>`).join('')}</tr>`; }).join('')}</tbody>${summ}</table></div>
    ${sider > 1 ? `<div class="sider"><button class="knapp lite" data-act="tab-side" data-tab="${id}" data-side="${st.side - 1}" ${st.side ? '' : 'disabled'}>${ik('venstre')}</button><span>Side ${st.side + 1} av ${sider} · rad ${heil(st.side * st.storleik + 1)}–${heil(Math.min(r.length, (st.side + 1) * st.storleik))} av ${heil(r.length)}</span><button class="knapp lite" data-act="tab-side" data-tab="${id}" data-side="${st.side + 1}" ${st.side < sider - 1 ? '' : 'disabled'}>${ik('hoyre')}</button></div>` : ''}`;
}
export const tabAct = {
  'tab-sort': el => { const st = TAB[el.dataset.tab]; const k = el.dataset.k; st.dir = st.sort === k ? -st.dir : 1; st.sort = k; st.side = 0; },
  'tab-side': el => { TAB[el.dataset.tab].side = +el.dataset.side; },
  'tab-vel': el => { const st = TAB[el.dataset.tab]; el.checked ? st.valde.add(el.dataset.n) : st.valde.delete(el.dataset.n); },
  'tab-velalle': el => { const st = TAB[el.dataset.tab]; $$(`[data-act="tab-vel"][data-tab="${el.dataset.tab}"]`).forEach(c => el.checked ? st.valde.add(c.dataset.n) : st.valde.delete(c.dataset.n)); },
  'tab-tomval': el => { TAB[el.dataset.tab].valde.clear(); },
  'tab-kolmeny': el => { const st = TAB[el.dataset.tab]; st.kolMeny = !st.kolMeny; },
  'tab-kol': el => { const st = TAB[el.dataset.tab]; el.checked ? st.skjult.delete(el.dataset.k) : st.skjult.add(el.dataset.k); const lag = lsJSON(K.kol) || {}; lag[el.dataset.tab] = [...st.skjult]; lsSet(K.kol, lag); }
};

/* ---------- toast, dialog, skuff ---------- */
let tt = null;
export function toast(t, feil){ const el = $('#toast'); el.textContent = t; el.className = 'vis' + (feil ? ' feil' : ''); clearTimeout(tt); tt = setTimeout(() => el.className = '', feil ? 7000 : 3400); }
export function dialog({tittel, tekst = '', ok = 'OK', avbryt = 'Avbryt', fare = false, felt = []}){
  return new Promise(res => {
    const m = $('#modal');
    m.innerHTML = `<div class="m-bg"></div><div class="m-boks" role="dialog" aria-modal="true" aria-labelledby="m-t"><h2 id="m-t">${tittel}</h2>${tekst ? `<div class="m-tekst">${tekst}</div>` : ''}
      ${felt.map(f => `<label class="felt">${esc(f.t)}<${f.type === 'select' ? 'select' : 'input'} id="mf-${f.k}" ${f.type === 'select' ? '' : `type="${f.type || 'text'}" value="${esc(f.v ?? '')}"`} ${f.inputmode ? `inputmode="${f.inputmode}"` : ''} autocomplete="off" ${f.maxlength ? `maxlength="${f.maxlength}"` : ''}>${f.type === 'select' ? f.val.map(o => `<option value="${esc(o.v)}" ${o.v === f.v ? 'selected' : ''}>${esc(o.t)}</option>`).join('') + '</select>' : ''}</label>`).join('')}
      <div class="m-knappar"><button class="knapp" id="m-nei">${esc(avbryt)}</button><button class="knapp ${fare ? 'fare' : 'pri'}" id="m-ja">${esc(ok)}</button></div></div>`;
    m.classList.add('vis');
    const lukk = v => { m.classList.remove('vis'); m.innerHTML = ''; res(v); };
    const svar = () => { const v = {}; felt.forEach(f => v[f.k] = $('#mf-' + f.k).value); lukk(felt.length ? v : true); };
    $('#m-ja').onclick = svar; $('#m-nei').onclick = () => lukk(null); $('.m-bg', m).onclick = () => lukk(null);
    m.onkeydown = e => { if (e.key === 'Escape') lukk(null); if (e.key === 'Enter' && e.target.tagName === 'INPUT') svar(); };
    setTimeout(() => (felt.length ? $('#mf-' + felt[0].k) : $('#m-ja')).focus(), 30);
  });
}
export function skuff(tittel, html){
  const s = $('#skuff');
  s.innerHTML = `<div class="s-bg" data-act="skuff-lukk"></div><aside class="s-boks" role="dialog" aria-modal="true" aria-label="${esc(tittel)}"><header><h2>${tittel}</h2><button class="knapp ikon" data-act="skuff-lukk" aria-label="Lukk">${ik('x')}</button></header><div class="s-inn">${html}</div></aside>`;
  s.classList.add('vis'); document.body.classList.add('skuff-open');
  setTimeout(() => { const f = $('.s-boks button, .s-boks input', s); if (f) f.focus(); }, 30);
}
export function lukkSkuff(){ const s = $('#skuff'); s.classList.remove('vis'); s.innerHTML = ''; document.body.classList.remove('skuff-open'); }

/* tooltip for diagram */
export function koplaTips(rot = document){
  const tip = $('#tip');
  $$('.chart .hit', rot).forEach(el => {
    const vis = () => { const b = el.getBoundingClientRect(); tip.textContent = el.dataset.tip; tip.style.left = (b.left + b.width / 2 + scrollX) + 'px'; tip.style.top = (b.top + scrollY + 4) + 'px'; tip.classList.add('vis'); };
    el.addEventListener('mouseenter', vis); el.addEventListener('focus', vis); el.addEventListener('touchstart', vis, {passive: true});
    el.addEventListener('mouseleave', () => tip.classList.remove('vis'));
  });
}

/* ---------- eksport ---------- */
let xlsxLast = null;
function lastXLSX(){
  if (window.XLSX) return Promise.resolve();
  if (!xlsxLast) xlsxLast = new Promise((ok, feil) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => { xlsxLast = null; feil(new Error('Excel-biblioteket kunne ikkje lastast')); }; document.head.appendChild(s); });
  return xlsxLast;
}
/* ark: [{namn, rader: [objekt]}] */
export async function excel(filnamn, ark){
  await lastXLSX();
  const wb = XLSX.utils.book_new();
  ark.forEach(a => {
    const ws = a.aoa ? XLSX.utils.aoa_to_sheet(a.aoa) : XLSX.utils.json_to_sheet(a.rader.length ? a.rader : [{'': 'Ingen rader'}]);
    const kol = a.aoa ? (a.aoa[0] || []).map((_, i) => ({wch: Math.min(48, Math.max(8, ...a.aoa.slice(0, 200).map(r => String(r[i] ?? '').length + 2)))})) : Object.keys(a.rader[0] || {}).map(k => ({wch: Math.min(48, Math.max(k.length + 2, ...a.rader.slice(0, 200).map(r => String(r[k] ?? '').length + 2)))}));
    ws['!cols'] = kol; XLSX.utils.book_append_sheet(wb, ws, String(a.namn).slice(0, 31).replace(/[\\/?*[\]:]/g, ' '));
  });
  XLSX.writeFile(wb, filnamn + '.xlsx');
}
export function csv(filnamn, rader){
  const kol = Object.keys(rader[0] || {});
  const f = v => typeof v === 'number' ? String(v).replace('.', ',') : '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const tekst = '﻿' + [kol.map(f).join(';'), ...rader.map(r => kol.map(k => f(r[k])).join(';'))].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([tekst], {type: 'text/csv;charset=utf-8'})); a.download = filnamn + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
/* PDF: utskriftsvisning (vel «Lagre som PDF») */
export function skrivUt(html){
  const p = $('#print'); p.innerHTML = html;
  setTimeout(() => { window.print(); }, 120);
}
export {sidan, klokke, kr, krR, heil, qty, einT, esc};
