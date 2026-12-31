// Angeleitetes Bauen: das nächste Teil liegt durchscheinend auf der Werkbank
import { app, on, emit, commit, open, select } from './app.js';
import { project } from '../projects/index.js';
import { CATALOG, PIN_NAMES } from '../parts/catalog.js';
import { emptyCircuit, uid } from '../core/build.js';
import { sockets, byId, isWire, ends, bounds, remove, occupancy, addWire } from '../core/edit.js';
import { kindOf } from '../core/terminals.js';
import { key } from '../core/geom.js';
import { showGhost, ghostNow, fit, armed, updateParts } from './stage.js';
import { icon } from './icons.js';
import { titleOf } from '../lexikon/titles.js';
import { raetselHtml, raetselAct, raetselZu } from './raetsel.js';
import { tutHtml, tutAct, tutTick, tutDreh, grenze, gebaut, beendet } from './tutorial.js';

let sock = new Map();
const site = (e) => { const h = sock.get(key(...e)); return h?.site ?? h?.name ?? key(...e); };
const SYM = ['resistor', 'coil', 'kerko', 'fuse', 'ldr', 'ntc', 'lamp', 'motor', 'piezo'];
// Steckt dieses Teil elektrisch gleich wie geplant?
function same(a, b) {
  if (isWire(a) !== isWire(b) || (!isWire(a) && a.type !== b.type)) return false; const x = ends(a).map(site), y = ends(b).map(site);
  if (!x.length) return true; const eq = (p, q) => p.every((v, i) => v === q[i]); return eq(x, y) || ((isWire(a) || SYM.includes(a.type)) && eq(x, [...y].reverse()));
}
function state() {
  const g = app.guide; sock = sockets(g.full); const used = new Set();
  return g.steps.map((s) => { const o = [...app.c.parts, ...app.c.wires].find((x) => !used.has(x.id) && (x.id === s.id || same(x, byId(g.full, s.id)))); if (o) used.add(o.id); return o; });
}
const von = (id) => (typeof id === 'string' ? project(id) : id);
export function startGuide(id) {
  const p = von(id), b = p.make(), c = emptyCircuit(); c.code = b.c.code; const base = b.c.parts.filter((x) => x.type === 'board' || x.type === 'uno'); c.parts.push(...structuredClone(base));
  open(c, p.title); app.guide = { id, p, full: b.c, steps: b.steps, at: -1 }; location.hash = '#/bauen'; emit('guide'); guideTick(true); fit(false, bounds(b.c));
}
export function openProject(id) { const p = von(id), b = p.make(); open(b.c, p.title); app.guide = { id, p, full: b.c, steps: b.steps, at: b.steps.length, done: true }; location.hash = '#/bauen'; emit('guide'); }
on('tut-phase', () => { emit('guide'); guideTick(true); });
on('tut-start', (full) => { guideTick(true); fit(false, bounds(full)); });
export function stopGuide() { if (app.guide?.tut) beendet(); if (app.guide?.raetsel) raetselZu(); app.guide = null; showGhost(null); emit('guide'); }

const hole = (n) => (/^[+-]/.test(n) ? `die ${n[0] === '+' ? 'rote' : 'blaue'} Schiene ${n[1] === 'o' ? 'oben' : 'unten'}` : `Loch ${n}`);
function where(e, wire) { const h = sock.get(key(...e)); if (!h) return ''; if (h.strip) return hole(h.name); return wire ? `Pin ${h.name.replace(/^GND\d/, 'GND').replace(/^D/, '')}` : `Pin ${h.name.replace(/^D/, '')}`; }
function title(o) { if (isWire(o)) { const [a, b] = [where(o.a, 1), where(o.b, 1)]; return a && b ? `Kabel: ${a} und ${b}` : 'Kabel'; } const c = CATALOG[o.type]; const l = c.label?.(o.props); return `${c.name}${l ? ` mit ${l}` : ''}${o.type === 'led' ? `, ${{ rot: 'rot', gelb: 'gelb', gruen: 'grün', blau: 'blau', weiss: 'weiß', orange: 'orange' }[o.props.color]}` : ''}`; }
function legs(o) { if (isWire(o) || kindOf(o.type) === 'fixed') return ''; const n = PIN_NAMES[o.type]; const w = ends(o).map((e) => where(e)); if (!w.every(Boolean)) return ''; return n && !SYM.includes(o.type) ? w.map((x, i) => `<li><b>${n[i]}</b> ${x.replace(/^die/, 'in die').replace(/^Loch/, 'in Loch').replace(/^Pin/, 'an Pin')}</li>`).join('') : `<li>${w.map((x) => x.replace(/^die/, 'in die').replace(/^Loch/, 'in Loch')).join(' und ')}</li>`; }

