// Projekte zum Nachbauen
import { PROJECTS, GROUPS, project } from '../projects/index.js';
import { drawPart, wireSvg } from '../parts/draw.js';
import { wireCurve, U } from '../core/geom.js';
import { bounds } from '../core/edit.js';
import { kindOf, isStand } from '../core/terminals.js';
import { icon } from './icons.js';
import { startGuide, openProject } from './guide.js';
import { titleOf } from '../lexikon/titles.js';

const d = document.querySelector('dialog.lib');
export function picture(c, crop) {
  const h = crop && c.parts.find((p) => p.type === 'uno') && c.parts.find((p) => p.type === 'board'), b = h ? { x: h.x - 1.5, y: h.y + (c.parts.find((p) => p.type === 'uno').y > h.y ? -0.5 : -4.5), w: 32, h: 24 } : bounds(c), base = (p) => p.type === 'board' || p.type === 'uno', lie = (p) => kindOf(p.type) === 'ends' && !isStand(p.type), m = 1.2;
  return `<svg${h ? ' preserveAspectRatio="xMidYMid slice"' : ''} viewBox="${(b.x - m) * U} ${(b.y - m) * U} ${(b.w + 2 * m) * U} ${(b.h + 2 * m) * U}" aria-hidden="true">${c.parts.filter(base).map(drawPart).join('')}${c.parts.filter((p) => !base(p) && lie(p)).map(drawPart).join('')}${c.wires.map((w) => wireSvg(wireCurve(w), w.color)).join('')}${c.parts.filter((p) => !base(p) && !lie(p)).map(drawPart).join('')}</svg>`;
}
const pics = new Map(), pic = (p, crop) => { const k = p.id + (crop ? '+' : ''); if (!pics.has(k)) pics.set(k, picture(p.make().c, crop)); return pics.get(k); };
function list() {
  d.innerHTML = `<div class="dh"><h2>Projekte</h2><button class="ib" data-x aria-label="Schließen">${icon('x')}</button></div><div class="libl">${GROUPS.map(([g, n]) => `<section><h3>${n}</h3><div class="cards">${PROJECTS.filter((p) => p.group === g).map((p) => `<button class="card" data-p="${p.id}"><span class="cp" data-pic="${p.id}"></span><strong>${p.title}</strong><span>${p.text}</span></button>`).join('')}</div></section>`).join('')}</div>`;
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.innerHTML = pic(project(e.target.dataset.pic), true); io.unobserve(e.target); } }), { root: d, rootMargin: '300px' }); d.querySelectorAll('[data-pic]').forEach((x) => io.observe(x));
}
function detail(id) {
  const p = project(id);
  d.innerHTML = `<div class="dh"><button class="btn" data-back>${icon('arrow-left')}Alle Projekte</button><button class="ib" data-x aria-label="Schließen">${icon('x')}</button></div><div class="det"><div class="cp big">${pic(p)}</div><div class="dt"><h2>${p.title}</h2><p>${p.text}</p><div class="ia"><button class="btn pri" data-go="${id}">Selbst bauen, mit Anleitung</button><button class="btn" data-open="${id}">Fertig aufgebaut öffnen</button></div><h3>Danach probieren</h3><p>${p.tryit}</p><h3>Darum geht es</h3><div class="glinks">${p.lex.map((l) => `<a href="#/nachschlagen/${l}">${titleOf(l)}</a>`).join('')}</div></div></div>`;
  d.querySelector('[data-go]').focus();
}
d.addEventListener('click', (e) => {
  if (e.target === d) return d.close(); const q = (s) => e.target.closest(s);
  if (q('[data-x]')) return d.close(); if (q('[data-back]')) { const id = d.dataset.at; list(); d.querySelector(`[data-p="${id}"]`)?.focus(); d.scrollTop = +d.dataset.top || 0; return; } if (q('[data-p]')) { d.dataset.top = d.scrollTop; d.dataset.at = q('[data-p]').dataset.p; d.scrollTop = 0; detail(q('[data-p]').dataset.p); return; }
  if (q('[data-go]')) { d.close(); startGuide(q('[data-go]').dataset.go); } if (q('[data-open]')) { d.close(); openProject(q('[data-open]').dataset.open); } if (q('.glinks a')) d.close();
});
export function openLibrary(id) { list(); d.showModal(); d.scrollTop = 0; if (id) { d.dataset.at = id; detail(id); } }
