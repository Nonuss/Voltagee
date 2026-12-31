// Werkbank: zeichnet den Aufbau und nimmt alle Eingaben entgegen
import { U, key, dist, rotate, wireCurve } from '../core/geom.js';
import { SHAPE, terminals, kindOf, bodyCenter, isStand } from '../core/terminals.js';
import { DEFS, EXTRA_DEFS, drawPart, wireSvg, updatePart, curveD } from '../parts/draw.js';
import { makePart } from '../core/build.js';
import { byId, isWire, sockets, occupancy, ends, setEnd, shiftWithAll, settle, freeIn, addWire, clashes, bounds, turn, remove, duplicate, clipped } from '../core/edit.js';
import { CATALOG, si, pinNames } from '../parts/catalog.js';
import { umpolen } from '../advisor/richtung.js';
import { netText, curText, dropText, wireText } from './werte.js';
import { umriss } from './umriss.js';
import { app, on, emit, commit, select, setProp, snapshot, changed, toast } from './app.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
export const view = { x: 0, y: 0, k: 1, tilt: 0, px: 0, py: 0, w: 800, h: 600 };
let root, svg, world, night, gBoard, gLie, gPart, gWire, gOver, tip, nodes = new Map(), contacts = [], sock = new Map(), M = [1, 0, 0, 1, 0, 0], drag = null, pend = null, placing = null, hover = null, ghosts = null, targets = [], marken = { s: '|', ids: [], art: '' };
const ptrs = new Map();
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

function matrix() {
  const t = view.tilt, a = -0.5 * t, s = 1 - 0.42 * t, k = view.k, c = Math.cos(a), n = Math.sin(a), { px, py } = view;
  M = [k * c, k * n * s, -k * n, k * c * s, 0, 0];
  M[4] = view.x + k * px - (M[0] * px + M[2] * py); M[5] = view.y + k * py - (M[1] * px + M[3] * py);
}
export const HEIGHT = 34; // Pixel je Volt in der Höhenansicht (wird an die höchste Spannung angepasst)
export const proj = (x, y, z = 0) => { const X = x * U, Y = y * U; return [M[0] * X + M[2] * Y + M[4], M[1] * X + M[3] * Y + M[5] - z * view.tilt * view.k]; };
export const unproj = (sx, sy) => { const d = M[0] * M[3] - M[1] * M[2], u = sx - M[4], v = sy - M[5]; return [(M[3] * u - M[2] * v) / d / U, (M[0] * v - M[1] * u) / d / U]; };
function applyView() { matrix(); const g = U * view.k * (view.k < 0.5 ? 5 : 1); root.style.backgroundSize = `${g}px ${g}px`; root.style.backgroundPosition = `${view.x % g}px ${view.y % g}px`; world.setAttribute('transform', `matrix(${M.map((v) => v.toFixed(5)).join(' ')})`); placeQuick(); emit('viewport'); }
const local = (e) => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

export function zoomAt(f, sx = view.w / 2, sy = view.h / 2) {
  const k = Math.min(4, Math.max(0.16, view.k * f)); f = k / view.k;
  // view.x bezieht sich auf den Nullpunkt der ungekippten Ebene
  view.x = sx - (sx - view.x) * f; view.y = sy - (sy - view.y) * f; view.k = k; view.auto = false; applyView();
}
let anim;
function animateTo(t, ms = 420) {
  view.auto = false; cancelAnimationFrame(anim); const s = { ...view }, t0 = performance.now(); if (reduce.matches) ms = 1;
  const f = (now) => { const u = Math.min(1, (now - t0) / ms), e = 1 - (1 - u) ** 4; for (const k in t) view[k] = s[k] + (t[k] - s[k]) * e; applyView(); if (u < 1) anim = requestAnimationFrame(f); };
  anim = requestAnimationFrame(f);
}
export function fit(instant, box) {
  const b = box || bounds(app.c), pad = Math.min(48, view.w * 0.06), tilt = app.view === 'strom' && app.tilt ? 1 : 0;
  const cx = (b.x + b.w / 2) * U, cy = (b.y + b.h / 2) * U;
  const a = -0.5 * tilt, sq = 1 - 0.42 * tilt, bw = b.w * U, bh = b.h * U;
  const W = Math.abs(Math.cos(a)) * bw + Math.abs(Math.sin(a)) * bh, H = (Math.abs(Math.sin(a)) * bw + Math.abs(Math.cos(a)) * bh) * sq + tilt * 180;
  const k = Math.min(2.2, Math.max(0.16, Math.min((view.w - pad * 2) / W, (view.h - pad * 2) / H)));
  const t = { px: cx, py: cy, k, x: view.w / 2 - k * cx, y: view.h / 2 - k * cy + tilt * 60 * k, tilt };
  if (instant) { cancelAnimationFrame(anim); Object.assign(view, t); applyView(); } else animateTo(t, 560);
  view.auto = true; view.box = box; // bleibt eingepasst, bis jemand selbst schiebt oder zoomt
}

