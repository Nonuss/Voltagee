import test from 'node:test';
import assert from 'node:assert/strict';
import { TITLES } from '../src/lexikon/titles.js';
import { E, GROUPS } from '../src/lexikon/texte.js';
import { PROG, passt, TAKT } from '../src/lexikon/bilder/prog.js';
import { G } from '../src/lexikon/bilder/zeichner.js';
import { PROJECTS } from '../src/projects/index.js';

globalThis.matchMedia ??= () => ({ matches: false }); const { BILDER } = await import('../src/lexikon/figur.js');
test('Jeder Begriff hat Text, bewegtes Bild und gültige Verweise', () => {
  assert.deepEqual(Object.keys(TITLES).sort(), Object.keys(E).sort());
  for (const [id, e] of Object.entries(E)) { assert.ok(BILDER[id]?.alt, `${id}: Bild`); assert.ok(GROUPS.some(([g]) => g === e.g), id); assert.ok(e.rel.length > 1 && !e.rel.includes(id), id); for (const r of e.rel) assert.ok(TITLES[r], `${id}: ${r}`); if (e.pro) assert.ok(PROJECTS.some((p) => p.id === e.pro), `${id}: ${e.pro}`); assert.doesNotMatch(JSON.stringify(e), /[–—]/, id); }
  for (const p of PROJECTS) for (const l of p.lex) assert.ok(TITLES[l], `${p.id}: ${l}`);
});
const NIL = new Proxy({}, { get: (_, k) => (/Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
const spiel = (id) => { const f = PROG[id], v = Object.fromEntries(f.c.map((c) => [c.k, c.v])), s = {}, g = new G(NIL); let t = 0; const z = { f, v, s, los: (sek) => { for (let i = 0; i < sek * 50; i++) { t += 0.02; g.begin(0.02, t); f.d(g, v, s); } return f.read(v, s); } }; z.los(0.02); return z; };
test('Variable läuft über wie am Uno', () => {
  const a = new Int16Array(1), b = new Uint8Array(1), c = new Int32Array(1); for (const x of [0, 41, 255, 256, -1, 32767, 32768, -32769, 2147483648, -2147483649]) { a[0] = x; b[0] = x; c[0] = x; assert.equal(passt(x, 'int'), a[0]); assert.equal(passt(x, 'byte'), b[0]); assert.equal(passt(x, 'long'), c[0]); }
  const x = spiel('variable'); x.v.g++; x.los(0.1); assert.equal(x.s.z, 32767); x.v.p++; assert.match(x.los(0.1), /größten Zahl geht es bei der kleinsten/); assert.equal(x.s.z, -32768); x.v.m++; assert.match(x.los(0.1), /kleinsten Zahl geht es bei der größten/); assert.equal(x.s.z, 32767); x.v.t = 'byte'; x.los(0.1); assert.equal(x.s.z, 41);
});
test('Bedingung, Schleife, Funktion und Liste rechnen richtig', () => {
  let x = spiel('bedingung'); for (const [o, f] of [['>', (g) => g > 25], ['<', (g) => g < 25], ['==', (g) => g === 25]]) for (const g of [10, 24, 25, 26, 40]) { x.v.o = o; x.v.g = g; x.los(0.04); assert.equal(x.s.ja, f(g), `${g} ${o} 25`); }
  x = spiel('schleife'); for (const n of [1, 5, 8]) { x.v.n = n; const G2 = new Set(); let ende; for (let i = 0; i < 1200; i++) { x.los(0.02); if (x.s.st === 2) G2.add(x.s.i); if (x.s.st === 4) ende = x.s.i; } assert.deepEqual([...G2].sort(), Array.from({ length: n }, (_, i) => i)); assert.equal(ende, n); }
  x = spiel('funktion'); x.v.x = 100; x.los(0.1); assert.ok(Math.abs(x.s.y - 254) < 1e-9); x = spiel('liste'); x.v.i = 4; assert.match(x.los(0.1), /fünfte Fach/); x.v.i = 5; assert.match(x.los(0.1), /0 bis 4/);
});
test('delay verpasst den Taster, millis nicht; der Interrupt merkt ihn immer', () => {
  const x = spiel('zeit'); while (x.s.u > 0.1) x.los(0.02); x.v.t = true; x.los(0.3); assert.equal(x.s.licht, 0); x.los(TAKT); assert.equal(x.s.licht, 1); x.v.t = false; x.v.m = 'millis'; x.los(0.06); assert.equal(x.s.licht, 0); x.v.t = true; x.los(0.04); assert.equal(x.s.licht, 1);
  const y = spiel('interrupt'); while (y.s.l !== 2) y.los(0.02); y.v.d++; y.los(0.1); assert.equal(y.s.isr, 1); y.los(1.5); assert.deepEqual([y.s.z, y.s.isr, y.s.l], [1, 0, 2]);
});
test('EEPROM behält, der Arbeitsspeicher vergisst', () => { const x = spiel('eeprom'); x.v.p++; x.los(0.1); assert.deepEqual([x.s.ram, x.s.ee], [4, 3]); x.v.an = false; assert.match(x.los(0.1), /leer/); x.v.an = true; x.los(0.1); assert.equal(x.s.ram, 3); x.v.p++; x.los(0.1); x.v.s++; x.los(0.1); x.v.an = false; x.los(0.1); x.v.an = true; x.los(0.1); assert.deepEqual([x.s.ram, x.s.ee], [4, 4]); });
test('Zustände ganzer Ansichten heißen nie wie ein gestaltetes Element', async () => { // „search“ machte die Seite beim Suchen 36 Pixel hoch
  const { readFileSync, readdirSync } = await import('node:fs'), lies = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
  const css = readdirSync(new URL('../src/styles/', import.meta.url)).filter((f) => f.endsWith('.css')).map((f) => lies(`styles/${f}`)).join('\n'), namen = new Set();
  for (const f of ['lexikon/view.js', 'ui/lernen.js', 'main.js', 'ui/tutorial.js', 'ui/guide.js']) for (const m of lies(f).matchAll(/\b(?:box|documentElement)\.classList\.(?:toggle|add)\('([\w-]+)'/g)) namen.add(m[1]);
  assert.ok(namen.has('gefiltert') && namen.size > 2); for (const n of namen) assert.doesNotMatch(css, new RegExp(`(^|[},\\n])\\s*\\.${n}\\s*[{,]`), n);
});
