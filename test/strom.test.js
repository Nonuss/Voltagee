// Stromansicht: ruhige Richtung, richtige Phase, ehrliche Hinweise. Dazu die Bilder zu Induktion, Motor und Lichtsensor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { Builder } from '../src/core/build.js';
import { ldrR, MOTOR } from '../src/core/elements.js';
import { project, PROJECTS, startCircuit } from '../src/projects/index.js';
import { bewegung, jetzt, tempo, lage } from '../src/ui/strom.js';
import { fluss, spannung, WEG } from '../src/lexikon/bilder/induktion.js';
import { MAGNET } from '../src/lexikon/bilder/schaltung.js';
import { ldrLex } from '../src/lexikon/bilder/formeln.js';

const near = (a, b, r, m) => assert.ok(Math.abs(a - b) <= r * Math.abs(b) + 1e-12, `${m}: ${a} statt ${b}`);
const make = (f) => { const b = new Builder(); f(b); return b.c; };
function start(c) { const s = new Sim(); if (c.code) s.setCode(c.code); s.setCircuit(c); return s; }
let seed = 1; const jit = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.002;
const run = (s, sec, each, speed = 1) => { for (let i = 0; i < sec * 60; i++) { s.setWindow(speed); s.advance(speed * (1 / 60 + jit()), 1e9); each?.(i / 60); } };
const ac = (b, o = {}) => { b.part('ac', { amp: 10, freq: 50, ...o }, [-12, 0], [-3, 6], [-3, 10]); };
const el = (s, t, n = 0) => s.els.filter((e) => e.part.type === t)[n];
const amp = (x, j = 0) => Math.hypot(x.h[j][0], x.h[j][1]);

test('Wechselstrom: kein Zittern, kein zufälliger Richtungswechsel', () => {
  for (const o of [{}, { freq: 100 }, { freq: 1000, shape: 'rechteck' }]) {
    const s = start(make((b) => { ac(b, o); b.part('resistor', { r: 1000 }, [6, 6], [6, 10]); b.wire([-3, 6], [6, 6]); b.wire([-3, 10], [6, 10]); })); run(s, 0.6);
    const id = s.nl.wires[0].wire, seen = [];
    run(s, 2, () => { const w = bewegung(s).wire.get(id); assert.ok(Math.abs(w.m) < 0.01 * w.eff, `Drift ${w.m} von ${w.eff}`); seen.push(amp(w)); });
    near(Math.max(...seen), Math.min(...seen), 0.02, `Ausschlag ruhig bei ${JSON.stringify(o)}`); if (!o.shape) near(seen[0], 10 / 1001, 0.01, 'Scheitel');
  }
});

test('Im Reihenkreis pendeln alle Ladungen gleichzeitig in dieselbe Richtung', () => {
  const s = start(make((b) => { ac(b); b.wire([-3, 6], [6, 6]); b.part('resistor', { r: 100 }, [6, 6], [6, 8]); b.wire([6, 8], [6, 10]); b.wire([6, 10], [-3, 10]); })); run(s, 0.8);
  const { wire, part } = bewegung(s), W = s.nl.wires.map((w) => wire.get(w.wire)), r = part(el(s, 'resistor'), 0);
  for (const w of W) { near(w.h[0][0], r.h[0][0], 0.03, 'cos'); near(w.h[0][1], r.h[0][1], 0.03, 'sin'); }
});

test('Phase: Kondensator eilt vor, Spule nach', () => {
  const s = start(make((b) => { ac(b); b.wire([-3, 6], [6, 6]); b.wire([-3, 10], [6, 10]); b.part('resistor', { r: 1000 }, [6, 6], [6, 10]); b.part('kerko', { c: 1e-6 }, [10, 6], [10, 10]); b.part('coil', { l: 0.4 }, [14, 6], [14, 10]); b.wire([6, 6], [10, 6]); b.wire([6, 10], [10, 10]); b.wire([10, 6], [14, 6]); b.wire([10, 10], [14, 10]); })); run(s, 1.5);
  const { part } = bewegung(s), ph = (t) => { const [c, q] = part(el(s, t), 0).h[0]; return (Math.atan2(c, q) * 180) / Math.PI; };
  assert.ok(Math.abs(ph('resistor')) < 2, `R ${ph('resistor')}`); assert.ok(Math.abs(ph('kerko') - 90) < 3, `C ${ph('kerko')}`); assert.ok(ph('coil') < -80 && ph('coil') > -91, `L ${ph('coil')}`);
});

