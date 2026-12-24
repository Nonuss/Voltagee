// Elektrische Modelle der Bauteile.
// Jedes Modell: stamp(S) trägt Leitwerte und Ströme ein, accept(S) übernimmt den Schritt
// und schreibt die Klemmenströme (positiv = fließt in das Bauteil) nach this.i.
import { VT, diodeIV, satCurrent, pnjlim } from './solver.js';

const R_ON = 0.02;
const heat = (st, name, x, dt, tau) => (st[name] = (st[name] || 0) + ((x - (st[name] || 0)) * dt) / (tau + dt));

class El {
  constructor(part, n, st) { this.part = part; this.p = part.props; this.n = n; this.st = st; this.i = new Float64Array(n.length); this.groups = [n.map((_, k) => k)]; }
  nextEvent() { return Infinity; }
  accept() {}
  lte() { return 0; }
  v(S, a, b) { return S.v(this.n[a]) - S.v(this.n[b]); }
}
const add2 = (el, i) => { el.i[0] = i; el.i[1] = -i; };

// Zweipol als Spannungsquelle mit Innenwiderstand
class Source extends El {
  E() { return 0; } R() { return 1; }
  stamp(S) { const g = 1 / this.R(); S.cond(this.n[0], this.n[1], g); S.cur(this.n[1], this.n[0], this.E(S) * g); }
  accept(S) { add2(this, (this.v(S, 0, 1) - this.E(S)) / this.R()); }
}
class Battery extends Source {
  E() { return this.p.v; }
  R() { return this.p.ri; }
}
class ACSource extends Source {
  R() { return 1; }
  E(S) {
    const { amp, freq, shape = 'sinus', offset = 0 } = this.p;
    const x = ((S.tEval * freq) % 1 + 1) % 1;
    const y = shape === 'sinus' ? Math.sin(2 * Math.PI * x) : shape === 'rechteck' ? (x < 0.5 ? 1 : -1) : x < 0.25 ? 4 * x : x < 0.75 ? 2 - 4 * x : 4 * x - 4;
    return offset + amp * y;
  }
  get maxDt() { return 1 / this.p.freq / 60; }
  nextEvent(t) { if (this.p.shape !== 'rechteck') return Infinity; const h = 0.5 / this.p.freq; return (Math.floor(t / h + 1e-7) + 1) * h; }
  accept(S) { const e = this.E({ tEval: S.t1 }); add2(this, (this.v(S, 0, 1) - (this.p.shape === 'rechteck' ? this.E(S) : e)) / 1); }
}
// Labornetzgerät mit Strombegrenzung: CV bis zum Grenzstrom, dann CC
class LabSupply extends El {
  constructor(...a) { super(...a); this.cc = false; this.nonlinear = true; }
  stamp(S) {
    const { v: E, ilim } = this.p, R = 0.02, v = this.v(S, 0, 1);
    if (S.iter > 0 && S.iter < 25) {
      if (!this.cc && (E - v) / R > ilim * 1.0001) { this.cc = true; S.redo = true; } else if (this.cc && v > E - ilim * R) { this.cc = false; S.redo = true; }
    }
    if (this.cc) { S.cond(this.n[0], this.n[1], 1e-6); S.cur(this.n[1], this.n[0], ilim); } else { S.cond(this.n[0], this.n[1], 1 / R); S.cur(this.n[1], this.n[0], E / R); }
  }
  accept(S) { const v = this.v(S, 0, 1); add2(this, this.cc ? v * 1e-6 - this.p.ilim : (v - this.p.v) / 0.02); this.st.cc = this.cc; }
}

class Resistor extends El {
  R() { return this.st.broken ? 1e9 : Math.max(this.p.r, 0.001); }
  stamp(S) { S.cond(this.n[0], this.n[1], 1 / this.R()); }
  accept(S) {
    const v = this.v(S, 0, 1); add2(this, v / this.R());
    if (this.part.type === 'resistor') { // Belastbarkeit 0,25 W, brennt bei starker Überlast durch
      const P = heat(this.st, 'heat', v * this.i[0], S.dt, 1.5);
      if (P > 1.5 && !this.st.broken) { this.st.broken = 'durchgebrannt'; S.changed(); }
    }
  }
}
class Ldr extends Resistor { R() { return ldrR(this.p.lux); } }
class Ntc extends Resistor { R() { return ntcR(this.p.temp); } }
export const ldrR = (lux) => 14000 * (Math.max(lux, 0.05) / 10) ** -0.7; // GL5528: 8 bis 20 kΩ bei 10 Lux, Gamma 0,7
export const ntcR = (T) => 10000 * Math.exp(3950 * (1 / (T + 273.15) - 1 / 298.15));

class Pot extends El {
  parts() { const r = this.p.r, x = this.p.pos; return [Math.max(r * x, 1), Math.max(r * (1 - x), 1)]; }
  stamp(S) { const [a, b] = this.parts(); S.cond(this.n[0], this.n[1], 1 / a); S.cond(this.n[1], this.n[2], 1 / b); }
  accept(S) { const [a, b] = this.parts(), i1 = this.v(S, 0, 1) / a, i2 = this.v(S, 1, 2) / b; this.i[0] = i1; this.i[1] = i2 - i1; this.i[2] = -i2; }
}

class Diode extends El {
  constructor(part, n, st, m) { super(part, n, st); this.m = m; this.nonlinear = true; }
  iv(v) {
    if (this.st.broken) return [v * 1e-9, 1e-9];
    const m = this.m;
    let [i, g] = diodeIV(v, m.is, m.nvt, m.rs); i += v * 5e-9; g += 5e-9; // Leckstrom, hält auch gesperrte Inseln rechenbar
    if (m.bv) { const [j, h] = diodeIV(-v - m.bv + (m.bvo || 0), 1e-12, 0.026, m.rz || 5); i -= j; g += h; }
    return [i, g];
  }
  stamp(S) { const v = this.v(S, 0, 1), [i, g] = this.iv(v); S.cond(this.n[0], this.n[1], g); S.cur(this.n[0], this.n[1], i - g * v); }
  accept(S) {
    const v = this.v(S, 0, 1), i = this.iv(v)[0]; add2(this, i);
    const h = heat(this.st, 'heat', Math.abs(i), S.dt, 0.25);
    if (this.m.imax && h > this.m.imax && !this.st.broken) { this.st.broken = 'durchgebrannt'; S.changed(); }
  }
}
export const LED = {
  rot: { vf: 2.0, rs: 8, n: 2 }, gelb: { vf: 2.1, rs: 8, n: 2 }, orange: { vf: 2.05, rs: 8, n: 2 }, gruen: { vf: 3.0, rs: 12, n: 3 }, blau: { vf: 3.1, rs: 12, n: 3 }, weiss: { vf: 3.1, rs: 12, n: 3 },
};
const ledModel = (c) => { const m = LED[c] || LED.rot, nvt = m.n * VT; return { is: satCurrent(m.vf, 0.02, nvt, m.rs), nvt, rs: m.rs, imax: 0.09 }; };
export const DIODES = {
  '1N4148': { is: 2.52e-9, nvt: 1.752 * VT, rs: 0.568, imax: 0.45, bv: 100 },
  '1N4007': { is: 7.02767e-9, nvt: 1.80803 * VT, rs: 0.0341512, imax: 3, bv: 1000 },
  '1N5819': { is: 3.1e-6, nvt: 1.05 * VT, rs: 0.05, imax: 3, bv: 40 },
};
// Durchbruch so legen, dass die Zenerspannung bei 5 mA erreicht wird
const zenerModel = (vz) => { const rz = 7, vj = 0.026 * Math.log(0.005 / 1e-12) + 0.005 * rz; return { is: 1e-12, nvt: 1.1 * VT, rs: 0.6, bv: vz, bvo: vj, rz, imax: 0.25 }; };

