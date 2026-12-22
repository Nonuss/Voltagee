import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { Builder, makePart } from '../src/core/build.js';

const near = (a, b, tol, m = '') => assert.ok(Math.abs(a - b) <= tol, `${m} erwartet ${b}, war ${a}`);
const run = (s, t, frame = 1 / 60) => { const e = s.t + t; let g = 0; while (s.t < e - 1e-9 && g++ < 1e5) { s.advance(Math.min(frame, e - s.t), 1e9); if (s.failed) throw new Error('Rechnung gescheitert'); } };
// freie Schaltung: Teile verbinden sich an gleichen Punkten
const free = (list) => { const c = { parts: [], wires: [], code: '' }; const o = {}; for (const [n, type, props, ...pts] of list) { const p = makePart(type, -20, -20, props, pts); o[n] = p.id; c.parts.push(p); } const s = new Sim(); s.setCircuit(c); s.id = o; s.I = (n, k = 0) => s.elById.get(o[n]).mean[k]; s.V = (n) => { const e = s.elById.get(o[n]); return s.volt(e.n[0]) - s.volt(e.n[1]); }; return s; };
const A = [0, 0], B = [5, 0], C = [10, 0], D = [15, 0];

test('Ohm, Reihe, Parallel, Innenwiderstand', () => {
  let s = free([['q', 'battery', { v: 9, ri: 1.7 }, A, B], ['r', 'resistor', { r: 1000 }, A, B]]); run(s, 0.05);
  near(s.I('r'), 9 / 1001.7, 1e-9); near(s.I('q'), -9 / 1001.7, 1e-9);
  s = free([['q', 'battery', { v: 9, ri: 1 }, A, D], ['a', 'resistor', { r: 100 }, A, B], ['b', 'resistor', { r: 220 }, B, C], ['c', 'resistor', { r: 470 }, B, C], ['d', 'resistor', { r: 0 + 47 }, C, D]]); run(s, 0.05);
  const rp = (220 * 470) / 690, I = 9 / (1 + 100 + rp + 47);
  near(s.I('a'), I, 1e-9); near(s.I('b') + s.I('c'), I, 1e-9); near(s.V('b'), I * rp, 1e-8);
});
test('LED mit Vorwiderstand', () => {
  const s = free([['q', 'battery', { v: 5, ri: 0.01 }, A, C], ['r', 'resistor', { r: 150 }, A, B], ['l', 'led', { color: 'rot' }, B, C]]); run(s, 0.1);
  near(s.V('l'), 2.0, 0.01); near(s.I('l'), 0.02, 0.0002); near(s.V('r') + s.V('l'), 5, 0.001);
  const t = free([['q', 'battery', { v: 5, ri: 0.01 }, A, C], ['r', 'resistor', { r: 150 }, A, B], ['l', 'led', { color: 'rot' }, C, B]]); run(t, 0.1);
  near(t.I('l'), 0, 1e-8, 'falsch herum'); 
  const b = free([['q', 'battery', { v: 9, ri: 1.7 }, A, C], ['l', 'led', { color: 'rot' }, A, C]]); run(b, 1); assert.equal(b.st(b.id.l).broken, 'durchgebrannt');
});
test('RC lädt mit Zeitkonstante', () => {
  const s = free([['q', 'battery', { v: 5, ri: 0.001 }, A, C], ['r', 'resistor', { r: 10000 }, A, B], ['c', 'elko', { c: 100e-6, vmax: 25 }, B, C]]);
  for (const t of [0.5, 1, 2, 3]) { run(s, t - s.t); near(s.V('c'), 5 * (1 - Math.exp(-t)), 0.01, `t=${t}`); }
});
test('RL und Schwingkreis', () => {
  let s = free([['q', 'battery', { v: 5, ri: 0.001 }, A, C], ['r', 'resistor', { r: 90 }, A, B], ['l', 'coil', { l: 1, rw: 10 }, B, C]]);
  run(s, 0.01, 0.001); near(s.elById.get(s.id.l).st.il, 0.05 * (1 - Math.exp(-1)), 0.0002);
  // LC: 100 mH, 100 µF, f = 50,33 Hz
  s = free([['c', 'kerko', { c: 100e-6 }, A, B], ['l', 'coil', { l: 0.1, rw: 0.001 }, A, B]]);
  s.st(s.id.c).v = 5; let last = 5, cr = []; for (let i = 0; i < 4000; i++) { s.advance(5e-5, 1e9); const v = s.V('c'); if (last > 0 && v <= 0) cr.push(s.t); last = v; }
  near(1 / (cr[4] - cr[3]), 1 / (2 * Math.PI * Math.sqrt(0.1 * 100e-6)), 0.3);
});
test('Transistor schaltet und verstärkt', () => {
  // C B E: Kollektor über 1 kΩ an 5 V, Basis über 100 kΩ
  const c = { parts: [], wires: [], code: '' };
  const q = makePart('battery', -9, -9, { v: 5, ri: 0.01 }, [[0, 0], [9, 9]]), t = makePart('npn', 5, 5, {}), rc = makePart('resistor', 0, 0, { r: 1000 }, [[0, 0], [5, 5]]), rb = makePart('resistor', 0, 0, { r: 1e6 }, [[0, 0], [6, 5]]), w = { id: 'w', a: [7, 5], b: [9, 9] };
  c.parts.push(q, t, rc, rb); c.wires.push(w); let s = new Sim(); s.setCircuit(c); run(s, 0.05);
  let e = s.elById.get(t.id); near(e.mean[0] / e.mean[1], 300, 3, 'Verstärkung'); near(s.volt(e.n[1]), 0.65, 0.06, 'Ube');
  rb.props.r = 10000; s = new Sim(); s.setCircuit(c); run(s, 0.05); e = s.elById.get(t.id); assert.ok(s.volt(e.n[0]) < 0.2, 'gesättigt'); near(e.mean[0], 0.0049, 0.0001);
  near(e.mean[0] + e.mean[1] + e.mean[2], 0, 1e-12); near(s.flows().wire.get('w'), -e.mean[2], 1e-9);
});
test('Zenerdiode, Transformator, Motor, Lampe', () => {
  let s = free([['q', 'battery', { v: 12, ri: 0.1 }, A, C], ['r', 'resistor', { r: 1380 }, A, B], ['z', 'zener', { vz: 5.1 }, C, B]]); run(s, 0.05); near(-s.V('z'), 5.1, 0.02);
  s = free([['q', 'battery', { v: 5, ri: 0.01 }, A, B], ['m', 'motor', {}, A, B]]); run(s, 1.2); near(s.I('m'), 0.07, 0.004); assert.ok(s.st(s.id.m).w > 900);
  s = free([['q', 'battery', { v: 6, ri: 0.01 }, A, B], ['m', 'lamp', { v: 6, i: 0.1 }, A, B]]); run(s, 0.002, 0.002); const i0 = s.elById.get(s.id.m).i[0]; run(s, 1); near(s.I('m'), 0.1, 0.002); assert.ok(i0 > 0.5, `Einschaltstrom ${i0}`);
  // Trafo 2:1 mit 50 Hz, fast unbelastet
  const c = { parts: [makePart('ac', -9, -9, { amp: 10, freq: 50 }, [[0, 0], [0, 4]]), makePart('trafo', 0, 0, { ratio: 0.5 }), makePart('resistor', 0, 0, { r: 1000 }, [[6, 0], [6, 4]])], wires: [], code: '' };
  s = new Sim(); s.setCircuit(c); run(s, 0.3); let mx = 0; const e = s.elById.get(c.parts[2].id); for (let k = 0; k < 200; k++) { s.advance(1e-4, 1e9); mx = Math.max(mx, Math.abs(e.i[0] * 1000)); } near(mx, 5, 0.1, 'Sekundär');
});
test('Labornetzgerät begrenzt den Strom, Sicherung löst aus', () => {
  let s = free([['q', 'lab', { v: 10, ilim: 0.1 }, A, B], ['r', 'resistor', { r: 10 }, A, B]]); run(s, 0.05); near(s.I('r'), 0.1, 0.0005); assert.ok(s.st(s.id.q).cc);
  s = free([['q', 'lab', { v: 10, ilim: 1 }, A, B], ['r', 'resistor', { r: 1000 }, A, B]]); run(s, 0.05); near(s.I('r'), 0.01, 1e-5);
  s = free([['q', 'battery', { v: 9, ri: 1.7 }, A, C], ['f', 'fuse', { i: 0.5 }, A, B], ['r', 'resistor', { r: 1 }, B, C]]); run(s, 1); assert.equal(s.st(s.id.f).broken, 'durchgebrannt'); near(s.I('r'), 0, 1e-6);
});
test('NE555 blinkt mit der Datenblattformel', () => {
  const b = new Builder(); b.board(); const t = b.part('ne555', {}, 'f5'); void t;
  // Pins oben: 8 7 6 5 (Spalten 5 bis 8), unten: 1 2 3 4
  b.part('battery', { v: 9, ri: 0.1 }, [-10, 0], '+o1', '-u1'); b.wire('+o3', 'j5'); b.wire('-u3', 'a5'); b.wire('i5', 'c8');
  b.part('resistor', { r: 10000 }, 'h5', 'h6'); b.part('resistor', { r: 47000 }, 'i6', 'i7'); b.wire('g7', 'b6'); b.part('elko', { c: 10e-6 }, 'c6', 'c5');
  const s = new Sim(); s.setCircuit(b.c); const e = s.elById.get(t.id), up = []; let q = false;
  for (let i = 0; i < 9000; i++) { s.advance(0.0005, 1e9); if (e.st.q && !q) up.push(s.t); q = e.st.q; }
  near(up[3] - up[2], 0.693 * (10000 + 2 * 47000) * 10e-6, 0.012, 'Periode');
});
const uno = (code, f) => { const b = new Builder(); b.board(); b.uno(); f?.(b); const s = new Sim(); s.setCircuit(b.c); const e = s.setCode(code); assert.equal(e, null, e?.msg); return s; };
test('Arduino: Ausgang, PWM, Analogeingang, Pull-up', () => {
  let r, l; let s = uno('void setup(){pinMode(9,OUTPUT);analogWrite(9,64);}void loop(){}', (b) => { r = b.part('resistor', { r: 220 }, 'c5', 'c9'); l = b.part('led', {}, 'd9', 'd10'); b.wire('D9', 'a5'); b.wire('GND', 'a10'); });
  run(s, 0.3); const full = 0.0119; const m = s.elById.get(l.id).mean[0]; near(m, (full * 64) / 255, 0.0004, 'PWM-Mittel');
  s = uno('void setup(){Serial.begin(9600);}void loop(){Serial.println(analogRead(A0));delay(50);}', (b) => { b.part('resistor', { r: 10000 }, 'c5', 'c9'); b.part('resistor', { r: 10000 }, 'd9', 'd13'); b.wire('5V', 'a5'); b.wire('A0', 'a9'); b.wire('GND', 'a13'); });
  run(s, 0.4); const o = s.uno.serial.map((x) => x.s).join('').trim().split('\n').map(Number); near(o.at(-1), 512, 1);
  let t; s = uno('void setup(){Serial.begin(9600);pinMode(2,INPUT_PULLUP);}void loop(){Serial.print(digitalRead(2));delay(20);}', (b) => { t = b.part('button', {}, 'f5'); b.wire('D2', 'j5'); b.wire('GND', 'j7'); });
  run(s, 0.1); s.st(t.id).pressed = true; s.changed(); run(s, 0.1); assert.match(s.uno.serial.map((x) => x.s).join(''), /^1{4,6}0{4,6}$/);
});
test('Ultraschall, Servo, Ton', () => {
  let d; let s = uno('void setup(){Serial.begin(9600);pinMode(9,OUTPUT);pinMode(10,INPUT);}void loop(){digitalWrite(9,LOW);delayMicroseconds(2);digitalWrite(9,HIGH);delayMicroseconds(10);digitalWrite(9,LOW);long d=pulseIn(10,HIGH);Serial.println(d*0.0343/2);delay(60);}', (b) => { d = b.part('sonar', { dist: 50 }, 'e5'); b.wire('5V', 'a5'); b.wire('D9', 'a6'); b.wire('D10', 'a7'); b.wire('GND', 'a8'); });
  run(s, 0.5); let o = s.uno.serial.map((x) => x.s).join('').trim().split('\n').map(Number); near(o.at(-1), 50, 0.5);
  let v; s = uno('#include <Servo.h>\nServo s;void setup(){s.attach(9);s.write(30);}void loop(){}', (b) => { v = b.part('servo', {}, [40, 0], '-o5', '+o5', 'a7'); b.wire('5V', '+o1'); b.wire('GND', '-o1'); b.wire('D9', 'b7'); });
  run(s, 1); near(s.st(v.id).ang, 30, 1);
  let p; s = uno('void setup(){tone(8,440);}void loop(){}', (b) => { p = b.part('piezo', {}, 'a5', 'a7'); b.wire('D8', 'b5'); b.wire('GND', 'b7'); });
  run(s, 0.3); near(s.st(p.id).tone, 440, 2);
});
test('Relais zieht an, Freilaufdiode begrenzt die Spitze', () => {
  const mk = (d) => { let q, r; const s = uno('void setup(){pinMode(7,OUTPUT);}void loop(){digitalWrite(7,HIGH);delay(100);digitalWrite(7,LOW);delay(100);}', (b) => { r = b.part('relay', {}, 'c20'); q = b.part('npn', { model: 'PN2222A' }, 'c10'); b.part('resistor', { r: 1000 }, 'a11', 'a6'); b.wire('D7', 'b6'); b.wire('GND', 'a10'); b.wire('a12', 'a21'); b.wire('5V', 'a20'); if (d) b.part('diode', {}, 'b21', 'b20'); }); return [s, q, r]; };
  let [s, q, r] = mk(true); run(s, 0.05); assert.ok(s.st(r.id).pos === 1, 'angezogen'); run(s, 0.1); near(s.st(r.id).pos, 0, 0.01); assert.ok(s.st(q.id).vpk < 6.5, `Spitze ${s.st(q.id).vpk}`);
  [s, q] = mk(false); run(s, 0.13); assert.ok(s.st(q.id).vpk > 30, `Spitze ohne Diode ${s.st(q.id).vpk}`);
});
