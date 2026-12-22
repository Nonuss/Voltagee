// Aus der Lage der Teile wird die Verdrahtung: Orte (Federn oder freie Punkte) und Netze
import { boardHoles, key, dist } from './geom.js';
import { terminals, linksOf } from './terminals.js';

export function buildNetlist(c) {
  const holes = new Map(); // key -> {board, strip, name, site}
  for (const b of c.parts) if (b.type === 'board') for (const h of boardHoles(b.props.size)) holes.set(key(b.x + h.x, b.y + h.y), { board: b.id, strip: h.strip, name: h.name, site: `${b.id}/${h.strip}`, x: b.x + h.x, y: b.y + h.y });
  const siteAt = (x, y) => holes.get(key(x, y))?.site ?? `p:${key(x, y)}`;
  const parent = new Map();
  const find = (s) => { let r = s; while (parent.get(r) !== r) { if (!parent.has(r)) { parent.set(r, r); return r; } r = parent.get(r); } while (parent.get(s) !== r) { const n = parent.get(s); parent.set(s, r); s = n; } return r; };
  const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent.set(a, b); };
  const contacts = []; // jeder Anschluss an einem Ort
  const at = new Map(); // key -> contacts
  const add = (x, y, o) => { const k = key(x, y), s = siteAt(x, y); find(s); const ct = { ...o, x, y, key: k, site: s }; contacts.push(ct); (at.get(k) || at.set(k, []).get(k)).push(ct); return ct; };
  const partCt = new Map(), wires = [], bonds = [];
  for (const p of c.parts) {
    if (p.type === 'board') continue;
    const t = terminals(p).map(([x, y], i) => add(x, y, { part: p.id, term: i }));
    partCt.set(p.id, t);
    for (const [a, b] of linksOf(p)) { bonds.push({ a: t[a], b: t[b], g: 1 / 0.01, part: p.id }); union(t[a].site, t[b].site); }
  }
  for (const w of c.wires) {
    const a = add(...w.a, { wire: w.id, end: 0 }), b = add(...w.b, { wire: w.id, end: 1 });
    const o = { a, b, g: 1 / (0.01 + 0.002 * dist(w.a, w.b)), wire: w.id };
    wires.push(o); bonds.push(o); union(a.site, b.site);
  }
  const netOf = new Map(), nets = [];
  for (const ct of contacts) {
    const r = find(ct.site);
    if (!netOf.has(r)) { netOf.set(r, nets.length); nets.push({ id: nets.length, contacts: [], sites: new Set() }); }
    ct.net = netOf.get(r); nets[ct.net].contacts.push(ct); nets[ct.net].sites.add(ct.site);
  }
  const netAtSite = (s) => (parent.has(s) ? netOf.get(find(s)) ?? -1 : -1);
  return { holes, contacts, at, partCt, wires, bonds, nets, siteAt, netAtSite, netAt: (x, y) => netAtSite(siteAt(x, y)) };
}
