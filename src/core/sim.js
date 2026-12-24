// Zeitschrittsimulation: Knotenanalyse, Newton, Trapezregel mit Fehlerkontrolle
import { solveLinear } from './solver.js';
import { makeElement, UNO_IO, UNO_IDX, lcdBild } from './elements.js';
import { buildNetlist } from './netlist.js';
import { Uno } from './uno.js';

const GMIN = 1e-12, WAVES = 3; // so viele verschiedene Frequenzen zerlegt die Stromansicht

const ANLAUF = 0.01;
export class Sim {
  constructor() {
    this.t = 0; this.states = new Map(); this.uno = new Uno(); this.code = null; this.circuit = null;
    this.els = []; this.elById = new Map(); this.dt = 1e-5; this.failed = false; this.steps = 0;
    this.uno.sense = (n) => this.pinVolt(n);
    this.uno.vref = () => this.unoEl?.st.v5 || 5;
  }
  setCode(code) { if (code === this.code) return this.uno.error; this.code = code; const e = this.uno.load(code); this.unoStart(); return e; }
  // Ein echter Uno braucht nach dem Einschalten einen Augenblick, bis das Programm läuft. Bis dahin stehen alle Spannungen
  unoStart() { this.unoT0 = this.t + ANLAUF; this.event = true; if (this.unoEl) this.unoEl.st.trip = false; }
  resetUno() { this.uno.serial = []; this.uno.reset(); this.unoStart(); }
  resetAll() { this.states.clear(); this.t = 0; this.uno.serial = []; this.uno.reset(); this.unoT0 = ANLAUF; if (this.circuit) this.setCircuit(this.circuit); }
  st(id) { if (!this.states.has(id)) this.states.set(id, {}); return this.states.get(id); }

