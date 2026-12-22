import test from 'node:test';
import assert from 'node:assert/strict';
import { compileSketch } from '../src/core/sketch.js';
import { Uno } from '../src/core/uno.js';
import { advise } from '../src/advisor/index.js';
import { Sim } from '../src/core/sim.js';
import { sanitize } from '../src/core/edit.js';

const w = (body, pre = '') => `${pre}\nvoid setup(){${body}}\nvoid loop(){}`;
const err = (src) => { try { compileSketch(src); return null; } catch (e) { return e; } };

test('Code kommt nicht an den Browser heran', () => {
  for (const n of ['window', 'document', 'fetch', 'globalThis', 'localStorage', 'location', 'process', 'require', 'eval', 'Function', 'constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf', 'rt', 'arguments', 'this', 'self', 'import'])
    for (const b of [`${n};`, `${n}();`, `int a=${n};`, `${n}.x=1;`, `${n}["a"]=1;`, `Serial.println(${n});`, `Serial.println(${n}("a"));`]) {
      const e = err(w(b)); assert.ok(e, `„${b}“ wurde angenommen`); assert.equal(e.name, 'SketchError', `${b}: ${e.message}`);
    }
});
test('Methoden, die es am Arduino nicht gibt, werden abgelehnt', () => {
  for (const b of ['String s="a"; s.constructor("x");', 'String s="a"; s.constructor;', 'String s="a"; s.__proto__;', 'Serial.constructor("x");', 'String s="a"; s.toString();', 'int a[3]; a.constructor;', 'int a[3]; a.length;']) {
    const e = err(w(b)); assert.ok(e, b); assert.equal(e.name, 'SketchError', `${b}: ${e.message}`);
  }
});
test('Eigene Namen dürfen wie Dinge aus JavaScript heißen', () => {
  for (const n of ['constructor', 'window', 'let', 'yield', 'toString', 'rt', 'await', 'var', 'function', 'eval', 'arguments']) {
    assert.equal(err(w(`Serial.println(${n});`, `int ${n}=3;`)), null, n);
    assert.equal(err(`int ${n}(int a){return a;}\nvoid setup(){${n}(2);}\nvoid loop(){}`), null, `Funktion ${n}`);
  }
});
test('Texte können nicht aus der Zeichenkette ausbrechen', () => {
  const u = new Uno(); globalThis.boese = 0;
  const e = u.load(w('Serial.begin(9600);Serial.print("\\"+(globalThis.boese=1)+\\"");Serial.print("`${globalThis.boese=1}`");Serial.print(\'\\\'\');'));
  assert.ok(!e, e?.message);
  for (let t = 0; t <= 100000; t += 500) u.run(t, t + 500);
  assert.equal(globalThis.boese, 0); delete globalThis.boese;
});
test('Endlosschleifen und tiefe Aufrufe halten die Seite nicht an', () => {
  for (const src of [w('while(1);'), w('for(;;){}'), w('while(true){int a=1;a++;}'), w('do{}while(1);'), 'int f(int a){return f(a+1);}\nvoid setup(){f(1);}\nvoid loop(){}', 'void setup(){}\nvoid loop(){}']) {
    const u = new Uno(), t0 = performance.now(); const e = u.load(src);
    if (!e) for (let t = 0; t <= 20000; t += 500) u.run(t, t + 500);
    assert.ok(performance.now() - t0 < 1500, src);
  }
});
test('Speicherfresser werden abgefangen', () => {
  for (const src of [w('a[0]=1;', 'long a[90000000];'), w('String s="aaaaaaaa";while(1){s+=s;}')]) {
    const u = new Uno(), t0 = performance.now(); const e = u.load(src); let x = e;
    if (!e) for (let t = 0; t <= 20000; t += 500) u.run(t, t + 500);
    x ||= u.error || u.err || u.fault; void x;
    assert.ok(performance.now() - t0 < 1500, src);
  }
});
test('Ein fremder Aufbau wird bereinigt', () => {
  const c = sanitize({ code: 5, parts: [{ type: '__proto__', x: 0, y: 0 }, { type: 'constructor', x: 0, y: 0 }, { type: 'resistor', x: 1, y: 1, ends: [[0, 0], [4, 0]], props: { r: '<img src=x onerror=1>' }, id: '"><script>' }], wires: [{ a: [0, 0], b: [1, 1], color: '"><img>' }] });
  assert.equal(c.code, ''); assert.equal(c.parts.length, 1); assert.ok(!JSON.stringify(c).includes('<'));
  assert.throws(() => sanitize({ parts: [{ type: 'uno', x: 'a', y: 0 }], wires: [] }));
  assert.throws(() => sanitize(null));
});
test('Fehlermeldungen aus fremdem Code enthalten kein HTML', () => {
  const c = sanitize({ code: 'void setup(){}\nvoid loop(){}\n"<img src=x onerror=alert(1)>";', parts: [{ type: 'uno', x: 0, y: 0 }], wires: [] });
  const s = new Sim(); s.setCircuit(c); const codeError = s.setCode(c.code); assert.ok(codeError); s.advance(0.05);
  const l = advise({ c, sim: s, codeError, sound: false }); assert.ok(l.length); for (const x of l) assert.ok(!/<img/i.test(x.title + x.text), x.text);
});
