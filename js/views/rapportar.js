/* Rapportar – Excel, CSV og PDF (utskrift) frå same datagrunnlag som skjermen */
import {S} from '../store.js';
import {ik, kort, toast, excel, csv, skrivUt} from '../ui.js';
import {esc, kr, krR, heil, qty, einT, natCmp, datoKl, datoLang, pst} from '../util.js';
import {linjeRad} from '../data.js';
import {verdiGrunnlag} from './oversikt.js';
import {mvaFordeling} from './okonomi.js';
import {einV} from './felles.js';

const r2 = x => Math.round((x || 0) * 100) / 100;
const sekRad = (R, s) => { const ps = R.perSek[s.id] || {n: 0, kost: 0, utanPris: 0, tellarar: {}}, st = R.status[s.id];
  return {Seksjon: s.id, Namn: s.namn, Område: s.hall, Status: R.stSek(s.id) === 'ferdig' ? 'Ferdig' : R.stSek(s.id) === 'pab' ? 'Pågår' : 'Ikkje starta', Godkjend: st && st.godkjent ? `${st.godkjentAv || ''} ${datoKl(st.godkjentTid)}` : '', Linjer: ps.n, 'Utan pris': ps.utanPris, Kostverdi: r2(ps.kost), Teljarar: Object.keys(ps.tellarar).join(', '), 'Opne avvik': (R.sekAvvik[s.id] ? R.sekAvvik[s.id].feil + R.sekAvvik[s.id].folg : 0)}; };
const vareRad = v => ({Vare: v.namn, Varenr: v.ls[0].varenr || '', Varegruppe: v.gruppe, Mengd: r2(v.antal), Eining: einV(v.eining), Linjer: v.ls.length, Seksjonar: [...v.sek].sort(natCmp).join(', '), 'Innkjøpspris eks. mva': v.har ? v.ip : null, Kostverdi: r2(v.kost), 'Manglar pris': v.har ? '' : 'Ja', 'Anslått pris': v.est ? 'Ja' : ''});
const samandrag = R => [
  ['Varetelling', S.telling], ['Status', R.last ? `Godkjend og låst ${datoKl(R.avslutta.tid)} av ${R.avslutta.av}` : 'Utkast – ikkje låst'], ['Laga', new Date().toLocaleString('nb-NO')],
  ['Kostverdi eks. mva', r2(R.tot.kost)], ['Linjer', R.tot.linjer], ['Ulike varer', R.tot.varer], ['Varer utan pris', R.tot.utanPrisVarer], ['Linjer utan pris', R.tot.utanPrisLinjer],
  ['Ukurante linjer', R.tot.ukurN], ['Ukurant kostverdi', R.tot.ukurKost], ['Seksjonar ferdige', `${R.framdrift.ferdig} av ${R.framdrift.tal}`], ['Seksjonar godkjende', `${R.framdrift.godkjende} av ${R.framdrift.tal}`], ['Opne avvik', R.opne.filter(a => a.type !== 'pris').length], ['Verdigrunnlag', verdiGrunnlag(R)]];

