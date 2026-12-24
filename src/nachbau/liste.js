// Aus dem Aufbau auf der Werkbank wird eine Liste für echte Teile: Einkauf, Steckplan, Prüfung, Programm.
// Rechnet nur mit den Daten des Aufbaus, ohne DOM. Texte sind fertig, aber nicht maskiert.
import { CATALOG, pinNames, si } from '../parts/catalog.js';
import { sockets, ends, isWire } from '../core/edit.js';
import { kindOf } from '../core/terminals.js';
import { key } from '../core/geom.js';
import { buildNetlist } from '../core/netlist.js';

const FARBE = ['schwarz', 'braun', 'rot', 'orange', 'gelb', 'grün', 'blau', 'violett', 'grau', 'weiß'];
// Farbringe eines Widerstands. Vier Ringe: zwei Ziffern, Faktor, 5 Prozent. Fünf Ringe: drei Ziffern, Faktor, 1 Prozent
export function ringe(r) {
  let e = Math.floor(Math.log10(r) + 1e-9) - 1, m = Math.round(r / 10 ** e); if (m >= 100) { m /= 10; e++; }
  const faktor = (x) => (x >= 0 ? FARBE[x] : x === -1 ? 'gold' : 'silber'), a = Math.floor(m / 10), b = m % 10;
  return { vier: [FARBE[a], FARBE[b], faktor(e), 'gold'], fuenf: [FARBE[a], FARBE[b], 'schwarz', faktor(e - 1), 'braun'] };
}
const LED = { rot: 'rot', orange: 'orange', gelb: 'gelb', gruen: 'grün', blau: 'blau', weiss: 'weiß' };
const KABEL = { rot: 'rot', schwarz: 'schwarz', gelb: 'gelb', gruen: 'grün', blau: 'blau', orange: 'orange', weiss: 'weiß', violett: 'violett', braun: 'braun', grau: 'grau' };
const ZELLE = { 9: ['9V-Block', 'Dazu ein Batterieclip mit zwei Kabeln.'], 1.5: ['AA-Batterie mit Halter', 'Ein Halter für eine Zelle, mit zwei Kabeln.'], 3: ['2 AA-Batterien mit Halter', 'Ein Halter für zwei Zellen, mit zwei Kabeln.'], 6: ['4 AA-Batterien mit Halter', 'Ein Halter für vier Zellen, mit zwei Kabeln.'] };
const komma = (x) => String(x).replace('.', ',');
// Aufdruck auf Keramikkondensatoren: zwei Ziffern und die Zahl der Nullen, in Pikofarad
export const aufdruck = (c) => { const pf = Math.round(c * 1e12); if (pf < 100) return String(pf); const e = Math.floor(Math.log10(pf)) - 1; return `${Math.round(pf / 10 ** e)}${e}`; };
const KLEMME = 'Hat er keine Kabel, helfen zwei Krokodilklemmen.';