// ---------- Zeichnen ----------
function render() {
  const seen = new Set();
  const put = (layer, o, html) => {
    seen.add(o.id); let n = nodes.get(o.id); const sig = JSON.stringify(o, (k, v) => (['pos', 'lux', 'temp', 'dist', 'hold', 'on', 'usb'].includes(k) ? undefined : v));
    if (!n) { const g = el('g', { 'data-id': o.id, class: isWire(o) ? 'w' : `p p-${o.type}` }); layer.append(g); nodes.set(o.id, (n = { g })); }
    if (n.sig !== sig) { n.sig = sig; n.g.innerHTML = html(); n.g.__q = null; n.g.__bk = undefined; n.g.__shape = null; }
    n.g.classList.toggle('sel', app.sel.has(o.id));
  };
  for (const p of app.c.parts) put(p.type === 'board' || p.type === 'uno' ? gBoard : kindOf(p.type) === 'ends' && !isStand(p.type) ? gLie : gPart, p, () => drawPart(p));
  for (const w of app.c.wires) put(gWire, w, () => { const q = wireCurve(w); return `<path class="hit" d="${curveD(q)}"/>${wireSvg(q, w.color)}${[w.a, w.b].map(([x, y]) => `<circle cx="${x * U}" cy="${y * U}" r="4.4" class="tipend"/>`).join('')}`; });
  for (const [id, n] of nodes) if (!seen.has(id)) { n.g.remove(); nodes.delete(id); }
  sock = sockets(app.c);
  contacts = [...sock.values()].map((h) => ({ x: h.x, y: h.y, h }));
  for (const p of app.c.parts) if (p.type !== 'uno' && p.type !== 'board') terminals(p).forEach(([x, y], k) => { if (!sock.has(key(x, y))) contacts.push({ x, y, p, k }); });
  for (const w of app.c.wires) [w.a, w.b].forEach(([x, y], k) => { if (!sock.has(key(x, y))) contacts.push({ x, y, p: w, k }); });
  overlay();
}
export function updateParts() {
  const { sim } = app;
  for (const p of app.c.parts) if (p.type !== 'board') { const n = nodes.get(p.id); if (n) updatePart(n.g, p, sim.elById.get(p.id), sim.st(p.id), sim); }
  if (hover && app.running) showTip();
}
const circle = (x, y, r, cls) => `<circle cx="${x * U}" cy="${y * U}" r="${r}" class="${cls}"/>`;
function stripRects(site, cls) { let s = ''; for (const h of sock.values()) if (h.site === site) s += `<rect x="${h.x * U - 6.5}" y="${h.y * U - 6.5}" width="13" height="13" rx="2.5" class="${cls}"/>`; return s; }
function overlay() {
  let s = '';
  if (app.view === 'bauen') {
    const hs = [hover?.c, pend?.from, drag?.kind === 'wire' && drag.to].filter(Boolean);
    const nets = new Set();
    for (const h of hs) { const ho = sock.get(key(h.x, h.y)); if (ho?.site) { s += stripRects(ho.site, 'strip'); } const n = app.sim.nl?.netAt(h.x, h.y); if (n >= 0) nets.add(n); s += circle(h.x, h.y, 8, 'ring'); }
    for (const n of nets) for (const site of app.sim.nl.nets[n].sites) { if (site.startsWith('p:')) { const [x, y] = site.slice(2).split(','); s += circle(x / 100, y / 100, 7, 'mate'); } else if (!s.includes(`data-s="${site}"`)) s += `<g data-s="${site}">${stripRects(site, 'mate')}</g>`; }
    if (app.sel.size === 1) { const o = byId(app.c, [...app.sel][0]); if (o && (isWire(o) || o.ends)) ends(o).forEach(([x, y], k) => { s += `<circle cx="${x * U}" cy="${y * U}" r="7" class="handle" data-handle="${k}"/>`; }); }
  }
  if (app.view === 'bauen' && !drag) { const m = marken.ids.map((id) => byId(app.c, id)).filter((o) => o && (marken.art === 'falsch' || !app.sel.has(o.id))); if (m.length) s += `<g class="marke ${marken.art}${performance.now() - marken.seit < 500 ? ' neu' : ''}">${m.map((o) => (isWire(o) ? `<path d="${curveD(wireCurve(o))}"/>` : rand(o))).join('')}</g>`; }
  for (const t of targets) { const o = byId(app.c, t); if (!o) continue; if (isWire(o)) s += `<path d="${curveD(wireCurve(o))}" class="aim"/>`; else for (const [x, y] of o.type === 'uno' ? [[o.x + 13.5, o.y + 10.5]] : terminals(o)) s += circle(x, y, 9, 'aim'); }
  if (ghosts) s += `<g class="ghost${ghosts.bad ? ' bad' : ''}${ghosts.next ? ' next' : ''}">${ghosts.parts.map(drawPart).join('')}${ghosts.wires.map((w) => wireSvg(wireCurve(w), w.color)).join('')}${[...ghosts.parts, ...ghosts.wires].flatMap(ends).map(([x, y]) => circle(x, y, 8, 'aim')).join('')}</g>`;
  if (drag?.kind === 'wire' && drag.to) s += `<g class="ghost live">${wireSvg(wireCurve({ a: [drag.from.x, drag.from.y], b: [drag.to.x, drag.to.y] }), drag.color)}</g>`;
  gOver.innerHTML = s;
}
// Umrandet dauerhaft, worum es in der wichtigsten Meldung geht. art: 'falsch' oder 'fehlt'
export function mark(ids, art) { const s = `${art}|${ids.join()}`; if (s === marken.s) return; marken = { s, ids, art, seit: performance.now() }; overlay(); }
const rand = (o) => { const { x, y, w, h } = umriss(o), m = 0.35; return `<rect x="${(x - m) * U}" y="${(y - m) * U}" width="${(w + 2 * m) * U}" height="${(h + 2 * m) * U}" rx="9"/>`; };
export function showGhost(g) { ghosts = g; overlay(); }
export const ghostNow = () => ghosts;
export function aim(ids) { targets = ids || []; overlay(); }

