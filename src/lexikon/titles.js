// Titel aller Einträge, getrennt von den Texten, damit die Werkbank sie ohne das ganze Lexikon kennt
export const TITLES = {
  ladung: 'Ladung und Elektronen', spannung: 'Spannung', strom: 'Strom', widerstand: 'Widerstand', ohm: 'Ohmsches Gesetz', leistung: 'Leistung und Energie', stromkreis: 'Stromkreis', gnd: 'Masse und GND', kurzschluss: 'Kurzschluss', sicherheit: 'Sicher arbeiten', wechselspannung: 'Gleich- und Wechselspannung', frequenz: 'Frequenz',
  reihe: 'Reihenschaltung', parallel: 'Parallelschaltung', kirchhoff: 'Kirchhoffsche Regeln', spannungsteiler: 'Spannungsteiler', innenwiderstand: 'Innenwiderstand', multimeter: 'Messen mit dem Multimeter',
  magnetfeld: 'Magnetfeld', induktion: 'Induktion', spule: 'Spule', selbstinduktion: 'Selbstinduktion und Freilaufdiode', transformator: 'Transformator', motor: 'Elektromotor', relais: 'Relais',
  kondensator: 'Kondensator', rc: 'Laden und Entladen', poti: 'Potentiometer', sicherung: 'Sicherung', taster: 'Taster', schalter: 'Schalter', reed: 'Reedkontakt', joystick: 'Joystick', ldr: 'Lichtsensor (LDR)', ntc: 'Temperaturfühler (NTC)', summer: 'Summer und Piezo',
  halbleiter: 'Halbleiter', diode: 'Diode', zener: 'Zenerdiode', led: 'LED und Vorwiderstand', transistor: 'Transistor', mosfet: 'MOSFET', timer555: 'Timer NE555', siebensegment: 'Siebensegment-Anzeige', schieberegister: 'Schieberegister 74HC595', hbruecke: 'H-Brücke und Motortreiber', solar: 'Solarzelle',
  arduino: 'Arduino Uno und seine Pins', steckbrett: 'Steckbrett', digital: 'Analog und digital', code: 'Programm: setup und loop', pullup: 'Pull-up und Pull-down', pwm: 'PWM', adc: 'Analog messen (ADC)', seriell: 'Serielle Schnittstelle', i2c: 'I2C und Display', servo: 'Servomotor', schrittmotor: 'Schrittmotor', ultraschall: 'Ultraschallsensor', bewegungsmelder: 'Bewegungsmelder', tmp36: 'Temperatursensor TMP36',
  variable: 'Variablen und Zahlensorten', bedingung: 'Entscheiden mit if', schleife: 'Wiederholen mit for und while', funktion: 'Eigene Funktionen', liste: 'Listen (Arrays)', zeit: 'Zeit messen mit millis()', interrupt: 'Interrupts', eeprom: 'Werte dauerhaft speichern (EEPROM)',
};
export const titleOf = (id) => TITLES[id] || id;
