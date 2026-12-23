// Lässt einen Plan laufen und sagt in klaren Meldungen, was nicht stimmt. Für KI gedacht, deshalb alles als Daten.
import { Sim } from '../core/sim.js';
import { DEFAULT_CODE } from '../core/build.js';
import { advise } from '../advisor/index.js';
import { si, pinNames, CATALOG } from '../parts/catalog.js';
import { SHAPE } from '../core/terminals.js';
import { lies, baue, anschluesse, schritte } from './plan.js';

const rein = (s) => String(s).replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
export const lcdText = (sim) => { const l = sim.uno.lcd; return l ? l.buf.map((z) => (Array.isArray(z) ? z.map((x) => (typeof x === 'number' ? String.fromCharCode(x) : x)).join('') : String(z)).trimEnd()) : []; };
export const serText = (sim) => sim.uno.serial.map((x) => x.s).join('');
const rund = (x, n = 3) => (Number.isFinite(x) && Math.abs(x) > 1e-6 ? +x.toPrecision(n) : 0);

// Zustand eines Teils mitschreiben: höchster und kleinster Strom seit dem letzten Zurücksetzen
class Schreiber {
  constructor(sim) { this.sim = sim; this.m = new Map(); this.ges = new Map(); }
  neu() { this.m.clear(); }
  nimm() { for (const e of this.sim.els) { const q = Math.max(...Array.from(e.rms, (x, k) => Math.max(Math.abs(e.mean[k]), x))), u = e.n.length === 2 ? this.sim.vMean[e.n[0]] - this.sim.vMean[e.n[1]] : 0; for (const M of [this.m, this.ges]) { const o = M.get(e.part.id) || { hi: 0, lo: Infinity, wechsel: 0, an: null, ton: false, uhi: -Infinity, ulo: Infinity }; o.hi = Math.max(o.hi, q); o.lo = Math.min(o.lo, q); if (u > o.uhi) o.uhi = u; if (u < o.ulo) o.ulo = u; const an = q > 4e-4; if (o.an !== null && an !== o.an) o.wechsel++; o.an = an; o.jetzt = q; M.set(e.part.id, o); } } }
}
const EIN = ['an', 'ein', 'on', 'true', '1', 'high', 'ton', 'dreht', 'angezogen', 'gedrueckt', 'gedrückt'], AUS = ['aus', 'off', 'false', '0', 'low', 'still', 'steht', 'abgefallen', 'los', 'losgelassen'];

