// Lässt einen Plan laufen und sagt in klaren Meldungen, was nicht stimmt. Für KI gedacht, deshalb alles als Daten.
import { Sim } from '../core/sim.js';
import { DEFAULT_CODE } from '../core/build.js';
import { advise } from '../advisor/index.js';
import { si, pinNames, CATALOG } from '../parts/catalog.js';
import { SHAPE } from '../core/terminals.js';
import { lies, baue, anschluesse, schritte, teilNamens } from './plan.js';

const rein = (s) => String(s).replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export const lcdText = (sim) => (sim.els.find((e) => e.part.type === 'lcd')?.st.bild?.zeilen ?? []).map((z) => z.replace(/[\ue000-\ue007]/g, '◆').trimEnd());
export const serText = (sim) => sim.uno.serial.map((x) => x.s).join('');
const rund = (x, n = 3) => (Number.isFinite(x) && Math.abs(x) > 1e-6 ? +x.toPrecision(n) : 0);

// Zustand eines Teils mitschreiben: höchster und kleinster Strom seit dem letzten Zurücksetzen
class Schreiber {
  constructor(sim) { this.sim = sim; this.m = new Map(); this.ges = new Map(); }
  neu() { this.m.clear(); }
  nimm() { for (const e of this.sim.els) { const q = Math.max(...Array.from(e.rms, (x, k) => Math.max(Math.abs(e.mean[k]), x))), u = e.n.length === 2 ? this.sim.vMean[e.n[0]] - this.sim.vMean[e.n[1]] : 0; for (const M of [this.m, this.ges]) { const o = M.get(e.part.id) || { hi: 0, lo: Infinity, wechsel: 0, an: null, ton: false, uhi: -Infinity, ulo: Infinity }; o.hi = Math.max(o.hi, q); o.lo = Math.min(o.lo, q); if (u > o.uhi) o.uhi = u; if (u < o.ulo) o.ulo = u; const an = q > 4e-4; if (o.an !== null && an !== o.an) o.wechsel++; o.an = an; o.jetzt = q; M.set(e.part.id, o); } } }
}
const EIN = ['an', 'ein', 'on', 'true', '1', 'high', 'ton', 'dreht', 'angezogen', 'gedrueckt', 'gedrückt'], AUS = ['aus', 'off', 'false', '0', 'low', 'still', 'steht', 'abgefallen', 'los', 'losgelassen'];

