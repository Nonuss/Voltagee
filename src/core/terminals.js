// Lage der Anschlüsse, ohne Zeichnung (auch für Tests nutzbar)
import { rotate, bez } from './geom.js';
import { UNO_PINS, UNO_IDX } from './elements.js';

const row = (n, d = 1) => Array.from({ length: n }, (_, i) => [i * d, 0]);
const DIP16 = [...Array.from({ length: 8 }, (_, i) => [i, 3]), ...Array.from({ length: 8 }, (_, i) => [7 - i, 0])]; // Pin 1 links unten, gezählt gegen den Uhrzeigersinn
// fixed: Anschlüsse relativ zu x,y. ends: zwei freie Beine. leads: Körper mit Kabeln
export const SHAPE = {
  uno: { kind: 'fixed', pins: UNO_PINS.map((p) => [p[1], p[2]]), links: [[UNO_IDX.GND, UNO_IDX.GND2], [UNO_IDX.GND, UNO_IDX.GND3], [UNO_IDX['5V'], UNO_IDX.IOREF], [UNO_IDX.A4, UNO_IDX.SDA], [UNO_IDX.A5, UNO_IDX.SCL]], norot: true },
  board: { kind: 'board', pins: [] },
  resistor: { kind: 'ends', def: [[0, 0], [4, 0]] },
  ldr: { kind: 'ends', def: [[0, 0], [1, 0]] }, ntc: { kind: 'ends', def: [[0, 0], [1, 0]] },
  led: { kind: 'ends', def: [[0, 0], [1, 0]] },
  diode: { kind: 'ends', def: [[0, 0], [4, 0]] }, zener: { kind: 'ends', def: [[0, 0], [4, 0]] },
  elko: { kind: 'ends', def: [[0, 0], [1, 0]] }, kerko: { kind: 'ends', def: [[0, 0], [2, 0]] },
  coil: { kind: 'ends', def: [[0, 0], [4, 0]] }, reed: { kind: 'ends', def: [[0, 0], [6, 0]] }, fuse: { kind: 'ends', def: [[0, 0], [8, 0]] },
  buzzer: { kind: 'ends', def: [[0, 0], [3, 0]] }, piezo: { kind: 'ends', def: [[0, 0], [2, 0]] },
  rgb: { kind: 'fixed', pins: row(4) },
  pot: { kind: 'fixed', pins: row(3, 2) },
  button: { kind: 'fixed', pins: [[0, 0], [2, 0], [0, 3], [2, 3]], links: [[0, 2], [1, 3]] },
  slide: { kind: 'fixed', pins: row(3) },
  npn: { kind: 'fixed', pins: row(3) }, pnp: { kind: 'fixed', pins: row(3) }, mosfet: { kind: 'fixed', pins: row(3) }, tmp36: { kind: 'fixed', pins: row(3) },
  ne555: { kind: 'fixed', pins: [[0, 3], [1, 3], [2, 3], [3, 3], [3, 0], [2, 0], [1, 0], [0, 0]] },
  hc595: { kind: 'fixed', pins: DIP16 },
  l293d: { kind: 'fixed', pins: DIP16, links: [[3, 4], [3, 11], [3, 12]] },
  seg7: { kind: 'fixed', pins: [[0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], links: [[2, 7]] },
  relay: { kind: 'fixed', pins: row(5) },
  sonar: { kind: 'fixed', pins: row(4) }, lcd: { kind: 'fixed', pins: row(4) },
  trafo: { kind: 'fixed', pins: [[0, 0], [0, 4], [6, 0], [6, 4]] },
  // Körper mit Kabeln: x,y ist die Mitte. size = Breite und Höhe, anchors = Kabelabgänge, dir = Richtung der Kabel
  battery: { kind: 'leads', rot: 1, size: [6.4, 11], anchors: [[-1.4, -5.4], [1.4, -5.4]], dir: [0, -1], def: [[8, -1], [8, 1]] },
  lab: { kind: 'leads', size: [13, 8.6], anchors: [[2.2, 2.6], [4.8, 2.6]], dir: [0, 1], def: [[2, 7], [5, 7]] },
  ac: { kind: 'leads', size: [13, 8.6], anchors: [[2.2, 2.6], [4.8, 2.6]], dir: [0, 1], def: [[2, 7], [5, 7]] },
  motor: { kind: 'leads', size: [9, 9], anchors: [[-1, 3.9], [1, 3.9]], dir: [0, 1], def: [[-1, 7], [1, 7]] },
  lamp: { kind: 'leads', size: [4.4, 7], anchors: [[-1, 3.2], [1, 3.2]], dir: [0, 1], def: [[-1, 6], [1, 6]] },
  servo: { kind: 'leads', size: [10, 9], anchors: [[-0.6, 4.3], [0, 4.3], [0.6, 4.3]], dir: [0, 1], def: [[-1, 8], [0, 8], [1, 8]] },
  pir: { kind: 'leads', size: [13, 10], anchors: [[-2.6, 4.8], [0, 4.8], [2.6, 4.8]], dir: [0, 1], def: [[-1, 8], [0, 8], [1, 8]] },
  joystick: { kind: 'leads', size: [11, 13], anchors: [[-3.6, 6.2], [-1.8, 6.2], [0, 6.2], [1.8, 6.2], [3.6, 6.2]], dir: [0, 1], def: [[-2, 10], [-1, 10], [0, 10], [1, 10], [2, 10]] },
  stepper: { kind: 'leads', size: [20.4, 11.6], anchors: [[1.3, 5.5], [2.6, 5.5], [3.9, 5.5], [5.2, 5.5], [7.2, 5.5], [8.5, 5.5]], dir: [0, 1], def: [[1, 10], [2, 10], [3, 10], [4, 10], [6, 10], [7, 10]] },
  solar: { kind: 'leads', size: [18, 12], anchors: [[-1, 5.8], [1, 5.8]], dir: [0, 1], def: [[-1, 9], [1, 9]] },
  meter: { kind: 'leads', size: [8, 14], anchors: [[-1.6, 6], [1.6, 6]], dir: [0, 1], def: [[-2, 10], [2, 10]] },
};
export const kindOf = (type) => SHAPE[type].kind;
export function terminals(p) {
  const s = SHAPE[p.type];
  if (s.kind === 'board') return [];
  if (s.kind === 'fixed') return s.pins.map(([dx, dy]) => { const [a, b] = rotate(dx, dy, p.rot); return [p.x + a, p.y + b]; });
  return p.ends;
}
// Taster: Klemmen 0 und 1 schalten; Elemente arbeiten mit den ersten Klemmen
export const linksOf = (p) => SHAPE[p.type].links || [];

// Mitte des Körpers bei Teilen mit zwei freien Beinen
const STAND = { led: 2.55, ldr: 1.75, ntc: 1.7, elko: 2.6, kerko: 1.7, buzzer: 0, piezo: 0 };
export function bodyCenter(p) {
  const s = SHAPE[p.type];
  if (s.kind === 'leads') return [p.x, p.y];
  if (s.kind === 'ends') { const [a, b] = p.ends; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (STAND[p.type] || 0)]; }
  const t = terminals(p), n = t.length || 1;
  const c = [t.reduce((q, v) => q + v[0], 0) / n, t.reduce((q, v) => q + v[1], 0) / n];
  const up = { rgb: 2.6, npn: 1.7, pnp: 1.7, tmp36: 1.7, mosfet: 3.2, relay: 3.4, sonar: 3.6, lcd: 5.6, pot: 1.2 }[p.type] || 0;
  const [dx, dy] = rotate(0, -up, p.rot); return [c[0] + dx, c[1] + dy];
}
export const isStand = (type) => (STAND[type] || 0) > 0;
export function leadCurve(p, k) {
  const s = SHAPE[p.type], [ax, ay] = rotate(...s.anchors[k], p.rot), [dx, dy] = rotate(...s.dir, p.rot);
  const a = [p.x + ax, p.y + ay], e = p.ends[k], L = Math.hypot(e[0] - a[0], e[1] - a[1]), q = Math.min(5, 0.5 * L);
  return [a, [a[0] + dx * q, a[1] + dy * q], [e[0] - dx * q * 0.35, e[1] - dy * q * 0.35 - (Math.abs(dy) < 0.5 ? 0 : 0)], e];
}
// Weg des Stroms von Anschluss k bis zur Mitte des Bauteils
export function innerPath(p, k) {
  const s = SHAPE[p.type], t = terminals(p)[k], c = bodyCenter(p);
  if (s.kind === 'leads') { const q = leadCurve(p, k), out = []; for (let i = 0; i <= 14; i++) out.push(bez(q, 1 - i / 14)); out.push(c); return out; }
  if (isStand(p.type)) { const sx = Math.sign(t[0] - c[0] || (k ? 1 : -1)) * 0.42; return [t, [c[0] + sx, c[1] + (STAND[p.type] > 2 ? 1.1 : 0.9)], [c[0] + sx, c[1]], c]; }
  if (p.type === 'relay') { const d = rotate(0, -0.9, p.rot), q = rotate(k < 2 ? 0.5 : 3, -3.4, p.rot); return [t, [t[0] + d[0], t[1] + d[1]], [p.x + q[0], p.y + q[1]]]; } // Spule und Kontakte sind getrennt
  if (['npn', 'pnp', 'tmp36', 'rgb', 'mosfet', 'relay', 'sonar', 'lcd'].includes(p.type)) { const d = rotate(0, -0.9, p.rot); return [t, [t[0] + d[0], t[1] + d[1]], c]; }
  if (p.type === 'trafo') { const q = rotate(k < 2 ? 1.45 : 4.55, 2, p.rot), a = rotate(k < 2 ? 1.45 : 4.55, k % 2 ? 3.4 : 0.6, p.rot); return [t, [p.x + a[0], p.y + a[1]], [p.x + q[0], p.y + q[1]]]; } // zwei getrennte Spulen
  return [t, c];
}