// Was man für dieses Teil kauft: Bezeichnung und worauf man achten muss
function kauf(p) {
  const q = p.props, c = CATALOG[p.type];
  switch (p.type) {
    case 'uno': return ['Arduino Uno R3', 'Dazu ein USB-Kabel mit dem fast quadratischen Stecker (USB-B).'];
    case 'board': return [`Steckbrett mit ${q.size} Löchern`, q.size === '830' ? 'Bei manchen sind die langen Schienen in der Mitte unterbrochen. Dann hat die gedruckte Linie dort eine Lücke. Überbrücke sie mit einem kurzen Kabel.' : ''];
    case 'resistor': { const f = ringe(q.r); return [`Widerstand ${si(q.r, 'Ω')}`, `Vier Ringe: ${f.vier.join(', ')}. Fünf Ringe: ${f.fuenf.join(', ')}.`]; }
    case 'led': return [`LED ${LED[q.color] || ''}, 5 mm`, 'Das lange Bein ist Plus.'];
    case 'battery': return q.ri >= 5 ? ['Knopfzelle CR2032 mit Halter', 'Ein Halter mit Kabeln oder Beinchen.'] : ZELLE[q.v] || [`Batterie ${komma(q.v)} V`, ''];
    case 'lab': return ['Labornetzgerät', `Stell ${komma(q.v)} V und eine Strombegrenzung von ${si(q.ilim, 'A')} ein, bevor du es anschließt.`];
    case 'ac': return ['Funktionsgenerator', 'Nimm nie die Steckdose. 230 V sind lebensgefährlich.'];
    case 'solar': return ['Solarmodul 6 V, 1 W', 'Mit angelöteten Kabeln, sonst musst du löten.'];
    case 'pot': return [`Potentiometer ${si(q.r, 'Ω')}`, 'Mit drei Beinen im Abstand der Löcher, linear (Aufdruck B).'];
    case 'elko': return [`Elko ${komma(+(q.c * 1e6).toPrecision(3))} µF`, `Für mindestens ${si(q.vmax, 'V')}. Der helle Streifen ist Minus.`];
    case 'kerko': return [`Keramikkondensator ${si(q.c, 'F')}`, `Aufgedruckt steht ${aufdruck(q.c)}.`];
    case 'coil': return [`Spule ${si(q.l, 'H')}`, `Mit etwa ${si(q.rw, 'Ω')} Drahtwiderstand.`];
    case 'trafo': return [`Transformator ${{ 0.1: '10 : 1', 0.2: '5 : 1', 0.5: '2 : 1', 1: '1 : 1', 2: '1 : 2', 5: '1 : 5' }[q.ratio] || ''}`.trim(), 'Nur mit kleiner Spannung betreiben, nie an der Steckdose.'];
    case 'fuse': return [`Feinsicherung ${si(q.i, 'A')} mit Halter`, 'Größe 5 mal 20 mm.'];
    case 'button': return ['Taster mit vier Beinen', 'Er sitzt über der Rinne in der Mitte.'];
    case 'slide': return ['Schiebeschalter mit drei Beinen', ''];
    case 'reed': return ['Reedkontakt (Schließer)', 'Dazu ein kleiner Magnet. Das Glas bricht leicht, halte das Bein beim Biegen mit einer Zange fest.'];
    case 'relay': return ['Relais 5 V', 'Nur die Spule und der Umschalter, auf einer Adapterplatine fürs Steckbrett.'];
    case 'rgb': return ['RGB-LED mit gemeinsamer Kathode', 'Das längste Bein ist die Kathode. Es gibt auch welche mit gemeinsamer Anode, die passen hier nicht.'];
    case 'seg7': return ['Siebensegment-Anzeige mit gemeinsamer Kathode', 'Eine Ziffer, zehn Beine. Es gibt auch welche mit gemeinsamer Anode, die passen hier nicht.'];
    case 'lcd': return ['LCD-Display 16 mal 2 mit I2C', 'Auf der Rückseite sitzt eine kleine Platine mit vier Anschlüssen.'];
    case 'lamp': return [`Glühlampe ${komma(q.v)} V, ${si(q.i, 'A')}`, `Mit Fassung. ${KLEMME.replace('er', 'sie')}`];
    case 'buzzer': return ['Aktiver Summer 5 V', 'Ein aktiver piept von selbst. Ein passiver bleibt hier stumm oder knackt nur.'];
    case 'piezo': return ['Piezo-Lautsprecher (passiver Summer)', 'Kein aktiver Summer, der kann nur einen Ton.'];
    case 'motor': return ['Kleiner Gleichstrommotor, 3 bis 6 V', KLEMME];
    case 'servo': return ['Servo SG90', 'Seine Buchse verbindest du mit drei Steckkabeln.'];
    case 'stepper': return ['Schrittmotor 28BYJ-48 (5 V) mit Treiberplatine ULN2003', 'Gibt es meist zusammen. Dazu sechs Kabel mit Buchse und Stecker.'];
    case 'ldr': return ['Lichtsensor (LDR), 5 mm', 'Zum Beispiel GL5528.'];
    case 'ntc': return ['Temperaturfühler NTC 10 kΩ', '10 kΩ bei 25 °C.'];
    case 'pir': return ['Bewegungsmelder HC-SR501', 'Dazu drei Kabel mit Buchse und Stecker. Die Beschriftung steht oft unter der weißen Haube.'];
    case 'joystick': return ['Joystick-Modul KY-023', 'Dazu fünf Kabel mit Buchse und Stecker.'];
    case 'diode': return [`Diode ${q.model}`, 'Der Ring ist die Kathode.'];
    case 'zener': return [`Zenerdiode ${si(q.vz, 'V')}`, 'Der Ring ist die Kathode.'];
    case 'npn': return [`NPN-Transistor ${q.model}`, q.model === 'PN2222A' ? 'Vorsicht, beim P2N2222A liegen Kollektor und Emitter vertauscht. Lies den Aufdruck genau.' : ''];
    case 'pnp': return [`PNP-Transistor ${q.model}`, ''];
    case 'tmp36': return ['Temperatursensor TMP36', 'Er sieht aus wie ein Transistor. Lies den Aufdruck.'];
    case 'ne555': return ['Timer NE555', 'Im Gehäuse DIP-8, das passt ins Steckbrett.'];
    case 'hc595': return ['Schieberegister 74HC595', 'Im Gehäuse DIP-16, das passt ins Steckbrett.'];
    case 'l293d': return ['Motortreiber L293D', 'Das D am Ende ist wichtig, nur dann sind die Freilaufdioden eingebaut.'];
    case 'mosfet': return ['MOSFET IRLZ44N', 'Das L im Namen ist wichtig. Ein IRFZ44N öffnet mit 5 V nicht ganz.'];
    case 'meter': return ['Multimeter', { V: 'Stell es auf Gleichspannung (V).', A: 'Zum Strommessen gehört das rote Kabel in eine andere Buchse (mA oder A).', O: 'Widerstand misst du nur ohne Strom.' }[q.mode] || ''];
    default: return [c.name, ''];
  }
}
const GRUPPE = ['uno', 'board'];
const QUELLE = ['battery', 'lab', 'ac', 'solar'];