export const RAPPORTAR = [
  {id: 'full', t: 'Full varetelling', sub: 'Alle linjer per seksjon med samandrag, per vare og per seksjon. Dette er grunnlaget til revisor og rekneskap.', sign: true,
    ark: R => [{namn: 'Samandrag', aoa: samandrag(R)}, {namn: 'Linjer', rader: [...R.akt].sort((a, b) => natCmp(a.sek, b.sek) || natCmp(a.namn, b.namn)).map(l => linjeRad(l, R))}, {namn: 'Per vare', rader: Object.values(R.perVare).sort((a, b) => natCmp(a.namn, b.namn)).map(vareRad)}, {namn: 'Per seksjon', rader: R.sek.map(s => sekRad(R, s))}],
    pdf: R => ({grupper: R.sek.filter(s => (R.perSek[s.id] || {}).n).map(s => ({tittel: `${s.id} ${s.namn}`, rader: R.akt.filter(l => l.sek === s.id).sort((a, b) => natCmp(a.namn, b.namn)).map(l => linjeRad(l, R))})), kol: ['Vare', 'Varenr', 'Mengd', 'Eining', 'Innkjøpspris eks. mva', 'Kostverdi', 'Tellar'], sum: 'Kostverdi'})},
  {id: 'okonomi', t: 'Økonomisk rapport', sub: 'Kostverdi per varegruppe, område, seksjon og mva-sats, og dei mest verdifulle varene.', sign: true,
    ark: R => [{namn: 'Samandrag', aoa: samandrag(R)},
      {namn: 'Per varegruppe', rader: Object.values(R.perGruppe).sort((a, b) => b.kost - a.kost).map(g => ({Varegruppe: g.namn, Linjer: g.n, Varer: g.varer.size, 'Utan pris': g.utanPris, Kostverdi: r2(g.kost), 'Del %': R.tot.kost ? r2(g.kost / R.tot.kost * 100) : 0}))},
      {namn: 'Per område', rader: Object.values(R.perHall).sort((a, b) => b.kost - a.kost).map(h => ({Område: h.namn, Linjer: h.n, Kostverdi: r2(h.kost)}))},
      {namn: 'Per mva-sats', rader: mvaFordeling(R).map(m => ({'Mva %': m.sats, Linjer: m.n, 'Kostverdi eks. mva': r2(m.kost), 'Inkl. mva': r2(m.kost * (1 + m.sats / 100))}))},
      {namn: 'Per seksjon', rader: R.sek.map(s => sekRad(R, s)).filter(x => x.Linjer)},
      {namn: 'Topp 100 varer', rader: Object.values(R.perVare).sort((a, b) => b.kost - a.kost).slice(0, 100).map(vareRad)}]},
  {id: 'seksjon', t: 'Per seksjon', sub: 'Status, godkjenning, linjer, kostverdi og teljarar for kvar seksjon.',
    ark: R => [{namn: 'Seksjonar', rader: R.sek.map(s => sekRad(R, s))}]},
  {id: 'teljar', t: 'Per teljar', sub: 'Kven har talt kva: linjer, varer, seksjonar og kostverdi per person.',
    ark: R => [{namn: 'Teljarar', rader: Object.values(R.perTell).sort((a, b) => natCmp(a.namn, b.namn)).map(t => ({Namn: t.namn, Linjer: t.n, Varer: t.varer.size, Seksjonar: Object.keys(t.sek).sort(natCmp).join(', '), Kostverdi: r2(t.kost), 'Første': datoKl(t.forste), Sist: datoKl(t.sist)}))},
      ...Object.values(R.perTell).sort((a, b) => natCmp(a.namn, b.namn)).map(t => ({namn: t.namn.slice(0, 28), rader: R.akt.filter(l => (l.tellar || 'Ukjend') === t.namn).sort((a, b) => a._t - b._t).map(l => linjeRad(l, R))}))]},
  {id: 'gruppe', t: 'Per varegruppe', sub: 'Varene gruppert etter varegruppe med sum per gruppe.',
    ark: R => [{namn: 'Varegrupper', rader: Object.values(R.perGruppe).sort((a, b) => natCmp(a.namn, b.namn)).map(g => ({Varegruppe: g.namn, Linjer: g.n, Varer: g.varer.size, 'Utan pris': g.utanPris, Kostverdi: r2(g.kost)}))},
      {namn: 'Varer', rader: Object.values(R.perVare).sort((a, b) => natCmp(a.gruppe, b.gruppe) || natCmp(a.namn, b.namn)).map(vareRad)}],
    pdf: R => ({grupper: Object.values(R.perGruppe).sort((a, b) => natCmp(a.namn, b.namn)).map(g => ({tittel: g.namn, rader: Object.values(R.perVare).filter(v => v.gruppe === g.namn).sort((a, b) => natCmp(a.namn, b.namn)).map(vareRad)})), kol: ['Vare', 'Varenr', 'Mengd', 'Eining', 'Innkjøpspris eks. mva', 'Kostverdi', 'Seksjonar'], sum: 'Kostverdi'})},
  {id: 'utanpris', t: 'Varer utan pris', sub: 'Alle varer som manglar innkjøpspris (0 kr tel som manglande), med mengd og kvar dei står.',
    ark: R => [{namn: 'Utan pris', rader: Object.values(R.perVare).filter(v => !v.har).sort((a, b) => natCmp(a.namn, b.namn)).map(v => { const it = v.key ? R.cat[v.key] : null; return {...vareRad(v), Kjelde: it ? (it.manuell ? 'Lagt til under teljinga' : it.kjelde || 'Varelista') : 'Ikkje i varelista', 'Innkjøpspris eks. mva': ''}; })}]},
  {id: 'avvik', t: 'Avvik', sub: 'Opne og kontrollerte avvik med kven som kontrollerte og når.',
    ark: R => [{namn: 'Avvik', rader: R.avvik.filter(a => a.alvor !== 'info').map(a => ({Status: a.ok ? 'Kontrollert' : 'Open', Alvor: a.alvor === 'feil' ? 'Feil' : 'Oppfølging', Type: a.tittel, Detalj: a.tekst, Seksjonar: (a.sek || []).join(', '), 'Kontrollert av': a.ok ? a.ok.av : '', 'Kontrollert': a.ok ? datoKl(a.ok.tid) : '', Notat: a.ok && a.ok.notat || ''}))},
      {namn: 'Fleire seksjonar (info)', rader: R.avvik.filter(a => a.alvor === 'info').map(a => ({Vare: a.tekst, Seksjonar: (a.sek || []).join(', ')}))}]},
  {id: 'logg', t: 'Endringshistorikk', sub: 'Aktivitetsloggen: nye linjer, endringar med gamal og ny verdi, slettingar, prisar, godkjenningar.',
    ark: R => [{namn: 'Historikk', rader: R.hendingar().filter(h => h.type !== 'synk').map(h => ({Tid: new Date(h.tid).toLocaleString('nb-NO'), Kven: h.av || '', Type: h.type, Hending: h.tekst, Seksjon: h.sek || '', 'Gamal verdi': h.fra ? (typeof h.fra === 'object' ? `${h.fra.antal ?? ''} ${h.fra.eining ?? ''} ${h.fra.sek ?? ''}`.trim() : h.fra) : '', 'Ny verdi': h.tilV ? `${h.tilV.antal ?? ''} ${h.tilV.eining ?? ''} ${h.tilV.sek ?? ''}`.trim() : (h.til ?? '')}))}]}
];

