/* Aktivitetslogg */
import {S} from '../store.js';
import {ik, kort, tom, toast, excel} from '../ui.js';
import {esc, kr, qty, einT, natCmp, klokke, datoLang, ms} from '../util.js';
import {sekLenkje} from './felles.js';
import {settQ} from '../main.js';
import {RAPPORTAR} from './rapportar.js';

const TYPAR = {ny: 'Nye linjer', endra: 'Endringar', sletta: 'Slettingar', pris: 'Prisar', start: 'Start i seksjon', ferdig: 'Ferdigmeldingar', opna: 'Opna att', godkjent: 'Godkjenningar', kontroll: 'Kontroll', avslutta: 'Låsing', opna_telling: 'Opna teljing', innstilling: 'Innstillingar', synk: 'Lagringar (GitHub)'};
const IKON = {ny: '+', endra: '✎', sletta: '–', pris: 'kr', ferdig: '✓', godkjent: '✓', avslutta: '🔒', opna: '↺', opna_telling: '↺', start: '▸', synk: '⇅', kontroll: '✓', innstilling: '⚙'};
const ein = e => einT(e);
function diff(h){
  if (h.type === 'endra' && h.fra && h.tilV){
    const d = [];
    if (String(h.fra.antal) !== String(h.tilV.antal) || h.fra.eining !== h.tilV.eining) d.push(`<span class="diff">Mengd <s>${esc(qty(+h.fra.antal || 0))} ${esc(ein(h.fra.eining))}</s> → <ins>${esc(qty(+h.tilV.antal || 0))} ${esc(ein(h.tilV.eining))}</ins></span>`);
    if (h.fra.sek && h.tilV.sek && h.fra.sek !== h.tilV.sek) d.push(`<span class="diff">Seksjon <s>${esc(h.fra.sek)}</s> → <ins>${esc(h.tilV.sek)}</ins></span>`);
    if (h.fra.namn && h.tilV.namn && h.fra.namn !== h.tilV.namn) d.push(`<span class="diff">Namn <s>${esc(h.fra.namn)}</s> → <ins>${esc(h.tilV.namn)}</ins></span>`);
    if ((+h.fra.innpris || 0) !== (+h.tilV.innpris || 0)) d.push(`<span class="diff">Linjepris <s>${h.fra.innpris > 0 ? kr(h.fra.innpris) : '–'}</s> → <ins>${h.tilV.innpris > 0 ? kr(h.tilV.innpris) : '–'}</ins></span>`);
    return d.join(' ');
  }
  if (h.type === 'pris') return `<span class="diff">Innkjøpspris <s>${h.fra > 0 ? kr(h.fra) : '–'}</s> → <ins>${kr(h.til)} kr</ins></span>`;
  return '';
}

export const logg = {
  tittel: 'Aktivitetslogg',
  render(R, r){
    const q = r.q, type = q.get('type') || '', av = q.get('av') || '', sek = q.get('sek') || '', per = q.get('per') || '', s = (q.get('s') || '').toLowerCase();
    const alle = R.hendingar({commits: type === 'synk' ? S.commits : null});
    const fra = per === 'idag' ? new Date(new Date(R.naa).setHours(0, 0, 0, 0)).getTime() : per === '7' ? R.naa - 7 * 864e5 : 0;
    const liste = alle.filter(h => (type ? h.type === type : h.type !== 'synk') && (!av || h.av === av) && (!sek || h.sek === sek) && h.tid >= fra && (!s || `${h.tekst} ${h.av} ${h.sek || ''}`.toLowerCase().includes(s)));
    const personar = [...new Set(alle.map(h => h.av).filter(Boolean))].sort(natCmp);
    const vis = liste.slice(0, +(q.get('n') || 300));
    let dag = '', html = '';
    for (const h of vis){
      const d = datoLang(h.tid);
      if (d !== dag){ if (dag) html += '</ul>'; dag = d; html += `<h3 class="hall-tittel">${esc(d)}</h3><ul class="liste">`; }
      html += `<li class="li"><span class="tid">${esc(klokke(h.tid))}</span><span class="logg-ikon ${h.type}" aria-hidden="true">${IKON[h.type] || '•'}</span><div class="hm"><b>${esc(h.av || 'Ukjend')}</b> ${esc(h.tekst)}${h.til && h.type === 'ny' ? ` <span class="muted">– ${esc(h.til)}</span>` : ''}<div>${diff(h)}</div>${h.sek ? `<div class="muted">${h.sek.split(', ').map(x => sekLenkje(x, R)).join(' ')}</div>` : ''}</div></li>`;
    }
    if (dag) html += '</ul>';
    return `<div class="filter"><div class="sokfelt">${ik('sok')}<input class="inp" id="sok-logg" data-q="s" value="${esc(q.get('s') || '')}" placeholder="Søk i loggen" autocomplete="off" aria-label="Søk i loggen"></div>
        <select class="inp" data-act="filter" data-k="type" aria-label="Type"><option value="">Alle typar</option>${Object.entries(TYPAR).map(([k, t]) => `<option value="${k}" ${type === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select class="inp" data-act="filter" data-k="av" aria-label="Person"><option value="">Alle personar</option>${personar.map(p => `<option ${av === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
        <select class="inp" data-act="filter" data-k="sek" aria-label="Seksjon"><option value="">Alle seksjonar</option>${R.sek.map(x => `<option value="${esc(x.id)}" ${sek === x.id ? 'selected' : ''}>${esc(x.id)} ${esc(x.namn)}</option>`).join('')}</select>
        <div class="seg" role="group" aria-label="Periode">${[['', 'Alt'], ['7', '7 dagar'], ['idag', 'I dag']].map(([k, t]) => `<button data-act="filter" data-k="per" data-v="${k}" aria-pressed="${per === k}">${t}</button>`).join('')}</div>
        <span class="flex"></span><button class="knapp lite" data-act="logg-eksport">${ik('last')}Excel</button></div>
      ${kort('', liste.length ? html + (liste.length > vis.length ? `<div class="rad" style="justify-content:center;margin-top:10px"><button class="knapp lite" data-act="filter" data-k="n" data-v="${vis.length + 300}">Vis fleire (${liste.length - vis.length} til)</button></div>` : '') : tom('Ingen hendingar passar filteret.', 'info'), {sub: `${liste.length} hendingar`})}
      <p class="muted liten">Loggen blir bygd frå dataa: kvar linje veit når og av kven ho vart registrert, og dei siste 10 endringane med gamal verdi. Prisendringar blir lagra på vara. Godkjenningar, kontrollar og slettingar frå kontrollsenteret blir lagra i eigen logg.</p>`;
  },
  act: {
    filter: el => settQ({[el.dataset.k]: el.dataset.v ?? el.value}),
    'logg-eksport': async () => { const rap = RAPPORTAR.find(x => x.id === 'logg'); await excel(`Aktivitetslogg_${S.telling}_${new Date().toISOString().slice(0, 10)}`, rap.ark(S.R)); toast('Loggen er lasta ned'); }
  }
};
