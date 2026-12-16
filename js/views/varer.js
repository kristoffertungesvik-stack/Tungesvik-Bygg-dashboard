/* Alle varer (linjer og per vare) og Varer utan pris */
import {S, lagreLinjer, lagreVarer, lagreDash} from '../store.js';
import {ik, kort, tabell, TAB, tom, chip, nokkeltal, dialog, toast, excel, csv} from '../ui.js';
import {esc, kr, krR, heil, qty, einT, natCmp, datoKl, sidan, fmtIn, num, EININGAR} from '../util.js';
import {linjeRad} from '../data.js';
import {OKT, vareKnapp, sekLenkje, tellLenkje, taggar, linjeVerktoy, prisCelle, mengdCelle, slettLinjer, gruppeDialog, lagrePris, lesPris, celleTast, einV} from './felles.js';
import {settQ, teikn} from '../main.js';

/* ---------- filtrering (same filter brukt av tabellen, eksport og masseendring) ---------- */
export function filtrerLinjer(R, q){
  const s = (q.get('s') || '').toLowerCase().trim(), ord = s ? s.split(/\s+/) : [];
  const sek = q.get('sek'), gr = q.get('gr'), tell = q.get('tell'), ein = q.get('ein'), pris = q.get('pris'), merke = q.get('merke') || (q.get('ukurant') ? 'ukurant' : q.get('ny') ? 'ny' : '');
  const kjelde = q.get('sletta') ? R.alle : R.akt;
  return kjelde.filter(l => {
    if (sek && l.sek !== sek) return false;
    if (gr && l._gr !== gr) return false;
    if (tell && (l.tellar || 'Ukjend') !== tell) return false;
    if (ein && (l.eining || 'stk') !== ein) return false;
    if (pris === 'manglar' && l._har) return false;
    if (pris === 'har' && !l._har) return false;
    if (merke === 'ukurant' && !l.ukurant) return false;
    if (merke === 'ny' && !l._ny) return false;
    if (merke === 'estimert' && !l._est) return false;
    if (merke === 'merknad' && !l.merknad) return false;
    if (ord.length){ const hay = `${l.namn} ${l.varenr || ''} ${[].concat(l.ean || []).join(' ')} ${l.sek} ${l.tellar || ''} ${l.merknad || ''}`.toLowerCase(); if (!ord.every(o => hay.includes(o))) return false; }
    return true;
  });
}
export function perVareFra(ls){
  const m = {};
  for (const l of ls){
    const pv = S.R.perVare[l._gk];
    const x = m[l._gk] || (m[l._gk] = {gk: l._gk, key: l.key, namn: l.namn, varenr: l.varenr || '', gruppe: l._gr, eining: l.eining || 'stk', ip: pv ? pv.ip : l._ip, har: pv ? pv.har : l._har, est: l._est, ny: l._ny, antal: 0, kost: 0, n: 0, sek: new Set(), tellarar: new Set(), sist: 0, ukurant: 0});
    x.antal += l._a; x.kost += l._k; x.n++; x.sek.add(l.sek); x.tellarar.add(l.tellar || 'Ukjend'); if (l._t > x.sist) x.sist = l._t; if (l.ukurant) x.ukurant++;
  }
  return Object.values(m);
}

