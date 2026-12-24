// Legt eine Schaltung, von der nur die Verbindungen bekannt sind, ordentlich aufs Steckbrett und verdrahtet sie.
// Probiert mehrere Reihenfolgen, nimmt die übersichtlichste und prüft am Ende, ob genau die gewünschten Netze entstanden sind.
import { boardHoles, BOARD } from '../core/geom.js';
import { SHAPE, kindOf } from '../core/terminals.js';
import { UNO_PINS } from '../core/elements.js';
import { makePart, uid, emptyCircuit } from '../core/build.js';
import { buildNetlist } from '../core/netlist.js';
import { sockets } from '../core/edit.js';
import { key } from '../core/geom.js';

// Platzbedarf der Gehäuse, bezogen auf den ersten Anschluss: [x1, y1, x2, y2]
const KOERPER = { ne555: [-0.5, 0.3, 3.5, 2.7], hc595: [-0.5, 0.3, 7.5, 2.7], l293d: [-0.5, 0.3, 7.5, 2.7], seg7: [-0.8, -0.6, 4.8, 6.6], button: [-0.6, -0.1, 2.6, 3.1], pot: [-0.6, -3.8, 4.6, 0.2], slide: [-1.3, -1.3, 3.3, 0.45], npn: [-0.35, -3, 2.35, -0.5], pnp: [-0.35, -3, 2.35, -0.5], tmp36: [-0.35, -3, 2.35, -0.5], mosfet: [-1, -6.5, 3, -1.2], rgb: [0.4, -3.6, 2.6, -1.2], relay: [-1.2, -6.7, 5.2, -0.6], sonar: [-7.4, -6.9, 10.4, -0.3], lcd: [-14.4, -10.5, 17.4, -0.5], trafo: [0, -0.2, 6, 4.2] };
const STEHT = { led: [0.95, -3.7, -1.3], ldr: [0.9, -2.6, -0.9], ntc: [0.9, -2.6, -0.8], elko: [0.98, -4.6, -0.9], kerko: [0.8, -2.5, -0.9], buzzer: [1.6, -1.6, 1.6], piezo: [1.45, -1.45, 1.45] }; // halbe Breite, oben, unten
const HALB = { fuse: 0.6, coil: 0.75, reed: 0.45 }, LANG = { fuse: 2.7, reed: 2.3 };
const LAENGEN = { resistor: [4, 5, 6], diode: [4, 5, 6], zener: [4, 5, 6], coil: [4, 5, 6], fuse: [8], reed: [6, 7], led: [1, 2], ldr: [1, 2], ntc: [1, 2], elko: [1, 2], kerko: [2, 3], buzzer: [3], piezo: [2, 3] };
const ZEILEN = { ne555: [8], hc595: [8], l293d: [8], seg7: [7], button: [8], trafo: [7], lcd: [4], sonar: [4, 5], relay: [4, 5, 13], mosfet: [4, 5, 13, 12], pot: [14, 5, 13], slide: [14, 5, 13], npn: [13, 5, 12, 4], pnp: [13, 5, 12, 4], tmp36: [13, 5, 12, 4], rgb: [12, 5, 13, 4] };
const REIHE = { 14: 0, 13: 0.15, 12: 0.3, 15: 0.5, 11: 0.7, 5: 0.35, 6: 0.5, 4: 0.6, 7: 0.7, 8: 0.9 };
const GROSS = { lcd: 9, sonar: 8, relay: 7, seg7: 7, hc595: 9, l293d: 9, ne555: 6, trafo: 6, button: 5, pot: 5, slide: 4, mosfet: 4, npn: 4, pnp: 4, rgb: 4, tmp36: 4 };
const FARBEN = ['gelb', 'gruen', 'blau', 'orange', 'weiss', 'violett', 'braun', 'grau'];
export const QUELLEN = ['battery', 'lab', 'ac', 'solar'];