// ---------- Hinweis an der Maus ----------
function showTip(sx, sy) {
  if (!hover || drag) { tip.hidden = true; return; }
  if (sx !== undefined) { hover.sx = sx; hover.sy = sy; }
  const { sim } = app, f = (net) => netText(sim, net); let t = '';
  if (hover.c) {
    const { h, p, k } = hover.c, net = sim.nl?.netAt(hover.c.x, hover.c.y);
    t = h ? (h.strip ? `Loch ${h.name.replace(/^([+-])o/, '$1 oben, ').replace(/^([+-])u/, '$1 unten, ').replace('-', '−')}` : `Pin ${h.name.replace(/^GND\d/, 'GND').replace(/^D/, '')}`) : isWire(p) ? 'Kabelende' : `${CATALOG[p.type].name}, ${pinNames(p)[k]}`;
    if (net >= 0 && sim.idx[net] !== undefined && sim.vMean) t += `<b class="u">${f(net)}</b>`;
  } else if (hover.id) {
    const o = byId(app.c, hover.id); if (!o) return;
    if (isWire(o)) { t = 'Kabel'; const n = sim.nl.netAt(...o.a); if (app.view === 'strom') t += `<b class="i">${wireText(sim, o.id)}</b><b class="u">${n >= 0 ? f(n) : ''}</b>`; }
    else { const c = CATALOG[o.type], l = c.label?.(o.props); t = `${c.name}${l ? `, ${l}` : ''}`; const e = sim.elById.get(o.id); if (app.view === 'strom' && e && e.n.length === 2) t += `<b class="i">${curText(e)}</b><b class="u">${dropText(e)}</b>`; if (sim.st(o.id).broken) t += '<b class="bad">kaputt</b>'; }
  }
  if (tip.__t !== t) { tip.__t = t; tip.innerHTML = t; }
  tip.hidden = !t; const w = tip.offsetWidth; tip.style.transform = `translate(${Math.min(view.w - w - 8, Math.max(8, hover.sx + 14))}px,${hover.sy > 60 ? hover.sy - 38 : hover.sy + 22}px)`;
}

// ---------- Eingaben ----------
const reach = (e) => Math.max(0.5, (e.pointerType === 'touch' ? 17 : 8) / (U * view.k));
function nearest(pt, r, skip) { let b = null, bd = r; for (const c of contacts) { if (skip && c.p?.id === skip) continue; const d = dist(pt, [c.x, c.y]); if (d < bd) { bd = d; b = c; } } return b; }
const snap = (pt, r, skip) => { const c = nearest(pt, r, skip); return c ? { x: c.x, y: c.y, c } : { x: Math.round(pt[0]), y: Math.round(pt[1]) }; };

