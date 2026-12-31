// Text der Lektionen: [[poti|Potentiometer]] führt ins Nachschlagewerk, [[kurs:poti/0|so]] in ein anderes Kapitel (gezählt ab 0)
export const VERWEIS = /\[\[([^|\]]+)\|([^\]]+)\]\]/g;
export const ziel = (z) => { const m = z.match(/^kurs:([\w-]+)\/(\d+)$/); return m ? `#/lernen/${m[1]}/${+m[2] + 1}` : `#/nachschlagen/${z}`; };
export const einheit = (s) => s.replace(/(\d) (?=[a-zA-ZµΩ°%])/g, '$1\u00a0').replace(/([÷×=]) (?=\d)/g, '$1\u00a0');
export const satz = (s) => einheit(s.replace(VERWEIS, (_, z, t) => `<a href="${ziel(z)}">${t}</a>`)).replace(/\{([UIRP])\}/g, (_, k) => `<var class="${k.toLowerCase()}">${k}</var>`);
export const nackt = (s) => s.replace(VERWEIS, '$2').replace(/<[^>]+>/g, '');
// Alle Verweise und Bausteine einer Lektion, für die Tests und die Querverweise
export function verweise(k) { const L = []; JSON.stringify([k.kern, k.text, k.lektion]).replace(VERWEIS, (_, z) => { L.push(z); return ''; }); return L; }
