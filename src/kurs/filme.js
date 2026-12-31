// Fünf kurze Filme. Jede Szene zeichnet sich zu jedem Zeitpunkt neu und rechnet mit denselben Formeln wie die Werkbank.
// Fläche 640 x 360. s: Dauer in Sekunden, x: Text unter dem Bild (wird auf Wunsch vorgelesen), d(g, t): Bild nach t Sekunden
import { C, clamp, num, mix } from '../lexikon/bilder/zeichner.js';
import { LED } from '../core/elements.js';
import { KURS, bahn } from './bilder.js';
import { ledI, GELB, ROT, hell } from './rechnen.js';
export const FW = 640, FH = 360;
const RED = '#ff5147', YEL = '#ffc531', TAU = Math.PI * 2;
export const weich = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const fahr = (t, a, b, von, bis) => von + (bis - von) * weich((t - a) / (b - a)); // von a bis b Sekunden
const mA = (x, d = 0) => `${num(x * 1000, d)} mA`, V = (x, d = 0) => `${num(x, d)} V`;
const auf = (g, a, f) => { if (a <= 0.01) return; g.x.save(); g.x.globalAlpha = clamp(a); f(); g.x.restore(); }; // einblenden
const wort = (g, s, x, y, c = C.ink, a = 'center', z = 1.35) => g.txt(s, x, y, c, a, { b: 1, z });

// Glühlampe 6 V / 0,1 A: Kennlinie wie auf der Werkbank, ihr Draht hat heiß mehr Widerstand als kalt
export const lampeI = (U, R = 0) => { let a = 0, b = U; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (m + R * 0.0997 * (m / 5.96) ** 0.532 > U) b = m; else a = m; } return 0.0997 * (a / 5.96) ** 0.532; };
const kreis = (g, { U = 6, R = 0, an = 1, zu = 0 }) => {
  const I = an ? lampeI(U, R) : 0, o = { ref: 0.08, still: 1, gap: 26, w: 6 }; g.wire([[130, 136], [130, 70], [270, 70]], I, o); g.wire([[334, 70], [500, 70], [500, 290], [130, 290], [130, 224]], I, o); g.path([[270, 70], [334, 70]], C.bg, 12);
  const a = -0.6 * (1 - zu), q = g.x; q.save(); q.translate(270, 70); q.rotate(a); g.path([[0, 0], [64, 0]], C.ink, 6); q.restore(); g.dot(270, 70, 6, C.ink).dot(334, 70, 6, C.ink); g.bat(130, 180, V(U, U % 1 ? 1 : 0), { h: 92, w: 48 }); g.lamp(500, 180, an ? (lampeI(U, R) / 0.0994) ** 3.2 * 0.95 : 0, { r: 30 }); return I;
};
const STROM = { titel: 'Spannung, Strom und Widerstand', bild: 1.5, szenen: [
  { s: 6, x: 'Eine Batterie, ein Schalter, eine Lampe. Warum leuchtet sie?', d: (g) => { kreis(g, { zu: 1 }); } },
  { s: 8, x: 'In jedem Kabel stecken schon winzige Teilchen, die Elektronen. Solange nichts anschiebt, zittern sie nur auf der Stelle.', d: (g, t) => { g.rect(40, 92, 560, 176, 24, mix(C.bg, C.cu, 0.26), C.cu, 4); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = 96 + i * 90, y = 142 + j * 76; g.dot(x, y, 17, mix(C.bg, C.cu, 0.6)); g.val('+', x, y, '#ffd9bd', 'center', 1.2); } for (let k = 0; k < 14; k++) { const x = 62 + k * 38.5 + ((k * 5) % 3) * 8, y = 112 + [0, 84, 38, 132, 66, 8, 118, 48, 100, 18, 74, 136, 30, 96][k]; g.glow(x, y, 16, C.i, 0.5); g.dot(x + Math.sin(t * 9 + k * 2) * 4, y + Math.cos(t * 11 + k) * 4, 6.5, C.i); } auf(g, t / 0.4, () => wort(g, 'ein Kabel von innen', 320, 60, C.ink2)); } },
  { s: 8, x: 'Schließt du den Schalter, schiebt die Batterie sie an. Alles setzt sich im selben Augenblick in Bewegung, im ganzen Kreis.', d: (g, t) => { const zu = fahr(t, 1.4, 1.8, 0, 1); kreis(g, { zu, an: zu > 0.98 }); } },
  { s: 8, x: 'Die Punkte zeigen die vereinbarte Richtung, von Plus nach Minus. Die Elektronen selbst laufen andersherum. Für unsere Rechnungen ist das egal.', d: (g) => { kreis(g, { zu: 1 }); wort(g, 'von Plus nach Minus', 315, 180, C.i); g.arrow(236, 206, 394, 206, C.i, 3); } },
  { s: 7, x: 'Eine einzige Lücke, und alles steht. Auch das, was hinter der Lampe ist.', d: (g, t) => { const zu = fahr(t, 1.2, 1.5, 1, 0); kreis(g, { zu, an: zu > 0.98 }); auf(g, (t - 2) / 0.4, () => wort(g, 'Lücke', 302, 116, C.acc)); } },
  { s: 8, x: 'Wie stark die Batterie schiebt, heißt Spannung. Mehr Spannung bedeutet mehr Strom.', d: (g, t) => { const U = t < 3 ? 3 : 6, I = kreis(g, { U, zu: 1 }); wort(g, 'Spannung', 130, 330, C.u); g.meter(320, 290, mA(I), C.i, { w: 120 }); } },
  { s: 9, x: 'Ein Widerstand macht den Weg schwerer. Es fließt weniger, und zwar überall im Kreis.', d: (g, t) => { const da = t > 2.4, R = da ? 47 : 0, I = kreis(g, { R, zu: 1 }); if (da) { g.rect(388, 56, 74, 28, 5, '#2a1f28', C.r, 3); wort(g, 'Widerstand', 425, 32, C.r); } g.meter(320, 290, mA(I), C.i, { w: 120 }); } },
  { s: 8, x: 'Merk dir drei Dinge. Spannung schiebt, Strom fließt, Widerstand bremst.', d: (g, t) => { [['Spannung', 'schiebt', C.u], ['Strom', 'fließt', C.i], ['Widerstand', 'bremst', C.r]].forEach(([a, b, c], i) => auf(g, (t + 0.4 - i * 1.6) / 0.35, () => { wort(g, a, 306, 104 + i * 76, c, 'right', 2.1); wort(g, b, 334, 104 + i * 76, C.ink, 'left', 2.1); })); } },
] };

