// Der Helfer: findet heraus, was in einem Aufbau fehlt oder gefährlich ist, und bietet passende Handgriffe an
import { Kit, PASS, LIMIT, ledR } from './kit.js';
import { NEEDS, can, hook, program, flyback, divider, polarity, recipe } from './recipes.js';
import { devices, usedPins, mentions, num, isPwm, writeProgram } from './program.js';
import { CATALOG, pinNames, si, nextR } from '../parts/catalog.js';
import { LED, UNO_IO, UNO_IDX } from '../core/elements.js';
import { autoPlace } from '../core/place.js';
import { byId, remove, flip, isWire, freeIn, setEnd, sockets, occupancy, ends } from '../core/edit.js';
import { ledWert, passend } from './passend.js';
import { DEFAULT_CODE } from '../core/build.js';
import { key, dist } from '../core/geom.js';

// Meldungen können Text aus fremdem Code enthalten
const plain = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const name = (p) => CATALOG[p.type].name, blank = (code) => !code?.trim() || code.replace(/\/\/[^\n]*|\s/g, '') === DEFAULT_CODE.replace(/\/\/[^\n]*|\s/g, '');
const THE = { led: 'die LED', rgb: 'die RGB-LED', seg7: 'die Anzeige', lcd: 'das Display', lamp: 'die Lampe', buzzer: 'den Summer', piezo: 'den Lautsprecher', motor: 'den Motor', servo: 'den Servo', button: 'den Taster', slide: 'den Schalter', relay: 'das Relais', pot: 'das Potentiometer', ldr: 'den Lichtsensor', ntc: 'den Temperaturfühler', tmp36: 'den Temperatursensor', sonar: 'den Ultraschallsensor', elko: 'den Elko', kerko: 'den Kondensator', resistor: 'den Widerstand', coil: 'die Spule', diode: 'die Diode', zener: 'die Zenerdiode', npn: 'den Transistor', pnp: 'den Transistor', mosfet: 'den MOSFET', ne555: 'den NE555', trafo: 'den Transformator', meter: 'das Multimeter', fuse: 'die Sicherung', battery: 'die Batterie', lab: 'das Netzgerät', ac: 'die Wechselspannung' };
const HOW = {
  led: 'Sie braucht einen Weg vom Pluspol über einen Vorwiderstand zur Anode und von der Kathode zurück zu GND.', rgb: 'Das längste Bein gehört an GND. Jede Farbe bekommt einen eigenen Widerstand und einen PWM-Pin.', seg7: 'Jeder Balken ist eine LED und braucht einen eigenen Widerstand. Die Mitte gehört an GND.', lcd: 'Es braucht GND, 5 V und die zwei Datenleitungen SDA an A4 und SCL an A5.',
  motor: 'Er zieht mehr Strom, als ein Pin liefern darf. Ein MOSFET schaltet ihn, eine Diode fängt die Spannungsspitze beim Abschalten ab.', relay: 'Seine Spule zieht rund 70 mA, zu viel für einen Pin. Ein MOSFET schaltet sie, eine Diode schützt ihn.', lamp: 'Kalt zieht eine Glühlampe viel mehr Strom, als ein Pin liefern darf. Ein MOSFET schaltet sie.', servo: 'Braun gehört an GND, Rot an 5 V, Orange an einen Pin für das Signal.', button: 'Eine Seite gehört an einen Pin, die andere an GND. Den Rest macht INPUT_PULLUP im Code.', slide: 'Die Mitte gehört an einen Pin, links an GND und rechts an 5 V.',
  pot: 'Außen gehören 5 V und GND hin, die Mitte an einen analogen Eingang.', ldr: 'Der Arduino misst nur Spannungen. Mit einem 10-kΩ-Widerstand wird aus dem Sensor ein Spannungsteiler.', ntc: 'Der Arduino misst nur Spannungen. Mit einem 10-kΩ-Widerstand wird aus dem Fühler ein Spannungsteiler.', tmp36: 'Er braucht 5 V, GND und mit der Mitte einen analogen Eingang.', sonar: 'Er braucht 5 V, GND und zwei Pins: einen für den Ruf und einen für das Echo.', buzzer: 'Plus gehört an einen Pin, Minus an GND.', piezo: 'Ein Bein gehört an einen Pin, das andere an GND.',
  elko: 'Das lange Bein gehört an Plus, der helle Streifen an Minus.', kerko: 'Er sitzt meist zwischen Plus und GND, nah an einem Chip.', npn: 'Der Emitter gehört an GND, die Basis über einen Widerstand an einen Pin, der Kollektor an die Last.', mosfet: 'Source gehört an GND, das Gate an einen Pin, Drain an die Last.', ne555: 'Zwei Widerstände und ein Kondensator geben den Takt vor.', resistor: 'Er wirkt erst, wenn Strom durch ihn fließt.', diode: 'Strom fließt nur in Richtung des Rings.', coil: 'Sie baut erst mit Strom ein Magnetfeld auf.', meter: 'Halte Rot und Schwarz an die zwei Stellen, zwischen denen du messen willst.', trafo: 'Links gehört eine Wechselspannung hin, rechts das, was sie versorgen soll.', fuse: 'Sie gehört in Reihe zwischen Plus und den Rest der Schaltung.', zener: 'Sie wird mit dem Ring an Plus und immer mit einem Widerstand davor eingebaut.', pnp: 'Der Emitter gehört an Plus, der Kollektor an die Last, die Basis über einen Widerstand an den Schalter.',
};
const peak = new Map(); let peakKey = null;
function track(sim) { if (peakKey !== sim.nl) { peakKey = sim.nl; peak.clear(); } for (const e of sim.els) { const a = Math.max(...Array.from(e.mean, (x, k) => Math.max(Math.abs(x), (e.q.alt[k] ? e.q.r[k] : e.rms[k]) * 0.98))); const o = peak.get(e.part.id); if (!o || a > o.a) peak.set(e.part.id, { a, t: sim.t }); else if (sim.t - o.t > 4) peak.set(e.part.id, { a: a, t: sim.t }); } }
const pk = (p) => peak.get(p.id)?.a || 0;

