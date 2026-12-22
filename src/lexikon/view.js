// Nachschlagewerk: Übersicht, Einträge und die Steuerung der bewegten Bilder
import '../styles/book.css';
import { TITLES, titleOf } from './titles.js';
import { E as TX, GROUPS } from './texte.js';
import { G, W, H } from './bilder/zeichner.js';
import { GRUND } from './bilder/grund.js';
import { SCHALTUNG, MAGNET } from './bilder/schaltung.js';
import { TEILE } from './bilder/teile.js';
import { HALB } from './bilder/halb.js';
import { DUINO } from './bilder/duino.js';
import { icon } from '../ui/icons.js';
import { openLibrary } from '../ui/library.js';
import { project } from '../projects/index.js';

export const BILDER = { ...GRUND, ...SCHALTUNG, ...MAGNET, ...TEILE, ...HALB, ...DUINO };
const OWN = new Set(['ladung', 'strom', 'halbleiter', 'induktion', 'siebensegment']);
const NIL = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
const still = matchMedia('(prefers-reduced-motion: reduce)');
let box, live = [], cur;
const frm = (s) => s.replace(/(\d) (?=[a-zA-ZµΩ°%])/g, '$1\u00a0').replace(/\{([UIRP])\}/g, (_, k) => `<var class="${k.toLowerCase()}">${k}</var>`);
const low = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

class Figure {
  constructor(host, id, mini) {
    this.f = BILDER[id]; this.s = {}; this.t = 0; this.mini = mini; this.host = host; this.on = !still.matches; this.v = Object.fromEntries((this.f.c || []).map((c) => [c.k, c.v]));
    if (this.f.html) { host.innerHTML = '<div class="fsvg"></div>'; this.el = host.firstChild; this.el.addEventListener('click', (e) => { const h = e.target.closest('[data-h]')?.dataset.h; if (h) { this.v.h = h; this.paint(); } }); return this.paint(); }
    host.innerHTML = `<canvas role="img" aria-label="${this.f.alt}"></canvas>`; this.cv = host.firstChild; this.g = new G(this.cv.getContext('2d')); this.size(); this.ro = new ResizeObserver(() => { this.size(); this.step(0); }); this.ro.observe(host);
    if (this.f.drag && !mini) { const p = (e, down) => { const r = this.cv.getBoundingClientRect(); this.g.p = { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, down }; this.syncCtl?.(); }; this.cv.style.touchAction = 'pan-y'; this.cv.style.cursor = 'ew-resize'; this.cv.addEventListener('pointerdown', (e) => { this.cv.setPointerCapture(e.pointerId); if (!this.on) this.toggle?.(); p(e, true); }); this.cv.addEventListener('pointermove', (e) => { if (this.g.p?.down) p(e, true); }); for (const n of ['pointerup', 'pointercancel']) this.cv.addEventListener(n, (e) => p(e, false)); }
  }
  size() { const w = this.host.clientWidth || 440, d = Math.min(2.5, devicePixelRatio || 1); this.cv.width = Math.round(w * d); this.cv.height = Math.round((w * H * d) / W); this.k = (w * d) / W; this.g.fs = Math.max(9.6, Math.min(16, (this.mini ? 13 : 14.5) / (w / W))); }
  paint() { this.el.innerHTML = this.f.svg(this.v); this.say(); }
  step(dt) { if (this.f.html) return; this.t += dt; const x = this.g.x; x.setTransform(this.k, 0, 0, this.k, 0, 0); this.g.begin(dt, this.t); this.f.d(this.g, this.v, this.s); this.say(); }
  // Bei angehaltenem Bild nach einer Änderung kurz vorrechnen, damit das Ergebnis stimmt
  // Vorlauf ohne Zeichnen, damit Kurven gleich gefüllt sind
  pre() { if (this.f.html) return; const x = this.g.x; this.g.x = NIL; for (let i = 0; i < 180; i++) { this.t += 1 / 30; this.g.begin(1 / 30, this.t); this.f.d(this.g, this.v, this.s); } this.g.x = x; }
  settle() { if (this.f.html) return this.paint(); if (!this.on) for (let i = 0; i < 40; i++) { this.t += 1 / 30; this.g.begin(1 / 30, this.t); this.f.d(this.g, this.v, this.s); } this.step(0); this.say(true); }
  say(now) { if (this.g?.k && this.note) this.note.hidden = false; if (this.out) { const c = performance.now(); if (!now && this.on && c - (this.at || 0) < 180) return; this.at = c; const h = this.f.read?.(this.v, this.s) || ''; if (h !== this.last) this.out.innerHTML = this.last = h; } }
  end() { this.ro?.disconnect(); }
}

