// Katalog aller Bauteile: Namen, Werte, Erklärung. Ohne Zeichnung, damit auch Tests ihn nutzen können.
const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
export const R_VALUES = [];
for (const d of [1, 10, 100, 1000, 10000, 100000]) for (const e of E12) R_VALUES.push(+(e * d).toPrecision(3));
R_VALUES.push(1e6, 2.2e6, 4.7e6, 10e6);
R_VALUES.splice(R_VALUES.indexOf(22) + 1, 0);
export const nextR = (r) => R_VALUES.find((x) => x >= r * 0.999) ?? 10e6;
const C_ELKO = [1e-6, 2.2e-6, 4.7e-6, 10e-6, 22e-6, 47e-6, 100e-6, 220e-6, 470e-6, 1000e-6, 2200e-6];
const C_KER = [1e-11, 2.2e-11, 1e-10, 1e-9, 1e-8, 2.2e-8, 4.7e-8, 1e-7, 2.2e-7, 4.7e-7, 1e-6];

const nf = (x, d) => x.toLocaleString('de-AT', { maximumFractionDigits: d, useGrouping: false });
// Zahl mit Vorsatz: 0.013 A -> 13 mA
export function si(x, unit, digits = 3) {
  if (!Number.isFinite(x)) return `0 ${unit}`;
  const a = Math.abs(x);
  if (a < 1e-13) return `0 ${unit}`;
  const p = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  let [f, s] = p.find(([v]) => a >= v * 0.9995) || p.at(-1);
  if (unit === 'V' && a < 1 && a >= 0.1) { f = 1; s = ''; }
  const v = x / f, d = Math.max(0, digits - 1 - Math.floor(Math.log10(Math.max(Math.abs(v), 1e-9)) + 1e-9));
  return `${nf(v, Math.min(d, 4))} ${s}${unit}`;
}
const opts = (list, unit) => list.map((v) => [v, si(v, unit)]);
const RO = opts(R_VALUES, 'Ω');

export const CATS = [
  ['strom', 'Strom'], ['brett', 'Arduino und Brett'], ['grund', 'Grundbauteile'], ['schalten', 'Schalten'], ['licht', 'Licht und Ton'], ['bewegung', 'Bewegung'], ['sensor', 'Sensoren'], ['chips', 'Dioden, Transistoren, Chips'], ['messen', 'Messen'],
];

