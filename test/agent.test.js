import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PROJECTS } from '../src/projects/index.js';
import { lies, baue, alsPlan, schritte, anschluesse, TYPEN, zahl } from '../src/agent/plan.js';
import { vergleiche } from '../src/agent/legen.js';
import { werte, bericht } from '../src/agent/pruefen.js';
import { anleitung, BEISPIEL } from '../src/agent/anleitung.js';
import { SHAPE } from '../src/core/terminals.js';
import { clashes, sanitize } from '../src/core/edit.js';
import { CATALOG } from '../src/parts/catalog.js';

const netze = (p) => p.verbindungen.map((n) => n.length).sort().join();
const fehler = (e) => e.meldungen.filter((m) => m.art !== 'hinweis');
for (const p of PROJECTS) test(`Als Plan ausgeben und neu legen: ${p.title}`, () => {
  const c = p.make().c, plan = alsPlan(c, p.title), l = lies(JSON.stringify(plan)); assert.deepEqual(l.meldungen.filter((m) => m.art === 'fehler'), []); const b = baue(l.plan); assert.ok(b.ok, b.meldung?.text);
  assert.equal(vergleiche(l.plan, b.c), null); assert.ok(!clashes(b.c, [...b.c.parts, ...b.c.wires].map((o) => o.id)), 'Loch doppelt belegt');
  const z = alsPlan(b.c); assert.equal(netze(z), netze(plan), 'dieselben Verbindungen'); assert.equal(Object.keys(z.teile).length, Object.keys(plan.teile).length);
  assert.deepEqual(fehler(werte(plan)), []); const s = sanitize(JSON.parse(JSON.stringify(b.c))); assert.equal(s.parts.length, b.c.parts.length); assert.equal(s.wires.length, b.c.wires.length);
  const da = schritte(l.plan, b); assert.equal(da.length, b.c.parts.length + b.c.wires.length); assert.ok(da.every((x) => x.why));
});
test('Jeder Anschluss jedes Bauteils hat einen Namen', () => {
  for (const t of TYPEN) { const s = SHAPE[t], n = s.pins?.length ?? s.def?.length ?? 2; assert.equal(anschluesse(t, {}).length, n, t); const alle = anschluesse(t, {}).flat(); assert.equal(new Set(alle).size, alle.length, `${t}: doppelter Name`); }
});
test('Anleitung für KI ist auf dem Stand des Katalogs', () => {
  assert.equal(readFileSync(new URL('../public/agent.md', import.meta.url), 'utf8'), anleitung(), 'Lass „npm run anleitung“ laufen.'); for (const t of TYPEN) assert.ok(anleitung().includes(`| ${t} | ${CATALOG[t].name}`), t); assert.doesNotMatch(anleitung(), /[–—]/);
});
test('Das Beispiel aus der Anleitung funktioniert', () => { const e = werte(BEISPIEL); assert.equal(e.ok, true); assert.ok(e.proben.every((p) => p.ok)); assert.ok(bericht(e).lage.LED1.plus); assert.equal(bericht(e).c, undefined); });
test('Pläne im Codeblock und mit englischen Namen werden verstanden', () => {
  const e = werte('Gern!\n```json\n{"parts":{"L":{"type":"led","color":"red"},"R":{"type":"resistor","value":"220"}},"connections":[["9","R.1"],["R.2","L.anode"],["L.cathode","GND"]],"code":"void setup(){pinMode(9,OUTPUT);digitalWrite(9,HIGH);}\\nvoid loop(){}","tests":[{"expect":{"L":"on"}}]}\n```\nViel Spaß!'); assert.equal(e.ok, true, JSON.stringify(e.meldungen));
  for (const [s, v] of [['4k7', 4700], ['4,7k', 4700], ['100nF', 1e-7], ['220 Ω', 220], ['1M', 1e6]]) assert.ok(Math.abs(zahl(s) - v) < v * 1e-9, s);
});
const LED = { L: 'led', R: { typ: 'resistor', r: 220 } }, AN = 'void setup(){pinMode(9,OUTPUT);digitalWrite(9,HIGH);}\nvoid loop(){}';
test('Fehler im Plan werden klar benannt', () => {
  const f = (plan, code) => { const e = werte(plan); assert.equal(e.ok, false); assert.ok(e.meldungen.some((m) => m.code === code), `${code}: ${JSON.stringify(e.meldungen)}`); };
  f('das ist kein Plan', 'json'); f({}, 'form'); f({ teile: { L: 'ledd' }, verbindungen: [] }, 'unbekanntes-teil'); f({ teile: LED, verbindungen: [['D9', 'L.oben']] }, 'anschluss'); f({ teile: LED, verbindungen: [['D9', 'X.1']] }, 'unbekanntes-ende');
  f({ teile: { L: 'led', R: { typ: 'resistor', r: 250 } }, verbindungen: [] }, 'wert'); f({ teile: { ...LED, S: 'button' }, verbindungen: [['D9', 'R.1'], ['R.2', 'L.plus'], ['L.minus', 'GND']] }, 'lose'); f({ teile: { B: 'battery' }, verbindungen: [['B.plus', 'B.minus']] }, 'kurzschluss'); f({ teile: LED, verbindungen: [['5V', 'R.1', 'GND'], ['R.2', 'L.plus'], ['L.minus', 'GND']] }, 'kurzschluss');
  f({ teile: { L: 'led' }, verbindungen: [['D9', 'L.plus'], ['L.minus', 'GND']], code: AN }, 'rled'); f({ teile: LED, verbindungen: [['D9', 'R.1'], ['R.2', 'L.minus'], ['L.plus', 'GND']], code: AN }, 'pol'); f({ teile: LED, verbindungen: [['D9', 'R.1'], ['R.2', 'L.plus'], ['L.minus', 'GND']], code: 'void setup(){pinMode(9 OUTPUT);}' }, 'code');
  f({ teile: LED, verbindungen: [['D9', 'R.1'], ['R.2', 'L.plus'], ['L.minus', 'GND']], code: AN, proben: [{ erwarte: { L: 'aus' } }] }, 'probe');
});
test('Reihen sitzen von links nach rechts, auch bei großen Plänen', () => {
  const n = 8, T = {}, V = [], id = [...Array(n).keys()]; for (const i of id) { T[`L${i}`] = 'led'; T[`R${i}`] = { typ: 'resistor', r: 220 }; V.push([`D${i + 2}`, `R${i}.1`], [`R${i}.2`, `L${i}.plus`], [`L${i}.minus`, 'GND']); } for (const i of [0, 1, 2]) { T[`T${i}`] = 'button'; V.push([`T${i}.1`, `D${i + 10}`], [`T${i}.2`, 'GND']); }
  const l = lies({ teile: T, verbindungen: V, reihen: [id.map((i) => `L${i}`), ['T0', 'T1', 'T2']], code: 'void setup(){for(int i=2;i<10;i++)pinMode(i,OUTPUT);for(int i=10;i<13;i++)pinMode(i,INPUT_PULLUP);}\nvoid loop(){}' }); assert.deepEqual(l.meldungen, []); const b = baue(l.plan); assert.ok(b.ok, b.meldung?.text); const x = id.map((i) => l.plan.teile.find((t) => t.name === `L${i}`).o.ends[0][0]); assert.deepEqual(x, [...x].sort((p, q) => p - q));
});
test('Fremde Pläne können nichts einschleusen und halten nichts an', () => {
  const X = '<img src=x onerror=alert(1)>';
  for (const p of [{ teile: { [X]: 'led' }, verbindungen: [] }, { teile: { L: { typ: X } }, verbindungen: [] }, { teile: { L: { typ: 'led', color: X, [X]: 1 } }, verbindungen: [[X, `L.${X}`]] }, { titel: X, teile: { __proto__: { typ: 'led' }, constructor: 'led', toString: 'led' }, verbindungen: [['constructor.plus', 'D9']] }, { teile: LED, verbindungen: [['D9', 'R.1'], ['R.2', 'L.plus'], ['L.minus', 'GND']], code: AN, proben: [{ was: X, setze: { [X]: 1, L: { color: X } }, erwarte: { [X]: X, L: X } }] }]) assert.doesNotMatch(JSON.stringify(bericht(werte(p))), /<img/);
  const e = werte({ titel: X, teile: { L: { typ: 'led', warum: X }, R: 'resistor' }, verbindungen: [{ an: ['D9', 'R.1'], warum: X }, ['R.2', 'L.plus'], ['L.minus', 'GND']], code: AN }); assert.doesNotMatch(JSON.stringify([e.titel, e.steps]), /<img/);
  for (const p of [null, 5, [], { teile: 5, verbindungen: 5 }, { teile: { A: null }, verbindungen: [null, 5, {}, [null, null]] }, { teile: LED, verbindungen: [['D9', 'R.1'], ['R.2', 'L.plus'], ['L.minus', 'GND']], code: 7, proben: [null, 5, { setze: 3, erwarte: null, warte: 'x' }], reihen: [5, ['L', 'L'], null] }]) assert.equal(typeof werte(p).ok, 'boolean');
  const t0 = performance.now(); werte({ teile: LED, verbindungen: [['D9', 'R.1'], ['R.2', 'L.plus'], ['L.minus', 'GND']], code: 'void setup(){while(1);}\nvoid loop(){}' }); assert.ok(performance.now() - t0 < 5000);
});
