/* GitHub-klient for kontrollsenteret.
   - Lesing med ETag: svar 304 («ikkje endra») kostar ingenting av GitHub-kvoten, så sida kan
     sjekke ofte (sanntid utan eigen tenar).
   - Skriving med sha: kvar endring les fila rett før og sender sha med. Har nokon andre lagra
     i mellomtida (409/422), blir fila lesen på nytt og endringa lagt oppå – ingenting blir skrive over. */
import {sov} from './util.js';

export const status = {kvote: null, kvoteMax: null, nett: true, sistFeil: ''};
const etag = new Map();   // url → {etag, json}

const encPath = p => p.split('/').map(encodeURIComponent).join('/');
const base = c => `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`;

async function kall(c, url, opt = {}){
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), opt.tid || 45000);
  let r;
  try{
    r = await fetch(url, {cache: 'no-store', signal: ctl.signal, method: opt.method || 'GET', body: opt.body,
      headers: {Authorization: 'Bearer ' + c.tok, Accept: opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(opt.body ? {'Content-Type': 'application/json'} : {}), ...(opt.headers || {})}});
    status.nett = true;
  }catch(e){
    status.nett = navigator.onLine !== false && e.name === 'AbortError';
    throw Object.assign(new Error(e.name === 'AbortError' ? 'GitHub svarte ikkje (dårleg nett?)' : 'Ikkje kontakt med GitHub – sjekk nettet'), {nett: true});
  }finally{ clearTimeout(tm); }
  const rem = r.headers.get('x-ratelimit-remaining'), lim = r.headers.get('x-ratelimit-limit');
  if (rem != null){ status.kvote = +rem; status.kvoteMax = +lim; }
  return r;
}
function feilFra(r, kva){
  const e = new Error(r.status === 401 ? 'Nøkkelen er ugyldig eller utgått' : r.status === 403 && status.kvote === 0 ? 'GitHub-kvoten er brukt opp denne timen – ventar' : r.status === 404 ? `Fann ikkje ${kva || 'repoet'} (eller nøkkelen har ikkje tilgang)` : `GitHub svarte ${r.status}${kva ? ' (' + kva + ')' : ''}`);
  e.status = r.status; return e;
}

/* GET JSON med ETag (304 → lagra svar) */
export async function hentJSON(c, sti, {etagBruk = true} = {}){
  const url = base(c) + sti, e = etagBruk && etag.get(url);
  const r = await kall(c, url, {headers: e ? {'If-None-Match': e.etag} : {}});
  if (r.status === 304 && e) return e.json;
  if (!r.ok) throw feilFra(r, sti);
  const json = await r.json(), t = r.headers.get('etag');
  if (etagBruk && t) etag.set(url, {etag: t, json});
  return json;
}
/* rå filinnhald (fungerer òg for filer over 1 MB) */
export async function hentFil(c, sti){
  const r = await kall(c, `${base(c)}/contents/${encPath(sti)}?ref=${encodeURIComponent(c.branch)}`, {raw: true});
  if (!r.ok) throw feilFra(r, sti);
  return r.text();
}
function b64(str){ const b = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
function fraB64(s){ const bin = atob(String(s).replace(/\s/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); }

async function lesMedSha(c, sti){
  const url = `${base(c)}/contents/${encPath(sti)}?ref=${encodeURIComponent(c.branch)}&_=${Date.now()}`;
  const r = await kall(c, url);
  if (r.status === 404) return {sha: null, json: null};
  if (!r.ok) throw feilFra(r, sti);
  const m = await r.json();
  const txt = m.encoding === 'base64' && m.content ? fraB64(m.content) : await hentFil(c, sti);
  return {sha: m.sha, json: JSON.parse(txt)};
}
/* endre ei fil trygt. endre(json|null) → ny json, eller null for «ingen endring».
   Returnerer {json, sha}. */
export async function endreFil(c, sti, endre, melding){
  for (let forsok = 0; forsok < 6; forsok++){
    const {sha, json} = await lesMedSha(c, sti);
    const ny = endre(json ? JSON.parse(JSON.stringify(json)) : null);
    if (ny == null) return {json, sha};
    const body = JSON.stringify({message: melding, content: b64(JSON.stringify(ny)), branch: c.branch, ...(sha ? {sha} : {})});
    const r = await kall(c, `${base(c)}/contents/${encPath(sti)}`, {method: 'PUT', body, tid: 90000});
    if (r.ok){ const j = await r.json(); return {json: ny, sha: j.content && j.content.sha}; }
    if (r.status === 409 || r.status === 422){ await sov(500 + forsok * 700 + Math.random() * 400); continue; }
    if (r.status === 403 || r.status === 404) throw Object.assign(new Error('Nøkkelen har ikkje skrivetilgang til data-repoet («Contents: Read and write» trengst)'), {status: r.status});
    throw feilFra(r, 'lagring');
  }
  throw new Error('Fila vart endra av andre fleire gonger på rad – prøv igjen om litt');
}
