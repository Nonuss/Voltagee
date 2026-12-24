import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../src/core/sim.js';
import { PROJECTS, startCircuit } from '../src/projects/index.js';
import { advise } from '../src/advisor/index.js';
import { clashes, isWire, sockets } from '../src/core/edit.js';

const load = (id) => { const c = PROJECTS.find((p) => p.id === id).make().c, sim = new Sim(); sim.setCircuit(c); const err = sim.setCode(c.code || ''); return { c, sim, err, by: (t, k = 0) => c.parts.filter((p) => p.type === t)[k], go: (s) => { for (let x = 0; x < s; x += 0.02) sim.advance(0.02, 5000); }, e: (p) => sim.elById.get(p.id) }; };
const mA = (s, p) => Math.abs(s.e(p).mean[0]) * 1000, set = (s, p, k, v) => { p.props[k] = v; s.sim.setCircuit(s.c); };
const peak = (s, p, T) => { let m = 0; for (let x = 0; x < T; x += 0.05) { s.go(0.05); m = Math.max(m, mA(s, p)); } return m; };
test('LED-Ströme liegen zwischen 5 und 20 mA', () => { for (const id of ['blinklicht', 'ampel', 'reaktion', 'blinker-555', 'gleichrichter']) { const s = load(id); for (const l of s.c.parts.filter((p) => p.type === 'led')) { const m = peak(s, l, 9); assert.ok(m > 5 && m < 20, `${id} ${l.props.color}: ${m}`); } } });
test('Taster, Dimmer, Nachtlicht', () => {
  let s = load('taster'); s.go(0.3); assert.ok(mA(s, s.by('led')) < 0.01); s.sim.st(s.by('button').id).pressed = true; s.go(0.3); assert.ok(mA(s, s.by('led')) > 5);
  s = load('dimmer'); set(s, s.by('pot'), 'pos', 0); s.go(0.5); const a = mA(s, s.by('led')); set(s, s.by('pot'), 'pos', 1); s.go(0.5); const b = mA(s, s.by('led')); assert.ok(Math.min(a, b) < 0.1 && Math.max(a, b) > 5, `${a} ${b}`);
  s = load('nachtlicht'); s.go(0.5); assert.ok(mA(s, s.by('led')) < 0.1); set(s, s.by('ldr'), 'lux', 2); s.go(0.5); assert.ok(mA(s, s.by('led')) > 5);
});
test('Thermometer zeigt 22 Grad', () => { const s = load('thermometer'); s.go(1.5); const t = s.sim.uno.lcd.buf.map((r) => (Array.isArray(r) ? r.map((x) => (typeof x === 'number' ? String.fromCharCode(x) : x)).join('') : r)).join('|'); assert.match(t, /2[12]\.\d Grad C/); });
test('Servo folgt dem Knopf', () => { const s = load('servo'); s.go(1.5); const a = s.sim.st(s.by('servo').id).ang; assert.ok(Math.abs(a - 90) < 3, a); });
test('Motor und Relais arbeiten', () => { let s = load('motor'), m = 0; for (let i = 0; i < 90; i++) { s.go(0.05); m = Math.max(m, mA(s, s.by('motor'))); } assert.ok(m > 30, m); s = load('relais'); assert.ok(peak(s, s.by('lamp'), 2) > 80); });
test('Reihe und parallel: Spannungen', () => { const s = load('reihe-parallel'); s.go(2); const u = s.c.parts.filter((p) => p.type === 'lamp').map((p) => Math.abs(s.sim.vMean[s.e(p).n[0]] - s.sim.vMean[s.e(p).n[1]])); assert.ok(Math.abs(u[0] - 3) < 0.05 && Math.abs(u[1] - 3) < 0.05 && u[2] > 5.8 && u[3] > 5.8, u.join()); });
test('Spannungsteiler: 6,19 V', () => { const s = load('spannungsteiler'); s.go(0.5); const e = s.e(s.by('meter')); const u = s.sim.vMean[e.n[0]] - s.sim.vMean[e.n[1]]; assert.ok(Math.abs(u - 6.186) < 0.02, u); });
test('Nachleuchten: LED geht langsam aus', () => { const s = load('nachleuchten'); s.go(5); const a = mA(s, s.by('led')); assert.ok(a > 4, a); set(s, s.by('slide'), 'on', true); s.go(0.5); const b = mA(s, s.by('led')); s.go(4); const c = mA(s, s.by('led')); assert.ok(b < a * 0.7 && b > 0.5 && c < b * 0.2, [a, b, c].join()); });
test('Dämmerungsschalter', () => { const s = load('daemmerung'); s.go(0.3); assert.ok(mA(s, s.by('led')) < 0.05); set(s, s.by('ldr'), 'lux', 1); s.go(0.3); const m = mA(s, s.by('led')); assert.ok(m > 5 && m < 20, m); });
test('Transformator halbiert die Spannung', () => { const s = load('transformator'); s.go(1); const e = s.e(s.by('lamp')), I = e.rms[0]; assert.ok(I > 0.17 && I < 0.21, I); });
test('Startaufbau: genau der Vorwiderstand fehlt', () => { const c = startCircuit(), sim = new Sim(); sim.setCircuit(c); sim.setCode(c.code); sim.advance(0.3, 5000); const a = advise({ c, sim }).filter((x) => x.level === 'fehler'); assert.equal(a.length, 1); assert.match(a[0].title, /Vorwiderstand/); });
test('Neue Projekte: Bewegung, Fenster, Richtung, Joystick, Solar', () => {
  let s = load('ganglicht'); s.go(1); assert.ok(mA(s, s.by('led')) < 0.05); set(s, s.by('pir'), 'move', true); s.go(0.5); assert.ok(mA(s, s.by('led')) > 5); set(s, s.by('pir'), 'move', false); s.go(12); assert.ok(mA(s, s.by('led')) < 0.05);
  s = load('fensterwaechter'); s.go(1); assert.ok(peak(s, s.by('buzzer'), 1) < 0.1); set(s, s.by('reed'), 'magnet', false); assert.ok(peak(s, s.by('buzzer'), 1) > 5);
  s = load('motorrichtung'); const w = () => s.sim.st(s.by('motor').id).w; s.go(1.8); assert.ok(w() > 100); s.go(3); assert.ok(w() < -50, w());
  s = load('joystickservo'); const g = () => s.sim.st(s.by('servo').id).ang; s.go(1.2); assert.ok(Math.abs(g() - 90) < 4, g()); set(s, s.by('joystick'), 'x', 1); s.go(1.2); assert.ok(g() > 176, g());
  s = load('solarlicht'); s.go(1); assert.ok(s.sim.st(s.by('motor').id).w > 100 && mA(s, s.by('led')) > 5); set(s, s.by('solar'), 'sun', 200); s.go(4); assert.ok(Math.abs(s.sim.st(s.by('motor').id).w) < 1 && mA(s, s.by('led')) < 0.1); s.c.parts = s.c.parts.filter((p) => p.type !== 'motor'); s.sim.setCircuit(s.c); s.go(1); assert.ok(mA(s, s.by('led')) > 5);
});

