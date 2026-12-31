// Regler für die Eigenschaften eines Teils, in der Seitentafel und in den Tutorials dieselben
import { app, setProp } from './app.js';
import { CATALOG } from '../parts/catalog.js';
import { fieldText } from './stage.js';
export const stelle = ([, , kind, o], v) => (kind === 'log' ? (Math.log(v / o[0]) / Math.log(o[1] / o[0])) * 1000 : ((v - o[0]) / (o[1] - o[0])) * 1000);
export const field = (p, f, vor = 'f', name) => {
  const [k, l, kind, o] = f, lab = name || l, v = p.props[k], id = `${vor}-${k}`;
  if (kind === 'select') return `<div class="row"><label for="${id}">${lab}</label><select id="${id}" data-k="${k}" data-kind="select">${o.map(([x, t], i) => `<option value="${i}"${String(x) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
  if (kind === 'preset') return `<div class="row"><label for="${id}">${lab}</label><select id="${id}" data-k="${k}" data-kind="preset">${o.map(([t, x], i) => `<option value="${i}"${Object.keys(x).every((m) => x[m] === p.props[m]) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`;
  if (kind === 'bool') return `<div class="row"><label for="${id}">${lab}</label><input id="${id}" type="checkbox" class="sw" data-k="${k}" data-kind="bool"${v ? ' checked' : ''}></div>`;
  return `<div class="rng"><label for="${id}">${lab}<output>${fieldText(f, v)}</output></label><input id="${id}" type="range" min="0" max="1000" value="${stelle(f, v)}" data-k="${k}" data-kind="${kind}"></div>`;
};
let gest = false; // Ein ganzer Zug am Regler ist ein Schritt für Rückgängig
export function eingabe(e, id) {
  const i = e.target, k = i.dataset.k; if (!k) return; const p = app.c.parts.find((x) => x.id === id), f = p && CATALOG[p.type].fields.find((x) => x[0] === k), kind = i.dataset.kind; if (!f) return;
  if (e.type === 'change') { if (kind === 'range' || kind === 'log') { gest = false; return; } }
  else if (kind !== 'range' && kind !== 'log') return;
  if (kind === 'select') setProp(id, k, f[3][+i.value][0]); if (kind === 'preset') setProp(id, null, f[3][+i.value][1]); if (kind === 'bool') setProp(id, k, i.checked);
  if (kind === 'range' || kind === 'log') { const [lo, hi, st] = f[3]; let v = kind === 'log' ? +(lo * (hi / lo) ** (i.value / 1000)).toPrecision(3) : lo + Math.round((((hi - lo) * i.value) / 1000) / st) * st; v = +v.toFixed(4); setProp(id, k, v, gest); gest = true; const out = i.previousElementSibling?.querySelector('output'); if (out) out.textContent = fieldText(f, v); }
}
// Zieht jemand direkt am Bauteil, wandern die Regler mit
export function nachziehen(box, p) {
  for (const f of CATALOG[p.type].fields || []) { const i = box.querySelector(`[data-k="${f[0]}"]`); if (!i || i === document.activeElement) continue; const v = p.props[f[0]];
    if (f[2] === 'range' || f[2] === 'log') { i.value = stelle(f, v); const out = i.previousElementSibling?.querySelector('output'); if (out) out.textContent = fieldText(f, v); }
    else if (f[2] === 'bool') i.checked = v; else if (f[2] === 'select') i.value = f[3].findIndex(([x]) => String(x) === String(v)); else if (f[2] === 'preset') i.value = f[3].findIndex(([, x]) => Object.keys(x).every((m) => x[m] === p.props[m])); }
}
