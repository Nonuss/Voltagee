// Ein Satz, der sagt, was das gewählte Teil gerade macht
import { si } from '../parts/catalog.js';
import { LED } from '../core/elements.js';
import { cur, drop, netVolt } from './werte.js';

const V = (x) => `<b class="u">${si(Math.abs(x) < 5e-4 ? 0 : Math.abs(x), 'V')}</b>`, A = (x) => `<b class="i">${si(Math.abs(x) < 2e-7 ? 0 : Math.abs(x), 'A')}</b>`;
export function explain(p, e, sim) {
  if (!e || !sim.vMean) return ''; const n = e.n, v = (k) => netVolt(sim, n[k]), Q = e.q, I = Q.alt[0] ? Q.r[0] : Q.m[0], Ir = cur(e), u = Q.Ualt ? Q.Ur : Q.U, ui = Math.abs(Q.m[0]) > 2e-6 ? Q.P / Q.m[0] : u, st = e.st;
  const small = Ir < 2e-6;
  switch (p.type) {
    case 'resistor': return small ? 'Hier fließt kein Strom, deshalb fällt auch keine Spannung ab.' : `Er lässt ${A(Ir)} durch. Dabei fallen an ihm ${V(p.props.r * Ir)} ab: <span class="nb">${si(p.props.r, 'Ω')} · ${si(Ir, 'A')} = ${si(p.props.r * Ir, 'V')}</span>.`;
    case 'led': return small ? (u < -0.5 ? 'Sie ist falsch herum eingesteckt und sperrt.' : `Sie ist dunkel. Diese Farbe braucht rund ${si(LED?.[p.props.color]?.vf ?? 2, 'V', 2)}, damit nennenswert Strom fließt.`) : `Sie leuchtet mit ${A(I)}. An ihr bleiben fast immer rund ${V(ui)}, egal wie viel Strom fließt.${Math.abs(ui - u) > 0.3 && sim.unoEl && sim.uno.pins.some((x) => x.pwm != null) ? ' Der Pin schaltet sie sehr schnell ein und aus, deshalb ist der Mittelwert der Spannung kleiner.' : ''}`;
    case 'diode': return small ? (u < 0 ? `Sie sperrt ${V(u)}.` : 'Sie leitet nicht, weil die Spannung zu klein ist.') : `Sie leitet ${A(I)}. Dafür gehen ${V(ui)} verloren.`;
    case 'zener': return u < -0.8 * p.props.vz && !small ? `Sie hält die Spannung bei ${V(u)} fest und lässt dafür ${A(I)} durch.` : 'Sie leitet gerade nicht in Sperrrichtung.';
    case 'elko': case 'kerko': { const q = p.props.c * u; return `Geladen auf ${V(u)}. Das sind ${si(Math.abs(q), 'C')} Ladung. ${small ? 'Es fließt kein Strom mehr hinein.' : Q.alt[0] ? `Er lädt und entlädt sich in schnellem Wechsel, effektiv mit ${A(I)}.` : I > 0 === u >= 0 ? `Er lädt sich gerade mit ${A(I)}.` : `Er entlädt sich gerade mit ${A(I)}.`}`; }
    case 'coil': return small ? 'Ohne Strom hat die Spule kein Magnetfeld.' : `${A(I)} halten ein Magnetfeld aufrecht. Darin stecken ${Q.alt[0] ? 'im Mittel ' : ''}${si(0.5 * p.props.l * I ** 2, 'J')} Energie.`;
    case 'battery': case 'lab': return small ? 'Es fließt kein Strom, der Kreis ist offen.' : `Sie treibt ${A(I)} durch den Kreis und liefert ${si(Math.abs(Q.P), 'W')}.${st.cc ? ' Die Strombegrenzung hält den Strom fest.' : ''}`;
    case 'ac': return `Die Spannung schwingt mit ${si(p.props.freq, 'Hz')} zwischen Plus und Minus. ${Q.alt[0] ? 'Effektiv' : 'Gerade'} fließen ${A(I)}.`;
    case 'motor': return Math.abs(st.w || 0) < 2 ? (small ? 'Er steht still, weil kein Strom fließt.' : `Er bekommt ${A(I)}, das reicht nicht zum Drehen.`) : `Er dreht sich mit etwa ${Math.round((Math.abs(st.w) * 60) / 6.2832 / 10) * 10} Umdrehungen pro Minute und zieht ${A(I)}.`;
    case 'lamp': return small ? 'Der Draht ist kalt.' : `Der Draht ist rund ${Math.round((st.T - 273) / 10) * 10} °C heiß.`;
    case 'button': return Math.abs(u) < 0.05 && !small ? `Gedrückt: Er leitet ${A(I)}.` : 'Links und rechts sind getrennt, solange du nicht drückst.';
    case 'pot': {
      const l = p.props.r * p.props.pos, r = p.props.r - l, O = (x) => `<b class="r">${si(Math.round(x), 'Ω')}</b>`, il = cur(e, 0), ir = cur(e, 2), nur = il < 2e-6 && ir > 2e-6 ? 'rechte' : ir < 2e-6 && il > 2e-6 ? 'linke' : '';
      if (nur) return `Der Strom nimmt nur das ${nur} Stück der Bahn, das sind gerade ${O(nur === 'rechte' ? r : l)}. Drehst du nach ${nur === 'rechte' ? 'rechts' : 'links'}, wird es kürzer, und es fließt mehr Strom.`;
      return `Der Schleifer teilt die Bahn: links ${O(l)}, rechts ${O(r)}. An ihm liegen ${V(v(1))}.`;
    }
    case 'npn': { const o = p.props.model === 'PN2222A' ? [2, 1, 0] : [0, 1, 2], ic = Math.abs(Q.m[o[0]]), ib = Math.abs(Q.m[o[1]]); return ic < 2e-6 ? 'Er sperrt. In die Basis fließt kein Strom.' : `${A(ib)} in die Basis schalten ${A(ic)} vom Kollektor zum Emitter${ib > 1e-7 ? `, das ist das ${Math.round(ic / ib)}-Fache` : ''}.`; }
    case 'pnp': { const ic = Math.abs(Q.m[0]), ib = Math.abs(Q.m[1]); return ic < 2e-6 ? 'Er sperrt.' : `${A(ib)} aus der Basis schalten ${A(ic)} vom Emitter zum Kollektor.`; }
    case 'mosfet': { const g = v(0) - v(2); return Math.abs(Q.m[1]) < 2e-6 ? `Er sperrt. Am Gate liegen ${V(g)}.` : `Am Gate liegen ${V(g)}, deshalb leitet er ${A(Q.m[1])}. In das Gate selbst fließt fast nichts.`; }
    case 'relay': return st.pos > 0.9 ? 'Angezogen: COM ist mit NO verbunden.' : 'Abgefallen: COM ist mit NC verbunden.';
    case 'stepper': { const U = v(5) - v(4), w = Math.round(Math.abs(st.ang)), um = si(Math.round(Math.abs(st.upm) * 10) / 10 || 0, ''); if (U < 2) return 'Der Treiber hat keinen Strom. Plus gehört an 5 V, Minus an GND.'; return Math.abs(st.upm) > 0.15 ? `Er dreht sich ${st.upm > 0 ? 'gegen den' : 'im'} Uhrzeigersinn, rund ${um.trim()} Umdrehungen je Minute.` : `Er steht. Seit dem Start hat er sich insgesamt um ${w} Grad gedreht${w ? (st.ang > 0 ? ', gegen den Uhrzeigersinn' : ', im Uhrzeigersinn') : ''}.${Ir > 0.05 ? ` Die Spulen halten ihn fest und brauchen dafür ${A(Q.m[5])}.` : ''}`; }
    case 'servo': return `Er steht auf ${Math.round(st.ang ?? 90)} Grad.`;
    case 'ldr': case 'ntc': return small ? 'Es fließt kein Strom durch den Sensor.' : `Sein Widerstand beträgt gerade ${si(Math.abs(u / I), 'Ω')}.`;
    case 'tmp36': return `Er gibt ${V(v(1) - v(2))} aus.`;
    case 'reed': return p.props.magnet ? `Der Magnet zieht die Zungen zusammen, er leitet${small ? '' : ` ${A(I)}`}.` : 'Ohne Magnet berühren sich die Zungen nicht.';
    case 'pir': return !(v(0) - v(2) > 4.3) ? 'Er hat keinen Strom. Er braucht 4,5 bis 20 V.' : st.hi ? (p.props.move ? 'Er sieht Bewegung. Am Ausgang liegen 3,3 V.' : 'Niemand bewegt sich mehr. Der Ausgang bleibt noch kurz an.') : p.props.move ? 'Er macht gerade eine kurze Pause und meldet sich gleich wieder.' : 'Er sieht keine Bewegung. Am Ausgang liegen 0 V.';
    case 'joystick': return `Am Ausgang X liegen ${V(v(2) - v(0))}, am Ausgang Y ${V(v(3) - v(0))}.${st.pressed || p.props.hold ? ' Der Knopf ist gedrückt.' : ''}`;
    case 'solar': return small ? `Es fließt kein Strom. Im Leerlauf liegen ${V(u)} an.` : `Es liefert ${A(I)} bei ${V(u)}, das sind ${si(Math.abs(Q.P), 'W')}.`;
    case 'hc595': { if (!st.pow) return 'Er hat keinen Strom. VCC und GND müssen angeschlossen sein.'; const an = 'ABCDEFGH'.split('').filter((_, k) => (st.q >> k) & 1).map((b) => `Q${b}`); return st.l[3] ? 'Die Ausgänge sind abgeschaltet, weil Pin 13 auf HIGH liegt.' : sim.t - (st.wechsel ?? -9) < 2.5 ? `Das Muster an den Ausgängen wechselt laufend. Zusammen liefert er ${A(Q.m[15])}.` : an.length ? `Eingeschaltet: ${an.join(', ')}. Zusammen liefert er ${A(Q.m[15])}.` : 'Alle acht Ausgänge stehen auf 0 V.'; }
    case 'l293d': { if (!st.pow) return 'Die Logik hat keinen Strom. Pin 16 braucht 5 V, dazu GND.'; const T = [0, 1].map((h) => { const n = h ? '3 und 4' : '1 und 2', [a, b] = [st.a[2 * h], st.a[2 * h + 1]]; return !st.e[h] ? `Ausgang ${n} aus` : a === b ? `Ausgang ${n} gleich, ein Motor bremst` : `Ausgang ${2 * h + (a ? 1 : 2)} an Plus, ${2 * h + (a ? 2 : 1)} an GND`; }); return `${T.join('. ')}.`; }
    case 'sonar': return `Das Echo aus ${p.props.dist} cm braucht ${si((p.props.dist * 2) / 34300, 's')} hin und zurück.`;
    case 'fuse': return small ? '' : `Es fließen ${A(I)} von höchstens ${si(p.props.i, 'A')}.`;
    case 'trafo': return `An der ersten Spule liegen ${V(Q.Ur)}, an der zweiten kommen ${V(Q.U2r)} heraus.`;
    case 'uno': return sim.uno.halted ? 'Das Programm ist angehalten.' : e.on ? '' : 'Ohne Strom läuft kein Programm. Steck das USB-Kabel ein oder versorge ihn über VIN.';
    default: return '';
  }
}
