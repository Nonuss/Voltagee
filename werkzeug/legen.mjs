// Legt die Aufbauten aller Tutorials und schreibt sie nach src/tutorials/aufbau.json:  npm run legen
// Nur einzelne neu legen:  npm run legen fahrwerk lichtleiste
import { readFileSync, writeFileSync } from 'node:fs';
import { TUTORIALS } from '../src/tutorials/index.js';
import { planVon } from '../src/tutorials/plan.js';
import { baue, schritte } from '../src/agent/plan.js';

const ziel = new URL('../src/tutorials/aufbau.json', import.meta.url), nur = process.argv.slice(2), alt = nur.length ? JSON.parse(readFileSync(ziel)) : {}, alles = {};
for (const t of TUTORIALS) {
  if (alt[t.id] && !nur.includes(t.id)) { alles[t.id] = alt[t.id]; continue; }
  const { plan, meldungen } = planVon(t); if (!plan) { console.error(t.id, meldungen); process.exit(1); }
  const b = baue(plan, { versuche: 160 }); if (!b.ok) { console.error(t.id, b.meldung); process.exit(1); }
  const neu = new Map([...b.c.parts, ...b.c.wires].map((o, i) => [o.id, `${t.id}-${i}`])), r = (v) => Math.round(v * 100) / 100, pt = (p) => p.map(r), steps = schritte(plan, b).map((s) => ({ ...s, id: neu.get(s.id) }));
  alles[t.id] = { parts: b.c.parts.map((p) => ({ ...p, id: neu.get(p.id), ...(p.ends ? { ends: p.ends.map(pt) } : {}) })), wires: b.c.wires.map((w) => ({ ...w, id: neu.get(w.id), a: pt(w.a), b: pt(w.b) })), namen: Object.fromEntries([...b.namen].map(([id, n]) => [n, neu.get(id)])), steps };
  console.log(t.id.padEnd(18), b.c.parts[0].props.size, `${b.c.parts.length} Teile, ${b.c.wires.length} Kabel`, b.kosten.toFixed(1));
}
writeFileSync(ziel, JSON.stringify(alles));
