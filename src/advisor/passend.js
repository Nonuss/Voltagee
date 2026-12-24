// Welcher Wert passt? Rechnet für ein ausgewähltes Teil den richtigen Wert aus und erklärt die Rechnung.
import { Kit, PASS, volt } from './kit.js';
import { si, nextR, R_VALUES } from '../parts/catalog.js';
import { LED, HC595 } from '../core/elements.js';
import { byId } from '../core/edit.js';

const ZIEL_REG = 0.007; // acht LEDs an einem Schieberegister bleiben damit unter 70 mA
export const ZIEL = 0.015; // Übliche LEDs vertragen 20 mA, 15 mA sind hell und schonend
const RGB = { 0: 'rot', 2: 'gruen', 3: 'blau' };
const FARBE = { rot: 'rote', orange: 'orange', gelb: 'gelbe', gruen: 'grüne', blau: 'blaue', weiss: 'weiße' };
const R = (r) => si(r, 'Ω'), V = (v) => si(v, 'V', 2);
const darunter = (r) => [...R_VALUES].reverse().find((x) => x <= r * 1.001) ?? 1;

// Vorwiderstand für die Spannung u, die am Widerstand übrig bleibt. Bleibt immer unter 0,25 W.
export function vorR(u, i = ZIEL) { const r = nextR(u / i); return (u * u) / r > 0.25 ? nextR((u * u) / 0.2) : r; }

// Fester Punkt der Schaltung: Spannung, wenn er als Pluspol dient, und ob er als Minuspol dienen kann
function punkt(k, n) {
  const c = k.c, u = k.uno, { pins, gnd } = k.roles();
  const chip = c.parts.find((p) => p.type === 'ne555' && k.net(p, 2) === n);
  if (chip) { const v = u && k.net(chip, 7) === k.pinNet('5V') ? 5 : k.sourceV; return v ? { plus: v - 1.4, minus: true } : null; }
  const reg = c.parts.find((p) => p.type === 'hc595' && HC595.q.some((t) => k.net(p, t) === n)); if (reg) { const v = u && k.net(reg, HC595.vcc) === k.pinNet('5V') ? 5 : k.sourceV; return v ? { plus: v, minus: true, reg: true } : null; }
  if (gnd.has(n)) return { minus: true };
  if (pins.has(n)) return k.partsAt(n).filter(({ p }) => p.type !== 'uno').length > 1 ? null : { plus: 5, minus: true, pin: true };
  if (u && (n === k.pinNet('5V') || n === k.pinNet('IOREF'))) return { plus: 5 };
  if (u && n === k.pinNet('3.3V')) return { plus: 3.3 };
  const q = c.parts.find((p) => ['battery', 'lab', 'solar'].includes(p.type) && k.net(p, 0) === n); return q ? { plus: volt(q) } : null;
}
const fest = (k, n) => { const { src, gnd } = k.roles(); return src.has(n) || gnd.has(n); };
const WEITER = new Set(['resistor', 'led', 'rgb', 'seg7', 'fuse', 'button', 'reed', 'npn', 'mosfet', 'meter']);

// Einem unverzweigten Strang folgen, bis er an einem festen Punkt endet
function folge(k, start, net) {
  const teile = [], seen = new Set([start.id]); let n = net;
  for (let i = 0; i < 20; i++) {
    if (fest(k, n)) { const e = punkt(k, n); return e && { ende: e, teile }; }
    const hier = new Map(); for (const { p, k: t } of k.partsAt(n)) { if (!p || seen.has(p.id) || (p.type === 'meter' && p.props.mode !== 'A')) continue; hier.set(p.id, [...(hier.get(p.id) || []), t]); }
    if (hier.size !== 1) return null;
    const [id, ts] = [...hier][0], p = byId(k.c, id); if (!WEITER.has(p.type)) return null;
    const paar = PASS[p.type].find(([a, b]) => ts.includes(a) || ts.includes(b)); if (!paar) return null;
    const rein = ts.includes(paar[0]) ? 0 : 1; if (rein && ['rgb', 'seg7'].includes(p.type)) return null;
    teile.push({ p, rein, t: paar[0] }); seen.add(id); n = k.net(p, paar[1 - rein]);
  }
  return null;
}
const farbe = (x) => (x.p.type === 'led' ? x.p.props.color : x.p.type === 'rgb' ? RGB[x.t] : 'rot');

