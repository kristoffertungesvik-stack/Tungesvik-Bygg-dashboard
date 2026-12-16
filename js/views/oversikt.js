/* Oversikt og Live varetelling */
import {S} from '../store.js';
import {ik, kort, nokkeltal, hstolpar, sstolpar, tom, avatar, statusMerke, meter, einingTekst} from '../ui.js';
import {esc, kr, krR, heil, qty, einT, pst, klokke, sidan, datoKl, natCmp} from '../util.js';
import {sjekkliste} from '../data.js';
import {vareKnapp, sekLenkje, tellLenkje} from './felles.js';

export const verdiGrunnlag = R => R.last
  ? 'Innkjøpspris eks. mva frosen på linjene då teljinga vart låst. Varer utan pris er rekna som 0 kr.'
  : 'Innkjøpspris eks. mva frå varelista (eller pris på linja for varer som ikkje er i lista). Varer utan pris – òg 0 kr – er rekna som 0 kr til prisen er lagd inn.';

export function framdriftBar(R){
  const f = R.framdrift, t = Math.max(1, f.tal);
  return `<div class="framdrift" role="img" aria-label="${f.ferdig} ferdige, ${f.pab} pågår, ${f.ikkje} ikkje starta"><i class="f-gron" style="width:${f.ferdig / t * 100}%"></i><i class="f-bla" style="width:${f.pab / t * 100}%"></i></div>
  <div class="forklaring"><span><b style="background:var(--good)"></b>Ferdig ${f.ferdig}</span><span><b style="background:var(--info)"></b>Pågår ${f.pab}</span><span><b style="background:var(--fill)"></b>Ikkje starta ${f.ikkje}</span>${f.godkjende ? `<span>${f.godkjende} godkjende</span>` : ''}</div>`;
}
const LOGG_IK = {ny: '+', endra: '✎', sletta: '–', pris: 'kr', ferdig: '✓', godkjent: '✓', avslutta: '🔒', opna: '↺', opna_telling: '↺', start: '▸', synk: '⇅', kontroll: '✓', innstilling: '⚙'};
export function hendingRad(h, R){
  return `<li class="li"><span class="logg-ikon ${h.type}" aria-hidden="true">${LOGG_IK[h.type] || '•'}</span><div class="hm"><b>${esc(h.av || 'Ukjend')}</b> ${esc(h.tekst)}${h.til && h.type === 'ny' ? ` <span class="muted">– ${esc(h.til)}</span>` : ''}
    <div class="muted">${h.sek ? `${sekLenkje(h.sek, R)} · ` : ''}${esc(sidan(h.tid, R.naa))}</div></div><span class="tid">${esc(klokke(h.tid))}</span></li>`;
}
function tempo(R){
  const d = R.perTime.map((x, h) => ({t: String(h).padStart(2, '0'), n: x.n, kost: x.kost}));
  const forste = d.findIndex(x => x.n), siste = 23 - [...d].reverse().findIndex(x => x.n);
  const no = new Date(R.naa).getHours();
  const fra = forste < 0 ? 7 : Math.min(forste, 7), til = Math.max(siste < 0 ? 16 : siste, no, 16);
  const sum = d.reduce((a, x) => a + x.n, 0);
  return sum ? sstolpar(d.slice(fra, til + 1), {id: 'tempo', tittel: 'Registrerte linjer per time i dag', tip: x => `kl. ${x.t}: ${heil(x.n)} linjer · ${krR(x.kost)} kr`}) : tom('Ingen registreringar i dag enno.', 'info');
}

