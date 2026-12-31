// Werte für die Bilder und Filme im Kurs. test/kurs.test.js vergleicht sie mit der Werkbank
import { ldrR } from '../core/elements.js';
// LED an einem Widerstand: Schwelle und innerer Restwiderstand im Bereich von 3 bis 20 mA
export const ROT = [1.733, 13.6], GELB = [1.83, 15];
export const ledI = (U, R, [v, r] = ROT) => Math.max(0, (U - v) / (R + r));
export const hell = (I) => Math.min(1, Math.max(0, I / 0.02)) ** 0.6; // so hell wirkt sie auf das Auge
// Nachtlicht: 6 V über 6,8 kΩ, von dort Basis und Lichtsensor. Der PN2222A verstärkt rund 200-fach, die Lampe lässt höchstens 98 mA zu
export function nacht(lux) {
  const rs = ldrR(lux), ohne = (6 * rs) / (6800 + rs); let a = 1e-9, b = 2e-3;
  for (let i = 0; i < 60; i++) { const ib = Math.sqrt(a * b), vb = 0.686 + 0.026 * Math.log(Math.min(200 * ib, 0.1) / 0.0047), frei = (6 - vb) / 6800 - vb / rs; if (ib < frei) a = ib; else b = ib; }
  const ib = a, vb = Math.min(ohne, 0.686 + 0.026 * Math.log(Math.min(200 * ib, 0.1) / 0.0047)); return { rs, ohne, vb: Math.max(vb, 0), ib, is: Math.max(vb, 0) / rs, i: (6 - vb) / 6800, lampe: Math.min(200 * ib, 0.0984) };
}