// Alles, was mit dem Teil in einer Reihe liegt: Spannung, LEDs und Widerstände
function strang(k, p) {
  const a = folge(k, p, k.net(p, 0)), b = folge(k, p, k.net(p, 1)); if (!a || !b) return null;
  const alle = [...a.teile.map((x) => ({ ...x, vor: x.rein === 1 })), ...b.teile.map((x) => ({ ...x, vor: x.rein === 0 }))]; if (p.type === 'led') alle.push({ p, vor: true, t: 0 });
  const leds = alle.filter((x) => ['led', 'rgb', 'seg7'].includes(x.p.type)); if (!leds.length) return null;
  const vor = leds[0].vor; if (leds.some((x) => x.vor !== vor)) return null; // eine sperrt
  const [hoch, tief] = vor ? [a.ende, b.ende] : [b.ende, a.ende]; if (!hoch.plus || !tief.minus) return null;
  const rs = alle.filter((x) => x.p.type === 'resistor').map((x) => x.p); if (p.type === 'resistor') rs.push(p);
  return { v: hoch.plus, reg: hoch.reg || tief.reg, leds, rs, vf: leds.reduce((s, x) => s + (LED[farbe(x)] || LED.rot).vf, 0) };
}

// Strom, der im LED-Strang höchstens fließt, und der passende Widerstand
export function ledWert(c, p, k = new Kit(c)) {
  const s = strang(k, p); if (!s) return null; const u = s.v - s.vf, ziel = s.reg ? ZIEL_REG : s.leds.some((x) => x.p.type === 'seg7') ? 0.01 : ZIEL;
  const teil = p.type === 'resistor' ? p : s.rs[0], rest = s.rs.filter((x) => x !== teil).reduce((n, x) => n + x.props.r, 0);
  if (u < 0.25) return { ...s, u, zuwenig: true };
  const r = rest ? nextR(Math.max(1, u / ziel - rest)) : vorR(u, ziel), ist = s.rs.reduce((n, x) => n + x.props.r, 0);
  return { ...s, u, ziel, r, rest, teil, i: ist ? u / ist : null, neu: u / (r + rest) };
}

const stufe = (genau, r) => (r > genau * 1.005 && r === nextR(genau) ? `Der nächste übliche Wert ist ${R(r)}.` : '');
const einsetzen = (id, key, wert, label) => ({ label, run: (c) => { byId(c, id).props[key] = wert; return [id]; } });

function ledText(w, p, setzR) {
  const eine = w.leds.length === 1, f = farbe(w.leds[0]), wer = eine ? `${FARBE[f] || 'rote'} LED` : `${w.leds.length} LEDs in Reihe`;
  if (w.zuwenig) return { kopf: 'Die Spannung reicht nicht', text: `${eine ? `Eine ${wer} braucht` : `${wer} brauchen`} rund ${V(w.vf)}, hier gibt es nur ${V(w.v)}. ${eine ? 'Nimm eine Quelle mit mehr Spannung.' : 'Nimm weniger LEDs oder eine Quelle mit mehr Spannung.'}` };
  const rech = `Von ${V(w.v)} ${eine ? 'braucht' : 'brauchen'} ${eine ? `die ${wer}` : `die ${wer}`} rund ${V(w.vf)}. Für den Widerstand bleiben ${V(w.u)}.`;
  const formel = `${V(w.u)} : ${si(w.ziel, 'A', 2)} = ${si(w.u / w.ziel, 'Ω', 3)}`;
  const wahl = w.rest ? ` Ein Teil davon ist mit ${R(w.rest)} schon da.` : '';
  const text = `${rech}${wahl} Mit ${R(w.r)} fließen höchstens ${si(w.neu, 'A', 2)}, ${w.reg ? 'denn das Schieberegister verträgt für alle acht Ausgänge zusammen nur 70 mA' : 'üblich sind bis zu 20 mA'}.`;
  const dazu = w.rest ? '' : stufe(w.u / w.ziel, w.r);
  if (!w.teil) return { kopf: `${R(w.r)} passen`, text, formel, dazu, fix: setzR && p.type === 'led' ? { label: `${R(w.r)} einsetzen`, run: (c) => setzR(c, p.id, w.r), heal: [p.id] } : null };
  if (w.teil.props.r === w.r) return { kopf: `${R(w.r)} passen`, text, formel, dazu, ok: true };
  const passt = w.i >= (w.reg ? 0.004 : 0.005) && w.i <= (w.reg ? 0.0088 : 0.018), fix = einsetzen(w.teil.id, 'r', w.r, `${R(w.r)} einsetzen`);
  return { kopf: passt ? `${R(w.teil.props.r)} passen auch` : `${R(w.r)} passen besser`, text: `${text} Mit deinen ${R(w.teil.props.r)} sind es höchstens ${si(w.i, 'A', 2)}${w.i > 0.02 || (w.reg && w.i > 0.0088) ? ', das ist zu viel' : w.i < (w.reg ? 0.004 : 0.005) ? ', da leuchtet sie nur schwach' : ''}.`.replace('leuchtet sie', eine ? 'leuchtet sie' : 'leuchten sie'), formel, dazu, ok: passt, fix };
}

