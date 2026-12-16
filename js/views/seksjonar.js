/* Seksjonar og Teljarar – oversikt og detaljsider */
import {S, lagreMeta, lagreDash, hent, minNamn} from '../store.js';
import {ik, kort, tabell, tom, statusMerke, nokkeltal, hstolpar, dialog, toast, avatar, meter, einingTekst, STATUS} from '../ui.js';
import {esc, kr, krR, heil, qty, einT, natCmp, datoKl, sidan, klokke, pst, nowISO} from '../util.js';
import {linjeTabell, MASSE} from './varer.js';
import {sekLenkje, celleTast} from './felles.js';
import {hendingRad} from './oversikt.js';
import {settQ, teikn} from '../main.js';

const FARGE_FILTER = [['', 'Alle'], ['gra', 'Ikkje starta'], ['bla', 'Pågår'], ['gron', 'Ferdig'], ['oransje', 'Krev oppfølging'], ['raud', 'Feil']];
const stTekst = (R, id) => { const st = R.status[id]; const s = R.stSek(id); return s === 'ferdig' ? (st && st.godkjent ? 'Godkjend' : 'Ferdig') : s === 'pab' ? 'Pågår' : 'Ikkje starta'; };

function flis(s, R){
  const ps = R.perSek[s.id] || {n: 0, kost: 0}, f = R.fargeSek(s.id), st = R.status[s.id], x = R.sekAvvik[s.id];
  return `<a class="flis f-${f}" href="#/seksjonar/${encodeURIComponent(s.id)}"><span class="fl-hd"><span class="kode">${esc(s.id)}</span><span class="fl-n">${esc(s.namn)}</span></span>
    <span class="fl-v">${ps.n ? krR(ps.kost) + ' kr' : '–'}</span>
    <span class="fl-sub">${ps.n ? `${heil(ps.n)} linjer` : 'Ingen linjer'}${ps.utanPris ? ` · <span class="or-t">${ps.utanPris} utan pris</span>` : ''}</span>
    <span class="fl-sub">${statusMerke(f, f === 'raud' ? `${x.feil} feil` : f === 'oransje' ? `${x.folg} avvik` : stTekst(R, s.id))}${st && st.godkjent && st.ferdig ? ' ✓' : ''}</span></a>`;
}

