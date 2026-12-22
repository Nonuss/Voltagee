import { C, R, O, S, T, clamp, num, si, mix, W, H } from './zeichner.js';
const TAU = Math.PI * 2, V = (x) => `${num(x, 1)} V`;
// einfacher Kreis: Batterie links, Verbraucher rechts
const LOOP = [[70, 60], [370, 60], [370, 220], [70, 220], [70, 60]];

export const GRUND = {
ladung: { c: [R('u', 'Spannung am Draht', 0, 10, 0, (x) => (x ? `${num(x, 1)} (vergrößert)` : 'keine'), 1)], alt: 'Elektronen bewegen sich zwischen den Atomen eines Kupferdrahts.',
  d(g, v, s) {
    if (!s.e) s.e = Array.from({ length: 34 }, () => ({ x: Math.random() * W, y: 62 + Math.random() * 156, a: Math.random() * TAU }));
    g.rect(-10, 48, W + 20, 184, 0, '#2b1a10'); g.path([[0, 48], [W, 48]], C.cu, 3); g.path([[0, 232], [W, 232]], C.cu, 3);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) { const x = 24 + k * 44 + (r % 2) * 22, y = 72 + r * 45 + Math.sin(g.t * 9 + k * 3 + r) * 1.2; g.dot(x, y, 13, '#7a4422', '#c9743a'); g.val('+', x, y, '#ffd9bd'); }
    for (const e of s.e) { if (g.dt) { e.a += (Math.random() - 0.5) * 1.6; e.x += (Math.cos(e.a) * 62 + v.u * 7) * g.dt; e.y += Math.sin(e.a) * 62 * g.dt; if (e.y < 58) { e.y = 58; e.a = -e.a; } if (e.y > 222) { e.y = 222; e.a = -e.a; } e.x = (e.x + W) % W; } g.glow(e.x, e.y, 11, C.i, 0.5); g.dot(e.x, e.y, 5, C.i); g.path([[e.x - 2.4, e.y], [e.x + 2.4, e.y]], C.bg, 1.4); }
    g.txt('Kupferdraht, stark vergrößert', W / 2, 24, C.ink2, 'center'); if (v.u) { g.txt('−', 12, 256, C.i, 'left', { b: 1, z: 1.4 }); g.txt('+', W - 12, 256, C.bad, 'right', { b: 1, z: 1.4 }); g.arrow(150, 256, 290, 256, C.i); }
  }, read: (v) => (v.u ? 'Alle Elektronen driften langsam zum Pluspol. Ihr Zappeln bleibt.' : 'Die Elektronen zappeln in alle Richtungen. Im Mittel kommt keines vom Fleck, also fließt kein Strom.') },

spannung: { c: [R('u', 'Spannung', 0, 12, 6, V, 0.5)], alt: 'Wasserturm neben einem Stromkreis: je höher, desto kräftiger der Strahl und desto heller die Lampe.',
  d(g, v) {
    const h = g.s('h', 20 + v.u * 9), y0 = 236, top = y0 - h; g.path([[0, y0], [210, y0]], C.line, 2);
    for (const x of [44, 92]) g.path([[x, top], [x, y0]], '#6f837b', 4); g.rect(30, top - 40, 76, 42, 5, '#22302b', '#8ba197', 2); g.rect(34, top - 28, 68, 27, 3, '#2f86b8'); g.path([[68, top], [68, y0 - 12], [128, y0 - 12]], '#8ba197', 9); g.path([[68, top], [68, y0 - 12], [128, y0 - 12]], '#2f86b8', 5);
    const sp = Math.sqrt(v.u / 12); for (let i = 0; i < 26; i++) { const f = ((i / 26 + g.t * (0.7 + sp * 0.5)) % 1), x = 132 + f * 78 * sp, y = y0 - 12 + 10 * f * f; if (sp > 0.05) g.dot(x, y, 3.4 - f * 1.6, '#6fc3f0'); }
    g.path([[14, y0], [14, top - 26]], C.u, 1.5); g.path([[9, top - 26], [19, top - 26]], C.u, 1.5); g.txt('Höhe', 20, top - 52 < 12 ? 12 : top - 52, C.u);
    const I = v.u / 12; g.wire([[262, 92], [262, 60], [398, 60], [398, 222], [262, 222], [262, 188]], I, { ref: 0.6 }); g.bat(262, 140, '', { h: 82, w: 34 }); g.val(V(v.u), 288, 140, C.u, 'left', 1.15); g.lamp(398, 140, I ** 1.6, { r: 18 }); g.txt('Wasser', 170, 262, C.ink2, 'center'); g.txt('Strom', 330, 262, C.ink2, 'center');
  }, read: (v) => (v.u < 0.5 ? 'Keine Höhe, kein Druck. Ohne Spannung fließt nichts.' : `Jedes Coulomb Ladung bringt <b>${num(v.u, 1)} Joule</b> mit und gibt sie in der Lampe ab.`) },

