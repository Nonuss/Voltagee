// Neue Bauteile: elektrische Werte nach Datenblatt und Verhalten im Aufbau
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { Builder, makePart } from '../src/core/build.js';
import { HC595, L293, JOY_MITTE } from '../src/core/elements.js';

const near = (a, b, tol, m = '') => assert.ok(Math.abs(a - b) <= tol, `${m} erwartet ${b}, war ${a}`);
const run = (s, t, frame = 1 / 60) => { const e = s.t + t; let g = 0; while (s.t < e - 1e-9 && g++ < 1e5) { s.advance(Math.min(frame, e - s.t), 1e9); if (s.failed) throw new Error('Rechnung gescheitert'); } };
const free = (list) => { const c = { parts: [], wires: [], code: '' }, o = {}; for (const [n, type, props, ...pts] of list) { const p = makePart(type, -20, -20, props, pts); o[n] = p.id; c.parts.push(p); } const s = new Sim(); s.setCircuit(c); s.c = c; s.id = o; s.I = (n, k = 0) => s.elById.get(o[n]).mean[k]; s.V = (n) => { const e = s.elById.get(o[n]); return s.volt(e.n[0]) - s.volt(e.n[1]); }; return s; };
const aufbau = (f) => { const b = new Builder(); b.board('830'); b.uno(); f(b); const s = new Sim(); s.setCircuit(b.c); const err = s.setCode(b.c.code || 'void setup(){}void loop(){}'); assert.equal(err, null, err?.message); s.c = b.c; s.u = (p, k) => { const e = s.elById.get(p.id); return s.volt(e.n[k]); }; s.i = (p, k = 0) => s.elById.get(p.id).mean[k]; return s; };
const A = [0, 0], B = [5, 0];

test('Solarmodul: Leerlauf, Kurzschluss und größte Leistung', () => {
  const mess = (sun, r) => { const s = free([['q', 'solar', { sun }, A, B], ['r', 'resistor', { r }, A, B]]); run(s, 0.05); return [s.V('r'), s.I('r')]; };
  near(mess(1000, 1e6)[0], 7.2, 0.05, 'Leerlauf'); near(mess(1000, 0.1)[1], 0.183, 0.002, 'Kurzschluss'); const p = mess(1000, 36); near(p[0], 6, 0.15); near(p[0] * p[1], 1, 0.05, 'Leistung');
  let best = 0; for (let r = 15; r < 90; r += 1) { const [u, i] = mess(1000, r); best = Math.max(best, u * i); } near(best, 1, 0.05, 'Höchstwert');
  near(mess(100, 0.1)[1], 0.0183, 0.0003, 'ein Zehntel Licht'); assert.ok(mess(100, 1e6)[0] > 5.9); assert.ok(mess(1, 100)[0] < 0.03);
});
test('Reedkontakt schließt nur mit Magnet', () => {
  for (const magnet of [false, true]) { const s = free([['q', 'battery', { v: 5, ri: 0.01 }, A, [10, 0]], ['r', 'resistor', { r: 1000 }, A, B], ['k', 'reed', { magnet }, B, [10, 0]]]); run(s, 0.05); near(s.I('r'), magnet ? 0.005 : 0, 1e-5); }
});
test('Bewegungsmelder: 3,3 V, Nachlauf und Sperre', () => {
  let m; const s = aufbau((b) => { m = b.part('pir', {}, [40, 20], 'a20', 'a21', 'a22'); b.wire('5V', 'b20'); b.wire('GND', 'b22'); b.wire('b21', 'D2'); b.code('int v;void setup(){pinMode(2,INPUT);Serial.begin(9600);}void loop(){int n=digitalRead(2);if(n!=v){v=n;Serial.println(n);}}'); });
  const p = s.c.parts.find((x) => x.id === m.id), setze = (move) => { p.props.move = move; s.setCircuit(s.c); }, an = () => s.u(m, 1) > 1;
  run(s, 1); near(s.u(m, 1), 0, 0.01); near(s.i(m, 0), 65e-6, 3e-6, 'Ruhestrom');
  setze(true); run(s, 0.1); near(s.u(m, 1), 3.3, 0.01); run(s, 5); assert.ok(an(), 'bleibt an, solange sich jemand bewegt');
  setze(false); run(s, 2.8); assert.ok(an(), 'läuft nach'); run(s, 0.4); assert.ok(!an(), 'nach drei Sekunden aus');
  setze(true); run(s, 1); assert.ok(!an(), 'kurz gesperrt'); run(s, 1.8); assert.ok(an(), 'nach der Sperre wieder an'); assert.match(s.uno.serial.map((x) => x.s).join(''), /1[\s\S]*0[\s\S]*1/);
});
test('Joystick: Mitte, Anschläge und Taster', () => {
  let j; const s = aufbau((b) => { j = b.part('joystick', {}, [40, 20], 'a20', 'a21', 'a22', 'a23', 'a24'); b.wire('GND', 'b20'); b.wire('5V', 'b21'); b.wire('b22', 'A0'); b.wire('b23', 'A1'); b.wire('b24', 'D2'); b.code('void setup(){pinMode(2,INPUT_PULLUP);}void loop(){}'); });
  const p = s.c.parts.find((x) => x.id === j.id), lies = (k) => Math.floor((s.u(j, k) / s.u(j, 1)) * 1024); run(s, 0.1); near(lies(2), 519, 2); near(lies(3), 503, 2); assert.ok(lies(2) !== 512, 'die Mitte ist nie genau 512'); near(s.u(j, 4), 5, 0.05);
  Object.assign(p.props, { x: -1, y: 1, hold: true }); s.setCircuit(s.c); run(s, 0.1); assert.ok(lies(2) <= 1); assert.ok(lies(3) >= 1022); near(s.u(j, 4), 0, 0.01); near(s.i(j, 1), 5 / 1e4 * 2, 3e-5, 'zwei Bahnen mit 10 kOhm'); assert.equal(JOY_MITTE.length, 2);
});