  setCircuit(c) {
    this.circuit = c;
    const nl = (this.nl = buildNetlist(c));
    for (const id of this.states.keys()) if (!c.parts.some((p) => p.id === id)) this.states.delete(id);
    this.els = []; this.elById = new Map(); this.unoEl = null;
    for (const p of c.parts) {
      if (p.type === 'board') continue;
      const cts = nl.partCt.get(p.id), nodes = cts.map((x) => x.net);
      const env = { lose: cts.map((x) => nl.nets[x.net].contacts.every((o) => !o.part || o.part === p.id)) };
      if (p.type === 'uno') {
        if (this.unoEl) continue; // nur ein Uno je Aufbau
        env.uno = this.uno;
        env.used = cts.map((x) => nl.nets[x.net].contacts.some((o) => o.part !== p.id));
        nodes.forEach((_, i) => { if (!env.used[i] && i !== UNO_IDX.GND && i !== UNO_IDX['5V']) nodes[i] = -1; });
      }
      const el = makeElement(p, nodes, this.st(p.id), env);
      if (!el) continue;
      el.sum = new Float64Array(nodes.length); el.sq = new Float64Array(nodes.length); el.mean = new Float64Array(nodes.length); el.rms = new Float64Array(nodes.length);
      el.q = { m: new Float64Array(nodes.length), r: new Float64Array(nodes.length), alt: new Uint8Array(nodes.length), h: Array.from({ length: 2 * WAVES }, () => new Float64Array(nodes.length)), P: 0, U: 0, Ur: 0, Ualt: 0, U2r: 0 };
      el.a = { s: new Float64Array(nodes.length), q: new Float64Array(nodes.length), lo: new Float64Array(nodes.length), hi: new Float64Array(nodes.length), sg: new Int8Array(nodes.length), fl: new Uint32Array(nodes.length), h: new Float64Array(2 * WAVES * nodes.length), P: 0, U: 0, Uq: 0, Ulo: 0, Uhi: 0, Usg: 0, Ufl: 0, U2q: 0 };
      this.els.push(el); this.elById.set(p.id, el);
      if (p.type === 'uno') this.unoEl = el;
    }
    this.number();
    this.event = true; this.failed = false;
    const N = nl.nets.length; this.vMean = new Float64Array(N); this.vSum = new Float64Array(N);
    this.qV = { m: new Float64Array(N), r: new Float64Array(N), alt: new Uint8Array(N) }; this.aV = { s: new Float64Array(N), q: new Float64Array(N), lo: new Float64Array(N), hi: new Float64Array(N), sg: new Int8Array(N), fl: new Uint32Array(N) };
    this.freqs = [...new Set(this.els.filter((e) => e.part.type === 'ac').map((e) => e.part.props.freq))].sort((a, b) => a - b).slice(0, WAVES);
    // freie Plätze für Oberwellen: Hinter einem Gleichrichter schwingt der Strom doppelt so schnell
    for (let m = 2; this.freqs.length && this.freqs.length < WAVES; m++) if (!this.freqs.includes(m * this.freqs[0])) this.freqs.push(m * this.freqs[0]); this.ref = null; this.waves = 0; this.seq = (this.seq || 0) + 1;
    this.watch = null; this.clearWindow();
  }
  // Inseln bilden und je Insel einen Bezugspunkt (0 V) wählen
  number() {
    const N = this.nl.nets.length, par = Array.from({ length: N }, (_, i) => i);
    const f = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
    for (const e of this.els) for (const g of e.groups) { let a = -1; for (const k of g) { const n = e.n[k]; if (n < 0) continue; if (a < 0) a = f(n); else par[f(n)] = a = f(a); } }
    const ref = new Map(); // Wurzel -> Netz
    const prio = [];
    if (this.unoEl) prio.push(this.unoEl.n[UNO_IDX.GND]);
    for (const t of ['battery', 'lab', 'ac', 'solar']) for (const e of this.els) if (e.part.type === t) prio.push(e.n[1]);
    for (const e of this.els) for (const g of e.groups) for (const k of g) if (e.n[k] >= 0) prio.push(e.n[k]);
    for (const n of prio) { const r = f(n); if (!ref.has(r)) ref.set(r, n); }
    this.root = par.map((_, i) => f(i)); this.refNet = ref;
    this.idx = new Int32Array(N).fill(-1); this.n = 0;
    const used = new Set(this.els.flatMap((e) => e.n.filter((x) => x >= 0)));
    for (let i = 0; i < N; i++) if (used.has(i) && ref.get(f(i)) !== i) this.idx[i] = this.n++;
    this.G = new Float64Array(this.n * this.n); this.b = new Float64Array(this.n);
    const old = this.x, oldIdx = this.oldKeys;
    this.x = new Float64Array(this.n);
    // alte Spannungen als Startwert
    const keys = new Map(); this.nl.nets.forEach((nt, i) => { if (this.idx[i] >= 0) for (const ct of nt.contacts) keys.set(ct.key, this.idx[i]); });
    if (old && oldIdx) for (const [k, i] of keys) if (oldIdx.has(k)) this.x[i] = old[oldIdx.get(k)] || 0;
    this.oldKeys = keys;
    this.y = Float64Array.from(this.x);
    this.map = this.idx;
    this.nonlinear = this.els.some((e) => e.nonlinear);
    this.reactive = this.els.some((e) => (e.cap && !e.noLte) || e.ind);
    this.inductive = this.els.some((e) => e.ind);
  }
  volt(net) { return net >= 0 && this.idx[net] >= 0 ? this.x[this.idx[net]] : 0; }
  pinVolt(n) {
    const e = this.unoEl; if (!e) return 0;
    const t = UNO_IO[n], p = this.uno.pins[n];
    if (!e.used[t]) { if (p.mode === 1) return p.out ? e.st.v5 || 5 : 0; if (p.out) return e.st.v5 || 5; return Math.max(0, Math.min(5, e.noise({ tEval: this.t }, n))); }
    return this.volt(e.n[t]) - this.volt(e.n[UNO_IDX.GND]);
  }
  changed() { this.event = true; }

