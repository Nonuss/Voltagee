// Findet selbst einen freien, sinnvollen Platz für ein Teil
import { key } from './geom.js';
import { SHAPE, kindOf } from './terminals.js';
import { makePart } from './build.js';
import { sockets, occupancy, bounds, ends, isWire } from './edit.js';

export function usedSites(c) { const s = sockets(c), u = new Set(); for (const o of [...c.parts, ...c.wires]) for (const e of ends(o)) { const h = s.get(key(...e)); if (h?.site) u.add(h.site); } return u; }
// Zeile, in der ein festes Teil sitzen soll (lokales y des Bretts)
const ROW = { ne555: 8, hc595: 8, l293d: 8, seg7: 7, button: 8, pot: 14, slide: 14, npn: 13, pnp: 13, mosfet: 13, tmp36: 13, rgb: 13, relay: 13, sonar: 13, lcd: 13 };
const LIE = { resistor: 13, diode: 13, zener: 13, coil: 13, fuse: 13, reed: 13, led: 12, ldr: 12, ntc: 12, elko: 12, kerko: 12, buzzer: 13, piezo: 13 };
export function autoPlace(c, type, props) {
  const boards = c.parts.filter((p) => p.type === 'board'), k = SHAPE[type].kind, add = (p) => { c.parts.push(p); return p; }, b = bounds(c);
  if (type === 'board') { if (b.empty) return add(makePart(type, 0, 0, props)); return add(makePart(type, Math.round(boards[0]?.x ?? 1), Math.ceil(b.y + b.h + 3), props)); }
  if (type === 'uno') { const h = boards[0]; return add(h ? makePart(type, h.x + 1, h.y + 23, props) : makePart(type, b.empty ? 0 : Math.ceil(b.x + b.w + 8), b.empty ? 0 : Math.round(b.y), props)); }
  if (k !== 'leads' && type !== 'trafo') {
    const used = usedSites(c), occ = occupancy(c), sock = sockets(c);
    for (const h of boards) {
      const cols = h.props.size === '830' ? 63 : 30, rows = k === 'ends' ? [LIE[type] ?? 13, 6] : [ROW[type] ?? 13, ...(ROW[type] > 10 ? [6] : [])];
      for (const y of rows) for (const gap of [1, 0]) for (let x = 1; x < cols - 1; x++) {
        const p = makePart(type, h.x + x, h.y + y, props), e = ends(p); const ss = e.map((q) => sock.get(key(...q)));
        if (ss.some((q) => !q?.site) || ss.some((q) => used.has(q.site)) || e.some((q) => occ.has(key(...q)))) continue;
        if (gap && e.some(([ex, ey]) => { const l = sock.get(key(ex - 1, ey)); return l && used.has(l.site); })) continue;
        return add(p);
      }
    }
  }
  if (b.empty) return add(makePart(type, 0, 0, props));
  const s = SHAPE[type], anyBoard = boards[0]; const x = Math.ceil(b.x + b.w + (s.size ? s.size[0] / 2 : 0) + 4), y = Math.round(anyBoard ? anyBoard.y + 8 : b.y + b.h / 2);
  return add(makePart(type, x, y, props));
}
export { kindOf, isWire };
