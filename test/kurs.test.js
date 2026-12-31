// Der Kurs: Texte, Verweise, Rechnungen, Bilder und Filme stimmen mit der Werkbank überein
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIALS, LEKTIONEN, TEILE, teilVon } from '../src/tutorials/index.js';
import { BAUTEIL } from '../src/tutorials/bauteile.js';
import { Beobachter } from '../src/tutorials/beobachter.js';
import { Mess } from '../src/tutorials/messen.js';
import { TITLES } from '../src/lexikon/titles.js';
import { G } from '../src/lexikon/bilder/zeichner.js';
import { Sim } from '../src/core/sim.js';
import { umpolen } from '../src/advisor/richtung.js';
import { ROT, GELB, ledI, nacht } from '../src/kurs/rechnen.js';
import { FILME, FW, FH, laenge, szeneBei, lampeI, ledU } from '../src/kurs/filme.js';
import { KURS } from '../src/kurs/bilder.js';
import { satz, verweise } from '../src/kurs/text.js';
import { stand } from './hilfe/tutorials.js';
globalThis.matchMedia ??= () => ({ matches: false }); const { BILDER } = await import('../src/lexikon/figur.js');
const NIL = new Proxy({}, { get: (_, k) => (/Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 40 }) : () => {}), set: () => true });
const nah = (a, b, p, was) => assert.ok(Math.abs(a - b) <= Math.abs(b) * p + 1e-6, `${was}: ${a} statt ${b}`);
const laufe = (c, s) => { const sim = new Sim(); sim.setCircuit(c); if (c.code) assert.equal(sim.setCode(c.code), null); for (let t = 0; t < s; t += 0.1) sim.advance(0.1, 1e5); return sim; };
const texte = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(texte) : []);