  // Messwerte zum Ablesen: Mittelwert, Effektivwert und Leistung über ein Fenster aus ganzen Perioden.
  // Ohne Fenster (win = 0) gilt jeweils der letzte Aufruf von advance.
  setWindow(speed = 1) {
    const want = 0.12 * speed; let T = 0; for (const e of this.els) if (e.part.type === 'ac') T = Math.max(T, 1 / e.part.props.freq);
    const w = T ? Math.floor(want / T + 1e-6) * T : this.unoEl && want > 6e-3 ? Math.round(want / 2.04e-3) * 2.04e-3 : want;
    this.fast = T > 0 && w > 0; if (w !== this.win) { this.win = w; this.clearWindow(); }
  }
  clearWindow() { this.win ||= 0; this.qReady = false; this.wT = 0; this.wEnd = this.t + this.win; for (const e of this.els) this.zero(e.a); this.zero(this.aV); if (this.ref) this.ref.x = 0; if (this.watch) this.zero(this.watch.a); }
  zero(a) { for (const k in a) { const x = a[k]; if (typeof x === 'number') a[k] = k.endsWith('lo') ? Infinity : k.endsWith('hi') ? -Infinity : 0; else x.fill(k === 'lo' ? Infinity : k === 'hi' ? -Infinity : 0); } }
  gather(dt) {
    const { s, q, lo, hi, sg, fl } = this.aV; this.wT += dt;
    for (let i = 0; i < s.length; i++) { const v = this.volt(i); s[i] += v * dt; q[i] += v * v * dt; if (v < lo[i]) lo[i] = v; if (v > hi[i]) hi[i] = v; const g = v > 1e-3 ? 1 : v < -1e-3 ? -1 : 0; if (g && g !== sg[i]) { if (sg[i]) fl[i]++; sg[i] = g; } }
    // Schwingungsanteile: bei Wechselquellen nach Frequenz, sonst im Takt der stärksten Schwingung
    const F = this.freqs, H = this.fast ? F.length : 0, C = [], D = []; for (let j = 0; j < H; j++) { const p = 2 * Math.PI * F[j] * (this.t + dt); C[j] = Math.cos(p) * dt; D[j] = Math.sin(p) * dt; }
    const rf = !H && this.ref, rx = rf ? (rf.e.i[rf.k] - rf.m) * dt : 0; if (rf) rf.x += rx * rx / dt;
    for (const e of this.els) {
      const a = e.a, n = e.n; let P = 0;
      for (let k = 0; k < e.i.length; k++) { const x = e.i[k]; a.s[k] += x * dt; a.q[k] += x * x * dt; if (x < a.lo[k]) a.lo[k] = x; if (x > a.hi[k]) a.hi[k] = x; const g = x > 1e-6 ? 1 : x < -1e-6 ? -1 : 0; if (g && g !== a.sg[k]) { if (a.sg[k]) a.fl[k]++; a.sg[k] = g; } if (H) for (let j = 0; j < H; j++) { a.h[(2 * j) * e.i.length + k] += x * C[j]; a.h[(2 * j + 1) * e.i.length + k] += x * D[j]; } else if (rf) a.h[k] += x * rx; if (x) P += x * this.volt(n[k]); }
      a.P += P * dt;
      if (n.length === 2 || n.length === 4) { const u = this.volt(n[0]) - this.volt(n[1]); a.U += u * dt; a.Uq += u * u * dt; if (u < a.Ulo) a.Ulo = u; if (u > a.Uhi) a.Uhi = u; const g = u > 1e-3 ? 1 : u < -1e-3 ? -1 : 0; if (g && g !== a.Usg) { if (a.Usg) a.Ufl++; a.Usg = g; } }
      if (n.length === 4) { const u = this.volt(n[2]) - this.volt(n[3]); a.U2q += u * u * dt; }
    }
    if (this.watch) { let I = 0; for (const [e, k, c] of this.watch.co) I += e.i[k] * c; const a = this.watch.a; a.s += I * dt; a.q += I * I * dt; if (I < a.lo) a.lo = I; if (I > a.hi) a.hi = I; const g = I > 1e-6 ? 1 : I < -1e-6 ? -1 : 0; if (g && g !== a.sg) { if (a.sg) a.fl++; a.sg = g; } }
  }
  publish(done) {
    const w = this.wT; if (!w) return; const full = this.win > 0;
    // Wechselgröße: geht deutlich und immer wieder in beide Richtungen. Einmaliges Umschalten zählt nicht.
    const alt = (lo, hi, eps, fl, m, r) => (full && (this.fast || fl > 3) && lo < -eps && hi > eps && (Math.min(-lo, hi) > 0.2 * Math.max(-lo, hi) || Math.abs(m) < 0.1 * r) ? 1 : 0);
    const { qV, aV } = this; for (let i = 0; i < aV.s.length; i++) { qV.m[i] = aV.s[i] / w; qV.r[i] = Math.sqrt(aV.q[i] / w); qV.alt[i] = alt(aV.lo[i], aV.hi[i], 1e-3, aV.fl[i], qV.m[i], qV.r[i]); }
    for (const { a, q } of this.els) {
      for (let k = 0; k < a.s.length; k++) { q.m[k] = a.s[k] / w; q.r[k] = Math.sqrt(a.q[k] / w); q.alt[k] = alt(a.lo[k], a.hi[k], 1e-6, a.fl[k], q.m[k], q.r[k]); }
      q.P = a.P / w; q.U = a.U / w; q.Ur = Math.sqrt(a.Uq / w); q.U2r = Math.sqrt(a.U2q / w); q.Ualt = alt(a.Ulo, a.Uhi, 1e-3, a.Ufl, q.U, q.Ur);
    }
    this.publishWaves(w, done);
    const W = this.watch; if (W) { W.I = W.a.s / w; W.alt = alt(W.a.lo, W.a.hi, 1e-6, W.a.fl, W.I, Math.sqrt(W.a.q / w)); if (W.alt) W.I = Math.sqrt(W.a.q / w); }
  }
  publishWaves(w, done) {
    const H = this.fast ? this.freqs.length : 0, rf = !H && this.ref; this.waves = H || (rf && rf.x > 0 ? 1 : 0); this.seq++;
    for (const { a, q, i } of this.els) for (let j = 0; j < 2 * WAVES; j++) for (let k = 0; k < i.length; k++) q.h[j][k] = H ? (j < 2 * H ? (2 * a.h[j * i.length + k]) / w : 0) : j === 0 && this.waves ? (a.h[k] / rf.x) * Math.sqrt((2 * rf.x) / w) : 0;
    // Bezug für das nächste Fenster: der Anschluss mit der stärksten Schwingung
    if (!done) return; const pow = (e, k) => (e.q.alt[k] ? e.q.r[k] ** 2 - e.q.m[k] ** 2 : 0);
    let best = null, top = 0; if (!H) for (const e of this.els) for (let k = 0; k < e.i.length; k++) { const y = pow(e, k); if (y > top) { top = y; best = { e, k }; } }
    if (best && this.ref && pow(this.ref.e, this.ref.k) > 0.5 * top) best = this.ref; // Bezug behalten, sonst springt die Phase
    this.ref = best && { e: best.e, k: best.k, m: best.e.q.m[best.k], x: 0 };
  }
  // Strom in einem einzelnen Kabel: hängt linear von den Strömen der Bauteile am selben Knoten ab
  watchWire(id) {
    if (this.watch?.id === id) return this.watch;
    const w = this.nl.wires.find((x) => x.wire === id); if (!w) return (this.watch = null);
    const co = [], net = w.a.net; for (const e of this.els) e.unit = new Float64Array(e.i.length);
    for (const e of this.els) this.nl.partCt.get(e.part.id).forEach((ct, k) => { if (ct.net !== net || k >= e.unit.length) return; e.unit[k] = 1; const c = this.flows('unit').wire.get(id) || 0; e.unit[k] = 0; if (Math.abs(c) > 1e-9) co.push([e, k, c]); });
    this.watch = { id, co, I: this.flows('mean').wire.get(id) || 0, alt: 0, a: { s: 0, q: 0, lo: 0, hi: 0, sg: 0, fl: 0 } }; this.clearWindow(); return this.watch;
  }

