// Was die Stromansicht zeigt: Bewegung der Ladungen und der Satz dazu. Ohne Zeichnen, damit es prüfbar ist.
import { CATALOG } from '../parts/catalog.js';
import { UNO_IO } from '../core/elements.js';

// Tempo gestaucht, damit 0,1 mA und 1 A beide sichtbar bleiben
export const tempo = (i) => { const a = Math.abs(i); return a < 2e-7 ? 0 : Math.sign(i) * Math.min(26, 6.2 * (a / 0.02) ** 0.45); };
const wert = (m, h, th) => h.reduce((a, [c, s], j) => a + c * Math.cos(th[j]) + s * Math.sin(th[j]), m);
// ein: Fließt der Strom nur in eine Richtung, ist das ihr Vorzeichen, sonst 0. Kleine Reste der Zerlegung zählen nicht als Umkehr.
function val(m, h, R) {
  let ein = 0; if (h.length) { let lo = 0, hi = 0; for (let i = 0; i < 32; i++) { const y = wert(m, h, R.map((r) => (r * i * Math.PI) / 16)); if (y < lo) lo = y; if (y > hi) hi = y; } ein = Math.abs(m) < 0.05 * Math.max(hi, -lo) ? 0 : -lo < 0.27 * hi ? 1 : hi < 0.27 * -lo ? -1 : 0; }
  return { m, h, ein, eff: Math.sqrt(h.reduce((a, [c, s]) => a + (c * c + s * s) / 2, m * m)) };
}

// Strom an jeder Stelle: Mittelwert m und Schwingungen h = [[cos, sin], …], eine je Frequenz.
// Ändert sich etwas schneller, als ein Bild dauert, zählen Messfenster über ganze Perioden, sonst der Augenblick.
export function bewegung(sim) {
  const pulse = sim.win > 0 && (sim.fast || sim.waves > 0 || (!!sim.unoEl && sim.uno.pins.some((p) => p.pwm != null || p.servo || p.tone)));
  if (pulse && sim.bew?.seq === sim.seq && sim.bew.nl === sim.nl) return sim.bew;
  const n = pulse ? sim.waves : 0, get = pulse ? (e) => e.q.m : (e) => e.mean, F = sim.flows(get), H = Array.from({ length: 2 * n }, (_, j) => sim.flows((e) => e.q.h[j]));
  const freqs = sim.fast ? sim.freqs : [1], R = freqs.map((x) => x / freqs[0]), h = (f) => Array.from({ length: n }, (_, j) => [f(H[2 * j]) || 0, f(H[2 * j + 1]) || 0]);
  const wire = new Map(), strips = new Map();
  for (const w of sim.nl.wires) wire.set(w.wire, val(F.wire.get(w.wire) || 0, h((o) => o.wire.get(w.wire)), R));
  // Abschnitte einer Reihe können je Anteil verschieden geteilt sein, deshalb über den Ort suchen
  const at = (o, site, g) => { const c = (g.from + g.to) / 2; return o.strips.get(site)?.seg.find((x) => x.from <= c && x.to >= c)?.I; };
  const all = new Map(); for (const o of [F, ...H]) for (const [site, s] of o.strips) if (!all.has(site) || all.get(site).seg.length < s.seg.length) all.set(site, s);
  for (const [site, s] of all) strips.set(site, { ...s, seg: s.seg.map((g) => ({ from: g.from, to: g.to, ...val(at(F, site, g) || 0, h((o) => at(o, site, g)), R) })) });
  const part = (e, k) => { const x = val(get(e)[k] || 0, h((o) => (H.indexOf(o) >= 0 ? e.q.h[H.indexOf(o)][k] : 0)), R); if (pulse && e.q.alt[k]) x.eff = Math.max(x.eff, e.q.r[k]); return x; };
  const V = pulse ? Array.from(sim.qV.m, (x, i) => (sim.qV.alt[i] ? sim.qV.r[i] : x)) : Array.from(sim.vMean);
  return (sim.bew = { seq: sim.seq, nl: sim.nl, wire, strips, part, V, freqs });
}
// Augenblickswert für die gezeichnete Schwingung. Reine Pulse in eine Richtung laufen nie rückwärts.
export function jetzt(x, th) {
  const y = x.h.length ? wert(x.m, x.h, th) : x.m; return x.ein ? x.ein * Math.max(0, x.ein * y) : y;
}

