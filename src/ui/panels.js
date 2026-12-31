// Regal, Vorschläge, Werte und Leisten
import { app, on, emit, commit, select, setProp, setView, undo, redo, snapshot, changed, toast, open, packLink } from './app.js';
import { CATALOG, CATS, si, pinNames } from '../parts/catalog.js';
import { DEFS, drawPart, WIRE } from '../parts/draw.js';
import { makePart, emptyCircuit, DEFAULT_CODE } from '../core/build.js';
import { byId, isWire, bounds, sanitize } from '../core/edit.js';
import { SHAPE, terminals } from '../core/terminals.js';
import { UNO_PINS } from '../core/elements.js';
import { U, key } from '../core/geom.js';
import { icon } from './icons.js';
import { arm, armed, dragIn, disarm, zoomAt, fit, delSel, copySel, turnSel, flipSel, aim, mark, showGhost, goTo, fieldText } from './stage.js';
import { netText, curText, dropText, wireText, alternating } from './werte.js';
import { showTab, drawer, gotoLine } from './code.js';
import { setSound } from './sound.js';
import { advise, wertFuer } from '../advisor/index.js';
import { autoPlace } from '../core/place.js';
import { explain } from './explain.js';
import { lage } from './strom.js';
import { Ruhe, Satz } from './ruhe.js';
import { umriss } from './umriss.js';
import { ramp, scale } from './flow.js';
import { guideHtml, guideAct, guideTick, guideZiele } from './guide.js';
import { raetselTick } from './raetsel.js';
import { openLibrary } from './library.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
void DEFS;

