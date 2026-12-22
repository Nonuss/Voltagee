// Stromansicht: Ladungen wandern durch Kabel, Federn und Bauteile. Farbe = Spannung, Tempo = Stromstärke
import { U, wireCurve, bez } from '../core/geom.js';
import { bodyCenter, innerPath, terminals, kindOf } from '../core/terminals.js';
import { UNO_PINS } from '../core/elements.js';
import { ledGlow } from '../parts/draw.js';
import { si } from '../parts/catalog.js';
import { app, on } from './app.js';
import { view, proj, show } from './stage.js';

const STOPS = [[-0.35, 150, 96, 214], [0, 74, 108, 214], [0.3, 38, 172, 178], [0.62, 240, 200, 74], [1, 255, 104, 66]];
const LUT = Array.from({ length: 136 }, (_, i) => { const u = i / 100 - 0.35; let k = 1; while (k < STOPS.length - 1 && u > STOPS[k][0]) k++; const [a, b] = [STOPS[k - 1], STOPS[k]], t = (u - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((j) => Math.round(a[j] + (b[j] - a[j]) * t)).join(','); });
const rgb = (v, m) => LUT[Math.max(0, Math.min(135, Math.round((v / m) * 100 + 35)))];
export const ramp = (u) => `rgb(${LUT[Math.max(0, Math.min(135, Math.round(u * 100 + 35)))]})`;
export const scale = { max: 5, min: 0 };
// Tempo gestaucht, damit 0,1 mA und 1 A beide sichtbar bleiben
export const speedOf = (i) => { const a = Math.abs(i); return a < 2e-7 ? 0 : Math.sign(i) * Math.min(26, 6.2 * (a / 0.02) ** 0.45); };

let cv, ctx, paths = [], phase = new Map(), swing = new Map(), t = 0;
const UP = new Set(['5V', 'GND', 'GND2', 'GND3', '3.3V', 'VIN', 'IOREF', 'RESET', 'AREF']);
function unoPath(p, k) {
  const [name, x, y] = UNO_PINS[k], q = (a, b) => [p.x + a, p.y + b];
  if (UP.has(name)) return y < 5 ? [q(x, y), q(x, 3.2), q(4.6, 3.2), q(1, 5.5), q(-3, 5.5)] : [q(x, y), q(x, 18.4), q(5.2, 18.4), q(5.2, 6), q(1, 5.5), q(-3, 5.5)];
  const cx = Math.max(13.6, Math.min(24.4, x));
  return y < 5 ? [q(x, y), q(x, 3.6 + (x % 3)), q(cx, 9.4), q(cx, 13.1)] : [q(x, y), q(x, 18.3), q(cx, 17.4), q(cx, 16.4)];
}
function rebuild() {
  paths = []; const { sim } = app, nl = sim.nl; if (!nl) return;
  for (const w of nl.wires) { const o = app.c.wires.find((x) => x.id === w.wire), q = wireCurve(o), n = Math.max(6, Math.min(26, Math.round(Math.hypot(o.a[0] - o.b[0], o.a[1] - o.b[1]) * 1.4))); paths.push({ id: `w${w.wire}`, wire: w.wire, net: w.a.net, pts: Array.from({ length: n + 1 }, (_, i) => bez(q, i / n)) }); }
  for (const e of sim.els) {
    const p = e.part, T = terminals(p);
    T.forEach((_, k) => { if (e.n[k] < 0 || (e.used && !e.used[k])) return; const pts = p.type === 'uno' ? unoPath(p, k) : innerPath(p, k); paths.push({ id: `${p.id}:${k}`, el: e, k, part: p, net: e.n[k], pts }); });
  }
  const u = sim.unoEl; if (u) { const q = (a, b) => [u.part.x + a, u.part.y + b]; paths.push({ id: 'chip+', chip: 1, el: u, part: u.part, pts: [q(-3, 6.6), q(1, 6.6), q(10.4, 6.6), q(10.4, 14.6), q(13.2, 14.6)] }, { id: 'chip-', chip: -1, el: u, part: u.part, pts: [q(13.2, 15.4), q(9.6, 15.4), q(9.6, 7.4), q(1, 7.4), q(-3, 7.4)] }); }
  for (const pa of paths) { let L = 0; pa.at = [0]; for (let i = 1; i < pa.pts.length; i++) pa.at.push((L += Math.hypot(pa.pts[i][0] - pa.pts[i - 1][0], pa.pts[i][1] - pa.pts[i - 1][1]))); pa.L = L || 0.01; }
}
const dot = (x, y, r) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832); };
const size = (i) => 1.7 + Math.min(2.6, Math.max(0, Math.log10(Math.abs(i) / 1e-4 + 1)) * 0.95);