strom: { c: [R('i', 'Strom', 0, 100, 15, (x) => `${num(x, 0)} mA`, 5), O('e', 'Zeigen', [['e', 'Elektronen'], ['t', 'Technische Richtung']])], alt: 'Elektronen laufen durch eine Messstelle im Draht.',
  d(g, v) {
    const el = v.e === 'e', I = v.i / 100; g.rect(-10, 84, W + 20, 84, 0, '#2b1a10'); g.path([[0, 84], [W, 84]], C.cu, 3); g.path([[0, 168], [W, 168]], C.cu, 3);
    for (let r = 0; r < 4; r++) { const off = ((g.ph[r] = ((g.ph[r] || r * 13) + (el ? 1 : -1) * I * 130 * g.dt + 9000) % 32)); for (let x = off - 32; x < W + 32; x += 32) { const y = 98 + r * 19 + Math.sin(x * 0.3 + r * 2) * 3; g.glow(x, y, 10, el ? C.i : C.u, 0.45); g.dot(x, y, 4.6, el ? C.i : C.u); g.path([[x - 2, y], [x + 2, y]], C.bg, 1.3); if (!el) g.path([[x, y - 2], [x, y + 2]], C.bg, 1.3); } }
    g.path([[220, 66], [220, 186]], '#fff', 2); g.x.save(); g.x.globalAlpha = 0.12; g.rect(212, 70, 16, 112, 2, '#fff'); g.x.restore(); g.txt('hier wird gezählt', 220, 52, C.ink, 'center'); if (v.i) el ? g.arrow(60, 212, 380, 212, C.i) : g.arrow(380, 212, 60, 212, C.u); g.txt(el ? '−' : '−', 40, 212, C.i, 'center', { b: 1, z: 1.4 }); g.txt('+', 400, 212, C.bad, 'center', { b: 1, z: 1.4 }); g.txt(el ? 'Elektronen wandern von Minus nach Plus' : 'Technische Stromrichtung: von Plus nach Minus', 220, 244, C.ink2, 'center');
  }, read: (v) => `Bei <b>${num(v.i, 0)} mA</b> kommen je Sekunde rund <b>${num(v.i * 6.24, 0)} Billiarden</b> Elektronen vorbei. Im Bild siehst du nur eine winzige Auswahl.` },

ohm: { c: [R('u', 'Spannung', 0, 12, 5, V, 0.5), R('r', 'Widerstand', 50, 1000, 220, (x) => `${num(x, 0)} Ω`, 10)], alt: 'Stromkreis mit Batterie, Widerstand und Strommesser.',
  d(g, v) { const I = v.u / v.r; g.wire(LOOP, I, { ref: 0.03 }); g.bat(70, 140, V(v.u), { h: 74, w: 34, side: 1 }); const w = 26 + (v.r / 1000) * 90; g.rect(220 - w / 2, 48, w, 24, 3, '#2a1f28', C.r, 2); g.val(`${num(v.r, 0)} Ω`, 220, 92, C.r); g.meter(370, 140, si(I, 'A'), C.i, { w: 88 }); g.val(`${num(v.u, 1)} V`, 135, 252, C.u); g.val('÷', 188, 252, C.ink2); g.val(`${num(v.r, 0)} Ω`, 236, 252, C.r); g.val('=', 290, 252, C.ink2); g.val(si(I, 'A'), 345, 252, C.i); },
  read: (v) => `<i class="i">I</i> = <i class="u">U</i> ÷ <i class="r">R</i> = <b>${si(v.u / v.r, 'A')}</b>` },

