// Echt nachbauen: Einkaufsliste, Steckplan zum Abhaken, Prüfung und Programm für den Aufbau auf der Werkbank
import { app, on, toast } from './app.js';
import { icon } from './icons.js';
import { drawPart, wireSvg, WIRE } from '../parts/draw.js';
import { einkauf, steckplan, pruefliste, programm, klemmts } from '../nachbau/liste.js';
import { bounds } from '../core/edit.js';
import { kindOf, isStand } from '../core/terminals.js';
import { U, wireCurve } from '../core/geom.js';
import { advise } from '../advisor/index.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const KEY = 'voltagee:nachbau', name = () => (app.guide?.raetsel ? '' : app.title); // Ein Rätsel heißt nach seinem Fehler, das passt hier nicht
let root, plan = [], fertig = new Set(), marke = '';
const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];

function bild(c) {
  const b = bounds(c), m = 1.2, base = (p) => p.type === 'board' || p.type === 'uno', lie = (p) => kindOf(p.type) === 'ends' && !isStand(p.type), g = (o, s) => `<g${base(o) ? '' : ` data-o="${esc(o.id)}"`}>${s}</g>`, teile = (f) => c.parts.filter(f).map((p) => g(p, drawPart(p).replace('class="usb"', 'class="usb" opacity="0"'))).join('');
  return `<svg viewBox="${(b.x - m) * U} ${(b.y - m) * U} ${(b.w + 2 * m) * U} ${(b.h + 2 * m) * U}" role="img" aria-label="Bild des Aufbaus">${teile(base)}${teile((p) => !base(p) && lie(p))}${c.wires.map((w) => g(w, wireSvg(wireCurve(w), w.color))).join('')}${teile((p) => !base(p) && !lie(p))}</svg>`;
}
const gross = (s) => s[0].toUpperCase() + s.slice(1);
// Ein Schritt in Worten. Chips mit vielen Beinen brauchen nur Bein 1 und die Kerbe
function wohin(s) {
  const P = s.punkte; if (['ne555', 'hc595', 'l293d'].includes(s.type)) return [`Bein 1 in ${P[0].text}, Bein ${P.length} in ${P.at(-1).text}`, 'Die Kerbe liegt neben Bein 1. Die übrigen Beine passen dann von selbst.'];
  if (s.type === 'button') return [`Beine in ${P.map((p) => p.text).join(', ')}`]; if (s.type === 'seg7') return [`Bein E in ${P[0].text}, Bein A in ${P[8].text}`, 'Der Punkt der Anzeige ist rechts unten.'];
  if (s.egal) return [gross(P.map((p) => p.text).join(' und ')), ...(s.art === 'teil' ? ['Die Richtung ist egal.'] : [])]; return P.map((p) => `<b>${esc(p.name)}</b> ${esc(p.text)}`);
}
function zeigeStand() {
  const i = plan.findIndex((s) => !fertig.has(s.id)), jetzt = plan[i]?.id; $('.nbild')?.classList.toggle('laeuft', fertig.size > 0 && i >= 0);
  $$('[data-o]').forEach((g) => { g.classList.toggle('da', fertig.has(g.dataset.o)); g.classList.toggle('jetzt', g.dataset.o === jetzt); }); $$('.nstep').forEach((l) => l.classList.toggle('jetzt', l.dataset.s === jetzt && fertig.size > 0));
  const f = $('.nfertig'); if (f) f.hidden = i >= 0;
}
const merke = () => { try { localStorage.setItem(KEY, JSON.stringify({ marke, fertig: plan.filter((s) => fertig.has(s.id)).map((s) => s.ort) })); } catch { /* dann eben nur bis zum Schließen */ } };

