// Messwerte für die Rechnung neben der Werkbank. Alles kommt aus ui/werte.js und ruht deshalb auch bei schnellem Wechsel.
import { cur, drop, netVolt } from '../ui/werte.js';
import { si } from '../parts/catalog.js';
export class Mess {
  constructor(sim, ids) { this.sim = sim; this.ids = ids; }
  el(n) { return this.sim.elById.get(this.ids[n]); }
  i(n) { const e = this.el(n); return e?.q ? cur(e, e.part.type === 'slide' ? 1 : 0) : 0; }
  u(n) { const e = this.el(n); return e?.q ? (e.part.type === 'slide' ? Math.abs(netVolt(this.sim, e.n[1]) - netVolt(this.sim, e.n[2])) : drop(e)) : 0; }
  p(n, k) { const e = this.el(n); return e ? netVolt(this.sim, e.n[k]) : 0; } // Spannung eines Anschlusses gegen Minus
  w(n, k) { return this.el(n)?.part.props[k]; }
  kaputt(n) { return !!this.sim.st(this.ids[n])?.broken; }
  V(x, d) { return si(+(+x).toPrecision(d ? 2 : 3), 'V'); } A(x, d) { return si(Math.abs(x) < 2e-6 ? 0 : +(+x).toPrecision(d ? 2 : 3), 'A'); } O(x) { return Math.abs(x) < 0.5 ? '0 Ω' : si(+(+x).toPrecision(3), 'Ω'); }
}
