// Fehlersuche: Aufbauten, in denen genau ein Fehler steckt. make(true) baut ihn ein, make(false) ist die Lösung.
// Beide Fassungen legen Teile und Kabel in derselben Reihenfolge, damit sich der Unterschied zeigen lässt.
import { kit, code } from '../projects/index.js';

const fertig = (k, s, n = {}) => ({ c: code(k, s).c, n: Object.fromEntries(Object.entries(n).map(([a, p]) => [a, p.id])) });
const ohne = (k, n = {}) => ({ c: k.b.c, n: Object.fromEntries(Object.entries(n).map(([a, p]) => [a, p.id])) });
const an = (pin) => `
void setup() {
  pinMode(${pin}, OUTPUT);
  digitalWrite(${pin}, HIGH);
}

void loop() {
}`;
const BLINK = (pin) => `
const int LED = ${pin};

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(400);
  digitalWrite(LED, LOW);
  delay(400);
}`;
const taster = (k) => { const t = k.P('Verbindet beim Drücken Pin 2 mit GND.', 'button', {}, 'f24'); k.W('Pin 2 liest den Taster.', 'D2', 'a24', 'gruen'); k.G('a26'); return t; };
const blinkt = ['Die LED blinkt', (b) => b.wechsel('LED') >= 4];
const hell = ['Die LED leuchtet hell', (b) => b.strom('LED') > 5e-3];
const letzte = (b) => (b.seriell().trim().split('\n').at(-1) || '').replace(/[^\d.-]/g, '');

