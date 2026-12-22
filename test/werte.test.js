// Angezeigte Messwerte: ganze Perioden, richtige Effektivwerte, Leistung und Kabelstrom
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { project } from '../src/projects/index.js';
import { netText, curText, dropText, wireText, cur } from '../src/ui/werte.js';
import { meterText } from '../src/parts/draw.js';
import { Builder } from '../src/core/build.js';

const near = (a, b, r, m) => assert.ok(Math.abs(a - b) <= r * Math.abs(b), `${m}: ${a} statt ${b}`);
function start(c) { const s = new Sim(); if (c.code) s.setCode(c.code); s.setCircuit(c); return s; }
const run = (s, sec, speed = 1, each) => { for (let i = 0; i < sec * 60; i++) { s.setWindow(speed); s.advance(speed / 60, 1e9); each?.(); } };
const circ = (id) => { const b = project(id).make(); return b.c || b.circuit || b.done?.() || b; };

test('Wechselspannung: Effektivwerte stehen still und stimmen', () => {
  const b = new Builder(); b.part('ac', { amp: 10, freq: 50 }, [-12, 0], [-3, 6], [-3, 10]); b.part('resistor', { r: 100 }, [6, 6], [6, 10]); b.wire([-3, 6], [6, 6], 'rot'); b.wire([-3, 10], [6, 10], 'schwarz');
  const s = start(b.c || b.circuit), r = s.els.find((e) => e.part.type === 'resistor'); run(s, 0.6);
  const I = 10 / Math.SQRT2 / 101, seen = new Set();
  run(s, 1, 1, () => { near(cur(r), I, 0.003, 'Strom'); near(r.q.Ur, I * 100, 0.003, 'Spannung'); near(r.q.P, I * I * 100, 0.005, 'Leistung'); seen.add(curText(r)); });
  assert.equal(seen.size, 1, [...seen].join()); assert.match(curText(r), /^~ 70/); assert.match(dropText(r), /^~ 7 V|^~ 7,0/);
  const w = s.nl.wires[0].wire; wireText(s, w); run(s, 0.4); near(s.watch.I, I, 0.003, 'Kabelstrom'); assert.equal(s.watch.alt, 1);
});

test('In Zeitlupe zählt der Augenblick, nicht der Effektivwert', () => {
  const b = new Builder(); b.part('ac', { amp: 10, freq: 50 }, [-12, 0], [-3, 6], [-3, 10]); b.part('resistor', { r: 100 }, [6, 6], [6, 10]); b.wire([-3, 6], [6, 6], 'rot'); b.wire([-3, 10], [6, 10], 'schwarz');
  const s = start(b.c || b.circuit), r = s.els.find((e) => e.part.type === 'resistor'); let hi = -9, lo = 9;
  run(s, 6, 0.01, () => { assert.ok(!/~/.test(curText(r))); hi = Math.max(hi, r.q.U); lo = Math.min(lo, r.q.U); }); near(hi, 9.9, 0.01, 'Scheitel'); near(lo, -9.9, 0.01, 'Scheitel unten');
});

test('Transformator: Leistungsbilanz geht auf, Windungsverhältnis stimmt', () => {
  const s = start(circ('transformator')); run(s, 3); const t = s.els.find((e) => e.part.type === 'trafo');
  near(t.q.U2r, 3.106, 0.005, 'belastet'); const all = s.els.reduce((a, e) => a + e.q.P, 0), src = Math.abs(s.els.find((e) => e.part.type === 'ac').q.P); assert.ok(Math.abs(all) < 0.005 * src, `Rest ${all} von ${src}`);
  const c = circ('transformator'); c.parts = c.parts.filter((p) => p.type !== 'lamp'); const o = start(c); run(o, 3); const q = o.els.find((e) => e.part.type === 'trafo').q; near(q.U2r / q.Ur, 0.5, 0.003, 'Leerlauf');
});

test('PWM: Mittelwert ohne Wechselzeichen, Leistung aus Augenblickswerten', () => {
  const s = start(circ('dimmer')); run(s, 1.5); const l = s.els.find((e) => e.part.type === 'led');
  const seen = []; run(s, 1, 1, () => seen.push(cur(l))); near(Math.max(...seen), Math.min(...seen), 0.02, 'LED-Strom ruhig'); assert.ok(!/~/.test(curText(l)));
  const vf = l.q.P / l.q.m[0]; assert.ok(vf > 2.6 && vf < 3.4, `Durchlassspannung ${vf}`); for (const n of s.nl.nets) assert.ok(!/~/.test(netText(s, n.id)), `Netz ${n.id}`);
});

test('Multimeter erkennt Wechselspannung', () => {
  const b = new Builder(); b.part('ac', { amp: 10, freq: 50 }, [-12, 0], [-3, 6], [-3, 10]); b.part('meter', { mode: 'V' }, [12, 0], [6, 6], [6, 10]); b.wire([-3, 6], [6, 6], 'rot'); b.wire([-3, 10], [6, 10], 'schwarz');
  const s = start(b.c || b.circuit), m = s.els.find((e) => e.part.type === 'meter'); let t; run(s, 2, 1, () => { t = meterText(m.part, m, s); });
  assert.equal(t[1], 'V~'); near(+t[0].replace(',', '.'), 7.071, 0.003, 'Anzeige');
});