/* ---------- statushandlingar (skriv _meta__dashbord.json) ---------- */
async function setStatus(id, lag, loggTekst, type, grunn){
  await hent();
  const R = S.R; if (R.last) throw new Error('Teljinga er låst – opne ho først');
  const gml = R.status[id] || null, no = nowISO();
  const ny = lag(gml, no); if (!ny) return false;
  await lagreMeta(f => { f.status[id] = {...ny, updatedAt: no}; }, `${loggTekst} ${id}`);
  await lagreDash(() => {}, `logg ${type} ${id}`, {type, tekst: `${loggTekst} ${id}${grunn ? ': ' + grunn : ''}`, sek: id, ref: type === 'godkjent' ? no : (ny.tid || no)});
  return true;
}
export const SEK_ACT = {
  'sek-ferdig': async el => {
    const id = el.dataset.id, R = S.R, ps = R.perSek[id];
    if (!await dialog({tittel: `Merke ${id} som ferdig?`, tekst: `${ps && ps.n ? `${heil(ps.n)} linjer, ${krR(ps.kost)} kr.` : '<b>Seksjonen har ingen linjer.</b> Merk han ferdig berre om han er tom.'} Teljarane kan ikkje legge til fleire linjer før seksjonen blir opna att.`, ok: 'Merk ferdig'})) return;
    if (await setStatus(id, (g, no) => ({ferdig: true, av: minNamn(), tid: no}), 'merka ferdig', 'ferdig')){ toast(`${id} er merka ferdig`); teikn(); }
  },
  'sek-godkjenn': async el => {
    const id = el.dataset.id, R = S.R, x = R.sekAvvik[id];
    if (!R.status[id] || !R.status[id].ferdig) return toast('Seksjonen må vere merka ferdig før han kan godkjennast', true);
    if (!await dialog({tittel: `Godkjenne ${id}?`, tekst: `${x && (x.feil || x.folg) ? `<b class="raud-t">Seksjonen har ${x.feil ? x.feil + ' feil' : ''}${x.feil && x.folg ? ' og ' : ''}${x.folg ? x.folg + ' opne avvik' : ''}.</b> Du kan godkjenne likevel, men sjå helst på dei først.<br><br>` : ''}Godkjende seksjonar kan berre opnast att av administrator, og opninga blir logga.`, ok: 'Godkjenn', fare: !!(x && x.feil)})) return;
    if (await setStatus(id, (g, no) => ({...g, godkjent: true, godkjentAv: minNamn(), godkjentTid: no}), 'godkjende', 'godkjent')){ toast(`${id} er godkjend`); teikn(); }
  },
  'sek-opne': async el => {
    const id = el.dataset.id, st = S.R.status[id];
    const v = await dialog({tittel: `Opne ${id} att?`, tekst: `${st && st.godkjent ? `Seksjonen vart godkjend av ${esc(st.godkjentAv || '')} ${esc(datoKl(st.godkjentTid))}. ` : ''}Teljarane kan då legge til og endre linjer att. Opninga blir logga med grunnen.`, ok: 'Opne att', fare: true, felt: [{k: 'g', t: 'Grunn (påkravd)', v: ''}]});
    if (!v) return; if (!v.g.trim()) return toast('Skriv ein grunn – han blir logga', true);
    if (await setStatus(id, (g, no) => ({ferdig: false, av: minNamn(), opnaAv: minNamn(), tid: no, grunn: v.g.trim()}), 'opna', 'opna', v.g.trim())){ toast(`${id} er opna att`); teikn(); }
  },
  'sek-godkjenn-alle': async () => {
    const R = S.R, kand = R.sek.filter(s => R.status[s.id] && R.status[s.id].ferdig && !R.status[s.id].godkjent && !R.sekAvvik[s.id]);
    if (!kand.length) return toast('Ingen ferdige seksjonar utan avvik ventar på godkjenning');
    if (!await dialog({tittel: `Godkjenne ${kand.length} seksjonar?`, tekst: `Desse er merka ferdige og har ingen opne avvik:<br>${kand.map(s => esc(s.id)).join(', ')}`, ok: 'Godkjenn alle'})) return;
    await hent();
    const no = nowISO();
    await lagreMeta(f => { kand.forEach(s => { const g = S.R.status[s.id]; if (g && g.ferdig) f.status[s.id] = {...g, godkjent: true, godkjentAv: minNamn(), godkjentTid: no, updatedAt: no}; }); }, `godkjende ${kand.length} seksjonar`);
    await lagreDash(d => {}, 'logg godkjenning', {type: 'kontroll', tekst: `godkjende ${kand.length} seksjonar: ${kand.map(s => s.id).join(', ')}`});
    toast(`${kand.length} seksjonar godkjende`); teikn();
  }
};