// Mehrere LEDs mit gemeinsamer Kathode (RGB, Siebensegment)
class LedGroup extends El {
  constructor(part, n, st, colors, com) {
    super(part, n, st); this.nonlinear = true; this.com = com;
    st.sub ||= colors.map(() => ({}));
    this.d = colors.map((c, k) => (c ? new Diode(part, [n[k], n[com]], st.sub[k], ledModel(c)) : null));
  }
  stamp(S) { for (const d of this.d) d?.stamp(S); }
  accept(S) { this.i.fill(0); this.d.forEach((d, k) => { if (!d) return; d.accept(S); this.i[k] += d.i[0]; this.i[this.com] -= d.i[0]; }); if (this.st.sub.some((s) => s.broken)) this.st.broken = 'durchgebrannt'; }
}

class Capacitor extends El {
  constructor(...a) { super(...a); this.st.v ??= 0; this.st.ic ??= 0; this.lin = this.st.v; this.cap = true; }
  get C() { return this.p.c; }
  geq(S) { return ((S.trap ? 2 : 1) * this.C) / S.dt; }
  stamp(S) {
    if (this.st.broken) return S.cond(this.n[0], this.n[1], 1 / 5);
    const g = this.geq(S); S.cond(this.n[0], this.n[1], g); S.cur(this.n[1], this.n[0], g * this.st.v + (S.trap ? this.st.ic : 0));
  }
  lte(S) {
    if (this.st.broken || this.noLte) return 0;
    const v = this.v(S, 0, 1), pred = this.st.v + (this.st.ic / this.C) * S.dt;
    return Math.abs(v - pred) / (0.025 + 0.012 * Math.abs(v));
  }
  accept(S) {
    const v = this.v(S, 0, 1);
    if (this.st.broken) return add2(this, v / 5);
    const i = this.geq(S) * (v - this.st.v) - (S.trap ? this.st.ic : 0);
    this.st.v = v; this.st.ic = i; add2(this, i);
    if (this.part.type === 'elko') {
      const bad = v < -1.5 || v > this.p.vmax * 1.3;
      this.st.stress = Math.max(0, (this.st.stress || 0) + (bad ? S.dt : -S.dt));
      if (this.st.stress > 1) { this.st.broken = v < 0 ? 'verpolt' : 'überlastet'; S.changed(); }
    }
  }
}
// Spule mit Drahtwiderstand
class Inductor extends El {
  constructor(part, n, st, L, R) { super(part, n, st); this.L = L; this.Rw = R; this.st.il ??= 0; this.st.vl ??= 0; this.ind = true; }
  co(S) {
    const k = S.trap ? 2 : 1, z = (k * this.L) / S.dt;
    const g = 1 / (z + this.Rw), e = this.emf(S);
    const i0 = S.trap ? g * (this.st.vl - this.emf0() + (z - this.Rw) * this.st.il) - g * e : g * z * this.st.il - g * e;
    return [g, i0];
  }
  emf() { return 0; } emf0() { return 0; }
  stamp(S) { const [g, i0] = this.co(S); S.cond(this.n[0], this.n[1], g); S.cur(this.n[0], this.n[1], i0); }
  lte(S) {
    const [g, i0] = this.co(S), i = g * this.v(S, 0, 1) + i0;
    const pred = this.st.il + ((this.st.vl - this.emf0() - this.Rw * this.st.il) / this.L) * S.dt;
    return Math.abs(i - pred) / (0.0008 + 0.02 * Math.abs(i));
  }
  accept(S) { const [g, i0] = this.co(S), v = this.v(S, 0, 1), i = g * v + i0, d = v - this.emf(); if (S.trap && Math.abs(i) < 1e-4 && d * (this.dv || 0) < 0 && Math.abs(d) > 0.02) S.ring = true; this.dv = d; this.st.il = i; this.st.vl = v; add2(this, i); this.st.vpk = Math.max(Math.abs(v), (this.st.vpk || 0) * Math.exp(-S.dt / 2)); }
}
class Motor extends Inductor {
  constructor(part, n, st) { super(part, n, st, 0.0015, 6); this.st.w ??= 0; this.st.ang ??= 0; this.e0 = MOTOR.ke * this.st.w; }
  emf() { return MOTOR.ke * this.st.w; } emf0() { return MOTOR.ke * this.st.w; }
  get maxDt() { return 0.004; }
  accept(S) {
    super.accept(S);
    const m = MOTOR, i = this.i[0], load = m.t0 * (this.p.load ? 3.5 : 1);
    let w = this.st.w;
    const drive = m.ke * i, fr = load + m.b * Math.abs(w);
    if (Math.abs(w) < 1 && Math.abs(drive) <= load) w = 0;
    else { const s = w !== 0 ? Math.sign(w) : Math.sign(drive); const nw = w + ((drive - s * fr) * S.dt) / m.J; w = w !== 0 && Math.sign(nw) !== s && Math.abs(drive) <= load ? 0 : nw; }
    this.st.w = w; this.st.ang += w * S.dt;
  }
}
// Kleiner Gleichstrommotor 3 bis 6 V: 6 Ω, bei 5 V etwa 70 mA Leerlauf, 0,83 A blockiert
export const MOTOR = { ke: 0.00486, t0: 2.4e-4, b: 1.06e-7, J: 3.1e-7, R: 6 };

class Transformer extends El {
  constructor(...a) {
    super(...a); this.groups = [[0, 1], [2, 3]]; this.st.i1 ??= 0; this.st.i2 ??= 0; this.st.v1 ??= 0; this.st.v2 ??= 0; this.ind = true;
    const L1 = 2, r = this.p.ratio, L2 = L1 * r * r, k = 0.998, M = k * Math.sqrt(L1 * L2);
    Object.assign(this, { L1, L2, M, R1: 4, R2: 4 * r * r });
  }
  co(S) {
    const k = (S.trap ? 2 : 1) / S.dt, { L1, L2, M, R1, R2, st } = this;
    const a = k * L1 + R1, d = k * L2 + R2, m = k * M, D = a * d - m * m;
    const s = S.trap ? 1 : 0;
    const e1 = s * st.v1 + (k * L1 - s * R1) * st.i1 + m * st.i2, e2 = s * st.v2 + m * st.i1 + (k * L2 - s * R2) * st.i2;
    return { g11: d / D, g22: a / D, g12: -m / D, j1: (d * e1 - m * e2) / D, j2: (a * e2 - m * e1) / D };
  }
  stamp(S) {
    const c = this.co(S), n = this.n;
    S.cond(n[0], n[1], c.g11); S.cond(n[2], n[3], c.g22);
    S.vccs(n[0], n[1], n[2], n[3], c.g12); S.vccs(n[2], n[3], n[0], n[1], c.g12);
    S.cur(n[0], n[1], c.j1); S.cur(n[2], n[3], c.j2);
  }
  accept(S) {
    const c = this.co(S), v1 = this.v(S, 0, 1), v2 = this.v(S, 2, 3);
    const i1 = c.g11 * v1 + c.g12 * v2 + c.j1, i2 = c.g22 * v2 + c.g12 * v1 + c.j2;
    Object.assign(this.st, { i1, i2, v1, v2 }); this.i.set([i1, -i1, i2, -i2]);
  }
}

