// Änderungen am Aufbau: einsetzen, verschieben, drehen, prüfen. Ohne Oberfläche, damit Tests und Vorschläge sie nutzen können.
import { boardHoles, key, rotate, dist } from './geom.js';
import { SHAPE, terminals, kindOf } from './terminals.js';
import { UNO_PINS } from './elements.js';
import { CATALOG, defaults } from '../parts/catalog.js';
import { uid } from './build.js';

export const byId = (c, id) => c.parts.find((p) => p.id === id) || c.wires.find((w) => w.id === id);
export const isWire = (o) => !!o && Array.isArray(o.a);

// Steckplätze: Löcher der Bretter und Buchsen am Arduino. In jeden passt genau ein Draht.
export function sockets(c) {
  const m = new Map();
  for (const p of c.parts) {
    if (p.type === 'board') for (const h of boardHoles(p.props.size)) m.set(key(p.x + h.x, p.y + h.y), { x: p.x + h.x, y: p.y + h.y, owner: p.id, strip: h.strip, name: h.name, site: `${p.id}/${h.strip}` });
    if (p.type === 'uno') UNO_PINS.forEach(([name, x, y], i) => { if (name !== 'NC') m.set(key(p.x + x, p.y + y), { x: p.x + x, y: p.y + y, owner: p.id, pin: i, name }); });
  }
  return m;
}
export function ends(o) { return isWire(o) ? [o.a, o.b] : o.type === 'uno' || o.type === 'board' ? [] : terminals(o); }
export function occupancy(c, skip = new Set()) {
  const m = new Map();
  for (const o of [...c.parts, ...c.wires]) if (!skip.has(o.id)) ends(o).forEach(([x, y], k) => { const q = key(x, y); if (!m.has(q)) m.set(q, []); m.get(q).push({ id: o.id, k }); });
  return m;
}
// Alles, was in einem Brett oder Arduino steckt
export function plugged(c, host) {
  const s = new Set(); for (const [k, h] of sockets({ parts: [host], wires: [] })) { void h; s.add(k); }
  const full = [], loose = [];
  for (const o of [...c.parts, ...c.wires]) {
    if (o.id === host.id || o.type === 'board' || o.type === 'uno') continue;
    const e = ends(o), inn = e.map(([x, y]) => s.has(key(x, y)));
    if (!isWire(o) && kindOf(o.type) === 'fixed') { if (inn.some(Boolean)) full.push(o); } else if (!isWire(o) && kindOf(o.type) === 'ends' && inn.every(Boolean)) full.push(o);
    else inn.forEach((v, k) => v && loose.push([o, k]));
  }
  return { full, loose };
}
// Kabelenden, die frei auf der Matte an den Beinen eines Teils hängen
export function clipped(c, p, sock) {
  const t = new Set(ends(p).map(([x, y]) => key(x, y)).filter((k) => !sock.has(k))), out = [];
  for (const w of c.wires) [w.a, w.b].forEach((e, k) => t.has(key(...e)) && out.push([w, k]));
  return out;
}
export const setEnd = (o, k, pt) => { if (isWire(o)) o[k ? 'b' : 'a'] = [...pt]; else o.ends[k] = [...pt]; };
export function shift(o, dx, dy) {
  if (isWire(o)) { o.a = [o.a[0] + dx, o.a[1] + dy]; o.b = [o.b[0] + dx, o.b[1] + dy]; return; }
  o.x += dx; o.y += dy; if (o.ends) o.ends = o.ends.map(([x, y]) => [x + dx, y + dy]);
}
export function shiftWithAll(c, ids, dx, dy) {
  const sock = sockets(c), moved = new Set(), endMoves = new Map();
  const haengt = (o) => !isWire(o) && !!o.ends && kindOf(o.type) === 'leads';
  const add = (o) => { if (moved.has(o.id)) return; moved.add(o.id); if (o.type === 'board' || o.type === 'uno') { const g = plugged(c, o); g.full.forEach(add); g.loose.forEach(([q, k]) => endMoves.set(`${q.id}:${k}`, [q, k])); } else if (!isWire(o) && !haengt(o)) clipped(c, o, sock).forEach(([q, k]) => endMoves.set(`${q.id}:${k}`, [q, k])); };
  for (const id of ids) { const o = byId(c, id); if (o) add(o); }
  for (const [q, k] of endMoves.values()) if (!moved.has(q.id)) { const e = ends(q)[k]; setEnd(q, k, [e[0] + dx, e[1] + dy]); }
  // Batterie, Motor und Module hängen an Kabeln: Was eingesteckt oder angeklemmt ist, bleibt, wo es ist. Nur Gehäuse und freie Enden wandern
  const occ = occupancy(c, moved), fest = (o) => (haengt(o) ? o.ends.map((e) => { const q = key(...e), h = sock.get(q); return (h && !moved.has(h.owner)) || occ.has(q) ? [...e] : null; }) : []);
  for (const id of moved) { const o = byId(c, id), f = fest(o); shift(o, dx, dy); f.forEach((e, k) => e && setEnd(o, k, e)); }
  return moved;
}
export function turn(p) {
  const s = SHAPE[p.type]; if (s.norot || s.kind === 'board') return false;
  if (s.kind === 'ends') { const [a, b] = p.ends, [dx, dy] = rotate(b[0] - a[0], b[1] - a[1], 1); p.ends = [a, [a[0] + dx, a[1] + dy]]; } else p.rot = ((p.rot || 0) + 1) % 4;
  return true;
}
export const flip = (p) => { if (p.ends) p.ends = [...p.ends].reverse(); };
export function remove(c, ids) {
  const s = new Set(ids);
  c.parts = c.parts.filter((p) => !s.has(p.id)); c.wires = c.wires.filter((w) => !s.has(w.id));
}
// Steckt eines der Beine in einem Loch, das schon belegt ist?
export function clashes(c, ids) {
  const s = new Set(ids), sock = sockets(c), occ = occupancy(c, s), own = new Set();
  for (const id of s) { const o = byId(c, id); if (!o) continue; for (const e of ends(o)) { const k = key(...e); if (sock.has(k) && (occ.has(k) || own.has(k))) return true; own.add(k); } }
  return false;
}
// Freies Loch in derselben Fünferreihe oder Schiene, möglichst nah
export function freeIn(c, site, near, taken = new Set(), skip) {
  const occ = occupancy(c, skip); let best = null, bd = 1e9;
  for (const [k, h] of sockets(c)) if (h.site === site && !occ.has(k) && !taken.has(k)) { const d = near ? dist(near, [h.x, h.y]) : 0; if (d < bd) { bd = d; best = [h.x, h.y]; } }
  return best;
}
// Beine, die auf ein belegtes Loch fallen, in ein freies Nachbarloch setzen
export function settle(c, o) {
  const sock = sockets(c), occ = occupancy(c, new Set([o.id])), own = new Set();
  const e = ends(o); if (!isWire(o) && kindOf(o.type) === 'fixed') return !clashes(c, [o.id]);
  for (let k = 0; k < e.length; k++) {
    const q = key(...e[k]), h = sock.get(q);
    if (h && (occ.has(q) || own.has(q))) {
      const f = h.site && freeIn(c, h.site, e[k], own, new Set([o.id])); if (!f) return false;
      setEnd(o, k, f); own.add(key(...f));
    } else own.add(q);
  }
  return true;
}
export function wireColor(c, a, b) {
  const sock = sockets(c), rail = (p) => { const h = sock.get(key(...p)); return h ? (h.strip || h.name) : ''; };
  const n = [rail(a), rail(b)];
  if (n.some((s) => /^-|^GND/.test(s))) return 'schwarz';
  if (n.some((s) => /^\+|^5V|^3.3V|^VIN/.test(s))) return 'rot';
  const used = c.wires.map((w) => w.color), pal = ['gelb', 'gruen', 'blau', 'orange', 'weiss', 'violett'];
  return pal.reduce((m, x) => (used.filter((u) => u === x).length < used.filter((u) => u === m).length ? x : m), pal[0]);
}
export function addWire(c, a, b, color) { const w = { id: uid('w'), a: [...a], b: [...b], color: color || wireColor(c, a, b) }; c.wires.push(w); return w; }
export function duplicate(c, ids) {
  const sock = sockets(c), out = [];
  const src = ids.map((id) => byId(c, id)).filter((o) => o && o.type !== 'uno');
  for (const [dx, dy] of [[0, 1], [1, 0], [2, 0], [3, 0], [0, 2], [0, -2], [5, 0], [-3, 0], [8, 0], [0, 7], [0, -7], [12, 0], [0, 22], [34, 0]]) {
    const cp = src.map((o) => { const q = structuredClone(o); q.id = uid(isWire(o) ? 'w' : o.type[0]); shift(q, dx, dy); return q; });
    const t = { parts: [...c.parts, ...cp.filter((o) => !isWire(o))], wires: [...c.wires, ...cp.filter(isWire)] };
    const off = cp.some((o) => !isWire(o) && ends(o).some((e, k) => sock.has(key(...ends(src[cp.indexOf(o)])[k])) !== sock.has(key(...e))));
    if (off || clashes(t, cp.map((o) => o.id))) continue;
    c.parts = t.parts; c.wires = t.wires; out.push(...cp.map((o) => o.id)); break;
  }
  return out;
}
export function bounds(c) {
  let a = 1e9, b = 1e9, x = -1e9, y = -1e9; const add = (x1, y1, x2, y2) => { a = Math.min(a, x1); b = Math.min(b, y1); x = Math.max(x, x2); y = Math.max(y, y2); };
  for (const p of c.parts) {
    if (p.type === 'board') add(p.x - 1.4, p.y - 1.4, p.x + (p.props.size === '830' ? 63.3 : 30.3), p.y + 20.4);
    else if (p.type === 'uno') add(p.x - 6, p.y, p.x + 27, p.y + 21);
    else { const s = SHAPE[p.type]; for (const [u, v] of ends(p)) add(u - 0.6, v - 0.6, u + 0.6, v + 0.6); if (s.kind === 'leads') add(p.x - s.size[0] / 2, p.y - s.size[1] / 2, p.x + s.size[0] / 2, p.y + s.size[1] / 2); if (p.type === 'lcd') add(p.x - 15, p.y - 11, p.x + 18, p.y + 1); if (p.type === 'sonar') add(p.x - 8, p.y - 7, p.x + 11, p.y + 1); if (['relay', 'mosfet'].includes(p.type)) add(p.x - 1.2, p.y - 6.5, p.x + 5.2, p.y); }
  }
  for (const w of c.wires) for (const [u, v] of [w.a, w.b]) add(u - 0.5, v - 0.5, u + 0.5, v + 0.5);
  return a > x ? { x: -4, y: -4, w: 40, h: 28, empty: true } : { x: a, y: b, w: x - a, h: y - b };
}