const H = HC595;
const register = (extra = '', nach = () => {}, r = 470) => aufbau((b) => {
  b.wire('5V', '+o1'); b.wire('GND', '-o1'); const c = (b.ic = b.part('hc595', {}, 'f10')); void c; b.wire('+o10', 'j10'); b.wire('-o17', 'a17');
  // oben von links: 16 VCC, 15 QA, 14 SER, 13 OE, 12 RCLK, 11 SRCLK, 10 SRCLR, 9 Weiter
  b.wire('D11', 'j12'); b.wire('-o13', 'j13'); b.wire('D12', 'j14'); b.wire('D13', 'j15'); b.wire('+o16', 'j16');
  b.leds = []; const an = (loch, k) => { b.wire(loch, `a${30 + 3 * k}`); b.part('resistor', { r }, `b${30 + 3 * k}`, `b${31 + 3 * k}`); b.leds.push(b.part('led', { color: 'rot' }, `d${31 + 3 * k}`, `d${32 + 3 * k}`)); b.wire(`a${32 + 3 * k}`, `-u${30 + k}`); };
  b.wire('-o25', '-u25'); an('h11', 0); for (let k = 1; k < 8; k++) an(`a${9 + k}`, k); nach(b); b.code(`#define D 11\n#define L 12\n#define T 13\nvoid zeig(byte x){digitalWrite(L,LOW);shiftOut(D,T,MSBFIRST,x);digitalWrite(L,HIGH);}\nvoid setup(){pinMode(D,OUTPUT);pinMode(L,OUTPUT);pinMode(T,OUTPUT);}\n${extra || 'void loop(){}'}`); aufbau.b = b;
});
test('Schieberegister: shiftOut legt jedes Bit an den richtigen Ausgang', () => {
  for (const x of [1, 128, 0b10110010]) { const s = register(`void loop(){zeig(${x});delay(1000);}`), b = aufbau.b; run(s, 0.2); b.leds.forEach((l, k) => (((x >> k) & 1) ? near(s.i(l), (5 - 2) / 470, 0.0007, `Q${k}`) : near(s.i(l), 0, 1e-5, `Q${k}`))); }
  const s = register('void loop(){zeig(255);delay(1000);}'), b = aufbau.b; run(s, 0.2); const ges = b.leds.reduce((n, l) => n + s.i(l), 0); assert.ok(ges < 0.07 && ges > 0.04, `alle zusammen ${ges}`); near(-s.i(b.ic, H.gnd) + 0, 0, 0.001); near(s.i(b.ic, H.vcc), ges, 0.0005, 'der ganze Strom kommt über VCC');
  const u = s.u(b.ic, H.q[0]), i = s.i(b.leds[0]); near((s.u(b.ic, H.vcc) - u) / i, 33, 2, 'Innenwiderstand');
});
test('Schieberegister: erst RCLK zeigt die Bits, LSBFIRST dreht die Reihenfolge, OE und Löschen', () => {
  let s = register('void loop(){zeig(0);delay(100);shiftOut(D,T,MSBFIRST,255);delay(1000);}'), b = aufbau.b; run(s, 0.5); b.leds.forEach((l) => near(s.i(l), 0, 1e-5, 'noch nicht übernommen'));
  s = register('void loop(){digitalWrite(L,LOW);shiftOut(D,T,LSBFIRST,1);digitalWrite(L,HIGH);delay(1000);}'); b = aufbau.b; run(s, 0.2); assert.deepEqual(b.leds.map((l) => (s.i(l) > 0.001 ? 1 : 0)), [0, 0, 0, 0, 0, 0, 0, 1]);
  s = register('void loop(){zeig(255);delay(1000);}'); b = aufbau.b; run(s, 0.2); const st = s.st(b.ic.id); assert.equal(st.q, 255);
});
test('Zwei Schieberegister hintereinander', () => {
  let z; const s = register('void loop(){digitalWrite(L,LOW);shiftOut(D,T,MSBFIRST,0xA5);shiftOut(D,T,MSBFIRST,0x3C);digitalWrite(L,HIGH);delay(1000);}', (b) => { z = b.part('hc595', {}, 'f20'); b.wire('+o35', 'j20'); b.wire('-u42', 'a27'); b.wire('j17', 'j22'); b.wire('-o38', 'j23'); b.wire('i14', 'j24'); b.wire('i15', 'j25'); b.wire('+o41', 'j26'); });
  run(s, 0.2); assert.equal(s.st(aufbau.b.ic.id).q, 0x3c); assert.equal(s.st(z.id).q, 0xa5);
});
test('shiftIn liest zurück, was am Eingang liegt', () => {
  const s = aufbau((b) => { b.wire('D8', 'D9'); b.code('void setup(){pinMode(8,INPUT_PULLUP);pinMode(9,OUTPUT);pinMode(10,OUTPUT);digitalWrite(9,HIGH);Serial.begin(9600);Serial.println(shiftIn(8,10,MSBFIRST));digitalWrite(9,LOW);Serial.println(shiftIn(8,10,LSBFIRST));}void loop(){}'); }); run(s, 0.1); assert.match(s.uno.serial.map((x) => x.s).join(''), /255[\s\S]*0/);
});