// Schalter zwischen Klemmenpaaren; offener Kontakt schlägt erst bei sehr hoher Spannung durch
class Contacts extends El {
  constructor(part, n, st, groups) { super(part, n, st); if (groups) this.groups = groups; }
  pairs() { return []; }
  stamp(S) { for (const [a, b, on] of this.pairs()) S.cond(this.n[a], this.n[b], on ? 1 / R_ON : 1e-11); }
  accept(S) { this.i.fill(0); for (const [a, b, on] of this.pairs()) { const i = this.v(S, a, b) * (on ? 1 / R_ON : 0); this.i[a] += i; this.i[b] -= i; } }
}
class Button extends Contacts { pairs() { return [[0, 1, this.st.pressed || this.p.hold]]; } }
class SlideSwitch extends Contacts { pairs() { return [[0, 1, !this.p.on], [1, 2, !!this.p.on]]; } }
class Relay extends Contacts {
  constructor(part, n, st) { super(part, n, st, [[0, 1], [2, 3, 4]]); this.coil = new Inductor(part, [n[0], n[1]], (st.coil ||= {}), 0.12, 70); this.ind = true; st.pos ??= 0; }
  pairs() { const x = this.st.pos; return [[2, 3, x > 0.95], [2, 4, x < 0.05]]; }
  stamp(S) { super.stamp(S); this.coil.stamp(S); }
  lte(S) { return this.coil.lte(S) * 0.3; }
  get maxDt() { return this.st.pos > 0 && this.st.pos < 1 ? 0.0005 : 0.01; }
  accept(S) {
    super.accept(S); this.coil.accept(S); const i = this.coil.i[0]; this.i[0] = i; this.i[1] = -i;
    const a = Math.abs(i); // zieht ab 75 % der Nennspannung an, fällt unter 10 % ab
    if (a > 0.0536) this.st.pull = true; else if (a < 0.0071) this.st.pull = false;
    const was = this.st.pos;
    this.st.pos = Math.max(0, Math.min(1, was + (this.st.pull ? S.dt : -S.dt) / 0.006));
    if ((was > 0.95) !== (this.st.pos > 0.95) || (was < 0.05) !== (this.st.pos < 0.05)) S.changed();
    this.st.vpk = this.coil.st.vpk;
  }
}
class Fuse extends El {
  R() { return this.st.broken ? 1e9 : 0.08; }
  stamp(S) { S.cond(this.n[0], this.n[1], 1 / this.R()); }
  accept(S) {
    const i = this.v(S, 0, 1) / this.R(); add2(this, i);
    const x = (i / this.p.i) ** 2; // Schmelzintegral: hält Nennstrom dauernd, löst bei zweifachem in etwa 0,3 s aus
    const h = heat(this.st, 'heat', x, S.dt, 1);
    if (h > 1.4 && !this.st.broken) { this.st.broken = 'durchgebrannt'; S.changed(); }
  }
}
// Glühlampe: Widerstand steigt mit der Temperatur, kalt nur etwa ein Vierzehntel
class Lamp extends El {
  constructor(...a) { super(...a); this.st.T ??= 300; }
  get maxDt() { return this.i[0] ? 0.004 : 0.02; }
  R() { if (this.st.broken) return 1e9; const rh = this.p.v / this.p.i; return (rh / 9 ** 1.2) * (this.st.T / 300) ** 1.2; }
  stamp(S) { S.cond(this.n[0], this.n[1], 1 / this.R()); }
  accept(S) {
    const v = this.v(S, 0, 1), R = this.R(); add2(this, v / R);
    const Pn = this.p.v * this.p.i, k = Pn / (2700 ** 4 - 300 ** 4), C = 4 * k * 2700 ** 3 * 0.07;
    let T = this.st.T; const P = this.st.broken ? 0 : (v * v) / R;
    const n = Math.max(1, Math.ceil(S.dt / 0.001));
    for (let j = 0; j < n; j++) T += ((P - k * (T ** 4 - 300 ** 4)) * S.dt) / n / C;
    this.st.T = Math.max(300, Math.min(T, 4500));
    if (T > 3350 && !this.st.broken) { this.st.broken = 'durchgebrannt'; S.changed(); }
    if (Math.abs(this.st.T - this.st.Tl) > 4 || this.st.Tl === undefined) { this.st.Tl = this.st.T; S.moving = true; }
  }
}

class Bjt extends El {
  constructor(part, n, st, m, ord) { super(part, n, st); this.o = ord; this.m = m; this.nonlinear = true; this.s = m.pnp ? -1 : 1; this.ube = 0; this.ubc = 0; this.vc = VT * Math.log(VT / (Math.SQRT2 * m.is)); }
  // Klemmen: C, B, E. Ebers-Moll in Transportform, dazu Durchbruch zwischen C und E
  calc(be, bc) {
    const { is, bf, br } = this.m, e1 = Math.exp(be / VT), e2 = Math.exp(bc / VT);
    return { ic: is * (e1 - e2) - (is / br) * (e2 - 1), ib: (is / bf) * (e1 - 1) + (is / br) * (e2 - 1), gmf: (is * e1) / VT, gmr: (is * e2) / VT };
  }
  stamp(S) {
    if (this.st.broken) return S.cond(this.n[0], this.n[2], 1e-9);
    const [c, b, e] = this.o.map((k) => this.n[k]), s = this.s;
    const be0 = s * (S.v(b) - S.v(e)), bc0 = s * (S.v(b) - S.v(c));
    const be = pnjlim(be0, this.ube, VT, this.vc), bc = pnjlim(bc0, this.ubc, VT, this.vc);
    if (Math.abs(be - be0) > 1e-6 || Math.abs(bc - bc0) > 1e-6) S.redo = true;
    this.ube = be; this.ubc = bc;
    const { bf, br } = this.m, q = this.calc(be, bc);
    const gpi = q.gmf / bf, gmu = q.gmr / br, gmr = q.gmr;
    S.cond(b, e, gpi); S.cond(b, c, gmu);
    S.vccs(c, e, b, e, q.gmf); S.vccs(c, e, b, c, -gmr);
    // Reststrom: ic = gmf*be - gmr*bc - gmu*bc + Rest
    const ict = this.m.is * (Math.exp(be / VT) - Math.exp(bc / VT));
    const j1 = ict - q.gmf * be + gmr * bc, ibe = (this.m.is / bf) * (Math.exp(be / VT) - 1) - gpi * be, ibc = (this.m.is / br) * (Math.exp(bc / VT) - 1) - gmu * bc;
    S.cur(c, e, s * j1); S.cur(b, e, s * ibe); S.cur(b, c, s * ibc);
    const vce = s * (S.v(c) - S.v(e)), [i, g] = diodeIV(vce - this.m.vceo, 1e-12, 0.05, 0.5);
    S.cond(c, e, g + 1e-9); S.cur(c, e, s * (i - g * vce));
  }
  accept(S) {
    if (this.st.broken) return this.i.fill(0);
    const [c, b, e] = this.o.map((k) => this.n[k]), s = this.s, q = this.calc(s * (S.v(b) - S.v(e)), s * (S.v(b) - S.v(c)));
    const vce = s * (S.v(c) - S.v(e)), av = diodeIV(vce - this.m.vceo, 1e-12, 0.05, 0.5)[0];
    const Ic = s * (q.ic + av), Ib = s * q.ib, o = this.o;
    this.i[o[0]] = Ic; this.i[1] = Ib; this.i[o[2]] = -Ic - Ib; this.st.ic = Ic;
    this.st.vpk = Math.max(vce, (this.st.vpk || 0) * Math.exp(-S.dt / 2));
    this.st.sat = q.ib > 1e-6 && vce < 0.3;
    const h = heat(this.st, 'heat', Math.max(Math.abs(Ic) / this.m.icmax, Math.abs(this.i[1]) / this.m.ibmax), S.dt, 0.4);
    if (h > 2 && !this.st.broken) { this.st.broken = 'durchgebrannt'; S.changed(); }
  }
}
export const BJTS = {
  BC547: { is: 1.8e-14, bf: 300, br: 6, vceo: 45, icmax: 0.1, ibmax: 0.05 },
  PN2222A: { is: 1.4e-14, bf: 200, br: 5, vceo: 40, icmax: 0.6, ibmax: 0.2 },
  BC557: { is: 2.0e-14, bf: 250, br: 6, vceo: 45, icmax: 0.1, ibmax: 0.05, pnp: true },
};
class Mosfet extends El { // Klemmen G, D, S; IRLZ44N
  constructor(...a) { super(...a); this.nonlinear = true; this.st.vg ??= 0; this.K = 11.8; this.vt = 1.6; this.vo = this.st.vg; }
  id(vgs, vds) {
    const o = vgs - this.vt; if (o <= 0) return [0, 0, 0];
    return vds < o ? [this.K * (o * vds - (vds * vds) / 2), this.K * vds, this.K * (o - vds)] : [(this.K * o * o) / 2, this.K * o, 1e-6];
  }
  chan(S) {
    const [g, d, s] = this.n, vd = S.v(d), vs = S.v(s), rev = vd < vs;
    let vgs = S.v(g) - (rev ? vd : vs); const vds = Math.abs(vd - vs);
    return { rev, vgs, vds };
  }
  stamp(S) {
    const [g, d, s] = this.n; const c = this.chan(S);
    let vgs = c.vgs;
    if (S.iter && Math.abs(vgs - this.vo) > 1) { vgs = this.vo + Math.sign(vgs - this.vo) * (1 + 0.3 * Math.abs(vgs - this.vo)); if (Math.abs(vgs) > Math.abs(c.vgs) && Math.sign(vgs) === Math.sign(c.vgs)) vgs = c.vgs; else S.redo = Math.abs(vgs - c.vgs) > 1e-6 || S.redo; }
    this.vo = vgs;
    const [i, gm, gds] = this.id(vgs, c.vds), [a, b] = c.rev ? [s, d] : [d, s];
    S.cond(a, b, gds + 1e-10); S.vccs(a, b, g, b, gm); S.cur(a, b, i - gm * vgs - gds * c.vds);
    const vsd = S.v(s) - S.v(d), [i1, g1] = diodeIV(vsd, 1e-11, 1.1 * VT, 0.01), [i2, g2] = diodeIV(-vsd - 55, 1e-12, 0.05, 0.1);
    S.cond(s, d, g1 + g2); S.cur(s, d, i1 - i2 - (g1 + g2) * vsd);
    const cg = 1.7e-9 / S.dt; S.cond(g, s, cg); S.cur(s, g, cg * this.st.vg);
  }
  accept(S) {
    const [g, d, s] = this.n, c = this.chan(S), i = this.id(c.vgs, c.vds)[0] * (c.rev ? -1 : 1);
    const vsd = S.v(s) - S.v(d), b = diodeIV(vsd, 1e-11, 1.1 * VT, 0.01)[0] - diodeIV(-vsd - 55, 1e-12, 0.05, 0.1)[0];
    const vg = S.v(g) - S.v(s), ig = (1.7e-9 / S.dt) * (vg - this.st.vg);
    this.st.vg = vg; this.i[0] = ig; this.i[1] = i - b; this.i[2] = -ig - i + b;
    this.st.vpk = Math.max(-vsd, (this.st.vpk || 0) * Math.exp(-S.dt / 2));
    this.st.on = vg > this.vt;
  }
}

