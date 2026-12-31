// Fertige Verdrahtungen je Bauteil
import { Kit, ledR } from './kit.js';
import { LED, HC595, L293 } from '../core/elements.js';
import { makePart } from '../core/build.js';
import { ends, setEnd } from '../core/edit.js';
import { key } from '../core/geom.js';
import { devices, writeProgram, isPwm } from './program.js';

const Vsrc = (k) => (k.uno ? 5 : k.sourceV ?? 9);
// Vorwiderstand: einen lose herumliegenden Widerstand nehmen, sonst einen neuen
function resistor(k, ct, r) {
  const old = k.of('resistor').find((p) => k.loose(p, 0) && k.loose(p, 1)); if (old) { k.c.parts.splice(k.c.parts.indexOf(old), 1); k.dirty(); }
  const [p, t] = k.bridge(ct, 'resistor', { r: old && old.props.r >= r * 0.65 && old.props.r <= r * 5 ? old.props.r : r }); if (old) p.id = old.id; k.dirty(); return [p, k.siteCt(t)];
}
const out = (k, ct, pin) => k.wire(k.tap(ct, k.pin(pin)), k.pin(pin));
const toGnd = (k, p, t) => k.loose(p, t) && k.link(p, t, k.rail('gnd'));
const toPlus = (k, p, t) => k.loose(p, t) && k.link(p, t, k.rail('plus'));
const toPin = (k, p, t, pin) => k.loose(p, t) && (p.ends && k.ct(p, t) && !k.seated(p) ? k.link(p, t, k.pin(pin)) : out(k, k.ct(p, t), pin));

export const NEEDS = {
  led: [0, 1], buzzer: [0, 1], piezo: [0, 1], motor: [0, 1], lamp: [0, 1], resistor: [0, 1], coil: [0, 1], fuse: [0, 1], diode: [0, 1], zener: [0, 1], elko: [0, 1], kerko: [0, 1], ldr: [0, 1], ntc: [0, 1], button: [0, 1], slide: [1], pot: [0, 1, 2],
  tmp36: [0, 1, 2], sonar: [0, 1, 2, 3], lcd: [0, 1, 2, 3], servo: [0, 1, 2], stepper: [0, 1, 2, 3, 4, 5], rgb: [1], seg7: [2], relay: [0, 1], npn: [0, 1, 2], pnp: [0, 1, 2], mosfet: [0, 1, 2], ne555: [0, 1, 3, 5, 7], trafo: [0, 1], meter: [0, 1],
  reed: [0, 1], pir: [0, 1, 2], joystick: [0, 1], hc595: [HC595.vcc, HC595.gnd, HC595.ser, HC595.takt, HC595.uebernahme, HC595.clr, HC595.oe], l293d: [L293.vcc, L293.vm, L293.gnd],
};
// Beim Motortreiber zählen nur die Hälften, an denen etwas hängt
// Zwei Beine genügen, wenn das Potentiometer nur als verstellbarer Widerstand dient. An einem analogen Eingang braucht es alle drei
const zweiBeine = (k, p) => !k.loose(p, 1) && k.loose(p, 0) !== k.loose(p, 2) && ![0, 1, 2, 3, 4, 5].some((n) => k.uno && k.pinNet(`A${n}`) === k.net(p, 1));
export const needsOf = (k, p) => (p.type === 'pot' && zweiBeine(k, p) ? [1, k.loose(p, 0) ? 2 : 0] : p.type === 'l293d' ? [...NEEDS.l293d, ...new Set(L293.k.filter(([, y]) => !k.loose(p, y)).flatMap(([a, , e]) => [a, e]))] : p.type === 'joystick' && [2, 3, 4].every((t) => k.loose(p, t)) ? [0, 1, 2, 3, 4] : NEEDS[p.type]);
export const can = (k, p) => !!recipe[p.type] && (!!k.uno || (!!k.source && ['led', 'motor', 'lamp', 'buzzer', 'elko', 'kerko', 'pot', 'resistor', 'coil', 'fuse', 'relay', 'ne555', 'reed'].includes(p.type)));