const mehr = new Map(); // zusätzlich gedrückte Taster, je Finger einer
function down(e) {
  if (e.button > 1) return;
  if (e.target.closest?.('.quick, .hud, .empty')) return;
  root.classList.add('zeigt'); root.focus({ preventScroll: true });
  if (root.classList.contains('picking')) { const c = nearest(unproj(...local(e)), 1.2); if (c) emit('probe', { x: c.x, y: c.y, name: c.h ? (c.h.strip ? `Loch ${c.h.name.replace('-', '−')}` : `Pin ${c.h.name.replace(/^D/, '')}`) : 'Anschluss' }); e.preventDefault(); return; }
  // Ein weiterer Finger auf einem Taster drückt ihn dazu, solange der erste einen Taster oder Knüppel hält
  if (mehr.size || (ptrs.size === 1 && drag && (drag.kind === 'stick' || (drag.press && !drag.moved)))) {
    const q = byId(app.c, e.target.closest?.('[data-id]')?.dataset.id), pr = q?.type === 'button' && pressable(q, e); if (pr) { mehr.set(e.pointerId, pr); root.setPointerCapture(e.pointerId); pr.down(); return; }
  }
  const s = local(e); ptrs.set(e.pointerId, s); root.setPointerCapture(e.pointerId); cancelAnimationFrame(anim);
  if (ptrs.size === 2) { if (drag?.press && !drag.moved) drag.press.up(false); if (drag?.undoable || drag?.kind === 'stick') cancelDrag(); drag = { kind: 'pinch' }; hover = null; showTip(); return; }
  if (ptrs.size > 2) return;
  const pt = unproj(...s), base = { s, pt, moved: false, touch: e.pointerType === 'touch' };
  if (e.button === 1 || e.altKey) { drag = { ...base, kind: 'pan', v: { ...view } }; return; }
  const id = e.target.closest?.('[data-id]')?.dataset.id, o = id && byId(app.c, id), host = !o || o.type === 'board' || o.type === 'uno';
  const press = o && pressable(o, e, pt);
  if (o?.type === 'pot' && e.target.closest('.knob') && !placing && !pend) { const q = rotate(2, -1.8, o.rot), c = [o.x + q[0], o.y + q[1]]; drag = { ...base, kind: 'turn', o, c, a: Math.atan2(pt[1] - c[1], pt[0] - c[0]), pos: o.props.pos, tap: o.id }; return; }
  if (o?.type === 'joystick' && e.target.closest('.knob, .griff') && !placing && !pend && !app.wireMode) { // ziehen kippt den Knüppel, tippen oder halten drückt ihn
    const q = rotate(0, -1.1, o.rot), st = app.sim.st(o.id), an = (x) => { st.pressed = x; app.sim.changed(); }; drag = { ...base, kind: 'stick', o, c: [o.x + q[0], o.y + q[1]], st, an, uhr: setTimeout(() => { an(true); emit('press'); }, 450) }; return; // erst wer ruhig hält, drückt
  }
  if (app.view === 'strom') { drag = { ...base, kind: 'look', id, press, v: { ...view } }; if (press) press.down(); return; }
  if (placing) { placing.at = pt; drag = { ...base, kind: 'place' }; movePlacing(pt, e); return; }
  const hd = e.target.dataset?.handle;
  if (hd !== undefined && app.sel.size === 1) { const q = byId(app.c, [...app.sel][0]); drag = { ...base, kind: 'end', o: q, k: +hd, before: JSON.stringify(app.c) }; return; }
  const c = nearest(pt, reach(e)), occ = c && occupancy(app.c).get(key(c.x, c.y));
  if (pend) { const f = pend.from, to = c || snap(pt, 0.9); pend = null; if (dist([f.x, f.y], [to.x, to.y]) > 0.4) return finishWire(f, to); overlay(); return; }
  if (c && !press) {
    if (occ && c.h) { const m = occ.map(({ id: i, k }) => [byId(app.c, i), k]).find(([q]) => isWire(q) || q.ends); if (m && (host || o === m[0])) { drag = { ...base, kind: 'end', o: m[0], k: m[1], before: JSON.stringify(app.c), tap: m[0].id }; return; } }
    else if (host || o?.id === c.p?.id) {
      if (c.p && !app.wireMode && (isWire(c.p) || kindOf(c.p.type) === 'leads')) { drag = { ...base, kind: 'end', o: c.p, k: c.k, before: JSON.stringify(app.c), tap: c.p.id }; return; }
      if (base.touch && !app.wireMode && host) { drag = { ...base, kind: 'pan', v: { ...view }, from: c, tap: c.p?.id }; return; } // mit dem Finger: wischen schiebt, tippen setzt ein Kabel
      drag = { ...base, kind: 'wire', from: c, tap: c.p?.id, color: 'gelb' }; return;
    }
  }
  if (app.wireMode && host) { drag = { ...base, kind: 'wire', from: snap(pt, 0.9), color: 'gelb' }; return; }
  if (o && base.touch && host && !press && !app.sel.has(o.id)) { drag = { ...base, kind: 'pan', v: { ...view }, tap: o.id }; return; }
  if (o) { drag = { ...base, kind: isWire(o) ? 'bend' : 'part', o, tap: o.id, press, add: e.shiftKey, before: JSON.stringify(app.c), dx: 0, dy: 0 }; if (press) press.down(); return; }
  drag = { ...base, kind: 'pan', v: { ...view }, clear: true };
}
function pressable(o, e) {
  const st = app.sim.st(o.id);
  if (o.type === 'button' && e.target.closest('.cap')) return { down: () => { st.pressed = true; app.sim.changed(); emit('press'); }, up: () => { st.pressed = false; app.sim.changed(); } };
  if (o.type === 'uno' && e.target.closest('.reset')) return { down() {}, up: (ok) => { if (ok) { app.sim.resetUno(); toast('Das Programm startet neu.'); } } };
  if (o.type === 'slide') return { down() {}, up: (ok) => ok && setProp(o.id, 'on', !o.props.on) };
  if (app.sim.st(o.id).broken) return null;
  return null;
}
function move(e) {
  if (mehr.has(e.pointerId)) return;
  const s = local(e);
  if (!ptrs.has(e.pointerId)) { if (e.pointerType !== 'touch') hoverAt(e, s); return; }
  const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, s); if (!drag) return;
  if (drag.kind === 'pinch') { const [a, b] = [...ptrs.values()]; if (!b) return; const o = [...ptrs.entries()].find(([id]) => id !== e.pointerId)[1]; const d0 = Math.hypot(prev[0] - o[0], prev[1] - o[1]) || 1, d1 = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (s[0] + o[0]) / 2, my = (s[1] + o[1]) / 2; view.x += (s[0] - prev[0]) / 2; view.y += (s[1] - prev[1]) / 2; zoomAt(d1 / d0, mx, my); return; }
  const mvd = Math.hypot(s[0] - drag.s[0], s[1] - drag.s[1]);
  if (!drag.moved) { if (mvd < (drag.kind === 'stick' ? 3 : drag.touch ? 9 : 4)) return; drag.moved = true; hover = null; tip.hidden = true; root.classList.add('dragging'); if (drag.press && drag.kind === 'part') drag.press.up(false); if (drag.press && drag.kind !== 'look') drag.press = null; if (drag.kind === 'look' && !drag.press) drag.kind = 'pan'; }
  const pt = unproj(...s);
  if (drag.kind === 'pan') { view.auto = false; view.x = drag.v.x + s[0] - drag.s[0]; view.y = drag.v.y + s[1] - drag.s[1]; applyView(); }
  else if (drag.kind === 'stick') {
    clearTimeout(drag.uhr); let [x, y] = rotate((pt[0] - drag.pt[0]) / 1.3, (pt[1] - drag.pt[1]) / 1.3, -drag.o.rot); const r = Math.hypot(x, y); if (r > 1) { x /= r; y /= r; } drag.st.zx = x; drag.st.zy = y; app.sim.changed();
  }
  else if (drag.kind === 'turn') {
    const a = Math.atan2(pt[1] - drag.c[1], pt[0] - drag.c[0]); let da = a - drag.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; drag.a = a;
    if (!drag.snap) { snapshot(); drag.snap = true; } drag.pos += da / (1.5 * Math.PI); const o = byId(app.c, drag.o.id); if (o) setProp(o.id, 'pos', Math.round(Math.min(1, Math.max(0, drag.pos)) * 100) / 100, true); drag.pos = Math.min(1.08, Math.max(-0.08, drag.pos));
  }
  else if (drag.kind === 'place') movePlacing(pt, e);
  else if (drag.kind === 'wire') { const t = snap(pt, 0.9); drag.to = t; drag.color = wireTint(drag.from, t); overlay(); }
  else if (drag.kind === 'end') { drag.undoable = true; const t = snap(pt, 0.9, drag.o.id); const old = ends(drag.o)[drag.k]; if (key(...old) !== key(t.x, t.y)) { setEnd(drag.o, drag.k, [t.x, t.y]); if (drag.o.bend) delete drag.o.bend; render(); } }
  else if (drag.kind === 'bend') { drag.undoable = true; const w = drag.o; w.bend = [pt[0] - (w.a[0] + w.b[0]) / 2, pt[1] - (w.a[1] + w.b[1]) / 2]; render(); }
  else if (drag.kind === 'part') {
    drag.undoable = true; const ids = app.sel.has(drag.o.id) ? [...app.sel] : [drag.o.id];
    const nx = Math.round(pt[0] - drag.pt[0]), ny = Math.round(pt[1] - drag.pt[1]);
    if (nx !== drag.dx || ny !== drag.dy) { if (!drag.moving) { drag.moving = shiftWithAll(app.c, ids, 0, 0); } moveBy(ids, nx - drag.dx, ny - drag.dy); drag.dx = nx; drag.dy = ny; render(); for (const id of ids) nodes.get(id)?.g.classList.toggle('bad', clashes(app.c, [id])); }
  }
}
// Beim Ziehen bleiben die Begleiter vom Anfang der Bewegung dieselben
function moveBy(ids, dx, dy) {
  if (!drag.group) {
    const before = JSON.parse(drag.before); const g = new Map(); void before;
    const ref = structuredClone(app.c); shiftWithAll(ref, ids, 1000, 0);
    const chk = (o, q) => { const a = ends(o), b = ends(q); const ks = a.map((v, i) => Math.abs(b[i][0] - v[0] - 1000) < 0.01).map((v, i) => (v ? i : -1)).filter((i) => i >= 0); const body = !isWire(o) && Math.abs(q.x - o.x - 1000) < 0.01; if (ks.length || body) g.set(o.id, { ks, body }); };
    app.c.parts.forEach((o, i) => chk(o, ref.parts[i])); app.c.wires.forEach((o, i) => chk(o, ref.wires[i])); drag.group = g;
  }
  for (const [id, { ks, body }] of drag.group) { const o = byId(app.c, id); if (body) { o.x += dx; o.y += dy; } if (isWire(o) || o.ends) for (const k of ks) { const v = ends(o)[k]; setEnd(o, k, [v[0] + dx, v[1] + dy]); } }
}
const wireTint = (a, b) => { const n = [a, b].map((p) => { const h = sock.get(key(p.x, p.y)); return h ? h.strip || h.name : ''; }); return n.some((s) => /^-|^GND/.test(s)) ? 'schwarz' : n.some((s) => /^\+|^5V|^3.3V/.test(s)) ? 'rot' : 'gelb'; };
function finishWire(f, t) {
  const occ = occupancy(app.c); let a = [f.x, f.y], b = [t.x, t.y];
  const fix = (p, other) => { const h = sock.get(key(...p)); if (!h || !occ.has(key(...p))) return p; if (!h.site) { toast(`In Pin ${h.name.replace(/^GND\d/, 'GND').replace(/^D/, '')} steckt schon ein Kabel. Verteile weiter über das Steckbrett.`); return null; } const n = freeIn(app.c, h.site, other); if (!n) toast('Diese Reihe ist voll.'); return n; };
  a = fix(a, b); b = a && fix(b, a); if (!a || !b) { overlay(); return; }
  commit((c) => { const w = addWire(c, a, b); select([w.id]); }); emit('built');
}
function up(e) {
  const pr = mehr.get(e.pointerId); if (pr) { mehr.delete(e.pointerId); pr.up(false); return; }
  const had = ptrs.delete(e.pointerId); if (!had || !drag) return;
  if (drag.kind === 'pinch') { if (!ptrs.size) drag = null; return; }
  const d = drag; drag = null; root.classList.remove('dragging'); const pt = unproj(...local(e));
  if (d.press) d.press.up(!d.moved && e.type === 'pointerup');
  if (e.type === 'pointercancel') { if (d.before && d.undoable) { app.c = JSON.parse(d.before); changed(); } overlay(); return; }
  if (d.kind === 'turn') { if (!d.moved) select([d.o.id]); return; }
  if (d.kind === 'stick') { // die Feder stellt ihn zurück
    clearTimeout(d.uhr); delete d.st.zx; delete d.st.zy; if (d.moved || d.st.pressed) d.an(false); else if (e.type === 'pointerup') { d.an(true); emit('press'); setTimeout(() => d.an(false), 150); } if (!d.moved) select([d.o.id]); return;
  }
  if (d.kind === 'look') { select(d.id && byId(app.c, d.id)?.type !== 'board' ? [d.id] : []); return; }
  if (d.kind === 'pan' && !d.moved && d.from) d.kind = 'wire'; else if (d.kind === 'pan' && !d.moved && d.tap) { select([d.tap]); return; }
  if (d.kind === 'pan') { if (!d.moved && d.clear) select([]); if (!d.moved && app.view === 'strom') select([]); return; }
  if (d.kind === 'place') { dropPlacing(pt, e.shiftKey); return; }
  if (!d.moved) {
    if (d.kind === 'wire') { if (d.tap && !app.wireMode) { select([d.tap]); } else { pend = { from: d.from }; select([]); emit('hint', 'Tippe jetzt auf das Ziel des Kabels.'); } overlay(); return; }
    if (d.tap) select(d.add ? (app.sel.has(d.tap) ? [...app.sel].filter((x) => x !== d.tap) : [...app.sel, d.tap]) : [d.tap]); overlay(); return;
  }
  if (d.kind === 'wire') { if (d.to && dist([d.from.x, d.from.y], [d.to.x, d.to.y]) > 0.4) finishWire(d.from, d.to); else overlay(); return; }
  // Verschieben abschließen
  const revert = (msg) => { app.c = JSON.parse(d.before); if (msg) toast(msg); changed(); };
  if (d.kind === 'end') { const o = d.o; if (!settle(app.c, o)) return revert('Dort ist kein Loch mehr frei.'); const [a, b] = ends(o); if (isWire(o) && dist(a, b) < 0.4) return revert(); }
  if (d.kind === 'part') { const ids = app.sel.has(d.o.id) ? [...app.sel] : [d.o.id]; for (const id of ids) { const o = byId(app.c, id); if (o && o.type !== 'board' && o.type !== 'uno' && !isWire(o) && !settle(app.c, o)) return revert('Dort steckt schon etwas.'); } if (overBoards()) return revert('Zwei Bretter brauchen Platz nebeneinander.'); if (!app.sel.has(d.o.id)) select([d.o.id]); }
  app.undo.push(d.before); app.redo.length = 0; changed(); emit('built');
}
const overBoards = () => { const s = new Set(); for (const p of app.c.parts) if (p.type === 'board' || p.type === 'uno') for (const k of sockets({ parts: [p], wires: [] }).keys()) { if (s.has(k)) return true; s.add(k); } return false; };
function cancelDrag() { if (drag?.kind === 'stick') { clearTimeout(drag.uhr); delete drag.st.zx; delete drag.st.zy; drag.an(false); }  if (drag?.before && drag.undoable) { app.c = JSON.parse(drag.before); changed(); } drag = null; root.classList.remove('dragging'); }
function hoverAt(e, s) {
  if (e.target.closest?.('.quick, .hud')) { hover = null; tip.hidden = true; return; }
  const pt = unproj(...s);
  if (placing) { movePlacing(pt, e); return; }
  const id = e.target.closest?.('[data-id]')?.dataset.id, o = id && byId(app.c, id), host = !o || o.type === 'board' || o.type === 'uno';
  const c = view.tilt < 0.5 && nearest(pt, reach(e)); const use = c && (host || c.p?.id === id || occupancy(app.c).get(key(c.x, c.y))?.some((q) => q.id === id)) ? c : null;
  const old = hover; hover = use ? { c: use, id } : o && !host ? { id } : o?.type === 'uno' ? { id } : null;
  if (pend && use) { ghosts = { parts: [], wires: [{ a: [pend.from.x, pend.from.y], b: [use.x, use.y], color: wireTint(pend.from, use) }] }; } else if (pend) ghosts = null;
  root.style.cursor = use && !e.target.closest('.cap') ? 'crosshair' : e.target.closest?.('.cap, .reset, .p-slide') ? 'pointer' : o ? 'grab' : 'default';
  if (old?.c !== hover?.c || pend) overlay(); if (old?.id !== hover?.id) emit('hoverpart', hover?.id); showTip(...s);
}

