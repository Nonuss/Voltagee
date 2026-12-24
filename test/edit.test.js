// Verschieben: Was steckt, bleibt stecken. Was zusammengehört, bleibt zusammen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { byId, ends, isWire, occupancy, shiftWithAll, sockets } from '../src/core/edit.js';
import { kindOf } from '../src/core/terminals.js';
import { key } from '../src/core/geom.js';
import { buildNetlist } from '../src/core/netlist.js';
import { PROJECTS } from '../src/projects/index.js';

// Welche Anschlüsse hängen zusammen? Unabhängig von den Nummern der Knoten
const verbunden = (c) => { const n = buildNetlist(c), m = new Map(); for (const p of c.parts) ends(p).forEach(([x, y], k) => { const q = n.netAt(x, y); if (!m.has(q)) m.set(q, []); m.get(q).push(`${p.id}:${k}`); }); return [...m.values()].map((l) => l.sort().join(' ')).sort(); };

test('Ein Teil mit Kabeln verschieben: eingesteckte Enden bleiben stecken, die Schaltung bleibt dieselbe', () => {
  let n = 0;
  for (const pr of PROJECTS) {
    const { c } = pr.make(), vorher = verbunden(c); assert.ok(vorher.length > 1, pr.id);
    for (const p of c.parts.filter((x) => kindOf(x.type) === 'leads')) {
      const d = structuredClone(c), sock = sockets(d), occ = occupancy(d, new Set([p.id])), alt = p.ends.map((e) => [...e]); shiftWithAll(d, [p.id], 3, -2); const q = byId(d, p.id);
      assert.deepEqual([q.x, q.y], [p.x + 3, p.y - 2]);
      q.ends.forEach((e, k) => assert.deepEqual(e, sock.has(key(...alt[k])) || occ.has(key(...alt[k])) ? alt[k] : [alt[k][0] + 3, alt[k][1] - 2], `${pr.id}, ${p.type}`));
      assert.deepEqual(verbunden(d), vorher, `${pr.id}, ${p.type}`); n++;
    }
  }
  assert.ok(n > 10, String(n));
});
test('Alles zusammen verschieben: jedes Ende wandert mit', () => {
  for (const pr of PROJECTS) {
    const { c } = pr.make(), d = structuredClone(c); shiftWithAll(d, [...c.parts, ...c.wires].map((o) => o.id), 5, 4);
    for (const o of [...c.parts, ...c.wires]) ends(byId(d, o.id)).forEach((e, k) => assert.deepEqual(e.map((x) => Math.round(x * 1e6) / 1e6), ends(o)[k].map((x, i) => Math.round((x + [5, 4][i]) * 1e6) / 1e6), `${pr.id}, ${o.type || (isWire(o) && 'Kabel')}`));
  }
});
test('Das Brett verschieben nimmt mit, was darin steckt, und lässt die Verbindungen heil', () => {
  for (const pr of PROJECTS) for (const h of ['board', 'uno']) {
    const { c } = pr.make(), p = c.parts.find((x) => x.type === h); if (!p) continue; const d = structuredClone(c); shiftWithAll(d, [p.id], 0, h === 'uno' ? 40 : -40); assert.deepEqual(verbunden(d), verbunden(c), `${pr.id}, ${h}`);
  }
});
