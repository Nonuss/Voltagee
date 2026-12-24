// Erkennt, welche Teile an welchen Pins hängen, und schreibt dazu ein passendes Programm
import { UNO_PINS, HC595, L293 } from '../core/elements.js';

const PWM = [3, 5, 6, 9, 10, 11];
export const num = (pin) => pin.replace(/^D/, '');
export const isPwm = (pin) => PWM.includes(+num(pin));
export function pinFor(kit, p, k) { // Pin, der direkt oder über einen Widerstand an diesem Anschluss hängt
  const { pins, gnd } = kit.roles(), v5 = kit.pinNet('5V'), seen = new Set([kit.net(p, k)]), q = [kit.net(p, k)];
  while (q.length) { const n = q.shift(); if (pins.has(n)) return pins.get(n); if (gnd.has(n) || n === v5) continue; for (const { p: r, k: j } of kit.partsAt(n)) if (r?.type === 'resistor' && r.id !== p.id) { const m = kit.net(r, 1 - j); if (!seen.has(m)) { seen.add(m); q.push(m); } } }
  return null;
}
const TR = { npn: (p) => (p.props.model === 'PN2222A' ? [2, 1, 0] : [0, 1, 2]), mosfet: () => [1, 0, 2] };
function driven(kit, p) { // Pin über einen Transistor
  for (const n of [kit.net(p, 0), kit.net(p, 1)]) for (const { p: t, k } of kit.partsAt(n)) if (t && TR[t.type]) { const [c, b] = TR[t.type](t); if (k === c) { const pin = pinFor(kit, t, b); if (pin) return pin; } }
  return null;
}
export function devices(kit) {
  const d = { led: [], button: [], slide: [], pot: [], ldr: [], ntc: [], tmp36: [], servo: [], stepper: [], piezo: [], buzzer: [], motor: [], relay: [], lamp: [], rgb: [], sonar: [], seg7: [], lcd: [], reed: [], pir: [], joystick: [], hc595: [], l293d: [] }, u = kit.uno; if (!u) return d;
  const { gnd } = kit.roles(), v5 = kit.pinNet('5V');
  for (const p of kit.c.parts) {
    const t = p.type; if (!d[t]) continue;
    if (['motor', 'relay', 'lamp'].includes(t)) { const x = driven(kit, p) || pinFor(kit, p, 0) || pinFor(kit, p, 1); if (x) d[t].push({ p, pin: x }); }
    else if (['led', 'buzzer', 'piezo'].includes(t)) { const a = pinFor(kit, p, 0), b = pinFor(kit, p, 1), x = driven(kit, p); if (a || b || x) d[t].push({ p, pin: a || b || x, low: !a && !!b }); }
    else if (t === 'button' || t === 'reed') { const a = pinFor(kit, p, 0), b = pinFor(kit, p, 1); if (a || b) { const o = kit.net(p, a ? 1 : 0); d[t].push({ p, pin: a || b, toGnd: gnd.has(o), toPlus: o === v5, net: kit.net(p, a ? 0 : 1) }); } }
    else if (t === 'slide') { const x = pinFor(kit, p, 1); if (x) d[t].push({ p, pin: x, pull: ![0, 2].every((k) => kit.net(p, k) === v5 || gnd.has(kit.net(p, k))) }); }
    else if (t === 'pot' || t === 'tmp36') { const x = pinFor(kit, p, 1); if (x) d[t].push({ p, pin: x }); }
    else if (t === 'ldr' || t === 'ntc') { const a = pinFor(kit, p, 0), b = pinFor(kit, p, 1); if (a || b) d[t].push({ p, pin: a || b, up: kit.net(p, a ? 1 : 0) === v5, net: kit.net(p, a ? 0 : 1) }); }
    else if (t === 'servo') { const x = pinFor(kit, p, 2); if (x) d[t].push({ p, pin: x }); }
    else if (t === 'stepper') { const x = [0, 1, 2, 3].map((j) => pinFor(kit, p, j)); if (x.every(Boolean)) d[t].push({ p, pins: x }); }
    else if (t === 'sonar') { const a = pinFor(kit, p, 1), b = pinFor(kit, p, 2); if (a && b) d[t].push({ p, pin: a, echo: b }); }
    else if (t === 'rgb') { const x = [0, 2, 3].map((k) => pinFor(kit, p, k)); if (x.some(Boolean)) d[t].push({ p, pins: x }); }
    else if (t === 'seg7') { const m = { a: 8, b: 9, c: 3, d: 1, e: 0, f: 6, g: 5 }, x = Object.values(m).map((k) => pinFor(kit, p, k)); if (x.every(Boolean)) d[t].push({ p, pins: x }); }
    else if (t === 'pir') { const x = pinFor(kit, p, 1); if (x) d[t].push({ p, pin: x }); }
    else if (t === 'joystick') { const [x, y, s] = [2, 3, 4].map((j) => pinFor(kit, p, j)); if (x || y || s) d[t].push({ p, x, y, pin: s, toGnd: gnd.has(kit.net(p, 0)), net: kit.net(p, 4) }); }
    else if (t === 'hc595') { const [daten, takt, merk] = [HC595.ser, HC595.takt, HC595.uebernahme].map((j) => pinFor(kit, p, j)); if (daten && takt && merk) d[t].push({ p, daten, takt, merk }); }
    else if (t === 'l293d') for (const h of [0, 2]) { const [a, b] = [h, h + 1].map((j) => pinFor(kit, p, L293.k[j][0])); if (a && b) d[t].push({ p, a, b, tempo: pinFor(kit, p, L293.k[h][2]) }); }
    else if (t === 'lcd') { if (kit.net(p, 2) === kit.pinNet('A4') && kit.net(p, 3) === kit.pinNet('A5')) d[t].push({ p }); }
  }
  return d;
}
export function usedPins(kit) { // verdrahtete Ein- und Ausgänge
  const u = kit.uno, out = []; if (!u) return out; const { gnd } = kit.roles();
  UNO_PINS.forEach(([n], k) => { if (!/^[DA]\d+$/.test(n)) return; const net = kit.net(u, k); if (gnd.has(net) || net === kit.pinNet('5V')) return; const o = kit.partsAt(net).filter(({ p }) => p.type !== 'uno' && !['meter'].includes(p.type)); if (o.length) out.push({ pin: n, net, parts: o }); }); return out;
}
export const mentions = (code, pin) => { const s = code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ''), n = num(pin); return n[0] === 'A' ? new RegExp(`\\b${n}\\b`).test(s) || new RegExp(`\\b${14 + +n[1]}\\b`).test(s) : new RegExp(`\\b${n}\\b`).test(s) || (n === '13' && /LED_BUILTIN/.test(s)); };