const hk = (x, y) => Math.round(x) * 100 + Math.round(y);
const streifen = (x, y) => (y === 0 ? '-o' : y === 1 ? '+o' : y === 18 ? '-u' : y === 19 ? '+u' : `${y < 10 ? 't' : 'b'}${x + 1}`);
const schiene = (s) => s[0] === '-' || s[0] === '+';
const zufall = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export class LegeFehler extends Error {}

class Leger {
  constructor(plan, size, saat) {
    this.plan = plan; this.size = size; this.cols = BOARD[size].cols; this.rnd = zufall(saat); this.saat = saat;
    this.loch = new Map(boardHoles(size).map((h) => [hk(h.x, h.y), h])); this.occ = new Set(); this.owner = new Map(); this.inn = new Map(); this.koerper = []; this.c = emptyCircuit(); this.wege = []; this.kosten = 0; this.links = 0; this.rechts = 0;
    const b = makePart('board', 0, 0, { size }); this.c.parts.push(b); this.wege.push({ o: b, i: -2 });
    if (plan.uno) { this.u = makePart('uno', size === '830' ? 18 : 1, 23, plan.uno.props); this.c.parts.push(this.u); this.wege.push({ o: this.u, i: -1 }); }
    this.pinWeg = new Set(); this.zelle = new Map(plan.netze.map((n) => [n, []])); this.teilPos = new Map(); this.farbe = new Map(); this.nr = 0;
  }
  pin(n) { const q = UNO_PINS.find((x) => x[0] === n); return [this.u.x + q[1], this.u.y + q[2]]; }
  netz(t, k) { return t.netze[k]; }
  verdeckt(x, y, extra) { const f = (r) => x > r[0] - 0.05 && x < r[2] + 0.05 && y > r[1] - 0.05 && y < r[3] + 0.05; return this.koerper.some(f) || (extra && f(extra)); }
  loecher(s) { if (schiene(s)) return [...this.loch.values()].filter((h) => h.strip === s); const x = +s.slice(1) - 1; return (s[0] === 't' ? [8, 7, 6, 5, 4] : [15, 14, 13, 12, 11]).map((y) => this.loch.get(hk(x, y))); }
  frei(s, extra, belegt) { let a = 0, b = 0; for (const h of this.loecher(s)) if (!this.occ.has(hk(h.x, h.y)) && !belegt?.has(hk(h.x, h.y))) { a++; if (!this.verdeckt(h.x, h.y, extra)) b++; } return [a, b]; }

