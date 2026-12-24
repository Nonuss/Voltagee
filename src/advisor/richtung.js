// Erkennt an der Verdrahtung, wie herum eine LED oder ein Summer gemeint ist, und dreht das Teil passend.
import { Kit, AUS } from './kit.js';
import { flip } from '../core/edit.js';

const GEPOLT = ['led', 'buzzer'];
// Was liegt an diesem Netz an? 2 = fester Pluspol, 1 = Pin, 0 = GND
function pegel(k) {
  const { src, gnd, pins } = k.roles(), wechsel = new Set(), chip = new Set(k.c.parts.flatMap((p) => (AUS[p.type] || []).map((t) => k.net(p, t)))), fest = k.uno ? k.pinNet('GND') : k.source ? k.net(k.source, 1) : -1; // Ausgänge von Chips verhalten sich wie Pins
  for (const p of k.c.parts) if (p.type === 'ac' || p.type === 'trafo') p.type === 'ac' ? [0, 1].forEach((t) => wechsel.add(k.net(p, t))) : [2, 3].forEach((t) => wechsel.add(k.net(p, t)));
  return (n) => (wechsel.has(n) ? 'wechsel' : chip.has(n) && n !== fest ? 1 : gnd.has(n) && src.has(n) ? 'beides' : gnd.has(n) ? 0 : pins.has(n) ? 1 : src.has(n) ? 2 : undefined);
}
// Muss dieses Teil gedreht werden? Nur wenn der Strom so herum nie, anders herum aber schon fließen könnte.
export function verkehrt(k, p) {
  const P = pegel(k), wand = (n) => P(n) !== undefined, seite = (t) => new Set([...k.reach(k.net(p, t), new Set([p.id]), wand)].map(P).filter((x) => x !== undefined));
  if (k.net(p, 0) === k.net(p, 1)) return false;
  const A = seite(0), B = seite(1); if ([A, B].some((s) => s.has('wechsel') || s.has('beides'))) return false;
  const geht = (von, nach) => [...von].some((x) => [...nach].some((y) => x > y || (x === 1 && y === 1)));
  if (A.size && B.size) return !geht(A, B) && geht(B, A);
  // Erst eine Seite angeschlossen: Was an GND hängt, ist Minus. Was nur an Plus oder einem Pin hängt, ist Plus.
  if (A.size && k.loose(p, 1)) return [...A].every((x) => x === 0);
  if (B.size && k.loose(p, 0)) return [...B].every((x) => x > 0);
  return false;
}
// Dreht alle verkehrten Teile. Wer selbst umgepolt hat (fest), wird nicht überstimmt.
export function richten(c) {
  const T = c.parts.filter((p) => GEPOLT.includes(p.type) && !p.fest); if (!T.length) return [];
  const k = new Kit(c), out = T.filter((p) => verkehrt(k, p)); out.forEach(flip); return out;
}
// Von Hand umpolen: bleibt so, auch wenn die LED dann sperrt
export function umpolen(c, p) {
  flip(p); if (!GEPOLT.includes(p.type)) return; delete p.fest; if (verkehrt(new Kit(c), p)) p.fest = true;
}