class Timer555 extends El { // 1 GND, 2 TRIG, 3 OUT, 4 RESET, 5 CTRL, 6 THR, 7 DIS, 8 VCC
  constructor(...a) { super(...a); this.st.q ??= false; }
  get maxDt() { return 0.005; }
  k(S) { return this.v(S, 7, 0) > 3.2; }
  stamp(S) {
    const n = this.n, on = this.st.pow;
    S.cond(n[7], n[4], 1 / 5000); S.cond(n[4], n[0], 1 / 10000); S.cond(n[7], n[0], 1 / 2500);
    S.cond(n[1], n[0], 1e-8); S.cond(n[5], n[0], 1e-8); S.cond(n[3], n[7], 1e-5);
    if (on && this.st.q) { S.cond(n[7], n[2], 0.1); S.cur(n[7], n[2], -0.14); } else if (on) { S.cond(n[2], n[0], 0.1); }
    S.cond(n[6], n[0], on && !this.st.q ? 0.1 : 1e-9);
  }
  next(S) {
    const g = 0, ctrl = this.v(S, 4, g);
    if (!this.k(S)) return false;
    if (this.v(S, 3, g) < 0.7) return false;
    if (this.v(S, 1, g) < ctrl / 2) return true;
    if (this.v(S, 5, g) > ctrl) return false;
    return this.st.q;
  }
  // Umschaltpunkt genau treffen
  over(S) {
    const q = this.next(S); if (q === this.st.q || !this.st.pow) return 0;
    const ctrl = this.v(S, 4, 0), e = q ? ctrl / 2 - this.v(S, 1, 0) : this.v(S, 5, 0) - ctrl;
    return e / (0.004 * Math.max(ctrl, 1));
  }
  accept(S) {
    const pow = this.k(S), q = pow && this.next(S);
    const n = this.n, v = (a, b) => this.v(S, a, b), i = this.i.fill(0);
    const br = (a, b, x) => { i[a] += x; i[b] -= x; };
    br(7, 4, v(7, 4) / 5000); br(4, 0, v(4, 0) / 10000); br(7, 0, v(7, 0) / 2500); br(3, 7, v(3, 7) * 1e-5);
    if (this.st.pow && this.st.q) br(7, 2, v(7, 2) * 0.1 - 0.14); else if (this.st.pow) br(2, 0, v(2, 0) * 0.1);
    if (this.st.pow && !this.st.q) br(6, 0, v(6, 0) * 0.1);
    if (q !== this.st.q || pow !== this.st.pow) { this.st.q = q; this.st.pow = pow; S.changed(); }
    void n;
  }
}

class Buzzer extends El { // aktiver Summer 5 V, etwa 25 mA
  stamp(S) { S.cond(this.n[0], this.n[1], this.v(S, 0, 1) > -0.5 ? 1 / 200 : 1e-6); }
  accept(S) { const v = this.v(S, 0, 1); add2(this, v > -0.5 ? v / 200 : 0); this.st.on = v > 2.5; }
}
class Piezo extends Capacitor { // passiver Piezo, 20 nF; misst die Tonhöhe
  constructor(...a) { super(...a); this.noLte = true; }
  get C() { return 2e-8; }
  accept(S) {
    super.accept(S); const v = this.st.v, st = this.st;
    st.mid = heat(st, 'mid', v, S.dt, 0.05); st.pk = Math.max(Math.abs(v - st.mid), (st.pk || 0) * Math.exp(-S.dt / 0.03));
    const hi = v > st.mid + st.pk * 0.2 ? 1 : v < st.mid - st.pk * 0.2 ? 0 : st.hi;
    if (hi === 1 && st.hi === 0) { if (st.te) st.f = 1 / (S.t1 - st.te); st.te = S.t1; }
    st.hi = hi; if (S.t1 - (st.te || 0) > 0.06) st.f = 0;
    st.tone = st.f > 20 && st.pk > 0.5 ? st.f : 0;
  }
}

