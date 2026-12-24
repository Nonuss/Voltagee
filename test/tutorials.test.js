import test from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIALS } from '../src/tutorials/index.js';
import { Beobachter } from '../src/tutorials/beobachter.js';
import { TITLES } from '../src/lexikon/titles.js';
import { Sim } from '../src/core/sim.js';
import { BAUTEIL } from '../src/tutorials/bauteile.js';
import { WOERTER, zeichen, stelle } from '../src/tutorials/woerter.js';
import { AUFBAU, stand } from './hilfe/tutorials.js';

test('Das Merkspiel lässt sich gewinnen und verlieren', () => {
  const t = TUTORIALS.find((x) => x.id === 'merkspiel'), s = stand(t, 3), sim = new Sim(); sim.setCircuit(s.c); assert.equal(sim.setCode(s.c.code), null); const b = new Beobachter(sim, s.ids), seh = t.kapitel[3].seh;
  const lauf = (z, f) => { for (let i = 0; i < z / 0.01; i++) { sim.advance(0.01, 2000); b.tick(seh); f?.(); } }, druck = (n, ja) => { sim.st(s.ids[`T${n}`]).pressed = ja; sim.changed(); }, TON = [262, 330, 392, 523];
  lauf(0.5); druck(1, true); lauf(0.2); b.f.length = 0; druck(1, false);
  for (let runde = 1; runde <= 6; runde++) { const ab = b.f.length; lauf(0.9 + runde * 0.55, () => {}); const folge = b.f.slice(ab); assert.equal(folge.length, runde, `Runde ${runde}: ${folge}`); for (const f of folge) { const n = TON.indexOf(f) + 1; druck(n, true); lauf(0.12); assert.ok(b.an(`LED${n}`)); druck(n, false); lauf(0.1); } b.f.splice(0, b.f.length - 0); }
  assert.ok(b.fertig.size >= 1); const ab = b.f.length; lauf(5); const erste = TON.indexOf(b.f[ab]) + 1, falsch = (erste % 4) + 1; druck(falsch, true); lauf(0.15); druck(falsch, false); lauf(0.6); assert.ok(b.f.includes(110), 'ein Fehler beendet das Spiel');
});
test('Texte der Tutorials: Zeilen stehen im Code, Verweise gibt es, keine Gedankenstriche', () => {
  for (const t of TUTORIALS) {
    for (const l of t.lex) assert.ok(TITLES[l], `${t.id}: ${l}`); for (const k of t.kapitel) for (const [z] of k.erklaer ?? []) { const s = stelle(k.code, z); assert.ok(s && (typeof z !== 'string' || k.code.includes(z)), `${t.id}, ${k.titel}: ${z}`); }
    const text = JSON.stringify(t); assert.doesNotMatch(text, /[–—]/, t.id); for (const s of AUFBAU[t.id].steps) assert.ok(s.why.length > 8, `${t.id}: ${s.id}`);
    for (const n of Object.keys(t.teile)) assert.ok(t.teile[n].warum, `${t.id}: ${n}`);
  }
});
test('Tutorials: jede neue Zeile im Code wird erklärt', () => {
  const fehlt = [];
  for (const t of TUTORIALS.filter((x) => !x.ohne)) {
    const bekannt = new Set();
    for (const k of t.kapitel) {
      const glatt = (l) => l.replace(/\/\/.*/, '').trim(), teile = k.erklaer.map(([z]) => stelle(k.code, z)), ganz = new Set(teile.flatMap((s) => s.split('\n').map(glatt)));
      for (const z of k.code.split('\n')) { const l = glatt(z); if (l.length < 3 || l === 'void loop() {' || l === 'void setup() {' || /^[{}\s]*(else)?[{}\s]*$/.test(l) || bekannt.has(l)) continue; if (!ganz.has(l) && !teile.some((s) => !s.includes('\n') && z.includes(s))) fehlt.push(`${t.id}, ${k.titel}: ${l}`); }
      for (const z of k.code.split('\n')) bekannt.add(glatt(z));
    }
  }
  assert.deepEqual(fehlt, []);
});
test('Tutorials: jedes Wort im Code steht im Wörterbuch, jedes Bauteil wird erklärt', () => {
  const fehlt = new Set();
  for (const t of TUTORIALS) for (const k of t.kapitel) {
    const code = k.code ?? '', eigen = new Set([...code.matchAll(/\b(?:int|bool|long|byte|float|String|void|Servo|LiquidCrystal_I2C)\s+(\w+)/g)].map((m) => m[1])); for (const z of zeichen(code)) if ((z === '0b' || !/^\d/.test(z)) && !eigen.has(z) && !WOERTER.some((w) => w.t.includes(z))) fehlt.add(z);
    assert.ok(k.ablauf?.length >= 3 && k.frage?.length === 2, `${t.id}, ${k.titel}: Ablauf und Frage`);
  }
  assert.deepEqual([...fehlt], []);
  for (const t of TUTORIALS) for (const x of [{ typ: 'uno' }, { typ: 'board' }, ...Object.values(t.teile)]) { const b = BAUTEIL[x.typ]; assert.ok(b && b.text.length === 3 && TITLES[b.lex], x.typ); }
  assert.doesNotMatch(JSON.stringify([BAUTEIL, WOERTER]), /[–—]/);
});
test('Mehrere Taster gleichzeitig gehalten: jedes Licht im Merkspiel bleibt an', () => {
  const t = TUTORIALS.find((x) => x.id === 'merkspiel');
  for (const kap of [1, 2]) {
    const s = stand(t, kap), sim = new Sim(); sim.setCircuit(s.c); assert.equal(sim.setCode(s.c.code), null); const b = new Beobachter(sim, s.ids); sim.advance(2, 4e5);
    for (let n = 1; n <= 4; n++) { s.c.parts.find((p) => p.id === s.ids[`T${n}`]).props.hold = true; sim.setCircuit(s.c); for (let i = 0; i < 60; i++) { sim.advance(0.01, 2000); if (i > 5) for (let m = 1; m <= 4; m++) assert.equal(b.an(`LED${m}`), m <= n, `Kapitel ${kap}, ${n} gehalten, Licht ${m}`); } }
  }
});
test('Triff die Mitte: Treffer macht schneller, daneben beginnt von vorne', () => {
  const t = TUTORIALS.find((x) => x.id === 'lichtleiste'), s = stand(t, 4), sim = new Sim(); sim.setCircuit(s.c); assert.equal(sim.setCode(s.c.code), null); const b = new Beobachter(sim, s.ids), seh = t.kapitel[4].seh;
  const lauf = (z) => { for (let i = 0; i < z / 0.005; i++) { sim.advance(0.005, 2000); b.tick(seh); } }, bis = (n) => { for (let i = 0; i < 2000 && b.an(n); i++) lauf(0.005); for (let i = 0; i < 2000 && !b.an(n); i++) lauf(0.005); assert.ok(b.an(n), n); }, druck = (ja) => { sim.st(s.ids.T1).pressed = ja; sim.changed(); };
  const dauer = () => { bis('L0'); const a = sim.t; bis('L7'); return sim.t - a; };
  lauf(0.5); const d0 = dauer(); assert.ok(d0 > 0.9 && d0 < 1.4, `${d0}`); bis('L3'); druck(true); lauf(0.05); druck(false); lauf(1.2); assert.ok(b.fertig.has(0), 'alle blinken'); const d1 = dauer(); assert.ok(Math.abs(d0 - d1 - 0.14) < 0.03, `${d0} ${d1}`);
  bis('L1'); druck(true); lauf(0.05); druck(false); lauf(1); assert.ok(b.an('L1') && b.fertig.has(1), 'bleibt stehen'); lauf(0.5); const d2 = dauer(); assert.ok(Math.abs(d2 - d0) < 0.03, `${d2}`);
});