test('Jedes Kapitel hat eine Frage, eine kurze Antwort und eine Erklärung', () => {
  assert.equal(LEKTIONEN.length, 54);
  for (const { t, k, kap } of LEKTIONEN) {
    const wo = `${t.id}/${kap}`; assert.ok(k.warum?.endsWith('?'), `${wo}: Frage`); assert.ok(k.kern?.length > 60 && k.kern.length < 260, `${wo}: Kern ${k.kern?.length}`); assert.ok(k.lektion?.length >= 3, `${wo}: Lektion`);
    assert.ok(k.lektion.some((b) => b.kette || b.rechne || b.bild || b.film), `${wo}: nur Text`); assert.ok(verweise(k).length >= 1, `${wo}: kein Verweis`);
  }
  for (const [id] of TEILE) assert.ok(TUTORIALS.some((t) => teilVon(t) === id), id);
});
test('Verweise, Bilder, Filme und Bauteile in den Lektionen gibt es', () => {
  const ARTEN = ['h', 'bild', 'unter', 'kette', 'rechne', 'formel', 'irrtum', 'merk', 'teil', 'film'];
  for (const { t, k, kap } of LEKTIONEN) {
    const wo = `${t.id}/${kap}`;
    for (const z of verweise(k)) { const m = z.match(/^kurs:(.+)\/(\d+)$/); if (m) { const u = TUTORIALS.find((x) => x.id === m[1]); assert.ok(u?.kapitel[+m[2]], `${wo}: ${z}`); assert.ok(z !== `kurs:${wo}`, `${wo} verweist auf sich selbst`); } else assert.ok(TITLES[z], `${wo}: ${z}`); }
    for (const b of k.lektion) { if (typeof b === 'string') continue; for (const f of Object.keys(b)) assert.ok(ARTEN.includes(f), `${wo}: ${f}`); if (b.bild) assert.ok(BILDER[b.bild], `${wo}: Bild ${b.bild}`); if (b.film) assert.ok(FILME[b.film], `${wo}: Film ${b.film}`); if (b.teil) assert.ok(BAUTEIL[b.teil], `${wo}: ${b.teil}`); if (b.rechne) for (const z of b.rechne) assert.ok(z.length === 4 && ['u', 'i', 'r'].includes(z[3]), `${wo}: ${z}`); }
    for (const x of texte([k.text, k.kern, k.lektion])) assert.doesNotMatch(satz(x), /\[\[|\]\]|undefined|[–—]/, wo);
    for (const r of k.regler ?? []) { const n = [r].flat()[0]; assert.ok(t.teile[n] && (t.teile[n].stufe ?? 0) <= kap, `${wo}: Regler ${n}`); }
  }
  for (const id of Object.keys(FILME)) assert.equal(LEKTIONEN.filter(({ k }) => k.lektion.some((b) => b.film === id)).length, 1, `Film ${id} kommt genau ein Mal vor`);
  assert.doesNotMatch(JSON.stringify([FILME, Object.values(KURS).map((f) => [f.alt, f.c])]), /[–—]/);
});
// Rechnet „3 V ÷ 220 Ω = 13,6 mA“ samt Einheiten nach. Was keine Rechnung ist, liefert null
const EIN = { '': 1, V: 1, A: 1, 'Ω': 1, s: 1, F: 1, W: 1, mA: 1e-3, mV: 1e-3, ms: 1e-3, 'kΩ': 1e3, 'µs': 1e-6, 'µA': 1e-6, cm: 1, mW: 1e-3, Hz: 1, Byte: 1 };
const wert = (x) => { const m = x.trim().replace(/(?<=\d)[. ](?=\d{3}\b)/g, '').match(/^(?:rund |gut |knapp |fast )?([−-]?\d+(?:,\d+)?) ?([a-zA-ZµΩ]*)$/); return m && m[2] in EIN ? +m[1].replace('−', '-').replace(',', '.') * EIN[m[2]] : null; };
function rechne(x) { const T = x.split(/ ([+−×÷]) /), W = T.filter((_, i) => i % 2 === 0).map(wert); if (W.some((w) => w === null)) return null; const O = T.filter((_, i) => i % 2); for (let i = 0; i < O.length;) if ('×÷'.includes(O[i])) { W.splice(i, 2, O[i] === '×' ? W[i] * W[i + 1] : W[i] / W[i + 1]); O.splice(i, 1); } else i++; return O.reduce((a, o, i) => (o === '+' ? a + W[i + 1] : a - W[i + 1]), W[0]); }
test('Alle Rechnungen in den Lektionen gehen auf', () => {
  assert.equal(rechne('2 + 3 × 4 − 6 ÷ 2'), 11); let n = 0; const aus = [];
  for (const { t, k, kap } of LEKTIONEN) for (const x of JSON.stringify(k.lektion.flatMap((b) => (b.rechne ? b.rechne.flatMap((z) => z.slice(1, 3)) : []))).match(/"[^"]*"/g) ?? []) {
    for (const s of x.slice(1, -1).replace(/^\(([\d, V]+) − ([\d, V]+)\)/, (_, a, b) => `${String(+(rechne(`${a} − ${b}`)).toFixed(4)).replace('.', ',')} V`).split(/, |\. /)) { const L = s.split(' = '); if (L.length < 2 || !/[+−×÷]/.test(s)) continue; const a = rechne(L[0]), b = wert(L.at(-1)); if (a === null || b === null) { aus.push(`${t.id}/${kap}: ${s}`); continue; } n++; nah(b, a, /rund|gut|knapp|fast/.test(L[1]) ? 0.1 : 0.012, `${t.id}/${kap}: ${s}`); }
  }
  assert.ok(n > 45, `${n} Rechnungen geprüft`); assert.deepEqual(aus, []);
});
test('Die Rechnung neben der Werkbank passt zur Messung', () => {
  for (const { t, k, kap } of LEKTIONEN.filter(({ k }) => k.jetzt)) {
    const wo = `${t.id}/${kap}`, s = stand(t, kap), sim = laufe(s.c, 1.5), j = k.jetzt(new Mess(sim, s.ids)); assert.ok(j.satz?.length > 10, wo);
    assert.doesNotMatch(JSON.stringify(j), /NaN|undefined|Infinity|null|[–—]/, wo); for (const z of j.zeilen) assert.ok(z.length === 3 && z[1] && ['u', 'i', 'r'].includes(z[2]), `${wo}: ${z}`);
  }
});
const drehe = (t, kap, name, props, dauer = 1) => { const s = stand(t, kap); Object.assign(s.c.parts.find((p) => p.id === s.ids[name]).props, props); const sim = laufe(s.c, dauer); return new Mess(sim, s.ids); }, tut = (id) => TUTORIALS.find((t) => t.id === id);
test('Bilder des Kurses rechnen wie die Werkbank', () => {
  for (const p of [0, 0.25, 0.5, 0.75, 1]) nah(ledI(6, 1000 * (1 - p) + 220, GELB), drehe(tut('poti'), 0, 'POTI', { pos: p }).i('LED1'), 0.05, `Poti bei ${p}`);
  for (const r of [10, 220, 1000]) nah(ledI(6, 220 + r, GELB), drehe(tut('reihe'), 0, 'R2', { r }).i('LED1'), 0.05, `Reihe mit ${r}`);
  for (const r of [220, 1000]) nah(ledI(6, r, ROT), drehe(tut('led'), 1, 'R1', { r }).i('LED1'), 0.05, `LED mit ${r}`);
  for (const lux of [1, 10, 1000]) { const m = drehe(tut('transistor'), 1, 'LDR1', { lux }), n = nacht(lux); assert.equal(m.i('LAMPE1') > 0.05, n.lampe > 0.05, `Nachtlicht bei ${lux} Lux: ${m.i('LAMPE1')} ${n.lampe}`); }
  for (const v of [1.5, 3, 6]) nah(lampeI(v), drehe(tut('stromkreis'), 1, 'BAT', { v }, 6).i('LAMPE1'), 0.06, `Lampe an ${v} V`);
  { const m = drehe(tut('led'), 1, 'R1', { r: 220 }); nah(ledU(m.i('LED1')), m.u('LED1'), 0.02, 'Spannung der LED'); }
});
test('Umgedrehte LED bleibt dunkel, zurückgedreht leuchtet sie', () => {
  const t = tut('led'), s = stand(t, 0), sim = laufe(s.c, 0.2), b = new Beobachter(sim, s.ids), seh = t.kapitel[0].seh; b.tick(seh); assert.ok(b.fertig.has(0)); umpolen(s.c, s.c.parts.find((p) => p.id === s.ids.LED1)); sim.setCircuit(s.c); sim.advance(0.5, 1e6); b.tick(seh); assert.ok(b.fertig.has(1)); assert.ok(!b.an('LED1'));
});
test('Bilder und Filme laufen ohne Fehler durch', () => {
  for (const [id, f] of Object.entries(KURS)) { const g = new G(NIL); for (const w of [0, 0.5, 1]) { const v = Object.fromEntries(f.c.map((c) => [c.k, typeof c.v === 'number' && c.max ? c.min + (c.max - c.min) * w : c.v])), s = {}; for (let i = 0; i < 40; i++) { g.begin(0.02, i * 0.02); f.d(g, v, s); } assert.doesNotMatch(f.read(v, s), /NaN|undefined|[–—]/, id); } }
  for (const [id, f] of Object.entries(FILME)) { const g = new G(NIL, FW, FH), L = laenge(f); assert.ok(L > 40 && L < 110, `${id}: ${L} s`); for (let T = 0; T <= L; T += 0.1) { const z = szeneBei(f, T); g.begin(0.1, T); z.s.d(g, z.t); } for (const s of f.szenen) assert.ok(s.x.length / s.s < 21, `${id}: „${s.x}“ ist zu lang zum Mitlesen (${(s.x.length / s.s).toFixed(1)} Zeichen je Sekunde)`); }
});
