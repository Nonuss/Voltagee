import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aufdruck, ringe, einkauf, steckplan, pruefliste, programm, klemmts } from '../src/nachbau/liste.js';
import { PROJECTS } from '../src/projects/index.js';
import { TUTORIALS } from '../src/tutorials/index.js';
import { RAETSEL } from '../src/raetsel/index.js';
import { CATALOG, R_VALUES } from '../src/parts/catalog.js';
import { makePart, emptyCircuit } from '../src/core/build.js';
import { buildNetlist } from '../src/core/netlist.js';
import { holePos } from '../src/core/geom.js';
import { UNO_PINS } from '../src/core/elements.js';

const AUFBAU = JSON.parse(readFileSync(new URL('../src/tutorials/aufbau.json', import.meta.url)));
const alle = [...PROJECTS.map((p) => { const b = p.make(); return { n: p.id, c: b.c, steps: b.steps, titel: p.title }; }), ...TUTORIALS.map((t) => ({ n: t.id, c: { ...AUFBAU[t.id], code: t.kapitel.at(-1).code || '' }, steps: AUFBAU[t.id].steps, titel: t.titel })), ...RAETSEL.map((r) => ({ n: r.id, c: r.make(false).c, steps: [], titel: r.titel }))];
const FARBE = ['schwarz', 'braun', 'rot', 'orange', 'gelb', 'grün', 'blau', 'violett', 'grau', 'weiß'];

test('Farbringe ergeben zurückgelesen wieder den Wert', () => {
  const f = (x) => (x === 'gold' ? 0.1 : x === 'silber' ? 0.01 : 10 ** FARBE.indexOf(x));
  for (const r of R_VALUES) { const { vier: v, fuenf: g } = ringe(r), i = (x) => FARBE.indexOf(x); for (const x of [...v, ...g]) assert.ok(x, String(r)); assert.ok(Math.abs((i(v[0]) * 10 + i(v[1])) * f(v[2]) / r - 1) < 1e-6, `${r} ${v}`); assert.ok(Math.abs((i(g[0]) * 100 + i(g[1]) * 10 + i(g[2])) * f(g[3]) / r - 1) < 1e-6, `${r} ${g}`); assert.equal(v[3], 'gold'); assert.equal(g[4], 'braun'); }
  assert.deepEqual(ringe(220), { vier: ['rot', 'rot', 'braun', 'gold'], fuenf: ['rot', 'rot', 'schwarz', 'schwarz', 'braun'] });
});
// Nur aus den genannten Löchern neu aufgebaut, muss dieselbe Schaltung herauskommen
test('Kondensatoren heißen wie im Laden', () => { assert.equal(aufdruck(1e-7), '104'); assert.equal(aufdruck(2.2e-8), '223'); assert.equal(aufdruck(1e-11), '10'); assert.equal(aufdruck(1e-10), '101'); const c = emptyCircuit(); c.parts.push(makePart('elko', 0, 0, { c: 1e-3, vmax: 25 })); assert.equal(einkauf(c)[0].name, 'Elko 1000 µF'); });
test('Der Steckplan beschreibt jede Schaltung vollständig', () => {
  for (const { n, c, steps } of alle) {
    const plan = steckplan(c, steps), brett = c.parts.find((p) => p.type === 'board'), uno = c.parts.find((p) => p.type === 'uno'); assert.equal(plan.length, c.parts.filter((p) => !['board', 'uno'].includes(p.type)).length + c.wires.length, n);
    const pos = (q) => { if (q.art === 'pin') { const u = UNO_PINS.find((x) => x[0] === q.ort); return [uno.x + u[1], uno.y + u[2]]; } if (q.art === 'klemme') return q.ort.split(',').map((x) => x / 100); const [x, y] = holePos(brett.props.size, q.ort); return [brett.x + x, brett.y + y]; };
    const netz = buildNetlist(c), an = new Map(); for (const s of plan) { const o = [...c.parts, ...c.wires].find((x) => x.id === s.id); s.punkte.forEach((q, k) => { if (q.art === 'frei') return; const p = pos(q), soll = s.art === 'kabel' ? netz.netAt(...(k ? o.b : o.a)) : netz.partCt.get(o.id)[k].net; assert.equal(netz.netAt(...p), soll, `${n}: ${s.name} ${q.text}`); an.set(`${s.id}/${k}`, 1); assert.ok(q.text && !/undefined/.test(q.text)); }); }
    const quellen = plan.map((s) => ['battery', 'lab', 'ac', 'solar'].includes(s.type)); assert.ok(quellen.lastIndexOf(false) < (quellen.indexOf(true) + 1 || 1e9), `${n}: Stromquelle kommt zuletzt`);
  }
});
test('Einkaufsliste nennt jedes Teil und zählt richtig', () => {
  for (const { n, c } of alle) { const L = einkauf(c); assert.equal(L.filter((x) => x.type !== 'kabel').reduce((a, x) => a + x.zahl, 0), c.parts.length, n); }
  for (const t of Object.keys(CATALOG)) { const c = emptyCircuit(); c.parts.push(makePart(t, 5, 5)); const [x] = einkauf(c); assert.ok(x.name && !/undefined|NaN/.test(x.name + x.tipp), t); }
});
test('Texte ohne Gedankenstrich, Dateiname für die Arduino IDE gültig', () => {
  for (const { n, c, titel, steps } of alle) {
    const T = [...einkauf(c).flatMap((x) => [x.name, x.tipp]), ...pruefliste(c), ...klemmts(c).flat(), ...steckplan(c, steps).flatMap((s) => s.punkte.map((p) => p.text))].join('\n'); assert.ok(!/[–—]|undefined|NaN/.test(T), n);
    const p = programm(c, titel), uno = c.parts.some((x) => x.type === 'uno'); assert.equal(!!p, uno && !!c.code.trim(), n); if (p) { assert.match(p.datei, /^[a-z][a-z0-9_]*\.ino$/); assert.equal(p.code, c.code); assert.equal(p.bib.length, (c.code.match(/#include/g) || []).length, n); }
  }
  const c = structuredClone(alle[0].c); assert.equal(programm(c, '').datei, 'voltagee.ino'); assert.equal(programm(c, '../../<b>7 Löcher').datei, 'b_7_loecher.ino'); assert.equal(programm(c, '555').datei, 'voltagee_555.ino');
  c.code = '// Serial.begin(1)\nvoid setup(){ Serial.begin( 115200 ); }'; assert.equal(programm(c).baud, '115200');
});
test('Prüfliste nennt gemeinsames Minus nur, wenn es wirklich verbunden ist', () => {
  const T = TUTORIALS.find((t) => t.id === 'fahrwerk'), a = structuredClone(AUFBAU.fahrwerk); void T; assert.ok(pruefliste(a).some((x) => /Minus der Batterie und GND/.test(x)));
  const b = a.parts.find((p) => p.type === 'battery'); b.ends[1] = [-40, -40]; assert.ok(!pruefliste(a).some((x) => /Minus der Batterie/.test(x)));
});
