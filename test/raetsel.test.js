import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { RAETSEL, ARTEN, loesung } from '../src/raetsel/index.js';
import { Beobachter } from '../src/tutorials/beobachter.js';
import { TITLES } from '../src/lexikon/titles.js';
import { advise } from '../src/advisor/index.js';
import { richten } from '../src/advisor/richtung.js';
import { DEFAULT_CODE } from '../src/core/build.js';
import { clashes, isWire } from '../src/core/edit.js';

const T = (n) => (ja) => ({ st: n, ja }), L = (n, lux) => ({ prop: n, k: 'lux', v: lux }), t = T('TASTER');
const SPIEL = { dauerlicht: [t(true), t(false), t(true)], strichpunkt: [t(true), t(false), t(true)], geisterhand: [t(true), t(false)], 'tag-und-nacht': [L('LDR', 1), L('LDR', 800), L('LDR', 1)] };
function spiele(r, x) {
  const { c, n } = x ? r.make(true) : loesung(r), sim = new Sim(); assert.deepEqual(richten(c), [], 'dreht sich nicht von selbst um'); sim.setCircuit(c); assert.equal(sim.setCode(c.code || DEFAULT_CODE), null, r.id);
  const b = new Beobachter(sim, n), lauf = (s) => { for (let i = 0; i < s / 0.016; i++) { sim.advance(0.016, 5000); b.tick(r.soll); } }; lauf(3);
  for (const s of SPIEL[r.id] || []) { if (s.st) { sim.st(n[s.st]).pressed = s.ja; sim.changed(); } else { c.parts.find((p) => p.id === n[s.prop]).props[s.k] = s.v; sim.setCircuit(c); } lauf(1.6); }
  lauf(3); assert.ok(![...sim.states.values()].some((s) => s.broken || s.trip), `${r.id}: nichts geht kaputt`); return { b, c, sim };
}
for (const r of RAETSEL) test(`Fehlersuche: ${r.titel}`, () => {
  assert.ok(spiele(r, true).b.fertig.size < r.soll.length, 'mit Fehler nicht zu schaffen'); const { b, c, sim } = spiele(r, false); assert.equal(b.fertig.size, r.soll.length, `Lösung: ${[...b.fertig]}`);
  const l = loesung(r); assert.ok(l.neu.length + (l.zeile ? 1 : 0) > 0 && (r.art === 'code') === !!l.zeile, 'Unterschied passt zur Art'); assert.ok(r.art === 'strom' ? l.neu.length <= 3 : true, l.neu.length);
  for (const x of [true, false]) { const k = r.make(x).c; assert.ok(!clashes(k, [...k.parts, ...k.wires].filter((o) => isWire(o) || !['board', 'uno'].includes(o.type)).map((o) => o.id)), 'Loch doppelt belegt'); }
  assert.deepEqual(advise({ c, sim, codeError: null, sound: true }).filter((a) => ['fehler', 'warnung'].includes(a.level)).map((a) => a.title), [], 'Lösung ist sauber');
  assert.ok(r.tipps.length === 3 && ARTEN.some(([a]) => a === r.art)); for (const x of r.lex) assert.ok(TITLES[x], x); assert.doesNotMatch(JSON.stringify(r), /[–—]/);
});