  rechteck(t, pts) {
    const T = t.type, [x, y] = pts[0]; if (KOERPER[T]) { const r = KOERPER[T]; return [x + r[0], y + r[1], x + r[2], y + r[3]]; }
    const [a, b] = pts, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (STEHT[T]) { const [w, o, u] = STEHT[T]; return [mx - w, my + o, mx + w, my + u]; }
    const w = HALB[T] || 0.45, L = LANG[T] || 1.5; return a[0] === b[0] ? [mx - w, my - L, mx + w, my + L] : [mx - L, my - w, mx + L, my + w];
  }
  *plaetze(t) {
    const T = t.type;
    if (kindOf(T) === 'fixed') { for (const y of ZEILEN[T]) for (let x = 0; x < this.cols; x++) yield { pts: SHAPE[T].pins.map(([a, b]) => [x + a, y + b]), x, y, k: (REIHE[y] || 0) * 0.6 }; return; }
    const steht = !!STEHT[T], ys = steht ? [13, 12, 14, 5, 4] : [14, 13, 12, 15, 5, 6, 4];
    for (const y of ys) for (const L of LAENGEN[T]) for (let x = 0; x + L < this.cols; x++) { const k = REIHE[y] * (steht && y < 14 ? 0.5 : 1) + 0.12 * (L - LAENGEN[T][0]); yield { pts: [[x, y], [x + L, y]], k }; yield { pts: [[x + L, y], [x, y]], k }; }
    if (!steht && !LANG[T]) for (let x = 0; x < this.cols; x++) for (const [a, b] of [[7, 11], [14, 18], [15, 19], [4, 0], [5, 1]]) { if (T === 'coil' && a !== 7) continue; yield { pts: [[x, a], [x, b]], k: 0.35 }; yield { pts: [[x, b], [x, a]], k: 0.35 }; }
  }
  bewerte(t, p) {
    const neu = new Map(), bel = new Set(); let k = p.k;
    for (let i = 0; i < p.pts.length; i++) {
      const [x, y] = p.pts[i], h = hk(x, y); if (!this.loch.has(h) || this.occ.has(h) || bel.has(h)) return Infinity; bel.add(h);
      const s = streifen(x, y), n = this.netz(t, i), o = neu.get(s) ?? this.owner.get(s);
      if (schiene(s)) { if (!n || n.rolle !== (s[0] === '-' ? 'gnd' : 'plus') || !this.owner.get(s)) return Infinity; continue; }
      if (o !== undefined && o !== n) return Infinity; neu.set(s, n ?? `leer${t.name}${i}`);
    }
    const r = this.rechteck(t, p.pts); if (r[2] > this.cols + 9 && t.type !== 'lcd') return Infinity;
    for (const q of this.koerper) { if (r[0] < q[2] - 0.02 && r[2] > q[0] + 0.02 && r[1] < q[3] - 0.02 && r[3] > q[1] + 0.02) return Infinity; if (r[0] < q[2] + 0.7 && r[2] > q[0] - 0.7 && r[1] < q[3] + 0.6 && r[3] > q[1] - 0.6) k += 0.45; }
    const mx = (p.pts[0][0] + p.pts.at(-1)[0]) / 2;
    if (t.reihe) { // der Reihe nach von links nach rechts
      const { r: R, i } = t.reihe, breit = kindOf(t.type) === 'fixed' ? r[2] - r[0] + 1.4 : 5; if (mx + (R.length - 1 - i) * breit > this.cols - 1) return Infinity;
      for (const u of R) if (u.o && u !== t) { const e = u.o.ends || [[u.o.x, u.o.y]], ux = u.mx, uy = e[0][1]; if ((u.reihe.i < i) !== ux < mx) return Infinity; if (uy !== p.pts[0][1]) k += 2.5; if (Math.abs(u.reihe.i - i) === 1) k += 0.12 * Math.abs(ux - mx); }
    }
    for (const [s, n] of neu) {
      if (typeof n === 'string') continue; const x = +s.slice(1) - 1, alt = this.owner.has(s), ort = this.zelle.get(n), sonst = n.enden.length > 1, [fa, fb] = this.frei(s, r, bel);
      if (!alt && sonst) {
        if (n.rolle) k += 0.75 + (s[0] === 't' ? (this.owner.get(n.rolle === 'gnd' ? '-o' : '+o') ? 0.1 : 0.7) : 0);
        else { const st = ort.filter((q) => q.s); let d = 6; if (st.length) d = 1 + Math.min(...st.map((q) => Math.abs(+q.s.slice(1) - 1 - x) + (q.s[0] === s[0] ? 0 : 4))); else if (n.pins.length && this.u) d = Math.abs(this.pin(n.pins[0])[0] - x) * 0.6; k += 0.8 + 0.09 * d + (n.pins.length && s[0] === 't' ? 0.5 : 0); }
      } else if (alt) k -= 0.25;
      if (sonst && fa < 1) return Infinity; if (sonst && fb < 1) k += 4; else if (sonst && fb < 2 && !alt) k += 0.3;
      if (!alt) for (const j of [x, x + 2]) { const q = this.owner.get(`${s[0]}${j}`); if (q !== undefined && q !== n && ![...neu.keys()].includes(`${s[0]}${j}`)) k += 0.22; }
    }
    // Verdeckt das Gehäuse anderen Teilen die letzten freien Löcher?
    for (let x = Math.max(0, Math.ceil(r[0])); x <= Math.min(this.cols - 1, Math.floor(r[2])); x++) for (const q of ['t', 'b']) { const s = `${q}${x + 1}`; if (this.owner.has(s) && !neu.has(s) && this.frei(s)[1] > 0 && this.frei(s, r)[1] === 0) k += 3; }
    return k + 0.02 * mx + 0.5 * this.rnd() * (this.saat ? 1 : 0);
  }
  setze(t, i) {
    let best = null, bk = Infinity; for (const p of this.plaetze(t)) { if (p.k >= bk + 1) continue; const k = this.bewerte(t, p); if (k < bk) { bk = k; best = p; } }
    if (!best) throw new LegeFehler(`Für ${t.name} ist kein Platz.`); this.kosten += bk;
    const o = kindOf(t.type) === 'fixed' ? makePart(t.type, best.x, best.y, t.props) : makePart(t.type, 0, 0, t.props, best.pts);
    this.c.parts.push(o); this.koerper.push(this.rechteck(t, best.pts)); this.wege.push({ o, i, t });
    best.pts.forEach(([x, y], k) => { this.occ.add(hk(x, y)); const s = streifen(x, y), n = this.netz(t, k); if (!schiene(s)) { if (!this.owner.has(s) && n) this.zelle.get(n).push({ s, i, g: { an: false } }); this.owner.set(s, n ?? `leer${t.name}${k}`); } });
    // Innen verbundene Beine (Taster, Siebensegment) brauchen kein zweites Kabel
    for (const [a, b] of SHAPE[t.type].links || []) { const n = this.netz(t, a); if (!n) continue; const z = this.zelle.get(n), q = (k) => z.find((x) => x.s === streifen(...best.pts[k])), A = q(a), B = q(b); if (A && B && A.g !== B.g) { const g = { an: A.g.an || B.g.an }, alt = [A.g, B.g]; for (const x of z) if (alt.includes(x.g)) x.g = g; } }
    t.o = o; t.mx = (best.pts[0][0] + best.pts.at(-1)[0]) / 2; return o;
  }
  // ---------- Kabel ----------
  aktiv(s, n) { if (!this.owner.get(s)) this.owner.set(s, n); }
  tinte(n) { if (n.rolle) return n.rolle === 'gnd' ? 'schwarz' : 'rot'; if (!this.farbe.has(n)) this.farbe.set(n, FARBEN[this.farbe.size % 6]); return this.farbe.get(n); }
  ziehe(n, a, b, i, art) { const w = { id: uid('w'), a: [...a], b: [...b], color: this.tinte(n) }; this.c.wires.push(w); this.wege.push({ o: w, i, n, art }); for (const p of [a, b]) if (Number.isInteger(p[0]) && this.loch.has(hk(...p))) this.occ.add(hk(...p)); this.kosten += 0.6 + 0.035 * Math.hypot(a[0] - b[0], a[1] - b[1]); return w; }
  offen(s) { return this.loecher(s).filter((h) => !this.occ.has(hk(h.x, h.y))).map((h) => ({ p: [h.x, h.y], k: this.verdeckt(h.x, h.y) ? 7 : 0 })); }
  paar(A, B) {
    let best = null, bk = Infinity; for (const a of A) for (const b of B) { const L = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]); let k = L + a.k + b.k; if (k >= bk) continue; for (let j = 1; j < 8; j++) if (this.verdeckt(a.p[0] + ((b.p[0] - a.p[0]) * j) / 8, a.p[1] + ((b.p[1] - a.p[1]) * j) / 8)) k += 0.5; if (k < bk) { bk = k; best = [a.p, b.p, k]; } } if (best && best[2] > 7) this.kosten += 0; return best;
  }
  schieneHolen(n, oben, i) { // Schiene, die schon Verbindung hat, sonst eine anschließen
    const z = n.rolle === 'gnd' ? '-' : '+', s = `${z}${oben ? 'o' : 'u'}`, t = `${z}${oben ? 'u' : 'o'}`; if (this.owner.get(s)) return s;
    if (this.owner.get(t)) { const A = this.offen(s), B = this.offen(t), x = this.brueckeX(z); const w = (L) => L.map((q) => ({ p: q.p, k: q.k + Math.abs(q.p[0] - x) * 4 })); const q = this.paar(w(A), w(B)); this.owner.set(s, n); this.ziehe(n, q[0], q[1], i, 'bruecke'); return s; }
    this.owner.set(s, n); return s;
  }
  brueckeX(z) { const xs = [...this.loch.values()].filter((h) => h.strip === '-u').map((h) => h.x), rand = [xs.at(z === '-' ? -1 : -2), xs.at(z === '-' ? 0 : 1)]; const last = (x) => ['t', 'b'].reduce((a, q) => a + [x, x + 1, x + 2].filter((j) => this.owner.has(`${q}${j}`)).length, 0) + (this.verdeckt(x, 0) ? 2 : 0) + (this.verdeckt(x, 1) ? 2 : 0); return last(rand[0]) <= last(rand[1]) ? rand[0] : rand[1]; }
  neuerStreifen(n, nah, i) {
    let best = null, bk = Infinity; for (let x = 0; x < this.cols; x++) for (const q of ['b', 't']) { const s = `${q}${x + 1}`; if (this.owner.has(s) || this.frei(s)[1] < 2) continue; const k = Math.abs(x - nah) + (q === 't' ? 3 : 0) + (this.owner.has(`${q}${x}`) ? 1.5 : 0) + (this.owner.has(`${q}${x + 2}`) ? 1.5 : 0); if (k < bk) { bk = k; best = s; } }
    if (!best) throw new LegeFehler('Auf dem Brett ist kein Platz mehr.'); this.owner.set(best, n); this.zelle.get(n).push({ s: best, i, g: { an: false } }); return best;
  }
  aussen(t, i) { // Teile mit eigenen Kabeln neben das Brett stellen
    const [w, h] = SHAPE[t.type].size, quelle = QUELLEN.includes(t.type), links = quelle; const seite = links ? 'links' : 'rechts';
    this.spalte ||= { links: { y: -6, n: 0 }, rechts: { y: this.lcdRechts() ? 6 : -12, n: 0 } }; const s = this.spalte[seite]; if (s.y + h > 46) { s.y = -12; s.n++; } const x = links ? -8 - w / 2 - s.n * 18 : this.cols + 6 + w / 2 + s.n * 18, y = s.y + h / 2; s.y += h + 7.5;
    const o = makePart(t.type, Math.round(x), Math.round(y), t.props), nah = links ? 1 : this.cols - 3;
    o.ends = o.ends.map((e, k) => {
      const n = this.netz(t, k); if (!n || n.enden.length < 2) return e;
      const nimm = (L, c) => { let b = null, bk = Infinity; for (const q of L) { const d = Math.hypot(q.p[0] - c[0], q.p[1] - c[1]) + q.k; if (d < bk) { bk = d; b = q.p; } } if (b) { this.occ.add(hk(...b)); this.kosten += 0.02 * bk; } return b; };
      if (n.rolle) { const S = this.schieneHolen(n, !quelle && o.y < 6 && !!this.owner.get(n.rolle === 'gnd' ? '-o' : '+o'), i); return nimm(this.offen(S), [o.x, o.y + (quelle ? 8 : 4)]) || e; }
      if (n.pins.length === 1 && n.enden.length === 2 && this.u) { this.pinWeg.add(n.pins[0]); this.zelle.get(n).push({ pin: n.pins[0], g: { an: true }, i }); return this.pin(n.pins[0]); }
      const da = this.zelle.get(n).filter((q) => q.s && this.frei(q.s)[1] > 1), z = da[0]?.s || this.neuerStreifen(n, nah, i); return nimm(this.offen(z), [o.x, o.y]) || e;
    });
    if (SHAPE[t.type].rot) o.rot = 1; this.c.parts.push(o); this.wege.push({ o, i, t }); t.o = o;
  }
  lcdRechts() { return this.koerper.some((r) => r[2] > this.cols + 3); }
  verdrahte(i, stufe) {
    const da = (n) => n.pins.filter((p) => !this.pinWeg.has(p) && n.pinStufe[p] <= stufe);
    for (const n of [...this.plan.netze].sort((a, b) => (a.rolle ? 0 : 1) - (b.rolle ? 0 : 1) || a.enden.length - b.enden.length)) {
      const z = this.zelle.get(n);
      if (n.rolle) {
        const neu = z.filter((q) => q.s && !q.g.an), oben = neu.filter((q) => q.s[0] === 't' && !neu.some((x) => x !== q && x.g === q.g && x.s[0] === 'b'));
        if (this.u && !n.versorgt && n.pins.length && n.enden.some((e) => e.teil && e.teil.stufe <= stufe)) { const s = this.schieneHolen(n, false, -0.5), p = n.pins.includes('GND') ? 'GND' : n.pins[0]; const q = this.paar([{ p: this.pin(p), k: 0 }], this.offen(s)); this.ziehe(n, q[0], q[1], -0.5, 'quelle'); n.versorgt = true; n.pins.forEach((x) => this.pinWeg.add(x)); }
        for (const q of neu.sort((a, b) => (a.s[0] === 't') - (b.s[0] === 't'))) { if (q.g.an) continue; const ob = q.s[0] === 't' && (oben.length > 1 || !!this.owner.get(n.rolle === 'gnd' ? '-o' : '+o')); const s = this.schieneHolen(n, ob, -0.4), v = this.paar(this.offen(q.s), this.offen(s)); if (!v) throw new LegeFehler('Eine Reihe ist voll.'); this.ziehe(n, v[0], v[1], q.i, 'schiene'); q.g.an = true; }
        continue;
      }
      const pins = da(n), st = z.filter((q) => q.s); if (!st.length && pins.length + (z.some((q) => q.pin) ? 1 : 0) > 2) { this.neuerStreifen(n, 10, i); }
      const alle = z.filter((q) => q.s); if (alle.length && !alle.some((q) => q.g.an)) alle[0].g.an = true; let drin = alle.filter((q) => q.g.an), rest = alle.filter((q) => !q.g.an);
      while (rest.length) { let b = null; for (const q of rest) for (const d of drin) { const v = this.paar(this.offen(q.s), this.offen(d.s)); if (v && (!b || v[2] < b.v[2])) b = { q, d, v }; } if (!b) throw new LegeFehler('Eine Reihe ist voll.'); this.ziehe(n, b.v[0], b.v[1], Math.max(b.q.i, b.d.i), 'netz'); b.q.g.an = true; drin = alle.filter((q) => q.g.an); rest = alle.filter((q) => !q.g.an); }
      for (const p of pins) { this.pinWeg.add(p); const A = [{ p: this.pin(p), k: 0 }]; if (drin.length) { let b = null; for (const d of drin) { const v = this.paar(A, this.offen(d.s)); if (v && (!b || v[2] < b.v[2])) b = { d, v }; } if (!b) throw new LegeFehler('Eine Reihe ist voll.'); this.ziehe(n, b.v[0], b.v[1], b.d.i, 'pin'); } else { const v = z.find((q) => q.pin); if (v) { this.ziehe(n, A[0].p, this.pin(v.pin), i, 'pin'); } else z.push({ pin: p, g: { an: true }, i }); } }
    }
  }
  baue() {
    let i = 0; const { teile } = this.plan, stufen = Math.max(0, ...teile.map((t) => t.stufe)); for (const n of this.plan.netze) n.versorgt = false;
    if (this.u) for (const [r, s] of [['gnd', '-u'], ['plus', '+u']]) { const n = this.plan.netze.find((x) => x.rolle === r); if (n) this.aktiv(s, n); } else for (const n of this.plan.netze) if (n.rolle) this.aktiv(n.rolle === 'gnd' ? '-u' : '+u', n);
    for (let s = 0; s <= stufen; s++) {
      const T = teile.filter((t) => t.stufe === s), leads = T.filter((t) => kindOf(t.type) === 'leads'), brett = T.filter((t) => kindOf(t.type) !== 'leads'); for (const t of leads.filter((x) => QUELLEN.includes(x.type))) this.aussen(t, i++);
      const gelegt = new Set(teile.filter((t) => t.o && t.stufe < s)); const los = brett.map((t) => ({ t, r: this.rnd() }));
      while (los.length) { // als Nächstes das Teil, das am meisten mit schon Gelegtem zu tun hat
        let b = 0, bw = -Infinity; los.forEach(({ t, r }, j) => { const n = new Set(t.netze.filter((x) => x && !x.rolle)); if (t.reihe && t.reihe.r.some((x) => x.stufe === t.stufe && !x.o && x.reihe.i < t.reihe.i)) return; let w = (GROSS[t.type] || 0) * 0.55 + (t.reihe ? 1.5 : 0) + (this.saat ? r * 2.5 : 0); for (const g of gelegt) if (g.netze.some((x) => n.has(x))) w += 2; w += t.netze.some((x) => x?.pins?.length && !x.rolle) ? 0.4 : 0; if (!this.saat) w -= j * 0.05; if (w > bw) { bw = w; b = j; } });
        const { t } = los.splice(b, 1)[0]; this.setze(t, i++); gelegt.add(t);
      }
      for (const t of leads.filter((x) => !QUELLEN.includes(x.type))) this.aussen(t, i++);
      this.verdrahte(i, s); this.wege.forEach((w) => { w.stufe ??= s; }); i++;
    }
    this.wege.forEach((w, j) => { w.j = j; });
    this.wege.sort((a, b) => a.stufe - b.stufe || a.i - b.i || (a.t ? 0 : 1) - (b.t ? 0 : 1) || a.j - b.j); return this;
  }
}