// Fremde Daten (geteilte Links, Dateien) prüfen: nur bekannte Teile und erlaubte Werte
const COLORS = ['rot', 'schwarz', 'gelb', 'gruen', 'blau', 'orange', 'weiss', 'violett', 'braun', 'grau'];
export function sanitize(raw) {
  if (!raw || !Array.isArray(raw.parts) || !Array.isArray(raw.wires)) throw new Error('Diese Datei enthält keinen Voltagee-Aufbau.');
  const num = (v, a = -2000, b = 2000) => { v = +v; if (!Number.isFinite(v)) throw new Error('Der Aufbau enthält ungültige Zahlen.'); return Math.min(b, Math.max(a, Math.round(v * 100) / 100)); };
  const pt = (e) => [num(e?.[0]), num(e?.[1])];
  const out = { parts: [], wires: [], code: typeof raw.code === 'string' ? raw.code.slice(0, 40000) : '' };
  let unos = 0;
  for (const r of raw.parts.slice(0, 400)) {
    if (!Object.hasOwn(CATALOG, r?.type)) continue; if (r.type === 'uno' && unos++) continue;
    const d = CATALOG[r.type], props = defaults(r.type), s = SHAPE[r.type], q = r.props || {};
    for (const [k, , kind, o] of d.fields || []) {
      if (kind === 'select') { const v = o.find(([x]) => String(x) === String(q[k])); if (v) props[k] = v[0]; }
      else if (kind === 'bool') props[k] = !!(q[k] ?? props[k]);
      else if (kind === 'preset') { const v = o.find(([, x]) => Object.keys(x).every((m) => +q[m] === x[m])); if (v) Object.assign(props, v[1]); }
      else if (q[k] !== undefined && Number.isFinite(+q[k])) props[k] = Math.min(o[1], Math.max(o[0], +q[k]));
    }
    const p = { id: uid(r.type[0]), type: r.type, x: num(r.x), y: num(r.y), rot: s.norot ? 0 : ((Math.round(+r.rot) || 0) % 4 + 4) % 4, props };
    if (r.fest === true && ['led', 'buzzer'].includes(r.type)) p.fest = true;
    if (s.def) { if (!Array.isArray(r.ends) || r.ends.length !== s.def.length) continue; p.ends = r.ends.map(pt); }
    out.parts.push(p);
  }
  for (const w of raw.wires.slice(0, 800)) { const o = { id: uid('w'), a: pt(w.a), b: pt(w.b), color: COLORS.includes(w.color) ? w.color : 'gelb' }; if (Array.isArray(w.bend)) o.bend = pt(w.bend); if (dist(o.a, o.b) > 0.01) out.wires.push(o); }
  return out;
}