// Kennlinie der roten LED, dieselbe wie im Rechenkern
export const ledU = (I) => LED.rot.vf + LED.rot.n * 0.02585 * Math.log(Math.max(I, 1e-9) / 0.02) + LED.rot.rs * (I - 0.02);
const einfach = (g, x, um, I) => { const o = { ref: 0.012, still: 1, gap: 24, w: 5.5 }; g.wire([[x, 128], [x, 76], [x + 190, 76], [x + 190, 262], [x, 262], [x, 212]], I, o); g.bat(x, 170, '', { h: 84, w: 42 }); g.rect(x + 66, 65, 58, 22, 4, '#2a1f28', C.r, 2.5); const q = g.x; q.save(); q.translate(x + 190, 172); q.scale(1.5, um ? -1.5 : 1.5); g.led(0, 0, hell(I), RED); q.restore(); };
const LEDF = { titel: 'Warum eine LED einen Widerstand braucht', bild: 44, szenen: [
  { s: 7, x: 'Eine LED ist eine Einbahnstraße. Richtig herum leuchtet sie, umgedreht fließt nichts.', d: (g) => { einfach(g, 80, false, 0.0124); einfach(g, 372, true, 0); wort(g, 'richtig herum', 175, 312, C.ok); wort(g, 'umgedreht', 467, 312, C.ink2); } },
  { s: 10, x: 'Innen liegt eine Schwelle. Die Batterie muss die Elektronen darüberheben. Auf der anderen Seite fallen sie hinunter und geben dabei Licht ab.', d: (g, t) => {
    g.path([[30, 262], [270, 262], [306, 150], [350, 150], [386, 292], [610, 292], [610, 330], [30, 330]], null, 0, true, '#1c2825'); g.path([[30, 262], [270, 262], [306, 150], [350, 150], [386, 292], [610, 292]], C.line, 4); wort(g, 'Schwelle', 328, 300, C.ink2);
    for (let k = 0; k < 7; k++) { const u = ((t / 4.2 + k / 7) % 1), x = 40 + u * 560; let y; if (x < 270) y = 250; else if (x < 306) y = 250 - ((x - 270) / 36) * 112; else if (x < 350) y = 138; else if (x < 386) y = 138 + ((x - 350) / 36) ** 2 * 142; else y = 280; g.glow(x, y, 20, C.i, 0.5); g.dot(x, y, 8, C.i); const z = (x - 386) / 90; if (z > 0 && z < 1) { g.glow(400, 262, 90, RED, (1 - z) * 0.9); for (const w of [-0.9, -0.45]) { const l = 24 + z * 84; g.path([0, 1, 2, 3, 4, 5, 6].map((i) => { const s = l + i * 5; return [400 + Math.cos(w) * s - Math.sin(w) * Math.sin(i * 1.6) * 5, 262 + Math.sin(w) * s + Math.cos(w) * Math.sin(i * 1.6) * 5]; }), mix(C.bg, RED, 1 - z), 3); } } } } },
  { s: 10, x: 'Unter etwa eineinhalb Volt kommt fast nichts hinüber. Über der Schwelle genügen ein paar Zehntel Volt mehr, und der Strom schießt in die Höhe.', d: (g, t) => {
    const x0 = 96, y0 = 300, X = (u) => x0 + (u / 2.4) * 480, Y = (i) => y0 - (i / 0.06) * 236; g.path([[x0, 48], [x0, y0], [600, y0]], C.ink2, 2.5); for (const u of [0, 0.5, 1, 1.5, 2]) g.val(num(u, 1), X(u), y0 + 22, C.ink2, 'center', 0.95); wort(g, 'Volt', 590, 340, C.u, 'right', 1.1); wort(g, 'Strom', 24, 34, C.i, 'left', 1.1);
    const p = []; for (let k = -9; k <= 0; k += 0.04) { const i = 0.06 * 10 ** (k / 1.7); const u = ledU(i); if (u > 0) p.push([X(u), Y(i)]); } g.path([[x0, y0], ...p], mix(C.bg, RED, 0.4), 3); const zu = fahr(t, 1, 8.4, 0, 2.3); const q = p.filter(([x]) => x <= X(zu)); g.path([[x0, y0], ...q], RED, 5); const e = q.at(-1) || [X(zu), y0]; const pt = X(zu) < p[0][0] ? [X(zu), y0] : e; g.glow(pt[0], pt[1], 34, RED, 0.8); g.dot(pt[0], pt[1], 8, '#fff'); } },
  { s: 7, x: 'Hängst du sie direkt an 6 Volt, bremst nichts mehr. Der Strom wird riesig, und sie brennt sofort durch.', d: (g, t) => { const an = t > 1.4, aus = t > 2.1, o = { ref: 0.05, still: 1, gap: 24, w: 5.5 }; g.wire([[180, 136], [180, 72], [460, 72], [460, 290], [180, 290], [180, 224]], an && !aus ? 0.5 : 0, o); g.bat(180, 180, '6 V', { h: 88, w: 46 }); if (!an) g.path([[300, 72], [340, 72]], C.bg, 12); if (an && !aus) g.glow(460, 180, 200, '#fff', 0.8); const q = g.x; q.save(); q.translate(460, 184); q.scale(2, 2); g.led(0, 0, an && !aus ? 1 : 0, RED, { dead: aus }); q.restore(); if (aus) auf(g, (t - 2.1) / 0.3, () => wort(g, 'durchgebrannt', 320, 184, C.bad)); } },
  { s: 10, x: 'Setz einen Widerstand in denselben Kreis. Die LED nimmt sich ihre 2 Volt, die übrigen 4 Volt bleiben für ihn.', d: (g, t) => { const I = ledI(6, 330, ROT), k = 38, a = weich((t - 1.6) / 0.5), b = weich((t - 3.6) / 0.5); einfach(g, 120, false, I); g.rect(440, 66, 74, 6 * k, 6, C.p, C.u, 3); wort(g, '6 V', 477, 40, C.u); auf(g, a, () => { g.rect(440, 66 + 4 * k, 74, 2 * k, 4, mix(C.p, RED, 0.62), RED, 2); wort(g, '2 V', 536, 66 + 5 * k, RED, 'left'); }); auf(g, b, () => { g.rect(440, 66, 74, 4 * k, 4, mix(C.p, C.r, 0.5), C.r, 2); wort(g, '4 V', 536, 66 + 2 * k, C.r, 'left'); }); } },
  { s: 9, x: 'Jetzt kannst du rechnen: 4 Volt geteilt durch 330 Ohm sind 12 Milliampere. Das verträgt sie auf Dauer.', d: (g, t) => { g.val('4 V', 150, 150, C.u, 'center', 2.4); auf(g, (t - 1) / 0.3, () => g.val('÷', 252, 150, C.ink2, 'center', 2.2)); auf(g, (t - 1) / 0.3, () => g.val('330 Ω', 390, 150, C.r, 'center', 2.4)); auf(g, (t - 3.4) / 0.3, () => { g.val('= 12 mA', 320, 246, C.i, 'center', 2.8); }); } },
  { s: 6, x: 'Deshalb gehört zu jeder LED ein Widerstand.', d: (g) => { einfach(g, 224, false, ledI(6, 330, ROT)); } },
] };

