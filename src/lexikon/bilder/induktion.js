// Magnet und Spule. Der Stabmagnet zählt als zwei Pole, der Fluss wird über alle Windungen gemittelt.
import { C, O, S, clamp } from './zeichner.js';
const LEN = 84, RAD = 48, LOOPS = Array.from({ length: 9 }, (_, k) => -44 + k * 11);
const f = (z) => z / Math.hypot(z, RAD), df = (z) => (RAD * RAD) / Math.hypot(z, RAD) ** 3;
// Fluss durch die Spule, wenn die Mitte des Magneten um x neben der Mitte der Spule liegt, und seine Änderung je Wegstück
export const fluss = (x) => LOOPS.reduce((a, p) => a + (f(p - x + LEN / 2) - f(p - x - LEN / 2)) / 2, 0) / LOOPS.length;
const dfluss = (x) => LOOPS.reduce((a, p) => a - (df(p - x + LEN / 2) - df(p - x - LEN / 2)) / 2, 0) / LOOPS.length;
const MAX = fluss(0);
// Weg des Magneten: Ausschlag a, Tempo v, Drehung w, Maßstab der Anzeige k
export const WEG = { a: 165, v: 1.5, w: 2, k: 0.0014 };
// U = −N · dΦ/dt. m = 's': Magnet bei x mit Tempo vel. m = 'd': Magnet um den Winkel x gedreht, Drehtempo vel
export const spannung = (m, x, n, vel) => (m === 'd' ? MAX * Math.sin(x) * vel : -dfluss(x) * vel) * n * WEG.k;