function controls(fig, host) {
  const f = fig.f; host.innerHTML = `${f.c.map((c, i) => (c.opts ? `<fieldset class="seg"><legend>${c.t}</legend><div>${c.opts.map(([v, l]) => `<label><input type="radio" name="c${i}" value="${v}"${String(v) === String(c.v) ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>` : c.sw ? `<label class="tgl"><span>${c.t}</span><input type="checkbox" class="sw" data-c="${i}"${c.v ? ' checked' : ''}></label>` : c.hold ? `<button class="btn pri" data-c="${i}">${c.t}</button>` : c.btn ? `<button class="btn" data-c="${i}">${c.t}</button>` : `<label class="rg"><span>${c.t}</span><output>${c.f(c.v)}</output><input type="range" data-c="${i}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.v}"></label>`)).join('')}`;
  const set = (c, v) => { fig.v[c.k] = v; fig.settle(); };
  f.c.forEach((c, i) => {
    if (c.opts) return host.querySelectorAll(`[name=c${i}]`).forEach((r) => r.addEventListener('change', () => set(c, c.opts.find((o) => String(o[0]) === r.value)[0])));
    const el = host.querySelector(`[data-c="${i}"]`); if (c.sw) { el.addEventListener('change', () => set(c, el.checked)); (fig.sws ||= []).push([c.k, el]); }
    else if (c.hold) { const dn = (e) => { if (e.type === 'keydown' && ![' ', 'Enter'].includes(e.key)) return; e.preventDefault(); if (!fig.v[c.k]) set(c, true); }, up = () => fig.v[c.k] && set(c, false); el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); dn(e); el.focus(); }); for (const n of ['pointerup', 'pointercancel', 'blur', 'keyup']) el.addEventListener(n, up); el.addEventListener('keydown', dn); el.style.touchAction = 'none'; } else if (c.btn) el.addEventListener('click', () => set(c, fig.v[c.k] + 1)); else el.addEventListener('input', () => { el.previousElementSibling.textContent = c.f(+el.value); set(c, +el.value); });
  });
  fig.syncCtl = () => (fig.sws || []).forEach(([k, el]) => (el.checked = fig.v[k]));
}
const clear = () => { live.forEach((f) => f.end()); live = []; };
const nav = (id) => `<nav class="bnav" aria-label="Begriffe"><label class="bs">${icon('magnifying-glass')}<input type="search" placeholder="Begriff suchen" aria-label="Begriff suchen"></label>${GROUPS.map(([g, t]) => `<section><h3>${t}</h3><ul>${Object.keys(TITLES).filter((k) => TX[k].g === g).map((k) => `<li data-q="${low(`${titleOf(k)} ${k} ${TX[k].kern}`)}"><a href="#/nachschlagen/${k}"${k === id ? ' aria-current="page"' : ''}>${titleOf(k)}</a></li>`).join('')}</ul></section>`).join('')}<p class="none" hidden>Dazu gibt es keinen Eintrag. Versuch ein kürzeres Wort.</p><p class="legal"><a href="https://scirostudios.com/impressum.html">Impressum</a> <a href="./datenschutz.html">Datenschutz</a></p></nav>`;

function entry(id) {
  const e = TX[id], f = BILDER[id], p = e.pro && project(e.pro);
  return `<article class="ent"><a class="back" href="#/nachschlagen">${icon('arrow-left')}Alle Begriffe</a><h1 tabindex="-1">${titleOf(id)}</h1><p class="kern">${frm(e.kern)}</p>
  <figure class="fig${f.html ? ' lite' : ''}"><div class="fv"></div><figcaption class="fc"><p class="fr"></p><div class="ctl"></div>${f.html ? '' : `<button class="btn sm pp"></button>`}</figcaption></figure>${f.html || OWN.has(id) ? '' : '<p class="note" hidden>Die wandernden Punkte zeigen die technische Stromrichtung von Plus nach Minus. Die Elektronen selbst bewegen sich andersherum.</p>'}
  <div class="tx">${e.text.map((t) => `<p>${frm(t)}</p>`).join('')}</div>
  ${e.calc ? `<section class="calc"><h2>${e.calc[0]}</h2><p>${frm(e.calc[1])}</p><p class="res">${frm(e.calc[2])}</p></section>` : ''}
  ${e.irr ? `<section class="irr"><h2>Oft falsch verstanden</h2><p class="q">„${e.irr[0]}“</p><p>${e.irr[1]}</p></section>` : ''}
  ${p ? `<section class="pro"><div><h2>Bau es selbst: ${p.title}</h2><p>${p.text}</p></div><button class="btn pri" data-pro="${p.id}">Projekt ansehen</button></section>` : ''}
  <section class="rel"><h2>Passt dazu</h2><div class="glinks">${e.rel.map((r) => `<a href="#/nachschlagen/${r}">${titleOf(r)}</a>`).join('')}</div></section></article>`;
}
const MINI = ['induktion', 'spannung', 'pwm', 'magnetfeld', 'kondensator', 'motor'];
const home = () => `<div class="ent home"><h1 tabindex="-1">Nachschlagen</h1><p class="kern">Alle Begriffe mit bewegten Bildern, die du selbst verstellen kannst.</p><div class="minis">${MINI.map((m) => `<a class="mini" href="#/nachschlagen/${m}"><span class="mv" data-m="${m}"></span><strong>${titleOf(m)}</strong><span>${TX[m].kern}</span></a>`).join('')}</div></div>`;

export function initBook(el) {
  box = el;
  box.addEventListener('input', (e) => { if (e.target.type !== 'search') return; const q = low(e.target.value.trim()); let n = 0; box.querySelectorAll('.bnav section').forEach((s) => { let m = 0; s.querySelectorAll('li').forEach((l) => { l.hidden = !!q && !q.split(/\s+/).every((w) => l.dataset.q.includes(w)); if (!l.hidden) m++; }); s.hidden = !m; n += m; }); box.querySelector('.none').hidden = n > 0; box.classList.toggle('search', !!q); });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.type === 'search') box.querySelector('.bnav li:not([hidden]) a')?.click(); });
  box.addEventListener('click', (e) => { const p = e.target.closest('[data-pro]')?.dataset.pro; if (p) openLibrary(p); });
}
export function showBook(id) {
  if (id && !TX[id]) id = undefined; const first = !box.firstChild, same = cur === (id || ''); if (same && !first) return; cur = id || ''; clear(); const keep = box.querySelector('.bnav'); const y = keep?.scrollTop || 0;
  box.classList.toggle('at', !!id); box.classList.remove('search'); box.innerHTML = nav(id) + (id ? entry(id) : home()); box.scrollTop = 0; box.querySelector('.bnav').scrollTop = y; box.querySelector('.bnav [aria-current]')?.scrollIntoView({ block: 'nearest' }); box.scrollTop = 0;
  document.title = id ? `${titleOf(id)} | Voltagee` : 'Nachschlagen | Voltagee';
  if (id) { const fig = new Figure(box.querySelector('.fv'), id); live.push(fig); fig.out = box.querySelector('.fr'); fig.note = box.querySelector('.note'); fig.pre(); controls(fig, box.querySelector('.ctl')); const b = box.querySelector('.pp'); if (b) { const lab = () => (b.innerHTML = `${icon(fig.on ? 'pause' : 'play')}${fig.on ? 'Anhalten' : 'Abspielen'}`); fig.toggle = () => { fig.on = !fig.on; lab(); }; b.onclick = fig.toggle; lab(); } fig.settle(); if (fig.f.html) fig.paint(); } else box.querySelectorAll('[data-m]').forEach((m) => { const fig = new Figure(m, m.dataset.m, true); live.push(fig); fig.pre(); if (!fig.on) fig.settle(); else fig.step(0); });
  if (!first) box.querySelector('h1').focus({ preventScroll: true });
}
let tk = 0;
export function tickBook(dt) { tk++; for (const [i, f] of live.entries()) if (f.on) { if (f.mini) { f.acc = (f.acc || 0) + dt; if ((tk + i) % 2) continue; f.step(f.acc); f.acc = 0; } else f.step(dt); } }