export const oversikt = {
  tittel: 'Oversikt',
  render(R){
    const opneFeil = R.opne.filter(a => a.alvor === 'feil').length, opneAvvik = R.opne.filter(a => a.type !== 'pris').length;
    const nyeVarer = Object.values(R.perVare).filter(v => v.ny).length;
    const d0 = new Date(R.naa); d0.setHours(0, 0, 0, 0); const idag = R.akt.filter(l => l._t >= d0.getTime());
    const kpi = [
      nokkeltal({tal: heil(idag.length), tekst: 'Registrert i dag', sub: `${krR(idag.reduce((a, l) => a + l._k, 0))} kr`, lenkje: '#/live', ikon: 'okonomi', farge: 'acc'}),
      nokkeltal({tal: heil(R.tot.linjer), tekst: 'Talde linjer', sub: `${heil(R.tot.varer)} ulike varer`, lenkje: '#/varer', ikon: 'varer', farge: 'bla'}),
      nokkeltal({tal: `${R.framdrift.ferdig}<small>av ${R.framdrift.tal}</small>`, tekst: 'Seksjonar ferdige', sub: `${pst(R.framdrift.pst)} % · ${R.framdrift.pab} pågår`, lenkje: '#/seksjonar', ikon: 'seksjonar', farge: R.framdrift.ferdig === R.framdrift.tal && R.framdrift.tal ? 'gron' : ''}),
      nokkeltal({tal: heil(R.tot.aktive), tekst: 'Aktive teljarar', sub: `${heil(R.tot.sisteTime)} ${R.tot.sisteTime === 1 ? 'linje' : 'linjer'} siste time`, lenkje: '#/live', ikon: 'live', farge: R.tot.aktive ? 'gron' : ''}),
      nokkeltal({tal: heil(R.tot.utanPrisVarer), tekst: 'Varer utan pris', sub: `${heil(R.tot.utanPrisLinjer)} linjer`, lenkje: '#/utanpris', ikon: 'utanpris', farge: R.tot.utanPrisVarer ? 'or' : 'gron'}),
      nokkeltal({tal: heil(opneAvvik), tekst: 'Opne avvik', sub: opneFeil ? `${opneFeil} feil` : 'ingen feil', lenkje: '#/avvik', ikon: 'avvik', farge: opneFeil ? 'raud' : opneAvvik ? 'or' : 'gron'}),
      nokkeltal({tal: heil(R.tot.ukurN), tekst: 'Ukurante linjer', sub: `${krR(R.tot.ukurKost)} kr`, lenkje: '#/varer?ukurant=1', ikon: 'varer'}),
      nokkeltal({tal: heil(nyeVarer), tekst: 'Ikkje i varelista', sub: 'nye varer frå teljinga', lenkje: '#/varer?vis=vare&ny=1', ikon: 'varer', farge: nyeVarer ? 'bla' : ''})
    ].join('');
    const folg = R.sek.filter(s => ['raud', 'oransje'].includes(R.fargeSek(s.id)));
    const topp = Object.values(R.perVare).sort((a, b) => b.kost - a.kost).slice(0, 6);
    const h = R.hendingar({commits: null}).filter(x => x.type !== 'synk').slice(0, 8);
    const sj = sjekkliste(R);
    return `<div class="hero"><a href="#/okonomi" style="color:var(--txt)"><div class="muted liten">Varelager til kostpris${R.last ? ' (endeleg)' : ' (førebels)'}</div><div class="verdi">${krR(R.tot.kost)}<small>kr</small></div></a><p class="grunnlag">${esc(verdiGrunnlag(R))}</p></div>
      <div class="nt-rad">${kpi}</div>
      <div class="grid g-hoved">
        <div>${kort('Framdrift', `${framdriftBar(R)}`, {sub: `${R.framdrift.ferdig} av ${R.framdrift.tal} seksjonar merka ferdige`, verktoy: '<a class="knapp lite" href="#/seksjonar">Alle seksjonar</a>'})}
          ${kort('Tempo i dag', tempo(R), {sub: 'Registrerte linjer per time'})}
          ${kort('Krev oppfølging', folg.length ? `<ul class="liste">${folg.slice(0, 8).map(s => { const x = R.sekAvvik[s.id] || {}; return `<li class="li">${sekLenkje(s.id, R)}<div class="hm"><b>${esc(s.namn)}</b><div class="muted">${x.feil ? `${x.feil} feil` : ''}${x.feil && x.folg ? ' · ' : ''}${x.folg ? `${x.folg} til oppfølging` : ''}</div></div>${statusMerke(R.fargeSek(s.id))}</li>`; }).join('')}</ul>${folg.length > 8 ? `<a class="knapp lite" href="#/seksjonar?farge=oransje">Sjå alle ${folg.length}</a>` : ''}` : tom('Ingen seksjonar har opne avvik.'), {sub: 'Seksjonar med feil eller avvik'})}
        </div>
        <div>${kort('Siste hendingar', h.length ? `<ul class="liste">${h.map(x => hendingRad(x, R)).join('')}</ul>` : tom('Ingenting er registrert enno.', 'info'), {verktoy: '<a class="knapp lite" href="#/logg">Heile loggen</a>'})}
          ${kort('Klar for ferdigstilling?', `<div class="sjekk">${sj.map(s => `<a href="${s.lenkje}" class="${s.ok ? 'ok' : ''}"><span class="s-ik">${s.ok ? '✓' : '!'}</span><span>${esc(s.tekst)}</span></a>`).join('')}</div>`, {verktoy: '<a class="knapp lite" href="#/ferdig">Ferdigstilling</a>'})}
          ${kort('Mest verdifulle varer', hstolpar(topp, {verdi: v => v.kost, tekst: v => v.namn, under: v => `${qty(v.antal)} ${einT(v.eining)}`}), {verktoy: '<a class="knapp lite" href="#/okonomi">Økonomi</a>'})}
        </div>
      </div>`;
  }
};

