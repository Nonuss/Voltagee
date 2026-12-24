// Jedes Projekt als Plan ausgeben und neu legen. Auf mehrere Dateien verteilt, damit sie gleichzeitig laufen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../../src/projects/index.js';
import { alsPlan, baue, lies, schritte } from '../../src/agent/plan.js';
import { vergleiche } from '../../src/agent/legen.js';
import { werte } from '../../src/agent/pruefen.js';
import { clashes, sanitize } from '../../src/core/edit.js';

const netze = (p) => p.verbindungen.map((n) => n.length).sort().join();
const fehler = (e) => e.meldungen.filter((m) => m.art !== 'hinweis');
export function plaene(teil, von) {
  for (const p of PROJECTS.filter((_, i) => i % von === teil)) test(`Als Plan ausgeben und neu legen: ${p.title}`, () => {
    const c = p.make().c, plan = alsPlan(c, p.title), l = lies(JSON.stringify(plan)); assert.deepEqual(l.meldungen.filter((m) => m.art === 'fehler'), []); const b = baue(l.plan); assert.ok(b.ok, b.meldung?.text);
    assert.equal(vergleiche(l.plan, b.c), null); assert.ok(!clashes(b.c, [...b.c.parts, ...b.c.wires].map((o) => o.id)), 'Loch doppelt belegt');
    const z = alsPlan(b.c); assert.equal(netze(z), netze(plan), 'dieselben Verbindungen'); assert.equal(Object.keys(z.teile).length, Object.keys(plan.teile).length);
    assert.deepEqual(fehler(werte(plan)), []); const s = sanitize(JSON.parse(JSON.stringify(b.c))); assert.equal(s.parts.length, b.c.parts.length); assert.equal(s.wires.length, b.c.wires.length);
    const da = schritte(l.plan, b); assert.equal(da.length, b.c.parts.length + b.c.wires.length); assert.ok(da.every((x) => x.why));
  });
}