export const CATALOG = {
  uno: { name: 'Arduino Uno', cat: 'brett', lex: 'arduino', find: 'mikrocontroller board', info: 'Der kleine Computer. Er schaltet Pins ein und aus, misst Spannungen und führt deinen Code aus. Höchstens 20 mA je Pin.', props: { usb: true }, fields: [['usb', 'USB-Kabel eingesteckt', 'bool']] },
  board: { name: 'Steckbrett', cat: 'brett', lex: 'steckbrett', find: 'breadboard steckplatine', info: 'Löcher in einer Fünferreihe sind innen verbunden, die langen Schienen außen über die ganze Länge.', props: { size: '400' }, fields: [['size', 'Größe', 'select', [['400', '400 Löcher'], ['830', '830 Löcher']]]] },
  battery: { name: 'Batterie', cat: 'strom', lex: 'spannung', find: 'akku block 9v aa knopfzelle', info: 'Liefert Gleichspannung. Rot ist Plus, Schwarz ist Minus.', props: { v: 9, ri: 1.7 }, fields: [['v', 'Art', 'preset', [['9V-Block', { v: 9, ri: 1.7 }], ['1 × AA (1,5 V)', { v: 1.5, ri: 0.15 }], ['2 × AA (3 V)', { v: 3, ri: 0.3 }], ['4 × AA (6 V)', { v: 6, ri: 0.6 }], ['Knopfzelle (3 V)', { v: 3, ri: 15 }]]]], label: (p) => `${nf(p.v, 1)} V` },
  lab: { name: 'Labornetzgerät', cat: 'strom', lex: 'spannung', find: 'netzteil stromversorgung', info: 'Spannung und höchster Strom sind frei einstellbar. Ideal zum gefahrlosen Ausprobieren.', props: { v: 5, ilim: 0.5 }, fields: [['v', 'Spannung', 'range', [0, 30, 0.1, 'V']], ['ilim', 'Strombegrenzung', 'range', [0.01, 3, 0.01, 'A']]], label: (p) => `${nf(p.v, 1)} V` },
  ac: { name: 'Wechselspannung', cat: 'strom', lex: 'wechselspannung', find: 'funktionsgenerator sinus ac', info: 'Die Spannung wechselt ständig die Richtung. Kleine, ungefährliche Laborquelle mit 1 Ω Innenwiderstand.', props: { amp: 6, freq: 1, shape: 'sinus', offset: 0 }, fields: [['amp', 'Scheitelwert', 'range', [0.1, 20, 0.1, 'V']], ['freq', 'Frequenz', 'select', [0.2, 0.5, 1, 2, 5, 10, 50, 100, 440, 1000].map((v) => [v, si(v, 'Hz')])], ['shape', 'Form', 'select', [['sinus', 'Sinus'], ['rechteck', 'Rechteck'], ['dreieck', 'Dreieck']]], ['offset', 'Verschiebung', 'range', [-10, 10, 0.1, 'V']]], label: (p) => `${si(p.freq, 'Hz')}` },
  solar: { name: 'Solarmodul', cat: 'strom', lex: 'solar', find: 'solarzelle photovoltaik sonne panel', info: 'Zwölf Zellen in Reihe, 6 V und 1 W in voller Sonne. Je weniger Licht, desto weniger Strom.', props: { sun: 800 }, fields: [['sun', 'Sonnenlicht', 'log', [1, 1000, 'W/m²']]], quick: 'sun' },

  resistor: { name: 'Widerstand', cat: 'grund', lex: 'widerstand', find: 'ohm r', info: 'Bremst den Strom. Die farbigen Ringe geben den Wert an.', props: { r: 220 }, fields: [['r', 'Wert', 'select', RO]], label: (p) => si(p.r, 'Ω') },
  pot: { name: 'Potentiometer', cat: 'grund', lex: 'poti', find: 'poti drehknopf regler', info: 'Ein Widerstand mit Schleifer. Beim Drehen wandert der mittlere Anschluss zwischen den beiden äußeren.', props: { r: 10000, pos: 0.5 }, fields: [['pos', 'Stellung', 'range', [0, 1, 0.01, '%']], ['r', 'Wert', 'select', [1000, 2000, 5000, 10000, 50000, 100000].map((v) => [v, si(v, 'Ω')])]], quick: 'pos', label: (p) => si(p.r, 'Ω') },
  elko: { name: 'Elko', cat: 'grund', lex: 'kondensator', find: 'elektrolytkondensator capacitor', info: 'Kondensator mit viel Speicher. Der helle Streifen markiert Minus, falsch herum platzt er.', props: { c: 100e-6, vmax: 25 }, fields: [['c', 'Kapazität', 'select', opts(C_ELKO, 'F')], ['vmax', 'Höchste Spannung', 'select', [6.3, 10, 16, 25, 50].map((v) => [v, si(v, 'V')])]], label: (p) => si(p.c, 'F') },
  kerko: { name: 'Keramikkondensator', cat: 'grund', lex: 'kondensator', find: 'capacitor kerko', info: 'Kleiner, schneller Speicher ohne Polung.', props: { c: 1e-7 }, fields: [['c', 'Kapazität', 'select', opts(C_KER, 'F')]], label: (p) => si(p.c, 'F') },
  coil: { name: 'Spule', cat: 'grund', lex: 'spule', find: 'induktivität drossel inductor', info: 'Aufgewickelter Draht. Baut ein Magnetfeld auf und wehrt sich gegen jede Änderung des Stroms.', props: { l: 0.1, rw: 10 }, fields: [['l', 'Induktivität', 'preset', [['10 µH', { l: 1e-5, rw: 0.1 }], ['100 µH', { l: 1e-4, rw: 0.3 }], ['1 mH', { l: 1e-3, rw: 1 }], ['10 mH', { l: 1e-2, rw: 5 }], ['100 mH', { l: 0.1, rw: 10 }], ['1 H', { l: 1, rw: 40 }]]]], label: (p) => si(p.l, 'H') },
  trafo: { name: 'Transformator', cat: 'grund', lex: 'transformator', find: 'trafo', info: 'Zwei Spulen auf einem Eisenkern. Überträgt nur Wechselspannung, im Verhältnis der Windungen.', props: { ratio: 0.5 }, fields: [['ratio', 'Windungen', 'select', [[0.1, '10 : 1'], [0.2, '5 : 1'], [0.5, '2 : 1'], [1, '1 : 1'], [2, '1 : 2'], [5, '1 : 5']]]] },
  fuse: { name: 'Sicherung', cat: 'grund', lex: 'sicherung', find: 'fuse', info: 'Der dünne Draht schmilzt, wenn zu viel Strom fließt, und schützt den Rest.', props: { i: 0.5 }, fields: [['i', 'Nennstrom', 'select', [0.1, 0.2, 0.5, 1, 2, 3].map((v) => [v, si(v, 'A')])]], label: (p) => si(p.i, 'A') },

  button: { name: 'Taster', cat: 'schalten', lex: 'taster', find: 'button knopf druckknopf', info: 'Leitet nur, solange du drückst. Die Beine links gehören zusammen, die rechts ebenso.', props: { hold: false }, fields: [['hold', 'Gedrückt halten', 'bool']], quick: 'hold' },
  slide: { name: 'Schiebeschalter', cat: 'schalten', lex: 'schalter', find: 'switch umschalter', info: 'Verbindet den mittleren Anschluss mit links oder rechts.', props: { on: false }, fields: [['on', 'Stellung rechts', 'bool']] },
  reed: { name: 'Reedkontakt', cat: 'schalten', lex: 'reed', find: 'magnetschalter magnet türkontakt fenster', info: 'Zwei Metallzungen im Glas. Kommt ein Magnet in die Nähe, berühren sie sich und der Strom fließt. Höchstens 0,5 A.', props: { magnet: false }, fields: [['magnet', 'Magnet in der Nähe', 'bool']], quick: 'magnet' },
  relay: { name: 'Relais 5 V', cat: 'schalten', lex: 'relais', find: 'relay', info: 'Eine Spule zieht einen Schalter an. Steuerseite und Lastseite sind elektrisch getrennt. Auf Adapterplatine fürs Steckbrett.', props: {} },

  led: { name: 'LED', cat: 'licht', lex: 'led', find: 'leuchtdiode lampe', info: 'Leuchtet, wenn Strom vom langen Bein (Plus) zum kurzen (Minus) fließt. Braucht immer einen Vorwiderstand.', props: { color: 'rot' }, fields: [['color', 'Farbe', 'select', [['rot', 'Rot'], ['orange', 'Orange'], ['gelb', 'Gelb'], ['gruen', 'Grün'], ['blau', 'Blau'], ['weiss', 'Weiß']]]] },
  rgb: { name: 'RGB-LED', cat: 'licht', lex: 'led', find: 'bunt farbe', info: 'Drei LEDs in einem Gehäuse. Das längste Bein ist die gemeinsame Kathode und gehört an GND.', props: {} },
  seg7: { name: 'Siebensegment-Anzeige', cat: 'licht', lex: 'siebensegment', find: 'ziffer display zahl', info: 'Sieben Balken und ein Punkt, jeder ist eine LED. Gemeinsame Kathode in der Mitte.', props: {} },
  lcd: { name: 'LCD-Display (I2C)', cat: 'licht', lex: 'i2c', find: 'anzeige bildschirm', info: 'Zwei Zeilen mit je 16 Zeichen. Zwei Datenkabel genügen: SDA an A4, SCL an A5.', props: {} },
  lamp: { name: 'Glühlampe', cat: 'licht', lex: 'leistung', find: 'birne', info: 'Ein Wolframdraht wird so heiß, dass er leuchtet.', props: { v: 6, i: 0.1 }, fields: [['v', 'Art', 'preset', [['3,5 V / 0,2 A', { v: 3.5, i: 0.2 }], ['6 V / 0,1 A', { v: 6, i: 0.1 }], ['12 V / 0,25 A', { v: 12, i: 0.25 }]]]], label: (p) => `${nf(p.v, 1)} V` },
  buzzer: { name: 'Aktiver Summer', cat: 'licht', lex: 'summer', find: 'buzzer piepser', info: 'Piept von selbst, sobald er 5 V bekommt.', props: {} },
  piezo: { name: 'Piezo-Lautsprecher', cat: 'licht', lex: 'summer', find: 'buzzer ton musik', info: 'Macht jeden Ton, den du ihm mit tone() vorgibst.', props: {} },

  motor: { name: 'Gleichstrommotor', cat: 'bewegung', lex: 'motor', find: 'dc ventilator propeller', info: 'Dreht sich, je nach Polung in die eine oder andere Richtung. Braucht viel mehr Strom, als ein Arduino-Pin liefern darf.', props: { load: false }, fields: [['load', 'Schwere Last', 'bool']] },
  stepper: { name: 'Schrittmotor mit Treiber', cat: 'bewegung', lex: 'schrittmotor', find: 'stepper 28byj-48 uln2003 schrittmotor', info: 'Dreht sich in winzigen, gleich großen Schritten. 2048 davon sind eine Umdrehung. Der Treiber sitzt schon dabei.', props: {} },
  servo: { name: 'Servomotor', cat: 'bewegung', lex: 'servo', find: 'sg90', info: 'Fährt genau auf den Winkel, den du ihm mit write() vorgibst, von 0 bis 180 Grad.', props: {} },

  ldr: { name: 'Lichtsensor (LDR)', cat: 'sensor', lex: 'ldr', find: 'fotowiderstand helligkeit', info: 'Ein Widerstand, der bei Licht kleiner wird.', props: { lux: 100 }, fields: [['lux', 'Helligkeit', 'log', [0.1, 10000, 'Lux']]], quick: 'lux' },
  ntc: { name: 'Temperaturfühler (NTC)', cat: 'sensor', lex: 'ntc', find: 'thermistor', info: 'Ein Widerstand, der bei Wärme kleiner wird. 10 kΩ bei 25 °C.', props: { temp: 25 }, fields: [['temp', 'Temperatur', 'range', [-20, 100, 0.5, '°C']]], quick: 'temp' },
  tmp36: { name: 'Temperatursensor TMP36', cat: 'sensor', lex: 'tmp36', find: 'thermometer', info: 'Gibt eine Spannung aus: 0,5 V bei 0 °C und 10 mV mehr je Grad.', props: { temp: 22 }, fields: [['temp', 'Temperatur', 'range', [-40, 125, 0.5, '°C']]], quick: 'temp' },
  sonar: { name: 'Ultraschallsensor HC-SR04', cat: 'sensor', lex: 'ultraschall', find: 'abstand entfernung', info: 'Misst den Abstand mit einem Ton, den man nicht hört.', props: { dist: 30 }, fields: [['dist', 'Abstand', 'range', [2, 400, 1, 'cm']]], quick: 'dist' },
  pir: { name: 'Bewegungsmelder HC-SR501', cat: 'sensor', lex: 'bewegungsmelder', find: 'pir infrarot alarm wärme', info: 'Bemerkt warme Körper, die sich bewegen. Dann liegen am Ausgang 3,3 V. Nach dem Einschalten braucht ein echter rund eine Minute, bis er verlässlich ist.', props: { move: false, zeit: 3 }, fields: [['move', 'Jemand bewegt sich', 'bool'], ['zeit', 'Bleibt danach an', 'select', [[3, '3 Sekunden'], [5, '5 Sekunden'], [10, '10 Sekunden'], [30, '30 Sekunden'], [60, '1 Minute'], [300, '5 Minuten']]]], quick: 'move' },
  joystick: { name: 'Joystick', cat: 'sensor', lex: 'joystick', find: 'ky-023 steuerknüppel gamepad', info: 'Zwei Potentiometer für links, rechts, oben und unten, dazu ein Taster. Zieh am Knopf, losgelassen springt er zurück.', props: { x: 0, y: 0, hold: false }, fields: [['x', 'Links und rechts', 'range', [-1, 1, 0.01, '%']], ['y', 'Oben und unten', 'range', [-1, 1, 0.01, '%']], ['hold', 'Knopf gedrückt halten', 'bool']] },

  diode: { name: 'Diode', cat: 'chips', lex: 'diode', find: '1n4148 1n4007 schottky', info: 'Einbahnstraße für Strom. Der Ring zeigt, wo er herauskommt (Kathode).', props: { model: '1N4007' }, fields: [['model', 'Typ', 'select', [['1N4007', '1N4007 (1 A)'], ['1N4148', '1N4148 (klein, schnell)'], ['1N5819', '1N5819 (Schottky)']]]], label: (p) => p.model },
  zener: { name: 'Zenerdiode', cat: 'chips', lex: 'zener', find: 'z-diode', info: 'Lässt rückwärts ab einer genau festgelegten Spannung Strom durch.', props: { vz: 5.1 }, fields: [['vz', 'Zenerspannung', 'select', [3.3, 5.1, 6.2, 9.1, 12].map((v) => [v, si(v, 'V')])]], label: (p) => si(p.vz, 'V') },
  npn: { name: 'NPN-Transistor', cat: 'chips', lex: 'transistor', find: 'bc547 2n2222', info: 'Ein kleiner Strom in die Basis schaltet einen großen vom Kollektor zum Emitter.', props: { model: 'BC547' }, fields: [['model', 'Typ', 'select', [['BC547', 'BC547 (C B E, 0,1 A)'], ['PN2222A', 'PN2222A (E B C, 0,6 A)']]]], label: (p) => p.model },
  pnp: { name: 'PNP-Transistor', cat: 'chips', lex: 'transistor', find: 'bc557', info: 'Wie ein NPN, nur spiegelverkehrt: schaltet, wenn die Basis tiefer liegt als der Emitter.', props: { model: 'BC557' }, label: (p) => p.model },
  mosfet: { name: 'MOSFET IRLZ44N', cat: 'chips', lex: 'mosfet', find: 'n-kanal transistor', info: 'Schaltet große Ströme mit einer Spannung am Gate, fast ohne Steuerstrom. Reihenfolge: Gate, Drain, Source.', props: {} },
  ne555: { name: 'Timer NE555', cat: 'chips', lex: 'timer555', find: 'ic blinker', info: 'Klassischer Taktgeber. Mit zwei Widerständen und einem Kondensator blinkt er ohne Programm.', props: {} },
  hc595: { name: 'Schieberegister 74HC595', cat: 'chips', lex: 'schieberegister', find: 'ic lauflicht ausgänge shift register', info: 'Macht aus drei Pins acht Ausgänge. Die Bits kommen nacheinander hinein und erscheinen gleichzeitig. Zusammen höchstens 70 mA.', props: {} },
  l293d: { name: 'Motortreiber L293D', cat: 'chips', lex: 'hbruecke', find: 'h-brücke ic motor richtung', info: 'Lässt zwei Motoren in beide Richtungen laufen. Bis 0,6 A je Ausgang, die Freilaufdioden sind eingebaut.', props: {} },

  meter: { name: 'Multimeter', cat: 'messen', lex: 'multimeter', find: 'voltmeter amperemeter messgerät', info: 'Spannung misst man daneben (parallel), Strom mittendrin (in Reihe).', props: { mode: 'V' }, fields: [['mode', 'Messen', 'select', [['V', 'Spannung (V)'], ['A', 'Strom (A)'], ['O', 'Widerstand (Ω)']]]] },
};