function bereich(p, von, bis, gut, text) {
  const r = p.props.r, ok = r >= von && r <= bis; return { kopf: ok ? `${R(r)} ${r === 1 ? 'passt' : 'passen'}` : `${R(gut)} passen besser`, text, ok, fix: ok ? null : einsetzen(p.id, 'r', gut, `${R(gut)} einsetzen`) };
}

const FRAGE = { led: 'Welcher Widerstand passt?', rgb: 'Welche Widerstände passen?', seg7: 'Welche Widerstände passen?', resistor: 'Welcher Wert passt?', fuse: 'Welche Sicherung passt?' };

// Ergebnis für die rechte Spalte, oder null, wenn sich nichts Sinnvolles sagen lässt. strom(p): höchster gemessener Strom
export function passend(c, id, { strom = () => 0, setzR } = {}) {
  const p = byId(c, id), frage = p && FRAGE[p.type]; if (!frage) return null; const k = new Kit(c), raus = (x) => x && { frage, ...x };
  const v = k.uno ? 5 : k.sourceV ?? 5;
  if (p.type === 'rgb' || p.type === 'seg7') {
    if (v < 3.4) return null; const r = (f, i) => R(vorR(v - LED[f].vf, i));
    return raus(p.type === 'seg7' ? { kopf: `${r('rot', 0.01)} je Balken`, text: `Jeder Balken ist eine rote LED und braucht einen eigenen Widerstand. An ${V(v)} fließen damit rund 10 mA je Balken, das ist hell genug und schont die Quelle.` }
      : { kopf: `Rot ${r('rot')}, Grün ${r('gruen')}, Blau ${r('blau')}`, text: `Rot braucht nur rund 2 V, Grün und Blau rund 3 V. An ${V(v)} bleibt bei Rot deshalb mehr Spannung übrig und der Widerstand muss größer sein.` });
  }
  if (p.type === 'fuse') {
    const i = strom(p); if (i < 0.001) return null; const gut = [0.1, 0.2, 0.5, 1, 2, 3].find((x) => x >= i * 1.5); if (!gut) return null; const ok = p.props.i === gut;
    return raus({ kopf: `${si(gut, 'A')} ${gut === 1 ? 'passt' : 'passen'}${ok ? '' : ' besser'}`, text: `Durch die Sicherung fließen bis zu ${si(i, 'A', 2)}. Der Nennstrom soll etwas darüber liegen. Ist er viel größer, schmilzt sie zu spät.`, ok, fix: ok ? null : einsetzen(p.id, 'i', gut, `${si(gut, 'A')} einsetzen`) });
  }
  const w = ledWert(c, p, k); if (w) return raus(ledText(w, p, setzR));
  if (p.type === 'led') {
    if (!k.loose(p, 0) && !k.loose(p, 1)) return null; const vf = (LED[p.props.color] || LED.rot).vf, u = v - vf; if (u < 0.25) return raus(ledText({ zuwenig: true, v, vf, leds: [{ p, t: 0 }] }, p)); const r = vorR(u);
    return raus({ kopf: `${R(r)} passen`, text: `Von ${V(v)} braucht die ${FARBE[p.props.color] || 'rote'} LED rund ${V(vf)}. Für den Widerstand bleiben ${V(u)}. Mit ${R(r)} fließen höchstens ${si(u / r, 'A', 2)}, üblich sind bis zu 20 mA.`, formel: `${V(u)} : ${si(ZIEL, 'A', 2)} = ${si(u / ZIEL, 'Ω', 3)}`, dazu: stufe(u / ZIEL, r) });
  }
  // Widerstände mit anderer Aufgabe
  const { gnd, pins } = k.roles(), n = [k.net(p, 0), k.net(p, 1)], v5 = k.pinNet('5V'), schiene = (x) => gnd.has(x) || x === v5;
  for (const t of [0, 1]) {
    const hier = k.partsAt(n[t]).filter(({ p: q }) => q.id !== p.id), da = (typ, a) => hier.find(({ p: q, k: x }) => q.type === typ && (a === undefined || x === a))?.p, fuehler = da('ldr') || da('ntc');
    if (schiene(n[1 - t]) && pins.has(n[t]) && fuehler) return raus(bereich(p, 4700, 22000, 10000, fuehler.type === 'ldr' ? 'Der Teiler unterscheidet am besten, wenn beide Widerstände ähnlich groß sind. Der Lichtsensor hat rund 10 kΩ bei Dämmerlicht. Für helles Licht darf der Wert kleiner sein.' : 'Der Teiler unterscheidet am besten, wenn beide Widerstände ähnlich groß sind. Der Fühler hat 10 kΩ bei 25 °C.'));
    if (schiene(n[1 - t]) && pins.has(n[t]) && (da('button') || da('reed'))) return raus(bereich(p, 4700, 100000, 10000, 'Er hält den Pin in Ruhe auf einem festen Pegel. Bei 10 kΩ und 5 V fließen beim Drücken nur 0,5 mA. Ein viel kleinerer Wert verschwendet Strom, ein viel größerer macht den Pin empfindlich für Störungen.'));
    if (da('mosfet', 0)) return raus(schiene(n[1 - t]) ? bereich(p, 4700, 100000, 10000, 'Er zieht das Gate auf 0 V, solange der Pin noch nichts vorgibt. So bleibt der MOSFET beim Einschalten sicher aus.') : bereich(p, 100, 1000, 220, 'Das Gate nimmt nur beim Umschalten kurz Strom auf. Der Widerstand begrenzt diesen Stoß, damit der Pin ihn verträgt.'));
    const tr = da('npn', 1); if (tr && pins.has(n[1 - t])) {
      const i = strom(tr); if (i < 0.001) return raus({ kopf: '1 kΩ ist ein guter Anfang', text: 'An der Basis bleiben rund 0,7 V, mit 1 kΩ fließen aus einem Pin dann rund 4 mA. Sobald der Transistor schaltet, rechnet Voltagee mit dem gemessenen Strom.', fix: p.props.r === 1000 ? null : einsetzen(p.id, 'r', 1000, '1 kΩ einsetzen') });
      const gut = Math.max(220, darunter(4.3 / (i / 10))), eng = i > 0.2; return raus({ ...bereich(p, 220, 2 * gut, gut, `Der Transistor schaltet ${si(i, 'A', 2)}. In die Basis soll ein Zehntel davon fließen, mindestens ein Zwanzigstel, damit er ganz durchschaltet. Von 5 V bleiben am Widerstand 4,3 V.${eng ? ' Mehr als 20 mA soll ein Pin nicht liefern, ein MOSFET ist hier besser.' : ''}`), formel: `4,3 V : ${si(i / 10, 'A', 2)} = ${si(43 / i, 'Ω', 3)}` });
    }
  }
  return null;
}
