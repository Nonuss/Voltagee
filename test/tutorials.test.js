import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TUTORIALS } from '../src/tutorials/index.js';
import { planVon } from '../src/tutorials/plan.js';
import { Beobachter } from '../src/tutorials/beobachter.js';
import { vergleiche } from '../src/agent/legen.js';
import { pruefe } from '../src/agent/pruefen.js';
import { TITLES } from '../src/lexikon/titles.js';
import { Sim } from '../src/core/sim.js';
import { BAUTEIL } from '../src/tutorials/bauteile.js';
import { WOERTER, zeichen, stelle } from '../src/tutorials/woerter.js';

const AUFBAU = JSON.parse(readFileSync(new URL('../src/tutorials/aufbau.json', import.meta.url)));
// Der gelegte Aufbau bis zu einem Kapitel, mit dem Plan verknüpft
function stand(t, kap) {
  const a = AUFBAU[t.id], da = new Set(a.steps.filter((s) => s.stufe <= kap).map((s) => s.id)), c = structuredClone({ parts: a.parts.filter((p) => da.has(p.id)), wires: a.wires.filter((w) => da.has(w.id)), code: t.kapitel[kap].code });
  const l = planVon(t, kap); assert.deepEqual(l.meldungen, []); for (const x of l.plan.teile) { x.o = c.parts.find((p) => p.id === a.namen[x.name]); assert.ok(x.o, `${t.id}: ${x.name} fehlt im Aufbau. Lass „npm run legen“ laufen.`); assert.deepEqual(x.o.props, x.props, `${t.id}: ${x.name} hat andere Werte. Lass „npm run legen“ laufen.`); }
  return { plan: l.plan, c, namen: new Map(l.plan.teile.map((x) => [x.o.id, x.name])), ids: Object.fromEntries(l.plan.teile.map((x) => [x.name, x.o.id])) };
}
// Was jemand beim Ausprobieren tut, wenn die Proben allein nicht alle Ziele berühren
const auf = (...L) => L.flatMap((k) => [{ setze: { [k]: true }, warte: 0.3 }, { setze: { [k]: false }, warte: 0.3 }]);
const SPIEL = {
  'ampel-kurs/1': [{ warte: 3 }], 'merkspiel/1': [{ setze: { T1: false, T2: false, T4: false }, warte: 0.2 }],
  'erste-schritte/4': [{ setze: { POTI: 0.1 } }, { setze: { POTI: 1 } }], 'radar/1': [{ warte: 9 }], 'lueftung/1': [{ setze: { POTI: 0.37 }, warte: 1 }], 'lueftung/2': [{ warte: 5.5 }],
  'synthesizer/1': [{ setze: { POTI: 1 } }, ...auf('K5')], 'synthesizer/2': auf('REC', 'K1', 'K3', 'REC', 'PLAY').concat({ warte: 1 }),
};
for (const t of TUTORIALS) {
  test(`${t.titel}: jedes Kapitel lässt sich bauen und läuft`, () => {
    for (let kap = 0; kap < t.kapitel.length; kap++) {
      const k = t.kapitel[kap], wo = `${t.id}, ${k.titel}`, s = stand(t, kap); assert.equal(vergleiche(s.plan, s.c), null, wo);
      s.plan.proben.push(...(SPIEL[`${t.id}/${kap}`] || [])); let b; const p = pruefe(s.plan, s, { beim: (sim) => { b ||= new Beobachter(sim, s.ids); b.tick(k.seh); } });
      // Kleine Testprogramme verwenden absichtlich nicht jeden Pin
      assert.deepEqual(p.meldungen.filter((m) => m.code !== 'pins' || kap === t.kapitel.length - 1), [], wo);
      if (`${t.id}/${kap}` !== 'merkspiel/3') k.seh.forEach(([x], i) => assert.ok(b.fertig.has(i), `${wo}: Ziel „${x}“ ist nicht erreichbar`));
      for (const m of p.messwerte) if (['led'].includes(s.plan.teile.find((x) => x.name === m.teil).type)) assert.ok(m.strom_mA < 0.1 || (m.strom_mA >= 4 && m.strom_mA <= 20), `${wo}: ${m.teil} mit ${m.strom_mA} mA`);
    }
  });
}
test('Das Merkspiel lässt sich gewinnen und verlieren', () => {
  const t = TUTORIALS.find((x) => x.id === 'merkspiel'), s = stand(t, 3), sim = new Sim(); sim.setCircuit(s.c); assert.equal(sim.setCode(s.c.code), null); const b = new Beobachter(sim, s.ids), seh = t.kapitel[3].seh;
  const lauf = (z, f) => { for (let i = 0; i < z / 0.01; i++) { sim.advance(0.01, 2000); b.tick(seh); f?.(); } }, druck = (n, ja) => { sim.st(s.ids[`T${n}`]).pressed = ja; sim.changed(); }, TON = [262, 330, 392, 523];
  lauf(0.5); druck(1, true); lauf(0.2); b.f.length = 0; druck(1, false);
  for (let runde = 1; runde <= 6; runde++) { const ab = b.f.length; lauf(0.9 + runde * 0.55, () => {}); const folge = b.f.slice(ab); assert.equal(folge.length, runde, `Runde ${runde}: ${folge}`); for (const f of folge) { const n = TON.indexOf(f) + 1; druck(n, true); lauf(0.12); assert.ok(b.an(`LED${n}`)); druck(n, false); lauf(0.1); } b.f.splice(0, b.f.length - 0); }
  assert.ok(b.fertig.size >= 1); const ab = b.f.length; lauf(5); const erste = TON.indexOf(b.f[ab]) + 1, falsch = (erste % 4) + 1; druck(falsch, true); lauf(0.15); druck(falsch, false); lauf(0.6); assert.ok(b.f.includes(110), 'ein Fehler beendet das Spiel');
});
test('Texte der Tutorials: Zeilen stehen im Code, Verweise gibt es, keine Gedankenstriche', () => {
  for (const t of TUTORIALS) {
    for (const l of t.lex) assert.ok(TITLES[l], `${t.id}: ${l}`); for (const k of t.kapitel) for (const [z] of k.erklaer) { const s = stelle(k.code, z); assert.ok(s && (typeof z !== 'string' || k.code.includes(z)), `${t.id}, ${k.titel}: ${z}`); }
    const text = JSON.stringify(t); assert.doesNotMatch(text, /[–—]/, t.id); for (const s of AUFBAU[t.id].steps) assert.ok(s.why.length > 8, `${t.id}: ${s.id}`);
    for (const n of Object.keys(t.teile)) assert.ok(t.teile[n].warum, `${t.id}: ${n}`);
  }
});
test('Tutorials: jede neue Zeile im Code wird erklärt', () => {
  const fehlt = [];
  for (const t of TUTORIALS) {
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
    const eigen = new Set([...k.code.matchAll(/\b(?:int|bool|long|float|String|void|Servo|LiquidCrystal_I2C)\s+(\w+)/g)].map((m) => m[1])); for (const z of zeichen(k.code)) if (!/^\d/.test(z) && !eigen.has(z) && !WOERTER.some((w) => w.t.includes(z))) fehlt.add(z);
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
