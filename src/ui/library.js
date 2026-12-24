// Projekte zum Nachbauen
import { PROJECTS, GROUPS, project } from '../projects/index.js';
import { drawPart, wireSvg } from '../parts/draw.js';
import { wireCurve, U } from '../core/geom.js';
import { bounds } from '../core/edit.js';
import { kindOf, isStand } from '../core/terminals.js';
import { icon } from './icons.js';
import { startGuide, openProject } from './guide.js';
import { titleOf } from '../lexikon/titles.js';
import { TUTORIALS, tutorial } from '../tutorials/index.js';
import { RAETSEL, ARTEN, raetsel } from '../raetsel/index.js';
import { starteRaetsel, geschafft } from './raetsel.js';
import { aufbau, starte, stand, steil } from './tutorial.js';

const d = document.querySelector('dialog.lib');
export function picture(c, crop) {
  const h = crop && c.parts.find((p) => p.type === 'uno') && c.parts.find((p) => p.type === 'board'), b = h ? { x: h.x - 1.5, y: h.y + (c.parts.find((p) => p.type === 'uno').y > h.y ? -0.5 : -4.5), w: 32, h: 24 } : bounds(c), base = (p) => p.type === 'board' || p.type === 'uno', lie = (p) => kindOf(p.type) === 'ends' && !isStand(p.type), m = 1.2;
  return `<svg${h ? ' preserveAspectRatio="xMidYMid slice"' : ''} viewBox="${(b.x - m) * U} ${(b.y - m) * U} ${(b.w + 2 * m) * U} ${(b.h + 2 * m) * U}" aria-hidden="true">${c.parts.filter(base).map(drawPart).join('')}${c.parts.filter((p) => !base(p) && lie(p)).map(drawPart).join('')}${c.wires.map((w) => wireSvg(wireCurve(w), w.color)).join('')}${c.parts.filter((p) => !base(p) && !lie(p)).map(drawPart).join('')}</svg>`;
}
const pics = new Map(), pic = (p, crop) => { const k = p.id + (crop ? '+' : ''); if (!pics.has(k)) pics.set(k, picture(p.make().c, crop)); return pics.get(k); };
const tpic = new Map(), tbild = (id) => { if (!tpic.has(id)) tpic.set(id, picture(aufbau(id).c)); return tpic.get(id); };
function tdetail(id) {
  const t = tutorial(id), s = stand(id), mitten = s && s.phase !== 'ende' && (s.kap > 0 || s.phase !== 'lesen');
  d.innerHTML = `<div class="dh"><button class="btn" data-back>${icon('arrow-left')}Alle Tutorials</button><button class="ib" data-x aria-label="Schließen">${icon('x')}</button></div><div class="det"><div class="cp big">${tbild(id)}</div><div class="dt"><h2>${t.titel}</h2><p>${t.kurz}</p><div class="ia">${mitten ? `<button class="btn pri" data-tw="${id}">Weitermachen: ${t.kapitel[s.kap].titel}</button><button class="btn" data-tgo="${id}">Von vorne beginnen</button>` : `<button class="btn pri" data-tgo="${id}">Tutorial starten</button>`}<button class="btn" data-topen="${id}">Fertig aufgebaut öffnen</button></div><h3>Das lernst du</h3><ul class="lern">${t.lernst.map((x) => `<li>${x}</li>`).join('')}</ul><h3>Kapitel</h3><ul class="lern">${t.kapitel.map((k) => `<li>${k.titel}</li>`).join('')}</ul><h3>Teile, falls du es echt nachbauen willst</h3><p>${steil(id).join(', ')}</p></div></div>`;
  d.querySelector('.btn.pri').focus();
}
function rdetail(id) {
  const r = raetsel(id);
  d.innerHTML = `<div class="dh"><button class="btn" data-back>${icon('arrow-left')}Alle Fehler</button><button class="ib" data-x aria-label="Schließen">${icon('x')}</button></div><div class="det"><div class="cp big">${rbild(id)}</div><div class="dt"><h2>${r.titel}</h2><p>${r.text}</p><p>Im Aufbau steckt genau ein Fehler. Du darfst alles umstecken und ändern. Wenn du nicht weiterkommst, gibt es Tipps.</p><div class="ia"><button class="btn pri" data-rgo="${id}">Fehler suchen</button></div></div></div>`;
  d.querySelector('.btn.pri').focus();
}
const rpic = new Map(), rbild = (id) => { if (!rpic.has(id)) rpic.set(id, picture(raetsel(id).make(true).c)); return rpic.get(id); };
function list() {
  d.innerHTML = `<div class="dh"><h2>Tutorials und Projekte</h2><button class="ib" data-x aria-label="Schließen">${icon('x')}</button></div><nav class="spr" aria-label="Bereiche"><button data-z="tut">Tutorials</button><button data-z="fehlersuche">Fehlersuche</button><button data-z="projekte">Projekte</button><button data-z="ki">Mit KI bauen</button></nav><div class="libl"><section id="tut"><h3>Tutorials, Schritt für Schritt</h3><p class="lt">Ganze Projekte in Kapiteln: aufbauen, Code verstehen, ausprobieren.</p><div class="cards tuts">${TUTORIALS.map((t) => `<button class="card" data-tut="${t.id}"><span class="cp" data-tpic="${t.id}"></span><strong>${t.titel}</strong><span>${t.kurz}</span></button>`).join('')}</div></section><section id="fehlersuche"><h3>Fehlersuche</h3><p class="lt">In jedem Aufbau steckt genau ein Fehler, wie er beim echten Bauen ständig vorkommt. Findest du ihn?</p>${ARTEN.map(([a, n]) => `<h4>${n}</h4><div class="cards rae">${RAETSEL.filter((r) => r.art === a).map((r) => `<button class="card" data-r="${r.id}"><strong>${r.titel}${geschafft(r.id) ? `<span class="gut" title="Schon gefunden">${icon('check')}<span class="vh">Schon gefunden</span></span>` : ''}</strong><span>${r.text}</span></button>`).join('')}</div>`).join('')}</section>${GROUPS.map(([g, n], i) => `<section${i ? '' : ' id="projekte"'}><h3>${n}</h3><div class="cards">${PROJECTS.filter((p) => p.group === g).map((p) => `<button class="card" data-p="${p.id}"><span class="cp" data-pic="${p.id}"></span><strong>${p.title}</strong><span>${p.text}</span></button>`).join('')}</div></section>`).join('')}<section id="ki"><h3>Von einer KI bauen lassen</h3><p class="lt">Im Agentenmodus entwirft deine KI den Steckplan, Voltagee baut ihn auf und prüft ihn.</p><a class="btn" href="#/agent">${icon('sparkle')}Zum Agentenmodus</a></section></div>`;
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.innerHTML = e.target.dataset.tpic ? tbild(e.target.dataset.tpic) : pic(project(e.target.dataset.pic), true); io.unobserve(e.target); } }), { root: d, rootMargin: '300px' }); d.querySelectorAll('[data-pic], [data-tpic]').forEach((x) => io.observe(x));
}
function detail(id) {
  const p = project(id);
  d.innerHTML = `<div class="dh"><button class="btn" data-back>${icon('arrow-left')}Alle Projekte</button><button class="ib" data-x aria-label="Schließen">${icon('x')}</button></div><div class="det"><div class="cp big">${pic(p)}</div><div class="dt"><h2>${p.title}</h2><p>${p.text}</p><div class="ia"><button class="btn pri" data-go="${id}">Selbst bauen, mit Anleitung</button><button class="btn" data-open="${id}">Fertig aufgebaut öffnen</button></div><h3>Danach probieren</h3><p>${p.tryit}</p><h3>Darum geht es</h3><div class="glinks">${p.lex.map((l) => `<a href="#/nachschlagen/${l}">${titleOf(l)}</a>`).join('')}</div></div></div>`;
  d.querySelector('[data-go]').focus();
}
d.addEventListener('click', (e) => {
  if (e.target === d) return d.close(); const q = (s) => e.target.closest(s);
  if (q('[data-z]')) { d.querySelector(`#${q('[data-z]').dataset.z}`).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; } if (q('[data-x]')) return d.close(); if (q('[data-back]')) { const id = d.dataset.at; list(); d.querySelector(`[data-p="${id}"], [data-tut="${id}"], [data-r="${id}"]`)?.focus(); d.scrollTop = +d.dataset.top || 0; return; } if (q('[data-p]')) { d.dataset.top = d.scrollTop; d.dataset.at = q('[data-p]').dataset.p; d.scrollTop = 0; detail(q('[data-p]').dataset.p); return; }
  if (q('[data-rgo]')) { d.close(); return starteRaetsel(q('[data-rgo]').dataset.rgo); }
  if (q('[data-r]')) { d.dataset.top = d.scrollTop; d.dataset.at = q('[data-r]').dataset.r; d.scrollTop = 0; return rdetail(d.dataset.at); }
  if (q('[data-tut]')) { d.dataset.top = d.scrollTop; d.dataset.at = q('[data-tut]').dataset.tut; d.scrollTop = 0; return tdetail(d.dataset.at); }
  if (q('[data-tgo]')) { d.close(); return starte(q('[data-tgo]').dataset.tgo); } if (q('[data-tw]')) { const id = q('[data-tw]').dataset.tw, s = stand(id); d.close(); return starte(id, s.kap, s.phase); }
  if (q('[data-topen]')) { const id = q('[data-topen]').dataset.topen, t = tutorial(id), b = aufbau(id); d.close(); return openProject({ id, title: t.titel, text: t.kurz, tryit: t.kapitel.at(-1).probier, lex: t.lex, make: () => ({ c: b.c, steps: b.steps }), nur: true }); }
  if (q('[data-go]')) { d.close(); startGuide(q('[data-go]').dataset.go); } if (q('[data-open]')) { d.close(); openProject(q('[data-open]').dataset.open); } if (q('.glinks a, a.btn')) d.close();
});
export function openLibrary(id) { list(); d.showModal(); d.scrollTop = 0; if (id === 'fehlersuche') { d.querySelector('#fehlersuche').scrollIntoView(); return; } if (id) { d.dataset.at = id; if (raetsel(id)) return rdetail(id); tutorial(id) ? tdetail(id) : detail(id); } }