/* ---------- kolonnar ---------- */
const sumKr = (f = x => x._k) => rs => krR(rs.reduce((a, x) => a + (f(x) || 0), 0)) + ' kr';
export function linjeKol(R, {utanSek = false, utanTell = false} = {}){
  return [
    {k: 'namn', t: 'Vare', fast: true, v: l => l.namn, vis: l => `<span class="namn">${vareKnapp(l._gk, l.namn, [l.varenr, taggar(l)].filter(Boolean).join(' '))}</span>`},
    ...(utanSek ? [] : [{k: 'sek', t: 'Seksjon', v: l => l.sek, vis: l => sekLenkje(l.sek, R)}]),
    {k: 'gr', t: 'Varegruppe', v: l => l._gr, skjult: true},
    {k: 'antal', t: 'Mengd', num: true, v: l => l._a, vis: l => mengdCelle(l)},
    {k: 'ein', t: 'Eining', v: l => einV(l.eining)},
    {k: 'ip', t: 'Innkjøpspris', num: true, v: l => l._har ? l._ip : -1, vis: l => prisCelle(l.namn, {gk: l._gk, ip: l._ip, har: l._har})},
    {k: 'kost', t: 'Kostverdi', num: true, v: l => l._k, vis: l => l._har ? kr(l._k) : '–'},
    ...(utanTell ? [] : [{k: 'tell', t: 'Tellar', v: l => l.tellar || '', vis: l => tellLenkje(l.tellar)}]),
    {k: 'tid', t: 'Tid', v: l => l._t, vis: l => `<span class="liten" title="${esc(datoKl(l.tid))}">${esc(datoKl(l.tid))}</span>`},
    {k: 'varenr', t: 'Varenr', v: l => l.varenr || '', skjult: true},
    {k: 'ean', t: 'Strekkode', v: l => [].concat(l.ean || []).join(', '), skjult: true},
    {k: 'merknad', t: 'Merknad', v: l => l.merknad || '', skjult: true},
    {k: 'endra', t: 'Sist endra', v: l => l._u, vis: l => `<span class="liten">${esc(l.endraAv ? `${l.endraAv}, ` : '')}${esc(sidan(l._u, R.naa))}</span>`, skjult: true},
    {k: 'vk', t: '', fast: true, vis: l => l.deleted ? chip('Sletta', 'raud') : linjeVerktoy(l)}
  ];
}
function vareKol(R){
  return [
    {k: 'namn', t: 'Vare', fast: true, v: v => v.namn, vis: v => `<span class="namn">${vareKnapp(v.gk, v.namn, [v.varenr, v.ny ? chip('Ikkje i varelista', 'bla') : '', v.ukurant ? chip(`${v.ukurant} ukurant`, 'ukur') : '', v.est ? chip('Anslått pris', '') : ''].filter(Boolean).join(' '))}</span>`},
    {k: 'gr', t: 'Varegruppe', v: v => v.gruppe},
    {k: 'antal', t: 'Mengd', num: true, v: v => v.antal, vis: v => qty(v.antal)},
    {k: 'ein', t: 'Eining', v: v => einV(v.eining)},
    {k: 'n', t: 'Linjer', num: true, v: v => v.n},
    {k: 'sek', t: 'Seksjonar', v: v => [...v.sek].sort(natCmp).join(', '), vis: v => [...v.sek].sort(natCmp).slice(0, 4).map(s => sekLenkje(s, R)).join(' ') + (v.sek.size > 4 ? ` +${v.sek.size - 4}` : '')},
    {k: 'ip', t: 'Innkjøpspris', num: true, v: v => v.har ? v.ip : -1, vis: v => prisCelle(v.namn, v)},
    {k: 'kost', t: 'Kostverdi', num: true, v: v => v.kost, vis: v => v.har ? kr(v.kost) : '–'},
    {k: 'tell', t: 'Teljarar', v: v => [...v.tellarar].join(', '), skjult: true},
    {k: 'sist', t: 'Sist talt', v: v => v.sist, vis: v => `<span class="liten">${esc(sidan(v.sist, R.naa))}</span>`, skjult: true},
    {k: 'varenr', t: 'Varenr', v: v => v.varenr, skjult: true}
  ];
}
export function linjeTabell(id, ls, R, opt = {}){
  const masse = R.last ? '' : `<button class="knapp lite" data-act="masse-flytt" data-tab="${id}">Flytt</button><button class="knapp lite" data-act="masse-ukurant" data-tab="${id}">Ukurant</button><button class="knapp lite" data-act="masse-slett" data-tab="${id}">${ik('slett')}Slett</button>`;
  const einar = new Set(ls.map(l => l.eining || 'stk'));
  return tabell({id, kol: linjeKol(R, opt), rader: ls, valbar: !R.last, masse, std: {sort: opt.sort || 'tid', dir: opt.dir || -1}, info: opt.info || '', ekstra: opt.ekstra || '',
    radAttr: l => l.deleted ? 'class="sletta"' : '', tom: opt.tom || 'Ingen linjer passar filteret',
    sum: {kost: sumKr(), antal: rs => einar.size === 1 ? `${qty(rs.reduce((a, x) => a + x._a, 0))}` : ''}});
}

