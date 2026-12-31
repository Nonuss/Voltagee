import '@fontsource-variable/schibsted-grotesk';
import '@fontsource-variable/martian-mono';
import './styles/app.css';
import { app, on, emit, loadSaved, open, undo, redo, unpackLink, toast, select } from './ui/app.js';
import { initStage, updateParts, keys, fit, view } from './ui/stage.js';
import { initFlow, drawFlow, clearFlow } from './ui/flow.js';
import { initCode, tickCode, picking, probeAt } from './ui/code.js';
import { initBar, initShelf, initSide, initHud, initEmpty, refresh, tickSide, toggleRun, sheet } from './ui/panels.js';
import { tickSound } from './ui/sound.js';
import { openLibrary } from './ui/library.js';
import { weiterNachLaden } from './ui/tutorial.js';
import { initLernen, zeigeLernen, verlasseLernen, tickLernen } from './ui/lernen.js';
import { raetselNachLaden } from './ui/raetsel.js';
import { RAETSEL } from './raetsel/index.js';
import { startCircuit } from './projects/index.js';
import { TUTORIALS } from './tutorials/index.js';
import { TITLES } from './lexikon/titles.js';
import { initBook, showBook, tickBook } from './lexikon/view.js';
import { initAgent, ausLink } from './ui/agent.js';
import { initNachbau } from './ui/nachbau.js';

const $ = (s) => document.querySelector(s), doc = document.documentElement;
initStage($('#stage')); initFlow($('.flow')); initBar(); initShelf(); initSide(); initHud(); initCode($('.drawer')); initEmpty(); initBook($('.book')); initAgent($('#agent')); initNachbau($('#nachbauen')); initLernen($('#lernen'), openLibrary);

// ---------- Ansichten über die Adresse ----------
async function route() {
  const h = location.hash;
  if (h.startsWith('#a=')) { try { const r = await unpackLink(h.slice(3)); history.replaceState(null, '', '#/bauen'); open(r.c, r.title); toast('Geteilter Aufbau geöffnet.'); } catch { history.replaceState(null, '', '#/bauen'); toast('Der Link ist beschädigt und lässt sich nicht öffnen.'); } }
  if (h.startsWith('#/tutorial')) { const id = h.split('/')[2]; history.replaceState(null, '', TUTORIALS.some((t) => t.id === id) ? `#/lernen/${id}/1` : '#/lernen'); } // alte Adressen
  if (h.startsWith('#/fehlersuche')) { history.replaceState(null, '', '#/bauen'); const id = h.split('/')[2]; openLibrary(RAETSEL.some((r) => r.id === id) ? id : 'fehlersuche'); }
  if (h.startsWith('#plan=')) { history.replaceState(null, '', '#/agent'); let t = h.slice(6); try { t = decodeURIComponent(t); } catch { /* dann bleibt der Text, wie er ist */ } ausLink(t); }
  const m = location.hash.match(/^#\/(bauen|strom|lernen|nachschlagen|agent|nachbauen)(?:\/([\w-]+))?(?:\/(\d+))?/), v = m ? m[1] : 'bauen';
  if (app.view === 'lernen') { verlasseLernen(); if (v === 'nachschlagen') app.ausKurs = vorher; else if (v !== 'lernen') app.ausKurs = null; } else if (v !== 'lernen' && v !== 'nachschlagen') app.ausKurs = null;
  doc.dataset.view = v; $('#lernen').hidden = v !== 'lernen'; const book = v === 'nachschlagen', bank = v === 'bauen' || v === 'strom'; $('.bench').hidden = !bank; $('.book').hidden = !book; $('#agent').hidden = v !== 'agent'; $('#nachbauen').hidden = v !== 'nachbauen'; $('.dock').hidden = !bank;
  document.title = { bauen: 'Voltagee: Stromkreise bauen und den Strom sehen', strom: 'Strom sehen | Voltagee', lernen: 'Lernen | Voltagee', nachschlagen: `${TITLES[m?.[2]] || 'Nachschlagen'} | Voltagee`, agent: 'Agentenmodus | Voltagee', nachbauen: 'Echt nachbauen | Voltagee' }[v];
  $('meta[name=theme-color]').content = v === 'strom' ? '#0D1412' : v === 'bauen' ? '#D5DDD9' : '#F4F7F5';
  const ch = app.view !== v; app.view = v; if (ch) emit('view'); if (book) showBook(m[2]); if (v === 'lernen') zeigeLernen(m[2], m[3]); vorher = location.hash;
}
let vorher = '';
addEventListener('hashchange', route);
addEventListener('popstate', () => { app.zurueck = true; }); addEventListener('click', () => { app.zurueck = false; }, true); // Zurück im Browser landet wieder an der gelesenen Stelle

addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.target.closest?.('input, textarea, select, dialog')) return; if (['lernen', 'nachschlagen', 'agent', 'nachbauen'].includes(app.view)) return;
  const k = e.key.toLowerCase();
  if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if ((e.metaKey || e.ctrlKey) && k === 'y') { e.preventDefault(); redo(); return; }
  if (e.key === ' ' && !e.target.closest?.('button, a')) { e.preventDefault(); toggleRun(); return; }
  if (k === 'f' && !e.metaKey && !e.ctrlKey) { fit(); return; }
  if (!e.target.closest?.('button, a') || ['Escape'].includes(e.key) || e.target.closest('.stage')) if (keys(e)) e.preventDefault();
});
$('#stage').addEventListener('pointerdown', () => sheet(''), true);
$('#stage').addEventListener('click', (e) => { void e; });
on('fit', () => fit()); on('probe', (p) => probeAt(p.x, p.y, p.name));
on('pick', (p) => $('#stage').classList.toggle('picking', !!p));

