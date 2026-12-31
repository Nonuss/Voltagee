import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { Builder, emptyCircuit, DEFAULT_CODE } from '../src/core/build.js';
import { autoPlace } from '../src/core/place.js';
import { advise } from '../src/advisor/index.js';
import { CATALOG } from '../src/parts/catalog.js';
import { raetsel } from '../src/raetsel/index.js';
import { Ruhe } from '../src/ui/ruhe.js';
import { clashes, ends, isWire } from '../src/core/edit.js';

// Wendet so lange den ersten Vorschlag an, bis nichts mehr zu bemängeln ist
export function solve(c, { max = 9, log = [] } = {}) {
  const sim = new Sim(); let err;
  const run = (t) => { sim.setCircuit(c); err = sim.setCode(c.code || DEFAULT_CODE); for (let x = 0; x < t; x += 0.05) sim.advance(0.05, 5000); assert.ok(!sim.failed, 'Simulation gescheitert'); };
  for (let i = 0; i < max; i++) {
    run(1.2); const all = advise({ c, sim, codeError: err, sound: true }), bad = all.filter((x) => x.level === 'fehler' || x.level === 'warnung'); if (!bad.length) return { sim, all, log };
    const a = bad.find((x) => x.fixes.some((f) => f.run)); if (!a) { log.push(`offen: ${bad.map((x) => x.title)}`); return { sim, all, log, stuck: true }; }
    log.push(a.title); const f = a.fixes.find((x) => x.run); f.run(c); for (const id of f.heal || []) sim.states.delete(id); assert.ok(!clashes(c, [...c.parts, ...c.wires].filter((o) => isWire(o) || !['board', 'uno'].includes(o.type)).map((o) => o.id)), `Doppelt belegtes Loch nach: ${a.title}`); void ends;
  }
  return { sim, all: advise({ c, sim, codeError: err }), log, stuck: true };
}
const bare = (src) => { const c = emptyCircuit(); c.code = DEFAULT_CODE; autoPlace(c, 'board'); autoPlace(c, src); return c; };
for (const type of ['led', 'rgb', 'buzzer', 'piezo', 'motor', 'relay', 'lamp', 'servo', 'button', 'slide', 'pot', 'ldr', 'ntc', 'tmp36', 'sonar', 'lcd', 'seg7', 'elko', 'npn', 'mosfet', 'resistor', 'reed', 'pir', 'joystick', 'hc595', 'l293d', 'stepper']) test(`Helfer am Arduino: ${CATALOG[type].name}`, () => {
  const c = bare('uno'), p = autoPlace(c, type), r = solve(c); assert.ok(!r.stuck, r.log.join(' > ')); const { sim } = r, e = sim.elById.get(p.id); let pk = 0; for (let i = 0; i < 120; i++) { sim.advance(0.05, 5000); pk = Math.max(pk, ...e.mean.map(Math.abs)); }
  if (['led', 'lamp', 'motor', 'relay', 'buzzer'].includes(type)) assert.ok(pk > 0.004, `kein Strom: ${pk}`); if (type === 'led') assert.ok(pk < 0.021 && pk > 0.009, pk); if (type === 'npn' || type === 'mosfet') assert.ok(pk > 0.005, pk);
});
for (const type of ['led', 'motor', 'lamp', 'buzzer', 'relay', 'ne555', 'elko', 'reed']) test(`Helfer an der Batterie: ${CATALOG[type].name}`, () => { const c = bare('battery'); if (type === 'lamp') c.parts.find((q) => q.type === 'battery').props = { v: 6, ri: 0.6 }; autoPlace(c, type); const r = solve(c); assert.ok(!r.stuck, r.log.join(' > ') + JSON.stringify(r.all.map((x) => x.title))); });
test('Nur eine LED auf dem Tisch', () => { const c = emptyCircuit(); c.code = DEFAULT_CODE; autoPlace(c, 'led'); const r = solve(c); assert.ok(!r.stuck, r.log.join(' > ')); });
test('LED ohne Widerstand, verpolt, ohne GND', () => {
  const mk = (f) => { const b = new Builder(); b.board(); b.uno(); f(b); b.code('void setup(){pinMode(13,OUTPUT);}void loop(){digitalWrite(13,HIGH);}'); return solve(b.c); };
  let r = mk((b) => { b.part('led', {}, 'c10', 'c11'); b.wire('D13', 'a10'); b.wire('GND2', '-o3'); b.wire('-o9', 'a11'); }); assert.ok(!r.stuck); assert.match(r.log[0], /Vorwiderstand/);
  r = mk((b) => { b.part('led', {}, 'c11', 'c10'); b.part('resistor', { r: 220 }, 'b10', 'b6'); b.wire('D13', 'a6'); b.wire('GND2', '-o3'); b.wire('-o9', 'a11'); }); assert.ok(!r.stuck, r.log.join()); 
  r = mk((b) => { b.part('led', {}, 'c10', 'c11'); b.part('resistor', { r: 220 }, 'b11', 'b15'); b.wire('D13', 'a10'); b.wire('a15', '-u5'); }); assert.ok(!r.stuck, r.log.join()); assert.match(r.log[0], /GND fehlt/);
  r = mk((b) => { b.part('led', {}, 'c10', 'a10'); b.wire('D13', 'b10'); }); assert.match(r.log[0], /selben Reihe/);
});
test('Kurzschluss wird gefunden und behoben', () => { const b = new Builder(); b.board(); b.uno(); b.wire('5V', '+o3'); b.wire('GND2', '-o3'); b.wire('+o8', '-o8'); b.code(DEFAULT_CODE); const r = solve(b.c); assert.match(r.log[0], /Kurzschluss/); assert.equal(b.c.wires.length, 2); });
test('Taster ohne Ruhepegel', () => { const b = new Builder(); b.board(); b.uno(); b.part('button', {}, 'f5'); b.wire('D2', 'j5'); b.wire('GND2', '-o3'); b.wire('-o7', 'j7'); b.code('void setup(){pinMode(2,INPUT);Serial.begin(9600);}void loop(){Serial.println(digitalRead(2));delay(50);}'); const r = solve(b.c); assert.match(r.log[0], /Ruhezustand/); assert.match(b.c.code, /INPUT_PULLUP/); assert.ok(!r.stuck); });
test('Ideen lassen sich alle einbauen und laufen', () => {
  for (const s of ['uno', 'battery']) { const queue = [[bare(s), 0, s]], seen = new Set(); let n = 0; while (queue.length && n < 40) { const [c, depth, path] = queue.shift(), r = solve(c); assert.ok(!r.stuck, `${path}: ${r.log.join(' > ')}`); n++; if (depth > 1) continue; r.all.forEach((a, i) => a.fixes.filter((f) => f.run).forEach((f) => { const t = `${path}>${a.id}`; if (seen.has(t)) return; seen.add(t); const cc = structuredClone(c); advise({ c: cc, sim: r.sim }); f.run(cc); queue.push([cc, depth + 1, t]); void i; })); } }
});
test('Display ohne Start oder mit falscher Adresse: Kästchen wie in echt und ein passender Hinweis', async () => {
  const { PROJECTS } = await import('../src/projects/index.js'), { Sim } = await import('../src/core/sim.js'), { advise } = await import('../src/advisor/index.js');
  const lauf = (f) => { const c = PROJECTS.find((p) => p.id === 'thermometer').make().c, sim = new Sim(); c.code = f(c.code); sim.setCircuit(c); assert.equal(sim.setCode(c.code), null); for (let i = 0; i < 100; i++) sim.advance(0.02, 5000); const e = sim.els.find((x) => x.part.type === 'lcd'); return { b: e.st.bild, a: advise({ c, sim, codeError: null }).map((x) => x.id) }; };
  let r = lauf((c) => c); assert.ok(r.b.start && r.b.hell && !r.a.some((x) => x.startsWith('lcd')));
  r = lauf((c) => c.replace(/lcd\.init\(\);/, '')); assert.equal(r.b.zeilen[0], '\u2588'.repeat(16)); assert.ok(r.b.hell && r.a.includes('lcdstart'));
  r = lauf((c) => c.replace('0x27', '0x3F')); assert.equal(r.b.zeilen[0], '\u2588'.repeat(16)); assert.ok(r.a.includes('lcdadr'));
});

