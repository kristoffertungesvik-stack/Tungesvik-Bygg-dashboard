/* =====================================================================
   Reknekjerna i kontrollsenteret. Reine funksjonar (ingen DOM, ingen nett),
   så dei kan testast (tests/data.test.mjs).

   Same reglar som teljeappen:
   - Filer per eining og seksjon blir slått saman per linje: nyaste updatedAt vinn.
   - Innkjøpspris: frå varelista om vara har pris > 0, elles prisen på linja.
     Når teljinga er avslutta, gjeld berre prisen på linja (fryst ved avslutting).
   - 0 kr (eller tom) = manglande pris. Slike linjer tel 0 kr og blir alltid synte som «manglar pris».
   - Kostverdi = mengd × innkjøpspris eks. mva.
   ===================================================================== */
import {EININGAR, n0, ms, natCmp, r2, einT} from './util.js';

export const PLAN_TELJE = {reol: 'Reol', hylle: 'Hylle', pallreol: 'Pallreol', benk: 'Benk', kjol: 'Kjøl/frys', kasse: 'Kasse/disk', sone: 'Sone', hems: 'Hems', overbygg: 'Overbygg', rom: 'Rom'};
export const STANDARD_INNST = {storGrense: {standard: 1000, m: 3000, m2: 2000, kg: 2000, l: 2000}, storVerdi: 50000, hogPris: 25000, stillstandMin: 120};

export const nyast = (a, b) => !a ? b : !b ? a : String(b.updatedAt || '') > String(a.updatedAt || '') ? b : a;

/* ---------- varegrupper ----------
   Vara kan ha eiga gruppe (felt `gruppe`, set i kontrollsenteret). Elles blir gruppa rekna
   ut frå namn og eining. Rekkjefølgja tel: første regel som passar, vinn. */