// ---------- Teile einsetzen ----------
export function arm(type, props) { select([]); placing = { p: makePart(type, 0, 0, props || {}), type }; root.classList.add('placing'); emit('hint', 'Tippe auf die Stelle, an der das Teil sitzen soll.'); emit('arm'); }
export function disarm() { if (!placing && !pend) return false; placing = null; pend = null; ghosts = null; root.classList.remove('placing'); overlay(); emit('hint', ''); emit('arm'); return true; }
export const armed = () => placing?.type;
function movePlacing(pt, e) {
  const t = placing.type, s = SHAPE[t], p = placing.p, c = s.kind === 'leads' ? [0, 0] : bodyCenter({ ...p, x: 0, y: 0, ends: p.ends && p.ends.map(([x, y]) => [x - p.x, y - p.y]) });
  const off = t === 'board' ? [14.5, 9.5] : t === 'uno' ? [13, 10] : c, up2 = e?.pointerType === 'touch' ? 3 : 0;
  const nx = Math.round(pt[0] - off[0]), ny = Math.round(pt[1] - off[1] - up2); const dx = nx - p.x, dy = ny - p.y;
  p.x = nx; p.y = ny; if (p.ends) p.ends = p.ends.map(([x, y]) => [x + dx, y + dy]);
  const test = { parts: [...app.c.parts, p], wires: app.c.wires }; ghosts = { parts: [p], wires: [], bad: s.kind === 'fixed' && clashes(test, [p.id]) }; placing.ok = true; overlay();
}
function dropPlacing(pt, again) {
  const p = structuredClone(placing.p); const test = { parts: [...app.c.parts, p], wires: app.c.wires };
  if (p.type === 'uno' && app.c.parts.some((q) => q.type === 'uno')) { toast('Voltagee rechnet mit einem Arduino je Aufbau.'); disarm(); return; }
  if (!settle(test, p)) { toast('Hier steckt schon etwas. Such dir eine freie Stelle.'); return; }
  const type = placing.type, props = placing.p.props; commit((c) => { c.parts.push(p); });
  if (p.type === 'board' && overBoards()) { app.c.parts.pop(); app.undo.pop(); changed(); toast('Zwei Bretter brauchen Platz nebeneinander.'); return; }
  disarm(); select([p.id]); emit('built'); if (again) arm(type, props);
}
// Ziehen aus dem Regal
export function dragIn(type, e) {
  arm(type); const mv = (ev) => { const s = local(ev); const inn = s[0] > 0 && s[1] > 0 && s[0] < view.w && s[1] < view.h; if (inn) movePlacing(unproj(...s), ev); else { ghosts = null; overlay(); } placing && (placing.in = inn); };
  const upp = (ev) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', upp); removeEventListener('pointercancel', upp); if (!placing) return; if (ev.type === 'pointerup' && placing.in) dropPlacing(unproj(...local(ev))); else if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 8 || ev.type === 'pointercancel') disarm(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', upp); addEventListener('pointercancel', upp);
}

