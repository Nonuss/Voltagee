// Plansprache für KI: Teile mit Namen, dazu nur, was womit verbunden ist. Liest, prüft und legt Pläne, ohne Oberfläche.
import { CATALOG, defaults, si } from '../parts/catalog.js';
import { SHAPE } from '../core/terminals.js';
import { UNO_PINS } from '../core/elements.js';
import { buildNetlist } from '../core/netlist.js';
import { sockets } from '../core/edit.js';
import { DEFAULT_CODE } from '../core/build.js';
import { lege, LegeFehler, QUELLEN } from './legen.js';

// Namen der Anschlüsse, der erste gilt, die übrigen werden auch verstanden
const PM = [['plus', '+', 'anode', 'a', 'pos', '1'], ['minus', '-', 'kathode', 'cathode', 'k', 'neg', '2']], ZWEI = [['1', 'a', 'links'], ['2', 'b', 'rechts']];
export const ANSCHLUSS = {
  led: PM, diode: PM, zener: PM, elko: PM, buzzer: PM, battery: PM, lab: PM, ac: [['1', 'ausgang', 'plus'], ['2', 'bezug', 'minus']], motor: PM.map((x) => [...x]), lamp: ZWEI, piezo: ZWEI,
  resistor: ZWEI, coil: ZWEI, kerko: ZWEI, fuse: ZWEI, ldr: ZWEI, ntc: ZWEI, meter: [['rot', '1', 'plus', 'v'], ['schwarz', '2', 'minus', 'com']],
  pot: [['links', '1'], ['mitte', 'schleifer', '2', 'wiper'], ['rechts', '3']], slide: [['links', '1'], ['mitte', 'com', '2'], ['rechts', '3']],
  button: [['1', 'a', '1a', 'links'], ['2', 'b', '2a', 'rechts'], ['1b'], ['2b']],
  rgb: [['rot', 'r'], ['kathode', 'minus', 'gnd', 'k'], ['gruen', 'grün', 'g'], ['blau', 'b']],
  npn: null, pnp: [['c', 'kollektor'], ['b', 'basis'], ['e', 'emitter']], mosfet: [['gate', 'g'], ['drain', 'd'], ['source', 's']], tmp36: [['plus', 'vcc', '5v', '1'], ['signal', 'out', '2'], ['gnd', 'minus', '3']],
  ne555: [['gnd', '1'], ['trigger', '2'], ['ausgang', 'out', '3'], ['reset', '4'], ['steuerung', 'control', '5'], ['schwelle', 'threshold', '6'], ['entladen', 'discharge', '7'], ['vcc', '8', 'plus']],
  seg7: [['e'], ['d'], ['kathode', 'gnd', 'minus'], ['c'], ['punkt', 'dp'], ['g'], ['f'], ['kathode2'], ['a'], ['b']],
  relay: [['spule1', 'plus'], ['spule2', 'minus'], ['com'], ['no'], ['nc']], sonar: [['vcc', 'plus', '5v'], ['trig'], ['echo'], ['gnd', 'minus']], lcd: [['gnd', 'minus'], ['vcc', 'plus', '5v'], ['sda'], ['scl']], servo: [['gnd', 'minus', 'braun'], ['vcc', 'plus', '5v', 'rot'], ['signal', 'orange']],
  trafo: [['p1'], ['p2'], ['s1'], ['s2']],
  hc595: [['qb', '1', 'q1'], ['qc', '2', 'q2'], ['qd', '3', 'q3'], ['qe', '4', 'q4'], ['qf', '5', 'q5'], ['qg', '6', 'q6'], ['qh', '7', 'q7'], ['gnd', '8', 'minus'], ['weiter', '9', 'qhs', "qh'", 'q7s'], ['loeschen', '10', 'srclr', 'mr', 'löschen'], ['takt', '11', 'srclk', 'shcp', 'clock'], ['uebernahme', '12', 'rclk', 'stcp', 'latch', 'übernahme'], ['oe', '13'], ['daten', '14', 'ser', 'ds', 'data'], ['qa', '15', 'q0'], ['vcc', '16', 'plus', '5v']],
  l293d: [['en12', '1', 'freigabe12'], ['ein1', '2', '1a', 'in1'], ['aus1', '3', '1y', 'out1'], ['gnd', '4', 'minus'], ['gnd2', '5'], ['aus2', '6', '2y', 'out2'], ['ein2', '7', '2a', 'in2'], ['vmotor', '8', 'vcc2', 'vs'], ['en34', '9', 'freigabe34'], ['ein3', '10', '3a', 'in3'], ['aus3', '11', '3y', 'out3'], ['gnd3', '12'], ['gnd4', '13'], ['aus4', '14', '4y', 'out4'], ['ein4', '15', '4a', 'in4'], ['vcc', '16', 'vcc1', 'plus', '5v']],
  pir: [['vcc', 'plus', '5v'], ['signal', 'out', 'ausgang'], ['gnd', 'minus']], joystick: [['gnd', 'minus'], ['vcc', 'plus', '5v'], ['x', 'vrx'], ['y', 'vry'], ['taste', 'sw', 'taster']], reed: ZWEI, solar: PM, stepper: [['in1', '1'], ['in2', '2'], ['in3', '3'], ['in4', '4'], ['gnd', 'minus'], ['vcc', 'plus', '5v']],
};
const NPN = [['c', 'kollektor'], ['b', 'basis'], ['e', 'emitter']];
export const anschluesse = (type, props) => (type === 'npn' ? (props?.model === 'PN2222A' ? [...NPN].reverse() : NPN) : ANSCHLUSS[type]);
const TYPNAMEN = { widerstand: 'resistor', poti: 'pot', potentiometer: 'pot', kondensator: 'kerko', capacitor: 'kerko', spule: 'coil', inductor: 'coil', transformator: 'trafo', transformer: 'trafo', sicherung: 'fuse', taster: 'button', knopf: 'button', schalter: 'slide', schiebeschalter: 'slide', switch: 'slide', relais: 'relay', rgbled: 'rgb', siebensegment: 'seg7', '7segment': 'seg7', display: 'lcd', lampe: 'lamp', summer: 'buzzer', lautsprecher: 'piezo', lichtsensor: 'ldr', thermistor: 'ntc', temperatursensor: 'tmp36', ultraschall: 'sonar', hcsr04: 'sonar', transistor: 'npn', bc547: 'npn', pn2222a: 'npn', irlz44n: 'mosfet', '555': 'ne555', timer: 'ne555', batterie: 'battery', netzgeraet: 'lab', wechselspannung: 'ac', multimeter: 'meter', diode: 'diode', zenerdiode: 'zener', arduino: 'uno', schieberegister: 'hc595', '74hc595': 'hc595', shiftregister: 'hc595', motortreiber: 'l293d', hbruecke: 'l293d', l293: 'l293d', bewegungsmelder: 'pir', hcsr501: 'pir', ky023: 'joystick', reedkontakt: 'reed', magnetschalter: 'reed', solarzelle: 'solar', solarmodul: 'solar', schrittmotor: 'stepper', '28byj48': 'stepper', uln2003: 'stepper' };
const PROPNAMEN = { farbe: 'color', wert: '*', value: '*', ohm: 'r', widerstand: 'r', kapazitaet: 'c', spannung: 'v', temperatur: 'temp', abstand: 'dist', helligkeit: 'lux', stellung: 'pos', typ2: 'model', modell: 'model', modus: 'mode', frequenz: 'freq', amplitude: 'amp', strom: 'i', bewegung: 'move', sonne: 'sun', licht: 'sun' };
const HAUPT = { resistor: 'r', pot: 'r', elko: 'c', kerko: 'c', coil: 'l', fuse: 'i', zener: 'vz', battery: 'v', lab: 'v', lamp: 'v', led: 'color', diode: 'model', npn: 'model', ldr: 'lux', ntc: 'temp', tmp36: 'temp', sonar: 'dist', ac: 'amp', trafo: 'ratio', solar: 'sun', pir: 'zeit' };
const FARBNAMEN = { red: 'rot', green: 'gruen', 'grün': 'gruen', yellow: 'gelb', blue: 'blau', white: 'weiss', 'weiß': 'weiss' };
export const TYPEN = Object.keys(CATALOG).filter((t) => !['uno', 'board'].includes(t));
const klein = (s) => String(s).toLowerCase().trim(), glatt = (s) => klein(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[\s_-]/g, '');
const kurz = (s) => String(s).replace(/[<>&"'`]/g, '').slice(0, 60);
const VOR = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, '': 1, k: 1e3, K: 1e3, M: 1e6 };
export function zahl(v) { // 220, "4,7k", "4k7", "100nF"
  if (typeof v === 'number') return v; const s = String(v).trim().replace(',', '.'); let m = s.match(/^(\d+)([kKMR])(\d+)$/); if (m) return +`${m[1]}.${m[3]}` * (m[2] === 'R' ? 1 : VOR[m[2]]);
  m = s.match(/^(-?\d*\.?\d+(?:e-?\d+)?)\s*([pnuµμmkKM]?)\s*(?:Ω|ohm|Ohm|R|F|H|V|A|Hz|cm|lux|Lux|°C|C)?$/); return m ? +m[1] * VOR[m[2]] : NaN;
}
const nah = (w, L) => { const d = (a, b) => { const D = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 0; j <= b.length; j++) D[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return D[a.length][b.length]; }; const b = L.map((x) => [d(glatt(w), glatt(x)), x]).sort((x, y) => x[0] - y[0])[0]; return b && b[0] <= Math.max(1, w.length / 3) ? b[1] : null; };

function werte(name, type, roh, melde) {
  const out = defaults(type), F = CATALOG[type].fields || [];
  for (const [k0, v0] of Object.entries(roh)) {
    const g = glatt(k0); if (['typ', 'type', 'name', 'stufe', 'warum'].includes(g)) continue; let k = PROPNAMEN[g] || k0; if (k === '*' || k0 === 'wert') k = HAUPT[type];
    const f = F.find((x) => x[0] === k) || F.find((x) => x[2] === 'preset' && Object.hasOwn(x[3][0][1], k)); if (!f) { melde('fehler', 'unbekannte-angabe', name, `${kurz(k0)} gibt es bei ${CATALOG[type].name} nicht.`, F.length ? `Möglich sind ${F.map((x) => x[0]).join(', ')}.` : 'Dieses Teil hat keine Einstellungen.'); continue; }
    const [, , kind, o] = f;
    if (kind === 'bool') { out[k] = v0 === true || ['true', 'ein', 'an', '1'].includes(klein(v0)); continue; }
    if (kind === 'preset') { const x = zahl(v0), t = o.find(([, q]) => Math.abs(q[k] - x) <= Math.abs(x) * 0.02) || o.find(([l]) => klein(l) === klein(v0)); if (t) Object.assign(out, t[1]); else melde('fehler', 'wert', name, `${kurz(v0)} gibt es für ${k} nicht.`, `Möglich sind ${o.map(([, q]) => q[k]).join(', ')}.`); continue; }
    if (kind === 'select') { const s = klein(v0), x = zahl(v0); let t = o.find(([q]) => klein(q) === (FARBNAMEN[s] || s)); if (!t && Number.isFinite(x)) t = o.find(([q]) => typeof q === 'number' && Math.abs(q - x) <= Math.abs(x) * 0.01); if (t) out[k] = t[0]; else { const Z = o.map(([q]) => q), n = Number.isFinite(x) && typeof Z[0] === 'number' ? Z.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)) : null; melde('fehler', 'wert', name, `${kurz(v0)} gibt es für ${k} nicht.`, n !== null ? `Der nächste Wert ist ${n}.` : `Möglich sind ${Z.slice(0, 12).join(', ')}.`); } continue; }
    const x = zahl(v0); if (!Number.isFinite(x) || x < o[0] || x > o[1]) melde('fehler', 'wert', name, `${kurz(v0)} liegt für ${k} außerhalb des Bereichs.`, `Erlaubt sind ${o[0]} bis ${o[1]}.`); else out[k] = x;
  }
  return out;
}
// Teil nach Namen finden. Gibt es von einer Art nur eines, gilt auch die Art, etwa sonar statt US1
export function teilNamens(plan, n) {
  const g = klein(n), t = plan.teile.find((x) => klein(x.name) === g); if (t) return t;
  const q = glatt(n), type = Object.hasOwn(CATALOG, q) ? q : Object.hasOwn(TYPNAMEN, q) ? TYPNAMEN[q] : null, L = type ? plan.teile.filter((x) => x.type === type) : []; return L.length === 1 ? L[0] : undefined;
}
const PINS = new Map(UNO_PINS.filter(([n]) => n !== 'NC').map(([n]) => [klein(n), n]));
function pinName(s) { const g = klein(s).replace(/^(uno|arduino)\./, '').replace(/^pin\s*/, ''); if (/^\d+$/.test(g)) return +g < 14 ? `D${+g}` : null; if (g === '3v3') return '3.3V'; if (g === '~') return null; return PINS.get(g) || PINS.get(g.replace(/^~/, '').replace(/^(\d+)$/, 'd$1')) || null; }