export function writeProgram(d) {
  const con = [], vars = [], set = [], loop = [], inc = [], fn = []; const c = (name, pin, why) => con.push(`const int ${name} = ${num(pin)};${why ? `  // ${why}` : ''}`);
  let cond = '', val = '', valName = '', serial = false, text = ''; const L = (...s) => loop.push(...s);
  const sl = d.slide[0], bt = d.button[0], po = d.pot[0], ld = d.ldr[0], tm = d.tmp36[0], nt = d.ntc[0], so = d.sonar[0];
  if (bt) { c('TASTER', bt.pin); set.push(bt.toPlus ? 'pinMode(TASTER, INPUT);' : 'pinMode(TASTER, INPUT_PULLUP);  // innerer Widerstand hält den Pin auf 5 V'); L(`bool gedrueckt = digitalRead(TASTER) == ${bt.toPlus ? 'HIGH' : 'LOW'};`); cond = 'gedrueckt'; }
  if (sl) { c('SCHALTER', sl.pin); set.push(`pinMode(SCHALTER, ${sl.pull ? 'INPUT_PULLUP' : 'INPUT'});`); L('bool eingeschaltet = digitalRead(SCHALTER) == HIGH;'); cond ||= 'eingeschaltet'; }
  if (d.reed[0]) { const r = d.reed[0]; c('MAGNET', r.pin); set.push(r.toPlus ? 'pinMode(MAGNET, INPUT);' : 'pinMode(MAGNET, INPUT_PULLUP);'); L(`bool magnetDa = digitalRead(MAGNET) == ${r.toPlus ? 'HIGH' : 'LOW'};`); cond ||= 'magnetDa'; }
  if (d.pir[0]) { c('MELDER', d.pir[0].pin); set.push('pinMode(MELDER, INPUT);'); L('bool bewegung = digitalRead(MELDER) == HIGH;'); cond ||= 'bewegung'; }
  const jo = d.joystick[0], jt = []; if (jo) {
    if (jo.x) { c('JOY_X', jo.x); L('int xWert = analogRead(JOY_X);  // links 0, rechts 1023'); val = 'xWert'; valName = 'X'; jt.push('xWert'); } if (jo.y) { c('JOY_Y', jo.y); L('int yWert = analogRead(JOY_Y);  // oben 0, unten 1023'); val ||= 'yWert'; valName ||= 'Y'; jt.push('yWert'); }
    if (jo.pin) { c('JOY_KNOPF', jo.pin); set.push('pinMode(JOY_KNOPF, INPUT_PULLUP);'); L('bool knopf = digitalRead(JOY_KNOPF) == LOW;'); if (jt.length) jt.push('knopf'); else cond ||= 'knopf'; } serial ||= jt.length > 0;
  }
  if (po) { c('POTI', po.pin); L('int wert = analogRead(POTI);  // 0 bis 1023'); val = 'wert'; valName = 'Poti'; serial = true; }
  if (ld) { c('LICHT', ld.pin); L('int licht = analogRead(LICHT);  // 0 bis 1023'); const dark = ld.up ? 'licht < 300' : 'licht > 700'; cond ||= dark; if (!val) { val = 'licht'; valName = 'Licht'; } serial = true; }
  if (tm) { c('TEMP', tm.pin); L('float volt = analogRead(TEMP) * 5.0 / 1023.0;', 'float grad = (volt - 0.5) * 100;  // 10 mV je Grad'); cond ||= 'grad > 28'; text = 'grad'; valName = 'Grad'; serial = true; }
  if (nt) { c('FUEHLER', nt.pin); L('float x = analogRead(FUEHLER) / 1023.0;', `float ohm = 10000.0 * ${nt.up ? '(1.0 - x) / x' : 'x / (1.0 - x)'};  // Spannungsteiler mit 10 kOhm`, 'float grad = 1.0 / (log(ohm / 10000.0) / 3950.0 + 1.0 / 298.15) - 273.15;'); cond ||= 'grad > 28'; text = 'grad'; valName = 'Grad'; serial = true; }
  if (so) { c('TRIG', so.pin); c('ECHO', so.echo); set.push('pinMode(TRIG, OUTPUT);', 'pinMode(ECHO, INPUT);'); fn.push('float abstandMessen() {', '  digitalWrite(TRIG, LOW);', '  delayMicroseconds(2);', '  digitalWrite(TRIG, HIGH);', '  delayMicroseconds(10);', '  digitalWrite(TRIG, LOW);', '  long dauer = pulseIn(ECHO, HIGH, 30000);', '  return dauer * 0.0343 / 2;  // Schall: 343 m/s, hin und zurück', '}'); L('float abstand = abstandMessen();  // in cm'); cond ||= 'abstand > 0 && abstand < 15'; text ||= 'abstand'; valName ||= 'Abstand'; serial = true; }
  const input = cond || val; let wait = input ? 50 : 0; const an = cond ? (/[ &<>]/.test(cond) ? '(an)' : cond) : `${val} > 512`; if (cond && an === '(an)') L(`bool an = ${cond};`); const A = an === '(an)' ? 'an' : an;
  const outs = ['led', 'motor', 'relay', 'lamp', 'buzzer', 'piezo', 'servo', 'stepper', 'rgb', 'seg7', 'lcd', 'hc595', 'l293d'].some((t) => d[t].length); let showV = text || val; if (!outs && !showV && cond) { showV = cond; serial = true; } if (serial && showV) { set.unshift('Serial.begin(9600);'); if (jt.length > 1 && !text) jt.forEach((x, i) => (i < jt.length - 1 ? L(`Serial.print(${x});`, 'Serial.print("  ");') : L(`Serial.println(${x});`))); else L(`Serial.println(${showV});`); }
  const leds = d.led.filter((x, i, a) => a.findIndex((y) => y.pin === x.pin) === i), many = leds.length > 1; const on = (l) => (l.low ? 'LOW' : 'HIGH'), off = (l) => (l.low ? 'HIGH' : 'LOW');
  leds.forEach((l, i) => { const N = many ? `LED${i + 1}` : 'LED'; c(N, l.pin); set.push(`pinMode(${N}, OUTPUT);`); });
  const sw = (N, pin, kind, h = 'HIGH', lo = 'LOW') => { if (val && kind === 'pwm' && isPwm(pin) && (po || !cond)) L(cond ? `analogWrite(${N}, ${A} ? ${val} / 4 : 0);` : `analogWrite(${N}, ${val} / 4);  // 0 bis 255`); else L(`digitalWrite(${N}, ${A} ? ${h} : ${lo});`); };
  if (leds.length) {
    if (input) leds.forEach((l, i) => { const N = many ? `LED${i + 1}` : 'LED'; if (i === 0 || !cond) { if (val && !cond && !isPwm(l.pin) && i === 0 && !many) { L(`digitalWrite(${N}, ${on(l)});`, `delay(${val});`, `digitalWrite(${N}, ${off(l)});`, `delay(${val});`); wait = 0; } else sw(N, l.pin, l.low ? '' : 'pwm', on(l), off(l)); } else L(`digitalWrite(${N}, ${A} ? ${off(l)} : ${on(l)});`); });
    else if (!many) { L(`digitalWrite(LED, ${on(leds[0])});`, 'delay(500);', `digitalWrite(LED, ${off(leds[0])});`, 'delay(500);'); }
    else leds.forEach((l, i) => L(`digitalWrite(LED${i + 1}, ${on(l)});`, 'delay(200);', `digitalWrite(LED${i + 1}, ${off(l)});`));
  }
  for (const [k, N] of [['motor', 'MOTOR'], ['relay', 'RELAIS'], ['lamp', 'LAMPE'], ['buzzer', 'SUMMER']]) if (d[k][0]) { const p = d[k][0].pin; if (con.some((s) => s.includes(` = ${num(p)};`))) continue; c(N, p); set.push(`pinMode(${N}, OUTPUT);`); if (input) sw(N, p, k === 'motor' || k === 'lamp' ? 'pwm' : ''); else { const t = k === 'buzzer' ? 200 : 2000; L(`digitalWrite(${N}, HIGH);`, `delay(${t});`, `digitalWrite(${N}, LOW);`, `delay(${k === 'buzzer' ? 800 : t});`); } }
  if (d.piezo[0]) { c('PIEZO', d.piezo[0].pin); if (val && !cond) L('tone(PIEZO, map(' + val + ', 0, 1023, 100, 2000));'); else if (cond) L(`if (${A}) {`, '  tone(PIEZO, 440);  // Kammerton A', '} else {', '  noTone(PIEZO);', '}'); else { vars.push('int melodie[] = {262, 294, 330, 349, 392, 440, 494, 523};'); L('for (int i = 0; i < 8; i++) {', '  tone(PIEZO, melodie[i]);', '  delay(250);', '}', 'noTone(PIEZO);', 'delay(1000);'); } }
  if (d.servo[0]) { inc.push('#include <Servo.h>'); vars.push('Servo servo;'); c('SERVO', d.servo[0].pin); set.push('servo.attach(SERVO);'); if (val) L(`servo.write(map(${val}, 0, 1023, 0, 180));`); else if (cond) L(`servo.write(${A} ? 120 : 30);`); else L('servo.write(0);', 'delay(1000);', 'servo.write(180);', 'delay(1000);'); }
  if (d.stepper[0]) {
    const [a, b, e, f] = d.stepper[0].pins.map(num); inc.push('#include <Stepper.h>'); vars.push(`Stepper motor(2048, ${a}, ${e}, ${b}, ${f});  // 2048 Schritte je Umdrehung, Reihenfolge IN1, IN3, IN2, IN4`); set.push('motor.setSpeed(10);  // Umdrehungen je Minute');
    if (val) { vars.push('int stellung = 0;'); L(`int ziel = ${val} * 2L;  // 0 bis 2046, fast eine Umdrehung`, 'if (abs(ziel - stellung) > 8) {', '  motor.step(ziel - stellung);', '  stellung = ziel;', '}'); wait = 20; }
    else if (cond) { L(`if (${A}) motor.step(16);`); wait = 0; } else L('motor.step(512);   // eine Vierteldrehung', 'delay(500);');
  }
  if (d.rgb[0]) { const P = d.rgb[0].pins, N = ['ROT', 'GRUEN', 'BLAU']; P.forEach((p, i) => { if (p) { c(N[i], p); set.push(`pinMode(${N[i]}, OUTPUT);`); } }); const pw = P.every((p) => p && isPwm(p)); if (val && pw) L(`analogWrite(ROT, 255 - ${val} / 4);`, `analogWrite(BLAU, ${val} / 4);`); else N.forEach((n, i) => P[i] && L(`digitalWrite(${n}, HIGH);`, 'delay(500);', `digitalWrite(${n}, LOW);`)); }
  if (d.seg7[0]) { vars.push(`const int BALKEN[] = {${d.seg7[0].pins.map(num).join(', ')}};  // a b c d e f g`, 'const byte ZIFFER[] = {0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110, 0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111};'); set.push('for (int i = 0; i < 7; i++) pinMode(BALKEN[i], OUTPUT);'); fn.push('void zeige(int z) {', '  for (int i = 0; i < 7; i++) digitalWrite(BALKEN[i], bitRead(ZIFFER[z], i));', '}'); if (cond) { vars.push('int zahl = 0;', 'bool vorher = false;'); L(`if (${A} && !vorher) zahl = (zahl + 1) % 10;`, `vorher = ${A};`, 'zeige(zahl);'); } else if (val) L(`zeige(map(${val}, 0, 1023, 0, 9));`); else L('for (int z = 0; z < 10; z++) {', '  zeige(z);', '  delay(1000);', '}'); }
  if (d.hc595[0]) { const h = d.hc595[0]; c('DATEN', h.daten); c('TAKT', h.takt); c('UEBERNAHME', h.merk); set.push('pinMode(DATEN, OUTPUT);', 'pinMode(TAKT, OUTPUT);', 'pinMode(UEBERNAHME, OUTPUT);'); fn.push('void ausgeben(byte muster) {  // ein Bit je Ausgang', '  digitalWrite(UEBERNAHME, LOW);', '  shiftOut(DATEN, TAKT, MSBFIRST, muster);', '  digitalWrite(UEBERNAHME, HIGH);  // jetzt zeigen alle acht Ausgänge das Muster', '}'); if (cond) L(`ausgeben(${A} ? 255 : 0);`); else if (val) L(`int anzahl = map(${val}, 0, 1023, 0, 8);`, 'ausgeben((1 << anzahl) - 1);  // so viele LEDs von links'); else L('for (int i = 0; i < 8; i++) {', '  ausgeben(1 << i);', '  delay(120);', '}'); }
  d.l293d.slice(0, 2).forEach((m, i) => { const z = i ? '2' : ''; c(`VOR${z}`, m.a); c(`ZURUECK${z}`, m.b); set.push(`pinMode(VOR${z}, OUTPUT);`, `pinMode(ZURUECK${z}, OUTPUT);`); const pw = m.tempo && isPwm(m.tempo); if (m.tempo) { c(`TEMPO${z}`, m.tempo); set.push(`pinMode(TEMPO${z}, OUTPUT);`); }
    fn.push(`void motor${z}(int tempo) {  // -255 bis 255`, `  digitalWrite(VOR${z}, tempo > 0 ? HIGH : LOW);`, `  digitalWrite(ZURUECK${z}, tempo < 0 ? HIGH : LOW);`, ...(m.tempo ? [pw ? `  analogWrite(TEMPO${z}, abs(tempo));` : `  digitalWrite(TEMPO${z}, tempo != 0 ? HIGH : LOW);`] : []), '}'); });
  if (d.l293d.length) { const M = d.l293d.slice(0, 2).map((_, i) => `motor${i ? '2' : ''}`), alle = (x) => M.map((f) => `${f}(${x});`); if (cond) L(...alle(`${A} ? 255 : 0`)); else if (val) L(...alle(`map(${val}, 0, 1023, -255, 255)`)); else L(...alle('220'), 'delay(2000);', ...alle('0'), 'delay(500);', ...alle('-220'), 'delay(2000);', ...alle('0'), 'delay(500);'); }
  if (d.lcd[0]) { inc.push('#include <LiquidCrystal_I2C.h>'); vars.push('LiquidCrystal_I2C lcd(0x27, 16, 2);'); set.push('lcd.init();', 'lcd.backlight();', `lcd.print("${showV ? valName + ':' : 'Hallo Welt'}");`); if (showV) { L('lcd.setCursor(0, 1);', `lcd.print(${showV});`, 'lcd.print("    ");'); wait = 300; } else { L('lcd.setCursor(0, 1);', 'lcd.print(millis() / 1000);', 'lcd.print(" s");'); wait = 200; } }
  if (!con.length && !vars.length) return null;
  if (wait) L(`delay(${wait});`); if (!loop.length) L('delay(100);');
  const i = loop.findIndex((x) => x.startsWith('bool an = ')); if (i >= 0 && !loop.some((x, j) => j !== i && /\ban\b/.test(x))) loop.splice(i, 1);
  const ind = (a) => a.map((s) => `  ${s}`).join('\n');
  return [inc.join('\n'), con.join('\n'), vars.join('\n'), `void setup() {\n${ind(set)}\n}`, fn.join('\n'), `void loop() {\n${ind(loop)}\n}`].filter(Boolean).join('\n\n') + '\n';
}