leistung: { c: [R('u', 'Spannung', 0, 12, 9, V, 0.5), O('l', 'Lampe', [[60, '60 Ω'], [30, '30 Ω'], [15, '15 Ω']])], alt: 'Eine Lampe wird mit steigender Leistung heller. Eine Fläche zeigt Spannung mal Strom.',
  d(g, v) { const I = v.u / v.l, P = v.u * I, b = clamp(P / 7); g.wire([[56, 108], [56, 60], [210, 60], [210, 220], [56, 220], [56, 172]], I, { ref: 0.35 }); g.bat(56, 140, '', { h: 74, w: 34 }); g.lamp(210, 140, b ** 0.7, { r: 24 });
    const x = 278, y = 222, w = g.s('w', (v.u / 12) * 140), h = g.s('hh', (I / 0.8) * 160); g.path([[x, 50], [x, y], [430, y]], C.line, 1.5); g.x.save(); g.x.globalAlpha = 0.85; g.rect(x, y - h, w, h, 0, mix('#5a2c14', C.acc, b)); g.x.restore(); g.txt('Spannung', 354, 240, C.u, 'center'); g.txt('Strom', x + 6, 40, C.i); if (w > 40 && h > 24) g.val(`${num(P, 2)} W`, x + w / 2, y - h / 2, '#fff', 'center', 1.05); g.txt('Die Fläche ist die Leistung', 350, 262, C.ink2, 'center'); },
  read: (v) => `<i>P</i> = <i class="u">U</i> · <i class="i">I</i> = ${V(v.u)} · ${si(v.u / v.l, 'A')} = <b>${num((v.u * v.u) / v.l, 2)} W</b>. In einer Stunde sind das ${num((v.u * v.u) / v.l * 3.6, 1)} kJ.` },

stromkreis: { c: [S('on', 'Schalter geschlossen', true)], alt: 'Stromkreis mit Schalter. Beim Öffnen stehen alle Ladungen gleichzeitig.',
  d(g, v) { const I = g.s('I', v.on ? 1 : 0, 0.02); g.wire(LOOP, I > 0.02 ? I : 0, { still: 1 }); g.bat(70, 140, '', { h: 78, w: 36 }); g.sw(220, 60, v.on); g.lamp(370, 140, g.s('b', v.on ? 0.9 : 0, 0.07), { r: 22 }); g.txt('Quelle', 98, 140); g.txt('Verbraucher', 338, 140, C.ink2, 'right'); g.txt('Hinweg', 128, 40, C.ink2, 'center'); g.txt('Rückweg', 220, 244, C.ink2, 'center'); },
  read: (v) => (v.on ? 'Der Kreis ist geschlossen. Der Strom ist überall gleich groß.' : 'Eine einzige Lücke genügt. Alle Ladungen bleiben gleichzeitig stehen, auch hinter der Lampe.') },

gnd: { c: [O('g', 'GND liegt', [['0', 'unten'], ['1', 'in der Mitte'], ['2', 'oben']])], alt: 'Zwei Batterien übereinander. Je nach Bezugspunkt ändern sich die angezeigten Spannungen.',
  d(g, v) { const ref = +v.g * 9; g.path([[130, 40], [130, 240]], C.wire, 4); g.bat(130, 92, '9 V', { h: 58 }); g.bat(130, 188, '9 V', { h: 58 }); [[240, 0], [140, 9], [40, 18]].forEach(([y, a], i) => { const x = a - ref, c = x === 0 ? C.ok : C.u; g.path([[130, y], [250, y]], C.wire, 4); g.dot(130, y, 5, C.ink); g.meter(300, y, `${x > 0 ? '+' : ''}${num(x)} V`, c, { w: 84 }); if (+v.g === i) { const q = 386; g.path([[342, y], [q, y]], C.ok, 3); [12, 7, 3].forEach((w, k) => g.path([[q - 0 + k * 6, y - w], [q + k * 6, y + w]], C.ok, 3)); g.txt('GND', q + 6, y - 24 < 14 ? y + 26 : y - 24, C.ok, 'center', { b: 1 }); } }); },
  read: (v) => ({ 0: 'Der unterste Punkt heißt 0 V. Oben liest du +18 V.', 1: 'Jetzt ist die Mitte 0 V. Unten steht −9 V, oben +9 V. An den Batterien hat sich nichts geändert.', 2: 'Auch das geht: Oben ist 0 V, alles andere ist negativ. Die Unterschiede bleiben gleich.' })[v.g] },