export const seksjonar = {
  tittel: 'Seksjonar',
  render(R, r){
    const q = r.q, farge = q.get('farge') || '', st = q.get('status') || '', s = (q.get('s') || '').toLowerCase(), hall = q.get('hall') || '', vis = q.get('vis') || 'flis';
    let liste = R.sek.filter(x => (!farge || R.fargeSek(x.id) === farge || (farge === 'oransje' && R.fargeSek(x.id) === 'raud')) && (!hall || x.omr === hall) && (!s || `${x.id} ${x.namn} ${x.stad}`.toLowerCase().includes(s)));
    if (st === 'ikkje-ferdig') liste = liste.filter(x => R.stSek(x.id) !== 'ferdig');
    else if (st) liste = liste.filter(x => R.stSek(x.id) === st);
    const tel = f => R.sek.filter(x => R.fargeSek(x.id) === f).length;
    const ventarGodkj = R.sek.filter(x => R.status[x.id] && R.status[x.id].ferdig && !R.status[x.id].godkjent).length;
    const halls = [...new Set(liste.map(x => x.omr))];
    const flisar = halls.map(h => { const ls = liste.filter(x => x.omr === h); const o = R.omr.find(o => o.id === h); return `<div class="hall-tittel">${esc(o ? o.namn : ls[0].hall)}</div><div class="flisar">${ls.map(x => flis(x, R)).join('')}</div>`; }).join('');
    const tab = tabell({id: 'sek-tab', nokkel: x => x.id, rader: liste, std: {sort: 'id'}, kol: [
      {k: 'id', t: 'Seksjon', fast: true, v: x => x.id, vis: x => `${sekLenkje(x.id, R)} ${esc(x.namn)}`},
      {k: 'hall', t: 'Område', v: x => x.hall},
      {k: 'st', t: 'Status', v: x => ['raud', 'oransje', 'bla', 'gra', 'gron'].indexOf(R.fargeSek(x.id)), vis: x => statusMerke(R.fargeSek(x.id), ['raud', 'oransje'].includes(R.fargeSek(x.id)) ? null : stTekst(R, x.id))},
      {k: 'n', t: 'Linjer', num: true, v: x => (R.perSek[x.id] || {}).n || 0},
      {k: 'up', t: 'Utan pris', num: true, v: x => (R.perSek[x.id] || {}).utanPris || 0},
      {k: 'kost', t: 'Kostverdi', num: true, v: x => (R.perSek[x.id] || {}).kost || 0, vis: x => krR((R.perSek[x.id] || {}).kost) + ' kr'},
      {k: 'tell', t: 'Teljarar', v: x => Object.keys((R.perSek[x.id] || {}).tellarar || {}).join(', ')},
      {k: 'sist', t: 'Sist', v: x => (R.perSek[x.id] || {}).sist || 0, vis: x => (R.perSek[x.id] || {}).sist ? `<span class="liten">${esc(sidan(R.perSek[x.id].sist, R.naa))}</span>` : '–'}
    ], sum: {kost: rs => krR(rs.reduce((a, x) => a + ((R.perSek[x.id] || {}).kost || 0), 0)) + ' kr', n: rs => heil(rs.reduce((a, x) => a + ((R.perSek[x.id] || {}).n || 0), 0))}});
    return `<div class="nt-rad n5">${[['gra', 'Ikkje starta'], ['bla', 'Pågår'], ['gron', 'Ferdig'], ['oransje', 'Krev oppfølging'], ['raud', 'Feil']].map(([f, t]) => `<a class="nt" href="#/seksjonar?farge=${f}"><span class="nt-tal">${tel(f)}</span><span class="nt-tekst">${statusMerke(f, t)}</span></a>`).join('')}</div>
      <div class="filter"><div class="sokfelt">${ik('sok')}<input class="inp" id="sok-sek" data-q="s" value="${esc(q.get('s') || '')}" placeholder="Søk seksjon" autocomplete="off" aria-label="Søk seksjon"></div>
        <select class="inp" data-act="filter" data-k="farge" aria-label="Status">${FARGE_FILTER.map(([v, t]) => `<option value="${v}" ${farge === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select class="inp" data-act="filter" data-k="hall" aria-label="Område"><option value="">Alle område</option>${R.omr.map(o => `<option value="${esc(o.id)}" ${hall === o.id ? 'selected' : ''}>${esc(o.namn)}</option>`).join('')}</select>
        ${st || farge || hall || s ? '<button class="knapp lite lenkje" data-act="filter-nullstill">Nullstill</button>' : ''}
        <span class="flex"></span>
        ${ventarGodkj && !R.last ? `<button class="knapp lite" data-act="sek-godkjenn-alle">${ik('sjekk')}Godkjenn ferdige (${ventarGodkj})</button>` : ''}
        <div class="seg" role="group" aria-label="Vising"><button data-act="filter" data-k="vis" data-v="" aria-pressed="${vis !== 'tab'}">Fliser</button><button data-act="filter" data-k="vis" data-v="tab" aria-pressed="${vis === 'tab'}">Tabell</button></div></div>
      ${liste.length ? (vis === 'tab' ? tab : flisar) : tom('Ingen seksjonar passar filteret.', 'info')}`;
  },
  act: {...SEK_ACT, filter: el => settQ({[el.dataset.k]: el.dataset.v ?? el.value, ...(el.dataset.k === 'farge' ? {status: ''} : {})}), 'filter-nullstill': () => settQ({s: '', farge: '', hall: '', status: ''})}
};

export const seksjon = {
  tittel: (R, r) => { const s = R.sekBy[r.id]; return s ? `${esc(s.id)} ${esc(s.namn)}` : 'Ukjend seksjon'; },
  sti: () => '<a href="#/seksjonar">Seksjonar</a>',
  render(R, r){
    const s = R.sekBy[r.id]; if (!s) return kort('', tom(`Fann ikkje seksjonen «${esc(r.id)}».`, 'info'));
    const ps = R.perSek[s.id] || {n: 0, kost: 0, varer: new Set(), ein: {}, utanPris: 0, tellarar: {}}, st = R.status[s.id], f = R.fargeSek(s.id);
    const ls = R.akt.filter(l => l.sek === s.id);
    const av = R.opne.filter(a => (a.sek || []).includes(s.id));
    const h = R.hendingar().filter(x => x.sek === s.id && x.type !== 'synk').slice(0, 30);
    const knappar = R.last ? '' : (st && st.ferdig
      ? `${st.godkjent ? '' : `<button class="knapp ok" data-act="sek-godkjenn" data-id="${esc(s.id)}">${ik('sjekk')}Godkjenn</button>`}<button class="knapp" data-act="sek-opne" data-id="${esc(s.id)}">Opne att</button>`
      : `<button class="knapp pri" data-act="sek-ferdig" data-id="${esc(s.id)}">${ik('sjekk')}Merk ferdig</button>`);
    const statusTekst = st && st.ferdig ? `Ferdig ${esc(datoKl(st.tid))} av ${esc(st.av || '')}${st.godkjent ? ` · godkjend av ${esc(st.godkjentAv || '')} ${esc(datoKl(st.godkjentTid))}` : ''}` : st && st.opnaAv ? `Opna att av ${esc(st.opnaAv)} ${esc(datoKl(st.tid))}${st.grunn ? `: «${esc(st.grunn)}»` : ''}` : ps.n ? `Påbyrja ${esc(datoKl(ps.forste))}` : 'Ingen har talt her enno';
    return `<div class="rad" style="margin-bottom:14px">${statusMerke(f, ['raud', 'oransje'].includes(f) ? null : stTekst(R, s.id))}<span class="muted">${statusTekst}</span><span class="flex"></span>${knappar}</div>
      <div class="nt-rad n5">
        ${nokkeltal({tal: krR(ps.kost), eining: 'kr', tekst: 'Kostverdi', ikon: 'okonomi', farge: 'acc'})}
        ${nokkeltal({tal: heil(ps.n), tekst: 'Linjer', sub: `${heil(ps.varer.size)} ulike varer`, ikon: 'varer', farge: 'bla'})}
        ${nokkeltal({tal: heil(ps.utanPris), tekst: 'Utan pris', lenkje: `#/utanpris?sek=${encodeURIComponent(s.id)}`, farge: ps.utanPris ? 'or' : '', ikon: 'utanpris'})}
        ${nokkeltal({tal: heil(av.length), tekst: 'Opne avvik', lenkje: `#/avvik?sek=${encodeURIComponent(s.id)}`, farge: av.some(a => a.alvor === 'feil') ? 'raud' : av.length ? 'or' : '', ikon: 'avvik'})}
        ${nokkeltal({tal: heil(Object.keys(ps.tellarar).length), tekst: 'Teljarar', sub: Object.keys(ps.tellarar).join(', ') || '–', ikon: 'teljarar'})}
      </div>
      <div class="grid g-hoved"><div>${kort('Talde varer', linjeTabell('sek-l', ls, R, {utanSek: true, sort: 'namn', dir: 1, tom: 'Ingen linjer i denne seksjonen'}), {sub: `${s.stad || s.hall}${s.type ? ' · ' + s.type : ''} · ${einingTekst(ps.ein)}`})}</div>
      <div>${av.length ? kort('Avvik', `<ul class="liste">${av.map(a => `<li class="li"><span class="logg-ikon ${a.alvor === 'feil' ? 'sletta' : 'endra'}">!</span><div class="hm"><b>${esc(a.tittel)}</b><div class="muted">${esc(a.tekst)}</div></div></li>`).join('')}</ul>`, {verktoy: `<a class="knapp lite" href="#/avvik?sek=${encodeURIComponent(s.id)}">Behandle</a>`}) : ''}
        ${kort('Historikk', h.length ? `<ul class="liste">${h.map(x => hendingRad(x, R)).join('')}</ul>` : tom('Ingenting enno.', 'info'))}</div></div>`;
  },
  act: {...SEK_ACT, ...MASSE},
  tast: celleTast
};

export const teljarar = {
  tittel: 'Teljarar',
  render(R){
    const grense = R.naa - 20 * 60000, ts = Object.values(R.perTell);
    if (!ts.length) return kort('', tom('Ingen har talt enno.', 'info'));
    const tempo = t => { const timar = Math.max(0.25, (Math.min(t.sist, R.naa) - t.forste) / 3600000); return t.n / timar; };
    return `${kort('', tabell({id: 'tell-tab', nokkel: t => t.namn, rader: ts, std: {sort: 'sist', dir: -1}, kol: [
      {k: 'namn', t: 'Namn', fast: true, v: t => t.namn, vis: t => `<a href="#/teljarar/${encodeURIComponent(t.namn)}" class="rad" style="gap:10px;color:var(--txt);font-weight:600">${avatar(t.namn, t.sist > grense)}${esc(t.namn)}</a>`},
      {k: 'st', t: 'Status', v: t => t.sist > grense ? 1 : 0, vis: t => t.sist > grense ? statusMerke('gron', 'Tel no') : `<span class="muted liten">Sist ${esc(sidan(t.sist, R.naa))}</span>`},
      {k: 'n', t: 'Linjer', num: true, v: t => t.n},
      {k: 'varer', t: 'Varer', num: true, v: t => t.varer.size},
      {k: 'sek', t: 'Seksjonar', num: true, v: t => Object.keys(t.sek).length},
      {k: 'kost', t: 'Kostverdi', num: true, v: t => t.kost, vis: t => krR(t.kost) + ' kr'},
      {k: 'tempo', t: 'Linjer per time', num: true, v: tempo, vis: t => heil(tempo(t))},
      {k: 'forste', t: 'Første', v: t => t.forste, vis: t => `<span class="liten">${esc(datoKl(t.forste))}</span>`},
      {k: 'sist', t: 'Sist', v: t => t.sist, vis: t => `<span class="liten">${esc(datoKl(t.sist))}</span>`}
    ], sum: {n: rs => heil(rs.reduce((a, t) => a + t.n, 0)), kost: rs => krR(rs.reduce((a, t) => a + t.kost, 0)) + ' kr'}}))}`;
  }
};

export const teljar = {
  tittel: (R, r) => esc(r.id),
  sti: () => '<a href="#/teljarar">Teljarar</a>',
  render(R, r){
    const t = R.perTell[r.id]; if (!t) return kort('', tom(`Fann ingen linjer frå «${esc(r.id)}».`, 'info'));
    const ls = R.akt.filter(l => (l.tellar || 'Ukjend') === t.namn);
    const h = R.hendingar().filter(x => x.av === t.namn && x.type !== 'synk').slice(0, 30);
    const sek = Object.entries(t.sek).sort((a, b) => b[1] - a[1]).map(([id]) => ({id, namn: R.sekBy[id] ? R.sekBy[id].namn : id, n: ls.filter(l => l.sek === id).length, kost: ls.filter(l => l.sek === id).reduce((a, l) => a + l._k, 0)}));
    const aktiv = t.sist > R.naa - 20 * 60000;
    return `<div class="rad" style="margin-bottom:14px">${avatar(t.namn, aktiv)}${aktiv ? statusMerke('gron', 'Tel no') : `<span class="muted">Sist aktiv ${esc(sidan(t.sist, R.naa))}</span>`}<span class="muted">· i ${esc(t.sistSek || '–')}, siste vare ${esc(t.sistVare || '–')}</span></div>
      <div class="nt-rad">
        ${nokkeltal({tal: heil(t.n), tekst: 'Linjer', sub: `${heil(t.varer.size)} ulike varer`, farge: 'bla', ikon: 'varer'})}
        ${nokkeltal({tal: krR(t.kost), eining: 'kr', tekst: 'Kostverdi', farge: 'acc', ikon: 'okonomi'})}
        ${nokkeltal({tal: heil(sek.length), tekst: 'Seksjonar', ikon: 'seksjonar'})}
        ${nokkeltal({tal: klokke(t.forste), tekst: 'Første registrering', sub: datoKl(t.forste)})}
      </div>
      <div class="grid g-hoved"><div>${kort('Linjer', linjeTabell('tell-l', ls, R, {utanTell: true}))}</div>
      <div>${kort('Seksjonar', hstolpar(sek, {verdi: x => x.n, tekst: x => `${x.id} ${x.namn}`, under: x => `${krR(x.kost)} kr`, lenkje: x => `#/seksjonar/${encodeURIComponent(x.id)}`, fmt: v => `${heil(v)} linjer`}))}
        ${kort('Historikk', h.length ? `<ul class="liste">${h.map(x => hendingRad(x, R)).join('')}</ul>` : tom('Ingenting enno.', 'info'))}</div></div>`;
  },
  act: {...MASSE},
  tast: celleTast
};
