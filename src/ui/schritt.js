// Dem Programm Zeile für Zeile zusehen: markierte Zeile, was gerade passiert ist, Werte der Variablen
import { app, on, emit } from './app.js';
import { icon } from './icons.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const ZEIT = 0.9; // Sekunden je Zeile beim langsamen Laufen
let W = null, alt = new Map(), vor = 0, seen = null, t0 = 0;
export const laeuft = () => !!W?.an;
export function initSchritt(o) { // o: pane, edin, ta, highlight, status
  W = { ...o, an: false, auto: false };
  W.edin.insertAdjacentHTML('afterbegin', '<div class="zl" hidden></div>'); W.zl = W.edin.querySelector('.zl');
  W.box = W.pane.querySelector('.schr'); W.leiste = W.pane.querySelector('.sbar');
  W.leiste.innerHTML = `<button class="btn sm pri" data-s="eins">${icon('arrow-right')}Nächste Zeile</button><button class="btn sm" data-s="auto"></button><button class="btn sm" data-s="aus">${icon('x')}Beenden</button>`;
  W.leiste.onclick = (e) => { const a = e.target.closest('[data-s]')?.dataset.s; if (a === 'eins') { W.auto = false; knopf(); weiter(); } if (a === 'auto') { W.auto = !W.auto; knopf(); if (W.auto) weiter(); } if (a === 'aus') zusehen(false); };
  W.ta.addEventListener('scroll', lage); on('open', () => zusehen(false)); on('compiled', () => { alt.clear(); vor = 0; seen = null; });
}
const knopf = () => { W.leiste.querySelector('[data-s=auto]').innerHTML = W.auto ? `${icon('pause')}Anhalten` : `${icon('play')}Langsam laufen`; };
export function zusehen(an) {
  if (!W || W.an === an) return; const u = app.sim.uno; W.an = an; W.auto = false; u.schritt = an; W.pane.classList.toggle('schritt', an); W.box.hidden = W.leiste.hidden = W.zl.hidden = !an; alt.clear(); vor = 0; seen = null;
  if (an) { if (!app.running) { app.running = true; emit('run'); } knopf(); app.sim.resetUno(); W.box.innerHTML = ''; } else u.weiter();
  W.status();
}
function weiter() { const u = app.sim.uno; if (!u.stop) return; vor = u.stop.line; alt = new Map(u.stop.vars); u.weiter(); seen = null; W.status(); }
function lage() { if (W.an) W.zl.style.transform = `translateY(${-W.ta.scrollTop}px)`; }
function zeige(z, warten) {
  W.zl.style.top = `${10 + (z - 1) * 20}px`; W.zl.classList.toggle('wartet', warten);
  const o = (z - 1) * 20, h = W.ta.clientHeight; if (o < W.ta.scrollTop + 20 || o > W.ta.scrollTop + h - 60) W.ta.scrollTop = Math.max(0, o - h / 2 + 20); lage();
}
function male(s) {
  const q = vor ? W.ta.value.split('\n')[vor - 1]?.trim().replace(/\s*\/\/.*$/, '') : '', d = s.vars.filter(([n, x]) => alt.has(n) ? alt.get(n) !== x : vor > 0 && alt.size);
  W.box.innerHTML = `<div>${q ? `<h3>Gerade passiert</h3><pre class="ed">${W.highlight(q)}</pre>${s.tat.length || d.length ? `<ul>${s.tat.slice(-6).map(([a, b]) => `<li><code>${esc(a)}</code> ${esc(b)}</li>`).join('')}${d.map(([n, x]) => `<li><code>${esc(n)}</code> ist jetzt ${esc(x)}</li>`).join('')}</ul>` : '<p>Der Arduino ist weitergegangen, sonst hat sich nichts geändert.</p>'}` : '<h3>Das Programm steht am Anfang</h3><p>Die markierte Zeile kommt als Nächstes dran. Mit jedem Tippen macht der Arduino genau einen Schritt.</p>'}</div>${s.vars.length ? `<div><h3>Variablen</h3><dl>${s.vars.map(([n, x]) => `<dt>${esc(n)}</dt><dd${d.some((y) => y[0] === n) ? ' class="neu"' : ''}>${esc(x)}</dd>`).join('')}</dl></div>` : ''}`;
}
export function tickSchritt(dt) {
  if (!W?.an) return; const u = app.sim.uno, s = u.stop;
  if (s && s !== seen) { seen = s; t0 = 0; zeige(s.line, false); male(s); W.status(); }
  if (s && W.auto && (t0 += dt) > ZEIT) weiter();
  if (!s) { if (W.zeile !== u.line && u.line) { W.zeile = u.line; zeige(u.line, true); } } else W.zeile = 0;
}
export const schrittText = () => { const u = app.sim.uno; if (u.stop) return W.auto ? 'Der Arduino geht langsam Zeile für Zeile durch.' : 'Der Arduino wartet vor der markierten Zeile.'; const r = (u.us - u.simUs) / 1e6; return r > 0.15 ? 'Der Arduino führt gerade eine Pause aus.' : 'Der Arduino arbeitet.'; };