// ---------- Schieber direkt am Teil ----------
let quick;
export function placeQuick() {
  if (!quick) return; const id = app.sel.size === 1 && [...app.sel][0], p = id && app.c.parts.find((q) => q.id === id), cat = p && CATALOG[p.type], f = cat?.quick && cat.fields.find((x) => x[0] === cat.quick);
  if (!f) { quick.hidden = true; quick.__id = null; return; }
  const [k, lab, kind, [lo, hi, step] = []] = f;
  if (quick.__id !== id && kind === 'bool') {
    quick.__id = id; quick.innerHTML = `<label class="qs">${lab}<input type="checkbox" class="sw"></label>`; const i = quick.querySelector('input');
    quick.__sync = () => { const q = app.c.parts.find((x) => x.id === id); if (q) i.checked = !!q.props[k]; }; i.onchange = () => setProp(id, k, i.checked);
  } else if (quick.__id !== id) {
    quick.__id = id; quick.innerHTML = `<label>${lab}<input type="range" min="0" max="1000" aria-label="${lab}"></label><output></output>`;
    const i = quick.querySelector('input'), out = quick.querySelector('output');
    const to = (v) => (kind === 'log' ? lo * (hi / lo) ** (v / 1000) : lo + ((hi - lo) * v) / 1000), from = (x) => (kind === 'log' ? (Math.log(x / lo) / Math.log(hi / lo)) * 1000 : ((x - lo) / (hi - lo)) * 1000);
    quick.__sync = () => { const q = app.c.parts.find((x) => x.id === id); if (!q) return; if (document.activeElement !== i || !i.matches(':active')) i.value = from(q.props[k]); out.textContent = fieldText(f, q.props[k]); };
    let first = true; i.onpointerdown = () => { first = true; }; i.oninput = () => { let v = to(+i.value); if (kind !== 'log') v = Math.round(v / step) * step; else v = +v.toPrecision(3); setProp(id, k, v, !first); first = false; quick.__sync(); };
  }
  quick.__sync(); quick.hidden = false;
  const c = bodyCenter(p), t = terminals(p), yb = Math.max(...t.map((q) => q[1]), c[1]), [sx, sy] = proj(c[0], yb + 1.2), w = 224;
  quick.style.transform = `translate(${Math.min(view.w - w - 8, Math.max(8, sx - w / 2))}px,${Math.min(view.h - 60, sy + 8)}px)`;
}
export function fieldText([k, , kind, o], v) { if (kind === 'log') return `${v >= 100 ? Math.round(v) : +v.toPrecision(2)} ${o[2]}`.replace('.', ','); if (o[3] === '%') return `${Math.round(v * 100)} %`; const d = o[2] < 0.1 ? 2 : o[2] < 1 ? 1 : 0; void k; return `${v.toFixed(d).replace('.', ',').replace('-', '−')} ${o[3]}`; }

