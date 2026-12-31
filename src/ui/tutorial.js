// Ein Kapitel auf der Werkbank: bauen, Code übernehmen, ausprobieren. Gelesen wird vorher in der Ansicht Lernen (lernen.js)
import { app, on, emit, open, setCode, commit, toast } from './app.js';
import { TUTORIALS, LEKTIONEN, tutorial } from '../tutorials/index.js';
import AUFBAU from '../tutorials/aufbau.json';
import { Beobachter } from '../tutorials/beobachter.js';
import { CATALOG } from '../parts/catalog.js';
import { titleOf } from '../lexikon/titles.js';
import { highlight, showTab, schrittStart } from './code.js';
import { icon } from './icons.js';
import { woerterIn, stelle } from '../tutorials/woerter.js';
import { satz } from '../kurs/text.js';
import { Mess } from '../tutorials/messen.js';
import { field, eingabe, nachziehen } from './regler.js';
import { umpolen } from '../advisor/richtung.js';

const LEER = 'void setup() {\n}\n\nvoid loop() {\n}\n', KEY = 'voltagee:tutorial', esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const aufbau = (id) => { const a = AUFBAU[id]; return { c: { parts: structuredClone(a.parts), wires: structuredClone(a.wires), code: tutorial(id).kapitel.at(-1).code ?? '' }, steps: a.steps, namen: a.namen }; };
const lies = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const merke = (g) => { try { const m = lies(); localStorage.setItem(KEY, JSON.stringify({ ...m, offen: g ? g.id : null, ...(g ? { [g.id]: { kap: g.kap, phase: g.phase } } : {}) })); } catch { /* Speicher gesperrt */ } };
// Welche Kapitel schon geschafft sind und wo zuletzt gelesen wurde
const KURS = 'voltagee:kurs', kursLies = () => { try { return { fertig: {}, ...JSON.parse(localStorage.getItem(KURS)) }; } catch { return { fertig: {} }; } }, kursSchreib = (k) => { try { localStorage.setItem(KURS, JSON.stringify(k)); } catch { /* Speicher gesperrt */ } };
export const fertig = (id, kap) => !!kursLies().fertig[`${id}/${kap}`];
export const zuletzt = () => { const m = /^([\w-]+)\/(\d+)$/.exec(kursLies().ort || ''); return m && tutorial(m[1])?.kapitel[+m[2]] ? { id: m[1], kap: +m[2] } : null; };
export const merkeOrt = (id, kap) => { const k = kursLies(); k.ort = `${id}/${kap}`; kursSchreib(k); };
function geschafft(id, kap) { const k = kursLies(); if (k.fertig[`${id}/${kap}`]) return; k.fertig[`${id}/${kap}`] = 1; kursSchreib(k); }
export const steil = (id) => { const z = {}; for (const [, t] of Object.entries(tutorial(id).teile)) { const c = CATALOG[t.typ], l = ['resistor'].includes(t.typ) ? ` ${t.r >= 1000 ? `${String(t.r / 1000).replace('.', ',')} kΩ` : `${t.r} Ω`}` : t.typ === 'led' ? ` ${{ rot: 'rot', gelb: 'gelb', gruen: 'grün', blau: 'blau', weiss: 'weiß' }[t.color]}` : '', k = c.name + l; z[k] = (z[k] || 0) + 1; } return [...(tutorial(id).ohne ? [] : ['Arduino Uno']), 'Steckbrett', ...Object.entries(z).map(([k, n]) => (n > 1 ? `${n} × ${k}` : k)), 'Steckkabel']; };

