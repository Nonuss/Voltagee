// Handgriffe für automatische Vorschläge: Schienen finden, Teile einstecken, Kabel ziehen
import { key, dist } from '../core/geom.js';
import { buildNetlist } from '../core/netlist.js';
import { SHAPE, terminals, kindOf } from '../core/terminals.js';
import { UNO_PINS, HC595, L293 } from '../core/elements.js';
import { makePart } from '../core/build.js';
import { sockets, occupancy, freeIn, setEnd, addWire, byId, isWire, ends } from '../core/edit.js';
import { autoPlace, usedSites } from '../core/place.js';
import { nextR } from '../parts/catalog.js';

export const PASS = { resistor: [[0, 1]], ldr: [[0, 1]], ntc: [[0, 1]], led: [[0, 1]], diode: [[0, 1]], zener: [[0, 1]], coil: [[0, 1]], fuse: [[0, 1]], motor: [[0, 1]], lamp: [[0, 1]], button: [[0, 1]], slide: [[0, 1], [1, 2]], pot: [[0, 1], [1, 2]], meter: [[0, 1]], npn: [[0, 2]], pnp: [[0, 2]], mosfet: [[1, 2]], relay: [[0, 1], [2, 3], [2, 4]], buzzer: [[0, 1]], piezo: [[0, 1]], rgb: [[0, 1], [2, 1], [3, 1]], seg7: [[0, 2], [1, 2], [3, 2], [4, 2], [5, 2], [6, 2], [8, 2], [9, 2]], reed: [[0, 1]], joystick: [[0, 2], [1, 2], [0, 3], [1, 3]], elko: [], kerko: [], trafo: [[0, 1], [2, 3]] };
export const LIMIT = new Set(['resistor', 'ldr', 'ntc', 'pot', 'coil', 'motor', 'lamp', 'piezo', 'buzzer', 'joystick']);