export function drawFlow(dt) {
  const { sim } = app; t += dt; const W = view.w, H = view.h, dpr = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); if (!sim.nl || !sim.vMean) return;
  const on = app.running && !sim.failed, mv = on ? dt : 0, { wire, strips } = sim.flows('mean'), Vn = sim.vMean;
  let hi = 0.8, lo = 0; for (let i = 0; i < Vn.length; i++) if (sim.idx[i] >= 0) { if (Vn[i] > hi) hi = Vn[i]; if (Vn[i] < lo) lo = Vn[i]; }
  const f = 1 - Math.exp(-dt * 5); scale.max += (Math.max(hi, -lo) - scale.max) * f; scale.min = lo; const m = scale.max, zk = 190 / m, k = view.k, sg = app.electrons ? -1 : 1;
  const ac = sim.els.some((e) => e.rms[0] > 1e-5 && e.rms[0] > 2.5 * Math.abs(e.mean[0])), inst = ac ? sim.flows('i') : null;
  const list = [];
  // Strom, den der Chip an seine Ausgänge weitergibt oder von ihnen aufnimmt
  let src = 0, snk = 0; if (sim.unoEl) UNO_PINS.forEach(([n], k) => { if (/^[DA]\d/.test(n)) { const x = sim.unoEl.mean[k] || 0; if (x < 0) src -= x; else snk += x; } });
  for (const pa of paths) {
    if (pa.chip) { const I = pa.chip > 0 ? src : snk, v = pa.chip > 0 ? sim.unoEl.st.v5 || 0 : 0; if (I > 1e-6) list.push([pa, I, v, v, 0]); continue; }
    const I = pa.wire ? wire.get(pa.wire) || 0 : pa.el.mean[pa.k] || 0, v0 = Vn[pa.net] || 0; let v1 = v0;
    if (pa.el && pa.part.type !== 'uno') { const n = pa.el.n; v1 = n.length === 2 ? ((Vn[n[0]] || 0) + (Vn[n[1]] || 0)) / 2 : v0; }
    let A = 0; if (inst) { const x = pa.wire ? inst.wire.get(pa.wire) || 0 : pa.el.i[pa.k] || 0; A = Math.abs(x - I); }
    list.push([pa, I, v0, v1, A]);
  }
  for (const [site, s] of strips) {
    const v = Vn[s.net] || 0;
    s.seg.forEach((g, i) => { const pts = s.vert ? [[s.x, g.from], [s.x, g.to]] : [[g.from, s.y], [g.to, s.y]]; let A = 0; if (inst) A = Math.abs((inst.strips.get(site)?.seg[i]?.I || 0) - g.I); list.push([{ id: `${site}:${g.from}`, pts, at: [0, g.to - g.from], L: g.to - g.from, strip: true }, g.I, v, v, A]); });
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Fallhöhe: Vorhänge vom Boden bis zur Spannung
  if (view.tilt > 0.02) for (const [pa, , v0, v1] of list) { ctx.beginPath(); const n = pa.pts.length; for (let i = 0; i < n; i++) { const v = v0 + ((v1 - v0) * pa.at[i]) / pa.L, [x, y] = proj(...pa.pts[i], v * zk); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } for (let i = n - 1; i >= 0; i--) ctx.lineTo(...proj(...pa.pts[i], 0)); ctx.closePath(); ctx.fillStyle = `rgba(${rgb((v0 + v1) / 2, m)},${0.13 * view.tilt})`; ctx.fill(); }
  // Leiterbahnen
  for (const [pa, I, v0, v1, A] of list) {
    const live = Math.abs(I) + A > 2e-7, base = pa.strip ? 5.4 : pa.wire ? 4.6 : 3.2;
    const P = pa.pts.map((q, i) => proj(q[0], q[1], (v0 + ((v1 - v0) * pa.at[i]) / pa.L) * zk)); pa.P = P;
    if (Math.abs(v1 - v0) < 0.02 * m) { ctx.strokeStyle = `rgba(${rgb(v0, m)},${live ? 0.5 : 0.28})`; ctx.lineWidth = base * k; ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
    else for (let i = 1; i < P.length; i++) { const parts = P.length < 6 ? 4 : 1; for (let j = 0; j < parts; j++) { const a = j / parts, b = (j + 1) / parts, u = (pa.at[i - 1] + (pa.at[i] - pa.at[i - 1]) * (a + b) / 2) / pa.L; ctx.strokeStyle = `rgba(${rgb(v0 + (v1 - v0) * u, m)},${live ? 0.5 : 0.28})`; ctx.lineWidth = base * k; ctx.beginPath(); ctx.moveTo(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * a, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * a); ctx.lineTo(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * b, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * b); ctx.stroke(); } }
  }
  glows(k);
  // Ladungen
  const gap = 1.05;
  for (const [pa, I, v0, v1, A] of list) {
    if (Math.abs(I) + A < 2e-7) continue;
    let s = (phase.get(pa.id) ?? 0) + speedOf(I) * sg * mv; s %= gap; phase.set(pa.id, s);
    let w = swing.get(pa.id) || 0; w += (Math.min(0.5, Math.abs(speedOf(A)) * 0.05) - w) * Math.min(1, dt * 4); swing.set(pa.id, w);
    const off = s + (A > Math.abs(I) ? w * Math.sin(t * 26) : 0), r = size(Math.max(Math.abs(I), A)) * Math.max(0.55, Math.min(1.5, k)), P = pa.P;
    let i = 1; ctx.beginPath(); const mid = `rgba(${rgb((v0 + v1) / 2, m)},1)`;
    for (let q = ((off % gap) + gap) % gap; q <= pa.L; q += gap) { while (i < pa.at.length - 1 && pa.at[i] < q) i++; const u = (q - pa.at[i - 1]) / (pa.at[i] - pa.at[i - 1] || 1); dot(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u, r); }
    ctx.fillStyle = mid; ctx.globalAlpha = 0.3; ctx.lineWidth = r * 1.9; ctx.strokeStyle = mid; ctx.stroke(); ctx.globalAlpha = 1; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill();
  }
  if (app.values && k > 0.3) labels(wire, m, zk);
}
function radial(x, y, r, c, a) { if (a < 0.02) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.35, `rgba(${c},${a * 0.38})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');
const lum = (i) => Math.min(1, Math.max(0, i / 0.018)) ** 0.42;
function glows(k) {
  const { sim } = app; ctx.globalCompositeOperation = 'lighter';
  for (const e of sim.els) {
    const p = e.part, st = e.st, [bx, by] = bodyCenter(p), n = e.n, vz = ((sim.vMean[n[0]] || 0) + (sim.vMean[n[1]] || 0)) / 2, [x, y] = proj(bx, by, kindOf(p.type) === 'leads' ? 0 : (vz * 190) / scale.max), s = k * U;
    if (p.type === 'led' && !st.broken) radial(x, y, 5.5 * s, hex(ledGlow(p.props.color)), lum(e.mean[0]) * 0.95);
    if (p.type === 'rgb') [[0, '255,74,58'], [2, '75,227,122'], [3, '90,162,255']].forEach(([q, c]) => radial(x, y, 5.5 * s, c, lum(e.mean[q]) * 0.8));
    if (p.type === 'lamp') radial(x, y - 1.4 * s, 8 * s, '255,205,120', Math.max(0, Math.min(1, (st.T - 900) / 1800)) ** 1.6);
    if (p.type === 'resistor') radial(x, y, 2.6 * s, '255,110,50', Math.min(0.85, (e.rms[0] ** 2 * p.props.r) / 0.35));
    if (p.type === 'coil' || p.type === 'relay' || p.type === 'motor') { const I = e.i[0] || 0, a = Math.min(1, Math.abs(I) / (p.type === 'coil' ? 0.06 : 0.1)); if (a > 0.03) { ctx.strokeStyle = `rgba(150,190,255,${0.5 * a})`; ctx.lineWidth = 1.3; for (let q = 1; q <= 3; q++) { ctx.beginPath(); ctx.ellipse(x, y, (1.6 + q * 0.7) * s, (0.5 + q * 0.62) * s * (0.6 + 0.4 * a), 0, 0, 7); ctx.stroke(); } } }
    if (p.type === 'elko' || p.type === 'kerko') { const u = (sim.vMean[n[0]] || 0) - (sim.vMean[n[1]] || 0), c = Math.round(Math.min(5, (Math.abs(u) / scale.max) * 5)); ctx.globalCompositeOperation = 'source-over'; ctx.font = `600 ${11 * Math.min(1.5, Math.max(0.7, k))}px "Martian Mono Variable", monospace`; ctx.textAlign = 'center'; const d = u >= 0 === terminals(p)[0][0] <= terminals(p)[1][0] ? 1 : -1; for (let q = 0; q < c; q++) { ctx.fillStyle = '#ffb08a'; ctx.fillText('+', x - 0.38 * s * d, y + (q - 1.6) * 0.62 * s); ctx.fillStyle = '#9fb8ff'; ctx.fillText('−', x + 0.38 * s * d, y + (q - 1.6) * 0.62 * s); } ctx.globalCompositeOperation = 'lighter'; }
  }
  ctx.globalCompositeOperation = 'source-over';
}
function labels(wire, m, zk) {
  const { sim } = app, put = []; ctx.font = '600 11.5px "Martian Mono Variable", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tag = (x, y, s, c, force) => { const w = ctx.measureText(s).width + 12, b = [x - w / 2, y - 10, w, 20]; if (x < 4 || y < 4 || x > view.w - 4 || y > view.h - 4) return; if (!force && put.some((q) => b[0] < q[0] + q[2] + 3 && b[0] + b[2] + 3 > q[0] && b[1] < q[1] + q[3] + 2 && b[1] + b[3] + 2 > q[1])) return; put.push(b); ctx.fillStyle = 'rgba(8,13,12,.86)'; ctx.beginPath(); ctx.roundRect(...b, 4); ctx.fill(); ctx.fillStyle = c; ctx.fillText(s, x, y + 0.5); };
  const parts = sim.els.filter((e) => e.part.type !== 'uno' && e.part.type !== 'lcd').map((e) => { let I = 0; e.mean.forEach((x, q) => { const y = show(Math.abs(x), e.rms[q]); if (y > I) I = y; }); return [e, I, e.rms[0] > 1.4 * Math.abs(e.mean[0]) && e.rms[0] > 1e-5]; }).sort((a, b) => app.sel.has(b[0].part.id) - app.sel.has(a[0].part.id) || b[1] - a[1]);
  for (const [e, I, alt] of parts) { if (I < 5e-7 && !app.sel.has(e.part.id)) continue; const p = e.part, [bx, by] = bodyCenter(p), v = ((sim.vMean[e.n[0]] || 0) + (sim.vMean[e.n[1]] || 0)) / 2, [x, y] = proj(bx, by, kindOf(p.type) === 'leads' ? 0 : v * zk); tag(x, y + (kindOf(p.type) === 'leads' ? 0 : 24 * Math.min(1.3, view.k + 0.2)), `${alt ? '≈ ' : ''}${si(I, 'A')}`, '#7fd6ff', app.sel.has(p.id)); }
  const nets = new Map(); for (const pa of paths) if (pa.wire) { const o = nets.get(pa.net); if (!o || pa.L > o.L) nets.set(pa.net, pa); }
  for (const [n, pa] of nets) { if (sim.idx[n] === undefined) continue; const q = pa.pts[pa.pts.length >> 1], v = sim.vMean[n] || 0; tag(...proj(...q, v * zk), si(Math.abs(v) < 5e-4 ? 0 : v, 'V').replace('-', '−'), '#f7cf6b'); }
  void m;
}
export function initFlow(canvas) { cv = canvas; ctx = cv.getContext('2d'); on('circuit open', () => rebuild()); on('viewport', () => {}); rebuild(); }
export const clearFlow = () => ctx.clearRect(0, 0, cv.width, cv.height);