// ---------- Bildschirmtastatur ----------
// iOS vergrößert die Seite, sobald ein Feld mit kleiner Schrift angetippt wird. maximum-scale verhindert nur das, mit zwei Fingern lässt sich dort weiter zoomen.
if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) $('meta[name=viewport]').content += ', maximum-scale=1';
if (window.visualViewport && matchMedia('(pointer: coarse)').matches) {
  const vv = visualViewport, sieh = () => {
    const feld = document.activeElement?.matches?.('input, textarea') ? document.activeElement : null, an = !!feld?.closest('.drawer') && innerWidth < 900 && doc.clientHeight - vv.height * vv.scale > 150;
    doc.classList.toggle('tippt', an); if (!an) { if (!feld && scrollY) scrollTo(0, 0); return; }
    doc.style.setProperty('--frei', `${Math.round(vv.height)}px`); doc.style.setProperty('--oben', `${Math.round(vv.offsetTop)}px`);
  };
  for (const e of ['resize', 'scroll']) vv.addEventListener(e, sieh); document.addEventListener('focusout', () => setTimeout(sieh, 60));
}

// ---------- Start ----------
if (!location.hash.startsWith('#a=')) { const s = loadSaved(); if (s && s.c.parts.length) open(s.c, s.title); else open(startCircuit(), 'Erste LED'); app.undo.length = 0; weiterNachLaden(); raetselNachLaden(); }
route().then(() => { if (!app.c.parts.length && !app.undo.length) open(startCircuit()); });

// ---------- Takt ----------
let last = performance.now(), n = 0, dark = false;
app.load = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; n++;
  if (app.view === 'bauen' || app.view === 'strom') {
    if (app.running && app.c.parts.length) { const want = dt * app.speed, did = (app.sim.setWindow(app.speed), app.sim.advance(want, 10)); app.load += ((want > 0 ? did / want : 1) - app.load) * 0.05; }
    updateParts();
    if (app.view === 'strom') { drawFlow(dt); dark = true; } else if (dark) { clearFlow(); dark = false; }
    tickCode(dt); if (n % 6 === 0) tickSide(); if (n % 24 === 0) refresh();
  } else if (app.view === 'nachschlagen') tickBook(dt); else if (app.view === 'lernen') tickLernen(dt);
  tickSound(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (import.meta.env.DEV) Promise.all([import('./ui/app.js'), import('./ui/stage.js'), import('./ui/guide.js'), import('./core/edit.js'), import('./core/terminals.js')]).then(([a, s, g, e, t]) => Object.assign(window, { app, view, select, probeAt, picking, M: { ...a, ...s, ...g, ...e, ...t } })); // nur zum Prüfen