// ---------- Kopfleiste ----------
const VIEWS = [['bauen', 'Bauen', 'wrench'], ['strom', 'Strom', 'lightning'], ['nachschlagen', 'Nachschlagen', 'book-open']];
export function initBar() {
  $('.views').innerHTML = VIEWS.map(([v, l, i]) => `<a href="#/${v}" data-v="${v}">${icon(i)}<span>${l}</span></a>`).join('');
  $('.tools').innerHTML = `<button class="btn" data-t="lib" aria-label="Tutorials und Projekte">${icon('folder-open')}<span>Tutorials</span></button>
  <div class="grp edit"><button class="ib" data-t="undo" aria-label="Rückgängig" title="Rückgängig (⌘Z)">${icon('arrow-u-up-left')}</button><button class="ib" data-t="redo" aria-label="Wiederholen" title="Wiederholen (⇧⌘Z)">${icon('arrow-u-up-right')}</button></div>
  <button class="ib run" data-t="run"></button>
  <button class="ib" data-t="sound"></button><button class="btn" data-t="share">${icon('share-network')}<span>Teilen</span></button>`;
  $('.tools').onclick = (e) => { const t = e.target.closest('[data-t]')?.dataset.t; if (t === 'undo') undo(); if (t === 'redo') redo(); if (t === 'run') toggleRun(); if (t === 'lib') openLibrary(); if (t === 'share') shareSheet(); if (t === 'sound') { setSound(!app.sound); bar(); } };
  on('view circuit run', bar); bar();
}
export function toggleRun() { app.running = !app.running; emit('run'); }
function bar() {
  document.querySelectorAll('.views a').forEach((a) => (a.dataset.v === app.view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  for (const r of document.querySelectorAll('[data-t=run], [data-h=run]')) { r.innerHTML = icon(app.running ? 'pause' : 'play'); r.setAttribute('aria-label', app.running ? 'Anhalten' : 'Weiterlaufen'); r.title = app.running ? 'Anhalten (Leertaste)' : 'Weiterlaufen (Leertaste)'; }
  const s = $('[data-t=sound]'); s.innerHTML = icon(app.sound ? 'speaker-high' : 'speaker-slash'); s.setAttribute('aria-label', app.sound ? 'Ton ausschalten' : 'Ton einschalten'); s.title = s.getAttribute('aria-label');
  $('[data-t=undo]').disabled = !app.undo.length; $('[data-t=redo]').disabled = !app.redo.length;
}

// ---------- Regal ----------
export function thumb(type, size = 46) {
  const p = makePart(type, 0, 0), b = type === 'board' ? { x: -1.4, y: -1.4, w: 31.8, h: 21.8 } : type === 'uno' ? { x: -2.6, y: -0.4, w: 30, h: 22 } : bounds({ parts: [p], wires: [] }), { x, y, w, h } = umriss(p, b);
  const m = Math.max(w, h) * 0.04; return `<svg viewBox="${(x - m) * U} ${(y - m) * U} ${(w + 2 * m) * U} ${(h + 2 * m) * U}" width="${size}" height="${size}" aria-hidden="true">${drawPart(p)}</svg>`;
}
export function initShelf() {
  const s = $('.shelf');
  s.innerHTML = `<div class="shhead"><h2>Bauteile</h2><button class="ib close" data-close aria-label="Schließen">${icon('x')}</button><label class="search">${icon('magnifying-glass')}<span class="vh">Bauteil suchen</span><input type="search" placeholder="Suchen" autocomplete="off"></label></div>
  <div class="shlist">${CATS.map(([id, n]) => `<section data-cat="${id}"><h3>${n}</h3><div class="grid">${Object.entries(CATALOG).filter(([, c]) => c.cat === id).map(([t, c]) => `<button class="it" data-type="${t}" data-find="${(c.name + ' ' + c.find).toLowerCase()}" title="${esc(c.info)}">${thumb(t)}<span>${c.name}</span></button>`).join('')}</div></section>`).join('')}<p class="none" hidden>Dieses Bauteil gibt es hier noch nicht. Versuch es mit einem anderen Wort.</p><p class="legal"><a href="https://scirostudios.com/impressum.html">Impressum</a> <a href="./datenschutz.html">Datenschutz</a></p></div>`;
  $('input', s).oninput = (e) => { const q = e.target.value.trim().toLowerCase(); let any = false; s.querySelectorAll('section').forEach((sec) => { let vis = false; sec.querySelectorAll('.it').forEach((b) => { const m = !q || b.dataset.find.includes(q); b.hidden = !m; vis ||= m; }); sec.hidden = !vis; any ||= vis; }); $('.none', s).hidden = any; };
  s.addEventListener('pointerdown', (e) => { const b = e.target.closest('.it'); if (!b || e.button) return; if (e.pointerType === 'touch') return; e.preventDefault(); b.focus(); b.__ptr = true; if (armed() === b.dataset.type) { disarm(); return; } dragIn(b.dataset.type, e); });
  s.addEventListener('click', (e) => { const b = e.target.closest('.it'); if (!b) return; if (b.__ptr) { b.__ptr = false; if (e.detail) return; } if (e.detail === 0) placeAuto(b.dataset.type); else { arm(b.dataset.type); sheet(''); } });
  on('arm', () => s.querySelectorAll('.it').forEach((b) => b.setAttribute('aria-pressed', b.dataset.type === armed())));
}
export function placeAuto(type, props) {
  if (type === 'uno' && app.c.parts.some((p) => p.type === 'uno')) return toast('Voltagee rechnet mit einem Arduino je Aufbau.');
  let id; commit((c) => { id = autoPlace(c, type, props).id; }); select([id]); goTo(id); emit('built');
}

// ---------- Rechte Spalte ----------
let side, list = [], sig = '', insSig = '', stand = 0, zeiger = 0;
const ruhe = new Ruhe(), satz = new Satz(), uhr = () => performance.now() / 1000;
// Was eingeklappt ist, merkt sich der Browser. Die Vorschläge öffnen sich nur von selbst, wenn etwas fehlt.
const klapp = { zu: false, wert: false }; let offen = false, noetig = true;
try { Object.assign(klapp, JSON.parse(localStorage.getItem('voltagee-klapp') || '{}')); } catch { /* gesperrt */ }
const merken = () => { try { localStorage.setItem('voltagee-klapp', JSON.stringify(klapp)); } catch { /* gesperrt */ } };
const schmal = matchMedia('(max-width: 899px)'); // am Handy klappt schon das ganze Blatt auf und zu
const istOffen = () => schmal.matches || offen || (noetig && !klapp.zu);
function klappen() { const auf = istOffen(), b = $('.adv .falt'); $('.adv').classList.toggle('zu', !auf); b.setAttribute('aria-expanded', auf); b.disabled = schmal.matches; if (!auf) { showGhost(null); aim([]); } }
function werte() { // Passender Wert für das ausgewählte Teil
  const box = $('.ins .rat'); if (!box) return; const o = app.sel.size === 1 && byId(app.c, [...app.sel][0]), w = o && !isWire(o) ? wertFuer(app.c, o.id) : null; box.hidden = !w; box.__w = w; if (!w) return;
  const h = `<p><strong>${w.kopf}</strong></p><p>${w.text}</p>${w.formel ? `<p class="fo">${w.formel}</p>` : ''}${w.dazu ? `<p>${w.dazu}</p>` : ''}${w.fix ? `<button class="btn sm pri" data-i="wert">${w.fix.label}</button>` : ''}`.replace(/(\d) (?=[kMmµ]?[ΩAVW]\b|[kM]?Ω)/g, '$1\u00a0');
  $('summary span', box).textContent = w.frage; const d = $('.rt', box); if (d.__h !== h) { d.__h = h; d.innerHTML = h; }
}
const LV = { fehler: ['warning-octagon', 'Das verhindert, dass es funktioniert'], warnung: ['warning', 'Achtung'], tipp: ['lightbulb', 'Besser so'], idee: ['sparkle', 'Als Nächstes'] };
export function initSide() {
  side = $('.side');
  side.innerHTML = `<div class="ins"></div><div class="guide" hidden></div><div class="adv"><div class="advhead"><h2><button class="falt" aria-expanded="true" aria-controls="advlist"><span></span>${icon('caret-down')}</button></h2><button class="ib close" data-close aria-label="Schließen">${icon('x')}</button></div><div class="advlist" id="advlist"></div></div><div class="lesen" hidden></div>`;
  schmal.addEventListener('change', klappen);
  $('.melde').onclick = () => { if (document.documentElement.dataset.sheet !== 'hilfe') sheet('hilfe'); side.scrollTop = 0; $('.adv .advhead .close').focus({ preventScroll: true }); };
  // Solange an einem Regler gezogen wird, rückt nichts darüber
  $('.ins').addEventListener('pointerdown', (e) => { zieht = e.target.type === 'range'; }); for (const x of ['pointerup', 'pointercancel']) addEventListener(x, () => { if (zieht) { zieht = false; refresh(true); } });
  $('.adv .falt').onclick = () => { if (istOffen()) { offen = false; if (noetig) klapp.zu = true; } else { klapp.zu = false; offen = !noetig; } merken(); klappen(); };
  $('.advlist').addEventListener('click', (e) => {
    const a = e.target.closest('[data-adv]'); if (!a) return; if (e.target.closest('[data-fix]')) stand++; const it = list.find((x) => x.id === a.dataset.adv), f = e.target.closest('[data-fix]'); if (!it) return;
    if (f) { const fx = it.fixes[+f.dataset.fix]; showGhost(null); aim([]); if (fx.act) { fx.act({ sound: () => { setSound(true); bar(); }, view: (v) => { location.hash = `#/${v}`; }, code: (n) => (n ? gotoLine(n) : showTab('code')), scope: () => showTab('scope') }); refresh(true); return; } const code = app.c.code; let ids; commit((c) => { ids = fx.run(c); }); if (app.c.code !== code) { app.codeError = app.sim.setCode(app.c.code); emit('code'); emit('compiled'); } select(Array.isArray(ids) ? ids.filter((i) => byId(app.c, i)) : []); fx.done && toast(fx.done); refresh(true); emit('built'); }
    else if (!e.target.closest('a') && it.targets?.length) { goTo(it.targets[0]); }
  });
  const hov = (e) => { const a = e.target.closest?.('[data-adv]'), it = a && list.find((x) => x.id === a.dataset.adv); aim(it?.targets || []); const f = e.target.closest?.('[data-fix]'), fx = f && it?.fixes[+f.dataset.fix]; if (fx?.run) { const g = structuredClone(app.c); try { fx.run(g); } catch { return; } const old = new Map([...app.c.parts, ...app.c.wires].map((o) => [o.id, JSON.stringify(o)])); const nw = (o) => old.get(o.id) !== JSON.stringify(o); showGhost({ parts: g.parts.filter(nw), wires: g.wires.filter(nw) }); } else showGhost(null); };
  $('.advlist').addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch') hov(e); }); $('.advlist').addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') zeiger = uhr() + 4; }); $('.advlist').addEventListener('focusin', hov); $('.advlist').addEventListener('pointerleave', () => { zeiger = 0; aim([]); showGhost(null); });
  $('.ins').addEventListener('click', insClick); $('.ins').addEventListener('input', insInput); $('.ins').addEventListener('change', insInput);
  $('.guide').addEventListener('click', guideAct); $('.lesen').addEventListener('click', lesenAct); $('.lesen').addEventListener('change', lesenAct);
  on('sel circuit view', () => { inspector(true); }); on('circuit compiled', () => { stand++; }); on('circuit view compiled run', () => refresh(true)); on('gedreht', (g) => toast(`${g[0].type === 'led' ? 'Die LED' : 'Der Summer'} wurde passend gedreht. ${g[0].type === 'led' ? 'Das lange Bein' : 'Plus'} gehört zur Plusseite.`)); on('view guide open', layout); on('open', () => showGhost(null)); on('sel', () => { if (app.sel.size && matchMedia('(max-width: 899px)').matches && app.view !== 'nachschlagen') document.documentElement.classList.add('has-sel'); else document.documentElement.classList.remove('has-sel'); });
  layout();
}
let zieht = false, stumm = false; // bei der Fehlersuche verrät der Helfer nichts
// In einem Tutorial oder Projekt meldet sich der Helfer erst, wenn alles steckt, und nur bei einem Fehler. Vorher fehlt ja immer etwas
const raet = () => { const g = app.guide; return !g || (!g.raetsel && (g.tut ? ['test', 'ende'].includes(g.phase) : g.done || g.at >= g.steps.length)); };
const helfer = () => { $('.adv').hidden = app.view === 'strom' || !raet() || (!!app.guide && !schlimm); document.documentElement.classList.toggle('needs-help', schlimm && raet()); melden(); };
let schlimm = false, kopf = null, art = '';
function layout() {
  const st = app.view === 'strom'; document.documentElement.classList.toggle('guiding', !!app.guide && app.view === 'bauen'); $('.lesen').hidden = !st; $('.adv').hidden = true; helfer(); $('.guide').hidden = st || !app.guide; if (st) lesen(); if (app.guide) $('.guide').innerHTML = guideHtml(); if (!app.guide?.raetsel !== !stumm) { stumm = !stumm; refresh(true); } inspector(true);
}
export function refresh(force) {
  if (app.view === 'nachschlagen' || app.view === 'agent') return; if (app.guide) { guideTick(); }
  if (zieht || (uhr() < zeiger && !force)) return; // nichts unter der Maus verschieben
  list = app.guide?.raetsel ? [] : ruhe.liste(advise(app).filter((x) => !app.guide?.tut || x.id !== 'pins') /* manches Teil bekommt seinen Code erst im nächsten Kapitel */, uhr(), stand); const s = JSON.stringify(list.map((x) => [x.id, x.level, x.title, x.text, x.fixes?.map((f) => f.label)])); werte(); if (s === sig) return helfer(); sig = s;
  const bad = list.some((x) => x.level === 'fehler'), warn = list.some((x) => x.level === 'warnung'), idle = !app.c.parts.length;
  schlimm = bad || warn;
  // Die wichtigste Meldung steht groß oben, der Rest darunter. Rot heißt falsch, dunkel heißt: Da fehlt noch etwas
  kopf = schlimm ? list[0] : null; art = !kopf ? '' : kopf.fehlt || kopf.level !== 'fehler' ? 'fehlt' : 'falsch'; helfer(); noetig = bad || warn || idle; if (noetig) offen = false; klappen();
  $('.adv').dataset.art = art; $('.adv h2 span').innerHTML = kopf ? kopf.title : idle ? 'So fängst du an' : 'Kein Fehler gefunden. Das passt dazu';
  $('.advlist').innerHTML = list.map((x) => `<article class="ad ${x === kopf ? 'kopf' : x.level}" data-adv="${esc(x.id)}">${x === kopf ? '' : `<h3>${icon(LV[x.level][0])}<span>${x.title}</span></h3>`}<p>${fest(x.text)}</p><div class="fx">${(x.fixes || []).map((f, i) => `<button class="btn${i || x.level === 'idee' ? '' : ' pri'}" data-fix="${i}">${fest(f.label)}</button>`).join('')}${x.lex ? `<a href="#/nachschlagen/${x.lex}">Warum ist das so?</a>` : ''}</div></article>`).join('') || (idle ? '<p class="calm">Sobald etwas auf der Werkbank liegt, steht hier, was noch fehlt und wie du es mit einem Klick ergänzt.</p>' : '') || '<p class="calm">Alles in Ordnung. Schalte auf „Strom“ und sieh zu, was in der Schaltung passiert.</p>';
  emit('advice', list);
}
const fest = (s) => String(s).replace(/(\d) (?=[kMmµ]?[ΩAVW]\b|[kM]?Ω)/g, '$1\u00a0'); // Zahl und Einheit bleiben in einer Zeile
// Umrandung auf der Werkbank und am Handy der Streifen über der unteren Leiste
function melden() {
  const zeig = kopf && raet() && app.view === 'bauen', b = $('.melde'); mark(zeig ? kopf.targets || [] : [], zeig ? art : ''); b.hidden = !zeig; b.dataset.art = art;
  const h = zeig ? `${icon(LV[kopf.level][0])}<span>${kopf.title}</span>${icon('caret-up')}` : ''; if (b.__h !== h) { b.__h = h; b.innerHTML = h; }
}
export const adviceList = () => list;