kurzschluss: { c: [S('k', 'Draht quer darüber')], alt: 'Ein Draht überbrückt die Lampe, der Strom steigt stark an.',
  d(g, v) { const Ri = 1.7, RL = 60, Rk = 0.05, Rp = v.k ? (RL * Rk) / (RL + Rk) : RL, I = 9 / (Ri + Rp), U = I * Rp, h = g.s('h', v.k ? 1 : 0, 0.8); g.wire([[222, 60], [370, 60], [370, 220], [222, 220]], U / RL, { ref: 0.15 }); g.wire([[222, 220], [70, 220], [70, 60], [222, 60]], v.k ? 2 : 0.98, { hot: h * 0.9 }); if (v.k) g.wire([[222, 60], [222, 220]], 2, { hot: h }); else { g.path([[222, 60], [262, 110]], C.wire, 4.5); } g.bat(70, 140, '9 V', { h: 74, w: 34 }); g.glow(70, 140, 70, '#ff5a2a', h * 0.6); g.lamp(370, 140, (U / 8.75) ** 1.6 * 0.95, { r: 20 }); g.meter(146, 60, si(I, 'A'), v.k ? C.bad : C.i, { w: 80 }); g.meter(370, 220, si(U / RL, 'A'), C.i, { w: 82 }); if (h > 0.5) for (let i = 0; i < 4; i++) { const f = (g.t * 0.45 + i / 4) % 1; g.x.save(); g.x.globalAlpha = (1 - f) * 0.4 * h; g.dot(70 + Math.sin(f * 6 + i) * 8, 94 - f * 70, 6 + f * 12, '#9aa8a2'); g.x.restore(); } },
  read: (v) => (v.k ? 'Der Draht hat fast keinen Widerstand. Durch die Batterie fließen <b>rund 5,1 A</b>, die Lampe ist dunkel und alles wird heiß.' : 'Der Strom muss durch die Lampe. Sie begrenzt ihn auf rund 0,15 A.') },

sicherheit: { c: [O('q', 'Quelle', [['9', '9V-Block'], ['24', 'Labornetzgerät 24 V'], ['230', 'Steckdose 230 V']])], alt: 'Skala mit der Wirkung des Stroms auf den Körper.',
  d(g, v) { const ma = { 9: 0.18, 24: 0.6, 230: 150 }[v.q], X = (m) => 34 + ((Math.log10(m) + 2) / 5) * 372, y = 150; const z = [[0.01, 0.5, '#2f6b4b', 'nicht spürbar'], [0.5, 10, '#8a7421', 'Kribbeln, Schmerz'], [10, 30, '#a5551f', 'Krampf'], [30, 1000, '#a62a22', 'Lebensgefahr']]; z.forEach(([a, b, c]) => g.rect(X(a), y, X(b) - X(a), 36, 0, c)); [0.01, 0.1, 1, 10, 100, 1000].forEach((m) => { g.path([[X(m), y + 36], [X(m), y + 42]], C.ink2, 1.5); g.val(num(m, 2), X(m), y + 54, C.ink2, m === 1000 ? 'center' : 'center', 0.85); }); g.txt('Strom durch den Körper in mA', 220, y + 78, C.ink2, 'center');
    const x = g.s('x', X(ma), 0.2), zz = z.find(([a, b]) => ma >= a && ma < b); g.path([[x, y - 34], [x, y + 36]], '#fff', 3); g.path([[x, y - 2], [x - 7, y - 14], [x + 7, y - 14]], null, 0, 1, '#fff'); g.meter(clamp(x, 60, 380), y - 48, `${num(ma, 2)} mA`, '#fff', { w: 92 }); g.txt(zz[3], 220, 48, zz[0] >= 30 ? C.bad : C.ink, 'center', { b: 1, z: 1.5 }); },
  read: (v) => ({ 9: 'Trockene Haut hat bei kleiner Spannung einen hohen Widerstand. Du spürst nichts.', 24: 'Auch 24 V sind für Erwachsene mit trockenen Händen ungefährlich. Mit nassen Händen fließt deutlich mehr.', 230: 'Bei hoher Spannung bricht der Widerstand der Haut zusammen. Der Körper hat dann nur noch rund 1500 Ω. <b>Das kann tödlich sein.</b>' })[v.q] },

