import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { Builder } from '../src/core/build.js';
import { passend, vorR } from '../src/advisor/passend.js';
import { advise, wertFuer } from '../src/advisor/index.js';
import { PROJECTS } from '../src/projects/index.js';
import { LED } from '../src/core/elements.js';

const AN = 'void setup(){pinMode(9,OUTPUT);digitalWrite(9,HIGH);}void loop(){}';
const lauf = (c, t = 1) => { const s = new Sim(); s.setCircuit(c); s.setCode(c.code || ''); for (let x = 0; x < t; x += 0.05) s.advance(0.05, 5000); return s; };
const arduino = (color, r) => { const b = new Builder(); b.board(); b.uno(); b.wire('D9', 'a5'); b.part('resistor', { r }, 'c5', 'c10'); b.part('led', { color }, 'd10', 'd11'); b.wire('a11', '-o9'); b.wire('GND2', '-o3'); b.code(AN); return b.c; };
const von = (c, t) => c.parts.find((p) => p.type === t);

test('Bekannte Werte: rot 220 Ω, blau 150 Ω an 5 V, rot 470 Ω an 9 V', () => { assert.equal(vorR(3), 220); assert.equal(vorR(1.9), 150); assert.equal(vorR(7), 470); });
test('Jede LED-Farbe am Arduino: Vorschlag ergibt in der Simulation 8 bis 20 mA', () => {
  for (const color of Object.keys(LED)) for (const start of [10, 100, 10000]) {
    const c = arduino(color, start), a = passend(c, von(c, 'resistor').id), b = passend(c, von(c, 'led').id); assert.equal(a.kopf, b.kopf); assert.ok(a.fix, `${color} ${start}`); a.fix.run(c);
    const s = lauf(c), i = Math.abs(s.elById.get(von(c, 'led').id).i[0]); assert.ok(i > 0.008 && i < 0.02, `${color}: ${i}`); assert.ok(passend(c, von(c, 'resistor').id).ok);
  }
});
test('An jeder Spannung bleibt die LED unter 20 mA und der Widerstand unter 0,25 W', () => {
  for (let u = 0.3; u < 28; u += 0.1) { const r = vorR(u); assert.ok(u / r <= 0.01501, u); assert.ok((u * u) / r <= 0.2501, u); }
});
test('Zwei LEDs in Reihe teilen sich die Spannung, drei blaue sind an 5 V zu viel', () => {
  const mk = (color, n) => { const b = new Builder(); b.board(); b.uno(); b.wire('D9', 'a5'); b.part('resistor', { r: 1000 }, 'c5', 'c10'); for (let i = 0; i < n; i++) b.part('led', { color }, `d${10 + i}`, `d${11 + i}`); b.wire(`a${10 + n}`, '-o20'); b.wire('GND2', '-o3'); b.code(AN); return b.c; };
  const c = mk('rot', 2), w = passend(c, von(c, 'resistor').id); assert.match(w.kopf, /^68 Ω/); assert.match(w.text, /2 LEDs in Reihe/); w.fix.run(c); const i = Math.abs(lauf(c).elById.get(von(c, 'led').id).i[0]); assert.ok(i > 0.006 && i < 0.02, i);
  const d = mk('blau', 3); assert.match(passend(d, von(d, 'resistor').id).kopf, /reicht nicht/);
});
test('Verpolte LED oder Verzweigung: lieber nichts sagen als etwas Falsches', () => { const c = arduino('rot', 100), l = von(c, 'led'); l.ends.reverse(); assert.equal(passend(c, von(c, 'resistor').id), null); });
test('Zu schwache LED: Tipp mit demselben Wert wie bei der Auswahl', () => {
  const c = arduino('rot', 10000), s = lauf(c), t = advise({ c, sim: s, sound: true }).find((x) => /^schwach/.test(x.id)); assert.ok(t); assert.equal(t.level, 'tipp'); assert.equal(t.fixes[0].label, '220 Ω einsetzen'); assert.equal(wertFuer(c, von(c, 'led').id).fix.label, '220 Ω einsetzen');
});
test('Zu helle LED: Warnung und Auswahl nennen denselben Wert', () => {
  const c = arduino('rot', 82), s = lauf(c), t = advise({ c, sim: s, sound: true }).find((x) => /^stark/.test(x.id)); assert.ok(t); assert.equal(t.fixes[0].label, wertFuer(c, von(c, 'led').id).fix.label);
});
test('In allen Projekten: kein Text mit Gedankenstrich oder kaputten Zahlen, Einsetzen läuft ohne Schaden', () => {
  const zeilen = []; for (const pr of PROJECTS) { const c = pr.make().c, s = lauf(c, 1.5); advise({ c, sim: s, sound: true });
    for (const p of c.parts) { const w = wertFuer(c, p.id); if (!w) continue; zeilen.push(`${pr.id} ${p.type} ${p.props.r ?? p.props.color ?? ''}: ${w.kopf} | ${w.formel || ''}${w.ok ? ' ok' : ''}`); assert.doesNotMatch(w.kopf + w.text + (w.formel || ''), /[–—]|NaN|undefined|Infinity/);
      if (w.fix) { const d = structuredClone(c); w.fix.run(d); const t = lauf(d, 1.5); for (const q of d.parts) assert.ok(!t.states.get(q.id)?.broken, `${pr.id}: ${q.type} kaputt`); } } }
  if (process.env.ZEIG) console.log(zeilen.join('\n')); assert.ok(zeilen.length > 20);
});