  // Schnittstelle für die Modelle
  makeS() {
    const self = this, { G, b, n, idx } = this;
    const S = {
      v: (k) => { const i = k >= 0 ? idx[k] : -1; return i >= 0 ? self.y[i] : 0; },
      cond(p, q, g) {
        const i = p >= 0 ? idx[p] : -1, j = q >= 0 ? idx[q] : -1;
        if (i >= 0) G[i * n + i] += g; if (j >= 0) G[j * n + j] += g;
        if (i >= 0 && j >= 0) { G[i * n + j] -= g; G[j * n + i] -= g; }
      },
      cur(p, q, x) { const i = p >= 0 ? idx[p] : -1, j = q >= 0 ? idx[q] : -1; if (i >= 0) b[i] -= x; if (j >= 0) b[j] += x; },
      vccs(p, q, cp, cq, g) {
        const i = p >= 0 ? idx[p] : -1, j = q >= 0 ? idx[q] : -1, k = cp >= 0 ? idx[cp] : -1, l = cq >= 0 ? idx[cq] : -1;
        if (i >= 0) { if (k >= 0) G[i * n + k] += g; if (l >= 0) G[i * n + l] -= g; }
        if (j >= 0) { if (k >= 0) G[j * n + k] -= g; if (l >= 0) G[j * n + l] += g; }
      },
      changed: () => self.changed(), iter: 0, redo: false, trap: false, dt: 0,
    };
    return S;
  }
  newton(S) {
    const { G, b, n } = this;
    this.y.set(this.x);
    if (!n) { for (const e of this.els) e.stamp(S); return true; }
    const max = this.nonlinear ? 80 : 1;
    for (let it = 0; it < max; it++) {
      G.fill(0); b.fill(0); S.iter = it; S.redo = false;
      for (let i = 0; i < n; i++) G[i * n + i] = GMIN;
      for (const e of this.els) e.stamp(S);
      if (!solveLinear(n, G, b)) return false;
      let ok = !S.redo;
      for (let i = 0; i < n; i++) {
        const d = b[i] - this.y[i];
        if (!Number.isFinite(d)) return false;
        if (Math.abs(d) > 1e-6 + 1e-6 * Math.abs(b[i])) ok = false;
        this.y[i] = it > 40 ? this.y[i] + d * 0.4 : b[i];
      }
      if (ok || !this.nonlinear) return true;
    }
    return this.lastResort;
  }
  step(dt) {
    const S = (this.S = this.S?.G === this.G ? this.S : Object.assign(this.makeS(), { G: this.G }));
    for (let tries = 0; tries < 40; tries++) {
      S.dt = dt; S.t0 = this.t; S.t1 = this.t + dt; S.tEval = this.trapOk > 1 ? S.t1 : S.t0 + dt / 2; S.trap = this.trapOk > 1;
      S.tUs = (this.t + dt / 2 - (this.unoT0 || 0)) * 1e6;
      this.lastResort = dt < 2e-9;
      if (!this.newton(S)) { dt /= 8; this.trapOk = 0; if (dt < 1e-12) { this.failed = true; return 0; } continue; }
      let err = 0; for (const e of this.els) { const x = e.lte(S); if (x > err) err = x; if (e.over) { const o = e.over(S); if (o > 1 && dt > 2e-7) err = Math.max(err, 5 * Math.min(o, 40)); } }
      if (err > 4 && dt > 1e-7) { dt = Math.max(1e-7, dt * Math.max(0.12, 0.8 / Math.sqrt(err))); continue; }
      this.x.set(this.y);
      this.event = false; S.moving = false; S.ring = false;
      for (const e of this.els) {
        e.accept(S);
        for (let k = 0; k < e.i.length; k++) { e.sum[k] += e.i[k] * dt; e.sq[k] += e.i[k] * e.i[k] * dt; }
      }
      for (let i = 0; i < this.vSum.length; i++) this.vSum[i] += this.volt(i) * dt;
      this.gather(dt);
      this.t += dt; this.wSum += dt; this.steps++; if (this.probe) this.probe(this);
      this.moving = S.moving;
      this.trapOk = this.event || S.ring ? 0 : (this.trapOk || 0) + 1;
      this.dt = this.event ? this.restart() : Math.min(1, dt * (err > 0 ? Math.min(this.reactive ? 2.5 : 20, 0.9 / Math.sqrt(err)) : this.reactive ? 2.5 : 1000));
      return dt;
    }
    this.failed = true; return 0;
  }
  restart() { return this.inductive ? 1e-6 : 1e-5; }

