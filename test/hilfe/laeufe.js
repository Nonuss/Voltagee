// Jedes Projekt läuft fehlerfrei. Auf mehrere Dateien verteilt, damit sie gleichzeitig laufen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../../src/core/sim.js';
import { PROJECTS } from '../../src/projects/index.js';
import { advise } from '../../src/advisor/index.js';
import { clashes, isWire, sockets } from '../../src/core/edit.js';

const load = (id) => { const c = PROJECTS.find((p) => p.id === id).make().c, sim = new Sim(); sim.setCircuit(c); const err = sim.setCode(c.code || ''); return { c, sim, err, by: (t, k = 0) => c.parts.filter((p) => p.type === t)[k], go: (s) => { for (let x = 0; x < s; x += 0.02) sim.advance(0.02, 5000); }, e: (p) => sim.elById.get(p.id) }; };
export function laeufe(teil, von) {
  for (const p of PROJECTS.filter((_, i) => i % von === teil)) test(`Projekt ${p.title}`, () => {
    const s = load(p.id), { c, sim } = s; if (s.by('uno')) assert.equal(s.err || null, null); const ids = [...c.parts, ...c.wires].filter((o) => isWire(o) || !['board', 'uno'].includes(o.type)).map((o) => o.id);
    assert.ok(!clashes(c, ids), 'Loch doppelt belegt'); void sockets; const seen = new Set();
    for (let i = 0; i < 30; i++) { s.go(0.3); for (const a of advise({ c, sim, codeError: s.err, sound: true })) if (a.level === 'fehler' || a.level === 'warnung') seen.add(`${a.title}: ${a.text}`); }
    assert.deepEqual([...seen], []); assert.ok(!sim.failed); for (const q of c.parts) assert.ok(!sim.states.get(q.id)?.broken, `${q.type} kaputt`);
    const b = PROJECTS.find((x) => x.id === p.id).make(); assert.equal(b.steps.length, b.c.parts.length + b.c.wires.length); assert.ok(b.steps.every((x) => x.why), 'Schritt ohne Begründung');
  });
}