export const induktion = { c: [O('m', 'Der Magnet', [['s', 'geht durch die Spule'], ['d', 'dreht sich']]), O('n', 'Windungen', [[100, '100'], [200, '200'], [400, '400']], 200), S('auto', 'Bewegt sich von selbst', true), S('w', 'Magnet umdrehen')], drag: true, alt: 'Ein Magnet bewegt oder dreht sich in einer Spule, ein Messgerät schlägt aus. Eine Kurve zeigt Feld und Spannung.',
  d(g, v, s) {
    const cx = 220, cy = 92, q = g.x, pol = v.w ? -1 : 1, turn = v.m === 'd'; s.x ??= -WEG.a; s.a ??= 0; if (s.m !== v.m) { s.m = v.m; g.hist = {}; }
    let vel = 0; const down = g.p?.down; if (down) v.auto = false;
    if (g.dt) {
      const k = Math.min(1, g.dt * 16);
      if (turn) { const a0 = s.a; if (down) { const to = Math.atan2(g.p.y - cy, g.p.x - cx), d = ((((to - s.a) % 6.28319) + 9.42478) % 6.28319) - 3.14159; s.a += d * k; } else if (v.auto) s.a += WEG.w * g.dt; vel = (s.a - a0) / g.dt; s.a %= 6.283185307179586; }
      else if (down) { const x0 = s.x; s.x += (clamp(g.p.x - cx, -175, 175) - s.x) * k; vel = (s.x - x0) / g.dt; s.ph = null; }
      else if (v.auto) { s.ph ??= Math.acos(clamp(-s.x / WEG.a, -1, 1)); s.ph += WEG.v * g.dt; s.x = -Math.cos(s.ph) * WEG.a; vel = Math.sin(s.ph) * WEG.a * WEG.v; }
    }
    const pos = turn ? s.a : s.x, U = g.s('e', pol * spannung(v.m, pos, v.n, vel), v.auto ? 1e-6 : 0.03), flux = (pol * (turn ? MAX * Math.cos(s.a) : fluss(s.x))) / MAX; g.rec('e', U, 5); g.rec('f', flux, 5);
    LOOPS.forEach((x) => { q.beginPath(); q.ellipse(cx + x, cy, 9, RAD, 0, -Math.PI / 2, Math.PI / 2, true); q.strokeStyle = '#7a4422'; q.lineWidth = 5; q.stroke(); });
    q.save(); q.translate(turn ? cx : cx + s.x, cy); if (turn) q.rotate(s.a); q.save(); q.globalAlpha = 0.5;
    for (const k of [1, 2, 3]) for (const sg of [-1, 1]) { q.beginPath(); q.moveTo(-40, sg * 3 * k); q.bezierCurveTo(-62 - 26 * k, sg * 26 * k, 62 + 26 * k, sg * 26 * k, 40, sg * 3 * k); q.strokeStyle = '#7fdca8'; q.lineWidth = 1.4; q.stroke(); } q.restore();
    const n = pol > 0; g.rect(-LEN / 2, -15, LEN / 2, 30, 3, n ? '#2f8f5a' : '#c0392b').rect(0, -15, LEN / 2, 30, 3, n ? '#c0392b' : '#2f8f5a');
    for (const [x, t] of [[-21, n ? 'S' : 'N'], [21, n ? 'N' : 'S']]) { q.save(); q.translate(x, 0); if (turn) q.rotate(-s.a); q.font = `650 ${g.fs * 1.25}px 'Schibsted Grotesk Variable', sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.fillText(t, 0, 1); q.restore(); } q.restore();
    // vordere Hälfte der Windungen, darauf der Strom. Sein Feld wirkt der Änderung entgegen (Lenz)
    s.c = ((((s.c || 0) + clamp(U, -1.5, 1.5) * 2.6 * (g.dt || 0)) % 0.785) + 0.785) % 0.785;
    LOOPS.forEach((x) => { q.beginPath(); q.ellipse(cx + x, cy, 9, RAD, 0, -Math.PI / 2, Math.PI / 2); q.strokeStyle = C.cu; q.lineWidth = 5; q.stroke(); if (Math.abs(U) > 0.02) for (let a = s.c - Math.PI / 2; a < Math.PI / 2; a += 0.785) g.dot(cx + x + 9 * Math.cos(a), cy + RAD * Math.sin(a), 1.6 + Math.min(1, Math.abs(U)), C.i); });
    g.wire([[176, 140], [176, 176], [96, 176], [96, 200]], -U, { ref: 0.8 }); g.wire([[96, 200], [96, 262], [264, 262], [264, 140]], -U, { ref: 0.8 });
    g.dot(96, 218, 31, '#e8eeea', '#6f837b', 3); const an = -Math.PI / 2 + clamp(U, -1.25, 1.25) * 0.95; q.beginPath(); q.arc(96, 230, 27, -Math.PI * 0.87, -Math.PI * 0.13); q.strokeStyle = '#4b5a54'; q.lineWidth = 1.5; q.stroke(); g.path([[96, 230], [96 + Math.cos(an) * 25, 230 + Math.sin(an) * 25]], '#b3261e', 2.4); g.dot(96, 230, 3, '#16211d');
    g.frame(284, 178, 146, 86); g.trace('f', 284, 182, 146, 78, -1.25, 1.25, '#4f9a74', 5); g.trace('e', 284, 182, 146, 78, -1.25, 1.25, C.u, 5); g.txt('Feld', 286, 164, C.ok); g.txt('Spannung', 428, 164, C.u, 'right'); s.U = U;
  },
  read: (v, s) => (!v.auto ? (Math.abs(s.U || 0) < 0.03 ? 'Der Magnet ruht. Keine Änderung, keine Spannung.' : 'Das Feld in der Spule ändert sich, dadurch entsteht Spannung. Schneller und mit mehr Windungen wird sie größer.') : v.m === 'd' ? 'Der Magnet dreht sich gleichmäßig. Das Feld in der Spule wächst und schrumpft dabei wie eine Welle, deshalb ist die Spannung eine <b>Sinuskurve</b>. So arbeitet ein Generator.' : 'Die Spannung zeigt, wie schnell sich das Feld in der Spule ändert. Hinein gibt es einen Ausschlag, hinaus einen in die andere Richtung. Genau in der Mitte ist das Feld am stärksten, ändert sich aber kurz nicht: <b>Spannung null</b>.') };