wechselspannung: { c: [O('a', 'Art', [['ac', 'Wechselspannung'], ['dc', 'Gleichspannung']])], alt: 'Ladungen pendeln bei Wechselspannung und laufen bei Gleichspannung in eine Richtung.',
  d(g, v, s) { const f = 0.4, u = v.a === 'ac' ? Math.sin(g.t * TAU * f) : 0.8; g.rec('u', u, 5); g.frame(24, 56, 180, 160); g.trace('u', 24, 66, 180, 140, -1, 1, C.u, 5); g.txt('Spannung', 24, 38, C.u); g.txt('Zeit', 204, 230, C.ink2, 'right');
    const p = [[256, 56], [408, 56], [408, 216], [256, 216], [256, 56]]; g.wire(p, u, { ref: 0.7, still: 1 }); g.dot(256, 136, 24, C.p, C.u, 2.5); if (v.a === 'ac') g.curve(242, 126, 28, 20, (x) => Math.sin(x * TAU), C.u, 2.5, 24); else { g.path([[245, 132], [267, 132]], C.u, 2.5); g.path([[245, 141], [267, 141]], C.u, 2.5); } g.lamp(408, 136, u * u * 0.95, { r: 20 }); const l = u * 42; g.arrow(332 - l, 84, 332 + l, 84, C.i, 3); s.x = u; g.txt(v.a === 'ac' ? 'hin und her' : 'immer gleich herum', 332, 244, C.ink2, 'center'); },
  read: (v) => (v.a === 'ac' ? 'Die Ladungen pendeln. Hier in Zeitlupe, im Stromnetz 50-mal pro Sekunde. Deshalb flackert eine Glühlampe im Netz nicht sichtbar.' : 'Die Ladungen laufen immer in dieselbe Richtung, das Licht bleibt gleich hell.') },

frequenz: { c: [R('f', 'Frequenz', 100, 1000, 440, (x) => `${num(x, 0)} Hz`, 20)], alt: 'Eine Welle, deren Schwingungen mit der Frequenz enger werden.',
  d(g, v) { const n = v.f / 1000 * 10; g.frame(24, 60, 392, 130); g.curve(24, 66, 392, 118, (x) => Math.sin(TAU * (x * n - g.t * 0.7)), C.u, 2.6, 300); const w = 392 / n, o = 24 + ((g.t * 0.7) % 1) * w; const a = o + w * 0.25; if (a + w < 416) { g.path([[a, 46], [a + w, 46]], C.acc, 2); g.path([[a, 40], [a, 62]], C.acc, 1.5); g.path([[a + w, 40], [a + w, 62]], C.acc, 1.5); } g.txt('eine Periode', 220, 24, C.acc, 'center'); g.val(si(1 / v.f, 's'), 220, 222, C.acc, 'center', 1.2); g.txt('0 ms', 24, 206); g.txt('10 ms', 416, 206, C.ink2, 'right'); },
  read: (v) => `<b>${num(v.f, 0)}</b> Schwingungen je Sekunde, jede dauert <b>${si(1 / v.f, 's')}</b>. Je höher die Frequenz, desto höher klingt der Ton.` },
};
void S; void T; void H;
