/* Testar for reknekjerna. Køyr: node --test tests/ */
import test from 'node:test';
import assert from 'node:assert/strict';
import {bygg, gruppeFor, stortTal, hendingar, sjekkliste} from '../js/data.js';

const NO = Date.parse('2026-12-16T10:00:00Z');
const t = min => new Date(NO - min * 60000).toISOString();
const plan = {hallar: [{id: 'h1', namn: 'Lagerhall'}, {id: 'h2', namn: 'Ute'}], objekt: [
  {id: 'o1', hall: 'h1', type: 'reol', kode: 'A01', namn: 'Listerom', sideA: 'Venstre side'},
  {id: 'o2', hall: 'h1', type: 'hylle', kode: 'A02', namn: ''},
  {id: 'o3', hall: 'h2', type: 'sone', kode: 'F01', namn: 'Diverse'},
  {id: 'o4', hall: 'h2', type: 'dor', kode: '', namn: 'Dør'}]};
const vare = (k, o) => ({k, namn: 'Vare ' + k, eining: 'stk', innpris: 10, ean: [], varenr: '', mva: 25, manuell: false, updatedAt: t(600), ...o});
const linje = (id, o) => ({id, sek: 'A01', key: 'V1', namn: 'Vare V1', eining: 'stk', antal: 2, innpris: 10, tellar: 'Kari', tid: t(30), updatedAt: t(30), deleted: false, ...o});
function data({items = {}, filer = {}, dash = {}} = {}){
  return bygg({filer: {'data/vareliste.json': {items}, 'data/plan.json': plan, ...filer}, dir: 'data', telling: '2026', naa: NO, dash});
}

test('seksjonar frå planen, dører blir ikkje med', () => {
  const R = data();
  assert.deepEqual(R.sek.map(s => s.id), ['A01', 'A02', 'F01']);
  assert.equal(R.sekBy.A02.namn, 'Hylle');
  assert.equal(R.sekBy.A01.stad, 'Lagerhall · Venstre side');
});

test('nyaste versjon av ei linje vinn på tvers av filer', () => {
  const R = data({items: {V1: vare('V1')}, filer: {
    'data/telling-2026/A01__ein.json': {eining: 'ein', linjer: {x: linje('x', {antal: 2, updatedAt: t(30)})}},
    'data/telling-2026/A01__to.json': {eining: 'to', linjer: {x: linje('x', {antal: 5, updatedAt: t(10)})}}}});
  assert.equal(R.akt.length, 1);
  assert.equal(R.akt[0]._a, 5);
  assert.equal(R.tot.kost, 50);
});

test('innkjøpspris: varelista først, så linja; 0 kr = manglar pris', () => {
  const R = data({items: {V1: vare('V1', {innpris: 12.5}), V2: vare('V2', {innpris: 0}), V3: vare('V3', {innpris: null})}, filer: {
    'data/telling-2026/A01__a.json': {eining: 'a', linjer: {
      a: linje('a', {key: 'V1', innpris: 99, antal: 4}),
      b: linje('b', {key: 'V2', innpris: 7, antal: 3}),
      c: linje('c', {key: 'V3', innpris: 0, antal: 1}),
      d: linje('d', {key: null, namn: 'Ukjend', innpris: null, antal: 2})}}}});
  const by = Object.fromEntries(R.akt.map(l => [l.id, l]));
  assert.equal(by.a._ip, 12.5); assert.equal(by.a._k, 50);
  assert.equal(by.b._ip, 7);
  assert.equal(by.c._har, false); assert.equal(by.c._k, 0);
  assert.equal(by.d._har, false); assert.equal(by.d._ny, true);
  assert.equal(R.tot.utanPrisLinjer, 2);
  assert.equal(R.tot.utanPrisVarer, 2);
  assert.ok(R.opne.some(a => a.type === 'pris' && a.gk === 'K:V3'));
});

test('avslutta teljing: berre prisen på linja gjeld', () => {
  const R = data({items: {V1: vare('V1', {innpris: 20})}, filer: {
    'data/telling-2026/_meta__a.json': {eining: 'a', avslutta: {status: true, av: 'K', tid: t(5), updatedAt: t(5)}},
    'data/telling-2026/A01__a.json': {eining: 'a', linjer: {a: linje('a', {innpris: 15, antal: 2})}}}});
  assert.equal(R.last, true);
  assert.equal(R.akt[0]._ip, 15);
  assert.equal(R.tot.kost, 30);
});

