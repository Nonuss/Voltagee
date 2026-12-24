// Fertige Projekte: Aufbau in sinnvoller Reihenfolge, zu jedem Teil ein Satz, warum es dort sitzt
import { Builder } from '../core/build.js';
import { freeIn } from '../core/edit.js';

export function kit(uno, size = '400') { // uno: 'unten' (digitale Pins am Brett), 'oben' (analoge Pins am Brett) oder keiner
  const b = new Builder(), n = (t) => b.note(t), side = (h) => (/^[f-j]/.test(h) ? 'o' : 'u');
  n('Darauf steckst du alles zusammen. Fünf Löcher nebeneinander sind innen verbunden.').board(size); if (uno) n('Er liefert die 5 V und führt später deinen Code aus.').uno(1, uno === 'unten' ? 23 : -25);
  const near = (h, sg) => { const [x, y] = b.at(h), site = `${b.b.id}/${sg}${side(h)}`, q = freeIn(b.c, site, [x, y]); return q; };
  const P = (why, ...a) => n(why).part(...a), W = (why, ...a) => n(why).wire(...a);
  return { b, P, W, G: (h, why = 'Zurück zum Minuspol, damit der Kreis geschlossen ist.') => W(why, h, near(h, '-'), 'schwarz'), V: (h, why = 'Von hier kommt die Versorgung.') => W(why, near(h, '+'), h, 'rot'),
    gnd: () => (uno === 'unten' ? W('GND kommt auf die blaue Schiene. So erreichst du es überall am Brett.', 'GND', '-u11', 'schwarz') : W('GND kommt auf die blaue Schiene. So erreichst du es überall am Brett.', 'GND2', '-o14', 'schwarz')),
    v5: () => (uno === 'unten' ? W('5 V kommen auf die rote Schiene.', '5V', '+u13', 'rot') : W('5 V kommen auf die rote Schiene.', '5V', '+o13', 'rot')),
    bridge: () => W('Verbindet die obere mit der unteren blauen Schiene.', '-o25', '-u25', 'schwarz'),
    led: (col, color, pin, r = 220, hole) => { P('Der Vorwiderstand begrenzt den Strom, sonst brennt die LED durch.', 'resistor', { r }, `b${col}`, `b${col - 4}`); const l = P('Das lange Bein (Plus) steckt in der Reihe des Widerstands, das kurze daneben.', 'led', { color }, `c${col}`, `c${col + 1}`); if (pin) W(`Pin ${String(pin).replace('D', '')} schaltet diese LED.`, pin, hole || `a${col - 4}`, 'gelb'); return l; } };
}
export const code = (k, s) => { k.b.code(s.trim() + '\n'); return k.b; };