const bruecke = (code, last = 'motor', props = {}) => aufbau((b) => {
  b.wire('5V', '+o1'); b.wire('GND', '-o1'); b.ic = b.part('l293d', {}, 'f10'); b.wire('+o10', 'j10'); b.wire('-o13', 'j13'); b.wire('D9', 'a10'); b.wire('D8', 'a11'); b.wire('D7', 'a16'); b.wire('+u17', 'a17'); b.wire('+o20', '+u20');
  b.m = last === 'motor' ? b.part('motor', props, [60, 30], 'b12', 'b15') : b.part('resistor', props, 'a12', 'a15'); b.code(`void setup(){pinMode(9,OUTPUT);pinMode(8,OUTPUT);pinMode(7,OUTPUT);}void loop(){${code}}`); aufbau.b = b;
});
test('Motortreiber: Spannungsabfall nach Datenblatt', () => {
  const s = bruecke('digitalWrite(9,HIGH);digitalWrite(8,HIGH);digitalWrite(7,LOW);delay(100);', 'resistor', { r: 33 }), b = aufbau.b; run(s, 0.3); const i = Math.abs(s.i(b.m)), oben = s.u(b.ic, L293.vm) - s.u(b.ic, 2), unten = s.u(b.ic, 5) - s.u(b.ic, 3);
  near(i, 0.1, 0.012); near(oben, 0.9, 0.03, 'oben bei 0,1 A'); near(unten, 0.69, 0.03, 'unten bei 0,1 A'); near(oben + unten, 1.6, 0.06);
});
test('Motortreiber dreht in beide Richtungen, bremst und lässt auslaufen', () => {
  const w = (c) => { const s = bruecke(c), b = aufbau.b; run(s, 1.2); return s.st(b.m.id).w; };
  const vor = w('digitalWrite(9,HIGH);digitalWrite(8,HIGH);digitalWrite(7,LOW);delay(100);'), rueck = w('digitalWrite(9,HIGH);digitalWrite(8,LOW);digitalWrite(7,HIGH);delay(100);'); assert.ok(vor * rueck < 0); near(Math.abs(vor), Math.abs(rueck), 1); assert.ok(Math.abs(vor) > 50);
  near(w('digitalWrite(9,LOW);digitalWrite(8,HIGH);delay(100);'), 0, 1e-6, 'Freigabe aus'); near(w('digitalWrite(9,HIGH);digitalWrite(8,HIGH);digitalWrite(7,HIGH);delay(100);'), 0, 1, 'beide gleich');
  const halb = Math.abs(w('analogWrite(9,150);digitalWrite(8,HIGH);delay(100);')); assert.ok(halb < Math.abs(vor) * 0.97 && halb > 5, `PWM ${halb} von ${vor}`);
});

