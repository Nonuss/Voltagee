// Programmieren: Was im Arduino passiert, während der Code läuft. Rechnet mit denselben Wertebereichen wie der Uno
import { B, C, R, O, S, T, clamp, num } from './zeichner.js';

const F = (g, m = 11.2) => Math.min(1, m / g.fs);
// Ein Stück Code mit markierter Zeile. Leere Zeilen halten Abstand
function prog(g, L, ln, o = {}) {
  const x = o.x ?? 12, y = o.y ?? 10, w = o.w ?? 300, lh = o.lh ?? 25, h = o.h ?? L.length * lh + 14, y0 = y + 7 + lh / 2;
  g.rect(x, y, w, h, 6, '#121b18');
  if (ln >= 0) { const m = g.s(o.key || 'zeile', y0 + ln * lh, 0.04); g.rect(x, m - 12, w, 24, 0, '#264036'); g.path([[x, m - 12], [x, m + 12]], C.acc, 4); }
  L.forEach((t, i) => g.val(t.replace(/^ +/, (s) => '\u00a0'.repeat(s.length)), x + 12, y0 + i * lh, i === ln ? '#ffffff' : /^(void|int|for|if|\})/.test(t.trim()) ? '#7fd0f5' : '#c9d6d0', 'left', F(g)));
}
const kasten = (g, x, y, w, h, wert, o = {}) => { g.rect(x, y, w, h, 5, o.an ? '#264036' : C.p, o.c || '#50635b', o.an ? 2.4 : 1.6); g.val(wert, x + w / 2, y + h / 2, o.f || C.ink, 'center', o.z || 1.2); };

// Dieselben Grenzen wie am Uno: byte 8 Bit ohne Vorzeichen, int 16 Bit, long 32 Bit mit Vorzeichen
export const SORTEN = { byte: { bit: 8, min: 0, max: 255 }, int: { bit: 16, min: -32768, max: 32767 }, long: { bit: 32, min: -2147483648, max: 2147483647 } };
export const passt = (z, t) => { const { bit, min } = SORTEN[t], n = 2 ** bit; return ((((z - min) % n) + n) % n) + min; };
// Blinken mit Pause oder mit Uhr: Wann merkt das Programm den Taster? Zeiten in Sekunden
export const TAKT = 1;

