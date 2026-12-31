// Nachschlagewerk: Übersicht, Einträge und die Steuerung der bewegten Bilder
import '../styles/book.css';
import { TITLES, titleOf } from './titles.js';
import { E as TX, GROUPS } from './texte.js';
import { BILDER, Figure, controls, frm } from './figur.js';
import { icon } from '../ui/icons.js';
import { openLibrary } from '../ui/library.js';
import { project } from '../projects/index.js';
import { app } from '../ui/app.js';
import { TUTORIALS, LEKTIONEN } from '../tutorials/index.js';
import { verweise } from '../kurs/text.js';

const OWN = new Set(['ladung', 'strom', 'halbleiter', 'induktion', 'siebensegment']);
let box, live = [], cur;
const low = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const clear = () => { live.forEach((f) => f.end()); live = []; };
const nav = (id) => `<nav class="bnav" aria-label="Begriffe"><label class="bs">${icon('magnifying-glass')}<input type="search" placeholder="Begriff suchen" aria-label="Begriff suchen"></label>${GROUPS.map(([g, t]) => `<section><h3>${t}</h3><ul>${Object.keys(TITLES).filter((k) => TX[k].g === g).map((k) => `<li data-q="${low(`${titleOf(k)} ${k} ${TX[k].kern}`)}"><a href="#/nachschlagen/${k}"${k === id ? ' aria-current="page"' : ''}>${titleOf(k)}</a></li>`).join('')}</ul></section>`).join('')}<p class="none" hidden>Dazu gibt es keinen Eintrag. Versuch ein kürzeres Wort.</p><p class="legal"><a href="https://scirostudios.com/impressum.html">Impressum</a> <a href="./datenschutz.html">Datenschutz</a></p></nav>`;

// Lektionen, die den Begriff erklären: zuerst die Grundlagen, die ihn zum Thema haben, dann alle, die darauf verweisen
function imKurs(id) { const T = TUTORIALS.filter((t) => t.grund && t.lex.includes(id)); const L = LEKTIONEN.filter(({ t, k }) => t.grund && k.warum && verweise(k).includes(id)); const M = [...T.map((t) => LEKTIONEN.find((l) => l.t === t && l.k.warum && (verweise(l.k).includes(id) || t.ohne))).filter(Boolean), ...L]; return [...new Set(M)].slice(0, 3); }
function entry(id) {
  const e = TX[id], f = BILDER[id], p = e.pro && project(e.pro), kurs = imKurs(id);
  return `<article class="ent">${app.ausKurs?.startsWith('#/lernen/') ? `<a class="zurk" href="${app.ausKurs}">${icon('arrow-left')}Zurück zur Lektion</a>` : ''}<a class="back" href="#/nachschlagen">${icon('arrow-left')}Alle Begriffe</a><h1 tabindex="-1">${titleOf(id)}</h1><p class="kern">${frm(e.kern)}</p>
  <figure class="fig${f.html ? ' lite' : ''}"><div class="fv"></div><figcaption class="fc"><p class="fr"></p><div class="ctl"></div>${f.html ? '' : `<button class="btn sm pp"></button>`}</figcaption></figure>${f.html || OWN.has(id) ? '' : '<p class="note" hidden>Die wandernden Punkte zeigen die technische Stromrichtung von Plus nach Minus. Die Elektronen selbst bewegen sich andersherum.</p>'}
  <div class="tx">${e.text.map((t) => `<p>${frm(t)}</p>`).join('')}</div>
  ${e.calc ? `<section class="calc"><h2>${e.calc[0]}</h2><p>${frm(e.calc[1])}</p><p class="res">${frm(e.calc[2])}</p></section>` : ''}
  ${e.irr ? `<section class="irr"><h2>Oft falsch verstanden</h2><p class="q">„${e.irr[0]}“</p><p>${e.irr[1]}</p></section>` : ''}
  ${p ? `<section class="pro"><div><h2>Bau es selbst: ${p.title}</h2><p>${p.text}</p></div><button class="btn pri" data-pro="${p.id}">Projekt ansehen</button></section>` : ''}
  ${kurs.length ? `<section class="rel"><h2>Von Grund auf erklärt</h2><div class="glinks">${kurs.map((l) => `<a href="${l.adresse}">${l.k.warum}</a>`).join('')}</div></section>` : ''}
  <section class="rel"><h2>Passt dazu</h2><div class="glinks">${e.rel.map((r) => `<a href="#/nachschlagen/${r}">${titleOf(r)}</a>`).join('')}</div></section></article>`;
}
const MINI = ['induktion', 'spannung', 'pwm', 'magnetfeld', 'kondensator', 'motor'];
const home = () => `<div class="ent home"><h1 tabindex="-1">Nachschlagen</h1><p class="kern">Alle Begriffe mit bewegten Bildern, die du selbst verstellen kannst.</p><div class="minis">${MINI.map((m) => `<a class="mini" href="#/nachschlagen/${m}"><span class="mv" data-m="${m}"></span><strong>${titleOf(m)}</strong><span>${TX[m].kern}</span></a>`).join('')}</div></div>`;