test('Gleichgerichteter Strom fließt immer vorwärts', () => {
  const s = start(project('gleichrichter').make().c); run(s, 1.5); const l = el(s, 'led') || el(s, 'resistor'), sign = new Set();
  run(s, 1, () => sign.add(Math.sign(bewegung(s).part(l, 0).m))); assert.equal(sign.size, 1);
  // Dioden leiten nur vorwärts, am Elko schwingt der Strom mit doppelter Frequenz und muss zu sehen sein
  const { part } = bewegung(s); for (const d of s.els.filter((e) => e.part.type === 'diode')) for (let a = 0; a < 6.3; a += 0.1) assert.ok(jetzt(part(d, 0), [a, 2 * a, 3 * a]) >= 0, 'Diode rückwärts');
  const e = el(s, 'elko'), x = part(e, 0); near(x.eff, e.q.r[0], 0.25, 'Elko'); assert.ok(amp(x, 1) > 5 * amp(x, 0)); assert.equal(x.ein, 0);
});

test('Ton: Ladungen am Piezo pendeln statt zu flackern', () => {
  const s = start(make((b) => { b.board(); b.uno(1, 23); b.part('piezo', {}, 'c14', 'c17'); b.wire('D8', 'a14'); b.wire('a17', 'GND'); b.code('void setup(){ tone(8, 440); }\nvoid loop(){}'); })); run(s, 0.8);
  const p = el(s, 'piezo'); run(s, 1, () => { const x = bewegung(s).part(p, 0); assert.ok(Math.abs(x.m) < 0.1 * x.eff, `Drift ${x.m} ${x.eff}`); assert.ok(amp(x) > 0.5 * x.eff, 'Ausschlag'); });
});

test('Kein Projekt lässt die Richtung zittern', () => {
  for (const p of PROJECTS) {
    const s = start(p.make().c); run(s, 0.5); const last = new Map(), n = new Map();
    run(s, 2.5, () => { for (const [k, x] of bewegung(s).wire) { const g = Math.abs(x.m) < 0.02 * x.eff || Math.abs(x.m) < 1e-6 ? 0 : Math.sign(x.m); if (g && last.get(k) && g !== last.get(k)) n.set(k, (n.get(k) || 0) + 1); if (g) last.set(k, g); } });
    for (const [k, c] of n) assert.ok(c <= 10, `${p.id} ${k}: ${c} Wechsel`);
  }
});

test('Langsamer Wechselstrom und Zeitlupe zeigen den Augenblick', () => {
  const c = make((b) => { ac(b, { freq: 1 }); b.part('resistor', { r: 1000 }, [6, 6], [6, 10]); b.wire([-3, 6], [6, 6]); b.wire([-3, 10], [6, 10]); }), s = start(c), id = s.nl.wires[0].wire; let hi = 0, lo = 0;
  run(s, 2, () => { const x = bewegung(s).wire.get(id); assert.ok(!x.h.length); hi = Math.max(hi, x.m); lo = Math.min(lo, x.m); }); near(hi, 0.00999, 0.01, 'oben'); near(lo, -0.00999, 0.01, 'unten');
});

test('Blinken: Messwert und Punkte gehen im selben Augenblick aus und an', () => {
  const s = start(project('blinklicht').make().c), l = el(s, 'led'); run(s, 1); let n = 0;
  let was = 0; run(s, 4, () => { const on = Math.abs(l.i[0]) > 1e-3 ? 1 : 0; if (on === was) { assert.equal(Math.abs(l.q.m[0]) > 5e-4 ? 1 : 0, on, 'Messwert hinkt nach'); if (on) near(l.q.m[0], l.i[0], 0.02, 'Wert'); } else n++; was = on; }); assert.ok(n >= 7);
});

test('Tempo folgt der Stromstärke, in beide Richtungen gleich', () => { assert.equal(tempo(0), 0); assert.equal(tempo(-0.02), -tempo(0.02)); assert.ok(tempo(0.1) > tempo(0.01) && tempo(0.01) > tempo(0.0001)); });

