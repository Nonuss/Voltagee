// Messwerte als Text. Wechselgrößen stehen als Effektivwert mit vorangestelltem ~, alles andere als Mittelwert.
import { si } from '../parts/catalog.js';

const clean = (x, eps) => (Math.abs(x) < eps ? 0 : x);
export const netVolt = (sim, n) => (!sim.qV || !(n >= 0) ? 0 : sim.qV.alt[n] ? sim.qV.r[n] : clean(sim.qV.m[n], 5e-4));
export const netText = (sim, n) => `${sim.qV?.alt[n] ? '~ ' : ''}${si(netVolt(sim, n), 'V').replace('-', '−')}`;
export const cur = (e, k = 0) => clean(e.q.alt[k] ? e.q.r[k] : Math.abs(e.q.m[k]), 2e-7);
export const drop = (e) => clean(e.q.Ualt ? e.q.Ur : Math.abs(e.q.U), 5e-4);
export const curText = (e, k = 0) => `${e.q.alt[k] ? '~ ' : ''}${si(cur(e, k), 'A')}`;
export const dropText = (e) => `${e.q.Ualt ? '~ ' : ''}${si(drop(e), 'V')}`;
export function wireText(sim, id) { const w = sim.watchWire(id); return w ? `${w.alt ? '~ ' : ''}${si(clean(Math.abs(w.I), 2e-7), 'A')}` : si(0, 'A'); }
export const alternating = (sim) => !!sim.qV && (sim.qV.alt.some(Boolean) || sim.els.some((e) => e.part.type !== 'uno' && e.q.alt.some(Boolean)));