function driver(k, p) { // Last über einen MOSFET schalten, samt Freilaufdiode
  const pin0 = devices(k)[p.type]?.[0]?.pin; k.c.wires = k.c.wires.filter((w) => { const u = k.uno; const on = [w.a, w.b].some((e) => /^[DA]\d/.test(pinName(k, e) || '')), at = [w.a, w.b].some((e) => { const n = k.nl.netAt(...e); return n === k.net(p, 0) || n === k.net(p, 1); }); return !(u && on && at); }); k.dirty();
  const pin = pin0 && k.pinFree(pin0) && isPwm(pin0) ? pin0 : k.freePin('pwm'); const m = k.add('mosfet'); const gnd = k.rail('gnd'), plus = k.rail('plus');
  k.link(m, 2, gnd); const drain = k.ct(m, 1).site;
  toPlus(k, p, 0); if (!k.partsAt(k.net(p, 0)).some(({ p: q }) => q.type === 'uno')) k.wire(k.tap(k.ct(p, 0)), k.free(plus));
  if (k.loose(p, 1)) k.link(p, 1, drain); else k.wire(k.tap(k.ct(p, 1)), k.free(drain));
  if (p.type !== 'lamp') flyback(k, p);
  const [, t] = [0, 0]; void t; const g = k.ct(m, 0); const [r, s] = k.bridge(g, 'resistor', { r: 220 }); out(k, k.siteCt(s), pin); void r;
  return pin;
}
const pinName = (k, e) => { const u = k.uno; if (!u) return null; const ct = k.nl.partCt.get(u.id).findIndex((c) => c.key === key(...e)); return ct < 0 ? null : (UN[ct]); };
import { UNO_PINS } from '../core/elements.js';
const UN = UNO_PINS.map((q) => q[0]);

export function flyback(k, p) { // Diode verkehrt herum über die Spule: Ring an Plus
  const [hi, lo] = polarity(k, p); const d = k.add('diode', { model: '1N4007' }); k.wire(k.tap(k.ct(d, 1)), k.tap(k.ct(p, hi)) || k.other(k.net(p, hi))); k.wire(k.tap(k.ct(d, 0)), k.tap(k.ct(p, lo)) || k.other(k.net(p, lo)), 'gelb'); return d;
}
export function polarity(k, p) { const { gnd } = k.roles(), plus = k.srcNets().plus; const n0 = k.net(p, 0), n1 = k.net(p, 1); if (plus.has(n0) || gnd.has(n1)) return [0, 1]; if (plus.has(n1) || gnd.has(n0)) return [1, 0]; const a = k.reach(n1, new Set([p.id])); return [...a].some((x) => gnd.has(x)) ? [0, 1] : [1, 0]; }