export const GRUPPER = [
  ['Takrenner og nedløp', /TAKRENNE|\bRENNE|NEDLØP|NEDLOP|\bBEND\b|TRAKT|SKJØTEMUFFE|RØRKNE|ENDEBUNN|RENNEKROK|KROK T\d|KROK KORT|KROK LANG|RØRKLEMME|GRØVIK|SAMLETRAKT|OVERGANGSMUFFE|SOILKRAGE/],
  ['Isolasjon', /GLAVA|ISOLASJON|ROCKWOOL|PROFF 3[45]|EXTREM 32|ØKONOMI 38|VINTERMATTE|TRINNLYD|STÅLSTENDERPLATE|TAKSTOLPL/],
  ['Dør- og vindaugsbeslag', /DØRVR|DØRSTOPP|DØRLUKK|DØRDEMP|KNAPPVR|SYLINDER|\bSYL\b|SKILT|NØKKEL|VINDUSNAL|PORTÅPNER|\bLÅS|SLUTTSTYKKE|INNBORRING|BADEROMSP|TRINOL|HABO|VINDUSHASP|STORMKROK/],
  ['Festemiddel', /SKRUE|\bSKR\b|MASKINSKR|TRESKR|JUSTERSKR|SPIK|\bBOLT|MUTTER|SKIVE\b|FIRKANTSKIVE|FJÆRSKIVE|DYBEL|PLUGG|ANKER|FORANKR|\bSTIFT|DYKKERT|KRAMPE|NAGLE|BLINDNAGL|GJENGESTANG|GJ STANG|EKSPANSJON|STREKKFISK|HYLSE|MASKINSP/],
  ['Kjetting, tau og løft', /KJETTING|\bWIRE|\bTAU\b|RUNDSLING|SJAKKEL|STROPP|LASTESTRAMMER|ØYEBO|KAUS\b|LØFTEHENG/],
  ['Tak og tekking', /TAKSTEIN|TAKPAPP|\bPAPP\b|SNØFANGER|TAKSTIGE|TRINN STEIN|MØNE|TAKPLATE|JUMBOLITE|PVCPL|PLASTMO|DRYPPSTOP|UNDERTAK|GELENDER|STIGESIKRING|BORDTAK|TAKFOT|VINDSKI|TAKSTOLPLATE/],
  ['Beslag', /BESLAG|VINKEL|MINIVIN|HENGSEL|KONSOLL|BJELKESKO|STOLPESKO|STOLPESP|SØYLESKO|SIMPSON|KLAMMER|HÅNDTAK|KROK|BRAKETT|HULLPL|HULLBÅND|PERFORERT|BÅND \d/],
  ['Overflate og kjemi', /MALING|\bBEIS|LAKK|\bOLJE|TREOLJE|GJØCO|JOTUN|SPARKEL|SILIKON|FUGEMASSE|\bLIM\b|FLISLIM|BYGGSKUM|PRIMER|HEY'?DI|MØRTEL|BETONG|STØP|GRUNNING|TETTEMASSE|AKRYL|CASCO|KITT\b|SPRIT|ADBLUE|DESALIN|SURFA|BENGALACK|PAINTMASTER|PROFF SOLID|PROFF UNO|\bBASE\b|\d\s?LTR\b|SPRAY|VASELIN|PUSS\b|STØVBINDER|HAMMERITE|RENGJØR|SPYLERVÆSKE/],
  ['Plater', /OSB|KRYSSF|SPONPL|GIPS|HUNTON|TREFIB|MDF|\bPLATE|PROFFVEGG/],
  ['Lister og listverk', /LIST\b|LISTVERK|KARMLIST|GERIKT|FOTLIST|TAKLIST|KOMBILIST|HJØRNELIST|SOKKELLIST/],
  ['Golv', /\bGULV|KORKGULV|PARKETT|LAMINAT|GOLV/],
  ['Røyr og ventilasjon', /RØYKINNFØRING|RØRMANSJETT|MANSJETT|FLEXIT|VENTIL|RØR\b/],
  ['Trelast og panel', /\bGRAN\b|\bFURU\b|LEKT|KLEDNING|KLED\b|PANEL|K-VIRKE|KONSTR|IMPREGNERT|IMPREG|TERRASSE|REKTKLED|DOBBELFAL|LIMTRE|\bBJELKE/],
  ['Verktøy og forbruk', /KNIV|SAGBLAD|BAUFIL|\bBLAD\b|\bBITS|\bBOR\b|TAPE|SLIPE|HANSKE|PENSEL|MALERULL|MALERRULL|MINIRULL|RULLESETT|BØTTE|PRESENNING|SUPERBRETT|BAHCO|JORDAN|SPYLER/],
];
export function gruppeFor(it, linje){
  if (it && it.gruppe) return it.gruppe;
  const namn = String((it && it.namn) || (linje && linje.namn) || '').toUpperCase();
  for (const [g, re] of GRUPPER) if (re.test(namn)) return g;
  const e = (it && it.eining) || (linje && linje.eining);
  if (e === 'm') return 'Trelast og panel';
  return 'Anna';
}

export function stortTal(antal, eining, ip, innst = STANDARD_INNST){
  const g = (innst.storGrense && (innst.storGrense[eining] || innst.storGrense.standard)) || 1000;
  return antal >= g || antal * (ip > 0 ? ip : 0) >= (innst.storVerdi || 50000);
}

/* plan.json → seksjonar (same som planSek i appen) */
export function seksjonarFraPlan(plan){
  const sek = [], omr = [];
  if (plan && Array.isArray(plan.hallar)) plan.hallar.forEach(h => {
    omr.push({id: h.id, namn: h.namn});
    (plan.objekt || []).filter(o => o.hall === h.id && PLAN_TELJE[o.type] && o.kode).sort((a, b) => natCmp(a.kode, b.kode)).forEach(o => {
      const side = String(o.sideA || '').split('\n').map(x => x.trim()).filter(Boolean)[0] || '';
      sek.push({id: o.kode, namn: o.namn || PLAN_TELJE[o.type], omr: h.id, hall: h.namn, stad: [h.namn, side].filter(Boolean).join(' · '), type: PLAN_TELJE[o.type]});
    });
  });
  return {sek, omr};
}

/* ---------- hovudutrekninga ----------
   inn = {filer: {sti: json}, dir, telling, naa, innst, dash, feilFiler: [sti]} */
export function bygg(inn){
  const naa = inn.naa || Date.now(), dir = inn.dir.replace(/\/$/, '') + '/', innst = {...STANDARD_INNST, ...((inn.dash && inn.dash.innst) || {})};
  innst.storGrense = {...STANDARD_INNST.storGrense, ...(innst.storGrense || {})};
  const vl = (inn.filer[dir + 'vareliste.json'] || {items: {}});
  const plan = inn.filer[dir + 'plan.json'] || null;
  const dash = inn.dash || {};
  const cat = {...(vl.items || {})};
  const linjer = {}, status = {}, einingar = {};
  let meta = null, avslutta = null;
  const pre = `${dir}telling-${inn.telling}/`;
  for (const p of Object.keys(inn.filer).sort()){
    if (!p.startsWith(pre)) continue;
    const j = inn.filer[p] || {}, namn = p.slice(pre.length);
    if (j.eining && !['nullstill', 'dashbord'].includes(j.eining)){
      const d = einingar[j.eining] || (einingar[j.eining] = {id: j.eining, av: '', skrive: '', filer: 0});
      d.filer++; if (String(j.skrive || '') > d.skrive){ d.skrive = j.skrive || ''; d.av = j.av || d.av; }
    }
    if (namn.startsWith('_meta__')){
      meta = nyast(meta, j.meta); avslutta = nyast(avslutta, j.avslutta);
      for (const k in j.status || {}) status[k] = nyast(status[k], j.status[k]);
      continue;
    }
    for (const id in j.linjer || {}){ const l = j.linjer[id]; if (l && l.id) linjer[id] = nyast(linjer[id], l); }
    for (const k in j.varer || {}) cat[k] = nyast(cat[k], j.varer[k]);
  }
  const last = !!(avslutta && avslutta.status);
  const {sek: planSek, omr} = seksjonarFraPlan(plan);
  const sekBy = Object.fromEntries(planSek.map(s => [s.id, s]));

  /* linjer */
  const alle = Object.values(linjer);
  for (const l of alle){
    const it = l.key ? cat[l.key] : null;
    l._a = n0(l.antal); l._t = ms(l.tid) || ms(l.updatedAt); l._u = ms(l.updatedAt);
    const ci = !last && it && !it.deleted ? n0(it.innpris) : 0;
    l._ip = ci > 0 ? ci : (n0(l.innpris) > 0 ? n0(l.innpris) : 0);
    l._har = l._ip > 0;
    l._k = l._har ? r2(l._a * l._ip) : 0;
    l._ny = !it || !!it.manuell;
    l._gk = l.key ? 'K:' + l.key : 'N:' + String(l.namn || '').toLowerCase().trim();
    l._gr = gruppeFor(it, l);
    l._est = !!(it && it.innprisEstimert && ci > 0);
    const s = sekBy[l.sek]; l._hall = s ? s.hall : 'Ikkje i planen'; l._omr = s ? s.omr : 'X';
  }
  const akt = alle.filter(l => !l.deleted);
  const utanfor = [...new Set(akt.map(l => l.sek).filter(s => s && !sekBy[s]))].sort(natCmp);
  const sek = [...planSek];
  if (utanfor.length){ omr.push({id: 'X', namn: 'Ikkje i planen'}); utanfor.forEach(id => { const s = {id, namn: 'Ikkje lenger i planen', omr: 'X', hall: 'Ikkje i planen', stad: 'Ikkje i planen', type: ''}; sek.push(s); sekBy[id] = s; }); }

  /* aggregat */
  const grense = naa - 20 * 60000;
  const nySek = () => ({n: 0, kost: 0, varer: new Set(), ein: {}, utanPris: 0, tellarar: {}, sist: 0, forste: 0});
  const perSek = Object.fromEntries(sek.map(s => [s.id, nySek()]));
  const perTell = {}, perVare = {}, perGruppe = {}, perHall = {}, ein = {};
  let kost = 0, utanPrisLinjer = 0, ukurKost = 0, ukurN = 0;
  for (const l of akt){
    kost += l._k; ein[l.eining || 'stk'] = (ein[l.eining || 'stk'] || 0) + l._a;
    if (!l._har) utanPrisLinjer++;
    if (l.ukurant){ ukurN++; ukurKost += l._k; }
    const ps = perSek[l.sek] || (perSek[l.sek] = nySek());
    ps.n++; ps.kost += l._k; ps.varer.add(l._gk); ps.ein[l.eining || 'stk'] = (ps.ein[l.eining || 'stk'] || 0) + l._a; if (!l._har) ps.utanPris++;
    ps.tellarar[l.tellar || 'Ukjend'] = Math.max(ps.tellarar[l.tellar || 'Ukjend'] || 0, l._t);
    if (l._t > ps.sist) ps.sist = l._t; if (!ps.forste || l._t < ps.forste) ps.forste = l._t;
    const tn = l.tellar || 'Ukjend';
    const pt = perTell[tn] || (perTell[tn] = {namn: tn, n: 0, kost: 0, varer: new Set(), ein: {}, sek: {}, forste: 0, sist: 0, sistSek: '', sistVare: ''});
    pt.n++; pt.kost += l._k; pt.varer.add(l._gk); pt.ein[l.eining || 'stk'] = (pt.ein[l.eining || 'stk'] || 0) + l._a;
    pt.sek[l.sek] = Math.max(pt.sek[l.sek] || 0, l._t);
    if (!pt.forste || l._t < pt.forste) pt.forste = l._t;
    if (l._t >= pt.sist){ pt.sist = l._t; pt.sistSek = l.sek; pt.sistVare = l.namn; }
    const pv = perVare[l._gk] || (perVare[l._gk] = {gk: l._gk, key: l.key || null, namn: l.namn, eining: l.eining, gruppe: l._gr, ip: l._ip, har: l._har, antal: 0, kost: 0, ls: [], sek: new Set(), tellarar: new Set(), sist: 0, ny: l._ny, est: l._est});
    pv.antal += l._a; pv.kost += l._k; pv.ls.push(l); pv.sek.add(l.sek); pv.tellarar.add(tn); if (l._t > pv.sist) pv.sist = l._t; if (!l._har) pv.har = false;
    const pg = perGruppe[l._gr] || (perGruppe[l._gr] = {namn: l._gr, n: 0, kost: 0, varer: new Set(), utanPris: 0});
    pg.n++; pg.kost += l._k; pg.varer.add(l._gk); if (!l._har) pg.utanPris++;
    const ph = perHall[l._omr] || (perHall[l._omr] = {id: l._omr, namn: l._hall, n: 0, kost: 0});
    ph.n++; ph.kost += l._k;
  }
  const ktr = ((dash.kontrollert || {})[inn.telling]) || {};

  /* avvik */
  const avvik = [];
  const leggTil = (a) => { const k = ktr[a.id]; a.ok = k && (!a.sig || k.sig === a.sig) ? k : null; avvik.push(a); };
  const VALID = new Set(EININGAR);
  for (const pv of Object.values(perVare)) if (!pv.har){
    const ls = pv.ls.filter(l => !l._har);
    leggTil({id: 'P:' + pv.gk, type: 'pris', alvor: 'folg', tittel: 'Manglar innkjøpspris', tekst: pv.namn, gk: pv.gk, key: pv.key, sek: [...new Set(ls.map(l => l.sek))], linjer: ls.map(l => l.id), sig: null, kanKontrollerast: false});
  }
  for (const l of akt){
    const it = l.key ? cat[l.key] : null;
    if (!Number.isFinite(Number(String(l.antal).replace(',', '.'))) || l._a <= 0) leggTil({id: 'U:' + l.id, type: 'ugyldig', alvor: 'feil', tittel: 'Ugyldig mengd', tekst: `${l.namn || '(utan namn)'}: «${l.antal}»`, sek: [l.sek], linjer: [l.id], sig: String(l.antal)});
    else if (stortTal(l._a, l.eining, l._ip, innst)) leggTil({id: 'H:' + l.id, type: 'hog_mengd', alvor: 'folg', tittel: 'Unormalt høg mengd eller verdi', tekst: l.namn, sek: [l.sek], linjer: [l.id], sig: `${l._a}|${l._ip}`});
    if (!l.sek) leggTil({id: 'S:' + l.id, type: 'ugyldig', alvor: 'feil', tittel: 'Linje utan seksjon', tekst: l.namn, sek: [], linjer: [l.id], sig: ''});
    if (!String(l.namn || '').trim()) leggTil({id: 'N:' + l.id, type: 'ugyldig', alvor: 'feil', tittel: 'Linje utan varenamn', tekst: l.id, sek: [l.sek], linjer: [l.id], sig: ''});
    if (l.eining && !VALID.has(l.eining)) leggTil({id: 'E:' + l.id, type: 'ugyldig', alvor: 'feil', tittel: 'Ukjend eining', tekst: `${l.namn}: «${l.eining}»`, sek: [l.sek], linjer: [l.id], sig: l.eining});
    if (it && !it.deleted && it.eining && l.eining && it.eining !== l.eining) leggTil({id: 'M:' + l.id, type: 'eining', alvor: 'folg', tittel: 'Eining avvik frå varelista', tekst: `${l.namn}: talt i ${l.eining === 'm' ? 'lm' : l.eining === 'm2' ? 'm²' : l.eining}, varelista har ${it.eining === 'm' ? 'lm' : it.eining === 'm2' ? 'm²' : it.eining}`, sek: [l.sek], linjer: [l.id], key: l.key, sig: `${l.eining}|${it.eining}`});
    if (l._har && l._ip >= innst.hogPris) leggTil({id: 'Q:' + l.id, type: 'hog_pris', alvor: 'folg', tittel: 'Uvanleg høg einingspris', tekst: l.namn, sek: [l.sek], linjer: [l.id], sig: String(l._ip)});
    if (Math.max(l._t, l._u) > naa + 10 * 60000) leggTil({id: 'F:' + l.id, type: 'synk', alvor: 'feil', tittel: 'Tidspunkt fram i tid', tekst: `${l.namn}: klokka på eininga til ${l.tellar || 'tellaren'} går truleg feil – kan gi feil ved samanslåing`, sek: [l.sek], linjer: [l.id], sig: String(l._u)});
    if (sekBy[l.sek] && sekBy[l.sek].omr === 'X') leggTil({id: 'X:' + l.id, type: 'ugyldig', alvor: 'feil', tittel: 'Seksjonen finst ikkje i planen', tekst: `${l.namn} i ${l.sek}`, sek: [l.sek], linjer: [l.id], sig: l.sek});
  }
  for (const pv of Object.values(perVare)){
    if (pv.est && pv.har) leggTil({id: 'T:' + pv.gk, type: 'estimert', alvor: 'folg', tittel: 'Innkjøpsprisen er anslått', tekst: pv.namn, gk: pv.gk, key: pv.key, sek: [...pv.sek], linjer: pv.ls.map(l => l.id), sig: String(pv.ip)});
    if (pv.ls.length < 2) continue;
    const perS = {};
    pv.ls.forEach(l => (perS[l.sek] || (perS[l.sek] = [])).push(l));
    for (const s in perS){
      const ls = perS[s]; if (ls.length < 2) continue;
      const sig = ls.map(l => l.id + ':' + l._a).sort().join(',');
      if (new Set(ls.map(l => l.tellar)).size > 1) leggTil({id: `D:${pv.gk}|${s}`, type: 'dobbel', alvor: 'folg', tittel: 'Mogleg dobbeltelling', tekst: `${pv.namn} – talt av ${[...new Set(ls.map(l => l.tellar))].join(' og ')} i ${s}`, gk: pv.gk, sek: [s], linjer: ls.map(l => l.id), sig});
      else {
        const t = ls.map(l => l._t).sort((a, b) => a - b);
        if (t.some((x, i) => i && x - t[i - 1] < 10 * 60000)) leggTil({id: `R:${pv.gk}|${s}`, type: 'dobbel_reg', alvor: 'folg', tittel: 'Same vare registrert fleire gonger', tekst: `${pv.namn} – ${ls.length} linjer frå ${ls[0].tellar || 'same tellar'} i ${s} innan 10 min`, gk: pv.gk, sek: [s], linjer: ls.map(l => l.id), sig});
      }
    }
    if (Object.keys(perS).length > 1) avvik.push({id: 'I:' + pv.gk, type: 'info_fleire', alvor: 'info', tittel: 'Talt i fleire seksjonar', tekst: `${pv.namn} – ${Object.keys(perS).sort(natCmp).join(', ')}`, gk: pv.gk, sek: Object.keys(perS), linjer: pv.ls.map(l => l.id), ok: null});
  }
  for (const s of sek){
    const st = status[s.id], ps = perSek[s.id];
    if (!last && ps && ps.n && !(st && st.ferdig) && naa - ps.sist > innst.stillstandMin * 60000)
      leggTil({id: 'Z:' + s.id, type: 'stillstand', alvor: 'folg', tittel: 'Uferdig seksjon utan aktivitet', tekst: `${s.id} ${s.namn}: påbyrja, men inga registrering sidan ${new Date(ps.sist).toLocaleString('nb-NO', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}`, sek: [s.id], linjer: [], sig: String(ps.sist)});
  }
  (inn.feilFiler || []).forEach(p => leggTil({id: 'L:' + p, type: 'synk', alvor: 'feil', tittel: 'Fil kunne ikkje lesast', tekst: p, sek: [], linjer: [], sig: ''}));
  const opne = avvik.filter(a => a.alvor !== 'info' && !a.ok);

  /* status per seksjon (fargar etter spesifikasjonen) */
  const stSek = id => { const st = status[id], ps = perSek[id]; return st && st.ferdig ? 'ferdig' : (ps && ps.n ? 'pab' : 'ikkje'); };
  const sekAvvik = {};
  opne.forEach(a => (a.sek || []).forEach(s => { const x = sekAvvik[s] || (sekAvvik[s] = {feil: 0, folg: 0}); x[a.alvor]++; }));
  const fargeSek = id => { const x = sekAvvik[id]; if (x && x.feil) return 'raud'; if (x && x.folg) return 'oransje'; const s = stSek(id); return s === 'ferdig' ? 'gron' : s === 'pab' ? 'bla' : 'gra'; };
  const ferdig = sek.filter(s => stSek(s.id) === 'ferdig').length, pab = sek.filter(s => stSek(s.id) === 'pab').length;
  const godkjende = sek.filter(s => status[s.id] && status[s.id].ferdig && status[s.id].godkjent).length;

  /* tempo i dag */
  const idag = new Date(naa); idag.setHours(0, 0, 0, 0);
  const perTime = Array.from({length: 24}, () => ({n: 0, kost: 0}));
  akt.forEach(l => { if (l._t >= idag.getTime() && l._t <= naa + 60000){ const h = new Date(l._t).getHours(); perTime[h].n++; perTime[h].kost += l._k; } });

  return {
    naa, innst, meta: meta || {}, avslutta: avslutta || {status: false}, last, status, plan, cat, alle, akt, sek, sekBy, omr, einingar,
    perSek, perTell, perVare, perGruppe, perHall, perTime, ein,
    tot: {kost: r2(kost), linjer: akt.length, varer: Object.keys(perVare).length, einingar: Object.values(ein).reduce((a, b) => a + b, 0), utanPrisLinjer, utanPrisVarer: Object.values(perVare).filter(v => !v.har).length, ukurN, ukurKost: r2(ukurKost),
      aktive: Object.values(perTell).filter(t => t.sist > grense).length, sisteTime: akt.filter(l => l._t > naa - 3600000).length, siste: akt.reduce((m, l) => Math.max(m, l._u, l._t), 0)},
    avvik, opne, stSek, fargeSek, sekAvvik,
    framdrift: {ferdig, pab, ikkje: sek.length - ferdig - pab, tal: sek.length, godkjende, pst: sek.length ? ferdig / sek.length * 100 : 0},
    hendingar: (opt) => hendingar({linjer: alle, status, avslutta, cat, dash, telling: inn.telling, sekBy, commits: opt && opt.commits})
  };
}

/* ---------- aktivitetslogg ----------
   Bygd frå dataa: nye linjer, endringar (linja sin `hist`), slettingar, start i seksjon,
   ferdig/opna/godkjend seksjon, avslutting, prisendringar (`prisHist` på varer)
   og loggen til kontrollsenteret (dashbord.json). */
export function hendingar({linjer, status, avslutta, cat, dash, telling, sekBy, commits}){
  const ut = [];
  const h = (tid, type, av, tekst, x = {}) => { if (ms(tid)) ut.push({tid: ms(tid), type, av: av || '', tekst, ...x}); };
  const start = {};
  const slettaGrupper = {};
  for (const l of linjer){
    const t0 = ms(l.tid);
    h(t0, 'ny', l.tellar, `registrerte ${l.namn}`, {sek: l.sek, linje: l.id, til: `${l.hist && l.hist.length ? l.hist[0].antal : l.antal} ${einT(l.hist && l.hist.length ? l.hist[0].eining || l.eining : l.eining)}`});
    const k = `${l.tellar}|${l.sek}`; if (l.sek && l.tellar && (!start[k] || t0 < start[k].tid)) start[k] = {tid: t0, av: l.tellar, sek: l.sek};
    const hs = l.hist || [];
    hs.forEach((gml, i) => {
      const nyV = hs[i + 1] || l, tid = hs[i + 1] ? hs[i + 1].tid : l.updatedAt, av = hs[i + 1] ? hs[i + 1].av : (l.endraAv || l.tellar);
      const d = [];
      if (String(gml.antal) !== String(nyV.antal) || gml.eining !== nyV.eining) d.push(`mengd ${gml.antal} ${einT(gml.eining)} → ${nyV.antal} ${einT(nyV.eining)}`);
      if (gml.sek && nyV.sek && gml.sek !== nyV.sek) d.push(`flytta ${gml.sek} → ${nyV.sek}`);
      if (gml.namn && nyV.namn && gml.namn !== nyV.namn) d.push(`namn «${gml.namn}» → «${nyV.namn}»`);
      if (n0(gml.innpris) !== n0(nyV.innpris) && (gml.innpris != null || nyV.innpris != null)) d.push(`linjepris ${gml.innpris ?? '–'} → ${nyV.innpris ?? '–'}`);
      h(tid, 'endra', av, `endra ${nyV.namn || l.namn}${d.length ? ': ' + d.join(', ') : ''}`, {sek: nyV.sek || l.sek, linje: l.id, fra: gml, tilV: {antal: nyV.antal, eining: nyV.eining, sek: nyV.sek, namn: nyV.namn, innpris: nyV.innpris}});
    });
    if (l.deleted){
      if (!l.endraAv){ const g = String(l.updatedAt || '').slice(0, 19); (slettaGrupper[g] || (slettaGrupper[g] = [])).push(l); }
      else h(l.updatedAt, 'sletta', l.endraAv, `sletta ${l.namn} (${l.antal} ${einT(l.eining)})`, {sek: l.sek, linje: l.id});
    }
  }
  for (const g in slettaGrupper){
    const ls = slettaGrupper[g];
    if (ls.length > 3) h(ls[0].updatedAt, 'sletta', ls[0].av || 'Administrator', `${ls.length} linjer sletta samstundes (nullstilling eller opprydding)`, {sek: ''});
    else ls.forEach(l => h(l.updatedAt, 'sletta', '', `sletta ${l.namn} (${l.antal} ${einT(l.eining)})`, {sek: l.sek, linje: l.id}));
  }
  Object.values(start).forEach(s => h(s.tid, 'start', s.av, `starta teljing i ${s.sek}${sekBy && sekBy[s.sek] ? ' ' + sekBy[s.sek].namn : ''}`, {sek: s.sek}));
  /* status-hendingar som kontrollsenteret alt har logga (med ref = tidspunktet i statusen), blir ikkje viste to gonger */
  const logga = new Set(((dash && dash.logg) || []).filter(e => e.ref).map(e => `${e.type}|${e.sek}|${e.ref}`));
  const sh = (tid, type, av, tekst, sek) => { if (!logga.has(`${type}|${sek}|${tid}`)) h(tid, type, av, tekst, {sek}); };
  for (const id in status){
    const st = status[id]; if (!st) continue;
    if (st.ferdig) sh(st.tid || st.updatedAt, 'ferdig', st.av, `merka ${id} som ferdig`, id);
    else if (st.av) sh(st.tid || st.updatedAt, 'opna', st.opnaAv || st.av, `opna ${id} igjen${st.grunn ? ': ' + st.grunn : ''}`, id);
    if (st.ferdig && st.godkjent) sh(st.godkjentTid, 'godkjent', st.godkjentAv, `godkjende ${id}`, id);
  }
  if (avslutta && avslutta.status) sh(avslutta.tid || avslutta.updatedAt, 'avslutta', avslutta.av, 'godkjende og låste varetellinga', '');
  else if (avslutta && (avslutta.opnaAv || avslutta.av)) sh(avslutta.opnaTid || avslutta.tid || avslutta.updatedAt, 'opna_telling', avslutta.opnaAv || avslutta.av, `opna varetellinga igjen${avslutta.grunn ? ': ' + avslutta.grunn : ''}`, '');
  for (const k in cat){
    const it = cat[k]; if (!it || !it.prisHist) continue;
    it.prisHist.forEach(p => h(p.tid, 'pris', p.av, `${p.fra == null || !(p.fra > 0) ? 'la inn' : 'endra'} innkjøpspris for ${it.namn}: ${p.fra == null || !(p.fra > 0) ? '–' : p.fra} → ${p.til}`, {key: k, fra: p.fra, til: p.til}));
  }
  ((dash && dash.logg) || []).filter(e => !e.telling || e.telling === telling).forEach(e => h(e.tid, e.type || 'kontroll', e.av, e.tekst, {sek: e.sek || ''}));
  (commits || []).forEach(c => { const t = c.commit && c.commit.author && c.commit.author.date; h(t, 'synk', ((c.commit.message || '').match(/\(([^)]+)\)\s*$/) || [])[1] || '', `lagra: ${(c.commit.message || '').split('\n')[0]}`); });
  return ut.sort((a, b) => b.tid - a.tid);
}

