import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { PROJECTS } from '../src/projects/index.js';

const lade = (code, id = 'blinklicht') => { const c = PROJECTS.find((p) => p.id === id).make().c, sim = new Sim(); sim.setCircuit(c); sim.uno.schritt = true; assert.equal(sim.setCode(code ?? c.code), null); return { sim, c, u: sim.uno }; };
const bisStopp = (sim) => { for (let i = 0; i < 3000 && !sim.uno.stop; i++) sim.advance(0.005, 2000); assert.ok(sim.uno.stop, 'hält an'); return sim.uno.stop; };
test('Schrittlauf hält an jeder Zeile und erzählt, was passiert ist', () => {
  const { sim, u, c } = lade(`int n = 3;
void setup() {
  pinMode(13, OUTPUT);
}
void loop() {
  n = n + 1;
  if (n > 4) {
    digitalWrite(13, HIGH);
  }
  delay(200);
}`), led = c.parts.find((p) => p.type === 'led');
  assert.equal(bisStopp(sim).line, 3); assert.deepEqual(u.stop.vars, [['n', '3']]); u.weiter();
  const s2 = bisStopp(sim); assert.equal(s2.line, 6); assert.deepEqual(s2.tat, [['Pin 13', 'ist jetzt ein Ausgang']]); u.weiter();
  assert.equal(bisStopp(sim).line, 7); assert.deepEqual(u.stop.vars, [['n', '4']]); u.weiter();
  const s4 = bisStopp(sim); assert.equal(s4.line, 10); assert.deepEqual(s4.tat, [['n > 4', 'stimmt nicht']]); u.weiter();
  assert.equal(bisStopp(sim).line, 6); assert.deepEqual(u.stop.tat, [['Gewartet', '200 ms']]); u.weiter(); assert.equal(bisStopp(sim).line, 7); u.weiter(); assert.equal(bisStopp(sim).line, 8); u.weiter();
  assert.deepEqual(bisStopp(sim).tat, [['Pin 13', 'an, 5 V']]); sim.advance(0.1, 2000); assert.ok(sim.elById.get(led.id).mean[0] > 5e-3, 'die Schaltung läuft im Halt weiter');
});
test('Die Uhr des Programms steht, solange es angehalten ist', () => {
  const { sim, u } = lade('unsigned long a, b;\nvoid setup() {\n  a = millis();\n  b = millis();\n  a = b;\n}\nvoid loop() {}'); bisStopp(sim); sim.advance(2, 5000); u.weiter(); bisStopp(sim); sim.advance(3, 5000); u.weiter(); bisStopp(sim); u.weiter(); const v = Object.fromEntries(bisStoppOderEnde(sim) || []); void v; assert.ok(u.millis() < 50, u.millis());
});
const bisStoppOderEnde = (sim) => { for (let i = 0; i < 20 && !sim.uno.stop; i++) sim.advance(0.001, 2000); return sim.uno.stop?.vars; };
test('Felder, Texte und örtliche Variablen werden gezeigt', () => {
  const { sim, u } = lade('int f[] = {1, 2, 3};\nString s = "Hallo";\nvoid tu(int x) {\n  bool y = x > 1;\n  x = y;\n}\nvoid setup() {\n  tu(5);\n}\nvoid loop() {}');
  bisStopp(sim); u.weiter(); bisStopp(sim); assert.deepEqual(u.stop.vars, [['f', '1, 2, 3'], ['s', '"Hallo"'], ['x', '5']]); u.weiter(); assert.deepEqual(bisStopp(sim).vars.at(-1), ['y', 'true']);
});
test('Alle Projekte laufen im Schrittlauf gleich wie sonst', () => {
  for (const p of PROJECTS) { const c = p.make().c; if (!c.code) continue; const { sim, u } = lade(c.code, p.id); for (let i = 0; i < 150; i++) { sim.advance(0.002, 2000); assert.equal(u.halted, null, p.id); u.weiter(); } }
});
