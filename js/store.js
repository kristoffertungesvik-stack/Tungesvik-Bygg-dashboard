/* Tilstand, henting og lagring.
   Les: heile data-mappa via git-treet (ETag) + berre filer som er endra (blob-sha).
   Skriv (berre administrator, bak PIN):
     data/vareliste.json                         pris, namn, gruppe, godkjenning per vare (+ prisHist)
     data/telling-<id>/<seksjon>__dashbord.json  retta/flytta/sletta linjer (+ hist)
     data/telling-<id>/_meta__dashbord.json      seksjonsstatus (ferdig/opna/godkjend) og avslutting
     data/dashbord.json                          PIN (hash), kontrollerte avvik, innstillingar, logg
   Appane slår alt saman etter updatedAt (nyaste vinn), så endringane går begge vegar. */
import * as GH from './gh.js';
import {bygg} from './data.js';
import {nowISO, r2} from './util.js';

const K = {gh: 'tbd-github', tok: 'tbd-token', tell: 'tbd-telling', pin: 'tbd-pin', namn: 'tbd-namn', tema: 'tbd-tema', intervall: 'tbd-intervall', kol: 'tbd-kol'};
export {K};
export function lsJSON(k){ try{ const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); }catch(e){ return null; } }
export function lsRaw(k){ try{ const v = localStorage.getItem(k); if (!v) return ''; try{ const p = JSON.parse(v); return typeof p === 'string' ? p : v; }catch(e){ return v; } }catch(e){ return ''; } }
export function lsSet(k, v){ try{ if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }catch(e){} }

export function cfg(){
  const eigen = lsJSON(K.gh), app = lsJSON('tb-github');
  const c = eigen && eigen.owner ? {...eigen, kjelde: 'dashbord'} : (app && app.owner ? {...app, kjelde: 'app'} : null);
  if (!c) return null;
  const tok = c.kjelde === 'dashbord' ? lsRaw(K.tok) : lsRaw('tb-gh-token');
  return tok ? {branch: 'main', dir: 'data', ...c, tok, d: String(c.dir || 'data').replace(/\/$/, '')} : null;
}
export const minNamn = () => lsRaw(K.namn) || lsRaw('tb-tellar') || 'Administrator';

export const S = {
  filer: {}, blob: {}, feilFiler: [], treSha: '', telling: null, tellingar: [], commits: [], repo: null, runs: null, issues: null,
  sist: null, feil: '', hentar: false, treig: 0, R: null, endra: 0, pinOk: false, lagrar: 0, lytt: new Set()
};
const varsle = () => S.lytt.forEach(f => { try{ f(); }catch(e){ console.error(e); } });
export const lytt = f => S.lytt.add(f);

export const dashSti = () => cfg().d + '/dashbord.json';
export const dash = () => S.filer[dashSti()] || {v: 1, kontrollert: {}};

export function rekn(){
  const c = cfg(); if (!c || !S.telling) return null;
  S.R = bygg({filer: S.filer, dir: c.d, telling: S.telling, naa: Date.now(), dash: dash(), feilFiler: S.feilFiler});
  return S.R;
}