/* ---------- masseendring ---------- */
const valde = id => [...(TAB[id] ? TAB[id].valde : [])];
export const MASSE = {
  'masse-flytt': async el => {
    const ids = valde(el.dataset.tab), R = S.R; if (!ids.length) return;
    const v = await dialog({tittel: `Flytt ${ids.length} ${ids.length === 1 ? 'linje' : 'linjer'}`, ok: 'Flytt', felt: [{k: 's', t: 'Til seksjon', type: 'select', v: '', val: R.sek.map(s => ({v: s.id, t: `${s.id} – ${s.namn}`}))}]});
    if (!v) return;
    const ls = ids.map(id => R.alle.find(l => l.id === id)).filter(l => l && l.sek !== v.s);
    if (!ls.length) return toast('Linjene er alt i den seksjonen');
    await lagreLinjer(ls.map(l => ({...l, sek: v.s})), `flytta ${ls.length} linjer til ${v.s}`);
    TAB[el.dataset.tab].valde.clear(); toast(`${ls.length} linjer flytta til ${v.s}`); teikn();
  },
  'masse-ukurant': async el => {
    const ids = valde(el.dataset.tab), R = S.R; if (!ids.length) return;
    const v = await dialog({tittel: `Ukurant – ${ids.length} ${ids.length === 1 ? 'linje' : 'linjer'}`, ok: 'Lagre', felt: [{k: 'u', t: 'Merk som', type: 'select', v: '1', val: [{v: '1', t: 'Ukurant'}, {v: '', t: 'Ikkje ukurant'}]}]});
    if (!v) return;
    const ls = ids.map(id => R.alle.find(l => l.id === id)).filter(l => l && !!l.ukurant !== !!v.u);
    if (!ls.length) return toast('Ingen endringar');
    await lagreLinjer(ls.map(l => ({...l, ukurant: !!v.u})), `ukurant ${ls.length} linjer`);
    TAB[el.dataset.tab].valde.clear(); toast(`${ls.length} linjer oppdaterte`); teikn();
  },
  'masse-slett': async el => { const ids = valde(el.dataset.tab); if (ids.length && await slettLinjer(ids)) TAB[el.dataset.tab].valde.clear(); teikn(); },
  'masse-pris': async el => {
    const gks = valde(el.dataset.tab), R = S.R; if (!gks.length) return;
    const v = await dialog({tittel: `Same innkjøpspris på ${gks.length} varer`, tekst: gks.slice(0, 6).map(g => esc(R.perVare[g] ? R.perVare[g].namn : g)).join('<br>') + (gks.length > 6 ? `<br>… og ${gks.length - 6} til` : ''), ok: 'Lagre', felt: [{k: 'p', t: 'Innkjøpspris eks. mva (kr)', v: '', inputmode: 'decimal'}]});
    if (!v) return;
    const p = lesPris(v.p); if (p.feil || p.tom) return toast(p.feil || 'Skriv inn ein pris', true);
    const iKat = {}, utan = [];
    gks.forEach(g => { const pv = R.perVare[g]; if (!pv) return; if (pv.key && R.cat[pv.key] && !R.cat[pv.key].deleted) iKat[pv.key] = {innpris: p.n, innprisEstimert: false}; else utan.push(...pv.ls.map(l => ({...l, innpris: p.n}))); });
    if (Object.keys(iKat).length) await lagreVarer(iKat, `pris ${Object.keys(iKat).length} varer`);
    if (utan.length) await lagreLinjer(utan, `pris ${utan.length} linjer`);
    TAB[el.dataset.tab].valde.clear(); toast(`${gks.length} varer fekk ${kr(p.n)} kr`); teikn();
  },
  'masse-gruppe': async el => { const gks = valde(el.dataset.tab); if (gks.length){ await gruppeDialog(gks); TAB[el.dataset.tab].valde.clear(); teikn(); } },
  'masse-slett-vare': async el => { const gks = valde(el.dataset.tab), R = S.R; const ids = gks.flatMap(g => R.perVare[g] ? R.perVare[g].ls.map(l => l.id) : []); if (ids.length && await slettLinjer(ids)) TAB[el.dataset.tab].valde.clear(); teikn(); }
};