// Knopf von oben: Bahn als Bogen, Schleifer dreht sich mit. f von 0 (links) bis 1 (rechts), roll rollt den Bogen gerade
const W0 = (-225 * Math.PI) / 180, WS = (270 * Math.PI) / 180;
const bogen = (cx, cy, r, u, roll, x0, w, y0) => { const a = W0 + WS * u, bx = cx + Math.cos(a) * r, by = cy + Math.sin(a) * r; return [bx + (x0 + w * u - bx) * roll, by + (y0 - by) * roll]; };
const knopf = (g, f, o = {}) => { const { cx = 200, cy = 176, r = 92, roll = 0, offen = 1 } = o, P = Array.from({ length: 61 }, (_, i) => bogen(cx, cy, r, i / 60, roll, 110, 420, 176)); if (offen) { g.path(P, '#6d4a63', 30); g.path(P, '#3a2836', 24); for (const e of [P[0], P[60]]) g.dot(e[0], e[1], 9, C.ink2); } const m = bogen(cx, cy, r, f, roll, 110, 420, 176); if (roll < 0.02) { if (!offen) { g.dot(cx, cy, r + 22, '#33413b', '#50635b', 3); g.dot(cx, cy, r - 6, '#1c2825', '#50635b', 2); } const a = W0 + WS * f; g.path([[cx, cy], [cx + Math.cos(a) * (r - (offen ? 0 : 22)), cy + Math.sin(a) * (r - (offen ? 0 : 22))]], C.ink, 9); g.dot(cx, cy, 15, C.ink); } return m; };
const potKreis = (g, f, o = {}) => { // Bahn gerade, Strom, LED
  const r = 1000 * (1 - f), I = ledI(6, r + 220, GELB), xs = 90 + 380 * f, w = { ref: 0.012, still: 1, gap: 26, w: 5.5 }; g.wire([[580, 176], [580, 104], [470, 104]], I, w); bahn(g, 90, 104, 380, f, { nutzt: o.zeig === 0 ? false : 'rechts' }); if (xs < 469) g.wire([[470, 104], [xs, 104]], I, { ...w, c: '#fff', w: 0.1 }); g.wire([[xs, 129], [xs, 168], [46, 168], [46, 306], [580, 306], [580, 260]], I, w); g.bat(580, 218, '', { h: 84, w: 42 }); g.rect(158, 294, 62, 24, 4, '#2a1f28', C.r, 2.5); const q = g.x; q.save(); q.translate(360, 296); q.scale(1.5, 1.5); g.led(0, 0, hell(I), YEL); q.restore(); g.path([[90, 104], [62, 104]], C.wire, 5.5); g.dot(62, 104, 5, C.bg, C.wire, 2.5); return { r, I, xs };
};
const POTI = { titel: 'Was im Drehknopf passiert', bild: 25, szenen: [
  { s: 7, x: 'Du drehst nach rechts, und die LED wird heller. Warum eigentlich?', d: (g, t) => { const f = fahr(t, 1.2, 5.6, 0.05, 0.98), I = ledI(6, 1000 * (1 - f) + 220, GELB); knopf(g, f, { offen: 0 }); const q = g.x; q.save(); q.translate(470, 200); q.scale(3.2, 3.2); g.led(0, 0, hell(I), YEL); q.restore(); } },
  { s: 8, x: 'Mach den Knopf in Gedanken auf. Drinnen liegt eine Bahn, die den Strom bremst. Die ganze Bahn hat 1000 Ohm.', d: (g, t) => { knopf(g, 0.35, { cx: 320 }); auf(g, (t - 3.2) / 0.4, () => { g.val('1000 Ω', 320, 316, C.r, 'center', 1.7); }); } },
  { s: 10, x: 'Wir rollen sie gerade aus. An jedem Ende sitzt ein Bein, und dazwischen rutscht der Schleifer. Er gehört zum mittleren Bein.', d: (g, t) => { const roll = fahr(t, 0.8, 2.8, 0, 1), m = knopf(g, 0.35, { cx: 320, roll }); if (roll > 0.02) { g.path([[m[0], m[1] + 14], [m[0] - 13, m[1] + 40], [m[0] + 13, m[1] + 40]], null, 0, true, C.ink); } auf(g, (t - 3) / 0.4, () => { wort(g, 'linkes Bein', 110, 132, C.ink2); wort(g, 'rechtes Bein', 530, 132, C.ink2); }); auf(g, (t - 5.6) / 0.4, () => wort(g, 'Schleifer, mittleres Bein', m[0], 244, C.ink)); } },
  { s: 9, x: 'Der Strom kommt rechts herein und geht in der Mitte wieder hinaus. Er braucht nur dieses Stück.', d: (g, t) => { const z = potKreis(g, 0.35, { zeig: t > 2.6 ? 1 : 0 }); auf(g, (t - 2.6) / 0.4, () => wort(g, 'dieses Stück', (z.xs + 470) / 2, 62, C.r)); } },
  { s: 10, x: 'Jetzt drehst du nach rechts. Der Schleifer rückt nach rechts, und das Stück wird kürzer.', d: (g, t) => { const z = potKreis(g, fahr(t, 1.6, 8, 0.05, 0.94)); g.val(`${Math.round(z.r / 10) * 10} Ω`, clamp((z.xs + 470) / 2, 90, 440), 62, C.r, 'center', 1.35); } },
  { s: 10, x: 'Kürzeres Stück, weniger Widerstand. Dadurch fließt mehr Strom, und die LED leuchtet heller.', d: (g, t) => { const f = fahr(t, 2, 6.5, 0, 1), z = potKreis(g, f); g.val(`${Math.round(z.r / 10) * 10} Ω`, clamp((z.xs + 470) / 2, 90, 440), 62, C.r, 'center', 1.35); g.meter(470, 306, mA(z.I), C.i, { w: 100 }); } },
  { s: 8, x: 'Steckst du das Kabel auf das linke Bein, ist alles umgekehrt. Dann wird das Stück beim Rechtsdrehen länger und das Licht schwächer.', d: (g, t) => { const f = fahr(t, 1.6, 6, 0.08, 0.95), r = 1000 * f, I = ledI(6, r + 220, GELB), xs = 110 + 420 * f; bahn(g, 110, 130, 420, f, { nutzt: 'links' }); g.wire([[60, 60], [60, 130], [110, 130]], I, { ref: 0.012, still: 1, gap: 26, w: 5.5 }); g.wire([[xs, 156], [xs, 250], [562, 250]], I, { ref: 0.012, still: 1, gap: 26, w: 5.5 }); g.val(`${Math.round(r / 10) * 10} Ω`, clamp((110 + xs) / 2, 100, 480), 88, C.r, 'center', 1.35); const q = g.x; q.save(); q.translate(588, 258); q.scale(1.7, 1.7); g.led(0, 0, hell(I), YEL); q.restore(); } },
  { s: 7, x: 'Es kommt also nur darauf an, wie lang das Stück ist, durch das der Strom muss.', d: (g, t) => { potKreis(g, 0.5 + 0.44 * Math.sin((t / 7) * TAU - 1.2)); } },
] };