export function einkauf(c) {
  const M = new Map(); for (const p of c.parts) { const [name, tipp] = kauf(p); if (!M.has(name)) M.set(name, { name, tipp, type: p.type, props: p.props, zahl: 0 }); M.get(name).zahl++; }
  const ord = Object.keys(CATALOG), L = [...M.values()].sort((a, b) => ord.indexOf(a.type) - ord.indexOf(b.type) || (a.props.r || 0) - (b.props.r || 0));
  L.sort((a, b) => (GRUPPE.includes(b.type) ? 1 : 0) - (GRUPPE.includes(a.type) ? 1 : 0));
  const n = c.wires.length + 3 * c.parts.filter((p) => p.type === 'servo').length; if (n) L.push({ name: 'Steckkabel, Stecker auf Stecker', tipp: 'Ein Bündel mit 40 Stück in verschiedenen Farben reicht lange.', type: 'kabel', zahl: n }); return L;
}

const SCHIENE = { '-o': 'blaue Schiene oben', '+o': 'rote Schiene oben', '-u': 'blaue Schiene unten', '+u': 'rote Schiene unten' };
const pinText = (n) => (/^D\d/.test(n) ? `Arduino Pin ${n.slice(1)}` : /^GND/.test(n) ? 'Arduino GND' : `Arduino ${n}`);
const EGAL = ['resistor', 'coil', 'kerko', 'fuse', 'ldr', 'ntc', 'lamp', 'reed', 'piezo']; // Richtung spielt keine Rolle

