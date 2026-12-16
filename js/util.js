/* Felles hjelparar: formatering, tal, dato. Ingen DOM – kan brukast i testar. */
export const EININGAR = ['stk', 'pk', 'eske', 'kg', 'm', 'm2', 'l', 'sett', 'rull', 'par'];
export const MVA = [25, 15, 12, 0];
const EIN = {m: 'lm', m2: 'm²'};
export const einT = e => EIN[e] || e || 'stk';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf2 = new Intl.NumberFormat('nb-NO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const nf0 = new Intl.NumberFormat('nb-NO', {maximumFractionDigits: 0});
const nfq = new Intl.NumberFormat('nb-NO', {maximumFractionDigits: 3});
const nf1 = new Intl.NumberFormat('nb-NO', {minimumFractionDigits: 1, maximumFractionDigits: 1});
export const r2 = x => Math.round((x + Number.EPSILON) * 100) / 100;
export const r3 = x => Math.round((x + Number.EPSILON) * 1000) / 1000;
export const kr = x => nf2.format(r2(x || 0));
export const krR = x => nf0.format(Math.round(x || 0));
export const heil = x => nf0.format(x || 0);
export const qty = x => nfq.format(x || 0);
export const pst = x => nf1.format(x || 0);
/* tal frå brukar eller fil: godtek «1 234,50», «1234.5» */
export function num(v){
  if (typeof v === 'number') return v;
  const s = String(v ?? '').replace(/[\s ]/g, '').replace(',', '.');
  if (s === '') return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
export const n0 = v => { const n = num(v); return Number.isFinite(n) ? n : 0; };
export const fmtIn = x => (x == null || x === '' || !Number.isFinite(+x)) ? '' : String(+x).replace('.', ',');
export const natCmp = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), 'nb', {numeric: true});
export const ms = d => { if (d == null || d === '') return 0; if (typeof d === 'number') return d; const t = Date.parse(d); return Number.isFinite(t) ? t : 0; };
export const klokke = d => ms(d) ? new Date(ms(d)).toLocaleTimeString('nb-NO', {hour: '2-digit', minute: '2-digit'}) : '–';
export const dato = d => ms(d) ? new Date(ms(d)).toLocaleDateString('nb-NO', {day: 'numeric', month: 'short'}) : '–';
export const datoLang = d => ms(d) ? new Date(ms(d)).toLocaleDateString('nb-NO', {day: 'numeric', month: 'long', year: 'numeric'}) : '–';
export function datoKl(d){
  const t = ms(d); if (!t) return '–';
  const a = new Date(t), i = new Date();
  if (a.toDateString() === i.toDateString()) return 'i dag ' + klokke(t);
  const g = new Date(i); g.setDate(i.getDate() - 1);
  if (a.toDateString() === g.toDateString()) return 'i går ' + klokke(t);
  return dato(t) + ' ' + klokke(t);
}
export function sidan(d, naa = Date.now()){
  const t = ms(d); if (!t) return '';
  const m = Math.round((naa - t) / 60000);
  if (m < 1) return 'akkurat no';
  if (m < 60) return `for ${m} min sidan`;
  const h = Math.floor(m / 60); if (h < 24) return `for ${h} t ${m % 60} min sidan`;
  return `for ${Math.floor(h / 24)} døgn sidan`;
}
export const fornamn = n => String(n || '').trim().split(/\s+/)[0] || '';
export const forbokstavar = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
export const nowISO = () => new Date().toISOString();
export const sov = t => new Promise(r => setTimeout(r, t));
export const slug = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
