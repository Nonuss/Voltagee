import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { Builder } from '../src/core/build.js';
import { advise } from '../src/advisor/index.js';
import { Ruhe, Satz } from '../src/ui/ruhe.js';
import { richten, umpolen, verkehrt } from '../src/advisor/richtung.js';
import { Kit } from '../src/advisor/kit.js';
import { sanitize } from '../src/core/edit.js';
import { PROJECTS } from '../src/projects/index.js';
import { emptyCircuit } from '../src/core/build.js';

const mk = (f, code = 'void setup(){}void loop(){}') => { const b = new Builder(); b.board(); b.uno(1, 23); b.wire('GND', '-u11'); f(b); b.code(code); return b.c; };
const blink = (p, t) => `void setup(){pinMode(${p},OUTPUT);}void loop(){digitalWrite(${p},HIGH);delay(${t});digitalWrite(${p},LOW);delay(${t});}`;
const led = (b, r) => { b.part('resistor', { r }, 'b14', 'b10'); b.part('led', {}, 'c14', 'c15'); b.wire('D13', 'a10'); b.wire('a15', '-u13'); };
const FAELLE = {
  'LED mit 82 Ω, schnell': [mk((b) => led(b, 82), blink(13, 500)), /27 mA/], 'LED mit 82 Ω, alle 5 s': [mk((b) => led(b, 82), blink(13, 5000)), /27 mA/],
  'Elko verkehrt am Pin': [mk((b) => { b.part('resistor', { r: 220 }, 'b14', 'b10'); b.part('elko', { c: 1e-4 }, 'c15', 'c14'); b.wire('D13', 'a10'); b.wire('a15', '-u13'); }, blink(13, 700)), /verpolt/],
  Summer: [mk((b) => { b.part('buzzer', {}, 'c14', 'c17'); b.wire('D8', 'a14'); b.wire('a17', '-u13'); }, blink(8, 500)), /Ton/],
};
for (const [n, [c, re]] of Object.entries(FAELLE)) test(`Meldung bleibt stehen: ${n}`, () => {
  const sim = new Sim(), r = new Ruhe(); sim.setWindow(1); sim.setCircuit(c); sim.setCode(c.code); let last = '', wechsel = 0;
  for (let i = 0; i < 1500; i++) { sim.advance(0.02, 5000); if (i % 20 !== 10) continue; const s = r.liste(advise({ c, sim, sound: false }), i * 0.02, 1).map((x) => x.title).join('|'); if (s !== last) { wechsel++; last = s; } }
  assert.match(last, re); assert.ok(wechsel <= (n.startsWith('Elko') ? 3 : 2), `${wechsel} Wechsel`);
});
test('Nach einem Eingriff gilt sofort die neue Liste', () => { const r = new Ruhe(), a = [{ id: 'a', level: 'fehler', title: 'A', text: '' }]; r.liste(a, 0, 1); assert.equal(r.liste([], 0.5, 1).length, 1); assert.equal(r.liste([], 0.6, 2).length, 0); });
test('Behobenes verschwindet auch ohne Eingriff, nur später', () => { const r = new Ruhe(); r.liste([{ id: 'a', level: 'fehler', title: 'A', text: '' }], 0, 1); assert.equal(r.liste([], 8, 1).length, 1); assert.equal(r.liste([], 10, 1).length, 0); });
test('Satz zu einem blinkenden Teil flackert nicht', () => { const s = new Satz(); let last = '', n = 0, z; for (let t = 0; t < 20; t += 0.1) { const an = t % 1 < 0.5; z = s.zeige('x', an ? 'leuchtet' : 'dunkel', an, t); const y = z.text + z.blinkt; if (y !== last) { n++; last = y; } } assert.ok(n <= 5, n); assert.deepEqual(z, { text: 'leuchtet', blinkt: true }); });

const nets = (c, p) => { const k = new Kit(c); return verkehrt(k, p); }, L = (c) => c.parts.find((p) => p.type === 'led');
test('Verkehrte LEDs werden gedreht', () => {
  const F = {
    'zwischen Pin und GND': (b) => { b.part('led', {}, 'c15', 'c14'); b.part('resistor', {}, 'b14', 'b10'); b.wire('D13', 'a10'); b.wire('a15', '-u13'); },
    'Widerstand an der GND-Seite': (b) => { b.part('led', {}, 'c15', 'c14'); b.wire('D13', 'a14'); b.part('resistor', {}, 'b15', 'b19'); b.wire('a19', '-u15'); },
    'nur GND angeschlossen': (b) => { b.part('led', {}, 'c15', 'c14'); b.wire('a15', '-u13'); }, 'nur der Pin angeschlossen': (b) => { b.part('led', {}, 'c15', 'c14'); b.wire('a14', 'D9'); },
    'zwischen 5 V und Pin': (b) => { b.part('led', {}, 'c15', 'c14'); b.part('resistor', {}, 'b14', 'b10'); b.wire('5V', 'a10'); b.wire('a15', 'D9'); },
  };
  for (const [n, f] of Object.entries(F)) { const c = mk(f), p = L(c); assert.equal(richten(c).length, 1, n); assert.equal(nets(c, p), false, n); assert.equal(richten(c).length, 0, `${n}: zweimal gedreht`); }
});
test('Zwei verkehrte LEDs in Reihe', () => { const c = mk((b) => { b.part('led', {}, 'c15', 'c14'); b.part('led', {}, 'd16', 'd15'); b.part('resistor', {}, 'b14', 'b10'); b.wire('5V', 'a10'); b.wire('a16', '-u14'); }); assert.equal(richten(c).length, 2); assert.equal(richten(c).length, 0); });
test('Unklare Fälle bleiben unberührt', () => {
  for (const f of [(b) => b.part('led', {}, 'c15', 'c14'), (b) => { b.part('led', {}, 'c15', 'c14'); b.wire('D8', 'a15'); b.wire('D9', 'a14'); }]) assert.equal(richten(mk(f)).length, 0);
  const b = new Builder(); b.board(); b.part('ac', {}, [-13, 4], 'e5', 'e15'); b.part('resistor', {}, 'b5', 'b10'); b.part('led', {}, 'c15', 'c10'); b.part('led', {}, 'd10', 'd15'); assert.equal(richten(b.c).length, 0, 'an Wechselspannung');
});
test('Von Hand umgepolt bleibt umgepolt, auch im geteilten Link', () => {
  const c = mk((b) => led(b, 220)), p = L(c); umpolen(c, p); assert.equal(p.fest, true); assert.equal(richten(c).length, 0); const d = sanitize(JSON.parse(JSON.stringify(c))); assert.equal(L(d).fest, true); assert.equal(richten(d).length, 0);
  umpolen(c, p); assert.equal(p.fest, undefined);
});
test('In keinem Projekt wird beim Bauen etwas falsch gedreht', () => {
  for (const q of PROJECTS) { const { c, steps } = q.make(), d = emptyCircuit(); for (const s of steps) { const o = [...c.parts, ...c.wires].find((x) => x.id === s.id); (Array.isArray(o.a) ? d.wires : d.parts).push(structuredClone(o)); assert.equal(richten(d).length, 0, `${q.id}: ${s.why}`); } }
});
