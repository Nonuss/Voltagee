// Lernen: der Kurs als eigene Ansicht. Zuerst groß und in Ruhe lesen, dann auf der Werkbank bauen
import '../styles/lernen.css';
import { app } from './app.js';
import { TUTORIALS, TEILE, LEKTIONEN, tutorial, teilVon } from '../tutorials/index.js';
import { BAUTEIL } from '../tutorials/bauteile.js';
import { stelle } from '../tutorials/woerter.js';
import { CATALOG } from '../parts/catalog.js';
import { Figure, controls, BILDER } from '../lexikon/figur.js';
import { titleOf } from '../lexikon/titles.js';
import { satz } from '../kurs/text.js';
import { Film, filmHtml } from '../kurs/film.js';
import { highlight } from './code.js';
import { icon } from './icons.js';
import { aufbau, starte, baue, fertig, zuletzt, merkeOrt, woerter, steil } from './tutorial.js';
import { picture } from './library.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), doc = document.documentElement;
let box, live = [], filme = [], ort = null, io; const rollen = new Map(), bilder = new Map();
const bild = (id) => { if (!bilder.has(id)) bilder.set(id, picture(aufbau(id).c)); return bilder.get(id); };
export const frage = ({ t, k }) => k.warum || `${t.titel}: ${k.titel}`;
const haken = (id, kap) => (fertig(id, kap) ? `<span class="gut">${icon('check')}<span class="vh">Schon gemacht</span></span>` : '');

// ---------- Bausteine ----------
const figur = (id, unter = '') => `<figure class="fig${BILDER[id].html ? ' lite' : ''}" data-bild="${id}"><div class="fv"></div><figcaption class="fc">${unter ? `<p class="fu">${satz(unter)}</p>` : ''}<p class="fr"></p><div class="ctl"></div></figcaption></figure>`;
function bauteil(typ, da) { const b = BAUTEIL[typ]; return `<section class="lteil"><h3>${CATALOG[typ].name}</h3>${b.text.map((x) => `<p>${satz(x)}</p>`).join('')}${da.has(b.lex) ? '' : figur(b.lex)}<p><a href="#/nachschlagen/${b.lex}">${titleOf(b.lex)} im Nachschlagewerk</a></p></section>`; }
function block(b, da) {
  if (typeof b === 'string') return `<p>${satz(b)}</p>`;
  if (b.h) return `<h2>${satz(b.h)}</h2>`; if (b.bild) return figur(b.bild, b.unter); if (b.film) return filmHtml(b.film); if (b.teil) return bauteil(b.teil, da);
  if (b.kette) return `<ol class="kette">${b.kette.map((x) => `<li>${satz(x)}</li>`).join('')}</ol>`;
  if (b.rechne) return `<dl class="rechne">${b.rechne.map(([a, r, x, f]) => `<div><dt>${satz(a)}</dt><dd class="${f}">${satz(r)}</dd>${x ? `<dd class="rx">${satz(x)}</dd>` : ''}</div>`).join('')}</dl>`;
  if (b.formel) return `<p class="formel"><span>${satz(b.formel)}</span>${b.unter ? `<small>${satz(b.unter)}</small>` : ''}</p>`;
  if (b.irrtum) return `<section class="irrtum"><h3>Häufiger Denkfehler</h3><p class="q">„${satz(b.irrtum[0])}“</p><p>${satz(b.irrtum[1])}</p></section>`;
  if (b.merk) return `<p class="merk">${satz(b.merk)}</p>`; return '';
}
const programm = (t, k) => (!k.erklaer ? '' : `<h2>Das Programm, Stück für Stück</h2><p>${k === t.kapitel[0] ? 'Lies es einmal durch. Auf der Werkbank übernimmst du es mit einem Klick.' : 'Hier steht nur, was in diesem Kapitel dazukommt oder sich ändert.'}</p><div class="lcode">${k.erklaer.map(([z, x]) => `<div class="zeile"><pre class="ed">${highlight(stelle(k.code, z).replace(/ *\/\/.*$/gm, ''))}</pre><p>${esc(x)}</p></div>`).join('')}</div>${woerter(t, t.kapitel.indexOf(k))}`);
// Bauteile, die weder hier noch in den Grundlagen erklärt wurden, bekommen einen eigenen Abschnitt. Die anderen einen Verweis
function neueTeile(t, kap) {
  const typ = (u, i) => Object.values(u.teile).filter((x) => (x.stufe || 0) === i).map((x) => x.typ), hier = [...new Set([...(!t.ohne && t.grund && !kap && t.id === 'erste-schritte' ? ['uno'] : []), ...typ(t, kap)])]; const im = new Set((t.kapitel[kap].lektion || []).filter((b) => b.teil).map((b) => b.teil)); if (t.ohne) return '';
  const wo = new Map(); for (const u of TUTORIALS) { if (u === t) break; if (u.grund) u.kapitel.forEach((k, i) => { for (const x of typ(u, i)) if (!wo.has(x)) wo.set(x, `#/lernen/${u.id}/${i + 1}`); for (const b of k.lektion || []) if (b.teil && !wo.get(b.teil)?.t) wo.set(b.teil, `#/lernen/${u.id}/${i + 1}`); }); }
  const alt = new Set(); for (let i = 0; i < kap; i++) typ(t, i).forEach((x) => alt.add(x)); const L = hier.filter((x) => !alt.has(x) && !im.has(x)), neu = L.filter((x) => !wo.has(x)), da = L.filter((x) => wo.has(x)), schon = new Set((t.kapitel[kap].lektion || []).filter((b) => b.bild).map((b) => b.bild));
  return `${neu.length ? `<h2>${neu.length > 1 ? 'Neue Bauteile' : 'Ein neues Bauteil'}</h2>${neu.map((x) => bauteil(x, schon)).join('')}` : ''}${da.length ? `<p class="kennst">Kommt auch vor, falls du es nachlesen willst: ${da.map((x) => `<a href="${wo.get(x)}">${CATALOG[x].name}</a>`).join(', ')}</p>` : ''}`;
}