export const AUS = { hc595: [...HC595.q, HC595.weiter], l293d: L293.k.map((x) => x[1]) }; // Ausgänge, die nach Plus und nach GND schalten
export const volt = (p) => (p?.type === 'solar' ? 7.2 : p?.props.v); // Solarmodul: Leerlaufspannung in voller Sonne
export class Kit {
  constructor(c) { this.c = c; }
  get nl() { const s = this.c.parts.length + '|' + this.c.wires.length + '|' + (this._v || 0); if (this._s !== s) { this._s = s; this._nl = buildNetlist(this.c); } return this._nl; }
  dirty() { this._v = (this._v || 0) + 1; }
  of(type) { return this.c.parts.filter((p) => p.type === type); }
  get uno() { return this.of('uno')[0]; }
  get source() { return this.c.parts.find((p) => ['battery', 'lab'].includes(p.type)) || this.of('solar')[0]; }
  get sourceV() { return volt(this.source); }
  ct(p, k) { return this.nl.partCt.get(p.id)[k]; }
  net(p, k) { return this.ct(p, k).net; }
  pinNet(name) { const u = this.uno; if (!u) return -1; return this.net(u, UNO_PINS.findIndex((q) => q[0] === name)); }
  // Netze mit fester Rolle
  roles() {
    const src = new Set(), gnd = new Set(), pins = new Map(), u = this.uno;
    if (u) UNO_PINS.forEach(([n], k) => { const t = this.net(u, k); if (/^GND/.test(n)) gnd.add(t); else if (/^(5V|3\.3V|VIN|IOREF)$/.test(n)) src.add(t); else if (/^[DA]\d+$/.test(n)) { src.add(t); if (!pins.has(t)) pins.set(t, n); } });
    for (const p of this.c.parts) if (['battery', 'lab', 'ac', 'solar'].includes(p.type)) { src.add(this.net(p, 0)); gnd.add(this.net(p, 1)); }
    for (const p of this.c.parts) { if (p.type === 'ne555') { src.add(this.net(p, 2)); gnd.add(this.net(p, 2)); } for (const t of AUS[p.type] || []) { src.add(this.net(p, t)); gnd.add(this.net(p, t)); } if (p.type === 'pir') src.add(this.net(p, 1)); if (p.type === 'trafo') { src.add(this.net(p, 2)); gnd.add(this.net(p, 3)); } }
    return { src, gnd, pins };
  }
  partsAt(net) { return net < 0 ? [] : this.nl.nets[net].contacts.filter((x) => x.part).map((x) => ({ p: byId(this.c, x.part), k: x.term })); }
  // Erreichbare Netze ab einem Anschluss, ohne durch das Teil selbst zu gehen
  reach(start, skip = new Set(), stop = () => false, solid = false) {
    const seen = new Set([start]), q = [start], via = new Map();
    while (q.length) { const n = q.shift(); if (n !== start && stop(n)) continue; if (n === start && stop(n)) continue; for (const { p, k } of this.partsAt(n)) { if (!p || skip.has(p.id) || (solid && LIMIT.has(p.type))) continue; for (const [a, b] of PASS[p.type] || []) { const o = k === a ? b : k === b ? a : -1; if (o < 0) continue; const m = this.net(p, o); if (!seen.has(m)) { seen.add(m); via.set(m, n); q.push(m); } } } }
    seen.via = via; return seen;
  }
  // Wie reach, aber LEDs und Dioden nur in der Richtung, in der sie leiten. vor: mit dem Strom, sonst gegen ihn
  leitet(start, vor, skip, stop) {
    const D = this.c.parts.filter((p) => ['led', 'diode'].includes(p.type) && !skip.has(p.id)), zu = new Set([...skip, ...D.map((p) => p.id)]), seen = new Set(), q = [start];
    while (q.length) { for (const n of this.reach(q.shift(), zu, stop)) { if (seen.has(n)) continue; seen.add(n); if (!stop(n)) for (const p of D) if (this.net(p, vor ? 0 : 1) === n) q.push(this.net(p, vor ? 1 : 0)); } }
    return seen;
  }
  loose(p, k) { const ct = this.ct(p, k); return this.nl.nets[ct.net].contacts.every((o) => o.part === p.id && (o === ct || SHAPE[p.type].links?.some(([a, b]) => (a === k && b === o.term) || (b === k && a === o.term)))) ; }
  board() { return this.of('board')[0] || autoPlace(this.c, 'board'); }
  seated(p) { const s = sockets(this.c); return ends(p).every((e) => s.get(key(...e))?.site); }
  // Teil, das lose herumliegt, ins Steckbrett setzen
  seat(p) {
    if (kindOf(p.type) === 'leads' || this.seated(p)) return p; this.board(); const c = this.c, i = c.parts.indexOf(p); c.parts.splice(i, 1);
    const q = autoPlace(c, p.type, p.props); p.x = q.x; p.y = q.y; p.rot = q.rot; if (q.ends) p.ends = q.ends; c.parts.splice(c.parts.indexOf(q), 1, p); this.dirty(); return p;
  }
  add(type, props) { const p = autoPlace(this.c, type, props); this.dirty(); return p; }
  free(site, near) { return freeIn(this.c, site, near); }
  // Freier Punkt an einem Anschluss, an den ein Kabel passt
  tap(ct, near) { const s = sockets(this.c).get(ct.key); if (!s) return [ct.x, ct.y]; if (!s.site) return null; return this.free(s.site, near || [ct.x, ct.y]) || this.other(ct.net, near); }
  // Irgendein freier Punkt im selben Netz
  other(net, near) { let best = null, bd = 1e9; if (net < 0) return null; for (const s of this.nl.nets[net].sites) { let q = null; if (s.startsWith('p:')) { const [x, y] = s.slice(2).split(',').map((v) => v / 100); if (!sockets(this.c).has(key(x, y))) q = [x, y]; } else q = this.free(s, near); if (q) { const d = near ? dist(q, near) : 0; if (d < bd) { bd = d; best = q; } } } return best; }
  wire(a, b, color) { if (!a || !b) throw new Error('kein Platz'); const w = addWire(this.c, a, b, color); this.dirty(); return w; }
  pin(name) { const u = this.uno, q = UNO_PINS.find((x) => x[0] === name); return [u.x + q[1], u.y + q[2]]; }
  pinFree(name) { return !occupancy(this.c).has(key(...this.pin(name))); }
  freePin(want) { const order = want === 'pwm' ? [9, 10, 11, 6, 5, 3] : want === 'a' ? ['A0', 'A1', 'A2', 'A3', 'A5', 'A4'] : [...want ? [want] : [], 8, 7, 4, 2, 12, 13, 6, 5, 3, 9, 10, 11]; const n = order.map((x) => (typeof x === 'number' ? `D${x}` : x)).find((x) => this.pinFree(x) && !this.partsAt(this.pinNet(x)).some(({ p }) => p.type !== 'uno')); if (!n) throw new Error('kein Pin frei'); return n; }
  // Schiene, die mit Minus oder Plus der Quelle verbunden ist. Wird bei Bedarf verdrahtet.
  rail(kind) {
    const c = this.c, h = this.board(), sg = kind === 'gnd' ? '-' : '+', want = kind === 'gnd' ? this.srcNets().gnd : this.srcNets().plus;
    for (const s of [`${sg}o`, `${sg}u`]) for (const b of this.of('board')) if (want.has(this.nl.netAtSite(`${b.id}/${s}`))) return `${b.id}/${s}`;
    const used = usedSites(c), below = this.uno && this.uno.y > h.y; const site = (below ? [`${sg}u`, `${sg}o`] : [`${sg}o`, `${sg}u`]).map((s) => `${h.id}/${s}`).find((s) => !used.has(s)) || [`t`, `b`].flatMap((q) => Array.from({ length: h.props.size === '830' ? 63 : 30 }, (_, i) => `${h.id}/${q}${i + 1}`)).find((s) => !used.has(s));
    if (!site) throw new Error('kein Platz');
    const u = this.uno; if (u) { const up = u.y > h.y, n = (kind === 'gnd' ? (up ? ['GND', 'GND2', 'GND3'] : ['GND2', 'GND3', 'GND']) : ['5V', 'IOREF']).find((x) => this.pinFree(x)); if (n) { this.wire(this.pin(n), this.free(site, this.pin(n)), kind === 'gnd' ? 'schwarz' : 'rot'); return site; } }
    const p = this.source, k = kind === 'gnd' ? 1 : 0; if (p && !u) { this.link(p, k, site); return site; }
    const from = [...want].map((n) => this.other(n)).find(Boolean); if (!from) throw new Error('keine Quelle'); this.wire(from, this.free(site, from)); return site;
  }
  srcNets() { const gnd = new Set(), plus = new Set(), u = this.uno; if (u) { gnd.add(this.pinNet('GND')); plus.add(this.pinNet('5V')); } else { const p = this.source || this.of('ac')[0]; if (p) { gnd.add(this.net(p, 1)); plus.add(this.net(p, 0)); } } return { gnd, plus }; }
  // Anschluss eines Teils mit einem Ort verbinden. Lose Kabelenden werden direkt eingesteckt.
  link(p, k, site) {
    const ct = this.ct(p, k), lying = kindOf(p.type) === 'leads' && this.loose(p, k), at = Array.isArray(site) ? site : this.free(site, [ct.x, ct.y]); if (!at) throw new Error('kein Platz');
    if (lying) { setEnd(p, k, at); this.dirty(); return p; }
    const from = this.tap(ct, at); return this.wire(from, at, Array.isArray(site) ? undefined : undefined);
  }
  // Freie Fünferreihe in der Nähe
  strip(ct, min = 3, max = 6) {
    const s = sockets(this.c).get(ct.key), used = usedSites(this.c), h = this.board(), cols = h.props.size === '830' ? 63 : 30; const half = s?.strip?.[0] === 't' ? 't' : 'b', col = s?.strip?.match(/^[tb](\d+)/) ? +s.strip.slice(1) : Math.round(cols / 2), bid = s?.owner ?? h.id;
    let best = null, bs = 1e9; for (let i = 1; i <= cols; i++) { const id = `${bid}/${half}${i}`; if (used.has(id)) continue; const d = Math.abs(i - col); if (d < min) continue; const near = [i - 1, i + 1].filter((j) => used.has(`${bid}/${half}${j}`)).length; const sc = Math.max(0, d - max) * 3 + d + near * 1.2; if (sc < bs) { bs = sc; best = id; } } if (!best) throw new Error('kein Platz'); return best;
  }
  siteCt(site) { const h = [...sockets(this.c).values()].find((x) => x.site === site); return { x: h.x, y: h.y, key: key(h.x, h.y), net: this.nl.netAtSite(site), site }; }
  // Widerstand (oder ein anderes liegendes Teil) von einem Anschluss in eine freie Reihe legen
  bridge(ct, type, props, toSite) {
    const s = sockets(this.c).get(ct.key); const b = byId(this.c, s?.owner); const row = b ? b.y + (s.strip?.[0] === 't' ? 4 : 15) : ct.y;
    const t = toSite || this.strip(ct); const fr = (site) => [...sockets(this.c).values()].filter((h) => h.site === site && this.free(site, [h.x, h.y])?.[1] === h.y); const A = s?.site ? fr(s.site) : [], T = fr(t); let pair = null; for (const h of A) { const m = T.find((q) => Math.abs(q.y - h.y) < 0.1); if (m && (!pair || Math.abs(h.y - row) < Math.abs(pair[0].y - row))) pair = [h, m]; } if (pair) { const p = makePart(type, 0, 0, props, pair.map((h) => [h.x, h.y])); this.c.parts.push(p); this.dirty(); return [p, t]; }
    const a = this.free(s?.site, [ct.x, row]) || this.other(ct.net, [ct.x, row]); if (!a) throw new Error('kein Platz'); const e = this.free(t, [a[0], a[1]]); if (!e) throw new Error('kein Platz');
    const p = makePart(type, 0, 0, props, [a, e]); this.c.parts.push(p); this.dirty(); return [p, t];
  }
}
export const ledR = (v, vf, i = 0.015) => nextR(Math.max(10, (v - vf) / i));
export { terminals, isWire };