export const PROG = {
variable: { c: [O('t', 'Sorte', [['byte', 'byte'], ['int', 'int'], ['long', 'long']], 'int'), B('p', 'Plus 1'), B('m', 'Minus 1'), B('g', 'Bis zur Grenze')], alt: 'Ein benanntes Fach im Speicher mit einer Zahl darin, darunter die einzelnen Bits.',
  d(g, v, s) {
    s.z ??= 41; if (!s.a) s.a = { ...v }; if (v.t !== s.a.t) s.z = passt(41, v.t);
    const vor = s.z; if (v.p !== s.a.p) s.z = passt(s.z + 1, v.t); if (v.m !== s.a.m) s.z = passt(s.z - 1, v.t); if (v.g !== s.a.g) s.z = SORTEN[v.t].max;
    if (s.z !== vor) { s.um = Math.abs(s.z - vor) > 2 && v.g === s.a.g && (s.z < vor ? 'hoch' : 'runter'); s.blitz = 1; } if (v.g !== s.a.g || v.t !== s.a.t) s.um = false; s.a = { ...v }; s.blitz = Math.max(0, (s.blitz || 0) - g.dt * 2);
    const { bit } = SORTEN[v.t], c = s.um ? C.bad : C.u; g.val(`${v.t} punkte`, 220, 34, C.ink2, 'center', F(g, 14)); g.glow(220, 88, 150, c, s.blitz * 0.35); kasten(g, 100, 54, 240, 66, num(s.z, 0), { c, z: F(g, 26) * 1.7 });
    const n = s.z < 0 ? s.z + 2 ** bit : s.z, je = 16, bw = 23, x0 = 220 - (Math.min(bit, je) * bw) / 2; g.txt('So liegt die Zahl im Speicher:', 220, 150, C.ink2, 'center');
    for (let i = 0; i < bit; i++) { const k = bit - 1 - i, b = Math.floor(n / 2 ** k) % 2, x = x0 + (i % je) * bw, y = 170 + Math.floor(i / je) * 32; g.rect(x + 1.5, y, bw - 3, 26, 3, b ? '#5a4413' : C.p, b ? C.u : '#33443d'); g.val(String(b), x + bw / 2, y + 13.5, b ? '#fff' : '#6f8279', 'center', F(g, 11)); }
    g.txt(`${bit / 8} Byte Platz`, 220, bit > 16 ? 252 : 224, C.ink2, 'center');
  },
  read: (v, s) => (s.um ? `<b>Übergelaufen.</b> ${s.um === 'hoch' ? 'Nach der größten Zahl geht es bei der kleinsten weiter.' : 'Unter der kleinsten Zahl geht es bei der größten weiter.'} Ein ${v.t} kennt nur ${num(SORTEN[v.t].min, 0)} bis ${num(SORTEN[v.t].max, 0)}.` : `Ein ${v.t} fasst Zahlen von ${num(SORTEN[v.t].min, 0)} bis <b>${num(SORTEN[v.t].max, 0)}</b>.`) },

bedingung: { c: [R('g', 'Temperatur', 10, 40, 22, (x) => `${num(x, 0)} °C`, 1), O('o', 'Vergleich', [['>', 'größer als'], ['<', 'kleiner als'], ['==', 'genau gleich']])], alt: 'Eine Verzweigung im Code. Je nach Temperatur läuft der obere oder der untere Zweig.',
  d(g, v, s) {
    const ja = v.o === '>' ? v.g > 25 : v.o === '<' ? v.g < 25 : v.g === 25; s.ja = ja; s.w = (s.w || 0) + g.s('dreh', ja ? 9 : 0, 0.5) * g.dt; s.p = ((s.p || 0) + g.dt) % 2.4;
    prog(g, [`if (grad ${v.o} 25) {`, '  ventilator(AN);', '} else {', '  ventilator(AUS);', '}'], s.p < 0.9 ? 0 : ja ? 1 : 3, { w: 262, lh: 32 });
    g.val(`${num(v.g, 0)} ${v.o} 25`, 143, 212, C.ink, 'center', F(g, 16) * 1.1); g.val(ja ? 'wahr' : 'falsch', 143, 246, ja ? C.ok : C.bad, 'center', 1.15);
    const x = 354, y = 104, q = g.x; g.dot(x, y, 62, '#121b18', '#50635b', 3); for (let k = 0; k < 3; k++) { q.save(); q.translate(x, y); q.rotate(s.w + (k * Math.PI * 2) / 3); q.beginPath(); q.ellipse(28, 0, 27, 13, 0.25, 0, 7); q.fillStyle = ja ? '#7fb8d8' : '#50635b'; q.fill(); q.restore(); } g.dot(x, y, 9, '#c8cfcb'); g.txt(ja ? 'läuft' : 'steht', x, 190, ja ? C.ok : C.ink2, 'center');
  },
  read: (v, s) => (v.o === '==' ? (s.ja ? 'Nur bei genau 25 trifft das zu. Bei Messwerten ist == deshalb selten eine gute Idee.' : '== verlangt genau 25. Schon 24 oder 26 reichen nicht.') : s.ja ? 'Die Bedingung stimmt, der erste Block läuft. Der Block nach else wird übersprungen.' : 'Die Bedingung stimmt nicht, also läuft nur der Block nach else.') },

schleife: { c: [R('n', 'Durchläufe', 1, 8, 5, (x) => num(x, 0), 1)], alt: 'Eine for-Schleife zählt i hoch und schaltet eine LED nach der anderen ein.',
  d(g, v, s) {
    s.i ??= 0; s.st ??= 0; s.r ??= 0; s.t = (s.t || 0) + g.dt; if (s.n !== v.n) { s.n = v.n; s.i = 0; s.st = 0; s.r = 0; s.t = 0; } // st: 0 anlegen, 1 prüfen, 2 Block, 3 erhöhen, 4 fertig
    const D = [0.7, 0.65, 0.65, 0.55, 1.6]; while (s.t > D[s.st]) { s.t -= D[s.st]; if (s.st === 0) s.st = 1; else if (s.st === 1) s.st = s.i < v.n ? 2 : 4; else if (s.st === 2) { s.r = s.i + 1; s.st = 3; } else if (s.st === 3) { s.i++; s.st = 1; } else { s.st = 0; s.i = 0; s.r = 0; } }
    prog(g, ['for (int i = 0;', `     i < ${v.n};`, '     i++) {', '  digitalWrite(LEDS[i], HIGH);', '}', 'fertig();'], [0, 1, 3, 2, 5][s.st], { w: 300, lh: 26 });
    kasten(g, 336, 40, 80, 56, s.st === 4 ? 'weg' : String(s.i), { c: C.i, f: s.st === 4 ? C.ink2 : C.ink, z: s.st === 4 ? 1 : F(g, 22) * 1.5 }); g.txt('i', 376, 24, C.i, 'center'); if (s.st === 1) g.val(s.i < v.n ? 'wahr' : 'falsch', 376, 122, s.i < v.n ? C.ok : C.bad, 'center');
    for (let k = 0; k < 8; k++) { const da = k < v.n, an = k < s.r || (s.st === 2 && k === s.i); g.led(46 + k * 50, 234, da && an ? 0.9 : 0, da ? '#ff5147' : '#4a4442', { dead: !da }); g.val(String(k), 46 + k * 50, 262, da ? C.ink2 : '#50635b', 'center', F(g, 11)); }
  },
  read: (v, s) => ['i wird angelegt und beginnt bei 0.', s.i < v.n ? `${s.i} ist kleiner als ${v.n}, also noch eine Runde.` : `${s.i} ist nicht mehr kleiner als ${v.n}. Die Schleife ist zu Ende.`, `Der Block läuft mit i = ${s.i}.`, 'i++ zählt um eins weiter.', `Der Block lief <b>${v.n}-mal</b>, mit i von 0 bis ${v.n - 1}.`][s.st] },

funktion: { c: [R('x', 'Übergebener Wert', 0, 100, 30, (x) => num(x, 0), 1)], alt: 'Eine Zahl wandert in eine Funktion hinein, das Ergebnis kommt zurück.',
  d(g, v, s) {
    s.t = ((s.t || 0) + g.dt) % 6; const t = s.t, e = (a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }; s.ph = t < 1 ? 0 : t < 2.2 ? 1 : t < 3.4 ? 2 : t < 4.6 ? 3 : 4; const y = v.x * 2.54; s.y = y;
    prog(g, ['void loop() {', `  float cm = inCm(${v.x});`, '  zeige(cm);', '}'], t < 1 || (t >= 3.4 && t < 4.6) ? 1 : t >= 4.6 ? 2 : -1, { w: 290, lh: 25, key: 'a' });
    prog(g, ['float inCm(float zoll) {', '  return zoll * 2.54;', '}'], t >= 1 && t < 2.2 ? 0 : t >= 2.2 && t < 3.4 ? 1 : -1, { y: 172, w: 290, lh: 25, key: 'b' });
    const x = 366, hin = t < 2.2, k = hin ? e(1, 2.2) : e(3.4, 4.6), yy = hin ? 60 + k * 150 : 210 - k * 150; g.path([[x - 34, 60], [x - 34, 210]], C.line, 2).path([[x + 34, 210], [x + 34, 60]], C.line, 2); g.arrow(x - 34, 180, x - 34, 208, C.u, 2.5).arrow(x + 34, 90, x + 34, 62, C.ok, 2.5);
    if (t < 4.7) { const px = x + (hin ? -34 : 34) * (t > 2.2 && t < 3.4 ? 0 : 1); g.meter(px, yy, hin ? num(v.x, 0) : num(y, 2), hin ? C.u : C.ok, { w: 58 }); } else g.meter(x, 60, `${num(y, 2)} cm`, C.ok, { w: 120 });
    g.txt('hinein', x - 34, 250, C.u, 'center'); g.txt('zurück', x + 34, 250, C.ok, 'center');
  },
  read: (v, s) => ['loop() ruft die Funktion auf und wartet auf das Ergebnis.', `${num(v.x, 0)} landet in der Funktion unter dem Namen zoll.`, `Dort wird gerechnet: ${num(v.x, 0)} · 2,54 = <b>${num(s.y, 2)}</b>.`, 'return schickt das Ergebnis zurück an die Stelle des Aufrufs.', 'loop() macht mit der nächsten Zeile weiter.'][s.ph] },

liste: { c: [R('i', 'Nummer i', 0, 5, 1, (x) => num(x, 0), 1)], alt: 'Fünf nebeneinanderliegende Fächer im Speicher, eines ist ausgewählt.',
  d(g, v) {
    const L = [262, 294, 330, 349, 392], x0 = 26, w = 66, x = g.s('x', x0 + v.i * w, 0.09), aus = v.i > 4; g.val('int toene[] = {262, 294, 330, 349, 392};', 220, 34, '#c9d6d0', 'center', F(g));
    L.forEach((z, i) => { kasten(g, x0 + i * w + 3, 92, w - 6, 56, String(z), { an: i === v.i, c: i === v.i ? C.u : '#50635b', z: F(g, 15) * 1.1 }); g.val(String(i), x0 + i * w + w / 2, 168, i === v.i ? C.u : C.ink2, 'center', F(g, 14)); });
    const q = g.x; q.save(); q.setLineDash([5, 5]); g.rect(x0 + 5 * w + 3, 92, w - 6, 56, 5, null, aus ? C.bad : '#33443d', 2); q.restore(); g.val('?', x0 + 5.5 * w, 120, aus ? C.bad : '#50635b', 'center', 1.2); g.arrow(x + w / 2, 62, x + w / 2, 86, aus ? C.bad : C.u, 3);
    g.txt('Nummer', 26, 194, C.ink2); g.val(`toene[${v.i}]`, 150, 236, C.ink, 'center', F(g, 16) * 1.15); g.val(aus ? 'fremder Speicher' : `= ${L[v.i]}`, aus ? 316 : 290, 236, aus ? C.bad : C.u, 'center', F(g, 16) * (aus ? 1 : 1.15));
  },
  read: (v) => (v.i > 4 ? '<b>Fünf Fächer tragen die Nummern 0 bis 4.</b> Nummer 5 gehört nicht mehr dazu. Der Arduino warnt nicht, er liest einfach, was dort zufällig steht.' : `Nummer ${v.i} ist das ${['erste', 'zweite', 'dritte', 'vierte', 'fünfte'][v.i]} Fach. Gezählt wird ab null.`) },

zeit: { c: [O('m', 'Blinken mit', [['delay', 'delay()'], ['millis', 'millis()']]), T('t', 'Taster drücken')], alt: 'Eine LED blinkt, eine zweite soll dem Taster folgen. Mit delay reagiert sie verspätet, mit millis sofort.',
  d(g, v, s) {
    if (s.m !== v.m) { s.m = v.m; s.u = 0; s.zu = 0; } s.u = (s.u || 0) + g.dt; s.led ??= 0; s.licht ??= 0; const runde = s.u >= TAKT; if (runde) { s.u %= TAKT; s.led = 1 - s.led; }
    if (v.m === 'millis' || runde) s.licht = v.t ? 1 : 0; s.warte = v.m === 'delay' && !!v.t !== !!s.licht;
    g.rec('b', s.led, 6); g.rec('t', v.t ? 1 : 0, 6); g.rec('l', s.licht, 6);
    [['b', 'LED A blinkt', C.bad, 48], ['t', 'Taster', C.u, 132], ['l', 'LED B folgt dem Taster', C.ok, 216]].forEach(([k, t, c, y]) => { g.txt(t, 24, y - 20, c); g.frame(24, y - 8, 300, 44, { mid: false }); g.trace(k, 24, y - 1, 300, 30, 0, 1, c, 6); });
    g.led(382, 62, s.led ? 0.95 : 0, '#ff5147'); g.txt('A', 382, 92, C.ink2, 'center'); g.led(382, 230, s.licht ? 0.95 : 0, '#5fe08a'); g.txt('B', 382, 260, C.ink2, 'center'); g.dot(382, 146, 17, v.t ? C.u : '#33443d', '#8ba197', 2);
  },
  read: (v, s) => (v.m === 'delay' ? (s.warte ? '<b>Das Programm steckt noch in delay().</b> Erst danach schaut es wieder auf den Taster.' : 'Drück den Taster zu einem beliebigen Zeitpunkt. LED B reagiert erst, wenn die Pause vorbei ist.') : 'Mit millis() schaut das Programm nur kurz auf die Uhr und läuft weiter. LED B reagiert sofort.') },

interrupt: { c: [B('d', 'Taster drücken')], alt: 'Das Programm läuft in loop. Ein Tastendruck unterbricht es, danach geht es an derselben Stelle weiter.',
  d(g, v, s) {
    s.d ??= v.d; s.z ??= 0; s.l ??= 1; s.u ??= 0; s.offen ??= 0; if (v.d !== s.d) { s.d = v.d; s.offen = 1; } // mehr als einen Druck merkt sich der Chip je Pin nicht
    s.u += g.dt; if (s.isr) { if (s.isr === 1 && s.u > 0.7) { s.z++; s.isr = 2; s.u = 0; } else if (s.isr === 2 && s.u > 0.7) { s.isr = 0; s.u = s.rest; } } else if (s.offen) { s.offen = 0; s.isr = 1; s.rest = s.u; s.u = 0; } else if (s.u > [0, 0.8, 1.6, 0.8][s.l]) { s.u = 0; s.l = (s.l % 3) + 1; }
    prog(g, ['void loop() {', '  messen();', '  delay(2000);', '  anzeigen(zaehler);', '}'], s.l, { w: 262, lh: 25, key: 'a' }); if (s.isr) g.rect(12, 10, 262, 139, 6, 'rgba(13,20,18,.55)');
    prog(g, ['void gedrueckt() {', '  zaehler++;', '}'], s.isr ? 1 : -1, { y: 176, w: 262, lh: 25, key: 'b' });
    if (s.isr) { const y = 10 + 7 + 12.5 + s.l * 25; g.arrow(...(s.isr === 1 ? [286, y, 286, 214] : [286, 214, 286, y]), C.acc, 3); }
    g.txt('Pin 2', 364, 40, C.ink2, 'center'); g.dot(364, 74, 20, s.isr ? C.acc : '#33443d', '#8ba197', 2); g.txt('zaehler', 364, 150, C.i, 'center'); kasten(g, 322, 166, 84, 56, String(s.z), { c: C.i, z: F(g, 22) * 1.5 });
  },
  read: (v, s) => (s.isr === 1 ? '<b>Unterbrochen.</b> Der Chip merkt sich die Stelle und springt in die eigene Funktion.' : s.isr === 2 ? 'Fertig. Er kehrt genau dorthin zurück, wo er war.' : s.l === 2 ? 'Das Programm wartet gerade. Drück trotzdem, der Druck geht nicht verloren.' : 'loop() läuft normal. Drück den Taster, wann du willst.') },

eeprom: { c: [B('p', 'Punkt machen'), B('s', 'Speichern'), S('an', 'Strom', true)], alt: 'Zwei Speicher. Der Arbeitsspeicher vergisst beim Ausschalten alles, der EEPROM behält seinen Wert.',
  d(g, v, s) {
    s.a ??= { ...v }; s.ram ??= 3; s.ee ??= 3; if (v.an) { if (!s.a.an) { s.ram = s.ee; s.lad = 1; } if (v.p !== s.a.p) s.ram++; if (v.s !== s.a.s) { s.ee = s.ram; s.sich = 1; } } else s.ram = null; s.a = { ...v }; s.lad = Math.max(0, (s.lad || 0) - g.dt * 0.7); s.sich = Math.max(0, (s.sich || 0) - g.dt * 0.7); s.an = v.an;
    const z = F(g, 26) * 1.8; g.rect(18, 40, 172, 150, 8, '#101917', v.an ? C.i : '#33443d', 2); g.txt('Arbeitsspeicher', 104, 62, v.an ? C.i : '#6f8279', 'center'); kasten(g, 52, 88, 104, 74, v.an ? String(s.ram) : 'leer', { c: v.an ? C.i : '#33443d', f: v.an ? C.ink : '#6f8279', z: v.an ? z : 1 });
    g.rect(250, 40, 172, 150, 8, '#101917', C.ok, 2); g.txt('EEPROM', 336, 62, C.ok, 'center'); kasten(g, 284, 88, 104, 74, String(s.ee), { c: C.ok, z });
    if (s.sich > 0 && v.an) g.arrow(162, 112, 278, 112, C.u, 4); if (s.lad > 0) g.arrow(278, 138, 162, 138, C.ok, 4); g.dot(30, 250, 8, v.an ? C.ok : '#33443d', '#8ba197', 1.5); g.txt(v.an ? 'Der Arduino läuft' : 'Der Arduino ist ausgesteckt', 46, 250, v.an ? C.ink : C.ink2); g.txt('bleibt auch ohne Strom', 336, 210, C.ink2, 'center');
  },
  read: (v, s) => (!v.an ? `Ohne Strom ist der Arbeitsspeicher leer. Im EEPROM steht noch immer <b>${s.ee}</b>.` : s.ram !== s.ee ? `Der neue Wert ${s.ram} steht nur im Arbeitsspeicher. Zieh jetzt den Stecker, und er ist weg.` : 'Beide stimmen überein. Beim Start holt EEPROM.get() den Wert zurück.') },
};