// Ein Satz, der erklärt, warum gerade kein Strom fließt oder er immer wieder aussetzt. Leer, wenn alles läuft.
const seen = new WeakMap();
const und = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} und ${a.at(-1)}`);
export function lage(sim) {
  if (!sim.nl || !sim.vMean) return '';
  if (sim.failed) return 'Die Berechnung ist stehen geblieben. Ändere etwas am Aufbau, dann geht es weiter.';
  const u = sim.unoEl, st = u?.st;
  if (st?.trip) return 'Der Arduino hat abgeschaltet, weil zu viel Strom aus dem USB-Anschluss floss. Such in der Ansicht Bauen nach der Ursache und starte ihn dort neu.';
  const dead = sim.els.filter((e) => e.st.broken); if (dead.length) return `${CATALOG[dead[0].part.type].name} ${dead[0].st.broken}. ${dead[0].part.type === 'elko' ? 'Er leitet jetzt fast wie ein Kabel.' : ['rgb', 'seg7'].includes(dead[0].part.type) ? 'Hier kommt nur noch zum Teil Strom durch.' : 'Hier kommt kein Strom mehr durch.'} Tippe das Teil an und setz ein neues ein.`;
  // Schaltet das Programm einen Ausgang, an dem wirklich Strom hängt?
  let m = seen.get(sim); if (!m || m.nl !== sim.nl || m.code !== sim.code) seen.set(sim, (m = { nl: sim.nl, code: sim.code, p: new Map() }));
  let flip = false;
  if (u && u.on) {
    const on = [];
    sim.uno.pins.forEach((p, i) => {
      const k = UNO_IO[i], I = Math.abs(u.mean[k] || 0), o = m.p.get(i) || { hi: 0, lo: Infinity }; o.hi = Math.max(o.hi, I); o.lo = Math.min(o.lo, I); m.p.set(i, o);
      if (p.mode !== 1 || p.pwm != null || p.tone || p.servo || !p.flips || sim.uno.us - p.flipAt > 8e6) return; flip = true;
      if (p.flips > 1 && o.hi > 1e-4 && o.lo < 0.02 * o.hi) on.push(i);
    });
    if (on.length) return `Dein Programm schaltet ${on.length > 4 ? 'mehrere Pins' : `${on.length > 1 ? 'die Pins' : 'Pin'} ${und(on.map((i) => (i < 14 ? String(i) : `A${i - 14}`)))}`} ein und aus. Deshalb setzt der Strom dort immer wieder aus.`;
  }
  const T = sim.els.filter((e) => e.part.type !== 'uno' && e.part.type !== 'meter'); if (!T.length) return '';
  if (flip || T.some((e) => [...e.q.m].some((x, k) => Math.max(Math.abs(x), e.q.alt[k] ? e.q.r[k] : 0, Math.abs(e.mean[k])) > 2e-6))) return '';
  if (!T.some((e) => ['battery', 'lab', 'ac', 'solar'].includes(e.part.type)) && !u?.on) return u ? 'Der Arduino hat keinen Strom. Steck sein USB-Kabel ein.' : 'Hier fehlt eine Stromquelle. Ohne sie bewegt sich nichts.';
  const has = (t) => T.find((e) => e.part.type === t);
  const led = T.find((e) => e.part.type === 'led' && e.q.U < -0.5); if (led) return 'Es fließt kein Strom. Die LED steckt falsch herum und sperrt.';
  if (T.some((e) => e.part.type === 'reed' && !e.part.props.magnet)) return 'Es fließt kein Strom, weil der Reedkontakt offen ist. Halte einen Magneten an ihn.';
  if (has('button')) return 'Es fließt kein Strom, solange der Taster offen ist. Halte ihn gedrückt.';
  if (T.some((e) => ['elko', 'kerko'].includes(e.part.type) && Math.abs(e.q.U) > 0.1)) return 'Der Kondensator ist geladen. Gleichstrom kommt nicht durch ihn hindurch, deshalb steht der Strom jetzt still.';
  return u ? 'Gerade fließt kein Strom durch deine Teile. Entweder ist der Kreis offen oder die Ausgänge stehen auf 0 V.' : 'Es fließt kein Strom, der Kreis ist offen. Die Ladungen brauchen einen geschlossenen Weg zurück zur Quelle.';
}