class Servo extends El { // Klemmen GND, V+, Signal
  get maxDt() { return this.st.move ? 0.005 : 0.02; }
  constructor(...a) { super(...a); this.st.ang ??= 90; this.st.goal ??= this.st.ang; }
  I() { return this.st.move ? 1 / 30 : 1 / 600; }
  stamp(S) { S.cond(this.n[1], this.n[0], this.I()); S.cond(this.n[2], this.n[0], 1e-5); }
  accept(S) {
    const st = this.st, v = this.v(S, 1, 0), i = v * this.I(), s = this.v(S, 2, 0) > 2, is = this.v(S, 2, 0) * 1e-5;
    this.i.set([-i - is, i, is]);
    if (s && !st.hi) st.up = S.t0; if (!s && st.hi && st.up != null) { const w = (S.t0 - st.up) * 1e6; if (w > 400 && w < 2600) { st.goal = Math.max(0, Math.min(180, ((w - 544) * 180) / 1856)); st.seen = S.t1; } }
    st.hi = s; const pow = v > 3.8 && S.t1 - (st.seen ?? -9) < 0.1;
    const d = st.goal - st.ang; const mv = pow && Math.abs(d) > 0.6;
    if (mv) st.ang += Math.sign(d) * Math.min(Math.abs(d), 500 * S.dt);
    if (mv !== !!st.move) { st.move = mv; S.changed(); }
  }
}
class Tmp36 extends El { // Vs, Vout, GND: 0,5 V bei 0 Grad, 10 mV je Grad
  k(S) { return S.v(this.n[0]) - S.v(this.n[2]); }
  constructor(...a) { super(...a); this.nonlinear = true; }
  E(S) { const v = this.k(S); return v > 2.3 ? Math.min(0.5 + 0.01 * this.p.temp, v) : 0; }
  stamp(S) { const e = this.E(S); S.cond(this.n[0], this.n[2], 1e-5); S.cond(this.n[1], this.n[2], 1 / 100); S.cur(this.n[2], this.n[1], e / 100); }
  accept(S) { const io = (this.v(S, 1, 2) - this.E(S)) / 100, q = this.k(S) * 1e-5; this.i.set([q, io, -q - io]); }
}
class HcSr04 extends El { // Vcc, Trig, Echo, GND
  constructor(...a) { super(...a); this.st.echo ??= false; }
  stamp(S) { const n = this.n; S.cond(n[0], n[3], 1 / 1000); S.cond(n[1], n[3], 1e-4); S.cond(n[2], this.st.echo ? n[0] : n[3], 1 / 100); }
  nextEvent() { const s = this.st; return s.t1 > 0 ? s.t1 : s.t2 > 0 ? s.t2 : Infinity; }
  accept(S) {
    const st = this.st, g = 3, pow = this.v(S, 0, g) > 4.2;
    const a = this.v(S, 0, g) / 1000, b = this.v(S, 1, g) * 1e-4, c = this.v(S, 2, st.echo ? 0 : 3) / 100;
    this.i.set([a + (st.echo ? -c : 0), b, c, -a - b - (st.echo ? 0 : c)]);
    const trig = this.v(S, 1, g) > 2;
    if (trig && !st.trig) st.up = S.t0;
    if (!trig && st.trig && pow && !(st.t1 > 0) && !(st.t2 > 0) && S.t0 - st.up > 9.5e-6) { st.t1 = S.t0 + 460e-6; st.ping = S.t0; }
    st.trig = trig;
    const cms = 0.03313 + 0.0000606 * 20; // cm je µs bei 20 Grad
    if (st.t1 > 0 && S.t1 >= st.t1 - 1e-9) { st.echo = true; st.t2 = st.t1 + ((2 * this.p.dist) / cms) * 1e-6; if (this.p.dist > 400) st.t2 = st.t1 + 0.038; st.t1 = 0; S.changed(); }
    else if (st.t2 > 0 && S.t1 >= st.t2 - 1e-9) { st.echo = false; st.t2 = 0; S.changed(); }
  }
}
class Lcd extends El { // GND, VCC, SDA, SCL
  stamp(S) { S.cond(this.n[1], this.n[0], this.st.light ? 1 / 200 : 1 / 1200); S.cond(this.n[2], this.n[1], 1 / 4700); S.cond(this.n[3], this.n[1], 1 / 4700); }
  accept(S) {
    const a = this.v(S, 1, 0) / (this.st.light ? 200 : 1200), b = this.v(S, 2, 1) / 4700, c = this.v(S, 3, 1) / 4700;
    this.i.set([-a, a - b - c, b, c]); this.st.pow = this.v(S, 1, 0) > 4;
  }
}
// Rauschen an einem offenen Eingang, wie es das Netz in die Luft streut
const flattern = (S, k, u) => ((2.5 + 1.6 * Math.sin(S.tEval * 314.16 + k) + 1.2 * Math.sin(S.tEval * 47 + k * 2.3)) * u) / 5;
// Schieberegister 74HC595. Klemmen wie am Chip: 1 bis 7 QB bis QH, 8 GND, 9 QH', 10 SRCLR, 11 SRCLK, 12 RCLK, 13 OE, 14 SER, 15 QA, 16 VCC
export const HC595 = { q: [14, 0, 1, 2, 3, 4, 5, 6], gnd: 7, weiter: 8, clr: 9, takt: 10, uebernahme: 11, oe: 12, ser: 13, vcc: 15 };
class Hc595 extends El {
  constructor(part, n, st, env) {
    super(part, n, st); const H = HC595; this.ein = [H.clr, H.takt, H.uebernahme, H.oe, H.ser]; this.offen = this.ein.map((k) => !!env.lose?.[k]);
    st.sr ??= 0x96; st.q ??= 0x96; st.l ??= [1, 0, 0, 0, 0]; // Nach dem Einschalten steht im echten Chip Zufall
  }
  get maxDt() { return this.offen.some(Boolean) ? 0.004 : 1; }
  an() { return this.st.pow && !this.st.broken; }
  // Ausgang: Innenwiderstand nach Datenblatt (0,2 V bei 6 mA)
  aus(k) { const on = k < 8 ? (this.st.q >> k) & 1 : (this.st.sr >> 7) & 1; return [k < 8 ? HC595.q[k] : HC595.weiter, on, on ? 33 : 28]; }
  stamp(S) {
    const n = this.n, H = HC595, u = this.v(S, H.vcc, H.gnd); S.cond(n[H.vcc], n[H.gnd], this.st.broken ? 1e-9 : 2e-6);
    this.ein.forEach((k, i) => { S.cond(n[k], n[H.gnd], 1e-8); if (this.offen[i]) S.cur(n[H.gnd], n[k], flattern(S, i, u) * 1e-8); });
    for (let k = 0; k < 9; k++) { const [t, on, r] = this.aus(k); if (this.an() && (k === 8 || !this.st.l[3])) S.cond(n[t], n[on ? H.vcc : H.gnd], 1 / r); else S.cond(n[t], n[H.gnd], 1e-9); }
  }
  accept(S) {
    const H = HC595, st = this.st, i = this.i.fill(0), u = this.v(S, H.vcc, H.gnd), br = (a, b, x) => { i[a] += x; i[b] -= x; };
    br(H.vcc, H.gnd, u * (st.broken ? 1e-9 : 2e-6)); for (const k of this.ein) br(k, H.gnd, this.v(S, k, H.gnd) * 1e-8);
    for (let k = 0; k < 9; k++) { const [t, on, r] = this.aus(k); if (this.an() && (k === 8 || !st.l[3])) { const g = on ? H.vcc : H.gnd; br(t, g, this.v(S, t, g) / r); } }
    if (heat(st, 'ueber', Math.max(0, u - 7), S.dt, 0.02) > 0.05 && !st.broken) { st.broken = 'durchgebrannt'; S.changed(); }
    const pow = u > 1.9; if (pow !== !!st.pow) { st.pow = pow; if (!pow) { st.sr = 0x96; st.q = 0x96; } S.changed(); } if (!pow) return;
    const l = this.ein.map((k, j) => { const x = this.offen[j] ? flattern(S, j, u) : this.v(S, k, H.gnd); return x > 0.55 * u ? 1 : x < 0.4 * u ? 0 : st.l[j]; }), alt = st.l, sr = st.sr, q = st.q; st.l = l;
    if (l[2] && !alt[2]) st.q = sr; // die Ausgänge übernehmen den Stand vor einem gleichzeitigen Schiebetakt
    if (st.q !== q) st.wechsel = S.t1;
    if (!l[0]) st.sr = 0; else if (l[1] && !alt[1]) st.sr = ((sr << 1) | l[4]) & 255;
    if (st.q !== q || (st.sr >> 7) !== (sr >> 7) || l[3] !== alt[3]) S.changed();
  }
}
// Motortreiber L293D: vier Halbbrücken mit eingebauten Freilaufdioden. Klemmen wie am Chip
export const L293 = { k: [[1, 2, 0], [6, 5, 0], [9, 10, 8], [14, 13, 8]], gnd: 3, vm: 7, vcc: 15 }; // Eingang, Ausgang, Freigabe
const L_OBEN = [9.14e-9, 0.05, 0.83], L_UNTEN = [4.99e-7, 0.05, 0.83], L_DIODE = [1.36e-8, 0.05, 0.7]; // 1,4 V, 1,2 V und 1,3 V bei 0,6 A
class L293d extends El {
  constructor(part, n, st, env) { super(part, n, st); this.nonlinear = true; this.offen = env.lose || []; st.e ??= [0, 0]; st.a ??= [0, 0, 0, 0]; }
  zweige() { // [von, nach, Kennlinie], jeder leitet nur in eine Richtung
    const { gnd, vm } = L293, st = this.st, Z = []; L293.k.forEach(([, y], c) => { if (st.pow && !st.broken && st.e[c >> 1]) Z.push(st.a[c] ? [vm, y, L_OBEN] : [y, gnd, L_UNTEN]); Z.push([y, vm, L_DIODE], [gnd, y, L_DIODE]); }); return Z;
  }
  ruhe() { const st = this.st; if (!st.pow || st.broken) return 1e-6; const tief = st.a.filter((x, c) => st.e[c >> 1] && !x).length; return (st.e[0] || st.e[1] ? 0.013 + 0.0055 * tief : 0.008) / 5; } // 8 bis 35 mA aus der Logikversorgung
  stamp(S) {
    const n = this.n, { gnd, vcc, vm } = L293; S.cond(n[vcc], n[gnd], this.ruhe()); S.cond(n[vm], n[gnd], 1e-4);
    for (const k of [0, 8, 1, 6, 9, 14]) { S.cond(n[k], n[vcc], 6.6e-7); S.cond(n[k], n[gnd], 1e-9); }
    for (const [a, b, m] of this.zweige()) { const v = S.v(n[a]) - S.v(n[b]), [i, g] = diodeIV(v, ...m); S.cond(n[a], n[b], g + 1e-9); S.cur(n[a], n[b], i - g * v); }
  }
  accept(S) {
    const { gnd, vcc, vm, k } = L293, st = this.st, i = this.i.fill(0), br = (a, b, x) => { i[a] += x; i[b] -= x; };
    br(vcc, gnd, this.v(S, vcc, gnd) * this.ruhe()); br(vm, gnd, this.v(S, vm, gnd) * 1e-4); for (const e of [0, 8, 1, 6, 9, 14]) { br(e, vcc, this.v(S, e, vcc) * 6.6e-7); br(e, gnd, this.v(S, e, gnd) * 1e-9); }
    for (const [a, b, m] of this.zweige()) { const v = this.v(S, a, b); br(a, b, diodeIV(v, ...m)[0] + v * 1e-9); }
    const h = heat(st, 'last', Math.max(...k.map(([, y]) => Math.abs(i[y]))), S.dt, 1); if ((h > 1.5 || this.v(S, vm, gnd) > 38 || this.v(S, vcc, gnd) > 38) && !st.broken) { st.broken = 'durchgebrannt'; S.changed(); }
    const pow = this.v(S, vcc, gnd) > 4.2, lies = (t, x) => { if (this.offen[t]) return 1; const u = this.v(S, t, gnd); return u > 2.1 ? 1 : u < 1.6 ? 0 : x; }; // offene Eingänge gelten als HIGH
    const e = [lies(0, st.e[0]), lies(8, st.e[1])], a = k.map(([x], c) => lies(x, st.a[c])); if (pow !== !!st.pow || e.some((x, c) => x !== st.e[c]) || a.some((x, c) => x !== st.a[c])) { Object.assign(st, { pow, e, a }); S.changed(); }
  }
}
// Bewegungsmelder HC-SR501: VCC, OUT, GND. Ausgang 3,3 V über 1 kOhm
export const PIR_SPERRE = 2.5;
class Pir extends El {
  constructor(...a) { super(...a); this.st.hi ??= false; this.st.ende ??= 0; this.st.sperre ??= 0; }
  stamp(S) { const [v, o, g] = this.n; S.cond(v, g, 1 / 77000); if (this.st.hi) { S.vccs(v, o, g, o, 1e-3); S.cur(v, o, 3.3e-3); } else S.cond(o, g, 1e-3); }
  nextEvent() { const s = this.st, z = s.hi ? (this.p.move ? Infinity : s.ende) : this.p.move ? s.sperre : 0; return z > 0 ? z : Infinity; }
  accept(S) {
    const st = this.st, q = this.v(S, 0, 2) / 77000, x = st.hi ? (3.3 - this.v(S, 1, 2)) * 1e-3 : -this.v(S, 1, 2) * 1e-3; this.i.set(st.hi ? [q + x, -x, -q] : [q, -x, x - q]);
    const pow = this.v(S, 0, 2) > 4.3, was = st.hi; if (pow && this.p.move && (st.hi || S.t1 >= st.sperre - 1e-9)) { st.hi = true; st.ende = S.t1 + this.p.zeit; }
    if (st.hi && (!pow || (!this.p.move && S.t1 >= st.ende - 1e-9))) { st.hi = false; st.sperre = S.t1 + PIR_SPERRE; }
    if (st.hi !== was) S.changed();
  }
}
// Joystick KY-023: GND, +5V, VRx, VRy, SW. Zwei Potentiometer mit je 10 kOhm, die Mitte liegt nie ganz genau bei der Hälfte
export const JOY_MITTE = [0.507, 0.492];
export const joyLage = (c, x) => (x < 0 ? c * (1 + Math.max(-1, x)) : c + (1 - c) * Math.min(1, x));
class Joystick extends El {
  teile() { const st = this.st; return [st.zx ?? this.p.x, st.zy ?? this.p.y].map((x, k) => { const f = joyLage(JOY_MITTE[k], x); return [2 + k, Math.max(1e4 * f, 5), Math.max(1e4 * (1 - f), 5)]; }); }
  taste() { return this.st.pressed || this.p.hold ? 1 / R_ON : 1e-11; }
  stamp(S) { const n = this.n; for (const [t, a, b] of this.teile()) { S.cond(n[t], n[0], 1 / a); S.cond(n[1], n[t], 1 / b); } S.cond(n[4], n[0], this.taste()); }
  accept(S) { const i = this.i.fill(0), br = (a, b, x) => { i[a] += x; i[b] -= x; }; for (const [t, a, b] of this.teile()) { br(t, 0, this.v(S, t, 0) / a); br(1, t, this.v(S, 1, t) / b); } br(4, 0, this.v(S, 4, 0) * this.taste()); }
}
// Schrittmotor 28BYJ-48 (5 V, 50 Ohm je Spule, Getriebe 1 zu 64) auf der Treiberplatine mit ULN2003.
// Klemmen IN1 bis IN4, GND, 5 V. IN1 und IN3 ziehen den Läufer in entgegengesetzte Richtungen, IN2 und IN4 ebenso.
// Der Läufer dreht dem Feld nach: dδ/dt = -ω · sin δ. ω ist so gewählt, dass er an 5 V ohne Last bis 600 volle Schritte je Sekunde mitkommt (Datenblatt).
export const SCHRITT = { gnd: 4, vcc: 5, umdrehung: 2048, max: 600 };
const TREIBER = 0.7, SPULE = 52; // ULN2003: rund 0,9 V bei 100 mA, dazu 50 Ohm Wicklung
const FELD = Math.SQRT2 * ((4.95 - TREIBER) / SPULE), FOLGT = 1.763 * SCHRITT.max;
const grad180 = (x) => x - 360 * Math.round(x / 360);
class Stepper extends El {
  constructor(...a) { super(...a); this.nonlinear = true; const st = this.st; st.el ??= 0; st.soll ??= st.el; st.ang ??= 0; st.v ??= 0; st.upm ??= 0; st.verloren ??= 0; st.gegen ??= 0; st.hell ??= [0, 0, 0, 0]; }
  zweige(V) { // [von, nach, Strom, Leitwert]
    const { gnd, vcc } = SCHRITT, Z = [[vcc, gnd, 1e-6 * V(vcc, gnd), 1e-6]];
    for (let k = 0; k < 4; k++) {
      const e = V(k, gnd), u = V(vcc, gnd), f = Math.max(0, Math.min(1, (e - 1.4) / 0.8)); Z.push([k, gnd, e > 1.3 ? (e - 1.3) / 2700 + 1.3e-5 : e * 1e-5, e > 1.3 ? 1 / 2700 : 1e-5]);
      if (f && u > TREIBER) Z.push([vcc, gnd, (f * (u - TREIBER)) / SPULE, f / SPULE, k]); if (f && u > 2.6) Z.push([vcc, gnd, (f * (u - 2.6)) / 1000, f / 1000]);
    }
    return Z;
  }
  stamp(S) { const n = this.n, V = (a, b) => S.v(n[a]) - S.v(n[b]); for (const [a, b, i, g] of this.zweige(V)) { S.cond(n[a], n[b], g); S.cur(n[a], n[b], i - g * V(a, b)); } }
  accept(S) {
    const st = this.st, I = [0, 0, 0, 0], dt = S.dt; this.i.fill(0); for (const [a, b, i, , k] of this.zweige((x, y) => this.v(S, x, y))) { this.i[a] += i; this.i[b] -= i; if (k !== undefined) I[k] = i; }
    const x = I[0] - I[2], y = I[1] - I[3], F = Math.hypot(x, y), vor = st.el;
    let an = 0; for (let k = 0; k < 4; k++) if (I[k] > 0.01) an |= 1 << k; if (an !== st.an) { st.an = an; st.seit = 0; } st.seit += dt;
    const e = Math.exp(-dt / 0.005); st.hast = (st.hast || 0) * e + (an && st.seit <= 3e-5 ? 1 : 0) * (1 - e); if (st.hast > 0.5) st.fehlt = S.t1; // so schnell kann er gar nicht folgen
    if (F > 0.012 && st.seit > 3e-5) { // Unter 12 mA hält ihn das Getriebe fest. Was kürzer als 30 µs dauert, während die Pins nacheinander schalten, bewegt ihn nicht
      const ziel = (Math.atan2(y, x) * 180) / Math.PI, s = grad180(ziel - st.soll); let d = grad180(ziel - st.el);
      if (Math.abs(s) > 179.5) { if (!st.offen) { st.offen = true; st.hin = -(st.hin || 1); } } else st.soll += s; // genau gegenüber zieht ihn nichts in eine bestimmte Richtung, er zappelt hin und her
      if (st.offen && Math.abs(d) < 90) { st.offen = false; st.soll = st.el + d; }
      if (Math.abs(d) > 179.5) d = 179.5 * (st.hin || 1);
      const r = (2 * Math.atan(Math.tan((d * Math.PI) / 360) * Math.exp((-FOLGT * F * dt) / FELD)) * 180) / Math.PI; st.el += d - r;
      const ab = st.soll - st.el; if (Math.abs(ab) > 200) { const k = Math.round(ab / 360); st.soll -= 360 * k; st.verloren += 4 * Math.abs(k); st.fehlt = S.t1; }
    }
    const a = Math.exp(-dt / 0.3); st.v = st.v * a + ((st.el - vor) / dt) * (1 - a); st.upm = ((st.v / 90) * 60) / SCHRITT.umdrehung; st.ang = ((st.el / 90) * 360) / SCHRITT.umdrehung;
    const b = Math.exp(-dt), g = (I[0] > 0.01 && I[2] > 0.01) || (I[1] > 0.01 && I[3] > 0.01) ? 1 : 0; st.gegen = st.gegen * b + g * (1 - b); const h = Math.exp(-dt / 0.05); for (let k = 0; k < 4; k++) st.hell[k] = st.hell[k] * h + (I[k] > 0.01 ? 1 : 0) * (1 - h);
  }
}
class Reed extends Contacts { pairs() { return [[0, 1, !!this.p.magnet]]; } }
// Solarmodul 6 V, 1 W: zwölf Zellen in Reihe. Bei voller Sonne 183 mA Kurzschlussstrom und 7,2 V im Leerlauf
export function solarIV(v, sonne) { const l = 0.183 * (sonne / 1000), [i, g] = diodeIV(v + l, 3.2e-9, 0.4033, 1); return [i - l + v * 1e-4, g + 1e-4]; } // l mal 1 Ohm Innenwiderstand
class Solar extends El {
  constructor(...a) { super(...a); this.nonlinear = true; }
  stamp(S) { const v = this.v(S, 0, 1), [i, g] = solarIV(v, this.p.sun); S.cond(this.n[0], this.n[1], g); S.cur(this.n[0], this.n[1], i - g * v); }
  accept(S) { add2(this, solarIV(this.v(S, 0, 1), this.p.sun)[0]); }
}
class Meter extends El {
  constructor(...a) { super(...a); if (this.p.mode === 'V') this.g = 1e-7; else if (this.p.mode === 'A') this.g = 10; }
  stamp(S) { if (this.g) S.cond(this.n[0], this.n[1], this.g); else { S.cond(this.n[0], this.n[1], 1e-3); S.cur(this.n[1], this.n[0], 3e-4); } }
  accept(S) { const v = this.v(S, 0, 1); add2(this, this.g ? v * this.g : v * 1e-3 - 3e-4); }
}