let beob = null;
const kapitel = (g) => tutorial(g.id).kapitel[g.kap], neue = (g) => g.steps.filter((s) => s.stufe === g.kap && !['uno', 'board'].includes(g.full.parts.find((p) => p.id === s.id)?.type));
const hoch = () => { const s = document.querySelector('.side'); if (s) s.scrollTop = 0; };
export function starte(id, kap = 0, phase = 'bauen') { // ab Kapitel kap; was vorher dazukam, ist schon aufgebaut
  const t = tutorial(id), a = aufbau(id), da = new Set(a.steps.filter((s) => s.stufe < kap || (s.stufe === kap && phase !== 'bauen')).map((s) => s.id)), c = { parts: a.c.parts.filter((p) => da.has(p.id) || ['uno', 'board'].includes(p.type)), wires: a.c.wires.filter((w) => da.has(w.id)), code: t.ohne ? '' : phase === 'test' ? t.kapitel[kap].code : kap ? t.kapitel[kap - 1].code : LEER };
  const full = structuredClone(a.c); open(structuredClone(c), t.titel); richte(id, full, a, kap, phase); location.hash = '#/bauen'; emit('guide'); emit('tut-start', full);
}
// Vom Lesen auf die Werkbank. Bei Programmen baust du auf deinem eigenen Aufbau weiter, die Grundlagen beginnen jedes Mal sauber
export function baue(id, kap) {
  const g = app.guide; if (g?.tut && g.id === id && g.kap === kap && g.phase !== 'ende') { location.hash = '#/bauen'; return; }
  if (g?.tut && g.id === id && g.kap === kap - 1 && !tutorial(id).ohne && ['test', 'ende'].includes(g.phase)) { location.hash = '#/bauen'; return phase('bauen', kap); }
  starte(id, kap);
}
function richte(id, full, a, kap, phase) { app.guide = { id, tut: true, ohne: !!tutorial(id).ohne, p: { title: tutorial(id).titel }, full, steps: a.steps, namen: a.namen, at: -1, kap, phase }; beob = null; merke(app.guide); }
export function weiterNachLaden() { const m = lies(), id = m.offen, t = id && tutorial(id); if (!t || !m[id] || app.title !== t.titel || !(m[id].kap < t.kapitel.length)) return; const a = aufbau(id); richte(id, structuredClone(a.c), a, m[id].kap, ['code', 'test', 'ende'].includes(m[id].phase) ? m[id].phase : 'bauen'); emit('guide'); }
export const beendet = () => { merke(null); beob = null; };
function phase(p, kap = app.guide.kap) { const g = app.guide; g.phase = p; g.kap = kap; g.at = -1; beob = null; merke(g); emit('tut-phase'); hoch(); }
// Welche Schritte sind jetzt dran?
export const grenze = (g) => { if (!g.tut) return g.steps.length; let n = 0; while (n < g.steps.length && g.steps[n].stufe <= g.kap) n++; return n; };
export function gebaut() { const g = app.guide; if (g.phase === 'bauen') phase(tutorial(g.id).ohne ? 'test' : 'code'); }

// Wörter und Zeichen im Code: was neu ist und was schon vorkam
export function woerter(t, kap) {
  const alt = new Set(); for (const u of TUTORIALS) { if (u === t) break; if (u.grund && !u.ohne) for (const k of u.kapitel) woerterIn(k.code).forEach((w) => alt.add(w)); } for (const k of t.kapitel.slice(0, kap)) woerterIn(k.code).forEach((w) => alt.add(w));
  const L = woerterIn(t.kapitel[kap].code), neu = L.filter((w) => !alt.has(w)), da = L.filter((w) => alt.has(w)), liste = (W) => `<dl class="wb">${W.map((w) => `<dt>${esc(w.w)}</dt><dd>${esc(w.x)}</dd>`).join('')}</dl>`;
  return `<details class="kaps"><summary>${icon('book-open')}${neu.length ? 'Neue Wörter und Zeichen' : 'Wörter und Zeichen'}</summary>${neu.length ? liste(neu) : ''}${!da.length ? '' : neu.length ? `<details class="kaps"><summary>${icon('caret-down')}Das kennst du schon</summary>${liste(da)}</details>` : liste(da)}</details>`;
}

