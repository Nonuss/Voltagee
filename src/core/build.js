// Schaltungen im Code zusammenstellen (Projekte, Tests, automatische Vorschläge)
import { holePos, boardHoles } from './geom.js';
import { SHAPE } from './terminals.js';
import { UNO_PINS } from './elements.js';
import { defaults } from '../parts/catalog.js';

let n = 0;
export const uid = (p = 'x') => `${p}${(++n).toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`;
export const emptyCircuit = () => ({ parts: [], wires: [], code: '' });
export const DEFAULT_CODE = `void setup() {
  // Läuft einmal beim Start
}

void loop() {
  // Läuft immer wieder von vorn
}
`;

export function makePart(type, x, y, props = {}, ends) {
  const s = SHAPE[type], p = { id: uid(type[0]), type, x, y, rot: 0, props: { ...defaults(type), ...props } };
  if (s.kind === 'ends' || s.kind === 'leads') p.ends = (s.def ? s.def.map(([a, b], i) => ends?.[i] ?? [x + a, y + b]) : ends).map((e) => [...e]); // nicht genannte Kabel bleiben frei
  return p;
}
export class Builder {
  constructor(c = emptyCircuit()) { this.c = c; this.steps = []; }
  note(why) { this._why = why; return this; }
  _log(kind, o) { this.steps.push({ kind, id: o.id, why: this._why || '' }); this._why = ''; return o; }
  board(size = '400', x = 0, y = 0) { this.b = makePart('board', x, y, { size }); this.c.parts.push(this.b); return this._log('part', this.b); }
  uno(x = 1, y = -25, props) { this.u = makePart('uno', x, y, props); this.c.parts.push(this.u); return this._log('part', this.u); }
  // Ort: Lochname (a5, +o3), Arduino-Pin (D13, GND) oder [x, y]
  at(p) {
    if (Array.isArray(p)) return [...p];
    const u = UNO_PINS.find((q) => q[0] === p);
    if (u && this.u) return [this.u.x + u[1], this.u.y + u[2]];
    const [x, y] = holePos(this.b.props.size, p);
    return [this.b.x + x, this.b.y + y];
  }
  part(type, props, ...pos) {
    const pts = pos.map((p) => this.at(p)), k = SHAPE[type].kind;
    const p = k === 'fixed' ? makePart(type, pts[0][0], pts[0][1], props) : k === 'ends' ? makePart(type, 0, 0, props, pts) : makePart(type, pts[0][0], pts[0][1], props, pts.slice(1));
    if (props?.rot) { p.rot = props.rot; delete p.props.rot; }
    this.c.parts.push(p); return this._log('part', p);
  }
  wire(a, b, color = 'gelb', bend) { const w = { id: uid('w'), a: this.at(a), b: this.at(b), color }; if (bend) w.bend = bend; this.c.wires.push(w); return this._log('wire', w); }
  code(s) { this.c.code = s; return this; }
}
export { boardHoles };