// Arduino Uno. Klemmen in der Reihenfolge von UNO_PINS
export const UNO_PINS = [
  ['SCL', 7.4, 1], ['SDA', 8.4, 1], ['AREF', 9.4, 1], ['GND', 10.4, 1], ['D13', 11.4, 1], ['D12', 12.4, 1], ['D11', 13.4, 1], ['D10', 14.4, 1], ['D9', 15.4, 1], ['D8', 16.4, 1],
  ['D7', 18, 1], ['D6', 19, 1], ['D5', 20, 1], ['D4', 21, 1], ['D3', 22, 1], ['D2', 23, 1], ['D1', 24, 1], ['D0', 25, 1],
  ['NC', 11, 20], ['IOREF', 12, 20], ['RESET', 13, 20], ['3.3V', 14, 20], ['5V', 15, 20], ['GND2', 16, 20], ['GND3', 17, 20], ['VIN', 18, 20],
  ['A0', 20, 20], ['A1', 21, 20], ['A2', 22, 20], ['A3', 23, 20], ['A4', 24, 20], ['A5', 25, 20],
];
export const UNO_IDX = Object.fromEntries(UNO_PINS.map((p, i) => [p[0], i]));
const IO = [];
for (let n = 0; n < 20; n++) IO.push(UNO_IDX[n < 14 ? `D${n}` : `A${n - 14}`]);
export const UNO_IO = IO;
const G = UNO_IDX.GND, V5 = UNO_IDX['5V'], V3 = UNO_IDX['3.3V'], VIN = UNO_IDX.VIN;
const R_PIN = 25, R_PULL = 35000, R_USB = 0.12;

