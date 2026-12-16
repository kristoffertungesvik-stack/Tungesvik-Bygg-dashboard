/* Ferdigstilling: sjekkliste, godkjenn og lås, opne att, historikk */
import {S, lagreMeta, lagreLinjer, lagreDash, hent, sjekkPin, minNamn, dash} from '../store.js';
import {ik, kort, tom, statusMerke, dialog, toast, nokkeltal} from '../ui.js';
import {esc, kr, krR, heil, datoKl, datoLang, nowISO, r2} from '../util.js';
import {sjekkliste} from '../data.js';
import {framdriftBar} from './oversikt.js';
import {SEK_ACT} from './seksjonar.js';
import {lagRapport} from './rapportar.js';
import {teikn} from '../main.js';

async function krevPin(tittel, tekst, ekstra = []){
  const v = await dialog({tittel, tekst, ok: 'Stadfest', fare: true, felt: [...ekstra, {k: 'pin', t: 'PIN-kode', type: 'password', inputmode: 'numeric', maxlength: 8}]});
  if (!v) return null;
  if (!await sjekkPin(v.pin)){ toast('Feil PIN-kode', true); return null; }
  return v;
}

export const ferdig = {
  tittel: 'Ferdigstilling',
  render(R){
    const sj = sjekkliste(R), klar = sj.filter(s => !s.manuell).every(s => s.ok);
    const d = dash(), hist = (d.ferdigstillingar || []).filter(x => x.telling === S.telling).slice().reverse();
    const ikkjeGodkj = R.sek.filter(s => !(R.status[s.id] && R.status[s.id].ferdig && R.status[s.id].godkjent));
    const ventar = R.sek.filter(s => R.status[s.id] && R.status[s.id].ferdig && !R.status[s.id].godkjent && !R.sekAvvik[s.id]).length;
    const handling = R.last
      ? kort('Teljinga er låst', `<p style="margin-top:0">Godkjend og låst <b>${esc(datoLang(R.avslutta.tid))}</b> av <b>${esc(R.avslutta.av)}</b>. Linjene kan ikkje endrast i appen eller her, og prisane er frosne på linjene. Rapportane er endelege.</p>
          <div class="rad"><button class="knapp pri" data-act="rapport" data-id="full" data-f="pdf">${ik('skriv')}Sluttrapport (PDF)</button><button class="knapp" data-act="rapport" data-id="full" data-f="xlsx">${ik('last')}Sluttrapport (Excel)</button><span class="flex"></span><button class="knapp fare" data-act="telling-opne">Opne att</button></div>
          <p class="muted liten">Å opne att krev PIN-kode og grunn, og blir logga.</p>`)
      : kort('Godkjenn og lås', `<p style="margin-top:0">Når alt er talt og kontrollert: lås teljinga. Då blir dagens innkjøpsprisar frosne på kvar linje, alle einingar slutt å kunne endre linjer, og rapportane blir endelege.</p>
          ${klar ? '' : `<p class="or-t"><b>Ikkje alt på sjekklista er i orden.</b> Du kan låse likevel, men det blir notert.</p>`}
          <div class="rad"><button class="knapp ${klar ? 'ok' : 'fare'}" data-act="telling-las">${ik('ferdig')}Godkjenn og lås varetellinga</button><button class="knapp" data-act="rapport" data-id="full" data-f="pdf">${ik('skriv')}Førehandsvis rapport</button></div>`);
    return `<div class="nt-rad">
        ${nokkeltal({tal: krR(R.tot.kost), eining: 'kr', tekst: 'Kostverdi eks. mva', farge: 'acc', ikon: 'okonomi'})}
        ${nokkeltal({tal: `${R.framdrift.ferdig}<small>av ${R.framdrift.tal}</small>`, tekst: 'Seksjonar ferdige', lenkje: '#/seksjonar?status=ikkje-ferdig', farge: R.framdrift.ferdig === R.framdrift.tal ? 'gron' : 'or', ikon: 'seksjonar'})}
        ${nokkeltal({tal: `${R.framdrift.godkjende}<small>av ${R.framdrift.tal}</small>`, tekst: 'Seksjonar godkjende', farge: R.framdrift.godkjende === R.framdrift.tal ? 'gron' : '', ikon: 'sjekk'})}
        ${nokkeltal({tal: R.last ? 'Låst' : 'Utkast', tekst: 'Status', farge: R.last ? 'gron' : 'or', ikon: 'ferdig'})}
      </div>
      <div class="grid g-hoved"><div>
        ${kort('Sjekkliste', `<div class="sjekk">${sj.map(s => `<a href="${s.lenkje}" class="${s.ok ? 'ok' : ''}"><span class="s-ik">${s.ok ? '✓' : s.manuell ? 'i' : '!'}</span><span>${esc(s.tekst)}</span></a>`).join('')}</div>`)}
        ${handling}
        ${kort('Seksjonar', `${framdriftBar(R)}${ikkjeGodkj.length ? `<div class="tw" style="max-height:360px;margin-top:12px"><table class="tab"><thead><tr><th>Seksjon</th><th>Status</th><th></th></tr></thead><tbody>${ikkjeGodkj.map(s => { const st = R.status[s.id], f = R.fargeSek(s.id);
          return `<tr><td><a href="#/seksjonar/${encodeURIComponent(s.id)}"><span class="kode">${esc(s.id)}</span></a> ${esc(s.namn)}</td><td>${statusMerke(f, st && st.ferdig ? 'Ferdig – ikkje godkjend' : null)}</td><td>${R.last ? '' : st && st.ferdig ? `<button class="knapp lite ok" data-act="sek-godkjenn" data-id="${esc(s.id)}">Godkjenn</button>` : `<button class="knapp lite" data-act="sek-ferdig" data-id="${esc(s.id)}">Merk ferdig</button>`}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="gron-t"><b>Alle seksjonar er godkjende.</b></p>'}`,
          {verktoy: ventar && !R.last ? `<button class="knapp lite" data-act="sek-godkjenn-alle">${ik('sjekk')}Godkjenn ferdige (${ventar})</button>` : ''})}
      </div><div>
        ${kort('Historikk', hist.length ? `<ul class="liste">${hist.map(h => `<li class="li"><span class="logg-ikon ${h.type === 'last' ? 'avslutta' : 'endra'}">${h.type === 'last' ? '🔒' : '↺'}</span><div class="hm"><b>${esc(h.av)}</b> ${h.type === 'last' ? 'låste teljinga' : 'opna teljinga att'}<div class="muted">${esc(datoKl(h.tid))}${h.type === 'last' ? ` · ${krR(h.kost)} kr · ${heil(h.linjer)} linjer${h.utanPris ? ` · ${h.utanPris} varer utan pris` : ''}` : h.grunn ? ` · «${esc(h.grunn)}»` : ''}</div></div></li>`).join('')}</ul>` : tom('Teljinga har ikkje vore låst enno.', 'info'))}
        ${kort('Alle varetellingar', `<ul class="liste">${S.tellingar.map(t => `<li class="li"><div class="hm"><b>${esc(t)}</b>${t === S.telling ? ' <span class="muted">(viser no)</span>' : ''}</div>${t === S.telling ? '' : `<button class="knapp lite" data-act="byt-telling" data-id="${esc(t)}">Vis</button>`}</li>`).join('')}</ul>`, {sub: 'Teljingar som ligg i data-repoet'})}
      </div></div>`;
  },
  act: {...SEK_ACT,
    rapport: el => lagRapport(el.dataset.id, el.dataset.f),
    'telling-las': async () => {
      await hent(); const R = S.R; if (R.last) return toast('Teljinga er alt låst');
      const sj = sjekkliste(R).filter(s => !s.ok && !s.manuell);
      const v = await krevPin('Godkjenne og låse varetellinga?', `Kostverdi <b>${kr(R.tot.kost)} kr</b> eks. mva, ${heil(R.tot.linjer)} linjer, ${heil(R.tot.varer)} varer.${sj.length ? `<br><br><b class="raud-t">Ikkje i orden:</b><br>${sj.map(s => esc(s.tekst)).join('<br>')}` : ''}<br><br>Prisane blir frosne på linjene og teljinga blir låst på alle einingar. Skriv PIN-koden for å stadfeste.`);
      if (!v) return;
      const no = nowISO();
      const frys = R.akt.filter(l => l._har && r2(l._ip) !== r2(Number(l.innpris) || 0)).map(l => ({...l, innpris: r2(l._ip)}));
      if (frys.length) await lagreLinjer(frys, `frys prisar på ${frys.length} linjer`, {hist: false});
      await lagreMeta(f => { f.avslutta = {status: true, av: minNamn(), tid: no, updatedAt: no}; }, 'godkjende og låste varetellinga');
      await lagreDash(d => { d.ferdigstillingar = [...(d.ferdigstillingar || []), {type: 'last', telling: S.telling, av: minNamn(), tid: no, kost: R.tot.kost, linjer: R.tot.linjer, varer: R.tot.varer, utanPris: R.tot.utanPrisVarer, ikkjeIOrden: sj.map(s => s.tekst)}]; }, 'logg låsing', {type: 'avslutta', tekst: `godkjende og låste varetellinga (${kr(R.tot.kost)} kr, ${R.tot.linjer} linjer)${sj.length ? ' – med merknader: ' + sj.map(s => s.tekst).join('; ') : ''}`, ref: no, sek: ''});
      await hent({tving: true});
      toast('Varetellinga er godkjend og låst'); teikn();
    },
    'telling-opne': async () => {
      const v = await krevPin('Opne varetellinga att?', 'Linjene kan då endrast att, og rapportane blir utkast til teljinga blir låst på nytt. Opninga blir logga.', [{k: 'grunn', t: 'Grunn (påkravd)'}]);
      if (!v) return; if (!v.grunn.trim()) return toast('Skriv ein grunn', true);
      const no = nowISO();
      await lagreMeta(f => { f.avslutta = {status: false, av: minNamn(), opnaAv: minNamn(), opnaTid: no, grunn: v.grunn.trim(), tid: no, updatedAt: no}; }, 'opna varetellinga att');
      await lagreDash(d => { d.ferdigstillingar = [...(d.ferdigstillingar || []), {type: 'opna', telling: S.telling, av: minNamn(), tid: no, grunn: v.grunn.trim()}]; }, 'logg opning', {type: 'opna_telling', tekst: `opna varetellinga att: ${v.grunn.trim()}`, ref: no, sek: ''});
      await hent({tving: true});
      toast('Varetellinga er opna att'); teikn();
    },
    'byt-telling': el => { const s = document.getElementById('vel-telling'); if (s){ s.value = el.dataset.id; s.dispatchEvent(new Event('change', {bubbles: true})); } }
  }
};