const fmtCelle = (k, v) => v == null || v === '' ? '' : typeof v === 'number' ? (/pris|verdi|Kost|mva\b/i.test(k) && !/%/.test(k) ? kr(v) : /Mengd/.test(k) ? qty(v) : heil(v)) : esc(v);
function pdfTabell(rader, kol, sumK){
  if (!rader.length) return '<p>Ingen rader.</p>';
  kol = kol || Object.keys(rader[0]);
  const num = k => typeof rader[0][k] === 'number' || /pris|Kostverdi|Mengd|Linjer|Varer/.test(k);
  return `<table><thead><tr>${kol.map(k => `<th class="${num(k) ? 'num' : ''}">${esc(k)}</th>`).join('')}</tr></thead><tbody>${rader.map(r => `<tr>${kol.map(k => `<td class="${num(k) ? 'num' : ''}">${fmtCelle(k, r[k])}</td>`).join('')}</tr>`).join('')}</tbody>
    ${sumK ? `<tfoot><tr>${kol.map((k, i) => `<td class="${num(k) ? 'num' : ''}">${i === 0 ? `Sum (${heil(rader.length)})` : k === sumK ? kr(rader.reduce((a, r) => a + (r[k] || 0), 0)) : ''}</td>`).join('')}</tr></tfoot>` : ''}</table>`;
}
export function pdfHTML(rap, R){
  const hovud = `<h1>${esc(rap.t)} – Tungesvik Bygg AS</h1><div class="p-meta">Varetelling ${esc(S.telling)} · ${R.last ? `Godkjend og låst ${esc(datoLang(R.avslutta.tid))} av ${esc(R.avslutta.av)}` : '<b>UTKAST – ikkje låst</b>'} · Laga ${esc(new Date().toLocaleString('nb-NO'))}</div>
    <div class="p-sum"><div>Kostverdi eks. mva<b>${kr(R.tot.kost)} kr</b></div><div>Linjer<b>${heil(R.tot.linjer)}</b></div><div>Varer<b>${heil(R.tot.varer)}</b></div><div>Utan pris<b>${heil(R.tot.utanPrisVarer)} varer</b></div></div>
    <p style="font-size:8.5pt">Verdigrunnlag: ${esc(verdiGrunnlag(R))}</p>`;
  const sign = rap.sign ? `<div class="p-sign"><div>Stad og dato</div><div>Signatur dagleg leiar</div></div>` : '';
  const p = rap.pdf ? rap.pdf(R) : null;
  const kropp = p
    ? p.grupper.map((g, i) => `<h2 ${i === 0 ? '' : ''}>${esc(g.tittel)}</h2>${pdfTabell(g.rader, p.kol, p.sum)}`).join('')
    : rap.ark(R).filter(a => a.rader).map(a => `<h2>${esc(a.namn)}</h2>${pdfTabell(a.rader, null, a.rader[0] && 'Kostverdi' in a.rader[0] ? 'Kostverdi' : null)}`).join('');
  return `${hovud}${sign}<div class="${p ? 'brot' : ''}">${kropp}</div>`;
}
export async function lagRapport(id, f){
  const R = S.R, rap = RAPPORTAR.find(x => x.id === id); if (!rap) return;
  const namn = `${rap.t.replace(/\s+/g, '_')}_${S.telling}_${R.last ? 'endeleg' : 'utkast'}_${new Date().toISOString().slice(0, 10)}`;
  if (f === 'pdf') return skrivUt(pdfHTML(rap, R));
  const ark = rap.ark(R);
  if (f === 'csv'){ const a = ark.find(x => x.rader && x.rader.length) || ark[0]; csv(namn, a.rader || a.aoa.map(([k, v]) => ({Felt: k, Verdi: v}))); }
  else await excel(namn, ark);
  toast(`${rap.t} er lasta ned`);
}

export const rapportar = {
  tittel: 'Rapportar',
  render(R){
    return `${R.last ? '' : `<div class="last-banner info">${ik('info')}<span>Teljinga er ikkje låst, så rapportane er merkte <b>utkast</b>. Lås teljinga under <a href="#/ferdig">Ferdigstilling</a> for endelege rapportar.</span></div>`}
      <div class="grid g2">${RAPPORTAR.map(r => kort(r.t, `<div class="rad"><button class="knapp pri lite" data-act="rapport" data-id="${r.id}" data-f="xlsx">${ik('last')}Excel</button><button class="knapp lite" data-act="rapport" data-id="${r.id}" data-f="pdf">${ik('skriv')}PDF</button><button class="knapp lite" data-act="rapport" data-id="${r.id}" data-f="csv">CSV</button></div>`, {sub: r.sub})).join('')}</div>
      <p class="muted liten">PDF opnar utskriftsvindauget – vel «Lagre som PDF». CSV bruker semikolon og komma som desimalteikn, så han opnar rett i norsk Excel. Alle beløp er innkjøpspris eks. mva.</p>`;
  },
  act: {rapport: el => lagRapport(el.dataset.id, el.dataset.f)}
};