class UnoEl extends El {
  constructor(part, n, st, env) {
    super(part, n, st); this.uno = env.uno; this.used = env.used; this.nonlinear = true;
    this.conn = IO.map((t) => this.used[t]);
    st.e5 ??= this.p.usb ? 5 : 0; st.iusb ??= 0;
  }
  // Die 5-V-Schiene: USB oder Spannungsregler an VIN
  rail() { return this.st.trip ? 0 : this.p.usb ? 5 : this.st.e5; }
  get on() { return (this.st.v5 ?? this.rail()) > 2.7; }
  noise(S, k) { return 2.5 + 1.6 * Math.sin(S.tEval * 314.16 + k) + 1.2 * Math.sin(S.tEval * 47 + k * 2.3); }
  prot(S, k, ref) { // Schutzdioden im Chip
    const v = S.v(this.n[k]) - S.v(this.n[G]);
    return [diodeIV(v - ref, 1e-12, 1.2 * VT, 10), diodeIV(-v, 1e-12, 1.2 * VT, 10), v];
  }
  stamp(S) {
    const n = this.n, g = n[G], v5 = n[V5], r = this.rail();
    if (r > 0) { S.cond(v5, g, 1 / R_USB); S.cur(g, v5, r / R_USB); } else S.cond(v5, g, 1 / 100);
    if (this.used[V3]) { const e = r > 3.5 ? 3.3 : 0; S.cond(n[V3], g, 2); S.cur(g, n[V3], e * 2); }
    if (this.used[VIN]) S.cond(n[VIN], g, 1e-5), S.cur(n[VIN], g, this.st.ivin || 0);
    if (this.used[UNO_IDX.RESET]) S.cond(n[UNO_IDX.RESET], v5, 1e-4);
    const on = this.on;
    for (let k = 0; k < 20; k++) {
      if (!this.conn[k]) continue;
      const t = IO[k], p = this.uno.pins[k];
      if (on && p.mode === 1) S.cond(n[t], this.uno.level(k, S.tUs) ? v5 : g, 1 / R_PIN);
      else {
        if (on && p.out) S.cond(n[t], v5, 1 / R_PULL);
        S.cond(n[t], g, 1e-8); if (on) S.cur(g, n[t], this.noise(S, k) * 1e-8);
        const [[i1, g1], [i2, g2], v] = this.prot(S, t, S.v(v5) - S.v(g));
        S.cond(n[t], v5, g1); S.cur(n[t], v5, i1 - g1 * (S.v(n[t]) - S.v(v5)));
        S.cond(n[t], g, g2); S.cur(n[t], g, -i2 - g2 * v);
      }
    }
  }
  get maxDt() { return this.uno.intr ? 0.0005 : this.conn.some((c, k) => c && this.uno.pins[k].mode === 0) ? 0.004 : 1; }
  accept(S) {
    const n = this.n, i = this.i.fill(0), st = this.st, vg = S.v(n[G]), V = (t) => S.v(n[t]) - vg;
    const br = (t, x) => { i[t] += x; i[G] -= x; };
    const r = this.rail(), v5 = V(V5), on = this.on; let ivcc = 0, ignd = 0;
    for (let k = 0; k < 20; k++) {
      if (!this.conn[k]) continue;
      const t = IO[k], p = this.uno.pins[k]; let x;
      if (on && p.mode === 1) { const h = this.uno.level(k, S.tUs); x = (V(t) - (h ? v5 : 0)) / R_PIN; i[t] = x; if (h) ivcc -= x; else { ignd += x; } st.hi ||= {}; st.hi[k] = h; }
      else {
        const pu = on && p.out ? (V(t) - v5) / R_PULL : 0, ns = on ? (V(t) - this.noise(S, k)) * 1e-8 : V(t) * 1e-8;
        const [[i1], [i2]] = this.prot(S, t, v5); i[t] = pu + ns + i1 - i2; ivcc -= pu + i1;
      }
    }
    // Ströme aus der 5-V-Schiene: Pins mit HIGH und die Buchse 5V
    const irail = r > 0 ? (r - v5) / R_USB : -v5 / 100;
    i[V5] = -(irail - ivcc);
    if (this.used[V3]) { const e = r > 3.5 ? 3.3 : 0; i[V3] = (V(V3) - e) * 2; }
    if (this.used[UNO_IDX.RESET]) i[UNO_IDX.RESET] = (V(UNO_IDX.RESET) - v5) * 1e-4;
    st.v5 = v5; st.i5 = heat(st, 'i5', irail - (i[V3] || 0), S.dt, 0.05);
    if (this.used[VIN]) {
      const vin = V(VIN); i[VIN] = vin * 1e-5 + (st.ivin || 0); st.vin = vin;
      if (!this.p.usb) {
        const e = Math.max(0, Math.min(5, vin - 1.1)), old = st.e5; st.e5 += (e - st.e5) * Math.min(1, S.dt / 0.0004 + 0.02);
        st.ivin = vin > 1 ? Math.max(0, irail) + 0.045 * Math.min(1, st.e5 / 5) : 0;
        if (Math.abs(st.e5 - old) > 1e-3) S.moving = true;
      } else st.ivin = 0;
    } else if (!this.p.usb) { st.e5 = 0; }
    let sum = 0; for (let t = 0; t < i.length; t++) if (t !== G) sum += i[t]; i[G] = -sum;
    // USB-Sicherung: ab etwa 0,5 A dauerhaft schaltet der Anschluss ab
    if (this.p.usb && !st.trip && heat(st, 'over', irail, S.dt, 0.15) > 0.55) { st.trip = true; S.changed(); }
    for (let k = 0; k < 20; k++) if (this.conn[k]) { (st.pin ||= [])[k] = Math.max(Math.abs(i[IO[k]]), (st.pin[k] || 0) * Math.exp(-S.dt / 0.5)); }
    void ignd;
  }
  nextEvent(t) { return this.uno.nextEdge(t * 1e6, this.conn) * 1e-6; }
}

