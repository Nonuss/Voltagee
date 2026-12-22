// LED: Spannung U über Widerstand R und eine LED mit Flussspannung vf. rd ist der Restwiderstand der LED.
export function ledCurrent(U, R, vf = 1.9, rd = 8) { return Math.max(0, (U - vf) / (R + rd)); }
// Lichtsensor wie in der Werkbank
export { ldrR as ldrLex } from '../../core/elements.js';