// Gemessenes darf beim Runden ein wenig abweichen: „250 cm“ passt auch zu 251 cm. Zahlen ohne Einheit müssen genau stimmen
const EINHEIT = /(\d+(?:[.,]\d+)?)(\s*(?:cm|mm|m|°C|C|Grad|mV|V|%|lux|ms|s)(?![a-zäöü]))/gi;
export function textPasst(ist, soll) {
  soll = String(soll); if (ist.includes(soll)) return true; const Z = [], esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); let re = '', ab = 0;
  for (const m of soll.matchAll(EINHEIT)) { re += `${esc(soll.slice(ab, m.index))}(?<![\\d.,])(\\d+(?:[.,]\\d+)?)${esc(m[2])}`; Z.push(m[1]); ab = m.index + m[0].length; } if (!Z.length) return false;
  for (const m of ist.matchAll(new RegExp(re + esc(soll.slice(ab)), 'g'))) if (Z.every((z, i) => { const w = +z.replace(',', '.'), n = (z.split(/[.,]/)[1] || '').length; return Math.abs(+m[i + 1].replace(',', '.') - w) <= Math.max(10 ** -n, w * 0.01) + 1e-9; })) return true;
  return false;
}
// ms, so lange flattert ein Kontakt. Die Zahl der Wechsel ist so gewählt, dass sich beim Umschalten nichts zufällig aufhebt:
// Drücken zählt als zwei Drücke, Loslassen als zwei weitere
const PRELLEN = { an: [1.1, 0.6], aus: [1.1, 0.6, 0.9, 0.4] };
// Proben laufen mit prellenden Tastern, wie sie wirklich sind. Scheitert etwas nur daran, steht das in der Meldung
export function pruefe(plan, bau, opt = {}) {
  const e = durchlauf(plan, bau, { ...opt, prellen: true }); if (e.proben.every((p) => p.ok) || !plan.proben.some((p) => p && Object.keys(p.setze ?? p.set ?? {}).some((n) => teilNamens(plan, n)?.type === 'button'))) return e;
  for (const t of plan.teile) if (t.props) t.o.props = { ...t.o.props, ...t.props };
  const g = durchlauf(plan, bau, { ...opt, prellen: false }), nur = e.proben.filter((p, i) => !p.ok && g.proben[i].ok); if (!nur.length) return e;
  if (g.proben.every((p) => p.ok)) g.meldungen.push({ art: 'warnung', code: 'prellen', wo: 'code', text: `Mit echten Tastern klappt das nicht verlässlich (${nur.map((p) => p.was || `Probe ${p.probe}`).join(', ')}). Ein Taster schaltet beim Drücken und Loslassen einige Millisekunden lang mehrmals hin und her, das Programm zählt das als mehrere Drücke.`, hilfe: 'Entprell den Taster im Code: Nach jeder erkannten Änderung mindestens 20 Millisekunden warten, bevor du ihn wieder liest.' });
  return g.proben.every((p) => p.ok) ? g : e;
}
const PROBENFELDER = ['was', 'what', 'name', 'titel', 'setze', 'set', 'sende', 'send', 'warte', 'wait', 'erwarte', 'expect'];
function durchlauf(plan, bau, { dauer = 6, takt = 0.02, beim, prellen } = {}) {
  const { c, namen } = bau, sim = new Sim(), S = new Schreiber(sim), gesehen = new Map(), meldungen = []; sim.setCircuit(c); const codeError = sim.setCode(c.code || DEFAULT_CODE), frist = performance.now() + 45000;
  let zeit = 0, naechster = 0; const lauf = (s) => { for (const ende = zeit + s; zeit < ende - 1e-9 && !sim.failed && performance.now() < frist;) { const dt = Math.min(takt, ende - zeit); sim.advance(dt, 4000); zeit += dt; S.nimm(); beim?.(sim); if (zeit >= naechster) { naechster = zeit + 0.25; rat(); } } };
  const kennungen = [...c.parts, ...c.wires].map((o) => o.id), ohneId = (x) => { for (const k of kennungen) x = x.replace(k, ''); return x.replace(/[-:_,]+$/, '').replace(/[-:_,]{2,}/g, '-') || 'hinweis'; };
  const rat = () => { for (const a of advise({ c, sim, codeError: plan.uno ? codeError : null, sound: true })) { if (a.level === 'idee' || (a.level === 'tipp' && /^(strom|ton)/.test(a.id))) continue; const k = a.id; if (gesehen.has(k)) continue; const wo = (a.targets || []).map((id) => namen.get(id)).filter(Boolean).join(', ') || (a.id === 'code' || a.id === 'halt' ? 'code' : ''); gesehen.set(k, { art: { fehler: 'fehler', warnung: 'warnung', tipp: 'hinweis' }[a.level], code: ohneId(a.id), wo, text: `${rein(a.title)}. ${rein(a.text)}`, zeit: rund(zeit, 2), ...(a.fixes?.[0] ? { hilfe: rein(a.fixes[0].label) } : {}) }); } };
  lauf(plan.proben.length ? (plan.uno && /LiquidCrystal_I2C/.test(c.code) ? 1.6 : 0.5) : dauer); // Das Display braucht eine Sekunde zum Starten

  const proben = plan.proben.map((p, i) => {
    let geprellt = 0; const maengel = [], nenn = (n) => teilNamens(plan, n); if (!p || typeof p !== 'object') return { probe: i + 1, ok: false, text: ['Die Probe ist kein Objekt.'] }; let umbau = false;
    for (const n of Object.keys(p)) if (!PROBENFELDER.includes(n)) maengel.push(`Das Feld ${rein(n)} gibt es in Proben nicht. Möglich sind setze, sende, warte und erwarte. Passiert etwas nacheinander, schreib dafür mehrere Proben.`);
    for (const [n, w] of Object.entries(p.setze ?? p.set ?? {})) {
      const t = nenn(n); if (!t) { maengel.push(`${rein(n)} gibt es nicht.`); continue; } const st = sim.st(t.o.id), ja = typeof w === 'string' ? EIN.includes(w.toLowerCase()) : !!w;
      if (t.type === 'button') { const z = typeof w === 'object' ? !!(w.gedrueckt ?? w.pressed) : ja; if (prellen && z !== !!st.pressed) PRELLEN[z ? 'an' : 'aus'].forEach((ms, i) => { st.pressed = i % 2 ? !z : z; sim.changed(); lauf(ms / 1000); geprellt += ms / 1000; }); st.pressed = z; sim.changed(); continue; } if (t.type === 'joystick') { const m = { links: [-1, 0], rechts: [1, 0], oben: [0, -1], unten: [0, 1], mitte: [0, 0] }[String(w).toLowerCase()]; if (m) { [t.o.props.x, t.o.props.y] = m; t.o.props.hold = false; umbau = true; continue; } if (typeof w !== 'object' || !w) { st.pressed = ja; sim.changed(); continue; } } if (['reed', 'pir'].includes(t.type) && typeof w !== 'object') { t.o.props[CATALOG[t.type].quick] = ja || ['nah', 'da', 'bewegung', 'geschlossen', 'zu'].includes(String(w).toLowerCase()); umbau = true; continue; } if (t.type === 'slide') { t.o.props.on = typeof w === 'object' ? !!w.on : w === 'rechts' || ja; umbau = true; continue; }
      const k = CATALOG[t.type].quick, f = (CATALOG[t.type].fields || []), set = typeof w === 'object' && w ? w : k ? { [k]: w } : null; if (!set) { maengel.push(`${t.name} lässt sich nicht verstellen.`); continue; } for (const [q, v] of Object.entries(set)) { const g = f.find((x) => x[0] === q); if (!g) { maengel.push(`${t.name} hat keine Einstellung ${rein(q)}.`); continue; } const lim = g[3]; t.o.props[q] = typeof v === 'number' && ['range', 'log'].includes(g[2]) ? Math.min(lim[1], Math.max(lim[0], v)) : v; umbau = true; }
    }
    if (umbau) sim.setCircuit(c); if (typeof (p.sende ?? p.send) === 'string') sim.uno.sendSerial(p.sende ?? p.send);
    const w = Math.min(20, Math.max(0.02, +(p.warte ?? p.wait ?? 0.5) || 0.5)), mess = Math.min(w, 0.15); lauf(Math.max(0, w - mess - geprellt)); // Mit und ohne Prellen wird im selben Augenblick gemessen
    S.neu(); const blink = Object.values(p.erwarte ?? p.expect ?? {}).some((x) => ['blinkt', 'piept', 'wechselt'].includes(x)); lauf(blink ? Math.max(mess, 2.5) : mess);
    for (const [n, w0] of Object.entries(p.erwarte ?? p.expect ?? {})) {
      const g = n.toLowerCase(), s = typeof w0 === 'string' ? w0.toLowerCase() : w0; if (g === 'seriell' || g === 'serial') { if (!textPasst(serText(sim), w0)) maengel.push(`Im seriellen Monitor steht nicht „${rein(w0)}“, sondern zuletzt „${rein(serText(sim).slice(-80).trim())}“.`); continue; }
      const punkt = n.indexOf('.'); if (punkt > 0) { const t = nenn(n.slice(0, punkt)), k = t && anschluesse(t.type, t.props).findIndex((q) => q.includes(n.slice(punkt + 1).toLowerCase())); if (!t || k < 0) { maengel.push(`${rein(n)} gibt es nicht.`); continue; } const u = sim.vMean[sim.elById.get(t.o.id).n[k]] ?? 0, [a, b] = Array.isArray(w0) ? w0 : [w0 - 0.15, w0 + 0.15]; if (!(u >= a && u <= b)) maengel.push(`An ${n} liegen ${si(u, 'V')}, erwartet waren ${a} bis ${b} V.`); continue; }
      const t = nenn(n); if (!t) { maengel.push(`${rein(n)} gibt es nicht.`); continue; } const m = S.m.get(t.o.id) || { hi: 0, lo: 0, wechsel: 0 }, st = sim.st(t.o.id);
      if (t.type === 'lcd') { const z = lcdText(sim).join('\n'); if (!textPasst(z, w0)) maengel.push(`Auf ${t.name} steht „${rein(z.replace('\n', ' | '))}“, erwartet war „${rein(w0)}“.`); continue; }
      if (t.type === 'servo') { const [a, b] = Array.isArray(w0) ? w0 : [+w0 - 5, +w0 + 5]; if (!(st.ang >= a && st.ang <= b)) maengel.push(`${t.name} steht auf ${Math.round(st.ang)} Grad, erwartet waren ${a} bis ${b}.`); continue; }
      if (t.type === 'stepper' && typeof w0 !== 'string') { const [a, b] = Array.isArray(w0) ? w0 : [+w0 - 3, +w0 + 3]; if (!(st.ang >= a && st.ang <= b)) maengel.push(`${t.name} hat sich um ${Math.round(st.ang)} Grad gedreht, erwartet waren ${a} bis ${b}.`); continue; }
      const an = t.type === 'stepper' ? Math.abs(st.upm) > 0.3 : t.type === 'motor' ? Math.abs(st.w || 0) > 5 : t.type === 'relay' ? st.pos > 0.9 : t.type === 'piezo' ? sim.uno.pins.some((q) => q.tone && q.tone.end > sim.uno.us) : m.hi > 4e-4, wort = an ? (m.wechsel ? 'wechselt' : 'an') : 'aus';
      if (['blinkt', 'piept', 'wechselt'].includes(s)) { if (m.wechsel < 2) maengel.push(`${t.name} blinkt nicht, sondern ist ${wort}.`); } else if (EIN.includes(String(s)) ? !an : AUS.includes(String(s)) ? an : (maengel.push(`${rein(w0)} verstehe ich bei ${t.name} nicht.`), false)) maengel.push(`${t.name} ist ${wort}, erwartet war ${rein(w0)}.`);
    }
    return { probe: i + 1, ok: !maengel.length, ...(typeof p.was === 'string' ? { was: rein(p.was) } : {}), ...(maengel.length || Object.keys(p.erwarte ?? p.expect ?? {}).length ? {} : { offen: true }), ...(maengel.length ? { text: maengel } : {}) };
  });
  meldungen.push(...gesehen.values()); if (sim.failed) meldungen.push({ art: 'fehler', code: 'rechnung', wo: '', text: 'Die Schaltung lässt sich so nicht berechnen.' }); if (performance.now() > frist) meldungen.push({ art: 'hinweis', code: 'zeit', wo: '', text: 'Die Prüfung wurde nach 45 Sekunden beendet, weil der Aufbau sehr rechenintensiv ist.' });
  for (const p of proben) if (!p.ok) meldungen.push({ art: 'fehler', code: 'probe', wo: `proben[${p.probe - 1}]`, text: p.text.join(' ') });
  const messwerte = plan.teile.filter((t) => SHAPE[t.type].pins === undefined).map((t) => { const m = S.ges.get(t.o.id); return m && { teil: t.name, strom_mA: rund(m.hi * 1000), spannung_V: [rund(m.ulo), rund(m.uhi)] }; }).filter(Boolean);
  return { meldungen, proben, messwerte, lcd: lcdText(sim), seriell: serText(sim).slice(-600).split('\n').slice(-9).join('\n').trim(), sekunden: rund(zeit, 3) };
}