export function advise({ c, sim, codeError, sound }) {
  const out = [], push = (id, level, title, text, o = {}) => out.push({ id, level, title, text, fixes: [], ...o });
  if (!c.parts.length || !sim.nl) return [];
  const k = new Kit(c), u = k.uno, src = k.source || k.of('ac')[0]; track(sim); const done = new Set();
  const safe = (label, f, extra) => ({ label, run: (cc) => { const kk = new Kit(cc); return f(kk, cc); }, ...extra });
  const P = (kk, p) => byId(kk.c, p.id);
  const withCode = (label, f) => safe(label, (kk, cc) => { const auto = blank(cc.code) || cc.auto === cc.code; const r = f(kk, cc); if (auto || !usedPins(new Kit(cc)).every(({ pin }) => mentions(cc.code, pin))) { if (program(cc)) cc.auto = cc.code; } return r; });

  // Programm
  if (u && codeError) push('code', 'fehler', `Fehler im Code, Zeile ${codeError.line}`, plain(codeError.msg), { fixes: [{ label: 'Zeile zeigen', act: (a) => a.code(codeError.line) }] });
  else if (u && sim.uno.halted) push('halt', 'fehler', 'Das Programm ist stehen geblieben', `Zeile ${sim.uno.halted.line}: ${plain(sim.uno.halted.msg)}`, { fixes: [{ label: 'Zeile zeigen', act: (a) => a.code(sim.uno.halted.line) }] });

  // Quelle
  const real = c.parts.filter((p) => p.type !== 'board');
  if (!u && !src && real.length) { push('quelle', 'fehler', 'Es fehlt eine Stromquelle', 'Ohne Spannung bewegt sich keine Ladung. Ein Arduino liefert 5 V und kann schalten, eine Batterie liefert einfach nur Strom.', { lex: 'stromkreis', fixes: [safe('Arduino einsetzen', (kk, cc) => { const p = autoPlace(cc, 'uno'); return [p.id]; }), safe('Batterie einsetzen', (kk, cc) => [autoPlace(cc, 'battery').id])] }); return out; }
  if (u && !u.props.usb && !sim.unoEl?.on) push('usb', 'fehler', 'Der Arduino hat keinen Strom', 'Steck das USB-Kabel ein. Ohne Strom läuft kein Programm.', { targets: [u.id], fixes: [safe('USB-Kabel einstecken', (kk) => { kk.uno.props.usb = true; })] });
  if (u && sim.st(u.id).trip) push('trip', 'fehler', 'Der Arduino hat abgeschaltet', 'Aus dem USB-Anschluss wurden mehr als 0,5 A gezogen. Eine Sicherung am Arduino hat ihn geschützt. Behebe die Ursache und starte ihn neu.', { targets: [u.id], lex: 'kurzschluss', fixes: [{ label: 'Neu starten', act: () => { sim.st(u.id).trip = false; sim.resetUno(); } }] });

  // Kurzschluss: Plus und Minus einer Quelle im selben Netz
  const shorts = []; if (u) for (const pn of ['5V', '3.3V']) if (k.pinNet(pn) === k.pinNet('GND')) shorts.push([u, () => new Kit(c), (kk) => kk.pinNet(pn) === kk.pinNet('GND'), `${pn.replace('V', ' V').replace('.', ',')} und GND am Arduino`]);
  for (const p of c.parts) if (['battery', 'lab', 'ac'].includes(p.type) && k.net(p, 0) === k.net(p, 1)) shorts.push([p, null, (kk) => kk.net(P(kk, p), 0) === kk.net(P(kk, p), 1), `Plus und Minus von ${name(p)}`]);
  for (const [p, , test, what] of shorts) { const w = c.wires.filter((x) => { const cc = { parts: c.parts, wires: c.wires.filter((y) => y !== x) }; return !test(new Kit(cc)); }); const bad = w.at(-1); push(`kurz-${p.id}`, 'fehler', 'Kurzschluss', `${what} sind direkt verbunden. Ohne Widerstand dazwischen fließt so viel Strom, dass Kabel heiß werden und Teile kaputtgehen.`, { lex: 'kurzschluss', targets: bad ? [bad.id] : [p.id], fixes: bad ? [safe('Dieses Kabel entfernen', (kk, cc) => { remove(cc, [bad.id]); })] : [] }); }
  const short = shorts.length > 0;

  // 9 V am 5-V-Pin
  if (u && !short) for (const p of c.parts) if (['battery', 'lab'].includes(p.type) && p.props.v > 5.5 && k.net(p, 0) === k.pinNet('5V')) push('fuenf', 'fehler', `${si(p.props.v, 'V')} am 5-V-Pin zerstören den Arduino`, 'Der 5-V-Pin umgeht den Spannungsregler. Mehr als 5,5 V gehören an VIN, dort macht der Regler 5 V daraus.', { targets: [p.id], lex: 'arduino', fixes: [safe('An VIN umstecken', (kk) => { const q = P(kk, p), nv = kk.pinNet('5V'); if (kk.pinFree('VIN')) { const w = kk.c.wires.find((x) => [x.a, x.b].some((e) => kk.nl.netAt(...e) === nv)); setEnd(q, 0, kk.pin('VIN')); void w; } })] });

  // Kaputte Teile
  for (const p of c.parts) { const b = sim.states.get(p.id)?.broken; if (!b) continue; const w = { led: 'Zu viel Strom hat sie zerstört.', resistor: 'Er musste mehr Wärme abgeben, als er verträgt.', elko: b === 'verpolt' ? 'Er war falsch herum angeschlossen. Elkos vertragen das nicht und können platzen.' : 'Die Spannung war höher, als er verträgt.', fuse: 'Es floss mehr Strom als erlaubt. Genau dafür ist sie da: Sie opfert sich für den Rest.', lamp: 'Der Draht wurde zu heiß und ist gerissen.' }[p.type] || 'Er wurde überlastet.'; push(`kaputt-${p.id}`, 'fehler', `${name(p)} ist ${b}`, `${w} Behebe zuerst die Ursache, sonst passiert es wieder.`, { targets: [p.id], fixes: [{ label: 'Neues Teil einsetzen', act: () => { sim.states.delete(p.id); sim.setCircuit(sim.circuit); } }] }); }

  // Lose Anschlüsse
  const { src: SRC, gnd: GND } = k.roles(), srcAll = SRC, any = (s, r) => [...s].some((n) => r.has(n));
  for (const p of c.parts) {
    const need = NEEDS[p.type]; if (!need) continue; let L = need.filter((t) => k.loose(p, t)); if (p.type === 'slide' && !L.length && k.loose(p, 0) && k.loose(p, 2)) L = [0, 2]; if (p.type === 'rgb' && !L.length && [0, 2, 3].every((t) => k.loose(p, t))) L = [0, 2, 3]; if (p.type === 'seg7' && !L.length && [8, 9, 3, 1, 0, 6, 5].every((t) => k.loose(p, t))) L = [8];
    if (!L.length) continue; done.add(p.id); const all = need.every((t) => k.loose(p, t)); if (p.type === 'meter' && L.length < 2 && p.props.mode === 'V') { /* halbe Messung */ }
    const names = L.map((t) => pinNames(p)[t]).filter((x, i, a) => a.indexOf(x) === i), fix = can(k, p) && p.type !== 'meter';
    const lvl = p.type === 'meter' ? 'tipp' : 'fehler';
    push(`lose-${p.id}`, lvl, all ? `${name(p)} ist noch nicht angeschlossen` : `${names.length > 1 ? `${names.slice(0, -1).join(', ')} und ${names.at(-1)} hängen` : `${names[0]} hängt`} in der Luft`, all ? HOW[p.type] || '' : `Bei ${name(p)} fehlt noch eine Verbindung. Strom fließt nur, wenn der Kreis geschlossen ist.`, { targets: [p.id], lex: all ? CATALOG[p.type].lex : 'stromkreis', fixes: fix ? [withCode(all ? { led: 'Mit Widerstand anschließen', ldr: 'Als Spannungsteiler anschließen', ntc: 'Als Spannungsteiler anschließen', motor: u ? 'Mit MOSFET und Diode anschließen' : 'Anschließen', relay: u ? 'Mit MOSFET und Diode anschließen' : 'Anschließen', lamp: u ? 'Mit MOSFET anschließen' : 'Anschließen' }[p.type] || 'Anschließen' : 'Verbinden', (kk, cc) => hook(cc, P(kk, p)))] : [] });
  }
  // Lose Kabel
  for (const w of c.wires) for (const [e, i] of [[w.a, 0], [w.b, 1]]) { const kk = key(...e), sk = sockets(c), h = sk.get(kk); const n = k.nl.nets[k.nl.netAt(...e)]; if (!n) continue; const at = n.contacts.filter((x) => x.site === (h?.site ?? `p:${kk}`) && !(x.wire === w.id && x.end === i)); if (!at.length && !done.has(`w${w.id}`)) { done.add(`w${w.id}`); push(`kabel-${w.id}`, out.some((x) => x.level === 'fehler') ? 'tipp' : 'warnung', 'Ein Kabelende führt ins Leere', h?.name ? `In der Reihe von Loch ${h.name.replace('-', '−')} steckt sonst nichts.` : 'Ein Ende liegt frei auf der Matte.', { targets: [w.id], lex: 'steckbrett', fixes: [safe('Kabel entfernen', (q, cc) => { remove(cc, [w.id]); })] }); } }

  // Beide Beine im selben Netz
  for (const p of c.parts) { if (done.has(p.id) || !PASS[p.type] || ['meter', 'slide', 'pot', 'npn', 'pnp', 'mosfet', 'relay', 'rgb', 'seg7', 'trafo'].includes(p.type)) continue; const [a, b] = PASS[p.type][0] || [0, 1]; if (k.net(p, a) !== k.net(p, b) || (['elko', 'kerko'].includes(p.type) && false)) continue; done.add(p.id); const same = k.ct(p, a).site === k.ct(p, b).site;
    push(`gleich-${p.id}`, short ? 'warnung' : 'fehler', same ? `Beide Beine stecken in derselben Reihe` : `${name(p)} ist überbrückt`, same ? `Die Löcher einer Reihe sind innen verbunden. Der Strom nimmt die Abkürzung und geht an ${THE[p.type]?.replace(/^den /, 'dem ').replace(/^die /, 'der ').replace(/^das /, 'dem ')} vorbei.` : 'Ein Kabel verbindet beide Seiten direkt. Der Strom nimmt diese Abkürzung.', { targets: [p.id], lex: 'steckbrett', fixes: same && p.ends ? [safe('In zwei Reihen setzen', (kk) => { const q = P(kk, p), s = kk.strip(kk.ct(q, 1), 1, 3); setEnd(q, 1, kk.free(s, q.ends[1])); return [q.id]; })] : same && !p.ends && c.parts.some((x) => x.type === 'board') ? [safe('An einen freien Platz setzen', (kk, cc) => { const i = cc.parts.findIndex((x) => x.id === p.id), old = cc.parts[i]; cc.parts.splice(i, 1); const n = autoPlace(cc, old.type, old.props); n.id = old.id; return [n.id]; })] : [] }); }

  // Offener Kreis und Verpolung
  const wall = (n) => srcAll.has(n) || GND.has(n);
  const LOAD = ['led', 'motor', 'lamp', 'buzzer', 'piezo', 'coil'];
  if (u || src) for (const p of c.parts) {
    if (done.has(p.id) || !LOAD.includes(p.type)) continue; const A = k.reach(k.net(p, 0), new Set([p.id]), wall), B = k.reach(k.net(p, 1), new Set([p.id]), wall), a1 = any(A, srcAll), a0 = any(A, GND), b1 = any(B, srcAll), b0 = any(B, GND);
    const ok = a1 && b0, rev = b1 && a0; if (ok) continue; if (p.type === 'led' && a1 && b1 && u) continue;
    if (rev) { if (['led', 'buzzer'].includes(p.type)) { done.add(p.id); push(`pol-${p.id}`, 'fehler', `${name(p)} ist falsch herum`, p.type === 'led' ? 'Sie leitet nur von der Anode (langes Bein) zur Kathode (kurzes Bein). So herum sperrt sie.' : 'Plus und Minus sind vertauscht.', { targets: [p.id], lex: p.type === 'led' ? 'diode' : 'summer', fixes: [safe('Umdrehen', (kk) => { const q = P(kk, p); flip(q); delete q.fest; return [p.id]; })] }); } continue; }
    const chained = [...A, ...B].some((n) => k.partsAt(n).some(({ p: q }) => q.id !== p.id && done.has(q.id))); if (chained) continue; done.add(p.id);
    const noG = !a0 && !b0, side = noG ? (a1 && !b1 ? 1 : b1 && !a1 ? 0 : 1) : a0 && !b0 ? 1 : 0, S = side ? B : A; let far = [...S].at(-1);
    push(`offen-${p.id}`, 'fehler', noG ? 'Der Rückweg zu GND fehlt' : 'Der Weg zum Pluspol fehlt', noG ? `Der Strom kommt bis zu ${THE[p.type]?.replace(/^den /, 'dem ').replace(/^die /, 'der ').replace(/^das /, 'dem ')}, kann aber nicht zurück. Ohne Rückweg fließt gar nichts.` : `${name(p)} hängt an GND, bekommt aber von keinem Pluspol Spannung.`, { targets: [p.id], lex: 'stromkreis', fixes: [withCode(noG ? 'Mit GND verbinden' : u ? 'Mit einem Pin verbinden' : 'Mit Plus verbinden', (kk) => { const n = far, q = kk.other(n); if (!noG && u) { const pin = kk.freePin(p.type === 'led' ? 9 : 8); kk.wire(kk.other(n, kk.pin(pin)), kk.pin(pin)); } else kk.wire(q, kk.free(kk.rail(noG ? 'gnd' : 'plus'), q)); return [p.id]; })] });
  }
  // Batterie und Arduino ohne gemeinsames GND
  if (u && k.source && k.net(k.source, 1) !== k.pinNet('GND') && !k.loose(k.source, 1) && c.parts.some((p) => ['npn', 'mosfet'].includes(p.type) && k.reach(k.net(p, p.type === 'mosfet' ? 1 : p.props.model === 'PN2222A' ? 2 : 0), new Set([p.id])).has(k.net(k.source, 0)))) push('masse', 'fehler', 'Arduino und Batterie brauchen ein gemeinsames GND', 'Eine Spannung gilt immer zwischen zwei Punkten. Erst wenn beide Minuspole verbunden sind, versteht der Transistor das Signal vom Arduino.', { targets: [k.source.id], lex: 'gnd', fixes: [safe('Minuspole verbinden', (kk) => { const s = kk.source; kk.wire(kk.other(kk.net(s, 1)), kk.free(kk.rail('gnd')) || kk.pin('GND2')); })] });

  // LED ohne Vorwiderstand
  for (const p of c.parts) {
    if (p.type !== 'led' || done.has(p.id)) continue; const stop = (n) => wall(n), A = k.reach(k.net(p, 0), new Set([p.id]), stop, true), B = k.reach(k.net(p, 1), new Set([p.id]), stop, true); const m = LED[p.props.color] || LED.rot;
    if (!any(A, srcAll) || !any(B, GND)) { const I = pk(p), r = c.parts.filter((q) => q.type === 'resistor' && Math.abs(pk(q) - I) < 0.03 * I + 1e-6)[0]; if (I > 0.0225 && !sim.states.get(p.id)?.broken) { const lw = ledWert(c, p, k), neu = r && (lw?.teil === r ? lw.r : nextR(r.props.r * I / 0.015)); push(`stark-${p.id}`, I > 0.032 ? 'fehler' : 'warnung', `Die LED bekommt ${si(I, 'A', 2)}`, 'Übliche LEDs vertragen dauerhaft höchstens 20 mA. Ein größerer Widerstand schont sie, der Unterschied in der Helligkeit fällt kaum auf.', { targets: [p.id, r?.id].filter(Boolean), lex: 'ohm', fixes: r ? [safe(`${si(neu, 'Ω')} einsetzen`, (kk) => { P(kk, r).props.r = neu; return [r.id]; })] : [] }); }
      else if (!sim.states.get(p.id)?.broken) { const lw = ledWert(c, p, k); if (lw?.teil && lw.i < 0.0015) push(`schwach-${p.id}`, 'tipp', 'Die LED leuchtet nur schwach', `Mit ${si(lw.teil.props.r, 'Ω')} fließen höchstens ${si(lw.i, 'A', 2)}. Mit ${si(lw.r, 'Ω')} wird sie hell und bleibt unter 20 mA.`, { targets: [p.id, lw.teil.id], lex: 'ohm', fixes: [safe(`${si(lw.r, 'Ω')} einsetzen`, (kk) => { P(kk, lw.teil).props.r = lw.r; return [lw.teil.id]; })] }); }
      continue; }
    done.add(p.id); const V = u && !k.source ? 5 : [...A].some((n) => k.source && n === k.net(k.source, 0)) ? k.source.props.v : 5, others = c.parts.filter((q) => q.type === 'led' && q !== p && [k.net(q, 0), k.net(q, 1)].some((n) => A.has(n) || B.has(n))).length, r = ledR(Math.max(V - others * m.vf, m.vf + 0.3), m.vf);
    if (V <= m.vf + 0.2 || (k.source && !u && k.source.props.ri > 10 && V < 3.2)) continue;
    push(`rled-${p.id}`, 'fehler', 'Der LED fehlt ein Vorwiderstand', `Eine LED begrenzt den Strom nicht selbst. Bei ${si(V, 'V')} fließt viel zu viel und sie brennt durch. Mit ${si(r, 'Ω')} sind es rund ${si((V - m.vf) / r, 'A', 2)}.`, { targets: [p.id], lex: 'led', fixes: [safe(`Widerstand mit ${si(r, 'Ω')} einsetzen`, (kk, cc) => { const x = insertR(kk, P(kk, p), r); return [x.id]; }, { heal: [p.id] })] });
  }

  if (!short) {
    // Last direkt am Pin
    const d = devices(k), M = [...d.motor, ...d.relay, ...d.lamp].filter(({ p }) => [k.net(p, 0), k.net(p, 1)].some((n) => k.roles().pins.has(n)));
    for (const { p, pin } of M) if (!done.has(p.id)) { done.add(p.id); push(`last-${p.id}`, 'fehler', `${name(p)} hängt direkt an Pin ${num(pin)}`, `${HOW[p.type]} Ein Pin soll höchstens 20 mA liefern.`, { targets: [p.id], lex: p.type === 'motor' ? 'mosfet' : p.type === 'relay' ? 'relais' : 'transistor', fixes: [withCode('MOSFET dazwischensetzen', (kk, cc) => hook(cc, P(kk, p)))] }); }
    // Pinstrom
    if (u && sim.unoEl) { const e = sim.unoEl; UNO_IO.forEach((t, n) => { const I = Math.max(Math.abs(e.mean[t]), e.rms[t]), o = peak.get(`pin${n}`) || { a: 0, t: 0 }; const a = I > o.a || sim.t - o.t > 4 ? { a: I, t: sim.t } : o; peak.set(`pin${n}`, a); if (a.a > 0.0225 && !out.some((x) => /^(rled|last|stark|kurz)/.test(x.id))) push(`pin-${n}`, a.a > 0.04 ? 'fehler' : 'warnung', `Pin ${n > 13 ? `A${n - 14}` : n} liefert ${si(a.a, 'A', 2)}`, 'Empfohlen sind höchstens 20 mA je Pin, ab 40 mA kann der Arduino Schaden nehmen. Verringere den Strom mit einem größeren Widerstand oder schalte über einen Transistor.', { lex: 'arduino', targets: k.partsAt(k.net(u, t)).filter(({ p }) => p.type !== 'uno').map(({ p }) => p.id) }); });
      const v3 = Math.abs(e.mean[UNO_IDX['3.3V']] || 0); if (v3 > 0.05) push('v33', 'warnung', `Der 3,3-V-Pin liefert ${si(v3, 'A', 2)}`, 'Er verträgt höchstens 50 mA. Nimm für größere Lasten den 5-V-Pin.', { lex: 'arduino' }); }
    // Freilaufdiode
    for (const p of c.parts) if ((p.type === 'motor' || p.type === 'relay') && !done.has(p.id)) { const nets = [k.net(p, 0), k.net(p, 1)], sw = nets.some((n) => k.partsAt(n).some(({ p: q }) => ['npn', 'mosfet', 'pnp'].includes(q.type))); if (!sw) continue; const [hi, lo] = polarity(k, p), dd = c.parts.filter((q) => ['diode', 'zener'].includes(q.type) && nets.includes(k.net(q, 0)) && nets.includes(k.net(q, 1)) && k.net(q, 0) !== k.net(q, 1)); const right = dd.some((q) => k.net(q, 1) === k.net(p, hi));
      if (dd.length && !right) push(`frei-${p.id}`, 'fehler', 'Die Freilaufdiode ist verkehrt', 'So herum schließt sie die Versorgung kurz. Der Ring gehört an Plus.', { targets: [dd[0].id], lex: 'selbstinduktion', fixes: [safe('Umdrehen', (kk) => { flip(P(kk, dd[0])); })] }); else if (!dd.length) push(`frei-${p.id}`, 'warnung', 'Hier fehlt eine Freilaufdiode', `Beim Abschalten will die Spule in ${THE[p.type]?.replace(/^den /, 'dem ').replace(/^das /, 'dem ')} den Strom weitertreiben und erzeugt eine hohe Spannung. Die Diode leitet sie ab, bevor der Transistor Schaden nimmt.`, { targets: [p.id], lex: 'selbstinduktion', fixes: [safe('Diode einsetzen', (kk) => [flyback(kk, P(kk, p)).id])] }); void lo; }
    // Sensor ohne Teiler
    for (const { p, net } of [...d.ldr, ...d.ntc]) if (!done.has(p.id) && !k.partsAt(net).some(({ p: q }) => q.type === 'resistor')) push(`teil-${p.id}`, 'fehler', 'Dem Sensor fehlt der zweite Widerstand', 'Ein Arduino misst Spannungen, keine Widerstände. Erst zusammen mit einem festen Widerstand ändert sich die Spannung am Eingang.', { targets: [p.id], lex: 'spannungsteiler', fixes: [withCode('10 kΩ einsetzen', (kk) => { divider(kk, P(kk, p)); })] });
    // Taster ohne festen Ruhepegel
    for (const b of d.button) if (!done.has(b.p.id) && u) { const n = +num(b.pin).replace('A', '1') , i = b.pin[0] === 'A' ? 14 + +b.pin[1] : n, st = sim.uno.pins[i]; const pull = k.partsAt(b.net).some(({ p: q }) => q.type === 'resistor'); if (st?.mode === 0 && !st.out && !pull && mentions(c.code || '', b.pin)) { const re = pinModeRe(c.code, b.pin);
      if (b.toGnd && re) push(`pull-${b.p.id}`, 'fehler', 'Der Taster hat keinen festen Ruhezustand', `Solange niemand drückt, hängt Pin ${num(b.pin)} in der Luft und liest zufällige Werte. INPUT_PULLUP schaltet im Arduino einen Widerstand nach 5 V dazu. Losgelassen heißt dann HIGH, gedrückt LOW.`, { targets: [b.p.id], lex: 'pullup', fixes: [safe('INPUT_PULLUP eintragen', (kk, cc) => { cc.code = cc.code.replace(re, (m) => m.replace(/INPUT\b/, 'INPUT_PULLUP')); })] });
      else if (!b.toGnd) push(`pull-${b.p.id}`, 'fehler', 'Der Taster hat keinen festen Ruhezustand', `Solange niemand drückt, hängt Pin ${num(b.pin)} in der Luft und liest zufällige Werte. Ein Widerstand mit 10 kΩ nach GND hält ihn auf 0 V.`, { targets: [b.p.id], lex: 'pullup', fixes: [safe('10 kΩ nach GND einsetzen', (kk) => { const q = P(kk, b.p), t = kk.net(q, 0) === b.net ? 0 : 1; const [r, s] = kk.bridge(kk.ct(q, t), 'resistor', { r: 10000 }); const ct = kk.siteCt(s); kk.wire(kk.tap(ct), kk.free(kk.rail('gnd'), [ct.x, ct.y])); return [r.id]; })] }); } }
    // Leistung und Spannungsfestigkeit
    for (const p of c.parts) { const e = sim.elById.get(p.id); if (!e || sim.states.get(p.id)?.broken) continue;
      if (p.type === 'resistor') { const I = pk(p), W = I * I * p.props.r; if (W > 0.255) { const r = nextR((I * p.props.r) ** 2 / 0.18); push(`watt-${p.id}`, 'warnung', `Der Widerstand wird heiß: ${si(W, 'W', 2)}`, `Übliche Widerstände vertragen 0,25 W. Mit ${si(r, 'Ω')} bleibt er kühl, dann fließt aber weniger Strom.`, { targets: [p.id], lex: 'leistung', fixes: [safe(`${si(r, 'Ω')} einsetzen`, (kk) => { P(kk, p).props.r = r; return [p.id]; })] }); } }
      if (p.type === 'elko') { const v = sim.vMean[e.n[0]] - sim.vMean[e.n[1]]; if (v < -0.6) push(`elko-${p.id}`, 'fehler', 'Der Elko ist falsch herum', 'Der helle Streifen markiert Minus. Verkehrt gepolt wird er heiß und kann platzen.', { targets: [p.id], lex: 'kondensator', fixes: [safe('Umdrehen', (kk) => { flip(P(kk, p)); }, { heal: [p.id] })] }); else if (v > p.props.vmax * 1.02) { const nv = [10, 16, 25, 50].find((x) => x > v * 1.3) || 50; push(`elkov-${p.id}`, 'fehler', `Der Elko verträgt nur ${si(p.props.vmax, 'V')}`, `An ihm liegen ${si(v, 'V')}. Nimm einen, der deutlich mehr aushält.`, { targets: [p.id], lex: 'kondensator', fixes: [safe(`Elko mit ${nv} V einsetzen`, (kk) => { P(kk, p).props.vmax = nv; }, { heal: [p.id] })] }); } }
      if (p.type === 'npn' && pk(p) > (p.props.model === 'PN2222A' ? 0.6 : 0.1) * 1.02) push(`ic-${p.id}`, 'warnung', `Zu viel Strom für den ${p.props.model}`, `Er schaltet ${si(pk(p), 'A', 2)}, erlaubt sind ${p.props.model === 'PN2222A' ? '600' : '100'} mA. Nimm für solche Lasten den MOSFET.`, { targets: [p.id], lex: 'transistor' });
      if (['battery'].includes(p.type) && pk(p) > 1.5) push(`akku-${p.id}`, 'fehler', `Die Batterie liefert ${si(pk(p), 'A', 2)}`, 'Das ist fast ein Kurzschluss. Sie wird heiß und ist in Minuten leer.', { targets: [p.id], lex: 'kurzschluss' });
      if (p.type === 'meter' && p.props.mode === 'A' && pk(p) > 1) push(`amp-${p.id}`, 'fehler', 'Das Amperemeter schließt die Quelle kurz', 'Strom misst man in Reihe, also mitten im Stromkreis. Zwischen Plus und Minus gehört nur der Spannungsbereich.', { targets: [p.id], lex: 'multimeter', fixes: [safe('Auf Spannung umschalten', (kk) => { P(kk, p).props.mode = 'V'; })] });
    }
    // Code passt nicht zum Aufbau
    if (u && !codeError && !out.some((x) => x.level === 'fehler')) {
      const miss = usedPins(k).filter(({ pin, parts }) => !mentions(c.code || '', pin) && parts.some(({ p }) => p.type !== 'lcd')); const L = k.of('lcd')[0];
      if (miss.length || (L && d.lcd.length && !/LiquidCrystal/.test(c.code || ''))) { const s = miss.map(({ pin }) => num(pin)), prog = safe(blank(c.code) ? 'Passenden Code schreiben' : 'Code neu schreiben', (kk, cc) => { program(cc); }); push('pins', blank(c.code) ? 'fehler' : 'warnung', blank(c.code) ? 'Dem Arduino fehlt das Programm' : s.length ? `Pin ${s.join(', ')} kommt im Code nicht vor` : 'Das Display kommt im Code nicht vor', blank(c.code) ? 'Ein Pin tut nichts, bis der Code ihn schaltet oder abfragt. Voltagee schreibt dir ein Programm, das zu deinem Aufbau passt. Danach kannst du es ändern.' : 'Dort ist etwas angeschlossen, aber der Arduino weiß nichts davon. Dein bisheriger Code wird dabei ersetzt, mit Rückgängig kommt er zurück.', { lex: 'code', targets: miss.flatMap(({ parts }) => parts.map(({ p }) => p.id)), fixes: [...(writeProgram(d) ? [prog] : []), { label: 'Code öffnen', act: (a) => a.code() }] }); }
      const code = (c.code || '').replace(/\/\/[^\n]*/g, ''); if (/\banalogWrite\s*\(/.test(code)) for (const l of d.led) if (!isPwm(l.pin) && new RegExp(`analogWrite\\s*\\(\\s*${num(l.pin)}\\b`).test(code)) push(`pwm-${l.pin}`, 'warnung', `Pin ${num(l.pin)} kann kein PWM`, 'analogWrite() dimmt nur an den Pins mit der Welle: 3, 5, 6, 9, 10 und 11. An allen anderen wird nur ganz ein oder ganz aus geschaltet.', { lex: 'pwm', targets: [l.p.id] });
      if (/Servo/.test(code) && d.led.some((l) => ['D9', 'D10'].includes(l.pin)) && /analogWrite/.test(code) && d.servo.length) push('servopwm', 'tipp', 'Servo und PWM an Pin 9 und 10 vertragen sich nicht', 'Die Servo-Bibliothek braucht den Zeitgeber, der sonst an diesen Pins dimmt. Steck die LED an Pin 3, 5, 6 oder 11.', { lex: 'servo' });
    }
  }
  const prio = { fehler: 0, warnung: 1, tipp: 2, idee: 3 }; out.sort((a, b) => prio[a.level] - prio[b.level]);
  if (!out.some((x) => x.level === 'fehler' || x.level === 'warnung')) ideas({ c, k, u, sim, sound, push, safe, P });
  return out.slice(0, 6);
}
// Passender Wert für das ausgewählte Teil
export const wertFuer = (c, id) => passend(c, id, { strom: pk, setzR: (cc, i, r) => [insertR(new Kit(cc), byId(cc, i), r).id] });
const pinModeRe = (code, pin) => { const s = code || '', n = num(pin); const v = s.match(new RegExp(`(?:const\\s+)?(?:int|byte)\\s+(\\w+)\\s*=\\s*${n}\\s*;`)) || s.match(new RegExp(`#define\\s+(\\w+)\\s+${n}\\b`)); const re = new RegExp(`pinMode\\s*\\(\\s*(?:${n}${v ? `|${v[1]}` : ''})\\s*,\\s*INPUT\\s*\\)`); return re.test(s) ? re : null; };

// Widerstand in den Stromweg einer LED einbauen: das Kabel rückt ein paar Reihen weiter
function insertR(k, p, r) {
  const c = k.c, sock = sockets(c);
  for (const t of [0, 1]) {
    const ct = k.ct(p, t), h = sock.get(ct.key); if (!h?.site || /\/[+-]/.test(h.site)) continue;
    const at = k.nl.contacts.filter((x) => x.site === ct.site && x !== ct); if (at.length !== 1 || !(at[0].wire || kindLead(k, at[0]))) continue;
    const o = at[0].wire ? byId(c, at[0].wire) : byId(c, at[0].part), end = at[0].wire ? at[0].end : at[0].term; const s = k.strip(ct, 3, 5), old = ends(o)[end], h2 = [...sockets(c).values()].find((x) => x.site === s && Math.abs(x.y - old[1]) < 0.1); setEnd(o, end, h2 ? [h2.x, h2.y] : k.free(s, old)); delete o.bend; k.dirty(); return k.bridge(k.ct(p, t), 'resistor', { r }, s)[0];
  }
  // Sonst das Bein der LED selbst versetzen
  const t = sock.get(k.ct(p, 1).key)?.site ? 1 : 0, ct = k.ct(p, t), was = [...p.ends[t]], o = p.ends[1 - t];
  if (sock.get(ct.key)?.site) { const s = k.strip(k.ct(p, 1 - t), 1, 2); setEnd(p, t, k.free(s, [o[0], o[1]])); k.dirty(); const a = k.siteCt(s); const e = freeIn(c, ct.site, was) || was, b = k.tap(a, e); return put(k, b, e, r); }
  const dx = Math.sign(was[0] - o[0]) || 1; const q = [o[0], o[1]].map((v, i) => (i ? v : v - dx)); void q; const n = [was[0] + dx * 5, was[1]]; p.ends[t] = n; k.dirty(); return put(k, n, was, r);
}
const kindLead = (k, ct) => ct.part && ['battery', 'lab', 'motor', 'lamp', 'servo'].includes(byId(k.c, ct.part).type);
import { makePart } from '../core/build.js';
function put(k, a, b, r) { const p = makePart('resistor', 0, 0, { r }, [a, b]); k.c.parts.push(p); k.dirty(); return p; }

// Ideen, wenn alles läuft
function ideas({ c, k, u, sim, sound, push, safe, P }) {
  const d = devices(k), has = (t) => c.parts.some((p) => p.type === t), full = (types, title, text, label) => push(`idee-${types.join('-')}`, 'idee', title, text, { fixes: [safe(label, (kk, cc) => { const ids = []; for (const [t, props] of types.map((x) => (Array.isArray(x) ? x : [x]))) { const p = autoPlace(cc, t, props); ids.push(p.id); const q = new Kit(cc); recipe[t](q, p); } program(cc); return ids; })] });
  if ((has('piezo') || has('buzzer')) && !sound && sim.els.some((e) => (e.part.type === 'piezo' && e.st.tone) || (e.part.type === 'buzzer' && e.st.on))) push('ton', 'tipp', 'Hier spielt ein Ton', 'Der Ton ist noch ausgeschaltet.', { fixes: [{ label: 'Ton einschalten', act: (a) => a.sound() }] });
  if (u) {
    if (d.led.length && !has('button') && !has('pot') && !has('ldr') && !has('sonar')) { full(['button'], 'LED mit einem Taster schalten', 'Ein Taster an einem Pin, und der Arduino entscheidet, was er damit macht.', 'Taster einbauen'); full(['pot'], isPwm(d.led[0].pin) ? 'Helligkeit mit einem Drehknopf regeln' : 'Blinktempo mit einem Drehknopf regeln', 'Das Potentiometer liefert zwischen 0 und 5 V, der Arduino misst sie an einem analogen Eingang.', 'Potentiometer einbauen'); if (d.led.length === 1) full([['led', { color: 'gruen' }]], 'Eine zweite LED dazu', 'Zwei LEDs an zwei Pins ergeben ein Wechselblinklicht.', 'Grüne LED einbauen'); else full(['ldr'], 'Licht, das bei Dunkelheit angeht', 'Ein Lichtsensor sagt dem Arduino, wie hell es ist.', 'Lichtsensor einbauen'); }
    else if (d.led.length && has('button') && !has('piezo')) full(['piezo'], 'Ein Ton zum Tastendruck', 'Ein Piezo-Lautsprecher macht mit tone() jeden Ton.', 'Lautsprecher einbauen');
    else if ((d.sonar.length || d.tmp36.length || d.ldr.length || d.pot.length || d.ntc.length) && !has('lcd')) full(['lcd'], 'Messwerte auf einem Display anzeigen', 'Zwei Datenkabel reichen für ein LCD mit zwei Zeilen.', 'Display einbauen');
    else if (d.servo.length && !has('pot')) full(['pot'], 'Den Servo mit einem Drehknopf steuern', 'Aus 0 bis 1023 am analogen Eingang werden 0 bis 180 Grad.', 'Potentiometer einbauen');
    else if (d.motor.length && !has('pot')) full(['pot'], 'Die Drehzahl mit einem Drehknopf regeln', 'PWM am Gate schaltet den Motor sehr schnell ein und aus.', 'Potentiometer einbauen');
    if (!d.led.length && !real(c)) { full(['led'], 'Eine LED zum Leuchten bringen', 'Der einfachste Einstieg: Der Arduino schaltet einen Pin, die LED zeigt es an.', 'LED einbauen'); full(['sonar'], 'Abstand messen', 'Der Ultraschallsensor misst mit einem Ton, den man nicht hört.', 'Ultraschallsensor einbauen'); full(['servo'], 'Etwas bewegen', 'Ein Servo fährt genau auf den Winkel, den du vorgibst.', 'Servo anschließen'); }
    if (/analogWrite|tone|servo/i.test(c.code || '')) push('osz', 'idee', 'Sieh dir das Signal an', 'Am Oszilloskop siehst du, wie schnell der Pin schaltet.', { fixes: [{ label: 'Oszilloskop öffnen', act: (a) => a.scope() }] });
  } else if (k.source) {
    if (!real(c)) { full(['led'], 'Eine LED zum Leuchten bringen', 'Batterie, Widerstand, LED und zurück. Das ist schon ein ganzer Stromkreis.', 'LED mit Widerstand einbauen'); full(['motor'], 'Einen Motor drehen lassen', 'Direkt an der Batterie, ohne Programm.', 'Motor anschließen'); full(['ne555'], 'Blinken ohne Programm', 'Der NE555 lädt und entlädt einen Kondensator und schaltet dabei die LED.', 'Blinkschaltung einbauen'); }
    else if (has('led') && !has('elko') && !has('ne555')) push('idee-poti', 'idee', 'Mit einem Netzgerät weiterprobieren', 'Tausch die Batterie gegen ein einstellbares Netzgerät und sieh zu, ab welcher Spannung die LED angeht.', { fixes: [safe('Batterie austauschen', (kk) => { const s = kk.source; if (s.type === 'battery') { const v = s.props.v; s.type = 'lab'; s.props = { v, ilim: 0.5 }; } })] });
  }
  if (!c.parts.some((p) => p.type === 'meter') && real(c)) push('strom', 'idee', 'Sieh zu, wie der Strom fließt', 'In der Stromansicht siehst du an jeder Stelle, wie viel sich bewegt.', { fixes: [{ label: 'Stromansicht öffnen', act: (a) => a.view('strom') }] });
  void P;
}
const real = (c) => c.parts.some((p) => !['board', 'uno', 'battery', 'lab', 'ac', 'meter'].includes(p.type));
void isWire; void occupancy; void dist; void LIMIT;