// Der Transistor als Ventil: links der dünne Zufluss, von oben nach unten das große Rohr
const ventil = (g, a, o = {}) => { // a: 0 zu, 1 offen
  const x = 400; g.rect(x - 46, 26, 92, 308, 6, '#1c2825', '#50635b', 3); g.rect(130, 168, 230, 26, 5, '#1c2825', '#50635b', 3); const I = a > 0.6 ? 1 : 0; for (const dx of [-26, 0, 26]) { g.wire([[x + dx, 34], [x + dx, 326]], I, { ref: 0.75, gap: 30, w: 0.1, still: 0 }); } g.wire([[134, 181], [356, 181]], a > 0.05 ? 1 : 0, { ref: 2, gap: 34, w: 0.1 });
  g.rect(x - 46 + a * 78, 170, 92, 22, 3, a > 0.6 ? '#50635b' : C.acc); wort(g, 'Basis', 150, 146, C.ink, 'left'); wort(g, 'Kollektor', x + 66, 56, C.ink, 'left'); wort(g, 'Emitter', x + 66, 306, C.ink, 'left'); void o;
};
const inFeld = (g, f) => { const q = g.x, w = g.W, fs = g.fs; q.save(); q.translate(37, 0); q.scale(360 / 280, 360 / 280); g.W = 440; g.fs = fs / 1.15; f(); q.restore(); g.W = w; g.fs = fs; };
const nachtBild = (g, h) => inFeld(g, () => { const sm = g.sm.h; g.sm.h = h; KURS.knacht.d(g, { h }); void sm; });
const TRANS = { titel: 'Wie ein kleiner Strom einen großen schaltet', bild: 18, szenen: [
  { s: 9, x: 'Ein Lichtsensor lässt hier weniger als ein Milliampere übrig. Die Lampe braucht rund 100. Das ist mehr als hundert Mal so viel.', d: (g, t) => { wort(g, 'vom Sensor', 60, 104, C.ink2, 'left'); g.rect(60, 126, 4, 34, 2, C.i); g.val('unter 1 mA', 82, 143, C.i, 'left', 1.3); auf(g, (t - 2.4) / 0.4, () => { wort(g, 'für die Lampe', 60, 216, C.ink2, 'left'); g.rect(60, 238, 520, 34, 4, C.i); g.val('100 mA', 320, 255, '#0b1a20', 'center', 1.3); }); } },
  { s: 10, x: 'Dazwischen sitzt ein Transistor. Er arbeitet wie ein Ventil und hat drei Beine: Basis, Kollektor und Emitter.', d: (g) => ventil(g, 0) },
  { s: 9, x: 'Fließt ein kleiner Strom in die Basis, geht das Ventil auf. Jetzt kommt der große Strom durch.', d: (g, t) => ventil(g, fahr(t, 1.6, 2.6, 0, 1)) },
  { s: 7, x: 'Kommt an der Basis nichts mehr an, geht es sofort wieder zu.', d: (g, t) => ventil(g, fahr(t, 1.4, 2, 1, 0)) },
  { s: 11, x: 'Jetzt die ganze Schaltung. Bei Licht leitet der Sensor gut. Der kleine Strom läuft durch ihn hindurch, an der Basis vorbei.', d: (g) => nachtBild(g, 3) },
  { s: 11, x: 'Es wird dunkel. Der Widerstand des Sensors steigt, und der kleine Strom nimmt den Weg durch die Basis.', d: (g, t) => nachtBild(g, fahr(t, 1.6, 8, 3, 0.8)) },
  { s: 7, x: 'Das Ventil ist offen, und die Lampe leuchtet. Ganz ohne Computer.', d: (g) => nachtBild(g, 0.8) },
] };