const T = (...a) => a;
export const PIN_NAMES = {
  battery: T('Plus', 'Minus'), lab: T('Plus', 'Minus'), ac: T('Ausgang', 'Bezug'), led: T('Anode (+)', 'Kathode (−)'), diode: T('Anode', 'Kathode (Ring)'), zener: T('Anode', 'Kathode (Ring)'),
  elko: T('Plus', 'Minus'), rgb: T('Rot', 'Kathode (−)', 'Grün', 'Blau'), pot: T('Außen 1', 'Schleifer', 'Außen 2'), button: T('Links oben', 'Rechts oben', 'Links unten', 'Rechts unten'),
  slide: T('Links', 'Mitte', 'Rechts'), mosfet: T('Gate', 'Drain', 'Source'), pnp: T('Kollektor', 'Basis', 'Emitter'), tmp36: T('5 V', 'Signal', 'GND'),
  ne555: T('1 GND', '2 Trigger', '3 Ausgang', '4 Reset', '5 Steuerung', '6 Schwelle', '7 Entladen', '8 VCC'), seg7: T('E', 'D', 'Kathode', 'C', 'Punkt', 'G', 'F', 'Kathode', 'A', 'B'),
  relay: T('Spule 1', 'Spule 2', 'COM', 'NO', 'NC'), sonar: T('VCC', 'Trig', 'Echo', 'GND'), lcd: T('GND', 'VCC', 'SDA', 'SCL'), servo: T('GND (braun)', '5 V (rot)', 'Signal (orange)'),
  hc595: T('1 QB', '2 QC', '3 QD', '4 QE', '5 QF', '6 QG', '7 QH', '8 GND', '9 Weiter (QH′)', '10 Löschen', '11 Takt', '12 Übernehmen', '13 Ausgänge ein', '14 Daten', '15 QA', '16 VCC'), l293d: T('1 Freigabe 1 und 2', '2 Eingang 1', '3 Ausgang 1', '4 GND', '5 GND', '6 Ausgang 2', '7 Eingang 2', '8 Motor-Plus', '9 Freigabe 3 und 4', '10 Eingang 3', '11 Ausgang 3', '12 GND', '13 GND', '14 Ausgang 4', '15 Eingang 4', '16 VCC 5 V'),
  pir: T('VCC', 'Ausgang', 'GND'), joystick: T('GND', '5 V', 'X (VRx)', 'Y (VRy)', 'Taster (SW)'), solar: T('Plus', 'Minus'), stepper: T('IN1', 'IN2', 'IN3', 'IN4', 'GND (−)', '5 V (+)'),
  trafo: T('Primär 1', 'Primär 2', 'Sekundär 1', 'Sekundär 2'), buzzer: T('Plus', 'Minus'), motor: T('Rot', 'Schwarz'), lamp: T('Anschluss 1', 'Anschluss 2'), meter: T('Rot (V, A, Ω)', 'Schwarz (COM)'),
};
export function pinNames(p) {
  if (p.type === 'npn') return p.props.model === 'PN2222A' ? T('Emitter', 'Basis', 'Kollektor') : T('Kollektor', 'Basis', 'Emitter');
  return PIN_NAMES[p.type] || T('Anschluss 1', 'Anschluss 2');
}
export const defaults = (type) => structuredClone(CATALOG[type].props);