// ---------- Seiten ----------
const inhalt = (jetzt) => `<nav class="knav" aria-label="Kapitel">${TEILE.map(([id, n]) => `<section><h2>${n}</h2><ul>${TUTORIALS.filter((t) => teilVon(t) === id).map((t) => { const auf = t === jetzt?.t; return `<li${auf ? ' class="auf"' : ''}><a href="#/lernen/${t.id}/1">${t.titel}${t.kapitel.every((_, i) => fertig(t.id, i)) ? haken(t.id, 0) : ''}</a>${auf ? `<ul>${t.kapitel.map((k, i) => `<li><a href="#/lernen/${t.id}/${i + 1}"${k === jetzt.k ? ' aria-current="page"' : ''}>${k.titel}${haken(t.id, i)}</a></li>`).join('')}</ul>` : ''}</li>`; }).join('')}</ul></section>`).join('')}</nav>`;
function start() {
  const z = zuletzt(), l = z && LEKTIONEN.find((x) => x.t.id === z.id && x.kap === z.kap), los = LEKTIONEN[0];
  return `<div class="kstart"><header><h1 tabindex="-1">Elektronik verstehen, von Anfang an</h1><p class="kern">Ein Kurs, der nichts voraussetzt. Du liest zuerst, warum etwas passiert. Danach baust du es auf der Werkbank und siehst, dass es stimmt.</p><div class="ia">${l ? `<a class="btn pri" href="${l.adresse}">Weiter bei: ${frage(l)}</a>` : `<a class="btn pri" href="${los.adresse}">Anfangen: ${frage(los)}</a>`}</div></header>
  ${TEILE.map(([id, n, x]) => `<section class="kteil"><div class="kkopf"><h2>${n}</h2><p>${x}</p></div><div class="kliste">${TUTORIALS.filter((t) => teilVon(t) === id).map((t) => `<article><a class="kbild" href="#/lernen/${t.id}/1" tabindex="-1" aria-hidden="true" data-kpic="${t.id}"></a><div><h3><a href="#/lernen/${t.id}/1">${t.titel}</a></h3><p>${t.kurz}</p><ul>${t.kapitel.map((k, i) => `<li><a href="#/lernen/${t.id}/${i + 1}">${frage({ t, k })}</a>${haken(t.id, i)}</li>`).join('')}</ul></div></article>`).join('')}</div></section>`).join('')}
  <section class="kteil"><div class="kkopf"><h2>Üben</h2></div><div class="kliste kueb"><p>Wenn du die Grundlagen kannst, such <button data-l="fehlersuche">Fehler in fertigen Aufbauten</button> oder bau eines der <button data-l="projekte">kleinen Projekte</button> nach. Einzelne Begriffe stehen im <a href="#/nachschlagen">Nachschlagewerk</a>.</p></div></section></div>`;
}
function lektion(l) {
  const { t, k, kap } = l, nr = LEKTIONEN.indexOf(l), vor = LEKTIONEN[nr - 1], nach = LEKTIONEN[nr + 1], L = [...(k.text || []), ...(k.lektion || [])], da = new Set(L.filter((b) => b.bild).map((b) => b.bild)), neu = Object.values(t.teile).some((x) => (x.stufe || 0) === kap), offen = app.guide?.tut && app.guide.id === t.id && app.guide.kap === kap;
  return `<div class="kurs">${inhalt(l)}<article class="lek"><a class="kzur" href="#/lernen">${icon('arrow-left')}Alle Kapitel</a><h1 tabindex="-1">${frage(l)}</h1><p class="kern">${satz(k.kern || t.kurz)}</p><div class="lt">${L.map((b) => block(b, da)).join('')}${neueTeile(t, kap)}${programm(t, k)}</div>
  <section class="lbau"><div class="lbild">${bild(t.id)}</div><div><h2>Jetzt probierst du es selbst</h2><p>${satz(k.probier)}</p><div class="ia"><button class="btn pri" data-l="bau">${offen ? 'Zurück zur Werkbank' : neu ? 'Selbst aufbauen' : 'Auf der Werkbank ausprobieren'}</button>${neu ? '<button class="btn" data-l="fertig">Fertig aufgebaut öffnen</button>' : ''}</div>${kap ? '' : `<p class="lkauf">Mit echten Teilen brauchst du: ${steil(t.id).join(', ')}.</p>`}</div></section>
  <nav class="lweiter" aria-label="Weiter im Kurs">${vor ? `<a href="${vor.adresse}">${icon('arrow-left')}<span>${frage(vor)}</span></a>` : '<span></span>'}${nach ? `<a href="${nach.adresse}"><span>${frage(nach)}</span>${icon('arrow-right')}</a>` : ''}</nav></article></div>`;
}
const weg = () => { live.forEach((f) => f.end()); filme.forEach((f) => f.end()); live = []; filme = []; io?.disconnect(); };
export function verlasseLernen() { if (ort !== null && box) rollen.set(ort, box.scrollTop); filme.forEach((f) => f.halt()); }
export function zeigeLernen(id, n) {
  const t = id && tutorial(id), l = t && LEKTIONEN.find((x) => x.t === t && x.kap === Math.max(0, Math.min(t.kapitel.length - 1, (+n || 1) - 1))), neu = l ? l.adresse : '', erst = ort === null, zurueck = neu !== ort || erst;
  if (ort !== null && ort !== neu) rollen.set(ort, app.lernY ?? box.scrollTop); weg(); ort = neu; box.innerHTML = l ? lektion(l) : start(); document.title = `${l ? frage(l) : 'Lernen'} | Voltagee`; if (l) merkeOrt(t.id, l.kap); void zurueck;
  box.scrollTop = app.zurueck ? rollen.get(neu) || 0 : 0; app.zurueck = false;
  box.querySelectorAll('[data-film]').forEach((x) => filme.push(new Film(x)));
  // Bilder entstehen erst, wenn sie in die Nähe kommen, und laufen nur, solange man sie sieht
  io = new IntersectionObserver((es) => es.forEach((e) => { const x = e.target; if (x.dataset.kpic) { if (e.isIntersecting) { x.innerHTML = bild(x.dataset.kpic); io.unobserve(x); } return; } if (e.isIntersecting && !x.f) { const f = (x.f = new Figure(x.querySelector('.fv'), x.dataset.bild)); f.out = x.querySelector('.fr'); f.pre(); controls(f, x.querySelector('.ctl')); f.settle(); live.push(f); } if (x.f) x.f.da = e.isIntersecting; }), { root: box, rootMargin: '250px' });
  box.querySelectorAll('[data-bild], [data-kpic]').forEach((x) => io.observe(x)); box.querySelector('.knav [aria-current]')?.scrollIntoView({ block: 'nearest' }); if (!box.scrollTop) box.scrollTop = 0; if (!erst) box.querySelector('h1').focus({ preventScroll: true });
}
export function tickLernen(dt) { for (const f of live) if (f.on && f.da) f.step(dt); for (const f of filme) f.step(dt); }
export function initLernen(el, oeffne) {
  box = el; box.addEventListener('click', (e) => {
    const a = e.target.closest('[data-l]')?.dataset.l; if (!a) return; if (a === 'fehlersuche' || a === 'projekte') return oeffne(a); const l = LEKTIONEN.find((x) => x.adresse === ort); if (!l) return; if (a === 'bau') baue(l.t.id, l.kap); if (a === 'fertig') starte(l.t.id, l.kap, 'test');
  }); void doc;
}