function filterBar(R, q, {vis = true, sek = true, tell = true, ein = true, pris = true, merke: visMerke = true} = {}){
  const opt = (k, alle, liste, v = q.get(k) || '') => `<select class="inp" data-act="filter" data-k="${k}" aria-label="${esc(alle)}"><option value="">${esc(alle)}</option>${liste.map(([val, t]) => `<option value="${esc(val)}" ${val === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const merke = q.get('merke') || (q.get('ukurant') ? 'ukurant' : q.get('ny') ? 'ny' : '');
  const aktiv = ['s', 'sek', 'gr', 'tell', 'ein', 'pris', 'merke', 'ukurant', 'ny', 'sletta'].some(k => q.get(k));
  return `<div class="filter">
    <div class="sokfelt">${ik('sok')}<input class="inp" id="sok-${vis ? 'varer' : 'x'}" data-q="s" value="${esc(q.get('s') || '')}" placeholder="Søk i namn, varenr, strekkode, merknad" aria-label="Søk" autocomplete="off"></div>
    ${vis ? `<div class="seg" role="group" aria-label="Vising"><button data-act="filter" data-k="vis" data-v="" aria-pressed="${q.get('vis') !== 'vare'}">Linjer</button><button data-act="filter" data-k="vis" data-v="vare" aria-pressed="${q.get('vis') === 'vare'}">Per vare</button></div>` : ''}
    ${sek ? opt('sek', 'Alle seksjonar', R.sek.filter(s => R.perSek[s.id] && R.perSek[s.id].n).map(s => [s.id, `${s.id} ${s.namn}`])) : ''}
    ${opt('gr', 'Alle varegrupper', Object.keys(R.perGruppe).sort(natCmp).map(g => [g, g]))}
    ${tell ? opt('tell', 'Alle teljarar', Object.keys(R.perTell).sort(natCmp).map(t => [t, t])) : ''}
    ${ein ? opt('ein', 'Alle einingar', Object.keys(R.ein).map(e => [e, einV(e)])) : ''}
    ${pris ? opt('pris', 'Pris: alle', [['manglar', 'Manglar pris'], ['har', 'Har pris']]) : ''}
    ${visMerke ? `<select class="inp" data-act="filter" data-k="merke" aria-label="Merke"><option value="">Alle merke</option>${[['ukurant', 'Ukurante'], ['ny', 'Ikkje i varelista'], ['estimert', 'Anslått pris'], ['merknad', 'Med merknad']].map(([v, t]) => `<option value="${v}" ${merke === v ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}
    ${aktiv ? '<button class="knapp lite lenkje" data-act="filter-nullstill">Nullstill filter</button>' : ''}
  </div>`;
}
const FILTER = {
  filter: el => { const p = {[el.dataset.k]: el.dataset.v ?? el.value}; if (el.dataset.k === 'merke'){ p.ukurant = ''; p.ny = ''; } settQ(p); },
  'filter-nullstill': () => settQ({s: '', sek: '', gr: '', tell: '', ein: '', pris: '', merke: '', ukurant: '', ny: '', sletta: ''})
};

export const varer = {
  tittel: 'Alle varer',
  render(R, r){
    const q = r.q, ls = filtrerLinjer(R, q), perVare = q.get('vis') === 'vare';
    const sumK = ls.reduce((a, l) => a + l._k, 0), utan = ls.filter(l => !l._har).length;
    const eks = `<button class="knapp lite" data-act="eksport-varer" data-f="xlsx">${ik('last')}Excel</button><button class="knapp lite" data-act="eksport-varer" data-f="csv">CSV</button>`;
    const info = `<span class="rad" style="gap:14px"><span><b>${heil(ls.length)}</b> linjer${perVare ? ` · <b>${heil(perVareFra(ls).length)}</b> varer` : ''}</span><span><b>${krR(sumK)} kr</b></span>${utan ? `<span class="or-t">${heil(utan)} utan pris</span>` : ''}</span>`;
    const ekstra = `${q.get('sletta') ? '<button class="knapp lite" data-act="filter" data-k="sletta" data-v="">Skjul sletta</button>' : '<button class="knapp lite" data-act="filter" data-k="sletta" data-v="1">Vis sletta</button>'}${eks}`;
    const innhald = perVare
      ? tabell({id: 'varer-v', kol: vareKol(R), rader: perVareFra(ls), nokkel: v => v.gk, valbar: !R.last, std: {sort: 'kost', dir: -1}, info, ekstra,
          masse: R.last ? '' : `<button class="knapp lite" data-act="masse-pris" data-tab="varer-v">Set pris</button><button class="knapp lite" data-act="masse-gruppe" data-tab="varer-v">Varegruppe</button><button class="knapp lite" data-act="masse-slett-vare" data-tab="varer-v">${ik('slett')}Slett</button>`,
          sum: {kost: sumKr(v => v.kost), n: rs => heil(rs.reduce((a, x) => a + x.n, 0))}, tom: 'Ingen varer passar filteret'})
      : linjeTabell('varer-l', ls, R, {info, ekstra});
    return `${filterBar(R, q)}${innhald}`;
  },
  act: {...FILTER, ...MASSE,
    'eksport-varer': async el => {
      const R = S.R, r = (await import('../main.js')).rute(), ls = filtrerLinjer(R, r.q);
      const rader = r.q.get('vis') === 'vare'
        ? perVareFra(ls).sort((a, b) => natCmp(a.namn, b.namn)).map(v => ({Vare: v.namn, Varenr: v.varenr, Varegruppe: v.gruppe, Mengd: v.antal, Eining: einV(v.eining), Linjer: v.n, Seksjonar: [...v.sek].sort(natCmp).join(', '), 'Innkjøpspris eks. mva': v.har ? v.ip : null, Kostverdi: Math.round(v.kost * 100) / 100, 'Manglar pris': v.har ? '' : 'Ja'}))
        : ls.sort((a, b) => natCmp(a.sek, b.sek) || natCmp(a.namn, b.namn)).map(l => linjeRad(l, R));
      const namn = `Varer_${S.telling}_${new Date().toISOString().slice(0, 10)}`;
      if (el.dataset.f === 'csv') csv(namn, rader); else await excel(namn, [{namn: 'Varer', rader}]);
      toast(`Eksporterte ${heil(rader.length)} rader`);
    }},
  tast: celleTast
};

/* ---------- varer utan pris: arbeidsflate med tastaturflyt ---------- */
export const utanpris = {
  tittel: 'Varer utan pris',
  render(R, r){
    const q = r.q, ls = filtrerLinjer(R, q).filter(l => !l._har);
    const sort = q.get('sort') || 'mengd';
    const vs = perVareFra(ls).sort((a, b) => sort === 'namn' ? natCmp(a.namn, b.namn) : sort === 'gruppe' ? natCmp(a.gruppe, b.gruppe) || natCmp(a.namn, b.namn) : sort === 'sek' ? natCmp([...a.sek].sort(natCmp)[0], [...b.sek].sort(natCmp)[0]) : b.antal - a.antal);
    const alle = Object.values(R.perVare).filter(v => !v.har);
    if (!alle.length) return `${kort('', tom(`Alle varer har innkjøpspris. ${OKT.n ? `Du la inn ${OKT.n} prisar (${krR(OKT.kr)} kr) i denne økta.` : ''}`))}`;
    const rad = v => { const it = v.key ? R.cat[v.key] : null, id = 'up-' + v.gk.replace(/[^\w-]/g, '_');
      const hint = [it && it.pris ? `utsal ${kr(it.pris)} kr inkl. mva` : '', it && it.listepris ? `liste ${kr(it.listepris)} kr` : '', it && it.kjelde && !it.manuell ? it.kjelde : '', !it ? 'ikkje i varelista' : it.manuell ? 'lagt til under teljinga' : ''].filter(Boolean).join(' · ');
      return `<div class="prisrad"><div class="pr-n"><button class="knapp lenkje" style="padding:0;min-height:0;font-weight:600;max-width:100%;overflow:hidden;text-overflow:ellipsis" data-act="vare" data-gk="${esc(v.gk)}">${esc(v.namn)}</button><span>${esc([v.varenr, v.gruppe, [...v.sek].sort(natCmp).join(', ')].filter(Boolean).join(' · '))}${hint ? ` · ${esc(hint)}` : ''}</span></div>
        <div class="pr-m num">${qty(v.antal)} ${esc(einT(v.eining))}</div>
        <input class="cell-red" id="${id}" data-act="pris-celle" data-gk="${esc(v.gk)}" data-antal="${v.antal}" data-ut="${id}-v" inputmode="decimal" autocomplete="off" placeholder="kr per ${esc(einT(v.eining))}" aria-label="Innkjøpspris for ${esc(v.namn)}" ${R.last ? 'disabled' : ''}>
        <div class="pr-v" id="${id}-v"></div></div>`; };
    return `<div class="nt-rad n3">
        ${nokkeltal({id: 'kpi-utan', tal: heil(alle.length), tekst: 'Varer utan pris', sub: `${heil(R.tot.utanPrisLinjer)} linjer`, farge: 'or', ikon: 'utanpris'})}
        ${nokkeltal({id: 'kpi-kost', tal: krR(R.tot.kost), eining: 'kr', tekst: 'Kostverdi no', sub: 'varer utan pris tel 0 kr', ikon: 'okonomi'})}
        ${nokkeltal({id: 'kpi-okt', tal: heil(OKT.n), tekst: 'Lagt inn no', sub: OKT.n ? `+${krR(OKT.kr)} kr på totalen` : 'i denne økta', farge: OKT.n ? 'gron' : '', ikon: 'sjekk'})}
      </div>
      ${kort('', `<p class="muted liten" style="margin-top:0">Skriv innkjøpspris eks. mva per eining og trykk <b>Enter</b> – prisen blir lagra og du hoppar til neste vare. Pil opp/ned flyttar mellom felta. 0 kr tel som manglande pris. Prisen blir lagra i varelista, så han gjeld alle linjer av vara.</p>
        ${filterBar(R, q, {vis: false, tell: false, ein: false, pris: false})}
        <div class="rad" style="margin-bottom:6px"><span class="muted liten">${heil(vs.length)} varer i lista</span><span class="flex"></span><div class="seg" role="group" aria-label="Sortering">${[['mengd', 'Mengd'], ['namn', 'Namn'], ['gruppe', 'Gruppe'], ['sek', 'Seksjon']].map(([k, t]) => `<button data-act="filter" data-k="sort" data-v="${k}" aria-pressed="${sort === k}">${t}</button>`).join('')}</div></div>
        <div>${vs.length ? vs.slice(0, 300).map(rad).join('') : tom('Ingen varer utan pris passar filteret.')}</div>${vs.length > 300 ? `<p class="muted liten">Viser dei 300 første. Bruk filteret for å sjå resten.</p>` : ''}`)}`;
  },
  act: {...FILTER},
  tast: celleTast
};