// ---------- Regler und Rechnung neben dem Aufbau ----------
const teilVon = (g, n) => app.c.parts.find((p) => p.id === (ids?.[n] ?? g.namen[n])); let ids = null;
function reglerHtml(g, k) {
  const L = (k.regler || []).map((r) => [].concat(r)).map(([n, name]) => {
    const p = teilVon(g, n); if (!p) return ''; const c = CATALOG[p.type], w = (h) => `<div class="tr" data-teil="${n}">${h}</div>`, feld = (key, l) => field(p, c.fields.find((f) => f[0] === key), `t-${n}`, l);
    if (p.type === 'button') return w(`<button class="btn halt" data-halt>${name || 'Taster drücken'}</button>${feld('hold', 'Gedrückt halten')}`);
    if (p.type === 'led') return w(`<button class="btn" data-dreh>${icon('arrow-clockwise')}${name || 'LED umdrehen'}</button>`);
    if (p.type === 'slide') return w(feld('on', name || 'Schalter geschlossen'));
    if (p.type === 'pot') return w(`${feld('pos', name || 'Drehknopf').replace(/<output>.*?<\/output>/, '')}<div class="lr"><span>links</span><span>rechts</span></div>`);
    if (p.type === 'joystick') return w(`${feld('x', 'Links und rechts')}${feld('y', 'Oben und unten')}`);
    const f = c.quick || c.fields?.[0]?.[0]; return f ? w(feld(f, name || (p.type === 'resistor' ? 'Widerstand' : p.type === 'battery' ? 'Batterie' : undefined))) : '';
  }).join('');
  return L || k.jetzt ? `<div class="pult">${L}${k.jetzt ? '<div class="jetzt"></div>' : ''}</div>` : '';
}
function jetztHtml(j) { return `${j.bahn ? `<div class="tbahn" aria-hidden="true"><i style="left:${j.bahn[0] * 100}%;right:${(1 - j.bahn[1]) * 100}%"></i></div>` : ''}<dl class="live">${j.zeilen.map(([a, b, c]) => `<div><dt>${a}</dt><dd class="${c}">${b}</dd></div>`).join('')}</dl>${j.rechnung ? `<p class="rn">${satz(j.rechnung)}</p>` : ''}<p class="js">${satz(j.satz)}</p>`; }
export function tutEingabe(e) { const t = e.target.closest?.('[data-teil]'); if (t && app.guide?.tut) eingabe(e, teilVon(app.guide, t.dataset.teil)?.id); }
export function tutHalten(e) { // Taster im Pult: gedrückt, solange der Finger darauf liegt
  const b = e.target.closest?.('[data-halt]'); if (!b || !app.guide?.tut) return; const p = teilVon(app.guide, b.closest('[data-teil]').dataset.teil); if (!p) return; const setz = (ja) => { app.sim.st(p.id).pressed = ja; app.sim.changed(); b.classList.toggle('ist', ja); }; setz(true);
  const los = () => { setz(false); for (const x of ['pointerup', 'pointercancel', 'blur']) removeEventListener(x, los); }; for (const x of ['pointerup', 'pointercancel', 'blur']) addEventListener(x, los);
}
document.addEventListener('keydown', (e) => { const b = e.target.closest?.('[data-halt]'); if (!b || e.repeat || ![' ', 'Enter'].includes(e.key) || !app.guide?.tut) return; e.preventDefault(); e.stopPropagation(); const p = teilVon(app.guide, b.closest('[data-teil]').dataset.teil); if (!p) return; const setz = (ja) => { app.sim.st(p.id).pressed = ja; app.sim.changed(); b.classList.toggle('ist', ja); }; setz(true); const los = () => { setz(false); b.removeEventListener('keyup', los); b.removeEventListener('blur', los); }; b.addEventListener('keyup', los); b.addEventListener('blur', los); }, true);