// Der Steckplan: jedes Teil und jedes Kabel mit allen Löchern. punkte.ort ist der genaue Ort, punkte.text der Satzteil dazu
export function steckplan(c, schritte = []) {
  const S = sockets(c), bretter = c.parts.filter((p) => p.type === 'board'), an = new Map(), rang = new Map(schritte.map((s, i) => [s.id, i]));
  for (const o of [...c.parts, ...c.wires]) ends(o).forEach((e, k) => { const q = key(...e); if (!S.has(q)) (an.get(q) || an.set(q, []).get(q)).push([o, k]); });
  const nr = (id) => (bretter.length > 1 ? `Steckbrett ${bretter.findIndex((b) => b.id === id) + 1}, ` : '');
  const ort = (e, o) => {
    const h = S.get(key(...e)); if (h?.pin !== undefined) return { ort: h.name, art: 'pin', text: pinText(h.name) }; if (h) return { ort: h.name, art: SCHIENE[h.strip] ? 'schiene' : 'loch', text: nr(h.owner) + (SCHIENE[h.strip] || `Loch ${h.name}`) };
    const andere = an.get(key(...e)).filter(([x]) => x !== o); if (!andere.length) return { ort: null, art: 'frei', text: 'bleibt frei' };
    return { ort: key(...e), art: 'klemme', text: `verbunden mit ${andere.map(([x, k]) => (isWire(x) ? 'einem Kabel' : `${kauf(x)[0]}, ${pinNames(x)[k]}`)).join(' und ')}` };
  };
  const folge = (o) => (isWire(o) ? 1 : QUELLE.includes(o.type) ? 3 : kindOf(o.type) === 'leads' ? 2 : 0), x = (o) => Math.min(...ends(o).map((e) => e[0]));
  const L = [...c.parts.filter((p) => !GRUPPE.includes(p.type)), ...c.wires].map((o) => ({ o, f: folge(o), r: rang.get(o.id) ?? 1e6, x: x(o) }));
  L.sort((a, b) => (a.f === 3) - (b.f === 3) || (rang.size ? a.r - b.r : 0) || a.f - b.f || a.x - b.x);
  return L.map(({ o }) => {
    const E = ends(o), P = E.map((e) => ort(e, o)); if (isWire(o)) return { id: o.id, art: 'kabel', name: 'Kabel', farbe: KABEL[o.color] || '', color: o.color, punkte: P.map((p) => ({ name: '', ...p })), egal: true };
    const N = pinNames(o), egal = EGAL.includes(o.type); return { id: o.id, art: 'teil', name: kauf(o)[0], type: o.type, egal, punkte: P.map((p, k) => ({ name: egal ? '' : N[k], ...p })) };
  });
}

// Was vor dem Einstecken zu prüfen ist. Nur Punkte, die es in diesem Aufbau gibt
export function pruefliste(c) {
  const hat = (...t) => c.parts.some((p) => t.includes(p.type)), L = [], uno = c.parts.find((p) => p.type === 'uno'), q = c.parts.filter((p) => QUELLE.includes(p.type)), nl = buildNetlist(c);
  if (hat('board')) L.push('Das Brett liegt richtig: Spalte 1 ist links, die Reihe a ist unten.');
  if (c.parts.some((p) => p.type === 'board') && (uno || q.length)) L.push('Kein Kabel führt direkt von Plus zu Minus. Fahr jedes rote Kabel einmal mit dem Finger ab.');
  if (hat('led', 'rgb')) L.push('Jede LED steckt richtig herum, und jede hat ihren Vorwiderstand.');
  if (hat('elko')) L.push('Der Streifen am Elko zeigt zu Minus. Verkehrt herum kann er platzen.');
  if (hat('diode', 'zener')) L.push('Der Ring auf jeder Diode sitzt auf der richtigen Seite.');
  if (hat('ne555', 'hc595', 'l293d')) L.push('Die Kerbe am Chip liegt neben Bein 1. Von dort zählst du gegen den Uhrzeigersinn. Kein Bein ist umgeknickt.');
  if (hat('npn', 'pnp', 'mosfet', 'tmp36')) L.push('Die Beine von Transistor und Sensor stimmen mit dem Steckplan überein. Vergleiche den Aufdruck auf dem Gehäuse.');
  if (hat('stepper')) L.push('Der weiße Stecker des Schrittmotors sitzt ganz in der Treiberplatine. Er passt nur in einer Richtung.');
  if (hat('sonar', 'pir', 'joystick', 'lcd')) L.push('Bei Modulen zählt die Beschriftung auf der Platine. Manche Hersteller ordnen die Anschlüsse anders an.');
  if (uno && q.length) { const gnd = nl.netAt(...ends0(c, uno)); if (q.some((p) => ['battery', 'lab', 'solar'].includes(p.type) && nl.partCt.get(p.id)[1].net === gnd)) L.push('Minus der Batterie und GND am Arduino sind verbunden. Die beiden Pluspole sind es nicht.'.replace('der Batterie', q[0].type === 'battery' ? 'der Batterie' : q[0].type === 'solar' ? 'des Solarmoduls' : 'des Netzgeräts')); }
  if (uno) L.push(`Der Arduino liegt nicht auf Metall.${q.length ? ' Zuerst kommt das USB-Kabel, danach die zweite Stromquelle.' : ''}`);
  L.push('Wird etwas heiß oder riecht es, zieh sofort den Strom ab.'); return L;
}
function ends0(c, u) { const S = sockets(c); for (const h of S.values()) if (h.owner === u.id && /^GND/.test(h.name)) return [h.x, h.y]; return [NaN, NaN]; }