const lcd = (s) => { const l = s.sim.els.find((e) => e.part.type === 'lcd').st.bild; return l ? l.zeilen : ['', '']; };
test('Bestzeit: misst, merkt sich die beste und behält sie nach dem Neustart', () => {
  const s = load('bestzeit'), t = s.sim.st(s.by('button').id), an = () => mA(s, s.by('led')) > 5, runde = (warte) => { let n = 0; while (!an() && n++ < 400) s.go(0.02); assert.ok(an(), 'LED geht an'); s.go(warte); t.pressed = true; s.sim.changed(); s.go(0.1); t.pressed = false; s.sim.changed(); s.go(0.3); const z = +/Zeit: (\d+) ms/.exec(lcd(s)[0])[1]; s.go(2.2); return z; };
  s.go(1.5); assert.match(lcd(s)[1], /noch keine/); const a = runde(0.4), b = runde(0.2), c = runde(0.6); assert.ok(b < a && a < c, [a, b, c].join()); assert.match(lcd(s)[1], new RegExp(` ${b} ms`)); s.sim.resetUno(); s.go(1.5); assert.match(lcd(s)[1], new RegExp(` ${b} ms`), 'bleibt gespeichert');
  t.pressed = true; s.sim.changed(); s.go(0.5); t.pressed = false; s.sim.changed(); s.go(0.3); t.pressed = true; s.sim.changed(); let z = 0; while (!/Zu frueh/.test(lcd(s)[0]) && z++ < 300) s.go(0.02); assert.match(lcd(s)[0], /Zu frueh/); assert.match(lcd(s)[1], new RegExp(` ${b} ms`));
});
test('Eieruhr: stellt ein, zählt herunter, piept und lässt sich abbrechen', () => {
  const s = load('eieruhr'), t = s.sim.st(s.by('button').id), druck = () => { t.pressed = true; s.sim.changed(); s.go(0.2); t.pressed = false; s.sim.changed(); s.go(0.2); }, pos = (p) => { set(s, s.by('pot'), 'pos', p); s.go(0.3); return lcd(s)[1].trim(); };
  s.go(1.5); assert.equal(pos(0), '0:10'); assert.equal(pos(1), '10:00'); assert.equal(pos(0), '0:10'); druck(); s.go(3); assert.match(lcd(s)[1], /^0:0[67]/); assert.ok(mA(s, s.by('buzzer')) < 0.1); druck(); s.go(0.2); assert.equal(lcd(s)[1].trim(), '0:10', 'abgebrochen');
  druck(); s.go(9); assert.ok(peak(s, s.by('buzzer'), 2.5) > 5, 'piept am Ende'); assert.match(lcd(s)[1], /^0:/); s.go(1.5); assert.equal(lcd(s)[1].trim(), '0:10');
});
test('Lauflicht: immer genau eine LED, hin und zurück', () => { const s = load('lauflicht'), L = s.c.parts.filter((p) => p.type === 'led'), f = []; for (let i = 0; i < 200; i++) { s.go(0.02); const an = L.map((l, k) => (mA(s, l) > 5 ? k : -1)).filter((k) => k >= 0); if (an.length === 1 && f.at(-1) !== an[0]) f.push(an[0]); } assert.match(f.join(''), /^0123432101234321/); });