// Text oder Objekt in einen geprüften Plan verwandeln. Meldungen: { art, code, wo, text, hilfe }
export function lies(roh) {
  const meldungen = [], melde = (art, code, wo, text, hilfe) => { if (meldungen.length < 60) meldungen.push({ art, code, wo, text, ...(hilfe ? { hilfe } : {}) }); }; let j = roh;
  const ende = (plan = null) => ({ plan: meldungen.some((m) => m.art === 'fehler') ? null : plan, meldungen, roh: j });
  if (typeof roh === 'string') {
    if (roh.length > 200000) { melde('fehler', 'zu-gross', '', 'Der Plan ist zu lang.'); return ende(); }
    const block = roh.match(/```(?:json|voltagee)?\s*\n([\s\S]*?)```/), s = (block ? block[1] : roh.slice(Math.max(0, roh.indexOf('{')), roh.lastIndexOf('}') + 1 || undefined)).trim();
    try { j = JSON.parse(s); } catch (e) { const m = String(e.message).match(/position (\d+)/), z = m ? s.slice(0, +m[1]).split('\n').length : null; melde('fehler', 'json', '', `Das ist kein gültiges JSON${z ? `, Zeile ${z}` : ''}.`, 'Achte auf Beistriche, doppelte Anführungszeichen und auf \\n im Code. Der Code darf auch eine Liste von Zeilen sein.'); return ende(); }
  }
  if (!j || typeof j !== 'object' || Array.isArray(j)) { melde('fehler', 'form', '', 'Der Plan muss ein Objekt mit teile, verbindungen und code sein.'); return ende(); }
  const T = j.teile ?? j.parts, V = j.verbindungen ?? j.netze ?? j.connections ?? j.nets, liste = Array.isArray(T) ? T.map((t) => [t?.name, t]) : T && typeof T === 'object' ? Object.entries(T) : null;
  if (!liste?.length) { melde('fehler', 'form', 'teile', 'Unter teile steht nichts.', 'Beispiel: "teile": { "LED1": { "typ": "led", "color": "rot" } }'); return ende(); } if (!Array.isArray(V)) { melde('fehler', 'form', 'verbindungen', 'verbindungen fehlt oder ist keine Liste.', 'Beispiel: "verbindungen": [["D9", "R1.1"], ["R1.2", "LED1.plus"]]'); return ende(); }
  if (liste.length > 80) { melde('fehler', 'zu-gross', 'teile', 'Mehr als 80 Teile passen nicht auf ein Brett.'); return ende(); }
  const teile = [], nach = new Map(); let uno = null, brett = null;
  for (const [n0, d0] of liste) {
    const d = typeof d0 === 'string' ? { typ: d0 } : d0, name = String(n0 ?? '').trim(); if (!/^[A-Za-z_ÄÖÜäöüß][\wÄÖÜäöüß-]{0,23}$/.test(name)) { melde('fehler', 'name', kurz(name), 'Dieser Name geht nicht.', 'Nimm Buchstaben und Ziffern, zum Beispiel LED1.'); continue; } if (!d || typeof d !== 'object') { melde('fehler', 'form', name, 'Hier fehlt die Beschreibung des Teils.'); continue; }
    const t0 = String(d.typ ?? d.type ?? ''), g = glatt(t0), type = Object.hasOwn(CATALOG, t0) ? t0 : Object.hasOwn(CATALOG, g) ? g : Object.hasOwn(TYPNAMEN, g) ? TYPNAMEN[g] : null;
    if (!type) { const x = nah(t0, [...TYPEN, ...Object.keys(TYPNAMEN)]); melde('fehler', 'unbekanntes-teil', name, `Den Typ ${kurz(t0)} gibt es in Voltagee nicht.`, x ? `Meinst du ${TYPNAMEN[x] || x}?` : `Möglich sind ${TYPEN.join(', ')}.`); continue; }
    if (type === 'uno') { uno = { props: defaults('uno') }; continue; } if (type === 'board') { brett = String(d.size ?? d.groesse ?? '') === '830' ? '830' : null; continue; }
    if (nach.has(klein(name))) { melde('fehler', 'name', name, 'Diesen Namen gibt es zweimal.'); continue; }
    if (pinName(name) && !/^[DA]\d+$/i.test(name)) { melde('fehler', 'name', name, 'So heißt schon ein Pin des Arduino.', 'Gib dem Teil einen anderen Namen.'); continue; }
    const t = { name, type, props: werte(name, type, d, melde), stufe: Math.max(0, Math.min(40, d.stufe | 0)), warum: typeof d.warum === 'string' ? d.warum : '', netze: SHAPE[type].kind === 'fixed' ? SHAPE[type].pins.map(() => null) : SHAPE[type].def.map(() => null) }; teile.push(t); nach.set(klein(name), t);
  }
  if (String(j.brett) === '830') brett = '830';
  if (j.arduino) uno ||= { props: defaults('uno') };
  // Verbindungen zu Netzen zusammenfassen
  const gruppen = new Map(), wurzel = (x) => { while (gruppen.get(x) !== x) x = gruppen.get(x); return x; }, neu = (x) => { if (!gruppen.has(x)) gruppen.set(x, x); return x; }, eins = (a, b) => { a = wurzel(neu(a)); b = wurzel(neu(b)); if (a !== b) gruppen.set(b, a); }, info = new Map(), warum = new Map(), pst = new Map();
  for (const [vi, v0] of V.slice(0, 400).entries()) {
    const v = Array.isArray(v0) ? { an: v0 } : typeof v0 === 'string' ? { an: v0.split(/\s*(?:->|=>|–|=|,)\s*/) } : v0 && typeof v0 === 'object' ? { ...v0, an: v0.an ?? v0.enden ?? [v0.von ?? v0.from, v0.nach ?? v0.zu ?? v0.to] } : null, wo = `verbindungen[${vi}]`; if (!v || !Array.isArray(v.an) || v.an.length < 2) { melde('fehler', 'verbindung', wo, 'Eine Verbindung braucht mindestens zwei Enden.'); continue; }
    let erst = null; for (const e0 of v.an) {
      const e = String(e0 ?? '').trim(), pin = pinName(e); let id = null;
      if (pin) { uno ||= { props: defaults('uno') }; id = `uno.${pin}`; info.set(id, { pin }); pst.set(pin, Math.min(pst.get(pin) ?? 99, v.stufe | 0)); }
      else { const i = e.indexOf('.'), t = nach.get(klein(i < 0 ? e : e.slice(0, i))), a = i < 0 ? '' : klein(e.slice(i + 1)); if (!t) { const x = nah(i < 0 ? e : e.slice(0, i), [...nach.values()].map((q) => q.name)); if (!liste.some(([q]) => klein(q) === klein(i < 0 ? e : e.slice(0, i)))) melde('fehler', 'unbekanntes-ende', wo, `${kurz(e)} ist weder ein Teil noch ein Pin.`, x ? `Meinst du ${x}?` : 'Teile schreibst du als Name.Anschluss, Pins als D9, A0, GND oder 5V.'); continue; }
        const L = anschluesse(t.type, t.props), k = L.findIndex((q) => q.includes(a)); if (k < 0) { melde('fehler', 'anschluss', `${t.name}`, a ? `${CATALOG[t.type].name} hat keinen Anschluss ${kurz(a)}.` : 'Hier fehlt, welcher Anschluss gemeint ist.', `Möglich sind ${L.map((q) => q[0]).join(', ')}.`); continue; } id = `${t.name}.${k}`; info.set(id, { teil: t, k }); }
      neu(id); if (erst) eins(erst, id); else erst = id;
    }
    if (erst && typeof v.warum === 'string') warum.set(erst, v.warum);
  }
  if (meldungen.some((m) => m.art === 'fehler')) return ende();
  for (const t of teile) for (const [a, b] of SHAPE[t.type].links || []) { const x = `${t.name}.${a}`, y = `${t.name}.${b}`; if (gruppen.has(x) || gruppen.has(y)) { eins(x, y); info.set(x, { teil: t, k: a }); info.set(y, { teil: t, k: b }); } }
  for (const [a, b] of [['GND', 'GND2'], ['GND', 'GND3'], ['5V', 'IOREF'], ['A4', 'SDA'], ['A5', 'SCL']]) { const x = `uno.${a}`, y = `uno.${b}`; if (gruppen.has(y)) { eins(x, y); info.set(x, { pin: a }); pst.set(a, Math.min(pst.get(a) ?? 99, pst.get(b) ?? 99)); } }
  const netze = new Map(); for (const x of gruppen.keys()) { const w = wurzel(x), e = info.get(x); if (!netze.has(w)) netze.set(w, { enden: [], pins: [], pinStufe: {}, rolle: null, name: '', warum: '' }); const n = netze.get(w); n.enden.push(e); if (e.pin) { n.pins.push(e.pin); n.pinStufe[e.pin] = pst.get(e.pin) ?? 0; } else e.teil.netze[e.k] = n; n.warum ||= warum.get(x) || ''; }
  const N = [...netze.values()], name = (e) => (e.pin ? e.pin.replace(/^D(?=\d)/, 'Pin ') : `${e.teil.name}.${anschluesse(e.teil.type, e.teil.props)[e.k][0]}`); for (const n of N) { n.name = name(n.enden.find((e) => e.pin) || n.enden[0]); n.pins = [...new Set(n.pins)].filter((p) => !/^GND\d|^IOREF$/.test(p) && !(p === 'SDA' && n.pins.includes('A4')) && !(p === 'SCL' && n.pins.includes('A5'))); }
  for (const n of N) { const ab = Math.min(...n.enden.filter((e) => e.teil).map((e) => e.teil.stufe)); if (Number.isFinite(ab)) for (const p of n.pins) n.pinStufe[p] = Math.max(n.pinStufe[p] ?? 0, ab); }
  // Wer ist Plus, wer Minus?
  const quelle = teile.find((t) => ['battery', 'lab'].includes(t.type)) || teile.find((t) => ['ac', 'solar'].includes(t.type)); const gnd = uno ? N.find((n) => n.pins.includes('GND')) : quelle?.netze[1], plus = uno ? N.find((n) => n.pins.includes('5V')) : quelle?.type === 'ac' ? null : quelle?.netze[0];
  if (gnd && gnd === plus) melde('fehler', 'kurzschluss', gnd.name, 'Plus und Minus sind direkt verbunden. Das ist ein Kurzschluss.', 'Trenne die beiden Netze.'); if (gnd) gnd.rolle = 'gnd'; if (plus) plus.rolle = 'plus'; if (uno && N.some((n) => n !== plus && n !== gnd && n.pins.includes('5V'))) melde('fehler', 'intern', '', '5V steckt in zwei Netzen.');
  for (const p of ['3.3V', 'VIN']) { const n = N.find((x) => x.pins.includes(p)); if (n && n === gnd) melde('fehler', 'kurzschluss', p, `${p} ist direkt mit GND verbunden. Das ist ein Kurzschluss.`); } for (const t of teile) if (QUELLEN.includes(t.type) && t.netze[0] && t.netze[0] === t.netze[1]) melde('fehler', 'kurzschluss', t.name, 'Plus und Minus sind direkt verbunden. Das ist ein Kurzschluss.');
  for (const t of teile) { const L = anschluesse(t.type, t.props); if (!t.netze.some(Boolean)) melde('fehler', 'lose', t.name, 'Dieses Teil ist nirgends angeschlossen.', `Anschlüsse: ${L.map((q) => q[0]).join(', ')}.`); else if (SHAPE[t.type].kind !== 'fixed' && t.type !== 'joystick') t.netze.forEach((n, k) => { if (!n || n.enden.length < 2) melde('fehler', 'offen', `${t.name}.${L[k][0]}`, 'Dieser Anschluss hängt in der Luft.', 'Jedes Teil mit zwei Beinen braucht an beiden eine Verbindung.'); }); }
  if (!uno && !quelle) melde('fehler', 'quelle', '', 'Es fehlt eine Stromquelle.', 'Verbinde Pins des Arduino oder nimm ein Teil vom Typ battery oder lab.');
  for (const L of Array.isArray(j.reihen) ? j.reihen.slice(0, 12) : []) { // Teile, die der Reihe nach nebeneinander sitzen sollen
    const r = Array.isArray(L) ? L.map((x) => nach.get(klein(x))) : []; if (r.length < 2 || r.some((t) => !t || t.reihe || SHAPE[t.type].kind === 'leads') || new Set(r).size < r.length) { melde('warnung', 'reihe', 'reihen', 'Eine Reihe wurde übergangen.', 'Eine Reihe ist eine Liste mit mindestens zwei Namen von Teilen auf dem Brett. Jedes Teil darf nur einmal vorkommen.'); continue; } r.forEach((t, i) => { t.reihe = { r, i }; });
  }
  const c0 = j.code, code = Array.isArray(c0) ? c0.map(String).join('\n') : typeof c0 === 'string' ? c0 : ''; if (uno && !code.trim()) melde('warnung', 'code', 'code', 'Der Arduino hat kein Programm.', 'Gib unter code einen vollständigen Sketch mit setup() und loop() an.');
  return ende({ titel: String(j.titel ?? j.title ?? '').replace(/[<>]/g, '').slice(0, 80), teile, netze: N, uno, brett, code: code.slice(0, 40000), proben: Array.isArray(j.proben ?? j.tests) ? (j.proben ?? j.tests).slice(0, 40) : [] });
}