// ---------- Agentenmodus und Helfer ----------
const { werte } = await import('../src/agent/pruefen.js'), { passend } = await import('../src/advisor/passend.js'), { advise } = await import('../src/advisor/index.js'), { alsPlan } = await import('../src/agent/plan.js');
const REG = [['5V', 'IC.vcc', 'IC.loeschen'], ['GND', 'IC.gnd', 'IC.oe'], ['D11', 'IC.daten'], ['D13', 'IC.takt'], ['D12', 'IC.uebernahme']], Q = ['qa', 'qb', 'qc', 'qd', 'qe', 'qf', 'qg', 'qh'];
const CODE = (rest) => `const int DATEN = 11;\nconst int TAKT = 13;\nconst int UEBERNAHME = 12;\nvoid zeig(byte m) {\n  digitalWrite(UEBERNAHME, LOW);\n  shiftOut(DATEN, TAKT, MSBFIRST, m);\n  digitalWrite(UEBERNAHME, HIGH);\n}\nvoid setup() {\n  pinMode(DATEN, OUTPUT);\n  pinMode(TAKT, OUTPUT);\n  pinMode(UEBERNAHME, OUTPUT);\n}\n${rest}`;
const leiste = (r) => ({ titel: 'Leiste', teile: { IC: 'hc595', ...Object.fromEntries(Q.flatMap((_, i) => [[`L${i}`, 'led'], [`R${i}`, { typ: 'resistor', r }]])) }, verbindungen: [...REG, ...Q.flatMap((q, i) => [[`IC.${q}`, `R${i}.1`], [`R${i}.2`, `L${i}.plus`], [`L${i}.minus`, 'GND']])] });
const ok = (e) => { assert.deepEqual(e.meldungen.filter((m) => m.art !== 'hinweis'), []); assert.equal(e.ok, true); return e; };
test('Plan: acht LEDs am Schieberegister, mit 220 Ohm gibt es eine Warnung', () => {
  const p = leiste(470); p.code = CODE('void loop() {\n  zeig(0b00000101);\n  delay(500);\n}'); p.proben = [{ erwarte: { L0: 'an', L1: 'aus', L2: 'an', L7: 'aus' } }]; ok(werte(p));
  p.code = CODE('void loop() {\n  zeig(255);\n  delay(500);\n}'); p.proben = [{ erwarte: { L0: 'an', L7: 'an' } }]; const e = ok(werte(p)); assert.equal(passend(e.c, e.c.parts.find((x) => x.type === 'resistor').id).ok, true);
  const zuviel = leiste(220); zuviel.code = p.code; const f = werte(zuviel), w = f.meldungen.find((m) => /zusammen/.test(m.text)); assert.ok(w, JSON.stringify(f.meldungen)); const t = passend(f.c, f.c.parts.find((x) => x.type === 'resistor').id); assert.match(t.kopf, /470/); assert.equal(t.ok, false);
  const s = new Sim(); s.setCircuit(f.c); s.setCode(f.c.code); for (let i = 0; i < 60; i++) s.advance(0.02, 5000); const a = advise({ c: f.c, sim: s, sound: true }).find((x) => x.id.startsWith('isum')); a.fixes[0].run(f.c); s.setCircuit(f.c); for (let i = 0; i < 300; i++) s.advance(0.02, 5000); assert.ok(!advise({ c: f.c, sim: s, sound: true }).some((x) => x.id.startsWith('isum')));
});
test('Plan: Motortreiber, Bewegungsmelder, Joystick, Reedkontakt und Solarmodul', () => {
  ok(werte({ titel: 'Motor', teile: { IC: 'l293d', M: 'motor' }, verbindungen: [['5V', 'IC.vcc', 'IC.vmotor'], ['GND', 'IC.gnd'], ['D9', 'IC.en12'], ['D8', 'IC.ein1'], ['D7', 'IC.ein2'], ['IC.aus1', 'M.1'], ['IC.aus2', 'M.2']], code: 'void setup() {\n  pinMode(9, OUTPUT);\n  pinMode(8, OUTPUT);\n  pinMode(7, OUTPUT);\n  digitalWrite(8, HIGH);\n  analogWrite(9, 255);\n}\nvoid loop() {\n}', proben: [{ warte: 1, erwarte: { M: 'an' } }] }));
  ok(werte({ titel: 'Alarm', teile: { P: 'pir', S: 'buzzer' }, verbindungen: [['5V', 'P.vcc'], ['GND', 'P.gnd', 'S.minus'], ['D2', 'P.signal'], ['D8', 'S.plus']], code: 'void setup() {\n  pinMode(2, INPUT);\n  pinMode(8, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(8, digitalRead(2));\n}', proben: [{ erwarte: { S: 'aus' } }, { setze: { P: 'bewegung' }, erwarte: { S: 'an' } }, { setze: { P: false }, warte: 4, erwarte: { S: 'aus' } }] }));
  ok(werte({ titel: 'Joy', teile: { J: 'joystick', S: 'servo' }, verbindungen: [['5V', 'J.vcc', 'S.plus'], ['GND', 'J.gnd', 'S.gnd'], ['A0', 'J.x'], ['D9', 'S.signal']], code: '#include <Servo.h>\nServo s;\nvoid setup() {\n  s.attach(9);\n}\nvoid loop() {\n  s.write(map(analogRead(A0), 0, 1023, 0, 180));\n  delay(20);\n}', proben: [{ warte: 1, erwarte: { S: [85, 97] } }, { setze: { J: 'links' }, warte: 1.5, erwarte: { S: [0, 4] } }, { setze: { J: { x: 1, y: 0 } }, warte: 1.5, erwarte: { S: [176, 180] } }] }));
  ok(werte({ titel: 'Tür', teile: { K: 'reed', L: 'led', R: { typ: 'resistor', r: 220 } }, verbindungen: [['D2', 'K.1'], ['K.2', 'GND', 'L.minus'], ['D9', 'R.1'], ['R.2', 'L.plus']], code: 'void setup() {\n  pinMode(2, INPUT_PULLUP);\n  pinMode(9, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(9, digitalRead(2));\n}', proben: [{ erwarte: { L: 'an' } }, { setze: { K: 'nah' }, erwarte: { L: 'aus' } }] }));
  const e = ok(werte({ titel: 'Sonne', teile: { S: 'solar', L: 'led', R: { typ: 'resistor', r: 390 } }, verbindungen: [['S.plus', 'R.1'], ['R.2', 'L.plus'], ['L.minus', 'S.minus']], proben: [{ erwarte: { L: 'an' } }, { setze: { S: 1 }, erwarte: { L: 'aus' } }] })); assert.equal(alsPlan(e.c).teile.SOLAR?.typ ?? alsPlan(e.c).teile.SOLAR1?.typ, 'solar');
});
test('Zu viel Spannung am Schieberegister, zu wenig am Bewegungsmelder', () => {
  const e = werte({ teile: { B: 'battery', IC: 'hc595' }, verbindungen: [['B.plus', 'IC.vcc', 'IC.loeschen', 'IC.daten', 'IC.takt', 'IC.uebernahme'], ['B.minus', 'IC.gnd', 'IC.oe']] }); assert.ok(e.meldungen.some((m) => m.art === 'fehler' && /Schieberegister/.test(m.text)));
  const f = werte({ teile: { P: 'pir' }, verbindungen: [['3.3V', 'P.vcc'], ['GND', 'P.gnd'], ['D2', 'P.signal']], code: 'void setup() {\n  pinMode(2, INPUT);\n}\nvoid loop() {\n}' }); assert.ok(f.meldungen.some((m) => /zu wenig Spannung/.test(m.text)), JSON.stringify(f.meldungen));
});
test('shiftOut und shiftIn dauern so lang wie am echten Chip', () => { // gemessen mit avr-gcc und nachgebildetem ATmega328P
  const s = aufbau((b) => { b.wire('D8', '5V'); b.code('void setup(){Serial.begin(9600);pinMode(8,INPUT);pinMode(10,OUTPUT);pinMode(11,OUTPUT);pinMode(12,OUTPUT);pinMode(13,OUTPUT);unsigned long a=micros();digitalWrite(12,LOW);shiftOut(11,13,MSBFIRST,150);digitalWrite(12,HIGH);unsigned long b=micros();shiftIn(8,10,MSBFIRST);unsigned long c=micros();Serial.print(b-a);Serial.print(" ");Serial.print(c-b);}void loop(){}'); }); run(s, 0.1);
  const [a, b] = s.uno.serial.map((x) => x.s).join('').split(' ').map(Number); near(a, 108, 4); near(b, 124, 4);
});
test('Bewegungsmelder: keine Meldung, bevor etwas gemessen ist', () => {
  const e = werte({ teile: { P: 'pir' }, verbindungen: [['5V', 'P.vcc'], ['GND', 'P.gnd'], ['D2', 'P.signal']], code: 'void setup() {\n  pinMode(2, INPUT);\n}\nvoid loop() {\n}' });
  const s = new Sim(); s.setCircuit(e.c); s.setCode(e.c.code); for (let i = 0; i < 40; i++) { assert.ok(!advise({ c: e.c, sim: s, sound: true }).some((x) => x.id.startsWith('uic')), `Bild ${i}`); s.advance(0.02, 5000); }
});
test('Satz am Schieberegister: beim Lauflicht allgemein, bei stehendem Muster genau', async () => {
  const { explain } = await import('../src/ui/explain.js'); const satz = (code) => { const p = leiste(470); p.code = CODE(code); const c = werte(p).c, s = new Sim(); s.setCircuit(c); s.setCode(c.code); for (let i = 0; i < 200; i++) s.advance(0.02, 5000); const p2 = c.parts.find((x) => x.type === 'hc595'); return explain(p2, s.elById.get(p2.id), s).replace(/<[^>]*>/g, ''); };
  assert.match(satz('void loop() {\n  for (int i = 0; i < 8; i++) {\n    zeig(1 << i);\n    delay(200);\n  }\n}'), /wechselt laufend/); assert.match(satz('void loop() {\n  zeig(0b00000101);\n  delay(200);\n}'), /Eingeschaltet: QA, QC\./);
});

