// Tutorials in der Seitentafel: lesen, bauen, Code verstehen, ausprobieren
import { app, on, emit, open, setCode, commit, toast } from './app.js';
import { TUTORIALS, tutorial } from '../tutorials/index.js';
import AUFBAU from '../tutorials/aufbau.json';
import { Beobachter } from '../tutorials/beobachter.js';
import { CATALOG } from '../parts/catalog.js';
import { titleOf } from '../lexikon/titles.js';
import { highlight, showTab, schrittStart } from './code.js';
import { icon } from './icons.js';
import { BAUTEIL } from '../tutorials/bauteile.js';
import { woerterIn, stelle } from '../tutorials/woerter.js';
import { Figure, controls, frm } from '../lexikon/figur.js';

const LEER = 'void setup() {\n}\n\nvoid loop() {\n}\n', KEY = 'voltagee:tutorial', esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const aufbau = (id) => { const a = AUFBAU[id]; return { c: { parts: structuredClone(a.parts), wires: structuredClone(a.wires), code: tutorial(id).kapitel.at(-1).code ?? '' }, steps: a.steps, namen: a.namen }; };
const lies = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const merke = (g) => { try { const m = lies(); localStorage.setItem(KEY, JSON.stringify({ ...m, offen: g ? g.id : null, ...(g ? { [g.id]: { kap: g.kap, phase: g.phase } } : {}) })); } catch { /* Speicher gesperrt */ } };
export const stand = (id) => lies()[id];
export const steil = (id) => { const z = {}; for (const [, t] of Object.entries(tutorial(id).teile)) { const c = CATALOG[t.typ], l = ['resistor'].includes(t.typ) ? ` ${t.r >= 1000 ? `${String(t.r / 1000).replace('.', ',')} kΩ` : `${t.r} Ω`}` : t.typ === 'led' ? ` ${{ rot: 'rot', gelb: 'gelb', gruen: 'grün', blau: 'blau', weiss: 'weiß' }[t.color]}` : '', k = c.name + l; z[k] = (z[k] || 0) + 1; } return [...(tutorial(id).ohne ? [] : ['Arduino Uno']), 'Steckbrett', ...Object.entries(z).map(([k, n]) => (n > 1 ? `${n} × ${k}` : k)), 'Steckkabel']; };

let beob = null;
const kapitel = (g) => tutorial(g.id).kapitel[g.kap], neue = (g) => g.steps.filter((s) => s.stufe === g.kap && !['uno', 'board'].includes(g.full.parts.find((p) => p.id === s.id)?.type));
const hoch = () => { const s = document.querySelector('.side'); if (s) s.scrollTop = 0; };
export function starte(id, kap = 0, phase = 'lesen') { // ab Kapitel kap; was vorher dazukam, ist schon aufgebaut
  const t = tutorial(id), a = aufbau(id), da = new Set(a.steps.filter((s) => s.stufe < kap || (s.stufe === kap && phase !== 'lesen' && phase !== 'bauen')).map((s) => s.id)), c = { parts: a.c.parts.filter((p) => da.has(p.id) || ['uno', 'board'].includes(p.type)), wires: a.c.wires.filter((w) => da.has(w.id)), code: t.ohne ? '' : phase === 'test' ? t.kapitel[kap].code : kap ? t.kapitel[kap - 1].code : LEER };
  const full = structuredClone(a.c); open(structuredClone(c), t.titel); richte(id, full, a, kap, phase); location.hash = '#/bauen'; emit('guide'); emit('tut-start', full);
}
function richte(id, full, a, kap, phase) { app.guide = { id, tut: true, p: { title: tutorial(id).titel }, full, steps: a.steps, namen: a.namen, at: -1, kap, phase }; beob = null; merke(app.guide); }
export function weiterNachLaden() { const m = lies(), id = m.offen, t = id && tutorial(id); if (!t || !m[id] || app.title !== t.titel || !(m[id].kap < t.kapitel.length)) return; const a = aufbau(id); richte(id, structuredClone(a.c), a, m[id].kap, m[id].phase); emit('guide'); }
export const beendet = () => { merke(null); beob = null; };
function phase(p, kap = app.guide.kap) { const g = app.guide; g.phase = p; g.kap = kap; g.at = -1; beob = null; merke(g); emit('tut-phase'); hoch(); }
// Welche Schritte sind jetzt dran?
export const grenze = (g) => { if (!g.tut) return g.steps.length; let n = 0; const k = g.phase === 'lesen' ? g.kap - 1 : g.kap; while (n < g.steps.length && g.steps[n].stufe <= k) n++; return n; };
export function gebaut() { const g = app.guide; if (g.phase === 'bauen') phase(tutorial(g.id).ohne ? 'test' : 'code'); }