const lage = (c) => { const sim = new Sim(); sim.setCircuit(c); const err = sim.setCode(c.code || DEFAULT_CODE); for (let t = 0; t < 1.5; t += 0.05) sim.advance(0.05, 5000); return advise({ c, sim, codeError: err, sound: true }); };
test('Zwei LEDs an einer Schiene ohne GND: der Weg verkehrt durch die andere LED zählt nicht als Rückweg', () => {
  const r = raetsel('schiene'), c = r.make(true).c, a = lage(c); assert.equal(a[0].title, 'Der Rückweg zu GND fehlt'); assert.ok(a[0].fehlt);
  const s = solve(c); assert.ok(!s.stuck, s.log.join(' > ')); assert.equal(s.log.length, 1); for (const l of c.parts.filter((p) => p.type === 'led')) assert.ok(Math.abs(s.sim.elById.get(l.id).mean[0]) > 5e-3, 'LED bleibt dunkel');
  assert.ok(!lage(r.make(false).c).some((x) => x.level === 'fehler'));
});
test('LED zwischen zwei Pins ist erlaubt', () => {
  const b = new Builder(); b.board(); b.uno(); b.part('led', { color: 'rot' }, 'c10', 'c11'); b.part('resistor', { r: 220 }, 'b6', 'b10'); b.wire('D9', 'a6'); b.wire('D8', 'a11'); b.code('void setup(){pinMode(8,OUTPUT);pinMode(9,OUTPUT);digitalWrite(9,HIGH);}void loop(){}');
  assert.ok(!lage(b.c).some((x) => x.level === 'fehler'), lage(b.c).map((x) => x.title).join());
});
test('Servo mit eigener Batterie: gemeinsames GND statt „Kabel entfernen“', () => {
  const c = raetsel('zwei-welten').make(true).c, a = lage(c); assert.match(a[0].title, /gemeinsames GND/); assert.match(a[0].text, /der Servo/); assert.ok(!a.some((x) => /Kabelende/.test(x.title)));
  const s = solve(c); assert.ok(!s.stuck, s.log.join(' > ')); assert.equal(s.log.length, 1);
});
test('Was falsch ist, steht vor dem, was nur fehlt', () => {
  const l = new Ruhe().liste([{ id: 'a', level: 'fehler', title: 'fehlt', text: '', fehlt: true }, { id: 'b', level: 'warnung', title: 'w', text: '' }, { id: 'c', level: 'fehler', title: 'falsch', text: '' }], 0, 0); assert.deepEqual(l.map((x) => x.id), ['c', 'a', 'b']);
});