export function guideHtml() {
  const g = app.guide, p = g.p; if (g.raetsel) return raetselHtml(); if (g.tut) { const s = g.phase === 'bauen' && g.at >= 0 && g.steps[g.at], o = s && byId(g.full, s.id), l = o && legs(o); return tutHtml(o ? `<div class="gs"><h3>${title(o)}</h3><p>${s.why}</p>${l ? `<ul>${l}</ul>` : ''}</div><div class="ia"><button class="btn pri" data-g="put">Einsetzen</button><button class="btn" data-g="all">Alles auf einmal einsetzen</button></div><p class="gn">Du willst es selbst stecken? <button class="tl" data-g="regal">Bauteile öffnen</button></p>` : ''); } const links = p.lex.map((l) => `<a href="#/nachschlagen/${l}">${titleOf(l)}</a>`).join('');
  if (g.done || g.at >= g.steps.length) return `<div class="gh"><h2>${p.title}</h2><button class="ib" data-g="stop" aria-label="Projekt schließen">${icon('x')}</button></div>${p.text ? `<p>${p.text}</p>` : ''}${p.tryit ? `<h3>Probier das aus</h3><p>${p.tryit}</p>` : ''}<div class="ia"><button class="btn pri" data-g="strom">${icon('lightning')}Strom ansehen</button><button class="btn" data-g="stop">Frei weiterbauen</button>${g.done ? '<button class="btn" data-g="again">Selbst nachbauen</button>' : ''}<a class="btn" href="#/nachbauen">Mit echten Teilen</a></div>${links ? `<h3>Zum Nachlesen</h3><div class="glinks">${links}</div>` : ''}`;
  if (g.at < 0) return ''; const s = g.steps[g.at], o = byId(g.full, s.id), l = legs(o);
  return `<div class="gh"><h2>${p.title}</h2><button class="ib" data-g="stop" aria-label="Anleitung beenden">${icon('x')}</button></div><div class="gs"><h3>${title(o)}</h3><p>${s.why}</p>${l ? `<ul>${l}</ul>` : ''}</div><div class="ia"><button class="btn pri" data-g="put">Einsetzen</button><button class="btn" data-g="all">Rest fertig bauen</button></div><p class="gn">Du kannst das Teil auch selbst an die markierte Stelle setzen.</p>`;
}
function put(c, o) { // ein geplantes Teil einbauen; was im Weg steckt, weicht
  const n = structuredClone(o), occ = occupancy(c), block = new Set(); for (const e of ends(n)) { const h = sock.get(key(...e)), x = occ.get(key(...e)); if (h && x) for (const y of [].concat(x)) { const id = typeof y === 'string' ? y : y?.id ?? y?.o?.id; const q = id && byId(c, id); if (q && !['uno', 'board'].includes(q.type) && !app.guide.steps.some((s) => s.id === id)) block.add(id); } }
  if (block.size) remove(c, [...block]); (isWire(n) ? c.wires : c.parts).push(n); return n.id;
}
export function guideAct(e) {
  if (app.guide?.tut && tutDreh(e)) return;
  const b = e.target.closest('[data-g]'), a = b?.dataset.g; if (!a) return; const g = app.guide; if (g.tut && tutAct(b)) return; if (g.raetsel && raetselAct(b)) return;
  if (a === 'stop') return stopGuide(); if (a === 'strom') { location.hash = '#/strom'; return; } if (a === 'again') return startGuide(g.id);
  if (a === 'put' || a === 'all') { const st = state(); const todo = g.steps.slice(0, grenze(g)).filter((s, i) => !st[i]).slice(0, a === 'put' ? 1 : undefined); commit((c) => { for (const s of todo) put(c, byId(g.full, s.id)); }); select([]); guideTick(true); emit('built'); if (a === 'put') document.querySelector('.guide [data-g=put]')?.focus({ preventScroll: true }); }
}
let ghost = null;
export function guideTick(force) {
  const g = app.guide; if (!g || g.done) return; const st = state(), n = grenze(g), at = st.findIndex((x, k) => !x && k < n), i = at < 0 ? n : at; if (g.tut && g.phase === 'bauen' && at < 0) return gebaut();
  st.forEach((o, k) => { if (o && !isWire(o) && o.id !== g.steps[k].id && !o.__set) { const w = byId(g.full, g.steps[k].id).props; if (JSON.stringify(w) !== JSON.stringify(o.props) && g.set !== o.id) { g.set = o.id; o.props = { ...w }; app.sim.setCircuit(app.c); } } });
  if (i !== g.at || force) { g.at = i; const o = i < n && byId(g.full, g.steps[i].id); ghost = o ? { parts: isWire(o) ? [] : [structuredClone(o)], wires: isWire(o) ? [structuredClone(o)] : [], next: true } : null; emit('guide'); }
  if (app.view === 'bauen' && !armed() && ghostNow() !== ghost) showGhost(ghost);
}
export const guideZiele = () => tutTick(() => { const st = state(), g = app.guide, m = new Map(g.steps.map((s, i) => [s.id, st[i]?.id])); return Object.fromEntries(Object.entries(g.namen).map(([n, id]) => [n, m.get(id)]).filter(([, id]) => id)); });
on('circuit', () => { if (app.guide) guideTick(); }); on('view', () => { if (app.guide && app.view !== 'bauen') showGhost(null); });
on('open', () => { showGhost(null); });
void uid; void addWire; void updateParts;