export function zeigeNachbau() {
  const c = app.c, echt = c.parts.filter((p) => !['board', 'uno'].includes(p.type));
  if (!echt.length) { root.innerHTML = `<div class="ain"><header><h1>Echt nachbauen</h1><p>Auf der Werkbank liegt noch nichts zum Nachbauen. Bau zuerst etwas oder öffne ein Projekt, dann findest du hier Einkaufsliste und Steckplan.</p></header><div class="ia"><a class="btn pri" href="#/bauen">Zur Werkbank</a></div></div>`; plan = []; return; }
  plan = steckplan(c, app.guide?.full ? app.guide.steps : []); for (const s of plan) s.ort = `${s.type || 'k'} ${s.punkte.map((p) => p.ort)}`; marke = plan.map((s) => s.ort).sort().join('|'); // Kennungen ändern sich beim Neuladen, Löcher nicht
  let alt = {}; try { alt = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* nichts gemerkt */ } fertig = new Set(alt.marke === marke ? plan.filter((s) => alt.fertig.includes(s.ort)).map((s) => s.id) : []);
  const pr = programm(c, name()), fehler = advise({ c, sim: app.sim, codeError: app.codeError }).filter((x) => x.level === 'fehler'), kl = klemmts(c);
  root.innerHTML = `<div class="nin"><header><h1>Echt nachbauen</h1><p>${name() ? `<strong>${esc(name())}</strong> mit echten Teilen, genau so wie auf deiner Werkbank.` : 'Dein Aufbau mit echten Teilen, genau so wie auf deiner Werkbank.'}</p><div class="ia nd"><button class="btn" data-n="druck">Drucken</button><a class="btn" href="#/bauen">Zur Werkbank</a></div></header>
  ${fehler.length || app.codeError ? `<section class="nwarn"><h2>Zuerst in Ordnung bringen</h2><p>Mit diesem Aufbau würde es auch in echt nicht gehen.</p><ul>${fehler.map((x) => `<li><strong>${x.title}.</strong> ${x.text}</li>`).join('')}${app.codeError ? '<li><strong>Im Programm ist ein Fehler.</strong> Der Code auf der Werkbank zeigt dir die Stelle.</li>' : ''}</ul></section>` : ''}
  <section><h2>Das brauchst du</h2><ul class="nkauf">${einkauf(c).map((x) => `<li><span class="nz">${x.zahl}</span><div><strong>${esc(x.name)}</strong>${x.tipp ? `<p>${esc(x.tipp)}</p>` : ''}</div></li>`).join('')}</ul></section>
  <section><h2>So steckst du es</h2><p>Der Strom bleibt weg, bis alles steckt. Hak ab, was fertig ist, dann siehst du im Bild, was als Nächstes kommt.</p>
  <div class="nplan"><div class="nbild">${bild(c)}</div><div><ul class="nsteps">${plan.map((s) => { const [a, ...rest] = wohin(s), liste = !s.egal && a.startsWith('<b>'); return `<li class="nstep" data-s="${esc(s.id)}"><label><input type="checkbox"${fertig.has(s.id) ? ' checked' : ''}><span><strong>${s.art === 'kabel' ? `<i style="background:${WIRE[s.color] || WIRE.gelb}"></i>` : ''}${esc(s.name)}${s.farbe ? ` ${esc(s.farbe)}` : ''}</strong>${liste ? `<span class="nwo">${[a, ...rest].map((x) => `<span>${x}</span>`).join('')}</span>` : `<span class="nwo"><span>${esc(a)}</span>${rest.map((x) => `<span class="nleise">${esc(x)}</span>`).join('')}</span>`}</span></label></li>`; }).join('')}</ul><p class="nfertig" hidden>${icon('check')}Alles steckt. Geh jetzt noch die Prüfung durch.</p></div></div></section>
  <section><h2>Bevor du einschaltest</h2><ul class="npruef">${pruefliste(c).map((x) => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul></section>
  ${pr ? `<section><h2>Das Programm auf den Arduino laden</h2><ol class="nprog"><li>Installiere die kostenlose <a href="https://www.arduino.cc/en/software" target="_blank" rel="noopener">Arduino IDE</a> auf deinem Computer.</li><li>Lade das Programm herunter und öffne es. Fragt die IDE nach einem eigenen Ordner dafür, sag Ja.</li>${pr.bib.map((x) => `<li>${esc(x)}</li>`).join('')}<li>Steck das USB-Kabel an und wähl oben das Board „Arduino Uno“ mit seinem Port.</li><li>Klick auf den Pfeil zum Hochladen.</li>${pr.baud ? `<li>Öffne den seriellen Monitor und stell ihn auf ${esc(pr.baud)} Baud.</li>` : ''}</ol><div class="ia nd"><button class="btn pri" data-n="ino">${icon('download-simple')}Programm herunterladen</button><button class="btn" data-n="kopie">${icon('copy')}Code kopieren</button></div></section>` : ''}
  ${kl.length ? `<section><h2>Wenn es nicht gleich klappt</h2><dl class="nhilf">${kl.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></section>` : ''}</div>`;
  zeigeStand();
}
export function initNachbau(r) {
  root = r; r.addEventListener('change', (e) => { const s = e.target.closest('.nstep'); if (!s) return; e.target.checked ? fertig.add(s.dataset.s) : fertig.delete(s.dataset.s); merke(); zeigeStand(); });
  r.addEventListener('click', async (e) => {
    const n = e.target.closest('[data-n]')?.dataset.n; if (!n) return; const pr = programm(app.c, name()); if (n === 'druck') window.print();
    if (n === 'ino') { const u = URL.createObjectURL(new Blob([pr.code], { type: 'text/plain' })); Object.assign(document.createElement('a'), { href: u, download: pr.datei }).click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
    if (n === 'kopie') { try { await navigator.clipboard.writeText(pr.code); toast('Code kopiert.'); } catch { toast('Dein Browser erlaubt das Kopieren nicht. Lade das Programm herunter.'); } }
  });
  on('view', () => { if (app.view === 'nachbauen') { zeigeNachbau(); root.scrollTop = 0; } }); on('open', () => { if (app.view === 'nachbauen') zeigeNachbau(); });
}
