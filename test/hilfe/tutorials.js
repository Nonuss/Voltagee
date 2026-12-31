import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TUTORIALS } from '../../src/tutorials/index.js';
import { planVon } from '../../src/tutorials/plan.js';
import { Beobachter } from '../../src/tutorials/beobachter.js';
import { vergleiche } from '../../src/agent/legen.js';
import { pruefe } from '../../src/agent/pruefen.js';
import { TITLES } from '../../src/lexikon/titles.js';
import { Sim } from '../../src/core/sim.js';
import { BAUTEIL } from '../../src/tutorials/bauteile.js';
import { WOERTER, zeichen, stelle } from '../../src/tutorials/woerter.js';

export const AUFBAU = JSON.parse(readFileSync(new URL('../../src/tutorials/aufbau.json', import.meta.url)));
// Der gelegte Aufbau bis zu einem Kapitel, mit dem Plan verknüpft
export function stand(t, kap) {
  const a = AUFBAU[t.id], da = new Set(a.steps.filter((s) => s.stufe <= kap).map((s) => s.id)), c = structuredClone({ parts: a.parts.filter((p) => da.has(p.id)), wires: a.wires.filter((w) => da.has(w.id)), code: t.kapitel[kap].code });
  const l = planVon(t, kap); assert.deepEqual(l.meldungen, []); for (const x of l.plan.teile) { x.o = c.parts.find((p) => p.id === a.namen[x.name]); assert.ok(x.o, `${t.id}: ${x.name} fehlt im Aufbau. Lass „npm run legen“ laufen.`); assert.deepEqual(x.o.props, x.props, `${t.id}: ${x.name} hat andere Werte. Lass „npm run legen“ laufen.`); }
  return { plan: l.plan, c, namen: new Map(l.plan.teile.map((x) => [x.o.id, x.name])), ids: Object.fromEntries(l.plan.teile.map((x) => [x.name, x.o.id])) };
}
// Was jemand beim Ausprobieren tut, wenn die Proben allein nicht alle Ziele berühren
const auf = (...L) => L.flatMap((k) => [{ setze: { [k]: true }, warte: 0.3 }, { setze: { [k]: false }, warte: 0.3 }]);
export const SPIEL = {
  'ampel-kurs/1': [{ warte: 3 }], 'merkspiel/1': [{ setze: { T1: false, T2: false, T4: false }, warte: 0.2 }],
  'stromkreis/1': [{ setze: { BAT: { v: 1.5 } } }], 'widerstand/0': [{ setze: { R1: { r: 2200 } } }, { setze: { R1: { r: 470 } } }], 'widerstand/1': [{ setze: { R1: { r: 330 } } }, { setze: { R1: { r: 10000 } } }],
  'reihe/1': [{ setze: { R2: { r: 1000 } } }, { setze: { R2: { r: 100 } } }], 'teiler/1': [{ setze: { POTI: 0.333 } }, { setze: { POTI: 1 } }],
  'lichtleiste/1': [{ warte: 3 }], 'lichtleiste/2': [{ warte: 2 }], 'lichtleiste/3': [{ setze: { POTI: 0 }, warte: 0.3 }],
  'fahrwerk/0': [{ warte: 6 }], 'fahrwerk/1': [{ warte: 5 }], 'fahrwerk/2': [{ setze: { JOY: 'mitte' }, warte: 3 }],
  'erste-schritte/4': [{ setze: { POTI: 0.1 } }, { setze: { POTI: 1 } }], 'radar/1': [{ warte: 9 }], 'lueftung/1': [{ setze: { POTI: 0.37 }, warte: 1 }], 'lueftung/2': [{ warte: 5.5 }],
  'synthesizer/1': [{ setze: { POTI: 1 } }, ...auf('K5')], 'synthesizer/2': auf('REC', 'K1', 'K3', 'REC', 'PLAY').concat({ warte: 1 }),
};
// Jedes Tutorial baut sich selbst auf und läuft. Auf zwei Testdateien verteilt, damit sie gleichzeitig laufen
export function baueAlle(teil) {
for (const t of TUTORIALS.filter((_, i) => i % 2 === teil)) {
  test(`${t.titel}: jedes Kapitel lässt sich bauen und läuft`, () => {
    for (let kap = 0; kap < t.kapitel.length; kap++) {
      const k = t.kapitel[kap], wo = `${t.id}, ${k.titel}`, s = stand(t, kap); assert.equal(vergleiche(s.plan, s.c), null, wo);
      s.plan.proben.push(...(SPIEL[`${t.id}/${kap}`] || [])); let b; const p = pruefe(s.plan, s, { beim: (sim) => { b ||= new Beobachter(sim, s.ids); b.tick(k.seh); } });
      // Kleine Testprogramme verwenden absichtlich nicht jeden Pin
      assert.deepEqual(p.meldungen.filter((m) => m.code !== 'pins' || kap === t.kapitel.length - 1), [], wo);
      if (!['merkspiel/3', 'lichtleiste/4', 'led/0' /* umdrehen, siehe kurs.test.js */].includes(`${t.id}/${kap}`)) k.seh.forEach(([x], i) => assert.ok(b.fertig.has(i), `${wo}: Ziel „${x}“ ist nicht erreichbar`));
      for (const m of p.messwerte) if (['led'].includes(s.plan.teile.find((x) => x.name === m.teil).type)) assert.ok(m.strom_mA < (t.id === 'lichtleiste' ? 1 : 0.1) /* beim Einschalten zeigt der Chip kurz ein zufälliges Muster */ || (m.strom_mA >= (t.ohne ? 3 : 4) && m.strom_mA <= 20), `${wo}: ${m.teil} mit ${m.strom_mA} mA`);
    }
  });
}
}
