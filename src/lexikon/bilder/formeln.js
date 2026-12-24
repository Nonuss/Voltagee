// LED: Spannung U über Widerstand R und eine LED mit Flussspannung vf. rd ist der Restwiderstand der LED.
import { solarIV } from '../../core/elements.js';
export function ledCurrent(U, R, vf = 1.9, rd = 8) { return Math.max(0, (U - vf) / (R + rd)); }
// Lichtsensor wie in der Werkbank
export { ldrR as ldrLex } from '../../core/elements.js';
// Solarmodul: Strom bei einer Spannung und Arbeitspunkt an einem Widerstand, dieselbe Kennlinie wie auf der Werkbank
export const solarStrom = (u, sonne) => -solarIV(u, Math.max(1e-6, sonne))[0];
export function solarPunkt(sonne, r) { let a = 0, b = 9; for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (solarStrom(m, sonne) > m / r) a = m; else b = m; } return [a, a / r]; }