// Plan legen: liefert den Aufbau und dazu, wo jedes Teil steckt
export function baue(plan, opt) {
  try {
    const L = lege(plan, opt); L.c.code = plan.uno ? plan.code || DEFAULT_CODE : plan.code; const S = sockets(L.c), hk = (x, y) => S.get(`${Math.round(x * 100)},${Math.round(y * 100)}`)?.name?.replace(/^D(?=\d)/, 'Pin ') || 'frei', nl = buildNetlist(L.c), lage = {}, namen = new Map();
    for (const t of plan.teile) { namen.set(t.o.id, t.name); const A = anschluesse(t.type, t.props); lage[t.name] = Object.fromEntries(nl.partCt.get(t.o.id).map((ct, k) => [A[k]?.[0] ?? k, hk(ct.x, ct.y)])); }
    return { ok: true, c: L.c, wege: L.wege, namen, lage, kabel: L.c.wires.map((w) => `${hk(...w.a)} nach ${hk(...w.b)}, ${w.color}`), kosten: L.kosten };
  } catch (e) { if (!(e instanceof LegeFehler)) throw e; return { ok: false, meldung: { art: 'fehler', code: 'platz', wo: '', text: e.message, hilfe: 'Der Plan ist zu groß für ein Steckbrett mit 830 Löchern. Teile ihn auf oder spar Teile ein.' } }; }
}

