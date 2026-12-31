// Abspieler für die Filme: läuft im Browser, springt an jede Stelle und liest auf Wunsch mit der Stimme des Geräts vor
import { G } from '../lexikon/bilder/zeichner.js';
import { FILME, FW, FH, laenge, szeneBei } from './filme.js';
import { icon } from '../ui/icons.js';
const KANN = typeof speechSynthesis !== 'undefined'; let laut = false;
const stimme = () => speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('de')).sort((a, b) => (/AT/i.test(b.lang) - /AT/i.test(a.lang)) || (b.localService - a.localService))[0];
export const filmHtml = (id) => `<figure class="film" data-film="${id}"><div class="fbild"><canvas role="img" aria-label="Erklärfilm: ${FILME[id].titel}"></canvas><button class="fgross"><span>${icon('play')}</span><strong>${FILME[id].titel}</strong></button></div><figcaption><p class="ftext"></p><div class="fleiste"><button class="ib" data-f="spiel"></button><input type="range" min="0" max="1000" value="0" aria-label="Stelle im Film">${KANN ? '<button class="btn sm" data-f="laut"></button>' : ''}<button class="ib" data-f="voll" aria-label="Ganzer Bildschirm" title="Ganzer Bildschirm">${icon('arrows-out')}</button></div></figcaption></figure>`;
export class Film {
  constructor(el) {
    this.el = el; this.f = FILME[el.dataset.film]; this.L = laenge(this.f); this.T = 0; this.an = false; this.neu = true; const $ = (s) => el.querySelector(s);
    this.cv = $('canvas'); this.g = new G(this.cv.getContext('2d'), FW, FH); this.text = $('.ftext'); this.reg = $('input'); this.sp = $('[data-f=spiel]'); this.la = $('[data-f=laut]');
    $('.fgross').onclick = () => { this.los(); this.sp.focus(); }; this.cv.onclick = () => this.wechsel(); this.sp.onclick = () => this.wechsel(); this.reg.oninput = () => { this.stumm(); this.neu = false; el.classList.add('da'); this.T = (this.reg.value / 1000) * this.L; this.male(0); };
    if (this.la) this.la.onclick = () => { laut = !laut; if (!laut) this.stumm(); else if (this.an) this.sprich(szeneBei(this.f, this.T)); this.knopf(); };
    $('[data-f=voll]').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => el.classList.toggle('voll')); else el.classList.toggle('voll'); };
    this.ro = new ResizeObserver(() => { this.groesse(); this.male(0); }); this.ro.observe(this.cv.parentElement); this.groesse(); this.knopf(); this.male(0);
  }
  groesse() { const w = this.cv.clientWidth || 640, d = Math.min(2.5, devicePixelRatio || 1); this.cv.width = Math.round(w * d); this.cv.height = Math.round((w * d * FH) / FW); this.k = (w * d) / FW; this.g.fs = Math.max(15, Math.min(22, 11.5 / (w / FW))); }
  knopf() { this.sp.innerHTML = icon(this.an ? 'pause' : 'play'); this.sp.setAttribute('aria-label', this.an ? 'Anhalten' : 'Abspielen'); if (this.la) { this.la.innerHTML = `${icon(laut ? 'speaker-high' : 'speaker-slash')}Vorlesen`; this.la.setAttribute('aria-pressed', laut); } }
  los() { if (this.neu || this.T >= this.L - 0.05) this.T = 0; this.neu = false; this.el.classList.add('da'); this.an = true; this.wer = -1; this.knopf(); }
  halt() { this.an = false; this.stumm(); this.knopf(); }
  wechsel() { this.an ? this.halt() : this.los(); }
  stumm() { this.redet = false; this.wer = -1; if (KANN) speechSynthesis.cancel(); }
  sprich(z) { if (!KANN) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(z.s.x), v = stimme(); u.lang = v?.lang || 'de-AT'; if (v) u.voice = v; u.rate = 1; const nr = (this.nr = (this.nr || 0) + 1); this.redet = true; this.seit = performance.now(); u.onend = u.onerror = () => { if (nr === this.nr) this.redet = false; }; this.wer = z.i; speechSynthesis.speak(u); }
  male(dt) {
    const T = this.neu ? this.f.bild : this.T, z = szeneBei(this.f, T), x = this.g.x; if (z.i !== this.sz) { this.sz = z.i; this.g.ph = []; this.g.sm = {}; } x.setTransform(this.k, 0, 0, this.k, 0, 0); this.g.begin(dt, T); z.s.d(this.g, z.t);
    const t = this.neu ? '' : z.s.x; if (t !== this.zeigt) this.text.textContent = this.zeigt = t; const r = String(Math.round((this.neu ? 0 : this.T / this.L) * 1000)); if (this.reg.value !== r && document.activeElement !== this.reg) this.reg.value = r; else if (this.an) this.reg.value = r; return z;
  }
  step(dt) {
    if (!this.an) return; const z = szeneBei(this.f, this.T); if (laut && this.wer !== z.i) this.sprich(z); if (this.redet && performance.now() - this.seit > 25000) this.redet = false; // manche Geräte melden das Ende nie
    const ende = z.ab + z.s.s; let n = this.T + dt; if (n >= ende && this.redet) n = ende - 1e-3; if (n >= this.L) { this.T = this.L; this.male(dt); return this.halt(); } this.T = n; this.male(dt);
  }
  end() { this.ro.disconnect(); this.stumm(); this.an = false; }
}
