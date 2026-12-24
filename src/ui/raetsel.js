// Fehlersuche in der Seitentafel: ein kaputter Aufbau, Tipps nur auf Wunsch, am Ende die Erklärung
import { app, on, emit, open, select, toast } from './app.js';
import { RAETSEL, raetsel, loesung } from '../raetsel/index.js';
import { Beobachter } from '../tutorials/beobachter.js';
import { DEFAULT_CODE } from '../core/build.js';
import { titleOf } from '../lexikon/titles.js';
import { gotoLine } from './code.js';
import { fit } from './stage.js';
import { icon } from './icons.js';

const KEY = 'voltagee:fehlersuche', lies = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const merke = (x) => { try { localStorage.setItem(KEY, JSON.stringify({ ...lies(), ...x })); } catch { /* Speicher gesperrt */ } };
export const geschafft = (id) => (lies().ok || []).includes(id);
let beob = null;
function richte(r, n) { app.guide = { id: r.id, raetsel: r, p: { title: r.titel }, done: true, namen: n, tipp: 0, geloest: false, gezeigt: false }; beob = null; merke({ offen: { id: r.id, n } }); }
export function starteRaetsel(id) {
  const r = raetsel(id), { c, n } = r.make(true); if (!c.code) c.code = DEFAULT_CODE; open(c, r.titel); richte(r, n); location.hash = '#/bauen'; emit('guide'); fit(false); const s = document.querySelector('.side'); if (s) s.scrollTop = 0;
}
export function raetselNachLaden() { const o = lies().offen, r = o && raetsel(o.id); if (!r || app.title !== r.titel || app.guide) return; richte(r, o.n || {}); emit('guide'); }
export const raetselZu = () => { beob = null; merke({ offen: null }); };
// Teile dürfen gelöscht und neu gesetzt werden, dann gilt das erste vom selben Typ
function ids() { const g = app.guide, soll = g.raetsel.typen ||= Object.fromEntries((() => { const { c, n } = g.raetsel.make(true); return Object.entries(n).map(([k, id]) => [k, c.parts.find((p) => p.id === id).type]); })()); return Object.fromEntries(Object.entries(g.namen).map(([k, id]) => [k, app.c.parts.some((p) => p.id === id) ? id : app.c.parts.find((p) => p.type === soll[k])?.id])); }
export function raetselHtml() {
  const g = app.guide, r = g.raetsel, nx = RAETSEL.slice(RAETSEL.indexOf(r) + 1).concat(RAETSEL).find((x) => x !== r && !geschafft(x.id));
  const kopf = `<div class="gh"><h2>${r.titel}</h2><button class="ib" data-g="stop" aria-label="Fehlersuche beenden">${icon('x')}</button></div>`, ziele = `<h4>So soll es sein</h4><ul class="ziele" aria-live="polite">${r.soll.map(([x], i) => `<li data-z="${i}"${g.geloest || beob?.fertig.has(i) ? ' class="ja"' : ''}>${icon(g.geloest || beob?.fertig.has(i) ? 'check' : 'arrow-right')}<span>${x}</span></li>`).join('')}</ul>`;
  if (g.geloest || g.gezeigt) return `${kopf}<div class="gs tut"><h3>${g.gezeigt ? 'Das war es' : 'Gefunden'}</h3><p>${r.warum}</p>${ziele}</div><div class="ia">${nx ? `<button class="btn pri" data-g="naechster" data-k="${nx.id}">Nächster Fehler</button>` : ''}<button class="btn" data-g="strom">${icon('lightning')}Strom ansehen</button><button class="btn" data-g="stop">Frei weiterbauen</button></div><h3>Zum Nachlesen</h3><div class="glinks">${r.lex.map((l) => `<a href="#/nachschlagen/${l}">${titleOf(l)}</a>`).join('')}</div>`;
  return `${kopf}<div class="gs tut"><p>${r.text}</p>${ziele}${g.tipp ? `<h4>${g.tipp > 1 ? 'Deine Tipps' : 'Dein Tipp'}</h4><ul class="ideen">${r.tipps.slice(0, g.tipp).map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}</div><div class="ia">${g.tipp < r.tipps.length ? `<button class="btn" data-g="tipp">${icon('lightbulb')}${g.tipp ? 'Noch ein Tipp' : 'Tipp'}</button>` : ''}<button class="btn" data-g="strom">${icon('lightning')}Strom ansehen</button><button class="btn" data-g="zeigen">Lösung zeigen</button><button class="btn" data-g="nochmal">Zurücksetzen</button></div>`;
}
export function raetselAct(b) {
  const a = b.dataset.g, g = app.guide, r = g.raetsel;
  if (a === 'tipp') { g.tipp++; emit('guide'); document.querySelector('.guide [data-g=tipp], .guide [data-g=zeigen]')?.focus({ preventScroll: true }); }
  else if (a === 'nochmal') starteRaetsel(r.id); else if (a === 'naechster') starteRaetsel(b.dataset.k);
  else if (a === 'zeigen') { const l = loesung(r); if (!l.c.code) l.c.code = DEFAULT_CODE; open(l.c, r.titel); richte(r, l.n); app.guide.gezeigt = true; emit('guide'); if (l.neu.length) select(l.neu); if (l.zeile) gotoLine(l.zeile); toast(l.zeile ? 'So stimmt der Code. Die Zeile ist markiert.' : 'So stimmt es. Was anders ist, ist ausgewählt.'); }
  else return false; return true;
}
export function raetselTick() {
  const g = app.guide; if (!g?.raetsel || g.geloest) return; if (!beob || beob.sim !== app.sim) beob = new Beobachter(app.sim, {}); beob.ids = ids(); const n = beob.fertig.size;
  beob.tick(g.raetsel.soll); if (beob.fertig.size === n) return;
  if (beob.fertig.size === g.raetsel.soll.length) { g.geloest = true; if (!g.gezeigt) { merke({ ok: [...new Set([...(lies().ok || []), g.id])] }); if (app.view !== 'bauen') toast('Gefunden. Der Aufbau funktioniert.'); } }
  emit('guide');
}
on('open', () => { beob = null; });