// Den Aufbau auf der Werkbank als Plan ausgeben, damit eine KI damit weiterarbeiten kann
export function alsPlan(c, titel = '') {
  const nl = buildNetlist(c), KURZ = { resistor: 'R', led: 'LED', button: 'TASTER', slide: 'SCHALTER', pot: 'POTI', elko: 'C', kerko: 'C', coil: 'L', diode: 'D', zener: 'Z', npn: 'Q', pnp: 'Q', mosfet: 'Q', buzzer: 'SUMMER', piezo: 'PIEZO', battery: 'BAT', lab: 'NETZ', ac: 'AC', lamp: 'LAMPE', motor: 'MOTOR', servo: 'SERVO', sonar: 'SONAR', lcd: 'LCD', ldr: 'LDR', ntc: 'NTC', tmp36: 'TMP', relay: 'RELAIS', fuse: 'SI', rgb: 'RGB', seg7: 'ZIFFER', ne555: 'IC', trafo: 'TRAFO', meter: 'MESS', hc595: 'IC', l293d: 'IC', pir: 'MELDER', joystick: 'JOY', reed: 'REED', solar: 'SOLAR', stepper: 'SCHRITT' }, z = {}, teile = {}, namen = new Map(); let uno = null;
  for (const p of c.parts) { if (p.type === 'board') continue; if (p.type === 'uno') { uno = p; continue; } const k = KURZ[p.type] || 'X', name = `${k}${(z[k] = (z[k] || 0) + 1)}`, d = defaults(p.type), t = { typ: p.type }; for (const q in p.props) if (JSON.stringify(p.props[q]) !== JSON.stringify(d[q])) t[q] = p.props[q]; teile[name] = t; namen.set(p.id, [name, p]); }
  const verbindungen = []; for (const n of nl.nets) { const e = []; for (const ct of n.contacts) { if (!ct.part) continue; if (ct.part === uno?.id) { const q = UNO_PINS[ct.term][0]; if (q !== 'NC') e.push(q); continue; } const [name, p] = namen.get(ct.part), A = anschluesse(p.type, p.props); e.push(`${name}.${A[ct.term][0]}`); } let L = [...new Set(e)];
    for (const [name, p] of namen.values()) for (const [x, y] of SHAPE[p.type].links || []) { const A = anschluesse(p.type, p.props), doppelt = `${name}.${A[y][0]}`; if (L.includes(`${name}.${A[x][0]}`)) L = L.filter((q) => q !== doppelt); } // Innen verbundene Beine nur einmal nennen
    if (L.includes('GND')) L = L.filter((x) => !/^GND\d$/.test(x)); if (L.includes('5V')) L = L.filter((x) => x !== 'IOREF'); if (L.includes('A4')) L = L.filter((x) => x !== 'SDA'); if (L.includes('A5')) L = L.filter((x) => x !== 'SCL'); if (L.some((x) => /^(\d|[AD]\d|GND|5V|3\.3V|VIN)/.test(x)) ? L.length > 1 : L.length > 1) verbindungen.push(L.sort((a, b) => a.includes('.') - b.includes('.'))); }
  return { titel, teile, verbindungen, ...(uno ? { code: (c.code || '').split('\n') } : {}) };
}
const WARUM = { quelle: { gnd: 'GND kommt auf die blaue Schiene. So erreichst du es überall am Brett.', plus: '5 V kommen auf die rote Schiene.' }, bruecke: { gnd: 'Verbindet die obere mit der unteren blauen Schiene.', plus: 'Verbindet die obere mit der unteren roten Schiene.' }, schiene: { gnd: 'Zurück zum Minuspol, damit der Kreis geschlossen ist.', plus: 'Von hier kommt die Versorgung.' } };
const sicher = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Reihenfolge zum Nachbauen, zu jedem Teil und Kabel ein Satz
export function schritte(plan, bau) {
  const wie = (e) => (e.pin ? (/^D\d/.test(e.pin) ? `Pin ${e.pin.slice(1)}` : /^A\d/.test(e.pin) ? `Pin ${e.pin}` : e.pin) : e.teil.name);
  return bau.wege.map((w) => {
    const why = w.t ? sicher(w.t.warum) || CATALOG[w.t.type].info : !w.n ? (w.o.type === 'uno' ? 'Er liefert die 5 V und führt später deinen Code aus.' : 'Darauf steckst du alles zusammen. Fünf Löcher nebeneinander sind innen verbunden.') : WARUM[w.art]?.[w.n.rolle] || sicher(w.n.warum) || `Verbindet ${[...new Set(w.n.enden.map(wie))].slice(0, 4).join(', ').replace(/, ([^,]*)$/, ' und $1')}.`;
    return { kind: w.n ? 'wire' : 'part', id: w.o.id, why, stufe: w.stufe };
  });
}
export { si };