const ZEILEN = [['void setup() {', 0], ['  pinMode(9, OUTPUT);', 1], ['}', 0], ['', 0], ['void loop() {', 0], ['  digitalWrite(9, HIGH);', 2], ['  delay(500);', 3], ['  digitalWrite(9, LOW);', 4], ['  delay(500);', 5], ['}', 0]];
const chip = (g, zeile, hoch, o = {}) => {
  g.rect(20, 40, 316, 272, 8, C.p, C.line, 2); g.x.textAlign = 'left'; ZEILEN.forEach(([z, n], i) => { const y = 66 + i * 25; if (n && n === zeile) g.rect(28, y - 12, 300, 24, 4, mix(C.p, C.u, 0.34)); g.x.font = `500 ${15}px 'Martian Mono Variable', monospace`; g.x.textBaseline = 'middle'; g.x.fillStyle = n && n === zeile ? '#fff' : C.ink2; g.x.fillText(z, 40, y); });
  const I = hoch ? ledI(5, 220, ROT) : 0, w = { ref: 0.012, still: 1, gap: 24, w: 5.5 }; g.rect(366, 84, 92, 172, 8, '#1d6b6e', '#2f8a8d', 2); g.val('9', 446, 110, '#fff', 'right', 1.15); g.val('GND', 446, 230, '#fff', 'right', 1.0); g.wire([[458, 110], [588, 110], [588, 230], [458, 230]], I, w); g.rect(494, 99, 52, 22, 4, '#2a1f28', C.r, 2.5); const q = g.x; q.save(); q.translate(588, 170); q.scale(1.5, 1.5); g.led(0, 0, hell(I), RED); q.restore(); if (o.v !== 0) wort(g, hoch ? '5 V' : '0 V', 478, 74, hoch ? C.u : C.ink2, 'center', 1.35);
};
const DUINO = { titel: 'Was der Arduino mit deinem Programm macht', bild: 20, szenen: [
  { s: 9, x: 'Links steht dein Programm, rechts hängt eine LED an Pin 9. Der Arduino liest es Zeile für Zeile, immer von oben nach unten.', d: (g) => chip(g, 0, 0, { v: 0 }) },
  { s: 8, x: 'Was in setup steht, macht er ein einziges Mal, gleich nach dem Einschalten. Hier wird Pin 9 zum Ausgang.', d: (g, t) => chip(g, t > 1 ? 1 : 0, 0) },
  { s: 9, x: 'Dann kommt loop. HIGH heißt: Er legt 5 Volt an den Pin. Der Kreis hat jetzt einen Antrieb, und die LED leuchtet.', d: (g, t) => chip(g, t > 1.4 ? 2 : 0, t > 1.6) },
  { s: 8, x: 'Bei delay wartet er. Am Pin ändert sich dabei nichts, die LED bleibt an.', d: (g) => chip(g, 3, 1) },
  { s: 8, x: 'LOW heißt: 0 Volt. Jetzt ist an beiden Enden gleich viel, nichts schiebt mehr, und es fließt kein Strom.', d: (g, t) => chip(g, 4, t < 0.5) },
  { s: 11, x: 'Nach der zweiten Pause ist loop zu Ende und beginnt von vorne. Immer wieder. So blinkt die LED.', d: (g, t) => { const u = t % 2.4; chip(g, u < 0.25 ? 2 : u < 1.2 ? 3 : u < 1.45 ? 4 : 5, u < 1.2); } },
] };
export const FILME = { strom: STROM, led: LEDF, poti: POTI, transistor: TRANS, arduino: DUINO };
export const laenge = (f) => f.szenen.reduce((a, s) => a + s.s, 0);
export function szeneBei(f, T) { let a = 0; for (const [i, s] of f.szenen.entries()) { if (T < a + s.s || i === f.szenen.length - 1) return { i, s, t: Math.min(s.s, T - a), ab: a }; a += s.s; } }