test('sletta linjer tel ikkje', () => {
  const R = data({items: {V1: vare('V1')}, filer: {'data/telling-2026/A01__a.json': {eining: 'a', linjer: {a: linje('a'), b: linje('b', {deleted: true})}}}});
  assert.equal(R.tot.linjer, 1);
});

test('varegrupper', () => {
  assert.equal(gruppeFor({namn: 'TERRASSESKRUE IMPREGX4 4,2X55'}), 'Festemiddel');
  assert.equal(gruppeFor({namn: 'GLAVA PROFF 34 PLATE 150X570X1200MM'}), 'Isolasjon');
  assert.equal(gruppeFor({namn: 'RENNEKROK KORT SORT'}), 'Takrenner og nedløp');
  assert.equal(gruppeFor({namn: 'OSBPL 3 18X2400X1200'}), 'Plater');
  assert.equal(gruppeFor({namn: 'FURU 23X048 LEKT'}), 'Trelast og panel');
  assert.equal(gruppeFor({namn: 'Noko heilt anna', eining: 'm'}), 'Trelast og panel');
  assert.equal(gruppeFor({namn: 'Noko heilt anna', eining: 'stk'}), 'Anna');
  assert.equal(gruppeFor({namn: 'GRAN', gruppe: 'Eiga gruppe'}), 'Eiga gruppe');
});

test('stor mengd og verdi', () => {
  assert.equal(stortTal(999, 'stk', 1), false);
  assert.equal(stortTal(1000, 'stk', 1), true);
  assert.equal(stortTal(2999, 'm', 1), false);
  assert.equal(stortTal(10, 'pk', 5000), true);
});

test('dobbeltelling: same seksjon og to tellarar = avvik; fleire seksjonar = berre info', () => {
  const R = data({items: {V1: vare('V1')}, filer: {'data/telling-2026/A01__a.json': {eining: 'a', linjer: {
    a: linje('a', {tellar: 'Kari'}), b: linje('b', {tellar: 'Ola'}), c: linje('c', {sek: 'A02', tellar: 'Kari'})}}}});
  const d = R.avvik.filter(a => a.type === 'dobbel');
  assert.equal(d.length, 1); assert.deepEqual(d[0].sek, ['A01']);
  const info = R.avvik.filter(a => a.type === 'info_fleire');
  assert.equal(info.length, 1);
  assert.ok(!R.opne.some(a => a.type === 'info_fleire'));
});

test('kontrollert avvik er lukka til dataa endrar seg', () => {
  const filer = {'data/telling-2026/A01__a.json': {eining: 'a', linjer: {a: linje('a', {antal: 5000})}}};
  const R1 = data({items: {V1: vare('V1', {innpris: 1})}, filer});
  const a = R1.opne.find(x => x.type === 'hog_mengd'); assert.ok(a);
  const dash = {kontrollert: {2026: {[a.id]: {av: 'K', tid: t(1), sig: a.sig}}}};
  const R2 = data({items: {V1: vare('V1', {innpris: 1})}, filer, dash});
  assert.ok(!R2.opne.some(x => x.type === 'hog_mengd'));
  filer['data/telling-2026/A01__a.json'].linjer.a.antal = 6000;
  const R3 = data({items: {V1: vare('V1', {innpris: 1})}, filer, dash});
  assert.ok(R3.opne.some(x => x.type === 'hog_mengd'));
});

test('eining avvik frå varelista', () => {
  const R = data({items: {V1: vare('V1', {eining: 'pk'})}, filer: {'data/telling-2026/A01__a.json': {eining: 'a', linjer: {a: linje('a', {eining: 'm2'})}}}});
  assert.ok(R.opne.some(a => a.type === 'eining'));
});