// ---------- Tastatur ----------
export function keys(e) {
  const ids = [...app.sel], edit = app.view === 'bauen';
  if (e.key === 'Escape') { if (!disarm()) { if (app.wireMode) { app.wireMode = false; emit('mode'); } else select([]); } return true; }
  if (e.metaKey || e.ctrlKey) { if (e.key.toLowerCase() === 'd' && edit && ids.length) { copySel(); return true; } if (e.key.toLowerCase() === 'a' && edit) { select([...app.c.parts, ...app.c.wires].map((o) => o.id)); return true; } return false; }
  if (!edit) return false;
  if ((e.key === 'Delete' || e.key === 'Backspace') && ids.length) { delSel(); return true; }
  if (e.key.toLowerCase() === 'r') { if (placing) { const p = placing.p; turn(p); ghosts && overlay(); return true; } if (ids.length) { turnSel(); return true; } }
  if (e.key.toLowerCase() === 'w') { app.wireMode = !app.wireMode; emit('mode'); return true; }
  const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (a) { if (!ids.length) { view.auto = false; view.x -= a[0] * 60; view.y -= a[1] * 60; applyView(); return true; } const b = JSON.stringify(app.c); shiftWithAll(app.c, ids, ...a); if (ids.some((id) => { const o = byId(app.c, id); return o && !isWire(o) && o.type !== 'board' && o.type !== 'uno' && clashes(app.c, [id]); }) || overBoards()) { app.c = JSON.parse(b); render(); toast('Dort steckt schon etwas.'); return true; } app.undo.push(b); app.redo.length = 0; changed(); return true; }
  return false;
}
export function delSel() { const ids = [...app.sel]; if (ids.length) commit((c) => remove(c, ids)); emit('sel'); }
export function copySel() { const b = JSON.stringify(app.c), n = duplicate(app.c, [...app.sel]); if (!n.length) { toast('Daneben ist kein Platz frei.'); return; } app.undo.push(b); app.redo.length = 0; changed(); select(n); }
export function turnSel() {
  const b = JSON.stringify(app.c); let ok = false;
  for (const id of app.sel) { const o = byId(app.c, id); if (!o || isWire(o)) continue; const was = clipped(app.c, o, sockets(app.c)); const from = ends(o).map((x) => [...x]); if (turn(o)) { ok = true; const to = ends(o); for (const [w, k] of was) { const q = ends(w)[k], i = from.findIndex((f) => key(...f) === key(...q)); if (i >= 0) setEnd(w, k, to[i]); } if (!settle(app.c, o)) { app.c = JSON.parse(b); render(); toast('Zum Drehen ist hier kein Platz.'); return; } } }
  if (ok) { app.undo.push(b); app.redo.length = 0; changed(); }
}
export function flipSel() { commit((c) => { for (const id of app.sel) { const o = byId(c, id); if (o?.ends) umpolen(c, o); } }); }
export function goTo(id) { const o = byId(app.c, id); if (!o) return; const c = isWire(o) ? [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2] : bodyCenter(o); const [sx, sy] = proj(...c); if (sx < 60 || sy < 60 || sx > view.w - 60 || sy > view.h - 60) animateTo({ x: view.x + view.w / 2 - sx, y: view.y + view.h / 2 - sy }); }