export function initBook(el) {
  box = el;
  box.addEventListener('input', (e) => { if (e.target.type !== 'search') return; const q = low(e.target.value.trim()); let n = 0; box.querySelectorAll('.bnav section').forEach((s) => { let m = 0; s.querySelectorAll('li').forEach((l) => { l.hidden = !!q && !q.split(/\s+/).every((w) => l.dataset.q.includes(w)); if (!l.hidden) m++; }); s.hidden = !m; n += m; }); box.querySelector('.none').hidden = n > 0; box.classList.toggle('gefiltert', !!q); });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.type === 'search') box.querySelector('.bnav li:not([hidden]) a')?.click(); });
  box.addEventListener('click', (e) => { const p = e.target.closest('[data-pro]')?.dataset.pro; if (p) openLibrary(p); });
}
export function showBook(id) {
  if (id && !TX[id]) id = undefined; const first = !box.firstChild, same = cur === (id || ''); if (same && !first) return; cur = id || ''; clear(); const keep = box.querySelector('.bnav'); const y = keep?.scrollTop || 0;
  box.classList.toggle('at', !!id); box.classList.remove('gefiltert'); box.innerHTML = nav(id) + (id ? entry(id) : home()); box.scrollTop = 0; box.querySelector('.bnav').scrollTop = y; box.querySelector('.bnav [aria-current]')?.scrollIntoView({ block: 'nearest' }); box.scrollTop = 0;
  document.title = id ? `${titleOf(id)} | Voltagee` : 'Nachschlagen | Voltagee';
  if (id) { const fig = new Figure(box.querySelector('.fv'), id); live.push(fig); fig.out = box.querySelector('.fr'); fig.note = box.querySelector('.note'); fig.pre(); controls(fig, box.querySelector('.ctl')); const b = box.querySelector('.pp'); if (b) { const lab = () => (b.innerHTML = `${icon(fig.on ? 'pause' : 'play')}${fig.on ? 'Anhalten' : 'Abspielen'}`); fig.toggle = () => { fig.on = !fig.on; lab(); }; b.onclick = fig.toggle; lab(); } fig.settle(); if (fig.f.html) fig.paint(); } else box.querySelectorAll('[data-m]').forEach((m) => { const fig = new Figure(m, m.dataset.m, true); live.push(fig); fig.pre(); if (!fig.on) fig.settle(); else fig.step(0); });
  if (!first) box.querySelector('h1').focus({ preventScroll: true });
}
let tk = 0;
export function tickBook(dt) { tk++; for (const [i, f] of live.entries()) if (f.on) { if (f.mini) { f.acc = (f.acc || 0) + dt; if ((tk + i) % 2) continue; f.step(f.acc); f.acc = 0; } else f.step(dt); } }
