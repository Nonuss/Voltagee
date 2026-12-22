// Lage der Anschlüsse, ohne Zeichnung (auch für Tests nutzbar)
import { rotate } from './geom.js';
import { UNO_PINS, UNO_IDX } from './elements.js';

const row = (n, d = 1) => Array.from({ length: n }, (_, i) => [i * d, 0]);
// fixed: Anschlüsse relativ zu x,y. ends: zwei freie Beine. leads: Körper mit Kabeln
export const SHAPE = {
  uno: { kind: 'fixed', pins: UNO_PINS.map((p) => [p[1], p[2]]), links: [[UNO_IDX.GND, UNO_IDX.GND2], [UNO_IDX.GND, UNO_IDX.GND3], [UNO_IDX['5V'], UNO_IDX.IOREF], [UNO_IDX.A4, UNO_IDX.SDA], [UNO_IDX.A5, UNO_IDX.SCL]], norot: true },
  board: { kind: 'board', pins: [] },
  resistor: { kind: 'ends', def: [[0, 0], [4, 0]] },
  ldr: { kind: 'ends', def: [[0, 0], [1, 0]] }, ntc: { kind: 'ends', def: [[0, 0], [1, 0]] },
  led: { kind: 'ends', def: [[0, 0], [1, 0]] },
  diode: { kind: 'ends', def: [[0, 0], [4, 0]] }, zener: { kind: 'ends', def: [[0, 0], [4, 0]] },
  elko: { kind: 'ends', def: [[0, 0], [1, 0]] }, kerko: { kind: 'ends', def: [[0, 0], [2, 0]] },
  coil: { kind: 'ends', def: [[0, 0], [4, 0]] }, fuse: { kind: 'ends', def: [[0, 0], [8, 0]] },
  buzzer: { kind: 'ends', def: [[0, 0], [3, 0]] }, piezo: { kind: 'ends', def: [[0, 0], [2, 0]] },
  rgb: { kind: 'fixed', pins: row(4) },
  pot: { kind: 'fixed', pins: row(3, 2) },
  button: { kind: 'fixed', pins: [[0, 0], [2, 0], [0, 3], [2, 3]], links: [[0, 2], [1, 3]] },
  slide: { kind: 'fixed', pins: row(3) },
  npn: { kind: 'fixed', pins: row(3) }, pnp: { kind: 'fixed', pins: row(3) }, mosfet: { kind: 'fixed', pins: row(3) }, tmp36: { kind: 'fixed', pins: row(3) },
  ne555: { kind: 'fixed', pins: [[0, 3], [1, 3], [2, 3], [3, 3], [3, 0], [2, 0], [1, 0], [0, 0]] },
  seg7: { kind: 'fixed', pins: [[0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], links: [[2, 7]] },
  relay: { kind: 'fixed', pins: row(5) },
  sonar: { kind: 'fixed', pins: row(4) }, lcd: { kind: 'fixed', pins: row(4) },
  trafo: { kind: 'fixed', pins: [[0, 0], [0, 4], [6, 0], [6, 4]] },
  // Körpergröße in Rastern, Kabelabgänge am Körper, Standardlage der freien Enden
  battery: { kind: 'leads', def: [[-1, 8], [2, 8]] },
  lab: { kind: 'leads', def: [[3, 9], [6, 9]] }, ac: { kind: 'leads', def: [[3, 9], [6, 9]] },
  motor: { kind: 'leads', def: [[-1, 6], [2, 6]] }, lamp: { kind: 'leads', def: [[-1, 5], [2, 5]] },
  servo: { kind: 'leads', def: [[2, 8], [3, 8], [4, 8]] }, meter: { kind: 'leads', def: [[1, 12], [4, 12]] },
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