export const GROUPS = [['start', 'Erste Schritte'], ['sensor', 'Tasten und Sensoren'], ['kraft', 'Bewegen und schalten'], ['pur', 'Ohne Arduino']];
export const PROJECTS = [
  { id: 'blinklicht', group: 'start', title: 'Blinklicht', text: 'Das erste Programm für fast alle: Eine LED geht an und aus.', lex: ['led', 'code', 'stromkreis'], tryit: 'Ändere die Zahlen bei delay(). 1000 bedeutet eine Sekunde.', make() {
    const k = kit('unten'); k.gnd(); k.led(14, 'rot', 'D13'); k.G('a15');
    return code(k, `
void setup() {
  pinMode(13, OUTPUT);     // Pin 13 gibt Spannung aus
}

void loop() {
  digitalWrite(13, HIGH);  // 5 V an, LED leuchtet
  delay(500);              // eine halbe Sekunde warten
  digitalWrite(13, LOW);   // 0 V, LED ist aus
  delay(500);
}`); } },
  { id: 'ampel', group: 'start', title: 'Ampel', text: 'Drei LEDs in der richtigen Reihenfolge: Rot, Rot und Gelb, Grün, Gelb.', lex: ['led', 'parallel'], tryit: 'In Österreich blinkt Grün viermal, bevor Gelb kommt. Baust du das in den Code ein?', make() {
    const k = kit('unten'); k.gnd(); k.led(6, 'rot', 'D10'); k.G('a7'); k.led(14, 'gelb', 'D9'); k.G('a15'); k.led(22, 'gruen', 'D8', 150); k.G('a23');
    return code(k, `
const int ROT = 10;
const int GELB = 9;
const int GRUEN = 8;

void setup() {
  pinMode(ROT, OUTPUT);
  pinMode(GELB, OUTPUT);
  pinMode(GRUEN, OUTPUT);
}

void loop() {
  digitalWrite(ROT, HIGH);
  delay(3000);
  digitalWrite(GELB, HIGH);   // Rot und Gelb: gleich geht es los
  delay(1000);
  digitalWrite(ROT, LOW);
  digitalWrite(GELB, LOW);
  digitalWrite(GRUEN, HIGH);
  delay(3000);
  digitalWrite(GRUEN, LOW);
  digitalWrite(GELB, HIGH);
  delay(1000);
  digitalWrite(GELB, LOW);
}`); } },
  { id: 'lauflicht', group: 'start', title: 'Lauflicht', text: 'Fünf LEDs, und ein Lichtpunkt wandert hin und her.', lex: ['liste', 'schleife', 'led'], tryit: 'Ändere die Reihenfolge der Zahlen in der Liste. Das Licht hüpft dann kreuz und quer, ohne dass du sonst etwas anfasst.', make() {
    const k = kit('unten'); k.gnd(); [12, 11, 10, 9, 8].forEach((p, i) => { k.led(5 + 6 * i, 'rot', `D${p}`); k.G(`a${6 + 6 * i}`); });
    return code(k, `
const int LEDS[] = {12, 11, 10, 9, 8};  // eine Liste mit fünf Pins
const int ANZAHL = 5;

void setup() {
  for (int i = 0; i < ANZAHL; i++) {
    pinMode(LEDS[i], OUTPUT);
  }
}

void blitz(int i) {                     // die LED mit der Nummer i
  digitalWrite(LEDS[i], HIGH);
  delay(90);
  digitalWrite(LEDS[i], LOW);
}

void loop() {
  for (int i = 0; i < ANZAHL; i++) {    // 0, 1, 2, 3, 4
    blitz(i);
  }
  for (int i = ANZAHL - 2; i > 0; i--) { // 3, 2, 1
    blitz(i);
  }
}`); } },
  { id: 'rgb', group: 'start', title: 'Farbwechsler', text: 'Eine RGB-LED mischt aus Rot, Grün und Blau fast jede Farbe.', lex: ['pwm', 'led'], tryit: 'Sieh dir Pin 11 am Oszilloskop an, während die Farbe wechselt.', make() {
    const k = kit('unten'); k.gnd(); k.P('Das längste Bein ist die gemeinsame Kathode. Es steckt in Reihe 15.', 'rgb', {}, 'e14'); k.G('a15');
    k.P('Rot braucht weniger Spannung als Grün und Blau, deshalb ein größerer Widerstand.', 'resistor', { r: 220 }, 'd14', 'd10'); k.P('Vorwiderstand für Grün.', 'resistor', { r: 150 }, 'd16', 'd20'); k.P('Vorwiderstand für Blau.', 'resistor', { r: 150 }, 'c17', 'c23');
    k.W('Pin 11 kann PWM und steuert Rot.', 'D11', 'a10', 'rot'); k.W('Pin 10 kann PWM und steuert Grün.', 'D10', 'a20', 'gruen'); k.W('Pin 9 kann PWM und steuert Blau.', 'D9', 'a23', 'blau');
    return code(k, `
const int ROT = 11;
const int GRUEN = 10;
const int BLAU = 9;

void farbe(int r, int g, int b) {
  analogWrite(ROT, r);
  analogWrite(GRUEN, g);
  analogWrite(BLAU, b);
}

void setup() {
  pinMode(ROT, OUTPUT);
  pinMode(GRUEN, OUTPUT);
  pinMode(BLAU, OUTPUT);
}

void loop() {
  for (int i = 0; i < 256; i++) { farbe(255 - i, i, 0); delay(8); }
  for (int i = 0; i < 256; i++) { farbe(0, 255 - i, i); delay(8); }
  for (int i = 0; i < 256; i++) { farbe(i, 0, 255 - i); delay(8); }
}`); } },
  { id: 'melodie', group: 'start', title: 'Melodie', text: 'Ein kleiner Lautsprecher spielt „Alle meine Entchen“.', lex: ['summer', 'frequenz'], tryit: 'Schalte oben den Ton ein. Verdoppelst du eine Frequenz, klingt der Ton eine Oktave höher.', make() {
    const k = kit('unten'); k.gnd(); k.P('Piezo-Scheiben haben keine feste Richtung. Ein Bein bekommt das Signal, das andere GND.', 'piezo', {}, 'e14', 'e16'); k.W('Pin 8 erzeugt die Töne.', 'D8', 'a14', 'gelb'); k.G('a16');
    return code(k, `
const int PIEZO = 8;
// Tonhöhen in Hertz: C D E F G A
int noten[]  = {262, 294, 330, 349, 392, 392, 440, 440, 440, 440, 392};
int laenge[] = {250, 250, 250, 250, 500, 500, 250, 250, 250, 250, 1000};

void setup() {
}

void loop() {
  for (int i = 0; i < 11; i++) {
    tone(PIEZO, noten[i]);
    delay(laenge[i] - 30);
    noTone(PIEZO);          // kurze Pause, damit man die Töne trennt
    delay(30);
  }
  delay(1500);
}`); } },

  { id: 'taster', group: 'sensor', title: 'Licht auf Knopfdruck', text: 'Der Arduino fragt einen Taster ab und schaltet die LED.', lex: ['taster', 'pullup'], tryit: 'Halte den Taster gedrückt. Schau dir in der Stromansicht an, wohin der kleine Strom vom Pull-up fließt.', make() {
    const k = kit('unten'); k.gnd(); k.led(14, 'gruen', 'D9', 150); k.G('a15'); k.P('Er sitzt über dem Graben. Links und rechts sind erst verbunden, wenn du drückst.', 'button', {}, 'f24'); k.W('Pin 2 liest, ob gedrückt ist.', 'D2', 'a24', 'gruen'); k.G('a26', 'Beim Drücken zieht der Taster Pin 2 auf 0 V.');
    return code(k, `
const int LED = 9;
const int TASTER = 2;

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(TASTER, INPUT_PULLUP);  // losgelassen 5 V, gedrückt 0 V
}

void loop() {
  if (digitalRead(TASTER) == LOW) {
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
}`); } },
  { id: 'dimmer', group: 'sensor', title: 'Dimmer', text: 'Mit einem Drehknopf stellst du ein, wie hell die LED leuchtet.', lex: ['poti', 'pwm', 'adc'], tryit: 'Dreh am Potentiometer und öffne dabei den seriellen Monitor und das Oszilloskop.', make() {
    const k = kit('oben'); k.gnd(); k.v5(); k.P('Der Schleifer in der Mitte greift eine Spannung zwischen 0 und 5 V ab.', 'pot', { r: 10000, pos: 0.4 }, 'f20'); k.G('j20', 'Das linke Ende bekommt GND.'); k.V('j24', 'Das rechte Ende bekommt 5 V. So wird es beim Drehen nach rechts heller.'); k.W('A0 misst die Spannung am Schleifer.', 'A0', 'j22', 'blau'); k.led(10, 'weiss', 'D9', 150, 'e6'); k.G('a11'); k.bridge();
    return code(k, `
const int POTI = A0;
const int LED = 9;                // Pin mit PWM

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  int wert = analogRead(POTI);    // 0 bis 1023
  analogWrite(LED, wert / 4);     // 0 bis 255
  Serial.println(wert);
  delay(50);
}`); } },
  { id: 'nachtlicht', group: 'sensor', title: 'Nachtlicht', text: 'Wird es dunkel, geht die LED von selbst an.', lex: ['ldr', 'spannungsteiler', 'adc'], tryit: 'Klick den Lichtsensor an und regle die Helligkeit. Ab welchem Wert schaltet die LED?', make() {
    const k = kit('oben'); k.gnd(); k.v5(); k.P('Je heller es ist, desto kleiner wird sein Widerstand.', 'ldr', { lux: 300 }, 'f20', 'f21'); k.V('j20', 'Ein Bein bekommt 5 V.'); k.P('Zusammen mit dem Sensor entsteht ein Spannungsteiler.', 'resistor', { r: 10000 }, 'g21', 'g25'); k.G('j25'); k.W('A0 misst die Spannung zwischen Sensor und Widerstand.', 'A0', 'j21', 'blau'); k.led(10, 'weiss', 'D9', 150, 'e6'); k.G('a11'); k.bridge();
    return code(k, `
const int LICHT = A0;
const int LED = 9;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  int licht = analogRead(LICHT);  // hell: großer Wert
  Serial.println(licht);
  if (licht < 400) {
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
  delay(100);
}`); } },
  { id: 'thermometer', group: 'sensor', title: 'Thermometer', text: 'Ein Sensor misst die Temperatur, ein Display zeigt sie an.', lex: ['tmp36', 'i2c', 'adc'], tryit: 'Klick den Temperatursensor an und erwärme ihn mit dem Regler.', make() {
    const k = kit('unten'); k.gnd(); k.v5(); k.P('Das Display braucht nur vier Leitungen: GND, 5 V, SDA und SCL.', 'lcd', {}, 'e3'); k.G('a3'); k.V('a4'); k.W('SDA überträgt die Daten. Am Uno ist das A4.', 'A4', 'a5', 'blau'); k.W('SCL gibt den Takt vor. Am Uno ist das A5.', 'A5', 'a6', 'gelb');
    k.P('Er liefert 0,5 V bei 0 Grad und 10 mV mehr je Grad.', 'tmp36', { temp: 22 }, 'b22'); k.V('a22'); k.W('A0 misst die Spannung am mittleren Bein.', 'A0', 'a23', 'gruen'); k.G('a24');
    return code(k, `
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);  // Adresse, Zeichen, Zeilen
const int SENSOR = A0;

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.print("Temperatur");
}

void loop() {
  float volt = analogRead(SENSOR) * 5.0 / 1023.0;
  float grad = (volt - 0.5) * 100;   // 10 mV je Grad
  lcd.setCursor(0, 1);
  lcd.print(grad, 1);
  lcd.print(" Grad C  ");
  delay(500);
}`); } },
  { id: 'einparkhilfe', group: 'sensor', title: 'Einparkhilfe', text: 'Ultraschall misst den Abstand. Je näher, desto schneller piept es.', lex: ['ultraschall', 'summer'], tryit: 'Schalte den Ton ein und schieb das Hindernis mit dem Regler am Sensor näher.', make() {
    const k = kit('unten'); k.gnd(); k.v5(); k.P('Er sendet einen Ton, den man nicht hört, und wartet auf das Echo.', 'sonar', { dist: 60 }, 'e8'); k.V('a8'); k.W('Pin 7 löst die Messung aus.', 'D7', 'a9', 'gelb'); k.W('Pin 6 misst, wie lange das Echo braucht.', 'D6', 'a10', 'gruen'); k.G('a11'); k.P('Ein aktiver Summer piept, sobald er Spannung bekommt.', 'buzzer', {}, 'e23', 'e26'); k.W('Pin 5 schaltet den Summer.', 'D5', 'a23', 'orange'); k.G('a26');
    return code(k, `
const int TRIG = 7;
const int ECHO = 6;
const int SUMMER = 5;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(SUMMER, OUTPUT);
  Serial.begin(9600);
}

float abstandMessen() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long dauer = pulseIn(ECHO, HIGH, 30000);
  return dauer * 0.0343 / 2;      // Schall: 343 m/s, hin und zurück
}

void loop() {
  float cm = abstandMessen();
  Serial.println(cm);
  if (cm > 0 && cm < 100) {
    digitalWrite(SUMMER, HIGH);
    delay(60);
    digitalWrite(SUMMER, LOW);
    delay(cm * 8);                // nah: kurze Pause
  } else {
    delay(200);
  }
}`); } },
  { id: 'reaktion', group: 'sensor', title: 'Reaktionstest', text: 'Die LED geht irgendwann an. Wie schnell drückst du?', lex: ['taster', 'code'], tryit: 'Öffne den seriellen Monitor, dort steht deine Zeit in Millisekunden.', make() {
    const k = kit('unten'); k.gnd(); k.led(14, 'rot', 'D9'); k.G('a15'); k.P('Damit reagierst du, sobald die LED leuchtet.', 'button', {}, 'f24'); k.W('Pin 2 liest den Taster.', 'D2', 'a24', 'gruen'); k.G('a26');
    return code(k, `
const int LED = 9;
const int TASTER = 2;

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(TASTER, INPUT_PULLUP);
  Serial.begin(9600);
  randomSeed(analogRead(A0));      // offener Pin: zufälliger Start
}

void loop() {
  Serial.println("Achtung ...");
  delay(random(1500, 5000));
  digitalWrite(LED, HIGH);
  unsigned long start = millis();
  while (digitalRead(TASTER) == HIGH) {
    // warten, bis gedrückt wird
  }
  unsigned long zeit = millis() - start;
  digitalWrite(LED, LOW);
  if (zeit < 5) {
    Serial.println("Zu frueh!");
  } else {
    Serial.print(zeit);
    Serial.println(" ms");
  }
  delay(1500);
}`); } },
  { id: 'bestzeit', group: 'sensor', title: 'Bestzeit, die bleibt', text: 'Der Reaktionstest mit Display. Deine Bestzeit überlebt sogar das Ausstecken.', lex: ['eeprom', 'taster', 'i2c'], tryit: 'Spiel eine Runde und drück dann beim Code auf „Neu starten“. Der Arduino fängt von vorne an, deine Bestzeit steht trotzdem noch da.', make() {
    const k = kit('unten'); k.gnd(); k.v5(); k.P('Zeigt, was zu tun ist, und darunter deine Bestzeit.', 'lcd', {}, 'e3'); k.G('a3'); k.V('a4'); k.W('SDA überträgt die Daten. Am Uno ist das A4.', 'A4', 'a5', 'blau'); k.W('SCL gibt den Takt vor. Am Uno ist das A5.', 'A5', 'a6', 'gelb');
    k.led(21, 'gruen', 'D9', 150); k.G('a22'); k.P('Damit reagierst du, sobald die LED leuchtet.', 'button', {}, 'f25'); k.W('Pin 2 liest den Taster.', 'D2', 'a25', 'gruen'); k.G('a27');
    return code(k, `
#include <EEPROM.h>
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const int LED = 9;
const int TASTER = 2;

byte pokal[8] = {       // ein eigenes Zeichen, 5 mal 8 Punkte
  B11111,
  B11111,
  B11111,
  B01110,
  B00100,
  B00100,
  B01110,
  B00000
};
unsigned int bestzeit;

void zeigeBestzeit() {
  lcd.setCursor(0, 1);
  lcd.write(byte(0));   // der Pokal
  if (bestzeit == 65535) {
    lcd.print(" noch keine   ");
  } else {
    lcd.print(" ");
    lcd.print(bestzeit);
    lcd.print(" ms       ");
  }
}

void oben(const char* text) {
  lcd.setCursor(0, 0);
  lcd.print("                ");
  lcd.setCursor(0, 0);
  lcd.print(text);
}

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(TASTER, INPUT_PULLUP);
  lcd.init();
  lcd.backlight();
  lcd.createChar(0, pokal);
  randomSeed(analogRead(A0));   // offener Pin: zufälliger Start
  EEPROM.get(0, bestzeit);      // ein neuer Speicher liefert 65535
  zeigeBestzeit();
}

void loop() {
  oben("Warte auf Licht");
  while (digitalRead(TASTER) == LOW) {
    // erst loslassen
  }
  delay(random(1500, 4000));
  if (digitalRead(TASTER) == LOW) {
    oben("Zu frueh!");
    delay(1500);
    return;                     // diese Runde zählt nicht
  }
  digitalWrite(LED, HIGH);
  unsigned long start = millis();
  while (digitalRead(TASTER) == HIGH) {
    // warten, bis gedrückt wird
  }
  unsigned int zeit = millis() - start;
  digitalWrite(LED, LOW);
  oben("Zeit: ");
  lcd.print(zeit);
  lcd.print(" ms");
  if (zeit < bestzeit) {
    bestzeit = zeit;
    EEPROM.put(0, bestzeit);    // bleibt ohne Strom erhalten
    zeigeBestzeit();
  }
  delay(2000);
}`); } },
  { id: 'eieruhr', group: 'sensor', title: 'Eieruhr', text: 'Am Knopf stellst du die Zeit ein, ein Druck startet sie, am Ende piept es.', lex: ['zeit', 'poti', 'summer'], tryit: 'Dreh den Knopf ganz zurück und starte: Zehn Sekunden sind schnell um. Drück während des Laufens noch einmal, dann bricht die Uhr ab.', make() {
    const k = kit('unten'); k.gnd(); k.v5(); k.P('Zeigt die Zeit, die noch bleibt.', 'lcd', {}, 'e3'); k.G('a3'); k.V('a4'); k.W('SDA überträgt die Daten. Am Uno ist das A4.', 'A4', 'a5', 'blau'); k.W('SCL gibt den Takt vor. Am Uno ist das A5.', 'A5', 'a6', 'gelb');
    k.P('Damit stellst du die Zeit ein.', 'pot', { r: 10000, pos: 0.3 }, 'b10'); k.G('a10'); k.W('A0 misst, wie weit du gedreht hast.', 'A0', 'a12', 'blau'); k.V('a14'); k.P('Ein aktiver Summer piept, sobald er Spannung bekommt.', 'buzzer', {}, 'c19', 'c22'); k.W('Pin 5 schaltet den Summer.', 'D5', 'a19', 'orange'); k.G('a22'); k.P('Startet die Uhr und bricht sie wieder ab.', 'button', {}, 'f26'); k.W('Pin 2 liest den Taster.', 'D2', 'a26', 'gruen'); k.G('a28');
    return code(k, `
#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);
const int KNOPF = A0;
const int TASTER = 2;
const int SUMMER = 5;

bool laeuft = false;
bool vorher = false;            // war der Taster schon gedrückt?
unsigned long ende = 0;

void zeige(long sekunden) {
  int rest = sekunden % 60;
  lcd.setCursor(0, 1);
  lcd.print(sekunden / 60);
  lcd.print(":");
  if (rest < 10) {
    lcd.print("0");
  }
  lcd.print(rest);
  lcd.print("   ");
}

void setup() {
  pinMode(TASTER, INPUT_PULLUP);
  pinMode(SUMMER, OUTPUT);
  lcd.init();
  lcd.backlight();
  lcd.print("Eieruhr");
}

void loop() {
  bool jetzt = digitalRead(TASTER) == LOW;
  bool neu = jetzt && !vorher;  // nur der Moment des Drückens
  vorher = jetzt;

  if (laeuft) {
    long bleibt = ende - millis();
    if (neu) {
      laeuft = false;
    } else if (bleibt <= 0) {
      laeuft = false;
      zeige(0);
      for (int i = 0; i < 6; i++) {
        digitalWrite(SUMMER, HIGH);
        delay(150);
        digitalWrite(SUMMER, LOW);
        delay(150);
      }
    } else {
      zeige((bleibt + 999) / 1000);
    }
  } else {
    long sekunden = map(analogRead(KNOPF), 0, 1023, 1, 60) * 10;
    zeige(sekunden);
    if (neu) {
      ende = millis() + sekunden * 1000;
      laeuft = true;
    }
  }
  delay(30);                    // überbrückt auch das Prellen
}`); } },
  { id: 'wuerfel', group: 'sensor', title: 'Würfel', text: 'Ein Druck auf den Taster, und die Anzeige würfelt eine Zahl.', lex: ['siebensegment', 'taster'], tryit: 'Zähl mit: Kommt jede Zahl gleich oft vor?', make() {
    const k = kit('unten'); k.gnd(); k.P('Sieben LEDs in Balkenform. Die mittleren Beine sind die gemeinsame Kathode.', 'seg7', {}, 'g13'); k.G('a15', 'Die gemeinsame Kathode gehört an GND.');
    const R = (a, z, t) => k.P(`Vorwiderstand für ${t}.`, 'resistor', { r: 330 }, a, z); R('b13', 'b9', 'Balken E'); R('a14', 'a10', 'Balken D'); R('b16', 'b20', 'Balken C'); R('h13', 'h9', 'Balken G'); R('i14', 'i10', 'Balken F'); R('h16', 'h20', 'Balken A'); R('i17', 'i21', 'Balken B');
    const Q = (p, h, t, f) => k.W(`Pin ${p.slice(1)} schaltet Balken ${t}.`, p, h, f); Q('D6', 'a9', 'E', 'weiss'); Q('D5', 'b10', 'D', 'blau'); Q('D4', 'a20', 'C', 'gruen'); Q('D8', 'j9', 'G', 'orange'); Q('D7', 'j10', 'F', 'violett'); Q('D2', 'j20', 'A', 'rot'); Q('D3', 'j21', 'B', 'gelb');
    k.P('Damit wird gewürfelt.', 'button', {}, 'f26'); k.W('Pin 12 liest den Taster.', 'D12', 'a26', 'gruen'); k.G('a28');
    return code(k, `
const int BALKEN[] = {2, 3, 4, 5, 6, 7, 8};   // A B C D E F G
const int TASTER = 12;
// Bit 0 ist Balken A, Bit 6 ist Balken G
const byte ZIFFER[] = {0b0111111, 0b0000110, 0b1011011, 0b1001111,
                       0b1100110, 0b1101101, 0b1111101};

void zeige(int zahl) {
  for (int i = 0; i < 7; i++) {
    digitalWrite(BALKEN[i], bitRead(ZIFFER[zahl], i));
  }
}

void setup() {
  for (int i = 0; i < 7; i++) pinMode(BALKEN[i], OUTPUT);
  pinMode(TASTER, INPUT_PULLUP);
  randomSeed(analogRead(A0));
  zeige(random(1, 7));
}

void loop() {
  if (digitalRead(TASTER) == LOW) {
    for (int i = 0; i < 12; i++) {   // rollen lassen
      zeige(random(1, 7));
      delay(40 + i * 12);
    }
  }
}`); } },

  { id: 'ganglicht', group: 'sensor', title: 'Licht, wenn jemand kommt', text: 'Ein Bewegungsmelder bemerkt Menschen und schaltet das Licht für ein paar Sekunden ein.', lex: ['bewegungsmelder', 'digital', 'led'], tryit: 'Klick den Bewegungsmelder an und schalte „Jemand bewegt sich“ kurz ein. Wie lange bleibt das Licht danach an?', make() {
    const k = kit('unten'); k.gnd(); k.v5(); k.P('Er sieht die Wärme von Menschen und Tieren. VCC an 5 V, GND an GND, der Ausgang an Pin 2.', 'pir', {}, [36, 6], '+u25', 'D2', '-u25'); k.led(14, 'weiss', 'D9', 150); k.G('a15');
    return code(k, `
const int MELDER = 2;
const int LICHT = 9;

void setup() {
  pinMode(MELDER, INPUT);
  pinMode(LICHT, OUTPUT);
}

void loop() {
  if (digitalRead(MELDER) == HIGH) {   // Bewegung erkannt
    digitalWrite(LICHT, HIGH);
    delay(5000);                       // fünf Sekunden Licht
  } else {
    digitalWrite(LICHT, LOW);
  }
}`); } },
  { id: 'fensterwaechter', group: 'sensor', title: 'Fensterwächter', text: 'Ein Magnet am Fenster hält den Kontakt geschlossen. Geht es auf, piept es.', lex: ['reed', 'pullup', 'summer'], tryit: 'Klick den Reedkontakt an und nimm den Magneten weg. Schaffst du es, dass der Summer erst nach zehn Sekunden piept?', make() {
    const k = kit('unten'); k.gnd(); k.P('Zwei dünne Metallzungen im Glas. Der Magnet am Fenster zieht sie zusammen.', 'reed', { magnet: true }, 'c5', 'c11'); k.W('Pin 2 liest, ob der Kontakt geschlossen ist.', 'D2', 'a5', 'gruen'); k.G('a11', 'Geschlossen zieht der Kontakt Pin 2 auf 0 V.'); k.P('Ein aktiver Summer piept, sobald er Spannung bekommt.', 'buzzer', {}, 'e20', 'e23'); k.W('Pin 8 schaltet den Summer.', 'D8', 'a20', 'orange'); k.G('a23');
    return code(k, `
const int FENSTER = 2;
const int SUMMER = 8;

void setup() {
  pinMode(FENSTER, INPUT_PULLUP);   // zu: 0 V, offen: 5 V
  pinMode(SUMMER, OUTPUT);
}

void loop() {
  if (digitalRead(FENSTER) == HIGH) {
    digitalWrite(SUMMER, HIGH);     // Fenster ist offen
    delay(200);
    digitalWrite(SUMMER, LOW);
    delay(200);
  }
}`); } },
  { id: 'servo', group: 'kraft', title: 'Servo mit Drehknopf', text: 'Der Servo fährt genau auf den Winkel, den du am Knopf einstellst.', lex: ['servo', 'poti'], tryit: 'Am Oszilloskop siehst du: Der Winkel steckt in der Länge des Impulses, 0,5 bis 2,4 Millisekunden.', make() {
    const k = kit('oben'); k.gnd(); k.v5(); k.P('Der Schleifer gibt eine Spannung zwischen 0 und 5 V vor.', 'pot', { r: 10000, pos: 0.5 }, 'f16'); k.G('j16'); k.V('j20'); k.W('A0 misst die Stellung.', 'A0', 'j18', 'blau'); k.P('Braun an GND, Rot an 5 V, Orange an Pin 9 für das Signal.', 'servo', {}, [38, -14], '-o24', '+o24', 'D9');
    return code(k, `
#include <Servo.h>

Servo servo;
const int POTI = A0;

void setup() {
  servo.attach(9);
}

void loop() {
  int wert = analogRead(POTI);                 // 0 bis 1023
  int winkel = map(wert, 0, 1023, 0, 180);     // 0 bis 180 Grad
  servo.write(winkel);
  delay(20);
}`); } },
  { id: 'motor', group: 'kraft', title: 'Motor sanft anfahren', text: 'Ein MOSFET schaltet den Motor, PWM regelt die Drehzahl.', lex: ['mosfet', 'motor', 'selbstinduktion', 'pwm'], tryit: 'Nimm die Diode heraus und lies, was der Helfer dazu sagt.', make() {
    const k = kit('unten'); k.gnd(); k.v5(); k.P('Ein elektrischer Schalter. Spannung am Gate lässt Strom vom Drain zur Source.', 'mosfet', {}, 'c17'); k.G('a19', 'Source gehört an GND.'); k.P('Er bremst den kurzen Stromstoß beim Umladen des Gates.', 'resistor', { r: 220 }, 'b17', 'b13'); k.W('Pin 9 steuert das Gate mit PWM.', 'D9', 'a13', 'gelb');
    k.P('Freilaufdiode: Beim Abschalten fließt der Spulenstrom hier im Kreis weiter. Der Ring zeigt zu Plus.', 'diode', { model: '1N4007' }, 'b18', 'b24'); k.V('a24', 'Plus für Motor und Diode.'); k.P('Der Motor liegt zwischen Plus und dem Drain.', 'motor', {}, [38, 4], 'd24', 'a18');
    return code(k, `
const int MOTOR = 9;

void setup() {
  pinMode(MOTOR, OUTPUT);
}

void loop() {
  for (int i = 0; i <= 255; i++) {   // immer schneller
    analogWrite(MOTOR, i);
    delay(12);
  }
  delay(1500);
  for (int i = 255; i >= 0; i--) {   // und wieder langsamer
    analogWrite(MOTOR, i);
    delay(12);
  }
  delay(1000);
}`); } },
  { id: 'relais', group: 'kraft', title: 'Zwei Stromkreise mit Relais', text: 'Der Arduino schaltet eine Lampe, die an einer eigenen Batterie hängt.', lex: ['relais', 'transistor', 'selbstinduktion'], tryit: 'In der Stromansicht siehst du zwei getrennte Kreise. Kein Strom wechselt hinüber.', make() {
    const k = kit('unten'); k.gnd(); k.v5(); k.P('Er verstärkt den kleinen Strom vom Pin, damit die Relaisspule genug bekommt.', 'npn', { model: 'PN2222A' }, 'c9'); k.G('a9', 'Der Emitter gehört an GND.'); k.P('Der Basiswiderstand begrenzt den Strom aus dem Pin auf rund 4 mA.', 'resistor', { r: 1000 }, 'b10', 'b6'); k.W('Pin 7 schaltet den Transistor.', 'D7', 'a6', 'gelb');
    k.P('Links die Spule, rechts der Schalter. Beide Seiten sind getrennt.', 'relay', {}, 'e16'); k.V('a16', 'Ein Ende der Spule bekommt 5 V.'); k.W('Das andere Ende der Spule geht zum Kollektor.', 'a11', 'a17', 'orange'); k.P('Freilaufdiode für die Spule. Der Ring zeigt zu Plus.', 'diode', { model: '1N4007' }, 'b17', 'b23'); k.V('a23', 'Plus für die Diode.');
    k.P('Eigene Batterie für die Lampe. Plus geht an den gemeinsamen Kontakt COM.', 'battery', { v: 6, ri: 0.6 }, [40, 16], 'c18', [35, 8]); k.P('Die Lampe hängt am Schließer NO.', 'lamp', { v: 6, i: 0.1 }, [38, -4], 'c19', [35, 8]);
    return code(k, `
const int RELAIS = 7;

void setup() {
  pinMode(RELAIS, OUTPUT);
}

void loop() {
  digitalWrite(RELAIS, HIGH);  // Relais zieht an, Lampe an
  delay(1500);
  digitalWrite(RELAIS, LOW);   // Feder öffnet den Kontakt
  delay(1500);
}`); } },

  { id: 'motorrichtung', group: 'kraft', title: 'Motor vor und zurück', text: 'Der Motortreiber L293D dreht den Strom um. Der Motor läuft einmal so herum und einmal andersherum.', lex: ['hbruecke', 'motor', 'pwm'], tryit: 'Sieh dir in der Stromansicht an, wie der Strom durch den Motor die Richtung wechselt.', make() {
    const k = kit('unten'); k.gnd(); k.v5(); k.P('Er sitzt über dem Graben, die Kerbe zeigt nach links. Jeder Ausgang kann an Plus oder an GND liegen.', 'l293d', {}, 'f10'); k.W('Die Logik im Chip braucht 5 V.', '+u20', 'j10', 'rot'); k.V('a17', 'Auch der Strom für den Motor kommt hier von den 5 V.'); k.G('a13', 'Alle vier GND-Beine sind innen verbunden, eines genügt.');
    k.W('Pin 9 kann PWM und bestimmt das Tempo.', 'D9', 'a10', 'gelb'); k.W('Pin 8 auf HIGH heißt vorwärts.', 'D8', 'a11', 'gruen'); k.W('Pin 7 auf HIGH heißt rückwärts.', 'D7', 'a16', 'blau'); k.P('Der Motor hängt zwischen zwei Ausgängen, nicht an GND.', 'motor', {}, [37, 2], 'c12', 'c15');
    return code(k, `
const int TEMPO = 9;
const int VOR = 8;
const int ZURUECK = 7;

// tempo von -255 (zurück) über 0 (aus) bis 255 (vor)
void motor(int tempo) {
  digitalWrite(VOR, tempo > 0);
  digitalWrite(ZURUECK, tempo < 0);
  analogWrite(TEMPO, abs(tempo));
}

void setup() {
  pinMode(TEMPO, OUTPUT);
  pinMode(VOR, OUTPUT);
  pinMode(ZURUECK, OUTPUT);
}

void loop() {
  motor(255);
  delay(2000);
  motor(0);
  delay(1000);
  motor(-180);     // langsamer zurück
  delay(2000);
  motor(0);
  delay(1000);
}`); } },
  { id: 'sekundenzeiger', group: 'kraft', title: 'Sekundenzeiger', text: 'Ein Schrittmotor dreht einen Zeiger in genau einer Minute einmal herum.', lex: ['schrittmotor', 'magnetfeld', 'code'], tryit: 'Teil durch 3600 statt durch 60, dann hast du einen Minutenzeiger. Und sieh dir die vier LEDs am Treiber an.', make() {
    const k = kit('unten'); k.gnd(); k.v5(); k.P('Der Motor hängt schon am Treiber. Dessen Minus kommt an GND, Plus an 5 V, und IN1 bis IN4 kommen an die Pins 8 bis 11.', 'stepper', {}, [44, 18], 'D8', 'D9', 'D10', 'D11', '-u25', '+u25');
    return code(k, `
#include <Stepper.h>

const int SCHRITTE = 2048;               // für eine ganze Umdrehung

// Reihenfolge der Pins: IN1, IN3, IN2, IN4
Stepper motor(SCHRITTE, 8, 10, 9, 11);
long gemacht = 0;

void setup() {
  motor.setSpeed(10);                    // Umdrehungen je Minute
}

void loop() {
  long sekunden = millis() / 1000;
  long soll = sekunden * SCHRITTE / 60;  // so weit gehört der Zeiger
  motor.step(gemacht - soll);            // minus heißt im Uhrzeigersinn
  gemacht = soll;
}`); } },
  { id: 'joystickservo', group: 'kraft', title: 'Servo mit Joystick', text: 'Du kippst den Joystick, der Servo fährt mit. So steuert man Roboterarme.', lex: ['joystick', 'servo', 'adc'], tryit: 'Zieh am Joystick und lass los. Bau dann eine Zeile ein, die den Servo beim Loslassen stehen lässt, statt in die Mitte zurückzufahren.', make() {
    const k = kit('oben'); k.gnd(); k.v5(); k.P('Zwei Potentiometer und ein Taster in einem. Hier brauchst du nur die Richtung links und rechts, sie geht an A0.', 'joystick', {}, [37, 4], '-o21', '+o21', 'A0'); k.P('Braun an GND, Rot an 5 V, Orange an Pin 9 für das Signal.', 'servo', {}, [38, -14], '-o24', '+o24', 'D9');
    return code(k, `
#include <Servo.h>

const int JOYSTICK = A0;
Servo servo;

void setup() {
  servo.attach(9);
}

void loop() {
  int wert = analogRead(JOYSTICK);              // 0 bis 1023
  int winkel = map(wert, 0, 1023, 0, 180);
  servo.write(winkel);
  delay(20);
}`); } },
  { id: 'erster-stromkreis', group: 'pur', title: 'Der erste Stromkreis', text: 'Batterie, Taster, Widerstand, LED. Mehr braucht es nicht.', lex: ['stromkreis', 'ohm', 'led'], tryit: 'Drück den Taster und schalte auf „Strom“. Dann tausche den Widerstand gegen 1 kΩ.', make() {
    const k = kit(); k.P('Rot kommt auf die rote Schiene, Schwarz auf die blaue.', 'battery', { v: 9, ri: 1.7 }, [-11, 14], '+u1', '-u1'); k.P('Er unterbricht den Stromkreis, bis du drückst.', 'button', {}, 'f7'); k.V('a7', 'Vom Pluspol zum Taster.'); k.P('9 V minus 2 V an der LED, geteilt durch 470 Ω: rund 15 mA.', 'resistor', { r: 470 }, 'b9', 'b14'); k.P('Das lange Bein (Plus) steckt beim Widerstand.', 'led', { color: 'rot' }, 'c14', 'c15'); k.G('a15'); return k.b; } },
  { id: 'reihe-parallel', group: 'pur', title: 'Reihe und parallel', text: 'Vier gleiche Lampen, zwei gleiche Batterien. Warum leuchten zwei heller?', lex: ['reihe', 'parallel'], tryit: 'Lösch oben eine Lampe, dann unten. Was passiert mit der zweiten?', make() {
    const b = new Builder(), B = { v: 6, ri: 0.6 }, L = { v: 6, i: 0.1 }, n = (t) => b.note(t);
    n('Erste Batterie für die Reihenschaltung.').part('battery', B, [-4, 6], [4, 0], [4, 5]); n('Die erste Lampe hängt am Pluspol.').part('lamp', L, [8, -7], [4, 0], [12, 0]); n('Die zweite Lampe folgt direkt dahinter. Beide teilen sich die 6 V.').part('lamp', L, [16, -7], [12, 0], [20, 0]); n('Zurück zum Minuspol.').wire([20, 0], [20, 5], 'schwarz'); n('Der Kreis ist geschlossen.').wire([20, 5], [4, 5], 'schwarz');
    n('Zweite Batterie für die Parallelschaltung.').part('battery', B, [-4, 32], [4, 26], [4, 31]); n('Diese Lampe bekommt die vollen 6 V.').part('lamp', L, [10, 19], [8, 26], [12, 31]); n('Diese auch, sie liegt daneben.').part('lamp', L, [18, 19], [16, 26], [20, 31]); n('Plus zur ersten Lampe.').wire([4, 26], [8, 26], 'rot'); n('Plus zur zweiten Lampe.').wire([8, 26], [16, 26], 'rot'); n('Minus von der ersten Lampe.').wire([12, 31], [4, 31], 'schwarz'); n('Minus von der zweiten Lampe.').wire([20, 31], [12, 31], 'schwarz'); return b; } },
  { id: 'spannungsteiler', group: 'pur', title: 'Spannung teilen und messen', text: 'Zwei Widerstände teilen 9 V auf. Das Multimeter zeigt, wie.', lex: ['spannungsteiler', 'multimeter'], tryit: 'Ändere einen der Widerstände und rechne die Spannung vorher aus.', make() {
    const k = kit(); k.P('Rot kommt auf die rote Schiene, Schwarz auf die blaue.', 'battery', { v: 9, ri: 1.7 }, [-11, 14], '+u1', '-u1'); k.V('a8'); k.P('Der obere Widerstand.', 'resistor', { r: 1000 }, 'c8', 'c13'); k.P('Der untere Widerstand. An ihm fällt doppelt so viel Spannung ab.', 'resistor', { r: 2200 }, 'b13', 'b18'); k.G('a18'); k.P('Rot an die Mitte, Schwarz an GND. Spannung misst man immer zwischen zwei Punkten.', 'meter', { mode: 'V' }, [37, 2], 'a13', 'd18'); return k.b; } },
  { id: 'nachleuchten', group: 'pur', title: 'Nachleuchten', text: 'Ein Kondensator speichert Ladung und lässt die LED langsam ausgehen.', lex: ['kondensator', 'rc'], tryit: 'Leg den Schalter um und beobachte den Elko in der Stromansicht.', make() {
    const k = kit(); k.P('Rot kommt auf die rote Schiene, Schwarz auf die blaue.', 'battery', { v: 9, ri: 1.7 }, [-11, 14], '+u1', '-u1'); k.P('Links ist er mit Plus verbunden. In der rechten Stellung ist der Kondensator auf sich gestellt.', 'slide', { on: false }, 'c5'); k.V('a5'); k.P('Er begrenzt den Strom, mit dem sich der Elko lädt.', 'resistor', { r: 470 }, 'b6', 'b11'); k.P('Er speichert Ladung. Das lange Bein gehört zu Plus.', 'elko', { c: 1000e-6, vmax: 16 }, 'd11', 'd12'); k.G('a12'); k.P('Je größer er ist, desto länger leuchtet es nach.', 'resistor', { r: 680 }, 'c11', 'c18'); k.P('Sie leuchtet, solange der Elko genug Spannung hat.', 'led', { color: 'gelb' }, 'd18', 'd19'); k.G('a19'); return k.b; } },
  { id: 'daemmerung', group: 'pur', title: 'Dämmerungsschalter', text: 'Ein Transistor schaltet das Licht im Dunkeln ein, ganz ohne Programm.', lex: ['transistor', 'ldr', 'spannungsteiler'], tryit: 'Verdunkle den Lichtsensor mit dem Regler. Beobachte die Spannung an der Basis.', make() {
    const k = kit(); k.P('6 V aus vier AA-Batterien.', 'battery', { v: 6, ri: 0.6 }, [-11, 14], '+u1', '-u1'); k.P('Er lässt einen kleinen Strom zur Basis.', 'resistor', { r: 47000 }, 'b4', 'b9'); k.V('a4'); k.P('Im Hellen leitet er gut und nimmt der Basis die Spannung weg.', 'ldr', { lux: 500 }, 'd9', 'd10'); k.G('a10');
    k.P('Kollektor, Basis, Emitter von links nach rechts.', 'npn', { model: 'BC547' }, 'c17'); k.W('Die Basis sitzt in der Mitte.', 'a9', 'a18', 'gruen'); k.G('a19', 'Der Emitter gehört an GND.'); k.P('Sie hängt am Kollektor und leuchtet, wenn der Transistor leitet.', 'led', { color: 'weiss' }, 'd22', 'd23'); k.W('Von der LED zum Kollektor.', 'a23', 'a17', 'gelb'); k.P('Vorwiderstand der LED.', 'resistor', { r: 220 }, 'b22', 'b27'); k.V('a27'); return k.b; } },
  { id: 'blinker-555', group: 'pur', title: 'Blinker mit NE555', text: 'Ein Chip aus dem Jahr 1972 blinkt ohne eine Zeile Code.', lex: ['timer555', 'rc', 'kondensator'], tryit: 'Mit einem größeren Elko blinkt es langsamer. Sieh dir an, wie er sich lädt und entlädt.', make() {
    const k = kit(); k.P('Rot kommt auf die rote Schiene, Schwarz auf die blaue.', 'battery', { v: 9, ri: 1.7 }, [-11, 14], '+u1', '-u1'); k.W('Plus auch auf die obere Schiene.', '+u2', '+o2', 'rot'); k.P('Die Kerbe zeigt nach links. Links unten ist Pin 1.', 'ne555', {}, 'f10'); k.G('a10', 'Pin 1 ist GND.'); k.V('j10', 'Pin 8 bekommt Plus.'); k.W('Pin 4 (Reset) bleibt auf Plus, sonst steht der Takt still.', 'i10', 'b13', 'rot');
    k.P('Über ihn lädt sich der Elko.', 'resistor', { r: 10000 }, 'h10', 'h11'); k.P('Über ihn lädt und entlädt sich der Elko.', 'resistor', { r: 47000 }, 'i11', 'i12'); k.W('Pin 2 und Pin 6 beobachten die Spannung am Elko.', 'g12', 'b11', 'gruen'); k.P('Der Taktgeber. Das kurze Bein gehört an GND.', 'elko', { c: 10e-6, vmax: 25 }, 'c11', 'c10'); k.P('Vorwiderstand der LED.', 'resistor', { r: 470 }, 'c12', 'c19'); k.P('Pin 3 schaltet sie ein und aus.', 'led', { color: 'rot' }, 'd19', 'd20'); k.G('a20'); return k.b; } },
  { id: 'transformator', group: 'pur', title: 'Transformator', text: 'Zwei Spulen, kein Kabel dazwischen. Trotzdem leuchtet die Lampe.', lex: ['transformator', 'induktion', 'wechselspannung'], tryit: 'Tausch die Wechselspannung gegen eine Batterie. Warum bleibt es dunkel?', make() {
    const b = new Builder(), n = (t) => b.note(t); n('Sie wechselt fünfzigmal in der Sekunde die Richtung hin und zurück.').part('ac', { amp: 10, freq: 50 }, [-12, 0], [-3, 6], [-3, 10]); n('Links doppelt so viele Windungen wie rechts, also halbe Spannung.').part('trafo', { ratio: 0.5 }, [4, 6]); n('Zur ersten Spule.').wire([-3, 6], [4, 6], 'rot'); n('Und zurück.').wire([-3, 10], [4, 10], 'schwarz'); n('Sie bekommt rund 3,1 V. Ein wenig Spannung geht im Draht der Spulen verloren.').part('lamp', { v: 3.5, i: 0.2 }, [17, -2], [15, 6], [15, 10]); n('Von der zweiten Spule zur Lampe.').wire([10, 6], [15, 6], 'gelb'); n('Und zurück.').wire([10, 10], [15, 10], 'blau'); return b; } },
  { id: 'gleichrichter', group: 'pur', title: 'Aus Wechsel wird Gleich', text: 'Vier Dioden drehen jede Halbwelle in dieselbe Richtung, der Elko glättet.', lex: ['diode', 'wechselspannung', 'kondensator'], tryit: 'Stell die Zeit auf Zeitlupe. Es leiten immer genau zwei Dioden.', make() {
    const k = kit(); k.P('Diese Spannung wechselt ständig die Richtung.', 'ac', { amp: 9, freq: 50 }, [-13, 4], 'e5', 'e15'); const D = (a, z, t) => k.P(t, 'diode', { model: '1N4007' }, a, z); D('c5', 'c10', 'Lässt die positive Halbwelle zu Plus durch.'); D('d15', 'd10', 'Lässt die negative Halbwelle zu Plus durch.'); D('b1', 'b5', 'Holt den Strom vom Minuspol zurück.'); D('b20', 'b15', 'Holt den Strom in der anderen Halbwelle zurück.');
    k.W('Plus sammelt sich hier.', 'a10', '+u9', 'rot'); k.G('a1', 'Minus auf die blaue Schiene.'); k.G('a20', 'Minus auf die blaue Schiene.'); k.P('Er füllt die Lücken zwischen den Halbwellen.', 'elko', { c: 470e-6, vmax: 25 }, 'c23', 'c24'); k.V('a23'); k.G('a24'); k.P('Vorwiderstand der LED.', 'resistor', { r: 470 }, 'b30', 'b26'); k.V('a30'); k.P('Sie leuchtet jetzt gleichmäßig.', 'led', { color: 'gruen' }, 'c26', 'c27'); k.G('a27'); return k.b; } },
  { id: 'solarlicht', group: 'pur', title: 'Strom aus Licht', text: 'Ein kleines Solarmodul treibt eine LED und einen Motor an. Bei zu wenig Licht reicht es für keinen von beiden.', lex: ['solar', 'leistung', 'motor'], tryit: 'Klick das Solarmodul an und mach das Licht langsam dunkler. Bleibt der Motor stehen, geht auch die LED aus: Ein stehender Motor lässt den Strom fast ungebremst durch, und die Spannung bricht zusammen. Nimm ihn heraus, dann leuchtet die LED bei demselben Licht wieder.', make() {
    const k = kit(); k.P('Zwölf Zellen in Reihe ergeben in der Sonne 6 V. Rot ist Plus, Schwarz ist Minus.', 'solar', { sun: 1000 }, [-11, 12], '+u1', '-u1'); k.P('Der Vorwiderstand begrenzt den Strom, sonst brennt die LED durch.', 'resistor', { r: 390 }, 'b10', 'b6'); k.V('a6', 'Plus vom Solarmodul.'); k.P('Das lange Bein (Plus) steckt in der Reihe des Widerstands, das kurze daneben.', 'led', { color: 'rot' }, 'c10', 'c11'); k.G('a11'); k.P('Er braucht viel mehr Strom als die LED.', 'motor', {}, [36, 6], '+u25', '-u25'); return k.b; } },
];
export const project = (id) => PROJECTS.find((p) => p.id === id);
// Erster Besuch: ein Aufbau, bei dem absichtlich der Vorwiderstand fehlt
export function startCircuit() {
  const b = new Builder(); b.board(); b.uno(1, 23); b.wire('GND', '-u11', 'schwarz'); b.part('led', { color: 'rot' }, 'c14', 'c15'); b.wire('D13', 'a14', 'gelb'); b.wire('a15', '-u13', 'schwarz');
  b.code('void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(500);\n  digitalWrite(13, LOW);\n  delay(500);\n}\n'); return b.c;
}