// Jedes Bauteil wird erklärt, wenn es in diesem Tutorial zum ersten Mal vorkommt
function teile(g, t) {
  const typ = (kap) => Object.values(t.teile).filter((x) => (x.stufe || 0) === kap).map((x) => x.typ), alt = new Set(); for (let i = 0; i < g.kap; i++) typ(i).forEach((x) => alt.add(x));
  const neu = [...new Set([...(t.grund && !g.kap ? (t.ohne ? ['board'] : ['uno', 'board']) : []), ...typ(g.kap)])].filter((x) => !alt.has(x)); if (!neu.length) return '';
  return `<h4>So funktionieren die Teile</h4>${neu.map((x) => { const b = BAUTEIL[x]; return `<div class="bt"><p><b>${CATALOG[x].name}</b> ${frm(b.text[0])}</p><details data-lex="${b.lex}"><summary>${icon('caret-down')}Wie das geht</summary><figure class="fig"><div class="fv"></div><figcaption class="fc"><p class="fr"></p><div class="ctl"></div></figcaption></figure>${b.text.slice(1).map((y) => `<p>${frm(y)}</p>`).join('')}<a href="#/nachschlagen/${b.lex}">Mehr dazu im Nachschlagen</a></details></div>`; }).join('')}`;
}
let bilder = [];
document.addEventListener('toggle', (e) => {
  const d = e.target; if (!d.matches?.('.bt details') || !d.open || d.da) return; d.da = true;
  const f = new Figure(d.querySelector('.fv'), d.dataset.lex); f.out = d.querySelector('.fr'); if (f.f.html) d.querySelector('.fig').classList.add('lite'); f.pre(); controls(f, d.querySelector('.ctl')); f.settle(); bilder.push(f);
}, true);
export function tickTut(dt) { if (!bilder.length) return; bilder = bilder.filter((f) => f.host.isConnected || f.end()); for (const f of bilder) if (f.on && f.host.offsetParent) f.step(dt); }

// Wörter und Zeichen im Code: was neu ist und was schon vorkam
function woerter(g, t) {
  const alt = new Set(); for (const u of TUTORIALS) { if (u === t) break; if (u.grund && !u.ohne) for (const k of u.kapitel) woerterIn(k.code).forEach((w) => alt.add(w)); } for (const k of t.kapitel.slice(0, g.kap)) woerterIn(k.code).forEach((w) => alt.add(w));
  const L = woerterIn(kapitel(g).code), neu = L.filter((w) => !alt.has(w)), da = L.filter((w) => alt.has(w)), liste = (W) => `<dl class="wb">${W.map((w) => `<dt>${esc(w.w)}</dt><dd>${esc(w.x)}</dd>`).join('')}</dl>`;
  return `<details class="kaps"><summary>${icon('book-open')}${neu.length ? 'Neue Wörter und Zeichen' : 'Wörter und Zeichen'}</summary>${neu.length ? liste(neu) : ''}${!da.length ? '' : neu.length ? `<details class="kaps"><summary>${icon('caret-down')}Das kennst du schon</summary>${liste(da)}</details>` : liste(da)}</details>`;
}

