// Plan eines Kapitels: nur die Teile, die bis dahin eingebaut sind
import { lies } from '../agent/plan.js';
export function planVon(t, kap = t.kapitel.length - 1) {
  const teile = Object.fromEntries(Object.entries(t.teile).filter(([, v]) => (v.stufe || 0) <= kap)), da = (e) => !e.includes('.') || Object.hasOwn(teile, e.split('.')[0]);
  const verbindungen = t.verbindungen.map((v) => (Array.isArray(v) ? { an: v } : v)).map((v) => ({ ...v, an: v.an.filter(da) })).filter((v) => v.an.length > 1);
  return lies({ titel: t.titel, brett: t.brett, reihen: (t.reihen || []).map((r) => r.filter((n) => Object.hasOwn(teile, n))).filter((r) => r.length > 1), teile, verbindungen, code: t.kapitel[kap].code ?? '', proben: t.kapitel[kap].proben });
}