export const live = {
  tittel: 'Live varetelling',
  render(R){
    const grense = R.naa - 20 * 60000;
    const tell = Object.values(R.perTell).sort((a, b) => b.sist - a.sist);
    const aktive = tell.filter(t => t.sist > grense), andre = tell.filter(t => t.sist <= grense);
    const kortT = t => { const s = R.sekBy[t.sistSek]; const sisteTime = R.akt.filter(l => (l.tellar || 'Ukjend') === t.namn && l._t > R.naa - 3600000).length;
      return `<a class="kort" href="#/teljarar/${encodeURIComponent(t.namn)}" style="display:flex;gap:12px;align-items:flex-start;color:var(--txt)">${avatar(t.namn, t.sist > grense)}<div style="min-width:0;flex:1"><b>${esc(t.namn)}</b><div class="muted liten">${t.sist > grense ? 'Tel no' : 'Sist aktiv'} ${esc(sidan(t.sist, R.naa))}</div>
        <div class="liten" style="margin-top:6px">I <b>${esc(t.sistSek || '–')}</b>${s ? ` ${esc(s.namn)}` : ''}</div><div class="liten muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Siste: ${esc(t.sistVare || '–')}</div>
        <div class="liten muted">${heil(sisteTime)} linjer siste time · ${heil(t.n)} totalt</div></div></a>`; };
    const pagar = R.sek.filter(s => R.stSek(s.id) === 'pab').sort((a, b) => (R.perSek[b.id].sist || 0) - (R.perSek[a.id].sist || 0));
    const feed = R.hendingar().filter(h => h.type !== 'synk').slice(0, 40);
    const still = R.opne.filter(a => a.type === 'stillstand');
    return `<div class="nt-rad">
        ${nokkeltal({tal: heil(aktive.length), tekst: 'Tel no', sub: 'aktive siste 20 min', farge: aktive.length ? 'gron' : '', ikon: 'teljarar'})}
        ${nokkeltal({tal: heil(R.tot.sisteTime), tekst: 'Linjer siste time', ikon: 'live', farge: 'bla'})}
        ${nokkeltal({tal: heil(pagar.length), tekst: 'Seksjonar pågår', lenkje: '#/seksjonar?status=pab', ikon: 'seksjonar', farge: 'bla'})}
        ${nokkeltal({tal: R.tot.siste ? klokke(R.tot.siste) : '–', tekst: 'Siste registrering', sub: R.tot.siste ? sidan(R.tot.siste, R.naa) : ''})}
      </div>
      ${still.length ? `<div class="last-banner info">${ik('info')}<span>${still.length} ${still.length === 1 ? 'seksjon er påbyrja' : 'seksjonar er påbyrja'}, men har stått stille i over ${R.innst.stillstandMin} min: ${still.map(a => esc(a.sek[0])).join(', ')}. <a href="#/avvik?type=stillstand">Sjå</a></span></div>` : ''}
      <div class="grid g-hoved"><div>
        ${kort('Teljarar', tell.length ? `<div class="grid g2">${aktive.map(kortT).join('')}${andre.slice(0, 6).map(kortT).join('')}</div>` : tom('Ingen har talt enno.', 'info'), {sub: 'Oppdaterast automatisk'})}
        ${kort('Seksjonar som pågår', pagar.length ? `<div class="tw" style="max-height:420px"><table class="tab"><thead><tr><th>Seksjon</th><th>Kven</th><th class="num">Linjer</th><th class="num">Kostverdi</th><th>Sist</th></tr></thead><tbody>${pagar.map(s => { const ps = R.perSek[s.id]; return `<tr><td>${sekLenkje(s.id, R)} ${esc(s.namn)}</td><td>${Object.keys(ps.tellarar).map(n => esc(n)).join(', ')}</td><td class="num">${heil(ps.n)}</td><td class="num">${krR(ps.kost)}</td><td class="liten">${esc(sidan(ps.sist, R.naa))}</td></tr>`; }).join('')}</tbody></table></div>` : tom('Ingen seksjonar er i gang no.', 'info'))}
        ${kort('Tempo i dag', tempo(R))}
      </div><div>${kort('Straumen', feed.length ? `<ul class="liste">${feed.map(x => hendingRad(x, R)).join('')}</ul>` : tom('Ingenting enno.', 'info'), {sub: `Oppdatert ${klokke(S.sist)} · hentar nye data automatisk`})}</div></div>`;
  }
};