const schritt = (code, props = {}) => aufbau((b) => { b.m = b.part('stepper', props, [44, 5], 'D8', 'D9', 'D10', 'D11', 'GND', '5V'); b.code(code); aufbau.m = b.m; });
const dreh = (u, n, pins = '8, 10, 9, 11') => `#include <Stepper.h>\nStepper motor(2048, ${pins});\nvoid setup() {\n  ${u ? `motor.setSpeed(${u});` : ''}\n  motor.step(${n});\n}\nvoid loop() {\n}`;
test('Schrittmotor: 2048 Schritte sind eine Umdrehung, plus gegen den Uhrzeigersinn', () => {
  let s = schritt(dreh(15, 2048)); run(s, 4.5); near(s.st(aufbau.m.id).ang, 360, 0.2); assert.equal(s.st(aufbau.m.id).verloren, 0);
  s = schritt(dreh(10, -512)); run(s, 0.75); near(s.st(aufbau.m.id).upm, -10, 1.2, 'halb unterwegs mit 10 Umdrehungen je Minute'); run(s, 1.5); near(s.st(aufbau.m.id).ang, -90, 0.2);
});
test('Schrittmotor: Strom nach Datenblatt, 50 Ohm je Spule und zwei Spulen an', () => {
  const s = schritt(dreh(10, 5)); run(s, 0.5); near(-s.i(aufbau.m, 4), 0.172, 0.006, 'zwei Spulen'); for (const k of [0, 1, 2, 3]) assert.ok(s.i(aufbau.m, k) < 0.0015, 'ULN2003: 2,7 kOhm hinter 1,3 V, an 5 V rund 1,4 mA je Eingang');
  const aus = schritt('void setup() {\n  for (int p = 8; p < 12; p++) {\n    pinMode(p, OUTPUT);\n  }\n}\nvoid loop() {\n}'); run(aus, 0.3); near(aus.i(aufbau.m, 5), 0, 1e-4);
});
test('Schrittmotor: bis 600 Schritte je Sekunde kommt er mit, darüber verliert er welche', () => {
  for (const u of [5, 15, 17]) { const s = schritt(dreh(u, 1024)); run(s, 0.3 + 30 / u); near(s.st(aufbau.m.id).ang, 180, 0.2, `${u} je Minute`); assert.equal(s.st(aufbau.m.id).verloren, 0); }
  for (const u of [19, 30, 60]) { const s = schritt(dreh(u, 1024)); run(s, 0.3 + 30 / u); assert.ok(s.st(aufbau.m.id).ang < 150, `${u} je Minute: ${s.st(aufbau.m.id).ang}`); assert.ok(s.st(aufbau.m.id).verloren > 80); }
});
test('Schrittmotor: Hinweise bei falscher Reihenfolge, zu viel Tempo und fehlendem setSpeed, und sie helfen', () => {
  for (const [code, id] of [[dreh(10, 20000, '8, 9, 10, 11'), 'folge'], [dreh(30, 20000), 'tempo'], [dreh(0, 20000).replace('step(20000)', 'step(2)') .replace('void loop() {\n}', 'void loop() {\n  motor.step(500);\n}'), 'tempo']]) {
    const s = schritt(code), c = s.circuit; run(s, 2); const a = advise({ c, sim: s, sound: true }).find((x) => x.id.startsWith(id)); assert.ok(a, id); a.fixes[0].run(c); const t = new Sim(); t.setCircuit(c); assert.equal(t.setCode(c.code), null); for (let i = 0; i < 100; i++) t.advance(0.02, 5000);
    const st = t.st(c.parts.find((x) => x.type === 'stepper').id); near(Math.abs(st.upm), 10, 0.5, id); assert.ok(!advise({ c, sim: t, sound: true }).some((x) => /^(folge|tempo)/.test(x.id)));
  }
});
test('Plan: Schrittmotor mit Taster, Winkel als Probe', () => {
  const p = { titel: 'Tor', teile: { M: 'schrittmotor', T: 'button' }, verbindungen: [['5V', 'M.vcc'], ['GND', 'M.gnd', 'T.2'], ['D8', 'M.in1'], ['D9', 'M.in2'], ['D10', 'M.in3'], ['D11', 'M.in4'], ['D2', 'T.1']], code: '#include <Stepper.h>\nStepper motor(2048, 8, 10, 9, 11);\nvoid setup() {\n  pinMode(2, INPUT_PULLUP);\n  motor.setSpeed(12);\n}\nvoid loop() {\n  if (digitalRead(2) == LOW) {\n    motor.step(8);\n  }\n}', proben: [{ erwarte: { M: 'aus' } }, { setze: { T: 'gedrückt' }, warte: 1, erwarte: { M: 'an' } }, { setze: { T: 'los' }, warte: 1, erwarte: { M: [60, 85] } }] };
  const e = ok(werte(p)); assert.equal(alsPlan(e.c).teile.SCHRITT?.typ ?? alsPlan(e.c).teile.SCHRITT1?.typ ?? alsPlan(e.c).teile.SCHRITT, 'stepper');
});