// Alles in einem: lesen, legen, prüfen
export function werte(roh, opt = {}) {
  const l = lies(roh); if (!l.plan) return { ok: false, stufe: 'lesen', meldungen: l.meldungen };
  const b = baue(l.plan, opt); if (!b.ok) return { ok: false, stufe: 'legen', meldungen: [...l.meldungen, b.meldung] };
  const p = opt.ohneLauf ? { meldungen: [] } : pruefe(l.plan, b, opt), meldungen = [...l.meldungen, ...p.meldungen], frisch = structuredClone(b.c); if (l.plan.proben.length) for (const t of l.plan.teile) { const o = frisch.parts.find((x) => x.id === t.o.id); if (o) o.props = { ...t.props }; }
  return { ok: !meldungen.some((m) => m.art === 'fehler' || m.art === 'warnung'), stufe: 'fertig', titel: l.plan.titel, meldungen, proben: p.proben, messwerte: p.messwerte, lcd: p.lcd, seriell: p.seriell, sekunden: p.sekunden, lage: b.lage, kabel: b.kabel, c: frisch, steps: schritte(l.plan, b) };
}
// Was an die KI zurückgeht: ohne den Aufbau selbst und ohne Leeres
export function bericht(e) { const { c, steps, ...r } = e; void c; void steps; for (const k of Object.keys(r)) if (k !== 'meldungen' && (r[k] === undefined || r[k] === '' || (Array.isArray(r[k]) && !r[k].length))) delete r[k]; if (!e.ok) { delete r.kabel; delete r.lage; } return r; }
void pinNames;