export function makeElement(part, n, st, env) {
  const p = part.props;
  switch (part.type) {
    case 'uno': return new UnoEl(part, n, st, env);
    case 'battery': return new Battery(part, n, st);
    case 'lab': return new LabSupply(part, n, st);
    case 'ac': return new ACSource(part, n, st);
    case 'resistor': return new Resistor(part, n, st);
    case 'ldr': return new Ldr(part, n, st);
    case 'ntc': return new Ntc(part, n, st);
    case 'pot': return new Pot(part, n, st);
    case 'led': return new Diode(part, n, st, ledModel(p.color));
    case 'diode': return new Diode(part, n, st, DIODES[p.model]);
    case 'zener': return new Diode(part, n, st, zenerModel(p.vz));
    case 'rgb': return new LedGroup(part, n, st, ['rot', null, 'gruen', 'blau'], 1);
    case 'seg7': return new LedGroup(part, n, st, ['rot', 'rot', null, 'rot', 'rot', 'rot', 'rot', null, 'rot', 'rot'], 2);
    case 'elko': case 'kerko': return new Capacitor(part, n, st);
    case 'coil': return new Inductor(part, n, st, p.l, p.rw ?? 1);
    case 'trafo': return new Transformer(part, n, st);
    case 'motor': return new Motor(part, n, st);
    case 'button': return new Button(part, n, st);
    case 'slide': return new SlideSwitch(part, n, st);
    case 'relay': return new Relay(part, n, st);
    case 'fuse': return new Fuse(part, n, st);
    case 'lamp': return new Lamp(part, n, st);
    case 'npn': case 'pnp': return new Bjt(part, n, st, BJTS[p.model], p.model === 'PN2222A' ? [2, 1, 0] : [0, 1, 2]);
    case 'mosfet': return new Mosfet(part, n, st);
    case 'ne555': return new Timer555(part, n, st);
    case 'buzzer': return new Buzzer(part, n, st);
    case 'piezo': return new Piezo(part, n, st);
    case 'servo': return new Servo(part, n, st);
    case 'tmp36': return new Tmp36(part, n, st);
    case 'sonar': return new HcSr04(part, n, st);
    case 'lcd': return new Lcd(part, n, st);
    case 'meter': return new Meter(part, n, st);
    case 'hc595': return new Hc595(part, n, st, env);
    case 'l293d': return new L293d(part, n, st, env);
    case 'pir': return new Pir(part, n, st);
    case 'joystick': return new Joystick(part, n, st);
    case 'stepper': return new Stepper(part, n, st);
    case 'reed': return new Reed(part, n, st);
    case 'solar': return new Solar(part, n, st);
    default: return null;
  }
}

// Hängt das Display mit SDA an A4 und SCL an A5?
export function lcdWired(p, sim) { const c = sim.nl.partCt.get(p.id), u = sim.unoEl && sim.nl.partCt.get(sim.unoEl.part.id); const ix = (n) => UNO_PINS.findIndex((x) => x[0] === n); return !!u && c[2].net === u[ix('A4')].net && c[3].net === u[ix('A5')].net; }
export const LCD_ADRESSE = 0x27;
// Was das Display zeigt. Mit Strom, aber ohne Startbefehl leuchtet ein echtes und zeigt oben 16 volle Kästchen
export function lcdBild(p, sim) {
  const L = sim.uno.lcd, leer = ' '.repeat(16); if (!sim.st(p.id).pow) return { hell: false, zeilen: [leer, leer], start: false };
  if (!L?.da || L.addr !== LCD_ADRESSE || !lcdWired(p, sim)) return { hell: L?.da === false && L.addr === LCD_ADRESSE && lcdWired(p, sim) ? L.light : true, zeilen: ['\u2588'.repeat(16), leer], start: false };
  return { hell: L.light, zeilen: L.on ? [L.zeile(0), L.zeile(1)] : [leer, leer], start: true, eigen: L.cg, marke: L.on && (L.unter || L.block) ? L.marke() : null, block: L.block, unter: L.unter };
}