  // um simDt Sekunden vorrechnen; bricht nach budget Millisekunden ab
  advance(simDt, budget = 14) {
    const end = this.t + simDt, wall = performance.now();
    this.wSum = 0; this.vSum.fill(0); for (const e of this.els) { e.sum.fill(0); e.sq.fill(0); }
    if (!this.win) this.clearWindow();
    let guard = 0;
    while (this.t < end - 1e-10 && !this.failed) {
      if ((++guard & 31) === 0 && performance.now() - wall > budget) break;
      const u = this.uno, unoOn = this.unoEl && this.unoEl.on;
      if (this.win && this.t >= this.wEnd - 1e-9) { this.publish(true); this.clearWindow(); this.qReady = true; }
      let tEv = this.win ? Math.min(end, this.wEnd) : end;
      if (this.unoEl) {
        if (unoOn) {
          if (this.wasOff) { this.uno.reset(); this.unoT0 = this.t + ANLAUF; this.wasOff = false; }
          const now = (this.t - this.unoT0) * 1e6;
          u.dirty = false; if (this.event || this.lastEvent) u.edgeUs = this.edge ?? now;
          u.run(now, now + 2000);
          if (u.dirty) { this.event = true; this.edge = now; }
          // Nach einer ruhigen Phase geschaltet: Messfenster neu beginnen, damit der alte Wert nicht nachhängt
          if (u.flipAt !== this.flip) { if (this.win && !this.fast && u.flipAt - (this.flip ?? -1e9) > 1e5) this.clearWindow(); this.flip = u.flipAt; }
          const w = u.nextWake() * 1e-6 + this.unoT0;
          if (w > this.t + 1e-9) tEv = Math.min(tEv, w); else if (u.gen) tEv = Math.min(tEv, this.t + (u.dirty ? 4e-6 : 2e-5));
        } else this.wasOff = true;
      }
      let cap = this.probe && this.probeDt ? this.probeDt : Infinity;
      for (const e of this.els) {
        const ne = e.part.type === 'uno' ? (unoOn ? e.nextEvent(this.t - this.unoT0) + this.unoT0 : Infinity) : e.nextEvent(this.t);
        if (ne > this.t + 1e-10 && ne < tEv) tEv = ne;
        if (e.maxDt < cap) cap = e.maxDt;
      }
      if (this.event) { this.dt = this.restart(); this.trapOk = 0; }
      this.lastEvent = this.event;
      if (this.event) this.edge = (this.t - (this.unoT0 || 0)) * 1e6;
      let dt = Math.min(this.dt, cap, 0.05), hit = false;
      if (this.t + dt >= tEv - 1e-9 || this.t + dt * 1.01 >= tEv) { dt = tEv - this.t; hit = tEv < end - 1e-10; }
      const did = this.step(Math.max(dt, 1e-10));
      if (hit && Math.abs(this.t - tEv) < 1e-9) { this.t = tEv; if (this.sourcesEdge(tEv, unoOn)) this.event = true; }
      if (!did) break;
    }
    const w = this.wSum || 1;
    for (const e of this.els) for (let k = 0; k < e.sum.length; k++) { e.mean[k] = e.sum[k] / w; e.rms[k] = Math.sqrt(e.sq[k] / w); }
    for (let i = 0; i < this.vSum.length; i++) this.vMean[i] = this.vSum[i] / w;
    for (const e of this.els) if (e.part.type === 'lcd') { e.st.bild = lcdBild(e.part, this); e.st.light = e.st.bild.hell; }
    if (!this.win || !this.qReady) this.publish();
    return this.wSum;
  }
  // Liegt an dieser Stelle eine Schaltflanke (PWM, Rechteck, Ton)?
  sourcesEdge(t, unoOn) {
    for (const e of this.els) {
      if (e.part.type === 'uno') { if (unoOn && Math.abs(e.nextEvent(t - this.unoT0 - 2e-7) + this.unoT0 - t) < 1.5e-7) return true; }
      else if (Math.abs(e.nextEvent(t - 2e-7) - t) < 1.5e-7) return true;
    }
    return false;
  }

