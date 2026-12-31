// Bewegte Bilder, die nur der Kurs braucht. Aufbau wie im Nachschlagewerk
import { C, R, O, clamp, num, si, mix } from '../lexikon/bilder/zeichner.js';
import { ledI, GELB, ROT, hell, nacht } from './rechnen.js';
const OHM = (x) => (x < 0.5 ? '0 Ω' : si(x, 'Ω')), V = (x, d = 1) => `${num(x, d)} V`, mA = (x) => `${num(x * 1000, 1)} mA`;
const RED = '#ff5147', YEL = '#ffc531';
// Bahn des Potentiometers mit Schleifer. x bis x + w, an der Stelle f
export function bahn(g, x, y, w, f, o = {}) {
  const xs = x + w * f, [von, bis] = o.nutzt === 'links' ? [x, xs] : [xs, x + w]; g.rect(x, y - 11, w, 22, 3, '#2a1f28', '#6d4a63', 1.5);
  if (o.nutzt !== false && bis - von > 1) g.rect(von, y - 11, bis - von, 22, 3, mix('#2a1f28', C.r, 0.62), C.r, 2);
  const s = o.oben ? -1 : 1; g.path([[xs, y + s * 8], [xs - 9, y + s * 25], [xs + 9, y + s * 25]], C.ink, 1, true, C.ink); return xs;
}
export const KURS = {
kpoti: { c: [R('p', 'Knopf drehen', 0, 1, 0.3, (x) => (x < 0.02 ? 'ganz links' : x > 0.98 ? 'ganz rechts' : Math.abs(x - 0.5) < 0.02 ? 'Mitte' : x < 0.5 ? 'eher links' : 'eher rechts'), 0.01)], alt: 'Die Bahn im Potentiometer, flach ausgelegt. Der Strom geht vom rechten Ende bis zum Schleifer und dann durch Widerstand und LED zurück zur Batterie.',
  d(g, v) {
    const f = g.s('f', v.p, 0.06), r = 1000 * (1 - f), I = ledI(6, r + 220, GELB), o = { ref: 0.012, still: 1 }, xs = 70 + 260 * f;
    g.wire([[400, 128], [400, 74], [330, 74]], I, o); bahn(g, 70, 74, 260, f); if (xs < 329) g.wire([[330, 74], [xs, 74]], I, { ...o, c: '#fff', w: 0.1 });
    g.wire([[xs, 99], [xs, 126], [34, 126], [34, 232], [400, 232], [400, 194]], I, o); g.bat(400, 161, '6 V', { h: 62, w: 32 }); g.res(128, 232, '220 Ω', { side: -1 }); g.led(250, 226, hell(I), YEL);
    g.path([[70, 74], [48, 74]], C.wire, 4.5); g.dot(48, 74, 4, C.bg, C.wire, 2); g.txt('frei', 40, 52, C.ink2, 'left', { z: 0.92 }); g.txt('rechtes Bein', 372, 52, C.ink2, 'center', { z: 0.92 }); g.txt('mittleres Bein', clamp(xs + 14, 100, 300), 112, C.ink2, 'left', { z: 0.92 });
    g.val(OHM(Math.round(r)), clamp((xs + 330) / 2, 110, 300), 36, C.r); g.meter(76, 176, mA(I), C.i, { w: 82 });
  },
  read: (v) => { const r = Math.round(1000 * (1 - v.p)), I = ledI(6, r + 220, GELB); return `Im Weg liegen <i class="r">${r} Ω + 220 Ω = ${r + 220} Ω</i>. Dadurch fließen <i class="i">${mA(I)}</i>. ${v.p > 0.8 ? 'Kurzes Stück, wenig Widerstand, helles Licht.' : v.p < 0.2 ? 'Langes Stück, viel Widerstand, schwaches Licht.' : 'Dreh weiter nach rechts: Das helle Stück wird kürzer.'}`; } },

kreihe: { c: [R('b', 'Zweiter Widerstand', 0, 1000, 220, OHM, 10)], alt: 'Zwei Widerstände und eine LED hintereinander an einer Batterie. Darunter ein Balken mit beiden Widerständen zusammen.',
  d(g, v) {
    const b = g.s('b', v.b, 0.06), I = ledI(6, 220 + b, GELB), o = { ref: 0.012, still: 1 }; g.wire([[46, 70], [46, 36], [398, 36], [398, 160], [46, 160], [46, 136]], I, o); g.bat(46, 103, '6 V', { h: 62, w: 32, side: 1 });
    g.res(150, 36, '220 Ω'); g.res(276, 36, OHM(Math.round(b)), { hot: 0 }); g.led(398, 104, hell(I), YEL); g.meter(222, 160, mA(I), C.i, { w: 90 });
    const k = 390 / 1220; g.rect(25, 212, 220 * k, 24, 3, mix('#2a1f28', C.r, 0.62), C.r, 1.5); if (b > 4) g.rect(25 + 220 * k, 212, b * k, 24, 3, mix('#2a1f28', C.r, 0.34), C.r, 1.5); g.val(`zusammen ${OHM(Math.round(220 + b))}`, 25, 254, C.r, 'left');
  },
  read: (v) => { const I = ledI(6, 220 + v.b, GELB); return `<i class="r">220 Ω + ${v.b} Ω = ${220 + v.b} Ω</i>. Durch beide Widerstände und die LED fließen dieselben <i class="i">${mA(I)}</i>.`; } },

ktreppe: { c: [R('b', 'Zweiter Widerstand', 10, 1000, 220, OHM, 10)], alt: 'Die Spannung sinkt vom Pluspol bis zum Minuspol in drei Stufen.',
  d(g, v) {
    const b = g.s('b', v.b, 0.06), I = ledI(6, 220 + b, GELB), a1 = 220 * I, a2 = b * I, L = 6 - a1 - a2, Y = (u) => 214 - u * 27, X = [54, 112, 196, 222, 306, 332, 410]; for (let k = 0; k <= 6; k += 2) { g.path([[50, Y(k)], [418, Y(k)]], C.line, 1); g.val(`${k} V`, 42, Y(k), C.ink2, 'right', 0.88); }
    const h = [6, 6, 6 - a1, 6 - a1, 6 - a1 - a2, 6 - a1 - a2, 0], T = [[1, a1], [3, a2], [5, L]]; g.path([...X.map((x, i) => [x, Y(h[i])]), [410, Y(0)]], C.u, 4); g.wire(X.map((x, i) => [x, Y(h[i]) - 9]), I, { ref: 0.012, w: 0.1, plain: 1 });
    for (const [i, u] of T) g.val(V(u), (X[i] + X[i + 1]) / 2 + 6, Y((h[i] + h[i + 1]) / 2) - 30, C.u, 'left'); g.txt('Pluspol', 54, 26, C.ink2, 'left'); g.res(154, 246, ''); g.res(264, 246, ''); g.txt('220 Ω', 154, 268, C.r, 'center', { z: 0.92 }); g.txt(OHM(Math.round(b)), 264, 268, C.r, 'center', { z: 0.92 }); g.led(371, 246, hell(I), YEL);
  },
  read: (v) => { const I = ledI(6, 220 + v.b, GELB), a = 220 * I, b = v.b * I; return `<i class="u">${V(a, 2)} + ${V(b, 2)} + ${V(6 - a - b, 2)} = 6 V</i>. ${v.b > 230 ? 'Der größere Widerstand bekommt die höhere Stufe.' : v.b < 210 ? 'Der kleinere Widerstand bekommt nur eine kleine Stufe.' : 'Gleiche Widerstände, gleich hohe Stufen.'}`; } },

kled: { c: [R('u', 'Batterie', 1.5, 9, 6, (x) => V(x), 0.5), O('r', 'Widerstand', [[220, '220 Ω'], [330, '330 Ω'], [1000, '1 kΩ']], 330)], alt: 'Ein Balken zeigt, wie sich die Spannung der Batterie auf LED und Widerstand aufteilt.',
  d(g, v) {
    const U = g.s('u', v.u, 0.06), r = +v.r, I = ledI(U, r), ur = I * r, ul = U - ur, o = { ref: 0.014, still: 1 }; g.wire([[52, 74], [52, 40], [286, 40], [286, 238], [52, 238], [52, 206]], I, o); g.bat(52, 140, V(v.u), { h: 96, w: 36, side: 1 }); g.res(286, 92, OHM(r), { v: 1, side: -1 }); g.led(286, 192, hell(I), RED); g.meter(168, 238, mA(I), C.i, { w: 92 });
    const k = 196 / 9, y0 = 238; g.rect(352, y0 - 9 * k, 40, 9 * k, 4, C.p); if (ul > 0.05) g.rect(352, y0 - ul * k, 40, ul * k, 3, mix(C.p, RED, 0.62), RED, 1.5); if (ur > 0.05) g.rect(352, y0 - U * k, 40, ur * k, 3, mix(C.p, C.r, 0.5), C.r, 1.5); g.val(V(ul), 400, y0 - (ul * k) / 2, RED, 'left', 0.9); if (ur > 0.4) g.val(V(ur), 400, y0 - ul * k - (ur * k) / 2, C.r, 'left', 0.9);
  },
  read: (v) => { const I = ledI(v.u, +v.r), ur = I * v.r; return I > 0 ? `Die LED nimmt ${V(v.u - ur)}, für den Widerstand bleiben ${V(ur)}. <i class="i">${V(ur)} ÷ ${OHM(+v.r)} = ${mA(I)}</i>${I > 0.0205 ? '. Das ist zu viel, über 20 mA verträgt sie nicht lange.' : '.'}` : 'Unter knapp 2 V kommt der Strom nicht über die Schwelle. Die LED bleibt dunkel, die ganze Spannung liegt an ihr.'; } },

knacht: { c: [R('h', 'Helligkeit', 0, 3, 3, (x) => `${num(10 ** x, 10 ** x < 10 ? 1 : 0)} Lux`, 0.02)], alt: 'Ein kleiner Strom teilt sich auf den Lichtsensor und die Basis eines Transistors auf. Der Transistor schaltet eine Lampe.',
  d(g, v) {
    const h = g.s('h', v.h, 0.08), N = nacht(10 ** h), o = { ref: 0.0008 }, x = 150; g.path([[24, 26], [410, 26]], C.wire, 4.5); g.path([[24, 252], [410, 252]], C.wire, 4.5); g.val('6 V', 28, 44, C.u, 'left', 0.9); g.val('0 V', 28, 236, C.ink2, 'left', 0.9);
    g.wire([[x, 26], [x, 140]], N.i, o); g.wire([[x, 140], [x, 252]], N.is, o); g.wire([[x, 140], [282, 140]], N.ib, o); g.res(x, 82, '6,8 kΩ', { v: 1, side: -1 });
    g.dot(x, 196, 23, mix('#1c2825', '#d9c58a', clamp(h / 3) * 0.75), '#c9d6d0', 1.8); g.path([[x - 13, 206], [x - 5, 188], [x + 3, 206], [x + 11, 188]], '#8a3b1c', 2.5); g.val(OHM(+N.rs.toPrecision(2)), x - 32, 196, C.r, 'right', 0.95); for (const k of [0, 1]) g.arrow(x + 58, 172 + k * 14, x + 33, 186 + k * 14, mix(C.bg, YEL, clamp(h / 3)), 2);
    g.wire([[330, 26], [330, 108]], N.lampe, { ref: 0.07 }); g.lamp(330, 64, (N.lampe / 0.098) ** 2, { r: 18 }); g.wire([[330, 108], [330, 172], [330, 252]], N.lampe, { ref: 0.07 }); g.dot(318, 140, 32, null, C.ink2, 2); g.path([[300, 122], [300, 158]], C.ink, 5); g.path([[300, 132], [330, 114]], C.ink, 2.5); g.arrow(300, 148, 328, 166, C.ink, 2.5); g.path([[282, 140], [300, 140]], C.ink, 2.5);
    g.dot(x, 140, 5, C.acc); g.val(V(N.vb, 2), 172, 122, C.u, 'left'); g.txt('Basis', 232, 158, C.ink2, 'center', { z: 0.92 }); g.val(mA(N.lampe), 356, 206, C.i, 'left', 0.92);
  },
  read: (v) => { const N = nacht(10 ** v.h); return N.lampe < 0.002 ? `Der Sensor leitet gut. An der Basis liegen nur ${V(N.vb, 2)}, sie bleibt zu. Die Lampe ist aus.` : N.lampe < 0.09 ? 'Dazwischen teilt sich der kleine Strom auf beide Wege auf. Der Transistor ist nur ein Stück offen, die Lampe glimmt.' : 'Der Sensor sperrt fast. Der kleine Strom fließt durch die Basis, der Transistor ist offen, und die Lampe leuchtet.'; } },
};