// Alles rund ums Programm: Dateiname, Bibliotheken, serieller Monitor
export function programm(c, titel = '') {
  if (!c.parts.some((p) => p.type === 'uno') || !c.code?.trim()) return null;
  const um = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }, name = titel.toLowerCase().replace(/[äöüß]/g, (x) => um[x]).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40).replace(/_+$/, '');
  const ohne = c.code.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*/g, ''), bib = [];
  if (/#\s*include\s*[<"]Servo\.h/.test(ohne)) bib.push('Servo ist meistens schon dabei. Wenn nicht, such im Bibliotheksverwalter nach „Servo“ von Arduino.');
  if (/#\s*include\s*[<"]Stepper\.h/.test(ohne)) bib.push('Stepper ist meistens schon dabei. Wenn nicht, such im Bibliotheksverwalter nach „Stepper“ von Arduino.');
  if (/#\s*include\s*[<"](EEPROM|Wire)\.h/.test(ohne)) bib.push(...['EEPROM', 'Wire'].filter((x) => new RegExp(`#\\s*include\\s*[<"]${x}\\.h`).test(ohne)).map((x) => `${x} ist beim Arduino immer dabei. Du musst nichts installieren.`));
  if (/#\s*include\s*[<"]LiquidCrystal_I2C\.h/.test(ohne)) bib.push('Such im Bibliotheksverwalter nach „LiquidCrystal I2C“ und installiere die von Frank de Brabander.');
  const baud = ohne.match(/Serial\s*\.\s*begin\s*\(\s*(\d+)/)?.[1] || null;
  return { datei: `${/^[a-z]/.test(name) ? name : `voltagee${name ? `_${name}` : ''}`}.ino`, bib, baud, code: c.code };
}

// Wenn es nicht geht: die häufigsten Gründe bei genau diesen Teilen
export function klemmts(c) {
  const hat = (...t) => c.parts.some((p) => t.includes(p.type)), L = [];
  if (hat('uno')) L.push(['Das Hochladen klappt nicht.', 'Wähl unter Werkzeuge das Board „Arduino Uno“ und den richtigen Port. Manche USB-Kabel laden nur und übertragen keine Daten. Ein Nachbau braucht oft den Treiber CH340.']);
  if (hat('led', 'rgb')) L.push(['Eine LED bleibt dunkel.', 'Zieh den Strom ab und dreh sie um. Verkehrt herum leuchtet sie nicht, geht mit Vorwiderstand an 5 V aber auch nicht kaputt.']);
  if (hat('lcd')) L.push(['Das Display leuchtet, zeigt aber nichts.', 'Dreh hinten an der kleinen Schraube für den Kontrast. Bleibt es leer, ändere im Code 0x27 auf 0x3F. Beide Adressen sind üblich.']);
  if (hat('stepper')) L.push(['Der Schrittmotor brummt nur und dreht sich nicht.', 'Fast immer stimmt die Reihenfolge der Pins nicht. Im Programm kommen sie so: IN1, IN3, IN2, IN4. Sonst ist er zu schnell eingestellt, probier setSpeed(5).']);
  if (hat('servo', 'motor', 'stepper') && hat('uno') && !hat('battery', 'lab')) L.push(['Der Arduino startet immer wieder neu.', 'Der Motor zieht beim Anlaufen viel Strom, und die Spannung bricht ein. Versorge ihn mit eigenen Batterien und verbinde nur die Minuspole.']);
  if (hat('pir')) L.push(['Der Bewegungsmelder schaltet dauernd.', 'Lass ihn nach dem Einschalten eine Minute in Ruhe. Mit den beiden Drehreglern stellst du Reichweite und Dauer ein.']);
  if (hat('board')) L.push(['Manchmal geht es, manchmal nicht.', 'Drück jedes Bein und jedes Kabel fest hinein. Ein Wackelkontakt ist auf dem Steckbrett der häufigste Fehler.']); return L;
}