export function initStage(r) {
  root = r; svg = el('svg', { class: 'world', 'aria-hidden': 'true' }); const ds = el('svg', { class: 'defs', width: 0, height: 0, 'aria-hidden': 'true' }); ds.innerHTML = `<defs>${DEFS}${EXTRA_DEFS}</defs>`; document.body.append(ds);
  world = el('g'); gBoard = el('g'); gLie = el('g'); gPart = el('g'); gWire = el('g'); gOver = el('g', { class: 'over' }); world.append(gBoard, gLie, gWire, gPart, gOver); night = el('rect', { class: 'night', width: '100%', height: '100%' }); svg.append(world, night);
  root.prepend(svg); tip = root.querySelector('.tip'); quick = root.querySelector('.quick');
  new ResizeObserver(() => { const b = root.getBoundingClientRect(); if (!b.width) return; const first = !view.ready; view.x += (b.width - view.w) / 2; view.y += (b.height - view.h) / 2; view.w = b.width; view.h = b.height; view.ready = true; if (first) fit(true, view.box); else if (view.auto) fit(true, view.box); else applyView(); }).observe(root);
  for (const n of ['keydown', 'blur']) root.addEventListener(n, () => root.classList.remove('zeigt')); // der Rahmen ist nur für die Tastatur da
  root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.addEventListener('pointerleave', () => { if (!drag) { hover = null; tip.hidden = true; overlay(); } });
  root.addEventListener('wheel', (e) => { if (e.target.closest('.quick, .hud')) return; e.preventDefault(); cancelAnimationFrame(anim); const s = local(e); if (e.ctrlKey || e.metaKey || (Math.abs(e.deltaY) >= 100 && !e.deltaX)) zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), ...s); else { view.auto = false; view.x -= e.deltaX; view.y -= e.deltaY; applyView(); } }, { passive: false });
  root.addEventListener('dblclick', (e) => { if (!e.target.closest?.('[data-id]')) fit(); });
  on('circuit sel', () => { render(); placeQuick(); }); on('open', () => fit(!view.ready)); on('view tilt', () => { disarm(); hover = null; tip.hidden = true; if (app.view !== 'nachschlagen') { overlay(); if (app.tilt || view.tilt) fit(); } }); on('mode', () => root.classList.toggle('wiremode', app.wireMode));
  void snapshot;
}
