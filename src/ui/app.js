// Zustand der Anwendung: Aufbau, Auswahl, Rückgängig, Speichern
import { Sim } from '../core/sim.js';
import { emptyCircuit, DEFAULT_CODE } from '../core/build.js';
import { sanitize } from '../core/edit.js';
import { richten } from '../advisor/richtung.js';

const L = {};
export const on = (ev, f) => { for (const e of ev.split(' ')) (L[e] ||= []).push(f); };
export const emit = (ev, d) => (L[ev] || []).forEach((f) => f(d));

export const app = {
  c: emptyCircuit(), sel: new Set(), view: 'bauen', running: true, speed: 1, sim: new Sim(),
  sound: false, electrons: false, values: true, tilt: false, guide: null, undo: [], redo: [], title: '', wireMode: false,
};
const KEY = 'voltagee:aufbau';
let saveT;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ ...app.c, title: app.title })); } catch { /* Speicher voll oder gesperrt */ } }, 250); };
export function loadSaved() { try { const s = localStorage.getItem(KEY); if (!s) return null; const j = JSON.parse(s); return { c: sanitize(j), title: String(j.title || '').slice(0, 80) }; } catch { return null; } }

export function changed() {
  for (const id of app.sel) if (!app.c.parts.some((p) => p.id === id) && !app.c.wires.some((w) => w.id === id)) app.sel.delete(id);
  const gedreht = richten(app.c); app.sim.setCircuit(app.c); save(); emit('circuit');
  if (gedreht.length) emit('gedreht', gedreht);
}
// Leerer Code ist kein Fehler, dann läuft einfach ein leeres Programm
const load = (code) => (code?.trim() ? app.sim.setCode(code) : (app.sim.setCode(DEFAULT_CODE), null));
export function snapshot() { app.undo.push(JSON.stringify(app.c)); if (app.undo.length > 120) app.undo.shift(); app.redo.length = 0; }
export function commit(fn) { snapshot(); const r = fn(app.c); changed(); return r; }
function restore(from, to) { if (!from.length) return; to.push(JSON.stringify(app.c)); const code = app.c.code; app.c = JSON.parse(from.pop()); changed(); if (app.c.code !== code) { app.codeError = load(app.c.code); emit('code'); } }
export const undo = () => restore(app.undo, app.redo);
export const redo = () => restore(app.redo, app.undo);
export function select(ids) { const n = new Set(ids); if (n.size === app.sel.size && [...n].every((i) => app.sel.has(i))) return; app.sel = n; emit('sel'); }
export function setCode(code, quiet) { app.c.code = code; app.codeError = load(code); save(); if (!quiet) emit('code'); emit('compiled'); }
export function open(c, title = '') {
  if (app.c.parts.length) snapshot();
  app.c = c; app.title = title; app.sel.clear(); app.guide = null; app.sim.resetAll(); app.sim.uno.ep.fill(255); app.codeError = load(c.code); changed(); emit('sel'); emit('code'); emit('compiled'); emit('open');
}
export function setView(v) { if (app.view === v) return; app.view = v; emit('view'); }
export function setProp(id, k, v, live) {
  const p = app.c.parts.find((x) => x.id === id); if (!p) return;
  if (!live) snapshot(); if (typeof v === 'object') Object.assign(p.props, v); else p.props[k] = v; changed();
}
export const toast = (msg) => emit('toast', msg);

// Aufbau in einen Link packen
const b64 = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0));
const pipe = async (u8, S) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(S)).arrayBuffer());
export async function packLink() { const j = JSON.stringify({ ...app.c, title: app.title }); return `${location.origin}${location.pathname}#a=${b64(await pipe(new TextEncoder().encode(j), new CompressionStream('deflate-raw')))}`; }
export async function unpackLink(s) { const u = await pipe(un64(s), new DecompressionStream('deflate-raw')); const j = JSON.parse(new TextDecoder().decode(u)); return { c: sanitize(j), title: String(j.title || '').slice(0, 80) }; }