test('Hinweis: Programm schaltet, Teil kaputt, USB aus, offen', () => {
  const s = start(startCircuit()); run(s, 2.5, () => lage(s)); const seen = new Set(); run(s, 2, () => seen.add(lage(s))); assert.equal(seen.size, 1, [...seen].join('|')); assert.match([...seen][0], /Pin 13/);
  const bat = (f) => make((b) => { b.part('battery', { v: 9, ri: 1.7 }, [-12, 0], [0, 0], [0, 10]); f(b); });
  const l = start(bat((b) => b.part('led', { color: 'rot' }, [0, 0], [0, 10]))); run(l, 1); assert.match(lage(l), /durchgebrannt/);
  const o = start(bat((b) => b.part('resistor', { r: 470 }, [0, 0], [6, 0]))); run(o, 0.5); assert.match(lage(o), /offen/);
  const k = start(bat((b) => b.part('resistor', { r: 470 }, [0, 0], [0, 10]))); run(k, 0.5); assert.equal(lage(k), '');
  const u = start(make((b) => { b.uno(1, 23); b.wire('5V', 'GND'); })); run(u, 3); assert.match(lage(u), /abgeschaltet/);
  const q = start(bat((b) => { b.part('resistor', { r: 470 }, [0, 0], [4, 0]); b.part('elko', { c: 4.7e-4, vmax: 25 }, [4, 0], [0, 10]); })); run(q, 5); assert.match(lage(q), /geladen/);
  const d = start(project('dimmer').make().c); run(d, 2); assert.equal(lage(d), '');
  for (const t of seen) assert.ok(!/[–—]/.test(t));
});

test('Induktion: Spannung ist die Änderung des Flusses', () => {
  for (const x of [-150, -60, -20, 10, 45, 120]) { const h = 1e-3; near(spannung('s', x, 200, 100), (-(fluss(x + h) - fluss(x - h)) / (2 * h)) * 100 * 200 * WEG.k, 1e-4, `bei ${x}`); }
  assert.ok(Math.abs(spannung('s', 0, 200, 100)) < 1e-12); assert.ok(spannung('s', -50, 200, 100) * spannung('s', 50, 200, 100) < 0);
  // drehender Magnet: reiner Sinus
  for (let a = 0; a < 6.3; a += 0.3) near(spannung('d', a, 200, WEG.w) + 5, spannung('d', Math.PI / 2, 200, WEG.w) * Math.sin(a) + 5, 1e-9, 'Sinus');
  // nichts wird abgeschnitten, auch nicht mit 400 Windungen
  let m = 0; for (let ph = 0; ph < 6.3; ph += 0.01) m = Math.max(m, Math.abs(spannung('s', -Math.cos(ph) * WEG.a, 400, Math.sin(ph) * WEG.a * WEG.v)), Math.abs(spannung('d', ph, 400, WEG.w))); assert.ok(m < 1.15 && m > 0.6, `Spitze ${m}`);
});

test('Lexikon rechnet wie die Werkbank: Lichtsensor, Motor', () => {
  for (const l of [1, 10, 100, 1000]) near(ldrLex(l), ldrR(l), 1e-9, `${l} Lux`);
  const s = start(make((b) => { b.part('lab', { v: 5, i: 3 }, [-12, 0], [0, 0], [0, 10]); b.part('motor', {}, [14, 5], [0, 0], [0, 10]); })); run(s, 4); const rpm = (el(s, 'motor').st.w * 60) / (2 * Math.PI);
  let txt = ''; const NIL = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  const g = new Proxy({ x: NIL, sm: {}, dt: 1 / 30, t: 0 }, { get: (o, k) => (k in o ? o[k] : k === 's' ? (_, to) => to : k === 'meter' ? (_x, _y, t) => { if (/U\/min/.test(t)) txt = t; return g; } : () => g) }); const st = {}; for (let i = 0; i < 200; i++) MAGNET.motor.d(g, { u: 5, l: 0 }, st);
  near(+txt.replace(/\D/g, ''), rpm, 0.03, 'Drehzahl'); void MOTOR;
});
