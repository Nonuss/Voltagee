// Ein Satz, der sagt, was das gewählte Teil gerade macht
import { si } from '../parts/catalog.js';
import { LED } from '../core/elements.js';
import { show } from './stage.js';

const V = (x) => `<b class="u">${si(Math.abs(x) < 5e-4 ? 0 : Math.abs(x), 'V')}</b>`, A = (x) => `<b class="i">${si(Math.abs(x) < 2e-7 ? 0 : Math.abs(x), 'A')}</b>`;
export function explain(p, e, sim) {
  if (!e || !sim.vMean) return ''; const n = e.n, v = (k) => (n[k] >= 0 ? sim.vMean[n[k]] : 0), u = v(0) - v(1), I = e.mean[0], Ir = show(Math.abs(I), e.rms[0]), st = e.st;
  const small = Ir < 2e-6;
  switch (p.type) {
    case 'resistor': return small ? 'Hier fließt kein Strom, deshalb fällt auch keine Spannung ab.' : `Er lässt ${A(Ir)} durch. Dabei fallen an ihm ${V(p.props.r * Ir)} ab: <span class="nb">${si(p.props.r, 'Ω')} · ${si(Ir, 'A')} = ${si(p.props.r * Ir, 'V')}</span>.`;
    case 'led': return small ? (u < -0.5 ? 'Sie ist falsch herum eingesteckt und sperrt.' : `Sie ist dunkel. Diese Farbe braucht rund ${si(LED?.[p.props.color]?.vf ?? 2, 'V', 2)}, damit nennenswert Strom fließt.`) : `Sie leuchtet mit ${A(I)}. An ihr bleiben fast immer rund ${V(u)}, egal wie viel Strom fließt.`;
    case 'diode': return small ? (u < 0 ? `Sie sperrt ${V(u)}.` : 'Sie leitet nicht, weil die Spannung zu klein ist.') : `Sie leitet ${A(I)}. Dafür gehen ${V(u)} verloren.`;
    case 'zener': return u < -0.8 * p.props.vz && !small ? `Sie hält die Spannung bei ${V(u)} fest und lässt dafür ${A(I)} durch.` : 'Sie leitet gerade nicht in Sperrrichtung.';
    case 'elko': case 'kerko': { const q = p.props.c * u; return `Geladen auf ${V(u)}. Das sind ${si(Math.abs(q), 'C')} Ladung. ${small ? 'Es fließt kein Strom mehr hinein.' : I > 0 === u >= 0 ? `Er lädt sich gerade mit ${A(I)}.` : `Er entlädt sich gerade mit ${A(I)}.`}`; }
    case 'coil': return small ? 'Ohne Strom hat die Spule kein Magnetfeld.' : `${A(e.i[0])} halten ein Magnetfeld aufrecht. Darin stecken ${si(0.5 * p.props.l * e.i[0] ** 2, 'J')} Energie.`;
    case 'battery': case 'lab': return small ? 'Es fließt kein Strom, der Kreis ist offen.' : `Sie treibt ${A(I)} durch den Kreis und liefert ${si(Math.abs(u * I), 'W')}.${st.cc ? ' Die Strombegrenzung hält den Strom fest.' : ''}`;
    case 'ac': return `Die Spannung schwankt ${si(p.props.freq, 'Hz')} schnell zwischen Plus und Minus. Effektiv fließen ${A(e.rms[0])}.`;
    case 'motor': return Math.abs(st.w || 0) < 2 ? (small ? 'Er steht still, weil kein Strom fließt.' : `Er bekommt ${A(I)}, das reicht nicht zum Drehen.`) : `Er dreht sich mit etwa ${Math.round((Math.abs(st.w) * 60) / 6.2832 / 10) * 10} Umdrehungen pro Minute und zieht ${A(I)}.`;
    case 'lamp': return small ? 'Der Draht ist kalt.' : `Der Draht ist rund ${Math.round((st.T - 273) / 10) * 10} °C heiß.`;
    case 'button': return Math.abs(u) < 0.05 && !small ? `Gedrückt: Er leitet ${A(I)}.` : 'Links und rechts sind getrennt, solange du nicht drückst.';
    case 'pot': return `Der Schleifer steht auf ${Math.round(p.props.pos * 100)} % des Wegs. An ihm liegen ${V(v(1))}.`;
    case 'npn': { const o = p.props.model === 'PN2222A' ? [2, 1, 0] : [0, 1, 2], ic = Math.abs(e.mean[o[0]]), ib = Math.abs(e.mean[o[1]]); return ic < 2e-6 ? 'Er sperrt. In die Basis fließt kein Strom.' : `${A(ib)} in die Basis schalten ${A(ic)} vom Kollektor zum Emitter${ib > 1e-7 ? `, das ist das ${Math.round(ic / ib)}-Fache` : ''}.`; }
    case 'pnp': { const ic = Math.abs(e.mean[0]), ib = Math.abs(e.mean[1]); return ic < 2e-6 ? 'Er sperrt.' : `${A(ib)} aus der Basis schalten ${A(ic)} vom Emitter zum Kollektor.`; }
    case 'mosfet': { const g = v(0) - v(2); return Math.abs(e.mean[1]) < 2e-6 ? `Er sperrt. Am Gate liegen ${V(g)}.` : `Am Gate liegen ${V(g)}, deshalb leitet er ${A(e.mean[1])}. In das Gate selbst fließt fast nichts.`; }
    case 'relay': return st.pos > 0.9 ? 'Angezogen: COM ist mit NO verbunden.' : 'Abgefallen: COM ist mit NC verbunden.';
    case 'servo': return `Er steht auf ${Math.round(st.ang ?? 90)} Grad.`;
    case 'ldr': case 'ntc': return small ? 'Es fließt kein Strom durch den Sensor.' : `Sein Widerstand beträgt gerade ${si(Math.abs(u / I), 'Ω')}.`;
    case 'tmp36': return `Er gibt ${V(v(1) - v(2))} aus.`;
    case 'sonar': return `Das Echo aus ${p.props.dist} cm braucht ${si((p.props.dist * 2) / 34300, 's')} hin und zurück.`;
    case 'fuse': return small ? '' : `Es fließen ${A(I)} von höchstens ${si(p.props.i, 'A')}.`;
    case 'trafo': return `Aus ${V(e.rms ? Math.abs(v(0) - v(1)) : 0)} werden im Verhältnis der Windungen ${V(v(2) - v(3))}.`;
    case 'uno': return sim.uno.halted ? 'Das Programm ist angehalten.' : e.on ? '' : 'Ohne Strom läuft kein Programm. Steck das USB-Kabel ein oder versorge ihn über VIN.';
    default: return '';
  }
}