/* ---------- ferdigstilling ---------- */
export function sjekkliste(R, {pending = null} = {}){
  return [
    {k: 'seksjonar', ok: R.framdrift.ferdig === R.framdrift.tal && R.framdrift.tal > 0, tekst: `${R.framdrift.ferdig} av ${R.framdrift.tal} seksjonar er ferdige`, lenkje: '#/seksjonar?status=ikkje-ferdig'},
    {k: 'pris', ok: R.tot.utanPrisVarer === 0, tekst: R.tot.utanPrisVarer ? `${R.tot.utanPrisVarer} varer (${R.tot.utanPrisLinjer} linjer) manglar innkjøpspris` : 'Alle varer har innkjøpspris', lenkje: '#/utanpris'},
    {k: 'avvik', ok: R.opne.filter(a => a.type !== 'pris').length === 0, tekst: `${R.opne.filter(a => a.type !== 'pris').length} ubehandla avvik`, lenkje: '#/avvik'},
    {k: 'synk', ok: pending === 0, tekst: pending == null ? 'Sjå at alle einingar viser «✓ Alt delt» i appen' : pending ? `${pending} filer ventar` : 'Alt er synkronisert', lenkje: '#/live', manuell: pending == null}
  ];
}

/* rad for eksport/rapport av ei linje */
export function linjeRad(l, R){
  const s = R.sekBy[l.sek];
  return {Seksjon: l.sek || '', Plassering: s ? s.stad : '', Varenr: l.varenr || '', Strekkode: l.ean || '', Vare: l.namn || '', Varegruppe: l._gr, Mengd: l._a, Eining: l.eining === 'm' ? 'lm' : l.eining === 'm2' ? 'm²' : (l.eining || 'stk'),
    'Innkjøpspris eks. mva': l._har ? l._ip : null, 'Kostverdi': l._k, 'Manglar pris': l._har ? '' : 'Ja', Ukurant: l.ukurant ? 'Ja' : '', 'Ikkje i varelista': l._ny ? 'Ja' : '', Tellar: l.tellar || '', Tid: l._t ? new Date(l._t).toLocaleString('nb-NO') : '', Merknad: l.merknad || ''};
}
