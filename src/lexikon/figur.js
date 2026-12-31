// Bewegte Bilder: im Nachschlagewerk und in den Tutorials dieselben
import { G, W, H } from './bilder/zeichner.js';
import { GRUND } from './bilder/grund.js';
import { SCHALTUNG, MAGNET } from './bilder/schaltung.js';
import { TEILE } from './bilder/teile.js';
import { HALB } from './bilder/halb.js';
import { DUINO } from './bilder/duino.js';
import { MODULE } from './bilder/module.js';
import { PROG } from './bilder/prog.js';
import { KURS } from '../kurs/bilder.js';

export const BILDER = { ...GRUND, ...SCHALTUNG, ...MAGNET, ...TEILE, ...HALB, ...DUINO, ...MODULE, ...PROG, ...KURS };
const NIL = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
const still = matchMedia('(prefers-reduced-motion: reduce)');
export const frm = (s) => s.replace(/(\d) (?=[a-zA-ZµΩ°%])/g, '$1\u00a0').replace(/\{([UIRP])\}/g, (_, k) => `<var class="${k.toLowerCase()}">${k}</var>`);

export class Figure {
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

let zahl = 0;
export function controls(fig, host) {
  const f = fig.f, nr = `c${++zahl}_`; // eigener Name je Bild, sonst schalten sich zwei Bilder gegenseitig um
  host.innerHTML = `${f.c.map((c, i) => (c.opts ? `<fieldset class="seg"><legend>${c.t}</legend><div>${c.opts.map(([v, l]) => `<label><input type="radio" name="${nr}${i}" value="${v}"${String(v) === String(c.v) ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>` : c.sw ? `<label class="tgl"><span>${c.t}</span><input type="checkbox" class="sw" data-c="${i}"${c.v ? ' checked' : ''}></label>` : c.hold ? `<button class="btn pri" data-c="${i}">${c.t}</button>` : c.btn ? `<button class="btn" data-c="${i}">${c.t}</button>` : `<label class="rg"><span>${c.t}</span><output>${c.f(c.v)}</output><input type="range" data-c="${i}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.v}"></label>`)).join('')}`;
  const set = (c, v) => { fig.v[c.k] = v; fig.settle(); };
  f.c.forEach((c, i) => {
    if (c.opts) return host.querySelectorAll(`[name=${nr}${i}]`).forEach((r) => r.addEventListener('change', () => set(c, c.opts.find((o) => String(o[0]) === r.value)[0])));
    const el = host.querySelector(`[data-c="${i}"]`); if (c.sw) { el.addEventListener('change', () => set(c, el.checked)); (fig.sws ||= []).push([c.k, el]); }
    else if (c.hold) { const dn = (e) => { if (e.type === 'keydown' && ![' ', 'Enter'].includes(e.key)) return; e.preventDefault(); if (!fig.v[c.k]) set(c, true); }, up = () => fig.v[c.k] && set(c, false); el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); dn(e); el.focus(); }); for (const n of ['pointerup', 'pointercancel', 'blur', 'keyup']) el.addEventListener(n, up); el.addEventListener('keydown', dn); el.style.touchAction = 'none'; } else if (c.btn) el.addEventListener('click', () => set(c, fig.v[c.k] + 1)); else el.addEventListener('input', () => { el.previousElementSibling.textContent = c.f(+el.value); set(c, +el.value); });
  });
  fig.syncCtl = () => (fig.sws || []).forEach(([k, el]) => (el.checked = fig.v[k]));
}