export function pruefe(plan, bau, { dauer = 6, takt = 0.02, beim } = {}) {
  const { c, namen } = bau, sim = new Sim(), S = new Schreiber(sim), T = new Map(plan.teile.map((t) => [t.name.toLowerCase(), t])), gesehen = new Map(), meldungen = []; sim.setCircuit(c); const codeError = sim.setCode(c.code || DEFAULT_CODE), frist = performance.now() + 45000;
  let zeit = 0, naechster = 0; const lauf = (s) => { for (const ende = zeit + s; zeit < ende - 1e-9 && !sim.failed && performance.now() < frist;) { sim.advance(Math.min(takt, ende - zeit), 4000); zeit += takt; S.nimm(); beim?.(sim); if (zeit >= naechster) { naechster = zeit + 0.25; rat(); } } };
  const kennungen = [...c.parts, ...c.wires].map((o) => o.id), ohneId = (x) => { for (const k of kennungen) x = x.replace(k, ''); return x.replace(/[-:_,]+$/, '').replace(/[-:_,]{2,}/g, '-') || 'hinweis'; };
  const rat = () => { for (const a of advise({ c, sim, codeError: plan.uno ? codeError : null, sound: true })) { if (a.level === 'idee' || (a.level === 'tipp' && /^(strom|ton)/.test(a.id))) continue; const k = a.id; if (gesehen.has(k)) continue; const wo = (a.targets || []).map((id) => namen.get(id)).filter(Boolean).join(', ') || (a.id === 'code' || a.id === 'halt' ? 'code' : ''); gesehen.set(k, { art: { fehler: 'fehler', warnung: 'warnung', tipp: 'hinweis' }[a.level], code: ohneId(a.id), wo, text: `${rein(a.title)}. ${rein(a.text)}`, zeit: rund(zeit, 2), ...(a.fixes?.[0] ? { hilfe: rein(a.fixes[0].label) } : {}) }); } };
  lauf(plan.proben.length ? 0.5 : dauer);

  const proben = plan.proben.map((p, i) => {
    const maengel = [], nenn = (n) => T.get(String(n).toLowerCase()); if (!p || typeof p !== 'object') return { probe: i + 1, ok: false, text: ['Die Probe ist kein Objekt.'] }; let umbau = false;
    for (const [n, w] of Object.entries(p.setze ?? p.set ?? {})) {
      const t = nenn(n); if (!t) { maengel.push(`${rein(n)} gibt es nicht.`); continue; } const st = sim.st(t.o.id), ja = typeof w === 'string' ? EIN.includes(w.toLowerCase()) : !!w;
      if (t.type === 'button') { st.pressed = typeof w === 'object' ? !!(w.gedrueckt ?? w.pressed) : ja; sim.changed(); continue; } if (t.type === 'slide') { t.o.props.on = typeof w === 'object' ? !!w.on : w === 'rechts' || ja; umbau = true; continue; }
      const k = CATALOG[t.type].quick, f = (CATALOG[t.type].fields || []), set = typeof w === 'object' && w ? w : k ? { [k]: w } : null; if (!set) { maengel.push(`${t.name} lässt sich nicht verstellen.`); continue; } for (const [q, v] of Object.entries(set)) { const g = f.find((x) => x[0] === q); if (!g) { maengel.push(`${t.name} hat keine Einstellung ${rein(q)}.`); continue; } const lim = g[3]; t.o.props[q] = typeof v === 'number' && ['range', 'log'].includes(g[2]) ? Math.min(lim[1], Math.max(lim[0], v)) : v; umbau = true; }
    }
    if (umbau) sim.setCircuit(c); if (typeof (p.sende ?? p.send) === 'string') sim.uno.sendSerial(p.sende ?? p.send);
    const w = Math.min(20, Math.max(0.02, +(p.warte ?? p.wait ?? 0.5) || 0.5)), mess = Math.min(w, 0.15); lauf(w - mess); S.neu(); const blink = Object.values(p.erwarte ?? p.expect ?? {}).some((x) => ['blinkt', 'piept', 'wechselt'].includes(x)); lauf(blink ? Math.max(mess, 2.5) : mess);
    for (const [n, w0] of Object.entries(p.erwarte ?? p.expect ?? {})) {
      const g = n.toLowerCase(), s = typeof w0 === 'string' ? w0.toLowerCase() : w0; if (g === 'seriell' || g === 'serial') { if (!serText(sim).includes(String(w0))) maengel.push(`Im seriellen Monitor steht nicht „${rein(w0)}“, sondern zuletzt „${rein(serText(sim).slice(-80).trim())}“.`); continue; }
      const punkt = n.indexOf('.'); if (punkt > 0) { const t = nenn(n.slice(0, punkt)), k = t && anschluesse(t.type, t.props).findIndex((q) => q.includes(n.slice(punkt + 1).toLowerCase())); if (!t || k < 0) { maengel.push(`${rein(n)} gibt es nicht.`); continue; } const u = sim.vMean[sim.elById.get(t.o.id).n[k]] ?? 0, [a, b] = Array.isArray(w0) ? w0 : [w0 - 0.15, w0 + 0.15]; if (!(u >= a && u <= b)) maengel.push(`An ${n} liegen ${si(u, 'V')}, erwartet waren ${a} bis ${b} V.`); continue; }
      const t = nenn(n); if (!t) { maengel.push(`${rein(n)} gibt es nicht.`); continue; } const m = S.m.get(t.o.id) || { hi: 0, lo: 0, wechsel: 0 }, st = sim.st(t.o.id);
      if (t.type === 'lcd') { const z = lcdText(sim).join('\n'); if (!z.includes(String(w0))) maengel.push(`Auf ${t.name} steht „${rein(z.replace('\n', ' | '))}“, erwartet war „${rein(w0)}“.`); continue; }
      if (t.type === 'servo') { const [a, b] = Array.isArray(w0) ? w0 : [+w0 - 5, +w0 + 5]; if (!(st.ang >= a && st.ang <= b)) maengel.push(`${t.name} steht auf ${Math.round(st.ang)} Grad, erwartet waren ${a} bis ${b}.`); continue; }
      const an = t.type === 'motor' ? Math.abs(st.w || 0) > 5 : t.type === 'relay' ? st.pos > 0.9 : t.type === 'piezo' ? sim.uno.pins.some((q) => q.tone && q.tone.end > sim.uno.us) : m.hi > 4e-4, wort = an ? (m.wechsel ? 'wechselt' : 'an') : 'aus';
      if (['blinkt', 'piept', 'wechselt'].includes(s)) { if (m.wechsel < 2) maengel.push(`${t.name} blinkt nicht, sondern ist ${wort}.`); } else if (EIN.includes(String(s)) ? !an : AUS.includes(String(s)) ? an : (maengel.push(`${rein(w0)} verstehe ich bei ${t.name} nicht.`), false)) maengel.push(`${t.name} ist ${wort}, erwartet war ${rein(w0)}.`);
    }
    return { probe: i + 1, ok: !maengel.length, ...(typeof p.was === 'string' ? { was: rein(p.was) } : {}), ...(maengel.length ? { text: maengel } : {}) };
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
export function bericht(e) { const { c, steps, ...r } = e; void c; void steps; for (const k of Object.keys(r)) if (r[k] === undefined || r[k] === '' || (Array.isArray(r[k]) && !r[k].length)) delete r[k]; if (!e.ok) { delete r.kabel; delete r.lage; } return r; }
void pinNames;
