// Bilder zu Schieberegister, H-Brücke, Bewegungsmelder, Joystick, Reedkontakt und Solarzelle
import { C, R, O, S, B, clamp, num, si, mix } from './zeichner.js';
import { solarStrom, solarPunkt } from './formeln.js';

const kette = [1, 0, 1, 0, 0, 0, 0, 0];
export const MODULE = {
schieberegister: { c: [B('eins', 'Eine 1 schieben'), B('null', 'Eine 0 schieben'), B('zeig', 'Übernehmen')], alt: 'Oben rücken Bits von Platz zu Platz, unten leuchten acht LEDs mit dem übernommenen Muster.',
  d(g, v, s) {
    s.sr ??= [...kette]; s.q ??= [0, 0, 0, 0, 0, 0, 0, 0]; s.n ??= { ...v }; s.ruck ??= 0; s.kurz ??= 0;
    for (const [k, b] of [['eins', 1], ['null', 0]]) if (v[k] !== s.n[k]) { s.n[k] = v[k]; s.sr = [b, ...s.sr.slice(0, 7)]; s.ruck = 1; s.was = b ? 'eins' : 'null'; }
    if (v.zeig !== s.n.zeig) { s.n.zeig = v.zeig; s.q = [...s.sr]; s.kurz = 1; s.was = 'zeig'; }
    s.ruck *= Math.exp(-g.dt * 9); s.kurz *= Math.exp(-g.dt * 4); const X = (i) => 76 + i * 44;
    g.txt('Schieberegister', 220, 22, C.ink2, 'center'); g.txt('Daten', 8, 40, C.u); g.arrow(10, 78, 48, 78, C.u);
    g.rect(52, 52, 356, 52, 6, C.p, C.line); g.x.save(); g.x.beginPath(); g.x.rect(53, 53, 354, 50); g.x.clip();
    s.sr.forEach((b, i) => { const x = X(i) - 44 * s.ruck; g.rect(x - 18, 60, 36, 36, 4, b ? mix(C.p, C.u, 0.85) : '#22302b'); g.val(String(b), x, 79, b ? '#231a05' : C.ink2, 'center', 1.25); }); g.x.restore();
    s.sr.forEach((b, i) => g.path([[X(i), 106], [X(i), 148]], s.kurz > 0.05 ? mix(C.line, C.ok, s.kurz) : C.line, 2));
    g.txt('Übernehmen', 220, 128, s.kurz > 0.05 ? C.ok : C.ink2, 'center');
    g.rect(52, 150, 356, 30, 6, C.p, C.line); s.q.forEach((b, i) => { g.val(String(b), X(i), 166, b ? C.u : C.ink2); g.path([[X(i), 180], [X(i), 200]], b ? C.u : C.line, 2); g.led(X(i), 226, b ? 0.95 : 0, '#ff5147'); g.val('Q' + 'ABCDEFGH'[i], X(i), 260, C.ink2, 'center', 0.9); });
  },
  read: (v, s) => (!s.was ? 'Oben wartet schon ein Muster. Schieb Bits nach oder drück auf Übernehmen.' : s.was === 'zeig' ? 'Alle acht Ausgänge haben das Muster im selben Augenblick übernommen.' : `Alle Bits sind einen Platz weitergerückt, vorne kam eine <b>${s.was === 'eins' ? 1 : 0}</b> dazu. Die LEDs merken davon noch nichts.`) },

hbruecke: { c: [O('m', 'Motor', [['vor', 'vorwärts'], ['rueck', 'rückwärts'], ['brems', 'bremsen'], ['aus', 'auslaufen']])], alt: 'Vier Schalter rund um einen Motor. Je nachdem, welche geschlossen sind, fließt der Strom in die eine oder andere Richtung.',
  d(g, v, s) {
    s.w ??= 0; s.a ??= 0; const [lo, ro, lu, ru] = { vor: [1, 0, 0, 1], rueck: [0, 1, 1, 0], brems: [0, 0, 1, 1], aus: [0, 0, 0, 0] }[v.m], zu = v.m !== 'aus', U = v.m === 'vor' ? 1 : v.m === 'rueck' ? -1 : 0;
    const I = zu ? (U - s.w * 0.85) * 1.6 : 0; s.w += (I * 1.5 - s.w * 0.22) * g.dt; s.a += s.w * 9 * g.dt; s.I = I;
    const L = 120, Rr = 320, M = 140, an = (x) => (x ? Math.abs(I) : 0), dir = Math.sign(I) || 1, p = (x) => (x ? I : 0);
    g.path([[60, 34], [380, 34]], C.bad, 4); g.path([[60, 246], [380, 246]], C.ink2, 4); g.val('Plus', 34, 34, C.bad); g.val('GND', 34, 246, C.ink2); void an; void dir;
    g.wire([[L, 34], [L, 66]], p(lo), { ref: 1 }); g.wire([[L, 100], [L, M]], p(lo), { ref: 1 }); g.wire([[Rr, 34], [Rr, 66]], -p(ro), { ref: 1 }); g.wire([[Rr, 100], [Rr, M]], -p(ro), { ref: 1 });
    g.wire([[L, M], [L, 180]], v.m === 'rueck' ? -I : v.m === 'brems' ? -I : 0, { ref: 1 }); g.wire([[L, 214], [L, 246]], v.m === 'rueck' ? -I : v.m === 'brems' ? -I : 0, { ref: 1 }); g.wire([[Rr, M], [Rr, 180]], v.m === 'vor' || v.m === 'brems' ? I : 0, { ref: 1 }); g.wire([[Rr, 214], [Rr, 246]], v.m === 'vor' || v.m === 'brems' ? I : 0, { ref: 1 });
    g.wire([[L, M], [184, M]], I, { ref: 1 }); g.wire([[256, M], [Rr, M]], I, { ref: 1 });
    const sch = (x, y, on, key) => { const a = g.s(key, on ? 0 : 0.55, 0.05); g.dot(x, y, 4, C.ink).dot(x, y + 34, 4, C.ink); g.path([[x, y + 34], [x + Math.sin(a) * 34, y + 34 - Math.cos(a) * 34]], on ? C.ok : C.ink, 4); }; sch(L, 66, lo, 'a'); sch(Rr, 66, ro, 'b'); sch(L, 180, lu, 'c'); sch(Rr, 180, ru, 'd');
    g.dot(220, M, 36, C.p, '#8ba197', 2.5); for (let k = 0; k < 3; k++) { const a = s.a + (k * Math.PI * 2) / 3; g.path([[220, M], [220 + Math.cos(a) * 28, M + Math.sin(a) * 28]], C.acc, 7); } g.dot(220, M, 6, C.ink);
    if (Math.abs(s.w) > 0.06) { const r = s.w > 0; g.arrow(r ? 196 : 244, 92, r ? 244 : 196, 92, C.acc, 3); }
  },
  read: (v, s) => ({ vor: 'Links oben und rechts unten sind geschlossen. Der Strom läuft von links nach rechts durch den Motor.', rueck: 'Jetzt sind die anderen beiden geschlossen. Der Strom läuft <b>andersherum</b> und der Motor dreht zurück.', brems: Math.abs(s.w) > 0.06 ? 'Beide Anschlüsse liegen an GND. Der Motor wird zum Generator und bremst sich mit seinem eigenen Strom.' : 'Beide Anschlüsse liegen an GND. Der Motor steht.', aus: Math.abs(s.w) > 0.06 ? 'Alles ist offen. Der Motor läuft von selbst langsam aus.' : 'Alles ist offen, es fließt kein Strom.' })[v.m] },

bewegungsmelder: { c: [S('geht', 'Jemand geht herum', true)], alt: 'Eine Person geht durch die Felder des Bewegungsmelders, der Ausgang schaltet ein.',
  d(g, v, s) {
    s.p ??= 0; s.t ??= -9; s.x ??= 300; if (v.geht) { s.p += g.dt * 0.9; s.t = g.t; } const x = (s.x = 232 + Math.sin(s.p) * 112), hoch = g.t - s.t < 3; s.hoch = hoch; g.rec('b', hoch ? 1 : 0, 8); const q = g.x, X0 = 66, Y0 = 92;
    q.save(); q.beginPath(); q.rect(0, 0, 440, 162); q.clip();
    for (let k = 0; k < 7; k++) { const a = -0.42 + k * 0.12, L = 380; q.save(); q.beginPath(); q.moveTo(X0, Y0); q.lineTo(X0 + L * Math.cos(a), Y0 + L * Math.sin(a)); q.lineTo(X0 + L * Math.cos(a + 0.12), Y0 + L * Math.sin(a + 0.12)); q.closePath(); q.fillStyle = k % 2 ? 'rgba(240,138,75,.16)' : 'rgba(111,211,255,.10)'; q.fill(); q.restore(); } q.restore();
    g.rect(24, 60, 26, 64, 4, '#2c7a4d'); q.save(); q.beginPath(); q.arc(50, Y0, 24, -Math.PI / 2, Math.PI / 2); q.closePath(); q.fillStyle = '#eef1ec'; q.fill(); q.restore();
    const y = 92 + Math.cos(s.p * 2) * 6, b = v.geht ? Math.sin(s.p * 9) * 7 : 0; g.glow(x, y, 60, '#ff8a4a', 0.6); g.dot(x, y - 30, 11, '#f0a070'); g.path([[x, y - 18], [x, y + 14]], '#f0a070', 13); g.path([[x, y + 14], [x - 7 - b, y + 42]], '#f0a070', 7); g.path([[x, y + 14], [x + 7 + b, y + 42]], '#f0a070', 7);
    g.txt('Ausgang', 24, 184, C.ink2); g.frame(24, 196, 392, 60, { mid: false }); g.trace('b', 30, 206, 380, 40, 0, 1, hoch ? C.ok : C.ink2, 8); g.meter(382, 178, hoch ? '3,3 V' : '0 V', hoch ? C.ok : C.ink2, { w: 68 });
  },
  read: (v, s) => (v.geht ? 'Der warme Körper wandert von Feld zu Feld. Der Unterschied verrät ihn, der Ausgang geht auf <b>3,3 V</b>.' : s.hoch ? 'Die Person steht still. Der Ausgang bleibt noch kurz an.' : 'Wer ganz still steht, wird übersehen. Obwohl die Person noch da ist, liegt der Ausgang auf <b>0 V</b>.') },

joystick: { c: [R('x', 'Links und rechts', -100, 100, 35, (x) => `${num(x, 0)} %`, 1), R('y', 'Oben und unten', -100, 100, -20, (x) => `${num(x, 0)} %`, 1)], alt: 'Joystick von oben, daneben die zwei Schleifbahnen und die Zahlen, die der Arduino liest.',
  d(g, v) {
    const x = v.x / 100, y = v.y / 100, cx = 112, cy = 132; g.rect(28, 48, 168, 168, 10, C.p, C.line); g.path([[cx, 58], [cx, 206]], C.line, 1.5); g.path([[38, cy], [186, cy]], C.line, 1.5); g.dot(cx, cy, 60, '#0b100f', C.line, 1.5); g.rect(cx - 9, cy - 9, 18, 18, 2, null, C.ok, 1.5);
    g.path([[cx, cy], [cx + x * 48, cy + y * 48]], '#5d7169', 12); g.dot(cx + x * 48, cy + y * 48, 30, '#39443f', '#8ba197', 2); g.dot(cx + x * 48 - 8, cy + y * 48 - 9, 8, 'rgba(255,255,255,.14)');
    const bahn = (yy, f, name, c) => { g.txt(name, 232, yy - 32, c); g.rect(232, yy - 8, 184, 16, 3, '#3a2434'); g.rect(232, yy - 8, 184 * f, 16, 3, C.r); g.path([[232 + 184 * f, yy - 22], [232 + 184 * f, yy + 12]], C.ok, 4); g.txt('GND', 232, yy + 24); g.txt('5 V', 416, yy + 24, C.ink2, 'right'); g.val(`${num(5 * f, 2)} V`, 416, yy - 32, C.ok, 'right'); };
    bahn(94, (x + 1) / 2, 'X', C.ink); bahn(194, (y + 1) / 2, 'Y', C.ink); const l = (f) => Math.min(1023, Math.floor(((f + 1) / 2) * 1024)); g.val(`${l(x)} | ${l(y)}`, cx, 244, C.u, 'center', 1.15);
  },
  read: (v) => { const l = (f) => Math.min(1023, Math.floor(((f / 100 + 1) / 2) * 1024)); return Math.hypot(v.x, v.y) < 8 ? 'In der Ruhelage kommt <b>ungefähr</b> 512 heraus. Bei einem echten Joystick nie ganz genau.' : `Der Arduino liest <b>${l(v.x)}</b> für X und <b>${l(v.y)}</b> für Y.`; } },

reed: { c: [R('d', 'Abstand des Magneten', 2, 40, 30, (x) => `${num(x, 0)} mm`, 1)], alt: 'Ein Magnet nähert sich einem Glasrohr, darin berühren sich zwei Metallzungen.',
  d(g, v, s) {
    s.zu ??= false; if (v.d <= 12) s.zu = true; else if (v.d >= 17) s.zu = false; const k = g.s('k', s.zu ? 1 : clamp((30 - v.d) / 60), 0.03), I = s.zu ? 1 : 0, y = 150, my = y - 44 - v.d * 1.9;
    g.rect(150, my - 13, 70, 26, 3, '#c0392b').rect(220, my - 13, 70, 26, 3, '#2f62b8'); g.val('N', 185, my, '#fff'); g.val('S', 255, my, '#fff'); g.x.save(); g.x.globalAlpha = clamp(1.15 - v.d / 34, 0.08, 1); for (let i = 1; i < 4; i++) { const h = 20 + i * 18, q = g.x; q.beginPath(); q.moveTo(152, my + 6); q.bezierCurveTo(130 - i * 9, my + h, 310 + i * 9, my + h, 288, my + 6); q.strokeStyle = C.acc; q.lineWidth = 1.6; q.stroke(); } g.x.restore();
    g.wire([[20, 236], [20, y], [112, y]], I, { ref: 1.1 }); g.wire([[328, y], [420, y], [420, 236], [238, 236]], I, { ref: 1.1 }); g.wire([[202, 236], [20, 236]], I, { ref: 1.1 });
    g.rect(108, y - 24, 224, 48, 22, 'rgba(200,225,218,.10)', '#8fa79d', 2); g.path([[108, y + 5], [246, y + 5]], '#c5d0cb', 6); g.x.save(); g.x.beginPath(); g.x.moveTo(332, y - 9); g.x.quadraticCurveTo(262, y - 9, 196, y - 17 + 16.5 * k); g.x.strokeStyle = '#c5d0cb'; g.x.lineWidth = 6; g.x.stroke(); g.x.restore(); g.lamp(220, 236, I * 0.95, { r: 17 });
  },
  read: (v, s) => (s.zu ? 'Der Magnet zieht die beiden Zungen zusammen. Der Stromkreis ist <b>geschlossen</b>.' : v.d < 20 ? 'Die Zungen ziehen sich schon an, aber ihre Federkraft hält sie noch auseinander.' : 'Kein Magnet in der Nähe. Die Zungen federn auseinander, es fließt kein Strom.') },

solar: { c: [R('g', 'Sonnenlicht', 0, 1000, 800, (x) => `${num(x, 0)} W/m²`, 20), R('r', 'Widerstand daran', 10, 200, 40, (x) => `${num(x, 0)} Ω`, 1)], alt: 'Kennlinie eines Solarmoduls mit dem Punkt, an dem es gerade arbeitet.',
  d(g, v) {
    const [u, i] = solarPunkt(v.g, v.r), x0 = 178, y0 = 226, X = (a) => x0 + (a / 8) * 240, Y = (a) => y0 - (a / 0.2) * 170; g.glow(70, 44, 74, '#ffd98a', v.g / 1000); g.dot(70, 44, 17, mix('#3b4d46', '#ffd98a', clamp(v.g / 700)));
    for (let k = 0; k < 3; k++) { const x = 46 + k * 26; if (v.g > 30) g.arrow(x + 4, 76, x - 6, 108, mix(C.line, '#ffd98a', v.g / 1000), 2); } g.rect(20, 118, 108, 60, 4, '#1c3a72', '#8ba197', 2); for (let k = 1; k < 6; k++) g.path([[20 + k * 18, 119], [20 + k * 18, 177]], '#8ea6cc', 1); g.path([[21, 148], [127, 148]], '#8ea6cc', 1);
    const ref = 0.12; g.wire([[52, 178], [52, 246], [62, 246]], i, { ref }); g.wire([[108, 246], [118, 246], [118, 178]], i, { ref }); g.res(85, 246, '');
    g.path([[x0, 44], [x0, y0], [424, y0]], C.line, 1.8); g.txt('Strom', x0 + 6, 38, C.i); g.txt('Spannung', 424, 246, C.u, 'right'); g.path(Array.from({ length: 81 }, (_, k) => [k / 10, solarStrom(k / 10, v.g)]).filter((p) => p[1] >= -0.001).map(([a, b]) => [X(a), Y(b)]), C.ink, 2.6);
    g.rect(X(0), Y(i), X(u) - X(0), Y(0) - Y(i), 0, 'rgba(240,138,75,.18)'); g.dot(X(u), Y(i), 6, C.acc); g.val(si(u * i, 'W'), Math.max(X(u / 2), x0 + 34), Math.min(y0 - 14, Y(i / 2)), C.acc); g.val(si(i, 'A'), x0 + 60, 38, C.i, 'left'); g.val(`${num(u, 2)} V`, 330, 246, C.u, 'right');
  },
  read: (v) => { const [u, i] = solarPunkt(v.g, v.r); return v.g < 1 ? 'Im Dunkeln liefert das Modul nichts.' : `Es liefert <b>${si(i, 'A')}</b> bei <b>${num(u, 2)} V</b>. ${u > 6.4 ? 'Der Widerstand ist groß, das Modul könnte mehr leisten.' : u < 4.5 ? 'Mehr Strom schafft es bei diesem Licht nicht, deshalb bricht die Spannung ein.' : 'Das ist nahe am besten Punkt.'}`; } },
};