const field = (p, f) => {
  const [k, lab, kind, o] = f, v = p.props[k], id = `f-${k}`;
  if (kind === 'select') return `<div class="row"><label for="${id}">${lab}</label><select id="${id}" data-k="${k}" data-kind="select">${o.map(([x, t], i) => `<option value="${i}"${String(x) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
  if (kind === 'preset') return `<div class="row"><label for="${id}">${lab}</label><select id="${id}" data-k="${k}" data-kind="preset">${o.map(([t, x], i) => `<option value="${i}"${Object.keys(x).every((m) => x[m] === p.props[m]) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
  if (kind === 'bool') return `<div class="row"><label for="${id}">${lab}</label><input id="${id}" type="checkbox" class="sw" data-k="${k}" data-kind="bool"${v ? ' checked' : ''}></div>`;
  const [lo, hi] = o, r = kind === 'log' ? (Math.log(v / lo) / Math.log(hi / lo)) * 1000 : ((v - lo) / (hi - lo)) * 1000;
  return `<div class="rng"><label for="${id}">${lab}<output>${fieldText(f, v)}</output></label><input id="${id}" type="range" min="0" max="1000" value="${r}" data-k="${k}" data-kind="${kind}"></div>`;
};
function inspector(force) {
  const box = $('.ins'), ids = [...app.sel], o = ids.length === 1 && byId(app.c, ids[0]), edit = app.view === 'bauen'; const s = `${app.view}|${ids.join()}|${o ? JSON.stringify({ ...o, x: 0, y: 0, ends: 0, a: 0, b: 0, props: null }) : ''}`;
  if (!ids.length) { box.innerHTML = ''; insSig = ''; return; }
  if (s === insSig) { if (force && o && !isWire(o)) (CATALOG[o.type].fields || []).forEach((f) => { const i = $(`#f-${f[0]}`, box); if (!i || i === document.activeElement) return; if (f[2] === 'range' || f[2] === 'log') { const [lo, hi] = f[3], v = o.props[f[0]]; i.value = f[2] === 'log' ? (Math.log(v / lo) / Math.log(hi / lo)) * 1000 : ((v - lo) / (hi - lo)) * 1000; i.previousElementSibling.querySelector('output').textContent = fieldText(f, v); } else if (f[2] === 'bool') i.checked = o.props[f[0]]; else if (f[2] === 'select') i.value = f[3].findIndex(([x]) => String(x) === String(o.props[f[0]])); }); gehalten(); live(); return; }
  insSig = s; const act = (a, i, l) => `<button class="btn sm" data-i="${a}">${icon(i)}${l}</button>`;
  if (!o) { box.innerHTML = `<div class="ih"><h2>Auswahl</h2><button class="ib" data-i="none" aria-label="Auswahl aufheben">${icon('x')}</button></div><p>Zieh die markierten Teile gemeinsam an einen anderen Platz.</p><div class="ia">${act('copy', 'copy-simple', 'Verdoppeln')}${act('del', 'trash', 'Löschen')}</div>`; return; }
  if (isWire(o)) { box.innerHTML = `<div class="ih"><h2>Kabel</h2><button class="ib" data-i="none" aria-label="Auswahl aufheben">${icon('x')}</button></div>${edit ? `<div class="cols" role="group" aria-label="Kabelfarbe">${Object.entries(WIRE).filter(([k]) => k !== 'braun' && k !== 'grau').map(([k, v]) => `<button data-col="${k}" style="--c:${v}" aria-label="${k.replace('ue', 'ü').replace('weiss', 'weiß')}" aria-pressed="${o.color === k}"></button>`).join('')}</div>` : ''}<dl class="live"></dl>${edit ? `<div class="ia">${o.bend ? act('unbend', 'path', 'Gerade ziehen') : ''}${act('del', 'trash', 'Löschen')}</div>` : ''}`; live(); return; }
  const c = CATALOG[o.type], sh = SHAPE[o.type];
  const pin = o.type === 'button' && tasterPin(o);
  box.innerHTML = `<div class="ih"><h2>${c.name}${pin ? ` an ${pin}` : ''}</h2><button class="ib" data-i="none" aria-label="Auswahl aufheben">${icon('x')}</button></div><p>${c.info} <a href="#/nachschlagen/${c.lex}">Nachschlagen</a></p>
  ${c.fields ? `<div class="flds">${c.fields.map((f) => field(o, f)).join('')}</div>` : ''}${o.type === 'button' ? '<div class="gehalten"></div>' : ''}${edit ? `<details class="rat" hidden${klapp.wert ? ' open' : ''}><summary><span></span>${icon('caret-down')}</summary><div class="rt"></div></details>` : ''}<p class="say" role="status"></p><dl class="live"></dl>
  ${edit ? `<div class="ia">${o.type === 'uno' ? act('code', 'code', 'Code öffnen') : ''}${sh.norot || o.type === 'board' ? '' : act('turn', 'arrow-clockwise', 'Drehen')}${sh.kind === 'ends' && !['resistor', 'coil', 'kerko', 'ldr', 'ntc', 'fuse', 'piezo'].includes(o.type) ? act('flip', 'caret-right', 'Umpolen') : ''}${o.type === 'uno' ? '' : act('copy', 'copy-simple', 'Verdoppeln')}${act('del', 'trash', 'Löschen')}</div>` : ''}`;
  const rat = $('.rat', box); if (rat) rat.ontoggle = () => { if (klapp.wert !== rat.open) { klapp.wert = rat.open; merken(); } };
  gehalten(); werte(); live();
}
// Pin, an dem ein Taster hängt, damit man mehrere auseinanderhält
function tasterPin(o) { const { nl } = app.sim, u = app.c.parts.find((p) => p.type === 'uno'); if (!nl || !u) return ''; const s = new Set(terminals(o).map((t) => nl.netAt(...t))), k = UNO_PINS.findIndex(([n, x, y]) => /^[DA]\d+$/.test(n) && s.has(nl.netAt(u.x + x, u.y + y))); return k < 0 ? '' : `Pin ${UNO_PINS[k][0].replace(/^D/, '')}`; }
function gehalten() {
  const box = $('.gehalten'); if (!box) return; const L = app.c.parts.filter((p) => p.type === 'button' && p.props.hold && !app.sel.has(p.id)), t = L.map(tasterPin).filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' und $1').replace(/ (und|,) Pin /g, ' $1 ').replace(/, Pin /g, ', ');
  const h = L.length ? `<p>Du hältst auch ${t ? `${L.length > 1 ? 'die Taster' : 'den Taster'} an ${t}` : 'noch andere Taster'} gedrückt.</p><button class="btn sm" data-i="los">Alle loslassen</button>` : ''; if (box.__h !== h) { box.__h = h; box.innerHTML = h; }
}
const wechselt = (o) => (['led', 'rgb', 'seg7', 'lamp'].includes(o.type) ? 'Geht ständig an und aus. Eingeschaltet gilt:' : 'Der Strom wechselt ständig. Wenn er fließt, gilt:');
export function live() {
  const box = $('.ins'), dl = $('.live', box); if (!dl || app.sel.size !== 1) return; const o = byId(app.c, [...app.sel][0]), { sim } = app; if (!o || !sim.vMean) return; let rows = [];
  const V = (n) => (n >= 0 ? netText(sim, n) : 'frei');
  if (isWire(o)) { rows = [['Strom', wireText(sim, o.id), 'i'], ['Spannung gegen GND', V(sim.nl.netAt(...o.a)), 'u']]; }
  else {
    const e = sim.elById.get(o.id), st = sim.st(o.id), say = $('.say', box); if (say) { const roh = st.broken ? `${st.broken}` : explain(o, e, sim), z = satz.zeige(o.id, roh, !!e && [...e.mean].some((x) => Math.abs(x) > 2e-6), uhr()), t = st.broken ? roh : z.blinkt ? `${wechselt(o)} ${z.text}` : z.text; if (say.__t !== t) { say.__t = t; say.innerHTML = st.broken ? `<strong>Kaputt: ${esc(t)}</strong> <button class="btn sm pri" data-i="heal">Neues Teil einsetzen</button>` : t; say.classList.toggle('bad', !!st.broken); } }
    if (e && e.n.length === 2) { rows = [['Spannung', dropText(e), 'u'], ['Strom', curText(e), 'i']]; const P = Math.abs(e.q.P); if (!['elko', 'kerko', 'meter', 'coil'].includes(o.type)) rows.push(['Leistung', si(P < 1e-7 ? 0 : P, 'W')]); }
    else if (e && o.type !== 'uno') rows = pinNames(o).map((n, i) => [n, V(e.n[i]), 'u']);
    else if (e) rows = [['Versorgung', si(st.v5 || 0, 'V'), 'u'], ['Strom aus dem 5-V-Pin', si(Math.abs(e.q.m[e.n5 ?? 13] || 0), 'A'), 'i']];
  }
  const h = rows.map(([a, b, c]) => `<div><dt>${a}</dt><dd class="${c || ''}">${b}</dd></div>`).join(''); if (dl.__h !== h) { dl.__h = h; dl.innerHTML = h; }
}
function insClick(e) {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.i, id = [...app.sel][0];
  if (b.dataset.col) { commit((c) => { byId(c, id).color = b.dataset.col; }); insSig = ''; inspector(); }
  if (a === 'none') select([]); if (a === 'del') delSel(); if (a === 'copy') copySel(); if (a === 'turn') turnSel(); if (a === 'flip') flipSel(); if (a === 'code') showTab('code'); if (a === 'unbend') commit((c) => { delete byId(c, id).bend; });
  if (a === 'heal') { heal(id); }
  if (a === 'los') commit((c) => { for (const p of c.parts) if (p.type === 'button') p.props.hold = false; });
  if (a === 'wert') { const f = $('.ins .rat').__w?.fix; if (!f) return; let ids; commit((c) => { ids = f.run(c); }); for (const x of f.heal || []) app.sim.states.delete(x); if (f.heal) changed(); insSig = ''; select(byId(app.c, id) ? [id] : ids); inspector(); refresh(true); emit('built'); toast('Eingesetzt'); }
}
export function heal(id) { stand++; app.sim.states.delete(id); changed(); insSig = ''; inspector(); refresh(true); }
let gest = false;
function insInput(e) {
  const i = e.target, k = i.dataset.k; if (!k) return; const id = [...app.sel][0], p = byId(app.c, id), f = CATALOG[p.type].fields.find((x) => x[0] === k), kind = i.dataset.kind;
  if (e.type === 'change') { if (kind === 'range' || kind === 'log') { gest = false; return; } }
  else if (kind !== 'range' && kind !== 'log') return;
  if (kind === 'select') setProp(id, k, f[3][+i.value][0]); if (kind === 'preset') setProp(id, null, f[3][+i.value][1]); if (kind === 'bool') setProp(id, k, i.checked);
  if (kind === 'range' || kind === 'log') { const [lo, hi, st] = f[3]; let v = kind === 'log' ? +(lo * (hi / lo) ** (i.value / 1000)).toPrecision(3) : lo + Math.round((((hi - lo) * i.value) / 1000) / st) * st; v = +v.toFixed(4); setProp(id, k, v, gest); gest = true; i.previousElementSibling.querySelector('output').textContent = fieldText(f, v); }
}

// ---------- Stromansicht lesen ----------
const SPEEDS = [[1, 'Echtzeit'], [0.1, '10-mal langsamer'], [0.01, '100-mal langsamer'], [0.001, '1000-mal langsamer'], [1e-5, '100 000-mal langsamer']];
function lesen() {
  $('.lesen').innerHTML = `<div class="advhead"><h2>So liest du das Bild</h2><button class="ib close" data-close aria-label="Schließen">${icon('x')}</button></div>
  <div class="ramp"><div class="rb" style="background:linear-gradient(90deg,${[0, 0.15, 0.3, 0.46, 0.62, 0.8, 1].map(ramp).join(',')})"></div><div class="rl"><span>0 V</span><span class="rmax"></span></div></div>
  <p>Die <b>Farbe</b> zeigt die Spannung an dieser Stelle. Das <b>Tempo</b> der Punkte zeigt, wie viel Strom fließt.</p>
  <p class="acnote" hidden>Bei Wechselstrom pendeln die Punkte hin und her, hier stark verlangsamt. Das Zeichen ~ steht für Wechselstrom. Die Zahl dahinter ist der Effektivwert, also der Gleichstrom, der gleich viel Wärme erzeugen würde.</p>
  <div class="flds"><div class="row"><label for="sp">Zeit</label><select id="sp">${SPEEDS.map(([v, t]) => `<option value="${v}"${v === app.speed ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
  <div class="row"><label for="hoehe">Spannung als Höhe</label><input type="checkbox" class="sw" id="hoehe"${app.tilt ? ' checked' : ''}></div><div class="row"><label for="werte">Messwerte zeigen</label><input type="checkbox" class="sw" id="werte"${app.values ? ' checked' : ''}></div><div class="row"><label for="elek">Weg der Elektronen zeigen</label><input type="checkbox" class="sw" id="elek"${app.electrons ? ' checked' : ''}></div></div>
  <p class="enote">${app.electrons ? 'Elektronen sind negativ geladen und wandern von Minus nach Plus.' : 'Technisch zeichnet man den Strom von Plus nach Minus. Die Elektronen selbst wandern andersherum.'} In echten Kabeln kriechen sie mit weniger als einem Millimeter pro Sekunde. Trotzdem geht das Licht sofort an, weil sie das ganze Kabel schon füllen und alle gleichzeitig losgeschoben werden. <a href="#/nachschlagen/strom">Mehr zum Strom</a></p>`;
}
function lesenAct(e) {
  if (e.type !== 'change') return; const i = e.target;
  if (i.id === 'sp') { app.speed = +i.value; emit('speed'); } if (i.id === 'hoehe') { app.tilt = i.checked; emit('tilt'); } if (i.id === 'werte') app.values = i.checked; if (i.id === 'elek') { app.electrons = i.checked; const y = $('.side').scrollTop; lesen(); $('.side').scrollTop = y; $('#elek').focus(); }
}
let rm = '';
let lt = '';
function lageZeigen() {
  // Ein Fehler im Aufbau steht auch in der Stromansicht, wenn sie selbst nichts zu erklären hat
  const strom = app.view === 'strom', f = strom && kopf?.level === 'fehler' && raet(), t = strom && app.running ? lage(app.sim) : '', box = $('.lage'), s = t || (f ? `${kopf.title}.` : ''), a = f ? art : '';
  if (s + a === lt) return; lt = s + a; box.textContent = s; box.dataset.art = a; box.hidden = !s;
}
export function tickSide() { live(); if (app.guide?.tut) guideZiele(); if (app.guide?.raetsel) raetselTick(); lageZeigen(); if (app.view === 'strom') { const t = si(scale.max, 'V', 2); if (t !== rm || !$('.rmax')?.textContent) { rm = t; const m = $('.rmax'); if (m) m.textContent = t; } const a = $('.acnote'); if (a) a.hidden = !alternating(app.sim); } }

// ---------- Leisten auf der Werkbank, Handy ----------
export function sheet(n) { const d = document.documentElement; if (d.dataset.sheet === n || !n) delete d.dataset.sheet; else d.dataset.sheet = n; document.querySelectorAll('.dock button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.s === d.dataset.sheet)); if (n !== 'code' && drawer.open && matchMedia('(max-width: 899px)').matches) showTab('code', false); if (d.dataset.sheet === 'code' && !drawer.open) showTab('code', true); }
export function initHud() {
  $('.hud').innerHTML = `<button class="ib wm" data-h="wire" aria-pressed="false" title="Kabel ziehen (W)" aria-label="Kabel ziehen">${icon('plugs-connected')}</button><i></i><button class="ib" data-h="in" title="Vergrößern" aria-label="Vergrößern">${icon('plus')}</button><button class="ib" data-h="out" title="Verkleinern" aria-label="Verkleinern">${icon('minus')}</button><button class="ib" data-h="fit" title="Alles zeigen" aria-label="Alles zeigen">${icon('arrows-out')}</button><button class="ib" data-h="run"></button>`; bar();
  $('.hud').onclick = (e) => { const h = e.target.closest('[data-h]')?.dataset.h; if (h === 'in') zoomAt(1.3); if (h === 'out') zoomAt(1 / 1.3); if (h === 'fit') fit(); if (h === 'run') toggleRun(); if (h === 'wire') { app.wireMode = !app.wireMode; emit('mode'); } };
  on('mode', () => { $('.wm').setAttribute('aria-pressed', app.wireMode); hint(app.wireMode ? 'Zieh ein Kabel von einer Stelle zur anderen.' : ''); });
  $('.dock').innerHTML = [['teile', 'Teile', 'stack'], ['hilfe', 'Hilfe', 'lightbulb'], ['code', 'Code', 'code'], ['teilen', 'Teilen', 'share-network']].map(([s, l, i]) => `<button data-s="${s}" aria-pressed="false">${icon(i)}<span>${l}</span></button>`).join('');
  $('.dock').onclick = (e) => { const s = e.target.closest('[data-s]')?.dataset.s; if (s === 'teilen') shareSheet(); else if (s === 'code' && document.documentElement.dataset.sheet !== 'code') showTab('code'); else if (s) sheet(s); };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) sheet(''); });
  // Am Handy liegt das Codefeld auf einem eigenen Blatt. Wer es öffnet, soll es auch sehen
  on('drawer', () => { if (drawer.open && matchMedia('(max-width: 899px)').matches && document.documentElement.dataset.sheet !== 'code') sheet('code'); });
  on('view', () => { sheet(''); hint(''); $('.dock [data-s=hilfe] span').textContent = app.view === 'strom' ? 'Lesen' : 'Hilfe'; $('.dock [data-s=teile]').hidden = app.view !== 'bauen'; });
  on('hint', hint);
}
let ht; export function hint(t) { const h = $('.hint'); clearTimeout(ht); h.hidden = !t; h.textContent = t || ''; if (t) ht = setTimeout(() => (h.hidden = true), 6000); }
let tt; on('toast', (m) => { const t = $('.toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 3600); });

// ---------- Teilen ----------
function shareSheet() {
  const d = $('dialog.sheet'); d.innerHTML = `<div class="dh"><h2>Teilen und sichern</h2><button class="ib" data-x aria-label="Schließen">${icon('x')}</button></div><p>Der Link enthält den ganzen Aufbau samt Code. Es wird nichts hochgeladen.</p><div class="lnk"><input readonly aria-label="Link zum Aufbau"><button class="btn pri" data-x="copy">${icon('copy')}Link kopieren</button></div><div class="ia"><button class="btn" data-x="save">${icon('download-simple')}Als Datei sichern</button><button class="btn" data-x="load">${icon('file-arrow-up')}Datei öffnen</button><button class="btn" data-x="new">${icon('file-plus')}Leere Werkbank</button></div><p>Du hast die Teile zu Hause? <a href="#/nachbauen" data-x>Echt nachbauen</a></p><p>Du willst eine KI bauen lassen? <a href="#/agent" data-x>Zum Agentenmodus</a></p><p class="legal">Dein Aufbau bleibt nur in diesem Browser gespeichert. <a href="./datenschutz.html">Datenschutz</a> <a href="https://scirostudios.com/impressum.html">Impressum</a></p><input type="file" accept=".json,application/json" hidden>`;
  packLink().then((l) => { $('.lnk input', d).value = l; }).catch(() => { $('.lnk input', d).value = 'Dein Browser kann keinen Link erzeugen. Sichere die Datei.'; });
  const inp = $('input[type=file]', d);
  inp.onchange = async () => { try { open(sanitize(JSON.parse(await inp.files[0].text())), inp.files[0].name.replace(/\.json$/, '')); d.close(); toast('Aufbau geöffnet.'); } catch { toast('Diese Datei enthält keinen Voltagee-Aufbau.'); } };
  d.onclick = async (e) => { if (e.target === d) return d.close(); const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x; if (!x) d.close(); if (x === 'copy') { const i = $('.lnk input', d); try { await navigator.clipboard.writeText(i.value); } catch { i.select(); document.execCommand('copy'); } toast('Link kopiert.'); } if (x === 'load') inp.click(); if (x === 'new') { d.close(); open({ ...emptyCircuit(), code: DEFAULT_CODE }); toast('Leere Werkbank. Mit Rückgängig holst du den alten Aufbau zurück.'); }
    if (x === 'save') { const u = URL.createObjectURL(new Blob([JSON.stringify({ ...app.c, title: app.title }, null, 1)], { type: 'application/json' })); Object.assign(document.createElement('a'), { href: u, download: 'voltagee-aufbau.json' }).click(); setTimeout(() => URL.revokeObjectURL(u), 1000); } };
  d.showModal();
}
// Leere Werkbank
export function initEmpty() {
  const e = $('.empty'); e.innerHTML = `<h2>Leere Werkbank</h2><p>Zieh links ein Bauteil heraus oder starte mit einem dieser Aufbauten.</p><div class="ia"><button class="btn pri" data-e="uno">Arduino und Steckbrett</button><button class="btn" data-e="bat">Batterie und Steckbrett</button><button class="btn" data-e="lib">Tutorials und Projekte</button></div>`;
  e.onclick = (ev) => { const x = ev.target.closest('[data-e]')?.dataset.e; if (!x) return; if (x === 'lib') return openLibrary(); commit((c) => { autoPlace(c, 'board'); autoPlace(c, x === 'uno' ? 'uno' : 'battery'); }); emit('fit'); };
  const f = () => { e.hidden = app.c.parts.length > 0 || app.view !== 'bauen'; }; on('circuit view', f); f();
}
void terminals; void key; void snapshot; void setView;