const kopf = (g, t, k) => `<div class="gh"><h2>${k.warum || k.titel}</h2><button class="ib" data-g="stop" aria-label="Kapitel verlassen">${icon('x')}</button></div><a class="lies" href="#/lernen/${g.id}/${g.kap + 1}">${icon('book-open')}Erklärung lesen</a>`;
export function tutHtml(schritt) {
  const g = app.guide, t = tutorial(g.id), k = kapitel(g), nr = LEKTIONEN.findIndex((l) => l.t === t && l.kap === g.kap), nx = LEKTIONEN[nr + 1];
  if (g.phase === 'bauen') return `${kopf(g, t, k)}${schritt || ''}`;
  if (g.phase === 'code') return `${kopf(g, t, k)}<div class="gs tut"><h3>Jetzt kommt das Programm</h3><p>${neue(g).length ? 'Alles steckt.' : 'Am Aufbau bleibt alles gleich.'} Mit einem Klick läuft das neue Programm auf dem Arduino.</p><div class="ia"><button class="btn pri" data-g="code">${icon('code')}Code übernehmen</button></div></div><details class="kaps"><summary>${icon('caret-down')}Was macht jede Zeile?</summary>${k.erklaer.map(([z, x]) => `<div class="zeile"><pre class="ed">${highlight(stelle(k.code, z).replace(/ *\/\/.*$/gm, ''))}</pre><p>${esc(x)}</p></div>`).join('')}</details>${woerter(t, g.kap)}`;
  if (g.phase === 'test') return `${kopf(g, t, k)}<div class="gs tut"><p class="pr">${satz(k.probier)}</p>${reglerHtml(g, k)}<ul class="ziele" aria-live="polite">${k.seh.map(([x], i) => `<li data-z="${i}"${beob?.fertig.has(i) ? ' class="ja"' : ''}>${icon(beob?.fertig.has(i) ? 'check' : 'arrow-right')}<span>${x}</span></li>`).join('')}</ul><h3>Was passiert da gerade?</h3><ul class="ablauf">${k.ablauf.map((x) => `<li>${satz(x)}</li>`).join('')}</ul><details class="frage"><summary>${satz(k.frage[0])}<span>Antwort zeigen</span></summary><p>${satz(k.frage[1])}</p></details></div><div class="ia"><button class="btn pri" data-g="weiter">${g.kap < t.kapitel.length - 1 ? `Weiter: ${t.kapitel[g.kap + 1].warum || t.kapitel[g.kap + 1].titel}` : 'Geschafft'}</button>${t.ohne ? '' : `<button class="btn" data-g="zusehen">${icon('eye')}Zeile für Zeile zusehen</button><button class="btn" data-g="ansehen">Ganzen Code ansehen</button>`}<button class="btn" data-g="strom">${icon('lightning')}Strom ansehen</button></div><details class="kaps"><summary>${icon('info')}Es klappt nicht?</summary>${t.hilfe.map(([a, b]) => `<h4>${a}</h4><p>${b}</p>`).join('')}<p>Hast du etwas verstellt, setzt dieser Knopf ${t.ohne ? 'den Aufbau' : 'Aufbau und Code'} auf den Stand des Kapitels zurück.</p><button class="btn" data-g="neu">Kapitel neu aufbauen</button></details>`;
  return `<div class="gh"><h2>${t.titel}: geschafft</h2><button class="ib" data-g="stop" aria-label="Kapitel verlassen">${icon('x')}</button></div><div class="gs tut">${nx ? `<p>Als Nächstes im Kurs:</p><div class="ia"><a class="btn pri" href="${nx.adresse}">${nx.k.warum || nx.t.titel}</a></div>` : '<p>Das war das letzte Kapitel im Kurs. Ab jetzt baust du deine eigenen Ideen.</p>'}<h3>Oder bau hier weiter</h3><ul class="ideen">${t.weiter.map((x) => `<li>${x}</li>`).join('')}</ul></div><div class="ia"><button class="btn" data-g="stop">Frei weiterbauen</button><a class="btn" href="#/nachbauen">Mit echten Teilen nachbauen</a></div><h3>Zum Nachlesen</h3><div class="glinks">${t.lex.map((l) => `<a href="#/nachschlagen/${l}">${titleOf(l)}</a>`).join('')}</div>`;
}
export function tutAct(b) { // true, wenn der Klick hier erledigt ist
  const a = b.dataset.g, g = app.guide, t = tutorial(g.id);
  if (a === 'code') { const H = app.c.parts.some((p) => p.type === 'button' && p.props.hold); if (H) commit((c) => { for (const p of c.parts) if (p.type === 'button') p.props.hold = false; }); setCode(kapitel(g).code); app.sim.resetUno(); phase('test'); toast(`Der Code läuft auf dem Arduino.${H ? ' Alle Taster sind wieder losgelassen.' : ''}`); }
  else if (a === 'ansehen') showTab('code'); else if (a === 'zusehen') schrittStart(); else if (a === 'regal') document.documentElement.classList.toggle('regal');
  else if (a === 'weiter') { geschafft(g.id, g.kap); if (g.kap < t.kapitel.length - 1) location.hash = `#/lernen/${g.id}/${g.kap + 2}`; else phase('ende'); }
  else if (a === 'neu') starte(g.id, g.kap, 'test');
  else return false; return true;
}
export function tutDreh(e) { const b = e.target.closest('[data-dreh]'); if (!b) return false; const p = teilVon(app.guide, b.closest('[data-teil]').dataset.teil); if (p) commit((c) => umpolen(c, c.parts.find((x) => x.id === p.id))); return true; }
// Ziele abhaken und mitrechnen, während die Schaltung läuft
export function tutTick(lies) {
  const g = app.guide; if (!g?.tut || g.phase !== 'test') return; if (!beob || beob.sim !== app.sim) beob = new Beobachter(app.sim, {}); ids = beob.ids = lies(); const n = beob.fertig.size, k = kapitel(g);
  beob.tick(k.seh); if (beob.fertig.size !== n) { if (beob.fertig.size === k.seh.length) geschafft(g.id, g.kap); document.querySelectorAll('.guide .ziele li').forEach((li) => { const ja = beob.fertig.has(+li.dataset.z); if (ja && !li.classList.contains('ja')) { li.classList.add('ja'); li.querySelector('.ic').outerHTML = icon('check'); } }); }
  for (const x of document.querySelectorAll('.guide [data-teil]')) { const p = teilVon(g, x.dataset.teil); if (p) nachziehen(x, p); }
  const box = document.querySelector('.guide .jetzt'); if (box && k.jetzt && app.sim.qV) { let h = ''; try { h = jetztHtml(k.jetzt(new Mess(app.sim, ids))); } catch { /* ein Teil fehlt gerade */ } if (h !== box.__h) { box.__h = h; box.innerHTML = h; } }
}
on('open', () => { beob = null; ids = null; });