export const ARTEN = [['strom', 'Fehler im Aufbau'], ['code', 'Fehler im Code']];
export const RAETSEL = [
  { id: 'nachbarreihe', art: 'strom', titel: 'Die LED bleibt dunkel', text: 'Der Code stimmt und alle Teile sind da. Trotzdem blinkt nichts.', soll: [blinkt], lex: ['steckbrett', 'stromkreis'],
    tipps: ['Geh den Weg des Stroms mit dem Finger ab: von Pin 13 über den Widerstand und die LED bis GND.', 'Am Steckbrett sind nur die fünf Löcher einer Spalte miteinander verbunden. Die Nachbarspalte gehört nicht dazu.', 'Schau dir an, wo das gelbe Kabel endet und wo der Widerstand beginnt.'],
    warum: 'Das gelbe Kabel steckte eine Spalte neben dem Widerstand. Zwischen zwei Spalten gibt es keine Verbindung, der Stromkreis war also offen. Das passiert beim echten Bauen dauernd.',
    make(x) { const k = kit('unten'); k.gnd(); const LED = k.led(14, 'rot', 'D13', 220, x ? 'a9' : 'a10'); k.G('a15'); return fertig(k, BLINK(13), { LED }); } },
  { id: 'verkehrt', art: 'strom', titel: 'Alle Kabel sitzen, kein Licht', text: 'Jede Spalte stimmt, jedes Kabel steckt fest. Die LED will trotzdem nicht.', soll: [blinkt], lex: ['led', 'diode'],
    tipps: ['Schalte auf „Strom“. Fließt irgendwo etwas?', 'Ein Bauteil in diesem Kreis lässt Strom nur in eine Richtung durch.', 'Wähl die LED aus und sieh nach, welches Bein auf der Plusseite steckt.'],
    warum: 'Die LED war verkehrt herum eingesteckt. Sie ist eine Diode und sperrt in dieser Richtung. Das lange Bein gehört zur Plusseite, das kurze zu GND.',
    make(x) { const k = kit('unten'); k.gnd(); const LED = k.led(14, 'gruen', 'D9', 150); k.G('a15'); if (x) { LED.ends.reverse(); LED.fest = true; } return fertig(k, BLINK(9), { LED }); } },
  { id: 'umweg', art: 'strom', titel: 'Strom ja, Licht nein', text: 'In der Stromansicht fließt eindeutig Strom. Nur leuchten tut nichts.', soll: [hell], lex: ['kurzschluss', 'steckbrett'],
    tipps: ['Schalte auf „Strom“ und verfolge, welchen Weg er nimmt.', 'Strom nimmt vor allem den Weg mit dem kleinsten Widerstand. Gibt es einen an der LED vorbei?', 'In welchen Spalten stecken die beiden Beine der LED?'],
    warum: 'Beide Beine der LED steckten in derselben Spalte. Damit waren sie direkt verbunden, zwischen ihnen gab es keine Spannung, und der ganze Strom lief unter der LED durch.',
    make(x) { const k = kit('unten'); k.gnd(); k.P('Begrenzt den Strom.', 'resistor', { r: 220 }, 'b14', 'b10'); const LED = k.P('Leuchtet, wenn Strom durch sie fließt.', 'led', { color: 'gelb' }, x ? 'd14' : 'c14', x ? 'e14' : 'c15'); k.W('Pin 8 schaltet die LED.', 'D8', 'a10', 'gelb'); k.G(x ? 'a14' : 'a15'); return fertig(k, an(8), { LED }); } },
  { id: 'schiene', art: 'strom', titel: 'Zwei LEDs, beide aus', text: 'Zwei LEDs an zwei Pins, und keine geht. Das riecht nach einer gemeinsamen Ursache.', soll: [['Die rote LED leuchtet', (b) => b.strom('ROT') > 5e-3], ['Die grüne LED leuchtet', (b) => b.strom('GRUEN') > 5e-3]], lex: ['stromkreis', 'steckbrett'],
    tipps: ['Wenn zwei Dinge gleichzeitig ausfallen, such nach dem, was sie gemeinsam haben.', 'Beide LEDs gehen auf dieselbe blaue Schiene. Wohin geht es von dort?', 'Die blaue Schiene ist nur ein Metallstreifen. Erst ein Kabel macht sie zu GND.'],
    warum: 'Die blaue Schiene war nirgends mit GND verbunden. Der Strom kam bis zur Schiene und nicht weiter. Ein einziges Kabel von GND zur Schiene schließt beide Kreise.',
    make(x) { const k = kit('unten'); const ROT = k.led(8, 'rot', 'D9'); k.G('a9'); const GRUEN = k.led(18, 'gruen', 'D8', 150); k.G('a19'); if (!x) k.gnd(); return fertig(k, `
void setup() {
  pinMode(8, OUTPUT);
  pinMode(9, OUTPUT);
  digitalWrite(8, HIGH);
  digitalWrite(9, HIGH);
}

void loop() {
}`, { ROT, GRUEN }); } },
  { id: 'schwach', art: 'strom', titel: 'Kaum zu sehen', text: 'Die LED leuchtet schon, aber so schwach, dass man genau hinschauen muss.', soll: [hell], lex: ['ohm', 'led'],
    tipps: ['Schalte auf „Strom“ und schau, wie viele Milliampere durch die LED fließen. Gut wären etwa 10.', 'Was begrenzt hier den Strom?', 'Lies die Farbringe am Widerstand oder wähl ihn aus.'],
    warum: 'Der Vorwiderstand hatte 22 kΩ statt 220 Ω, also hundertmal zu viel. Durch die LED flossen nur rund 0,14 mA. Die beiden sehen fast gleich aus, nur der dritte Ring ist anders.',
    make(x) { const k = kit('unten'); k.gnd(); const LED = k.led(14, 'rot', 'D8', x ? 22000 : 220); k.G('a15'); return fertig(k, an(8), { LED }); } },
  { id: 'dauerlicht', art: 'strom', titel: 'Das Licht geht nie aus', text: 'Ganz ohne Arduino: Der Taster soll die LED einschalten. Sie leuchtet aber immer.', soll: [['Losgelassen ist die LED aus', (b) => b.wechsel('LED') > 0 && !b.gedrueckt('TASTER') && !b.an('LED')], ['Gedrückt leuchtet sie', (b) => b.wechsel('LED') > 0 && b.gedrueckt('TASTER') && b.strom('LED') > 5e-3]], lex: ['taster', 'steckbrett'],
    tipps: ['Der Taster hat vier Beine, aber nur einen Kontakt. Je zwei Beine sind innen immer verbunden.', 'Verbunden sind die Beine, die sich über den Graben hinweg gegenüberliegen.', 'Das rote Kabel und der Widerstand müssen auf verschiedenen Seiten des Kontakts sitzen, also links und rechts.'],
    warum: 'Der Strom kam an einem Bein hinein und am fest verbundenen Bein gleich wieder heraus. Der Kontakt in der Mitte war gar nicht beteiligt. Links und rechts werden erst beim Drücken verbunden.',
    make(x) { const k = kit(); k.P('Rot kommt auf die rote Schiene, Schwarz auf die blaue.', 'battery', { v: 9, ri: 1.7 }, [-11, 14], '+u1', '-u1'); const TASTER = k.P('Unterbricht den Stromkreis.', 'button', {}, 'f7'); k.V('a7'); k.P('Begrenzt den Strom auf rund 15 mA.', 'resistor', { r: 470 }, x ? 'b7' : 'b9', 'b14'); const LED = k.P('Leuchtet, wenn der Kreis geschlossen ist.', 'led', { color: 'rot' }, 'c14', 'c15'); k.G('a15'); return ohne(k, { TASTER, LED }); } },
  { id: 'tag-und-nacht', art: 'strom', titel: 'Für den Sensor ist immer Tag', text: 'Das Nachtlicht soll im Dunkeln angehen. Es bleibt aber aus, egal wie dunkel du es machst.', soll: [['Im Dunkeln leuchtet die LED', (b) => b.wert('LDR', 'lux') <= 5 && b.strom('LED') > 5e-3], ['Im Hellen ist sie aus', (b) => b.wert('LDR', 'lux') >= 200 && b.wechsel('LED') > 0 && !b.an('LED')]], lex: ['ldr', 'spannungsteiler'],
    tipps: ['Wähl den Lichtsensor aus und stell ihn auf dunkel. Dann öffne im Codebereich den seriellen Monitor: Ändert sich die Zahl?', 'Lichtsensor und Widerstand teilen sich 5 V. Dazu muss einer an 5 V hängen und der andere an GND.', 'Verfolge, wo der 10-kΩ-Widerstand am Ende hingeht.'],
    warum: 'Sensor und Widerstand hingen beide an 5 V. So liegt die Mitte immer auf 5 V, egal wie hell es ist. Erst wenn der Widerstand zu GND führt, teilen sich die beiden die Spannung.',
    make(x) { const k = kit('unten'); k.gnd(); k.v5(); const LDR = k.P('Leitet im Hellen gut und im Dunkeln schlecht.', 'ldr', { lux: 500 }, 'd4', 'd5'); k.V('a4'); k.P('Bildet mit dem Sensor einen Spannungsteiler.', 'resistor', { r: 10000 }, 'c5', 'c9'); if (x) k.V('a9'); else k.G('a9'); k.W('Pin A0 misst die Spannung in der Mitte.', 'A0', 'a5', 'blau'); const LED = k.led(22, 'gelb', 'D8'); k.G('a23'); return fertig(k, `
void setup() {
  pinMode(8, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int licht = analogRead(A0);
  Serial.println(licht);
  if (licht < 300) {
    digitalWrite(8, HIGH);
  } else {
    digitalWrite(8, LOW);
  }
  delay(100);
}`, { LDR, LED }); } },
  { id: 'leeres-display', art: 'strom', titel: 'Nur Kästchen am Display', text: 'Statt „Hallo“ zeigt es nur eine Reihe Kästchen. Strom hat es offenbar.', soll: [['Auf dem Display steht „Hallo“', (b) => b.lcd()[0].startsWith('Hallo')]], lex: ['i2c', 'seriell'],
    tipps: ['Zwei der vier Leitungen liefern Strom, zwei übertragen Daten. Die Versorgung stimmt.', 'Eine Leitung trägt die Daten (SDA), die andere den Takt (SCL). Das Display kann sie nicht selbst unterscheiden.', 'SDA gehört an A4, SCL an A5.'],
    warum: 'SDA und SCL waren vertauscht. Das Display wartete auf den Takt an der Leitung, auf der die Daten kamen, und hat kein Wort verstanden. Die Kästchen zeigt es immer, solange es noch niemand gestartet hat. Kaputt geht dabei nichts.',
    make(x) { const k = kit('unten'); k.gnd(); k.v5(); const LCD = k.P('Zeigt zwei Zeilen Text.', 'lcd', {}, 'e3'); k.G('a3'); k.V('a4'); k.W('Eine Datenleitung.', 'A4', x ? 'a6' : 'a5', 'blau'); k.W('Eine Datenleitung.', 'A5', x ? 'a5' : 'a6', 'gelb'); return fertig(k, `
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.print("Hallo");
}

void loop() {
}`, { LCD }); } },
  { id: 'zwei-welten', art: 'strom', titel: 'Der Servo hört nicht zu', text: 'Der Servo hat eigene Batterien, der Arduino schickt sein Signal. Trotzdem rührt sich der Servo nicht.', soll: [['Der Servo fährt auf 150 Grad', (b) => b.winkel('SERVO') > 145]], lex: ['gnd', 'servo', 'stromkreis'],
    tipps: ['Die Batterien und das Signalkabel sind in Ordnung. Was braucht ein Signal außer dem Kabel noch?', 'Eine Spannung besteht immer zwischen zwei Punkten. Das Signal misst der Servo gegen sein eigenes Minus.', 'Schau dir die obere und die untere blaue Schiene an. Haben sie etwas miteinander zu tun?'],
    warum: 'Arduino und Batterie hatten kein gemeinsames Minus. Für den Servo gab es damit keinen Bezugspunkt, und über das Signalkabel konnte kein Strom zurückfließen. Ein Kabel zwischen den beiden blauen Schienen löst das. Die Pluspole bleiben getrennt.',
    make(x) { const k = kit('unten'); k.gnd(); k.P('Vier Batterien versorgen nur den Servo.', 'battery', { v: 6, ri: 0.8 }, [-11, 2], '+o1', '-o1'); const SERVO = k.P('Braun an Minus, Rot an Plus, Orange bekommt das Signal.', 'servo', {}, [38, -6], '-o24', '+o24', 'D9'); if (!x) k.bridge(); return fertig(k, `
#include <Servo.h>

Servo servo;

void setup() {
  servo.attach(9);
  servo.write(150);
}

void loop() {
}`, { SERVO }); } },

  { id: 'falscher-pin', art: 'code', titel: 'Das Programm läuft, die LED nicht', text: 'Am Aufbau ist diesmal alles richtig. Der Fehler steht im Code.', soll: [blinkt], lex: ['arduino', 'code'],
    tipps: ['Welchen Pin schaltet der Code?', 'Und an welchem Pin steckt das gelbe Kabel?', 'Die Zahl in der ersten Zeile und der Pin am Arduino müssen gleich sein.'],
    warum: 'Der Code schaltete Pin 9, das Kabel steckte an Pin 8. Der Arduino weiß nicht, was wo angeschlossen ist. Er tut genau das, was im Code steht.',
    make(x) { const k = kit('unten'); k.gnd(); const LED = k.led(14, 'blau', 'D8', 150); k.G('a15'); return fertig(k, BLINK(x ? 9 : 8), { LED }); } },
  { id: 'zu-schnell', art: 'code', titel: 'Sie leuchtet, statt zu blinken', text: 'Im Code wird die LED ein- und ausgeschaltet. Zu sehen ist nur Dauerlicht.', soll: [blinkt], lex: ['code', 'pwm'],
    tipps: ['Nach der letzten Zeile in loop() fängt der Arduino sofort wieder oben an.', 'Wie lange bleibt die LED nach dem Ausschalten wirklich aus?', 'Geh das Programm Zeile für Zeile durch und achte auf die Pausen.'],
    warum: 'Nach dem Ausschalten fehlte die Pause. Die LED war nur wenige Millionstelsekunden lang aus, bevor loop() von vorne begann. Dein Auge bemerkt das nicht.',
    make(x) { const k = kit('unten'); k.gnd(); const LED = k.led(14, 'rot', 'D13'); k.G('a15'); return fertig(k, x ? BLINK(13).replace('  digitalWrite(LED, LOW);\n  delay(400);\n', '  digitalWrite(LED, LOW);\n') : BLINK(13), { LED }); } },
  { id: 'glimmen', art: 'code', titel: 'Nur ein Glimmen', text: 'Der Widerstand stimmt, das Kabel stimmt, HIGH steht auch da. Trotzdem glimmt die LED nur.', soll: [hell], lex: ['arduino', 'code'],
    tipps: ['Pins können Eingang oder Ausgang sein. Was sind sie nach dem Einschalten?', 'Sieh dir setup() an. Fehlt dort etwas?', 'Mit pinMode() legst du fest, dass ein Pin Strom liefern soll.'],
    warum: 'Ohne pinMode() bleibt der Pin ein Eingang. HIGH schaltet dann nur einen inneren Widerstand von rund 35 kΩ gegen 5 V ein, und durch den passt kaum Strom. Als OUTPUT liefert der Pin genug.',
    make(x) { const k = kit('unten'); k.gnd(); const LED = k.led(14, 'gruen', 'D8', 150); k.G('a15'); return fertig(k, x ? an(8).replace('  pinMode(8, OUTPUT);\n', '') : an(8), { LED }); } },
  { id: 'strichpunkt', art: 'code', titel: 'Der Taster wird ignoriert', text: 'Die LED soll nur leuchten, solange du drückst. Sie leuchtet immer.', soll: [['Losgelassen ist die LED aus', (b) => b.wechsel('LED') > 0 && !b.gedrueckt('TASTER') && !b.an('LED')], ['Gedrückt leuchtet sie', (b) => b.wechsel('LED') > 0 && b.gedrueckt('TASTER') && b.strom('LED') > 5e-3]], lex: ['taster', 'code'],
    tipps: ['Lass das Programm Zeile für Zeile laufen. Was passiert, wenn die Bedingung nicht stimmt?', 'Nach if (…) darf nur das kommen, was von der Bedingung abhängt.', 'Such nach einem Strichpunkt an einer Stelle, wo keiner hingehört.'],
    warum: 'Hinter der Klammer von if stand ein Strichpunkt. Damit war die Anweisung schon zu Ende, und der Block darunter lief jedes Mal. Der Arduino meldet das nicht als Fehler, weil es erlaubt ist.',
    make(x) { const k = kit('unten'); k.gnd(); const LED = k.led(14, 'rot', 'D9'); k.G('a15'); const TASTER = taster(k); return fertig(k, `
void setup() {
  pinMode(9, OUTPUT);
  pinMode(2, INPUT_PULLUP);
}

void loop() {
  digitalWrite(9, LOW);
  if (digitalRead(2) == LOW)${x ? ';' : ''}
  {
    digitalWrite(9, HIGH);
  }
  delay(10);
}`, { LED, TASTER }); } },
  { id: 'geisterhand', art: 'code', titel: 'Wie von Geisterhand', text: 'Die LED flackert, obwohl niemand den Taster berührt.', soll: [['Losgelassen bleibt die LED ruhig aus', (b) => !b.gedrueckt('TASTER') && b.ruhig('LED', 1) && !b.an('LED')], ['Gedrückt leuchtet sie', (b) => b.gedrueckt('TASTER') && b.strom('LED') > 5e-3]], lex: ['taster', 'arduino'],
    tipps: ['Gedrückt verbindet der Taster Pin 2 mit GND. Womit ist der Pin verbunden, wenn du loslässt?', 'Ein Pin, der an nichts hängt, fängt Störungen aus der Umgebung ein. Er braucht einen festen Ruhewert.', 'Der Arduino hat dafür einen eingebauten Widerstand. Du schaltest ihn mit pinMode() ein.'],
    warum: 'Losgelassen hing Pin 2 in der Luft und las Zufallswerte. INPUT_PULLUP schaltet einen inneren Widerstand gegen 5 V ein. Damit ist der Pin in Ruhe zuverlässig HIGH.',
    make(x) { const k = kit('unten'); k.gnd(); const LED = k.led(14, 'gelb', 'D9'); k.G('a15'); const TASTER = taster(k); return fertig(k, `
void setup() {
  pinMode(9, OUTPUT);
  pinMode(2, ${x ? 'INPUT' : 'INPUT_PULLUP'});
}

void loop() {
  if (digitalRead(2) == LOW) {
    digitalWrite(9, HIGH);
  } else {
    digitalWrite(9, LOW);
  }
}`, { LED, TASTER }); } },
  { id: 'nur-bis-eins', art: 'code', titel: 'Er zählt nur bis eins', text: 'Im seriellen Monitor sollte 1, 2, 3 stehen. Es kommt immer nur 1.', soll: [['Der serielle Monitor zeigt 3', (b) => /(^|\n)3(\r?\n|$)/.test(b.seriell())]], lex: ['code', 'seriell'],
    tipps: ['Lass das Programm Zeile für Zeile laufen und beobachte die Variable zaehler.', 'loop() beginnt immer wieder von vorne. Was passiert dabei in der ersten Zeile?', 'Variablen, die in loop() angelegt werden, vergisst der Arduino am Ende jeder Runde.'],
    warum: 'Der Zähler wurde in loop() angelegt und damit in jeder Runde neu auf 0 gesetzt. Steht er ganz oben, außerhalb der Funktionen, bleibt sein Wert erhalten.',
    make(x) { const k = kit('unten'); return fertig(k, `
${x ? '' : 'int zaehler = 0;\n\n'}void setup() {
  Serial.begin(9600);
}

void loop() {
${x ? '  int zaehler = 0;\n' : ''}  zaehler = zaehler + 1;
  Serial.println(zaehler);
  delay(500);
}`); } },
  { id: 'null-volt', art: 'code', titel: 'Immer null Volt', text: 'Das Potentiometer steht auf mehr als der Hälfte. Der Arduino behauptet, da sei keine Spannung.', soll: [['Der serielle Monitor zeigt mehr als 2 Volt', (b) => +letzte(b) > 2 && +letzte(b) <= 5]], lex: ['adc', 'code'],
    tipps: ['analogRead() liefert eine vernünftige Zahl. Der Fehler passiert beim Umrechnen.', 'Was ergibt 5 / 1023, wenn der Arduino nur mit ganzen Zahlen rechnet?', 'Schreib 5.0 statt 5. Mit dem Punkt rechnet er mit Kommazahlen.'],
    warum: 'Teilt der Arduino zwei ganze Zahlen, lässt er alles nach dem Komma weg. 5 / 1023 ist dann 0, und mal null bleibt alles null. Mit 5.0 entsteht eine Kommazahl.',
    make(x) { const k = kit('unten'); k.gnd(); k.v5(); const POTI = k.P('Teilt die 5 V je nach Stellung.', 'pot', { r: 10000, pos: 0.6 }, 'd6'); k.G('a6'); k.V('a10'); k.W('Pin A0 misst die Spannung am Schleifer.', 'A0', 'a8', 'blau'); return fertig(k, `
void setup() {
  Serial.begin(9600);
}

void loop() {
  int wert = analogRead(A0);
  float volt = wert * (${x ? '5' : '5.0'} / 1023);
  Serial.println(volt);
  delay(300);
}`, { POTI }); } },
  { id: 'ganz-oder-gar-nicht', art: 'code', titel: 'Ganz oder gar nicht', text: 'Die LED sollte sanft heller und dunkler werden. Sie springt nur zwischen an und aus.', soll: [['Die LED leuchtet auch einmal mit halber Kraft', (b) => b.halb('LED', 2e-3, 9e-3, 0.3)]], lex: ['pwm', 'arduino'],
    tipps: ['analogWrite() macht Helligkeit, indem es den Pin sehr schnell ein- und ausschaltet. Können das alle Pins?', 'Am Arduino steht neben manchen Pins eine kleine Welle ( ~ ).', 'Steck das Kabel auf Pin 9 und ändere die Zahl im Code.'],
    warum: 'Pin 8 kann kein PWM. Dort schaltet analogWrite() bei Werten unter 128 ganz aus und darüber ganz ein. Nur die Pins 3, 5, 6, 9, 10 und 11 können Zwischenstufen.',
    make(x) { const k = kit('unten'); k.gnd(); const LED = k.led(14, 'weiss', x ? 'D8' : 'D9', 150); k.G('a15'); return fertig(k, `
const int LED = ${x ? 8 : 9};

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  for (int i = 0; i <= 255; i++) {
    analogWrite(LED, i);
    delay(8);
  }
  for (int i = 255; i >= 0; i--) {
    analogWrite(LED, i);
    delay(8);
  }
}`, { LED }); } },
  { id: 'nur-gesumme', art: 'code', titel: 'Er summt nur', text: 'Der Schrittmotor sollte sich langsam drehen. Seine Lämpchen blinken, die Achse bleibt stehen.', soll: [['Der Zeiger hat eine Vierteldrehung geschafft', (b) => Math.abs(b.winkel('MOTOR')) > 90]], lex: ['schrittmotor', 'code'],
    tipps: ['Alle vier Spulen bekommen Strom, die Kabel sitzen also. Kommt es auf die Reihenfolge an?', 'Der Motor geht nur weiter, wenn immer die benachbarte Spule als Nächste drankommt. Sieh dir die vier Zahlen bei Stepper an.', 'Die Bibliothek erwartet zuerst die beiden Pins der einen Seite, dann die der anderen: IN1, IN3, IN2, IN4.'],
    warum: 'Die Pins standen in der Reihenfolge 8, 9, 10, 11 im Code. So zog es den Motor einmal vor und gleich wieder zurück. Mit 8, 10, 9, 11 folgt jede Spule auf ihre Nachbarin, und die Schritte gehen alle in dieselbe Richtung.',
    make(x) { const k = kit('unten'); k.gnd(); k.v5(); const MOTOR = k.P('Der Motor hängt am Treiber. IN1 bis IN4 kommen an die Pins 8 bis 11.', 'stepper', {}, [44, 18], 'D8', 'D9', 'D10', 'D11', '-u25', '+u25'); return fertig(k, `
#include <Stepper.h>

Stepper motor(2048, ${x ? '8, 9, 10, 11' : '8, 10, 9, 11'});

void setup() {
  motor.setSpeed(12);
}

void loop() {
  motor.step(64);
}`, { MOTOR }); } },
];
export const raetsel = (id) => RAETSEL.find((r) => r.id === id);

// Die Lösung mit denselben Kennungen wie der Aufbau mit Fehler, dazu was sich unterscheidet
export function loesung(r) {
  const a = r.make(true), b = r.make(false), neu = [], gleich = (x, y) => JSON.stringify([x.a, x.b, x.ends, x.props, x.x, x.y, x.fest]) === JSON.stringify([y.a, y.b, y.ends, y.props, y.x, y.y, y.fest]);
  for (const L of ['parts', 'wires']) b.c[L].forEach((o, i) => { const alt = a.c[L][i]; if (!alt || !gleich(alt, o)) neu.push(o.id); });
  const za = a.c.code.split('\n'), zb = b.c.code.split('\n'), z = za.join('\n') === zb.join('\n') ? 0 : zb.findIndex((l, i) => l !== za[i]) + 1;
  return { ...b, neu, zeile: z };
}
