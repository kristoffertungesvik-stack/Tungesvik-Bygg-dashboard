/* Økonomi og Avvik og kontroll */
import {S, lagreDash, minNamn} from '../store.js';
import {ik, kort, tabell, tom, hstolpar, nokkeltal, chip, dialog, toast, statusMerke} from '../ui.js';
import {esc, kr, krR, heil, qty, einT, natCmp, pst, datoKl, nowISO, r2} from '../util.js';
import {verdiGrunnlag} from './oversikt.js';
import {sekLenkje, vareKnapp, opneVare, prisDialog, slettLinjer, redigerLinje, celleTast} from './felles.js';
import {settQ, teikn} from '../main.js';

export function mvaFordeling(R){
  const m = {};
  for (const l of R.akt){ const it = l.key ? R.cat[l.key] : null; const sats = Number(l.mva ?? (it && it.mva) ?? 25); const x = m[sats] || (m[sats] = {sats, kost: 0, n: 0}); x.kost += l._k; x.n++; }
  return Object.values(m).sort((a, b) => b.sats - a.sats);
}

export const okonomi = {
  tittel: 'Økonomi',
  render(R, r){
    const dim = r.q.get('dim') || 'gruppe';
    const grupper = Object.values(R.perGruppe).sort((a, b) => b.kost - a.kost);
    const hallar = Object.values(R.perHall).sort((a, b) => b.kost - a.kost);
    const sek = R.sek.map(s => ({id: s.id, namn: s.namn, kost: (R.perSek[s.id] || {}).kost || 0, n: (R.perSek[s.id] || {}).n || 0})).filter(s => s.n).sort((a, b) => b.kost - a.kost);
    const tell = Object.values(R.perTell).sort((a, b) => b.kost - a.kost);
    const vs = Object.values(R.perVare).sort((a, b) => b.kost - a.kost);
    const estKost = vs.filter(v => v.est && v.har).reduce((a, v) => a + v.kost, 0);
    const utanMengd = Object.values(R.perVare).filter(v => !v.har);
    const mva = mvaFordeling(R);
    const dimData = {gruppe: [grupper, x => x.namn, x => `${heil(x.n)} linjer${x.utanPris ? ` · ${x.utanPris} utan pris` : ''}`, x => `#/varer?gr=${encodeURIComponent(x.namn)}`],
      hall: [hallar, x => x.namn, x => `${heil(x.n)} linjer`, x => `#/seksjonar?hall=${encodeURIComponent(x.id)}`],
      seksjon: [sek.slice(0, 25), x => `${x.id} ${x.namn}`, x => `${heil(x.n)} linjer`, x => `#/seksjonar/${encodeURIComponent(x.id)}`],
      tellar: [tell, x => x.namn, x => `${heil(x.n)} linjer`, x => `#/teljarar/${encodeURIComponent(x.namn)}`]}[dim];
    return `<div class="hero"><div><div class="muted liten">Samla kostverdi eks. mva</div><div class="verdi">${kr(R.tot.kost)}<small>kr</small></div></div><p class="grunnlag"><b>Verdigrunnlag:</b> ${esc(verdiGrunnlag(R))}</p></div>
      <div class="nt-rad">
        ${nokkeltal({tal: krR(R.tot.kost * 1.25), eining: 'kr', tekst: 'Med 25 % mva', sub: 'til samanlikning – lageret blir verdsett eks. mva'})}
        ${nokkeltal({tal: heil(R.tot.utanPrisVarer), tekst: 'Varer utan pris', sub: 'tel 0 kr i summen', lenkje: '#/utanpris', farge: R.tot.utanPrisVarer ? 'or' : 'gron', ikon: 'utanpris'})}
        ${nokkeltal({tal: krR(estKost), eining: 'kr', tekst: 'Med anslått pris', sub: `${vs.filter(v => v.est && v.har).length} varer`, lenkje: '#/avvik?type=estimert'})}
        ${nokkeltal({tal: krR(R.tot.ukurKost), eining: 'kr', tekst: 'Ukurant', sub: `${heil(R.tot.ukurN)} linjer – inkludert i summen`, lenkje: '#/varer?merke=ukurant'})}
      </div>
      <div class="grid g-hoved"><div>
        ${kort('Fordeling', `<div class="seg" role="group" aria-label="Fordel etter" style="margin-bottom:12px">${[['gruppe', 'Varegruppe'], ['hall', 'Område'], ['seksjon', 'Seksjon'], ['tellar', 'Tellar']].map(([k, t]) => `<button data-act="dim" data-v="${k}" aria-pressed="${dim === k}">${t}</button>`).join('')}</div>
          ${hstolpar(dimData[0], {verdi: x => x.kost, tekst: dimData[1], under: dimData[2], lenkje: dimData[3]})}${dim === 'seksjon' && sek.length > 25 ? `<p class="muted liten">Viser dei 25 største av ${sek.length} seksjonar.</p>` : ''}`, {sub: 'Kostverdi eks. mva. Trykk på ei rad for detaljar.'})}
        ${kort('Dei 25 mest verdifulle varene', tabell({id: 'ok-topp', nokkel: v => v.gk, rader: vs.slice(0, 25), std: {sort: 'kost', dir: -1}, kol: [
          {k: 'namn', t: 'Vare', fast: true, v: v => v.namn, vis: v => `<span class="namn">${vareKnapp(v.gk, v.namn, v.gruppe)}</span>`},
          {k: 'antal', t: 'Mengd', num: true, v: v => v.antal, vis: v => `${qty(v.antal)} ${esc(einT(v.eining))}`},
          {k: 'ip', t: 'Innkjøpspris', num: true, v: v => v.ip, vis: v => kr(v.ip)},
          {k: 'kost', t: 'Kostverdi', num: true, v: v => v.kost, vis: v => kr(v.kost)},
          {k: 'del', t: 'Del', num: true, v: v => v.kost, vis: v => `${pst(R.tot.kost ? v.kost / R.tot.kost * 100 : 0)} %`}
        ]}))}
      </div><div>
        ${kort('Per mva-sats', `<table class="tab"><thead><tr><th>Sats</th><th class="num">Linjer</th><th class="num">Eks. mva</th><th class="num">Inkl. mva</th></tr></thead><tbody>${mva.map(m => `<tr><td>${m.sats} %</td><td class="num">${heil(m.n)}</td><td class="num">${krR(m.kost)}</td><td class="num">${krR(m.kost * (1 + m.sats / 100))}</td></tr>`).join('')}</tbody><tfoot><tr><td>Sum</td><td class="num">${heil(R.tot.linjer)}</td><td class="num">${krR(R.tot.kost)}</td><td class="num">${krR(mva.reduce((a, m) => a + m.kost * (1 + m.sats / 100), 0))}</td></tr></tfoot></table>`, {sub: 'Mva-satsen frå varelista'})}
        ${kort('Område', hstolpar(hallar, {verdi: x => x.kost, tekst: x => x.namn, lenkje: x => `#/seksjonar?hall=${encodeURIComponent(x.id)}`}))}
        ${kort('Kva manglar', utanMengd.length ? `<p class="liten" style="margin-top:0">${heil(utanMengd.length)} varer har ingen innkjøpspris og tel 0 kr. Dei største etter mengd:</p><ul class="liste">${utanMengd.sort((a, b) => b.antal - a.antal).slice(0, 8).map(v => `<li class="li"><div class="hm">${vareKnapp(v.gk, v.namn)}<div class="muted">${qty(v.antal)} ${esc(einT(v.eining))}</div></div></li>`).join('')}</ul><a class="knapp lite pri" href="#/utanpris">Legg inn prisar</a>` : tom('Alle talde varer har innkjøpspris.'))}
      </div></div>`;
  },
  act: {dim: el => settQ({dim: el.dataset.v === 'gruppe' ? '' : el.dataset.v})}
};

/* ---------- avvik ---------- */
const TYPE = {pris: 'Manglar pris', ugyldig: 'Ugyldig data', hog_mengd: 'Høg mengd/verdi', eining: 'Eining avvik', hog_pris: 'Høg pris', synk: 'Synkronisering', estimert: 'Anslått pris', dobbel: 'Mogleg dobbeltelling', dobbel_reg: 'Registrert fleire gonger', stillstand: 'Stillstand', info_fleire: 'Fleire seksjonar (info)'};
export const avvik = {
  tittel: 'Avvik og kontroll',
  render(R, r){
    const q = r.q, type = q.get('type') || '', vis = q.get('vis') || 'opne', sek = q.get('sek') || '';
    let liste = R.avvik.filter(a => (!type || a.type === type) && (!sek || (a.sek || []).includes(sek)));
    liste = vis === 'kontrollert' ? liste.filter(a => a.ok) : vis === 'alle' ? liste : liste.filter(a => !a.ok && (type === 'info_fleire' || a.alvor !== 'info') && (type === 'pris' || a.type !== 'pris'));
    const rang = {feil: 0, folg: 1, info: 2};
    liste.sort((a, b) => (a.ok ? 1 : 0) - (b.ok ? 1 : 0) || rang[a.alvor] - rang[b.alvor] || natCmp(a.type, b.type) || natCmp((a.sek || [])[0], (b.sek || [])[0]));
    const tel = {}; R.opne.forEach(a => tel[a.type] = (tel[a.type] || 0) + 1);
    const feil = R.opne.filter(a => a.alvor === 'feil').length, folg = R.opne.filter(a => a.alvor === 'folg' && a.type !== 'pris').length, ktr = R.avvik.filter(a => a.ok).length;
    const rad = a => { const ls = (a.linjer || []).map(id => R.alle.find(l => l.id === id)).filter(Boolean);
      const handl = [];
      if (a.gk && R.perVare[a.gk] && !['dobbel', 'dobbel_reg'].includes(a.type)) handl.push(`<button class="knapp lite" data-act="vare" data-gk="${esc(a.gk)}">Opne vare</button>`);
      if (a.type === 'pris' && !R.last) handl.push(`<button class="knapp lite pri" data-act="pris-dialog" data-gk="${esc(a.gk)}">Legg inn pris</button>`);
      if (['ugyldig', 'hog_mengd', 'eining', 'hog_pris', 'synk'].includes(a.type) && ls.length === 1 && !R.last) handl.push(`<button class="knapp lite" data-act="linje-red" data-id="${esc(ls[0].id)}">Rett linja</button>`);
      if (['dobbel', 'dobbel_reg'].includes(a.type) && !R.last) handl.push(`<button class="knapp lite" data-act="avvik-linjer" data-id="${esc(a.id)}">Sjå linjene</button>`);
      if (a.type === 'stillstand') handl.push(`<a class="knapp lite" href="#/seksjonar/${encodeURIComponent(a.sek[0])}">Opne seksjonen</a>`);
      if (a.alvor !== 'info' && a.type !== 'pris' && !R.last) handl.push(a.ok ? `<button class="knapp lite" data-act="avvik-angre" data-id="${esc(a.id)}">Angre</button>` : `<button class="knapp lite ok" data-act="avvik-ok" data-id="${esc(a.id)}">${ik('sjekk')}Kontrollert</button>`);
      return `<div class="avvik ${a.ok ? 'ok' : a.alvor}"><span class="a-merke" aria-hidden="true"></span><div><div class="a-t">${esc(a.tittel)} ${a.ok ? chip(`Kontrollert av ${a.ok.av}`, 'gron') : a.alvor === 'feil' ? chip('Feil', 'raud') : a.alvor === 'info' ? chip('Info', 'bla') : ''}</div>
        <div class="a-s">${esc(a.tekst)}${(a.sek || []).length ? ' · ' + a.sek.slice(0, 5).map(s => sekLenkje(s, R)).join(' ') : ''}${ls.length > 1 ? ` · ${ls.map(l => `${esc(l.tellar || '?')}: ${qty(l._a)} ${esc(einT(l.eining))}`).join(', ')}` : ls.length === 1 ? ` · ${qty(ls[0]._a)} ${esc(einT(ls[0].eining))} (${esc(ls[0].tellar || '?')})` : ''}</div>
        ${a.ok && a.ok.notat ? `<div class="a-s">Notat: ${esc(a.ok.notat)}</div>` : ''}</div><div class="a-k">${handl.join('')}</div></div>`; };
    return `<div class="nt-rad">
        ${nokkeltal({tal: heil(feil), tekst: 'Feil', sub: 'må rettast', farge: feil ? 'raud' : 'gron', ikon: 'avvik'})}
        ${nokkeltal({tal: heil(folg), tekst: 'Til oppfølging', sub: 'sjekk og godkjenn', farge: folg ? 'or' : 'gron', ikon: 'avvik'})}
        ${nokkeltal({tal: heil(R.tot.utanPrisVarer), tekst: 'Manglar pris', lenkje: '#/utanpris', farge: R.tot.utanPrisVarer ? 'or' : 'gron', ikon: 'utanpris'})}
        ${nokkeltal({tal: heil(ktr), tekst: 'Kontrollerte', sub: 'markert som i orden', lenkje: '#/avvik?vis=kontrollert', farge: 'gron', ikon: 'sjekk'})}
      </div>
      <div class="filter"><div class="seg" role="group" aria-label="Vis">${[['opne', 'Opne'], ['kontrollert', 'Kontrollerte'], ['alle', 'Alle']].map(([k, t]) => `<button data-act="filter" data-k="vis" data-v="${k === 'opne' ? '' : k}" aria-pressed="${vis === k}">${t}</button>`).join('')}</div>
        <select class="inp" data-act="filter" data-k="type" aria-label="Type"><option value="">Alle typar</option>${Object.entries(TYPE).map(([k, t]) => `<option value="${k}" ${type === k ? 'selected' : ''}>${t}${tel[k] ? ` (${tel[k]})` : ''}</option>`).join('')}</select>
        <select class="inp" data-act="filter" data-k="sek" aria-label="Seksjon"><option value="">Alle seksjonar</option>${R.sek.filter(s => R.sekAvvik[s.id] || s.id === sek).map(s => `<option value="${esc(s.id)}" ${sek === s.id ? 'selected' : ''}>${esc(s.id)} ${esc(s.namn)}</option>`).join('')}</select>
        ${type || sek || vis !== 'opne' ? '<button class="knapp lite lenkje" data-act="filter-nullstill">Nullstill</button>' : ''}</div>
      ${kort('', liste.length ? liste.slice(0, 400).map(rad).join('') : tom(vis === 'opne' ? 'Ingen opne avvik. Same vare talt i fleire seksjonar blir ikkje rekna som feil.' : 'Ingen avvik i denne visinga.'), {sub: ''})}
      <p class="muted liten">Kontrollane: mengd ≤ 0 eller ugyldig tal, linjer utan seksjon eller namn, ukjend eining, eining ulik varelista, unormalt høg mengd (over ${heil(R.innst.storGrense.standard)} stk, ${heil(R.innst.storGrense.m)} lm, ${heil(R.innst.storGrense.m2)} m²) eller verdi (over ${heil(R.innst.storVerdi)} kr per linje), einingspris over ${heil(R.innst.hogPris)} kr, same vare talt av fleire i same seksjon, same vare registrert fleire gonger innan 10 min, tidspunkt fram i tid, påbyrja seksjonar utan aktivitet i ${R.innst.stillstandMin} min. Same vare i ulike seksjonar er normalt og blir berre vist som info. Grensene kan endrast under Innstillingar.</p>`;
  },
  act: {
    filter: el => settQ({[el.dataset.k]: el.dataset.v ?? el.value}),
    'filter-nullstill': () => settQ({type: '', sek: '', vis: ''}),
    'avvik-ok': async el => {
      const a = S.R.avvik.find(x => x.id === el.dataset.id); if (!a) return;
      const v = await dialog({tittel: 'Marker som kontrollert', tekst: `<b>${esc(a.tittel)}</b><br>${esc(a.tekst)}<br><br>Avviket blir borte frå lista. Kjem det endringar på linjene seinare, dukkar det opp att.`, ok: 'Kontrollert', felt: [{k: 'n', t: 'Notat (valfritt)', v: ''}]});
      if (!v) return;
      await lagreDash(d => { d.kontrollert = d.kontrollert || {}; const t = d.kontrollert[S.telling] || (d.kontrollert[S.telling] = {}); t[a.id] = {av: minNamn(), tid: nowISO(), sig: a.sig ?? null, ...(v.n.trim() ? {notat: v.n.trim()} : {})}; }, `kontrollert ${a.tittel}`, {type: 'kontroll', tekst: `kontrollerte «${a.tittel}»: ${a.tekst}${v.n.trim() ? ' – ' + v.n.trim() : ''}`, sek: (a.sek || [])[0] || ''});
      toast('Markert som kontrollert'); teikn();
    },
    'avvik-angre': async el => {
      const a = S.R.avvik.find(x => x.id === el.dataset.id); if (!a) return;
      await lagreDash(d => { const t = (d.kontrollert || {})[S.telling]; if (t) delete t[a.id]; }, `angra kontroll ${a.tittel}`, {type: 'kontroll', tekst: `angra kontroll av «${a.tittel}»: ${a.tekst}`, sek: (a.sek || [])[0] || ''});
      toast('Avviket er ope att'); teikn();
    },
    'avvik-linjer': async el => {
      const R = S.R, a = R.avvik.find(x => x.id === el.dataset.id); if (!a) return;
      if (a.gk) opneVare(a.gk);
    }
  },
  tast: celleTast
};