const wahl = (g, t) => `<details class="kaps"><summary>${icon('list')}Kapitel</summary><ul>${t.kapitel.map((k, i) => `<li><button data-g="kap" data-k="${i}"${i === g.kap ? ' aria-current="true"' : ''}>${k.titel}</button></li>`).join('')}</ul></details>`;
const kopf = (g, t) => `<div class="gh"><h2>${t.titel}</h2><button class="ib" data-g="stop" aria-label="Tutorial schließen">${icon('x')}</button></div>${wahl(g, t)}`;
export function tutHtml(schritt) {
  const g = app.guide, t = tutorial(g.id), k = kapitel(g), letztes = g.kap === t.kapitel.length - 1;
  if (g.phase === 'lesen') { const n = neue(g).filter((s) => s.kind === 'part').map((s) => g.full.parts.find((p) => p.id === s.id)), z = {}; for (const p of n) { const l = CATALOG[p.type].label?.(p.props), q = CATALOG[p.type].name + (p.type === 'resistor' && l ? ` ${l}` : ''); z[q] = (z[q] || 0) + 1; }
    return `${kopf(g, t)}<div class="gs tut"><h3>${k.titel}</h3>${!t.grund && !g.kap ? '<p class="vor">Schreibst du zum ersten Mal ein Programm? Dann mach vorher <button data-g="naechstes" data-k="erste-schritte">Dein erster Arduino</button> und die <button data-g="naechstes" data-k="ampel-kurs">Ampel</button>.</p>' : ''}${k.text.map((x) => `<p>${x}</p>`).join('')}${n.length ? `<h4>Das kommt dazu</h4><ul>${Object.entries(z).map(([q, m]) => `<li>${m > 1 ? `${m} × ` : ''}${q}</li>`).join('')}</ul>${teile(g, t)}` : ''}</div><div class="ia"><button class="btn pri" data-g="los">${neue(g).length ? 'Los, aufbauen' : 'Zum Code'}</button></div>`; }
  if (g.phase === 'bauen') return `${kopf(g, t)}${schritt || ''}`;
  if (g.phase === 'code') return `${kopf(g, t)}<div class="gs tut"><h3>Der Code dazu</h3><p>${neue(g).length ? 'Alles steckt. Jetzt braucht der Arduino sein Programm.' : 'Am Aufbau bleibt alles gleich, nur das Programm ist neu.'} Hier ist alles, was dazukommt, Stück für Stück:</p>${k.erklaer.map(([z, x]) => `<div class="zeile"><pre class="ed">${highlight(stelle(k.code, z).replace(/ *\/\/.*$/gm, ''))}</pre><p>${esc(x)}</p></div>`).join('')}</div>${woerter(g, t)}<div class="ia"><button class="btn pri" data-g="code">${icon('code')}Code übernehmen</button>${neue(g).length ? '<button class="btn" data-g="zurueck">Zurück</button>' : ''}</div>`;
  if (g.phase === 'test') return `${kopf(g, t)}<div class="gs tut"><h3>Probier es aus</h3><p>${k.probier}</p><ul class="ziele" aria-live="polite">${k.seh.map(([x], i) => `<li data-z="${i}"${beob?.fertig.has(i) ? ' class="ja"' : ''}>${icon(beob?.fertig.has(i) ? 'check' : 'arrow-right')}<span>${x}</span></li>`).join('')}</ul><h4>Was passiert da gerade?</h4><ul class="ablauf">${k.ablauf.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><details class="frage"><summary>${esc(k.frage[0])}<span>Antwort zeigen</span></summary><p>${esc(k.frage[1])}</p></details></div><div class="ia"><button class="btn pri" data-g="weiter">${letztes ? 'Fertig' : `Weiter: ${t.kapitel[g.kap + 1].titel}`}</button>${t.ohne ? '' : `<button class="btn" data-g="zusehen">${icon('eye')}Zeile für Zeile zusehen</button><button class="btn" data-g="ansehen">Ganzen Code ansehen</button>`}<button class="btn" data-g="strom">${icon('lightning')}Strom ansehen</button></div><details class="kaps"><summary>${icon('info')}Es klappt nicht?</summary>${t.hilfe.map(([a, b]) => `<h4>${a}</h4><p>${b}</p>`).join('')}<p>Hast du etwas verstellt, setzt dieser Knopf ${t.ohne ? 'den Aufbau' : 'Aufbau und Code'} auf den Stand des Kapitels zurück.</p><button class="btn" data-g="neu">Kapitel neu aufbauen</button></details>`;
  const i = TUTORIALS.indexOf(t), nx = TUTORIALS[(i + 1) % TUTORIALS.length];
  return `${kopf(g, t)}<div class="gs tut"><h3>Geschafft</h3><p>Dein Aufbau läuft. Hier sind ein paar Ideen, wie du ihn selbst weiterbauen kannst:</p><ul class="ideen">${t.weiter.map((x) => `<li>${x}</li>`).join('')}</ul></div><div class="ia"><button class="btn pri" data-g="stop">Frei weiterbauen</button><a class="btn" href="#/nachbauen">Mit echten Teilen nachbauen</a><button class="btn" data-g="naechstes" data-k="${nx.id}">Nächstes Tutorial: ${nx.titel}</button></div><h3>Zum Nachlesen</h3><div class="glinks">${t.lex.map((l) => `<a href="#/nachschlagen/${l}">${titleOf(l)}</a>`).join('')}</div>`;
}
export function tutAct(b) { // true, wenn der Klick hier erledigt ist
  const a = b.dataset.g, g = app.guide, t = tutorial(g.id);
  if (a === 'los') phase(neue(g).length ? 'bauen' : 'code');
  else if (a === 'code') { const H = app.c.parts.some((p) => p.type === 'button' && p.props.hold); if (H) commit((c) => { for (const p of c.parts) if (p.type === 'button') p.props.hold = false; }); setCode(kapitel(g).code); app.sim.resetUno(); phase('test'); toast(`Der Code läuft auf dem Arduino.${H ? ' Alle Taster sind wieder losgelassen.' : ''}`); }
  else if (a === 'zurueck') phase('lesen'); else if (a === 'ansehen') showTab('code'); else if (a === 'zusehen') schrittStart();
  else if (a === 'weiter') { if (g.kap < t.kapitel.length - 1) phase('lesen', g.kap + 1); else phase('ende'); }
  else if (a === 'kap') starte(g.id, +b.dataset.k); else if (a === 'neu') starte(g.id, g.kap, 'test'); else if (a === 'naechstes') starte(b.dataset.k);
  else return false; return true;
}
// Ziele abhaken, während die Schaltung läuft
export function tutTick(ids) {
  const g = app.guide; if (!g?.tut || g.phase !== 'test') return; if (!beob || beob.sim !== app.sim) beob = new Beobachter(app.sim, {}); beob.ids = ids(); const n = beob.fertig.size;
  beob.tick(kapitel(g).seh); if (beob.fertig.size !== n) document.querySelectorAll('.guide .ziele li').forEach((li) => { const ja = beob.fertig.has(+li.dataset.z); if (ja && !li.classList.contains('ja')) { li.classList.add('ja'); li.querySelector('.ic').outerHTML = icon('check'); } });
}
on('open', () => { beob = null; });