export async function hent({tving = false} = {}){
  const c = cfg(); if (!c || S.hentar) return;
  S.hentar = true; varsle();
  try{
    const treigNo = !S.repo || Date.now() - S.treig > 10 * 60000;
    if (treigNo) S.repo = await GH.hentJSON(c, '', {etagBruk: false});
    const tre = await GH.hentJSON(c, `/git/trees/${encodeURIComponent(c.branch)}?recursive=1`);
    const dir = c.d + '/';
    if (tving || tre.sha !== S.treSha){
      const alle = (tre.tree || []).filter(e => e.type === 'blob' && e.path.startsWith(dir) && /\.json$/i.test(e.path));
      S.tellingar = [...new Set(alle.map(e => (/\/telling-([^/]+)\//.exec(e.path) || [])[1]).filter(Boolean))].sort();
      const onskt = String(lsJSON(K.tell) || lsJSON('tb-aktiv') || '');
      S.telling = S.tellingar.includes(onskt) ? onskt : S.tellingar[S.tellingar.length - 1] || null;
      const trengst = alle.filter(e => [dir + 'vareliste.json', dir + 'plan.json', dir + 'dashbord.json'].includes(e.path) || (S.telling && e.path.startsWith(`${dir}telling-${S.telling}/`)));
      const finst = new Set(trengst.map(e => e.path));
      for (const p in S.filer) if (!finst.has(p)){ delete S.filer[p]; delete S.blob[p]; }
      const endra = trengst.filter(e => S.blob[e.path] !== e.sha);
      const feil = [];
      let i = 0;
      await Promise.all(Array.from({length: Math.min(6, endra.length)}, async () => {
        while (i < endra.length){
          const e = endra[i++];
          try{ S.filer[e.path] = JSON.parse(await GH.hentFil(c, e.path)); S.blob[e.path] = e.sha; }
          catch(x){ if (x.nett || x.status) throw x; feil.push(e.path); }
        }
      }));
      S.feilFiler = feil;
      S.treSha = tre.sha; S.endra = Date.now();
    }
    S.commits = await GH.hentJSON(c, `/commits?sha=${encodeURIComponent(c.branch)}&per_page=30`).catch(() => S.commits);
    if (treigNo){
      S.treig = Date.now();
      S.runs = await GH.hentJSON(c, '/actions/workflows/backup.yml/runs?per_page=5').then(j => ({ok: true, liste: j.workflow_runs || []})).catch(e => ({ok: false, status: e.status}));
      S.issues = await GH.hentJSON(c, '/issues?state=open&labels=backup-varsel&per_page=10').then(j => ({ok: true, liste: j})).catch(e => ({ok: false, status: e.status}));
    }
    S.feil = ''; S.sist = new Date();
    rekn();
  }catch(e){ S.feil = e.message || String(e); }
  S.hentar = false; varsle();
}

/* ---------- lagring ---------- */
async function skriv(sti, endre, melding){
  const c = cfg();
  S.lagrar++; varsle();
  try{
    const {json} = await GH.endreFil(c, sti, endre, melding);
    if (json){ S.filer[sti] = json; S.blob[sti] = '(lokal)'; }
    rekn();
    return json;
  }finally{ S.lagrar--; varsle(); }
}
export const meldingFor = tekst => `Kontrollsenter: ${tekst} (${minNamn()})`;

/* varer: endringar per nøkkel. Ny vare når e.k === k og vara ikkje finst. Innkjøpspris blir logga i prisHist. */
export async function lagreVarer(endringar, tekst){
  const no = nowISO(), av = minNamn();
  return skriv(cfg().d + '/vareliste.json', vl => {
    if (!vl || !vl.items) throw new Error('Fann ikkje varelista');
    for (const k in endringar){
      const gml = vl.items[k], e = {...endringar[k]};
      if (!gml){ if (e.k === k) vl.items[k] = {...e, updatedAt: no}; continue; }
      if ('innpris' in e){
        const fra = gml.innpris == null || gml.innpris === '' ? null : Number(gml.innpris), til = e.innpris == null ? null : r2(Number(e.innpris));
        if (fra !== til) e.prisHist = [...(gml.prisHist || []), {tid: no, av, fra, til}].slice(-10);
        e.innpris = til;
      }
      vl.items[k] = {...gml, ...e, updatedAt: no};
    }
    return vl;
  }, meldingFor(tekst));
}

/* linjer: skriv kopiar med ny updatedAt i <seksjon>__dashbord.json (gruppert på seksjonen linja ligg i no).
   Endring i mengd, eining, seksjon, namn eller pris blir logga i linja sin hist. */
const SPOR = ['antal', 'eining', 'sek', 'namn', 'innpris'];
export async function lagreLinjer(linjer, tekst, {hist = true} = {}){
  const c = cfg(), no = nowISO(), av = minNamn(), per = {};
  for (const ny of linjer){
    const gml = S.R && S.R.alle.find(l => l.id === ny.id);
    const rein = {}; for (const k in ny) if (!k.startsWith('_')) rein[k] = ny[k];
    if (hist && gml && SPOR.some(f => String(gml[f] ?? '') !== String(rein[f] ?? '')))
      rein.hist = [...(gml.hist || []), {tid: gml.updatedAt, av: gml.endraAv || gml.tellar, antal: gml.antal, eining: gml.eining, innpris: gml.innpris, sek: gml.sek, namn: gml.namn}].slice(-10);
    if (gml && gml.sek !== rein.sek) rein.flyttaFra = gml.sek;
    rein.updatedAt = no; rein.endraAv = av;
    (per[rein.sek] || (per[rein.sek] = [])).push(rein);
  }
  for (const sek in per){
    await skriv(`${c.d}/telling-${S.telling}/${sek}__dashbord.json`, j => {
      const f = j || {v: 2, telling: S.telling, eining: 'dashbord', sek, linjer: {}, varer: {}};
      f.av = av; f.skrive = no; f.linjer = f.linjer || {};
      per[sek].forEach(l => { f.linjer[l.id] = l; });
      return f;
    }, meldingFor(tekst));
  }
}

/* seksjonsstatus og avslutting i _meta__dashbord.json */
export async function lagreMeta(endre, tekst){
  const c = cfg(), no = nowISO();
  return skriv(`${c.d}/telling-${S.telling}/_meta__dashbord.json`, j => {
    const f = j || {v: 2, id: S.telling, telling: S.telling, eining: 'dashbord', status: {}};
    f.status = f.status || {}; f.av = minNamn(); f.skrive = no;
    endre(f, no); return f;
  }, meldingFor(tekst));
}

/* dashbord.json: PIN, kontrollerte avvik, innstillingar og logg */
export async function lagreDash(endre, tekst, logg){
  return skriv(dashSti(), j => {
    const d = j || {v: 1, kontrollert: {}};
    endre(d);
    if (logg) d.logg = [...(d.logg || []), {tid: nowISO(), av: minNamn(), telling: S.telling, ...logg}].slice(-1000);
    return d;
  }, meldingFor(tekst));
}

/* ---------- PIN ---------- */
export async function sha256(t){ const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); }
export function pinStatus(){ const d = dash(); if (!d.pin) return 'manglar'; return lsRaw(K.pin) === d.pin.hash ? 'ok' : 'last'; }
export async function sjekkPin(pin){ const d = dash(); if (!d.pin) return false; return (await sha256(d.pin.salt + ':' + pin)) === d.pin.hash; }
export async function lagPin(pin){
  const salt = [...crypto.getRandomValues(new Uint32Array(2))].join('-'), hash = await sha256(salt + ':' + pin);
  await lagreDash(d => { d.pin = {salt, hash, av: minNamn(), tid: nowISO()}; }, 'ny PIN-kode', {type: 'innstilling', tekst: 'sette ny PIN-kode for kontrollsenteret'});
  lsSet(K.pin, hash);
}