  // Ströme in allen Kabeln und Federn aus den Klemmenströmen (Knotenregel)
  flows(which = 'mean') {
    const at = typeof which === 'function' ? which : (e) => e[which], { nl } = this, wire = new Map(), strips = new Map();
    const inj = new Map(); // Ort -> Strom, der von den Bauteilen in den Ort fließt
    const sinks = [];
    for (const e of this.els) { const cts = nl.partCt.get(e.part.id); cts.forEach((ct, k) => { const I = -at(e)[k]; if (I) { inj.set(ct.site, (inj.get(ct.site) || 0) + I); sinks.push([ct, I]); } }); }
    const bondI = new Map();
    for (const net of nl.nets) {
      const bonds = nl.bonds.filter((b) => b.a.net === net.id); if (!bonds.length) continue;
      const sites = [...net.sites], id = new Map(sites.map((s, i) => [s, i - 1])), n = sites.length - 1;
      const A = new Float64Array(n * n), b = new Float64Array(n);
      for (const s of sites) if (id.get(s) >= 0) { b[id.get(s)] = inj.get(s) || 0; A[id.get(s) * n + id.get(s)] = 1e-9; }
      for (const o of bonds) { const i = id.get(o.a.site), j = id.get(o.b.site); if (i === j) continue; if (i >= 0) A[i * n + i] += o.g; if (j >= 0) A[j * n + j] += o.g; if (i >= 0 && j >= 0) { A[i * n + j] -= o.g; A[j * n + i] -= o.g; } }
      if (n) solveLinear(n, A, b);
      const V = (s) => (id.get(s) >= 0 ? b[id.get(s)] : 0);
      for (const o of bonds) { const I = o.a.site === o.b.site ? 0 : (V(o.a.site) - V(o.b.site)) * o.g; bondI.set(o, I); if (o.wire) wire.set(o.wire, I); }
    }
    // Federn: Teilsummen entlang der Reihe
    const per = new Map();
    const put = (ct, I) => { if (!nl.holes.has(ct.key)) return; if (!per.has(ct.site)) per.set(ct.site, []); per.get(ct.site).push([ct, I]); };
    for (const [ct, I] of sinks) put(ct, I);
    for (const [o, I] of bondI) { put(o.a, -I); put(o.b, I); }
    for (const [site, list] of per) {
      const vert = list.length && nl.holes.get(list[0][0].key).strip.match(/^[tb]\d/);
      const pos = new Map();
      for (const [ct, I] of list) { const p = vert ? ct.y : ct.x; pos.set(p, (pos.get(p) || 0) + I); }
      const ps = [...pos.keys()].sort((a, b) => a - b), seg = []; let acc = 0;
      for (let i = 0; i + 1 < ps.length; i++) { acc += pos.get(ps[i]); seg.push({ from: ps[i], to: ps[i + 1], I: acc }); }
      const h = nl.holes.get(list[0][0].key);
      strips.set(site, { vert: !!vert, x: h.x, y: h.y, seg, net: list[0][0].net });
    }
    return { wire, strips };
  }
}