export const recipe = {
  led(k, p) {
    k.seat(p); const V = Vsrc(k), r = ledR(V, (LED[p.props.color] || LED.rot).vf);
    if (k.loose(p, 0)) { const [, t] = resistor(k, k.ct(p, 0), r); if (k.uno) { const pin = k.freePin(9); k.wire(k.tap(t, k.pin(pin)), k.pin(pin)); } else k.wire(k.tap(t), k.free(k.rail('plus'), [t.x, t.y])); }
    toGnd(k, p, 1);
  },
  rgb(k, p) { k.seat(p); [[0, 'pwm'], [2, 'pwm'], [3, 'pwm']].forEach(([t]) => { if (k.loose(p, t)) { const [, s] = resistor(k, k.ct(p, t), t === 0 ? 220 : 150); const pin = k.freePin('pwm'); k.wire(k.tap(s, k.pin(pin)), k.pin(pin)); } }); toGnd(k, p, 1); },
  buzzer(k, p) { k.seat(p); if (k.uno) toPin(k, p, 0, k.loose(p, 0) ? k.freePin(8) : 'D8'); else toPlus(k, p, 0); toGnd(k, p, 1); },
  piezo(k, p) { k.seat(p); if (k.loose(p, 0)) toPin(k, p, 0, k.freePin(8)); toGnd(k, p, 1); },
  motor(k, p) { if (k.uno) driver(k, p); else { toPlus(k, p, 0); toGnd(k, p, 1); } },
  relay(k, p) { k.seat(p); if (k.uno) driver(k, p); else { toPlus(k, p, 0); toGnd(k, p, 1); } },
  lamp(k, p) { if (k.uno) driver(k, p); else { toPlus(k, p, 0); toGnd(k, p, 1); } },
  servo(k, p) { toGnd(k, p, 0); toPlus(k, p, 1); if (k.loose(p, 2)) k.link(p, 2, k.pin(k.freePin('pwm'))); },
  stepper(k, p) { toGnd(k, p, 4); toPlus(k, p, 5); for (const t of [0, 1, 2, 3]) if (k.loose(p, t)) k.link(p, t, k.pin(k.freePin(8 + t))); },
  button(k, p) { k.seat(p); if (k.loose(p, 0)) toPin(k, p, 0, k.freePin(2)); toGnd(k, p, 1); },
  slide(k, p) { k.seat(p); if (k.loose(p, 1)) toPin(k, p, 1, k.freePin(4)); toGnd(k, p, 0); toPlus(k, p, 2); },
  pot(k, p) { k.seat(p); toPlus(k, p, 2); if (k.uno && k.loose(p, 1)) toPin(k, p, 1, k.freePin('a')); toGnd(k, p, 0); },
  ldr(k, p) { k.seat(p); sensor(k, p); }, ntc(k, p) { k.seat(p); sensor(k, p); },
  tmp36(k, p) { k.seat(p); toPlus(k, p, 0); if (k.loose(p, 1)) toPin(k, p, 1, k.freePin('a')); toGnd(k, p, 2); },
  sonar(k, p) { k.seat(p); toPlus(k, p, 0); if (k.loose(p, 1)) toPin(k, p, 1, k.freePin(7)); if (k.loose(p, 2)) toPin(k, p, 2, k.freePin(6)); toGnd(k, p, 3); },
  lcd(k, p) { k.seat(p); toGnd(k, p, 0); toPlus(k, p, 1); if (k.loose(p, 2)) toPin(k, p, 2, 'A4'); if (k.loose(p, 3)) toPin(k, p, 3, 'A5'); },
  seg7(k, p) { k.seat(p); [[8, 2], [9, 3], [3, 4], [1, 5], [0, 6], [6, 7], [5, 8]].forEach(([t, pin]) => { if (k.loose(p, t)) { const q = k.freePin(pin); const s = k.strip(k.ct(p, t), 2, 9), [, tt] = k.bridge(k.ct(p, t), 'resistor', { r: 330 }, s); out(k, k.siteCt(tt), q); } }); toGnd(k, p, 2); },
  elko(k, p) { k.seat(p); toPlus(k, p, 0); toGnd(k, p, 1); }, kerko(k, p) { k.seat(p); toPlus(k, p, 0); toGnd(k, p, 1); },
  resistor(k, p) { k.seat(p); closeLeg(k, p); }, coil(k, p) { k.seat(p); closeLeg(k, p); }, fuse(k, p) { k.seat(p); closeLeg(k, p); }, diode(k, p) { k.seat(p); closeLeg(k, p); }, zener(k, p) { k.seat(p); closeLeg(k, p); },
  npn(k, p) { transistor(k, p, p.props.model === 'PN2222A' ? [2, 1, 0] : [0, 1, 2]); }, mosfet(k, p) { transistor(k, p, [1, 0, 2]); },
  reed(k, p) { k.seat(p); if (!k.uno) return closeLeg(k, p); if (k.loose(p, 0)) toPin(k, p, 0, k.freePin(2)); toGnd(k, p, 1); },
  pir(k, p) { toPlus(k, p, 0); toGnd(k, p, 2); if (k.loose(p, 1)) toPin(k, p, 1, k.freePin(2)); },
  joystick(k, p) { toGnd(k, p, 0); toPlus(k, p, 1); for (const t of [2, 3]) if (k.loose(p, t)) toPin(k, p, t, k.freePin('a')); if (k.loose(p, 4)) toPin(k, p, 4, k.freePin(2)); },
  hc595(k, p) {
    const H = HC595; k.seat(p); for (const t of [H.vcc, H.clr]) toPlus(k, p, t); for (const t of [H.gnd, H.oe]) toGnd(k, p, t);
    for (const [t, pin] of [[H.ser, 11], [H.uebernahme, 12], [H.takt, 13]]) if (k.loose(p, t)) toPin(k, p, t, k.freePin(pin));
  },
  l293d(k, p) { // ein Motor zwischen Ausgang 1 und 2
    k.seat(p); toPlus(k, p, L293.vcc); toPlus(k, p, L293.vm); toGnd(k, p, L293.gnd); let halb = L293.k.filter(([, y]) => !k.loose(p, y));
    if (!halb.length) { const m = k.of('motor').find((q) => k.loose(q, 0) && k.loose(q, 1)) || k.add('motor'); halb = [L293.k[0], L293.k[1]]; halb.forEach(([, y], t) => k.link(m, t, k.ct(p, y).site)); }
    for (const e of new Set(halb.map((x) => x[2]))) if (k.loose(p, e)) toPin(k, p, e, k.freePin('pwm')); for (const [a] of halb) if (k.loose(p, a)) toPin(k, p, a, k.freePin(8));
  },
  ne555(k, p) { // Blinker: 10 kOhm, 47 kOhm, 10 µF
    k.seat(p); toGnd(k, p, 0); toPlus(k, p, 7); if (k.loose(p, 3)) k.wire(k.tap(k.ct(p, 3)), k.free(k.rail('plus')), 'rot');
    if (k.loose(p, 1) && k.loose(p, 5) && k.loose(p, 6)) {
      k.wire(k.tap(k.ct(p, 1)), k.tap(k.ct(p, 5)), 'gelb'); const ra = k.add('resistor', { r: 10000 }), rb = k.add('resistor', { r: 47000 }), c = k.add('elko', { c: 10e-6, vmax: 25 });
      k.link(ra, 0, k.rail('plus')); k.wire(k.tap(k.ct(ra, 1)), k.tap(k.ct(p, 6)), 'gruen'); k.wire(k.tap(k.ct(rb, 0)), k.tap(k.ct(ra, 1)), 'gruen'); k.wire(k.tap(k.ct(rb, 1)), k.other(k.net(p, 5)), 'gelb'); k.wire(k.tap(k.ct(c, 0)), k.other(k.net(rb, 1)), 'gelb'); k.link(c, 1, k.rail('gnd'));
    }
    if (k.loose(p, 2)) { const l = k.add('led', { color: 'rot' }), [, t] = k.bridge(k.ct(l, 0), 'resistor', { r: ledR(Vsrc(k) - 1.4, 2) }); k.wire(k.tap(k.siteCt(t)), k.tap(k.ct(p, 2)), 'orange'); k.link(l, 1, k.rail('gnd')); }
  },
};
function sensor(k, p) { // Spannungsteiler mit 10 kOhm
  const { gnd } = k.roles(), v5 = k.pinNet('5V'); if (k.loose(p, 0) && k.loose(p, 1)) { toPlus(k, p, 0); toPin(k, p, 1, k.freePin('a')); } else if (k.loose(p, 0)) gnd.has(k.net(p, 1)) ? toPin(k, p, 0, k.freePin('a')) : toPlus(k, p, 0); else if (k.loose(p, 1)) k.net(p, 0) === v5 ? toPin(k, p, 1, k.freePin('a')) : toGnd(k, p, 1);
  divider(k, p);
}
export function divider(k, p) {
  const { pins, gnd } = k.roles(), v5 = k.pinNet('5V'), t = [0, 1].find((x) => /^A/.test(pins.get(k.net(p, x)) || '')); if (t === undefined) return;
  if (k.partsAt(k.net(p, t)).some(({ p: q }) => q.type === 'resistor')) return; const other = k.net(p, 1 - t); const [r, s] = k.bridge(k.ct(p, t), 'resistor', { r: 10000 }); void r; const rail = k.rail(other === v5 ? 'gnd' : 'plus'); void gnd; const ct = k.siteCt(s); k.wire(k.tap(ct), k.free(rail, [ct.x, ct.y]));
}
export function closeLeg(k, p) { // Loses Bein dorthin führen, wo der Kreis sich schließt
  const { src, gnd, pins } = k.roles(); for (const t of [0, 1]) if (k.loose(p, t)) { const o = k.reach(k.net(p, 1 - t), new Set([p.id])); const g = [...o].some((n) => gnd.has(n)), s = [...o].some((n) => src.has(n) || pins.has(n)); if (k.loose(p, 1 - t)) { toPlus(k, p, 0); toGnd(k, p, 1); return; } if (s && !g) toGnd(k, p, t); else if (g) toPlus(k, p, t); }
}
function transistor(k, p, [c, b, e]) {
  k.seat(p); toGnd(k, p, e); if (k.loose(p, b)) { const [, s] = k.bridge(k.ct(p, b), 'resistor', { r: p.type === 'npn' ? 1000 : 220 }); const pin = k.freePin('pwm'); k.wire(k.tap(s ? k.siteCt(s) : k.ct(p, b), k.pin(pin)), k.pin(pin)); }
  if (k.loose(p, c)) { const load = k.of('motor').concat(k.of('lamp'), k.of('relay')).find((q) => k.loose(q, 0) && k.loose(q, 1)); if (load) { toPlus(k, load, 0); k.link(load, 1, k.ct(p, c).site); if (load.type !== 'lamp') flyback(k, load); } else { const l = k.add('led', { color: 'gruen' }), [, t] = k.bridge(k.ct(l, 0), 'resistor', { r: 150 }); k.wire(k.tap(k.siteCt(t)), k.free(k.rail('plus'))); k.wire(k.tap(k.ct(l, 1)), k.tap(k.ct(p, c)), 'gelb'); } }
}
export function ledAnRegister(k, p) { // nächste LED an den ersten freien Ausgang
  const t = HC595.q.find((x) => k.loose(p, x)); if (t === undefined) return []; const l = k.add('led', { color: 'rot' }), [r, s] = k.bridge(k.ct(l, 0), 'resistor', { r: 470 }); k.wire(k.tap(k.siteCt(s)), k.tap(k.ct(p, t))); k.link(l, 1, k.rail('gnd')); return [l.id, r.id];
}
export function hook(c, p) { const k = new Kit(c), n = c.parts.length; recipe[p.type](k, p); return [p.id, ...c.parts.slice(n).map((q) => q.id)]; }
export function program(c) { const s = writeProgram(devices(new Kit(c))); if (s) c.code = s; return s; }
export { makePart, ends, setEnd };
