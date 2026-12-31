// Zeichenhilfen für die bewegten Bilder. Logische Fläche: 440 x 280.
export const W = 440, H = 280;
export const C = { bg: '#0d1412', p: '#17211e', line: '#3b4d46', wire: '#5d7169', ink: '#e8f0ec', ink2: '#a3b4ad', u: '#f5c451', i: '#6fd3ff', r: '#e79ad2', acc: '#f08a4b', ok: '#7fdca8', bad: '#ff8a7a', cu: '#c9743a' };
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const num = (x, d = 2) => { const r = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x; return r.toLocaleString('de-AT', { maximumFractionDigits: d, minimumFractionDigits: 0 }).replace('-', '−'); };
export function si(x, unit) { const a = Math.abs(x); if (a < 1e-12) return `0 ${unit}`; for (const [k, p] of [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n']]) if (a >= k * 0.9995 || k === 1e-9) { const y = x / k; return `${num(y, Math.abs(y) >= 100 ? 0 : Math.abs(y) >= 10 ? 1 : 2)} ${p}${unit}`; } }

export class G {
  constructor(ctx, w = W, h = H) { this.x = ctx; this.W = w; this.H = h; this.ph = []; this.sm = {}; this.fs = 12; this.hist = {}; }
  begin(dt, t) { this.dt = dt; this.t = t; this.k = 0; const x = this.x; x.fillStyle = C.bg; x.fillRect(0, 0, this.W, this.H); x.lineCap = 'round'; x.lineJoin = 'round'; }
  // weicher Übergang zu einem Zielwert
  s(key, to, tau = 0.12) { const a = this.sm[key] ?? to; return (this.sm[key] = this.dt ? a + (to - a) * (1 - Math.exp(-this.dt / tau)) : to); }
  // hält eine Beschriftung innerhalb der Fläche
  in(s, x, a) { const w = this.x.measureText(s)?.width || 0, l = a === 'center' ? x - w / 2 : a === 'right' ? x - w : x; return x + Math.max(0, 5 - l) - Math.max(0, l + w - (this.W - 5)); }
  txt(s, x, y, c = C.ink2, a = 'left', o = {}) { const q = this.x; q.font = `${o.b ? 650 : 500} ${this.fs * (o.z || 1)}px 'Schibsted Grotesk Variable', sans-serif`; q.textAlign = a; q.textBaseline = 'middle'; q.fillStyle = c; q.fillText(s, this.in(s, x, a), y); return this; }
  val(s, x, y, c = C.ink, a = 'center', z = 1) { const q = this.x; q.font = `550 ${this.fs * z}px 'Martian Mono Variable', 'Schibsted Grotesk Variable', system-ui, monospace`; q.textAlign = a; q.textBaseline = 'middle'; q.fillStyle = c; q.fillText(s, this.in(s, x, a), y); return this; }
  path(p, c = C.wire, w = 3, close, fill) { const q = this.x; q.beginPath(); p.forEach(([a, b], i) => (i ? q.lineTo(a, b) : q.moveTo(a, b))); if (close) q.closePath(); if (fill) { q.fillStyle = fill; q.fill(); } if (c) { q.strokeStyle = c; q.lineWidth = w; q.stroke(); } return this; }
  rect(x, y, w, h, r = 4, fill, stroke, lw = 1.5) { const q = this.x; q.beginPath(); q.roundRect(x, y, w, h, r); if (fill) { q.fillStyle = fill; q.fill(); } if (stroke) { q.strokeStyle = stroke; q.lineWidth = lw; q.stroke(); } return this; }
  dot(x, y, r, c, stroke, lw = 1.5) { const q = this.x; q.beginPath(); q.arc(x, y, Math.max(0, r), 0, 7); if (c) { q.fillStyle = c; q.fill(); } if (stroke) { q.strokeStyle = stroke; q.lineWidth = lw; q.stroke(); } return this; }
  glow(x, y, r, c, a = 1) { if (a <= 0.01) return this; const q = this.x, g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'transparent'); q.save(); q.globalAlpha = clamp(a); q.globalCompositeOperation = 'lighter'; q.fillStyle = g; q.fillRect(x - r, y - r, 2 * r, 2 * r); q.restore(); return this; }
  arrow(x1, y1, x2, y2, c = C.i, w = 2.5) { const a = Math.atan2(y2 - y1, x2 - x1), l = Math.hypot(x2 - x1, y2 - y1); if (l < 2) return this; const h = Math.min(8, l * 0.6); this.path([[x1, y1], [x2 - Math.cos(a) * h * 0.6, y2 - Math.sin(a) * h * 0.6]], c, w); return this.path([[x2, y2], [x2 - h * Math.cos(a - 0.5), y2 - h * Math.sin(a - 0.5)], [x2 - h * Math.cos(a + 0.5), y2 - h * Math.sin(a + 0.5)]], null, 0, true, c); }
  // Leitung mit wandernden Ladungen. I in Vielfachen von ref, positiv in Pfadrichtung
  wire(p, I = 0, o = {}) {
    const n = this.k++, c = o.c || C.i, gap = o.gap || 20, v = clamp(I / (o.ref || 1), -2.2, 2.2) * 46; this.path(p, o.hot ? mix(C.wire, '#ff5a2a', o.hot) : C.wire, o.w || 4.5);
    this.ph[n] = ((((this.ph[n] || 0) + v * this.dt) % gap) + gap) % gap; if (o.hot) p.slice(1).forEach(([x, y], i) => this.glow((x + p[i][0]) / 2, (y + p[i][1]) / 2, 40, '#ff5a2a', o.hot * 0.5));
    if (Math.abs(I) < 1e-9 && !o.still) return this; let d = this.ph[n], a = 0; const r = 2.5 + 0.7 * Math.min(1.6, Math.abs(v) / 46);
    for (let i = 1; i < p.length; i++) { const [x1, y1] = p[i - 1], [x2, y2] = p[i], l = Math.hypot(x2 - x1, y2 - y1); for (; d < a + l; d += gap) { const f = (d - a) / l, x = x1 + (x2 - x1) * f, y = y1 + (y2 - y1) * f; if (!o.plain) this.glow(x, y, 9, c, 0.55); this.dot(x, y, r, c); if (o.minus) this.path([[x - 1.5, y], [x + 1.5, y]], C.bg, 1); } a += l; } return this;
  }
  bat(x, y, U, o = {}) { const h = o.h || 58, w = o.w || 30, q = this.x; this.rect(x - 6, y - h / 2 - 5, 12, 8, 2, '#c8cfcb'); this.rect(x - w / 2, y - h / 2, w, h, 4, '#26332e', '#50635b'); q.save(); q.beginPath(); q.roundRect(x - w / 2, y - h / 2, w, h, 4); q.clip(); q.fillStyle = C.cu; q.fillRect(x - w / 2, y - h / 2, w, h * 0.36); q.restore(); this.val('+', x, y - h * 0.3, '#1a0d05', 'center', 1.05); this.val('−', x, y + h * 0.3, C.ink); if (U) this.val(U, x + (o.side || -1) * (w / 2 + 7), y, C.u, (o.side || -1) < 0 ? 'right' : 'left'); return this; }
  res(x, y, label, o = {}) { const v = o.v, w = v ? 18 : 46, h = v ? 46 : 18; if (o.hot) this.glow(x, y, 46, '#ff6a2a', o.hot); this.rect(x - w / 2, y - h / 2, w, h, 3, o.hot ? mix('#2a1f28', '#a63a14', clamp(o.hot)) : '#2a1f28', C.r, 2); if (label) v ? this.val(label, x + (o.side || 1) * 16, y, C.r, (o.side || 1) > 0 ? 'left' : 'right') : this.val(label, x, y + (o.side || 1) * 21, C.r); return this; }
  lamp(x, y, b, o = {}) { const r = o.r || 15, c = o.c || '#ffd27a'; this.glow(x, y, r * 4.6, c, clamp(b) * 0.85); this.dot(x, y, r, mix('#1c2825', c, clamp(b) ** 0.6 * 0.9), '#c9d6d0', 2); const k = r * 0.7; this.path([[x - k, y - k], [x + k, y + k]], b > 0.35 ? '#5a3a10' : '#c9d6d0', 2); return this.path([[x + k, y - k], [x - k, y + k]], b > 0.35 ? '#5a3a10' : '#c9d6d0', 2); }
  led(x, y, b, c = '#ff5147', o = {}) { this.glow(x, y - 6, 62, c, clamp(b) * 0.95); const q = this.x; q.beginPath(); q.moveTo(x - 12, y + 9); q.lineTo(x - 12, y - 8); q.arc(x, y - 8, 12, Math.PI, 0); q.lineTo(x + 12, y + 9); q.closePath(); q.fillStyle = o.dead ? '#3b3531' : mix(mix('#1c2825', c, 0.4), '#ffffff', clamp(b) * 0.55); q.fill(); q.strokeStyle = o.dead ? '#6b625b' : c; q.lineWidth = 1.5; q.stroke(); return this.rect(x - 15, y + 8, 30, 5, 2, o.dead ? '#6b625b' : c); }
  sw(x, y, on, key = 'sw', o = {}) { const a = this.s(key, on ? 0 : -0.55, 0.05), l = 34; this.path([[x - 17, y], [x + 17, y]], C.bg, 9); const q = this.x; q.save(); q.translate(x - 17, y); q.rotate(a); this.path([[0, 0], [l, 0]], C.ink, 4); q.restore(); this.dot(x - 17, y, 4, C.ink).dot(x + 17, y, 4, C.ink); if (o.t) this.txt(o.t, x, y + 20, C.ink2, 'center'); return this; }
  meter(x, y, s, c = C.i, o = {}) { this.x.font = `550 ${this.fs}px 'Martian Mono Variable', monospace`; const w = Math.max(o.w || 78, (this.x.measureText(s)?.width || 0) + 14), h = this.fs * 1.9; return this.rect(x - w / 2, y - h / 2, w, h, 4, C.p, c, 1.8).val(s, x, y + 0.5, c); }
  // Schwingung aus einer Funktion y(x) mit x in 0..1, y in −1..1
  curve(x, y, w, h, f, c = C.u, lw = 2.4, n = 120) { const p = []; for (let i = 0; i <= n; i++) p.push([x + (w * i) / n, y + h / 2 - (clamp(f(i / n), -1.05, 1.05) * h) / 2]); return this.path(p, c, lw); }
  frame(x, y, w, h, o = {}) { this.rect(x, y, w, h, 4, C.p); if (o.mid !== false) this.path([[x, y + h / 2], [x + w, y + h / 2]], C.line, 1); return this; }
  // laufende Aufzeichnung: neuester Wert rechts
  rec(key, val, sec = 4) { const a = (this.hist[key] ||= []); if (this.dt) { a.push([this.t, val]); while (a.length && a[0][0] < this.t - sec) a.shift(); } return a; }
  trace(key, x, y, w, h, lo, hi, c, sec = 4) { const a = this.hist[key] || []; if (a.length > 1) this.path(a.map(([t, v]) => [x + w * (1 - (this.t - t) / sec), y + h - clamp((v - lo) / (hi - lo)) * h]), c, 2.4); return this; }
}
export function mix(a, b, k) { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return `#${x.map((v, i) => Math.round(v + (y[i] - v) * clamp(k)).toString(16).padStart(2, '0')).join('')}`; }
// Regler, Auswahl, Schalter, Taste
export const R = (k, t, min, max, v, f, step = (max - min) / 100) => ({ k, t, min, max, v, f, step });
export const O = (k, t, opts, v = opts[0][0]) => ({ k, t, opts, v });
export const S = (k, t, v = false) => ({ k, t, sw: true, v });
export const T = (k, t) => ({ k, t, hold: true, v: false });
export const B = (k, t) => ({ k, t, btn: true, v: 0 });