test('status og fargar per seksjon', () => {
  const R = data({items: {V1: vare('V1'), V2: vare('V2', {innpris: 0})}, filer: {
    'data/telling-2026/_meta__a.json': {eining: 'a', status: {A01: {ferdig: true, av: 'Kari', tid: t(5), updatedAt: t(5)}}},
    'data/telling-2026/A01__a.json': {eining: 'a', linjer: {a: linje('a')}},
    'data/telling-2026/A02__a.json': {eining: 'a', linjer: {b: linje('b', {sek: 'A02', key: 'V2', innpris: 0})}}}});
  assert.equal(R.stSek('A01'), 'ferdig'); assert.equal(R.fargeSek('A01'), 'gron');
  assert.equal(R.stSek('A02'), 'pab'); assert.equal(R.fargeSek('A02'), 'oransje');
  assert.equal(R.fargeSek('F01'), 'gra');
  assert.equal(Math.round(R.framdrift.pst), 33);
});

test('aktivitetslogg: ny, endra (med gammal og ny verdi), sletta, pris', () => {
  const l = linje('a', {antal: 7, updatedAt: t(5), endraAv: 'Ola', hist: [{tid: t(30), av: 'Kari', antal: 2, eining: 'stk', sek: 'A01', namn: 'Vare V1'}]});
  const R = data({items: {V1: vare('V1', {prisHist: [{tid: t(3), av: 'Kristoffer', fra: null, til: 12}]})}, filer: {'data/telling-2026/A01__a.json': {eining: 'a', linjer: {a: l, z: linje('z', {deleted: true, endraAv: 'Kari', updatedAt: t(2)})}}}});
  const h = R.hendingar();
  const endra = h.find(e => e.type === 'endra');
  assert.ok(endra && /2 stk → 7 stk/.test(endra.tekst) && endra.av === 'Ola');
  assert.ok(h.some(e => e.type === 'ny'));
  assert.ok(h.some(e => e.type === 'sletta' && e.av === 'Kari'));
  assert.ok(h.some(e => e.type === 'pris' && /la inn innkjøpspris/.test(e.tekst)));
  assert.ok(h.some(e => e.type === 'start'));
  assert.ok(h[0].tid >= h[h.length - 1].tid);
});

test('sjekkliste før avslutting', () => {
  const R = data({items: {V1: vare('V1')}, filer: {'data/telling-2026/A01__a.json': {eining: 'a', linjer: {a: linje('a')}}}});
  const s = sjekkliste(R);
  assert.equal(s.find(x => x.k === 'seksjonar').ok, false);
  assert.equal(s.find(x => x.k === 'pris').ok, true);
});

test('varegrupper: «Granberg» er ikkje trelast, ord blir matcha heile', () => {
  assert.equal(gruppeFor({namn: 'GRANBERG ARBEIDSHANSKE STR 10'}), 'Verktøy og forbruk');
  assert.equal(gruppeFor({namn: 'GRAN 48X198 K-VIRKE C24'}), 'Trelast og panel');
  assert.equal(gruppeFor({namn: 'DØRVRIDER HABO STÅL'}), 'Dør- og vindaugsbeslag');
  assert.equal(gruppeFor({namn: 'KJETTING 6MM GALV'}), 'Kjetting, tau og løft');
  assert.equal(gruppeFor({namn: 'Testvare', gruppe: 'Plater'}), 'Plater');
});

test('statushendingar som kontrollsenteret har logga, blir ikkje viste to gonger', () => {
  const tid = t(4);
  const R = data({items: {V1: vare('V1')}, dash: {logg: [{tid: t(4), av: 'Kristoffer', telling: '2026', type: 'godkjent', tekst: 'godkjende A01', sek: 'A01', ref: tid}]}, filer: {
    'data/telling-2026/_meta__dashbord.json': {eining: 'dashbord', status: {A01: {ferdig: true, av: 'Kari', tid: t(10), godkjent: true, godkjentAv: 'Kristoffer', godkjentTid: tid, updatedAt: tid}}},
    'data/telling-2026/A01__a.json': {eining: 'a', linjer: {a: linje('a')}}}});
  const g = R.hendingar().filter(h => h.type === 'godkjent');
  assert.equal(g.length, 1);
  assert.ok(R.hendingar().some(h => h.type === 'ferdig' && h.av === 'Kari'));
});

test('0 kr er manglande pris', () => {
  const R = data({items: {V1: vare('V1', {innpris: 0})}, filer: {'data/telling-2026/A01__a.json': {eining: 'a', linjer: {a: linje('a', {innpris: 0})}}}});
  assert.equal(R.tot.utanPrisVarer, 1); assert.equal(R.tot.kost, 0);
  assert.ok(R.avvik.some(a => a.type === 'pris'));
});