// Stimmt der Aufbau mit den gewünschten Netzen überein?
export function vergleiche(plan, c) {
  const nl = buildNetlist(c), u = c.parts.find((p) => p.type === 'uno'), S = sockets(c), dav = new Map(), belegt = new Set();
  for (const o of c.wires) for (const e of [o.a, o.b]) { const k = key(...e); if (S.has(k) && belegt.has(k)) return `Loch ${S.get(k).name} ist doppelt belegt`; belegt.add(k); }
  for (const t of plan.teile) for (const ct of nl.partCt.get(t.o.id)) { if (S.has(ct.key) && belegt.has(ct.key)) return `Loch ${S.get(ct.key).name} ist doppelt belegt`; belegt.add(ct.key); }
  for (const n of plan.netze) { const ids = new Set(); for (const e of n.enden) { const ct = e.teil ? nl.partCt.get(e.teil.o.id)[e.k] : nl.partCt.get(u.id)[UNO_PINS.findIndex((q) => q[0] === e.pin)]; ids.add(ct.net); } if (ids.size > 1) return `Netz ${n.name} ist unterbrochen`; const id = [...ids][0]; if (dav.has(id)) return `${n.name} und ${dav.get(id)} berühren sich`; dav.set(id, n.name); }
  for (const t of plan.teile) t.netze.forEach((n, k) => { if (!n) { const id = nl.partCt.get(t.o.id)[k].net; if (dav.has(id)) dav.set('x', `${t.name} berührt ${dav.get(id)}`); } }); return dav.get('x') || null;
}

export function lege(plan, { versuche } = {}) {
  let letzter = null; const n = plan.teile.length;
  for (const size of ['400', '830']) {
    if (plan.brett && plan.brett !== size) continue; let best = null; const N = versuche ?? (n < 10 ? 28 : n < 20 ? 16 : 10);
    for (let s = 0; s < N; s++) {
      for (const t of plan.teile) t.o = null; const L = new Leger(plan, size, s);
      try { L.baue(); } catch (e) { if (!(e instanceof LegeFehler)) throw e; letzter = e; continue; }
      const f = vergleiche(plan, L.c); if (f) { letzter = new LegeFehler(f); continue; } if (!best || L.kosten < best.kosten) { best = L; best.lage = new Map(plan.teile.map((t) => [t, t.o])); }
    }
    if (best) { for (const [t, o] of best.lage) t.o = o; return best; }
  }
  throw letzter || new LegeFehler('Der Aufbau ließ sich nicht legen.');
}
