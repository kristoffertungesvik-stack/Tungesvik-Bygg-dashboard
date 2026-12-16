/* Alle sidene i kontrollsenteret */
import {oversikt, live} from './oversikt.js';
import {seksjonar, seksjon, teljarar, teljar} from './seksjonar.js';
import {varer, utanpris} from './varer.js';
import {okonomi, avvik} from './okonomi.js';
import {rapportar} from './rapportar.js';
import {logg} from './logg.js';
import {ferdig} from './ferdig.js';
import {innst} from './innst.js';
import {FELLES} from './felles.js';
import {TAB} from '../ui.js';

/* side med detaljside: #/seksjonar og #/seksjonar/A03 */
const medDetalj = (liste, detalj) => ({
  tittel: (R, r) => r.id ? (typeof detalj.tittel === 'function' ? detalj.tittel(R, r) : detalj.tittel) : liste.tittel,
  sti: (R, r) => r.id && detalj.sti ? detalj.sti(R, r) : '',
  render: (R, r) => (r.id ? detalj : liste).render(R, r),
  act: {...(liste.act || {}), ...(detalj.act || {})},
  tast: (e, R, r) => { const v = r.id ? detalj : liste; if (v.tast) v.tast(e, R, r); }
});

export const VIEWS = {
  oversikt, live,
  seksjonar: medDetalj(seksjonar, seksjon),
  teljarar: medDetalj(teljarar, teljar),
  varer, utanpris, okonomi, avvik, rapportar, logg, ferdig, innst
};
export {FELLES, TAB};
