const LCDZ = `void zeile(int nr, String text) {
  while (text.length() < 16) text += " ";
  lcd.setCursor(0, nr);
  lcd.print(text);
}
`;
const TASTEN = `// Liefert 1, 2 oder 3 im Moment des Drückens, sonst 0
int neueTaste() {
  int taste = 0;
  for (int i = 0; i < 3; i++) {
    bool unten = digitalRead(TASTER[i]) == LOW;
    if (unten && !vorher[i]) taste = i + 1;
    vorher[i] = unten;
  }
  return taste;
}
`;
const EINGABE = `// true, sobald der richtige Code vollständig ist
bool codeRichtig() {
  int taste = neueTaste();
  if (taste == 0) return false;

  eingabe[anzahl] = taste;
  anzahl++;
  String sterne = "Code ";
  for (int i = 0; i < anzahl; i++) sterne += "*";
  zeile(1, sterne);
  if (anzahl < 4) return false;

  anzahl = 0;
  for (int i = 0; i < 4; i++) {
    if (eingabe[i] != CODE[i]) {
      zeile(1, "Falscher Code");
      return false;
    }
  }
  return true;
}
`;
const tippe = (...L) => L.flatMap((t) => [{ setze: { [`T${t}`]: true }, warte: 0.15 }, { setze: { [`T${t}`]: false }, warte: 0.15 }]);
export default {
  id: 'alarmanlage', titel: 'Alarmanlage mit Zahlencode', art: 'Großes Projekt', lex: ['servo', 'ultraschall', 'i2c', 'liste', 'zeit'],
  kurz: 'Ein Bewegungsmelder, ein Türschloss mit Servo, ein Display und ein geheimer Code. Die Anlage schaltet scharf, warnt und schlägt Alarm.',
  lernst: ['wie eine Anlage zwischen Zuständen wechselt', 'wie du einen Code abfragst', 'wie mehrere Dinge gleichzeitig laufen, ohne delay()', 'wie du ein großes Programm in Funktionen teilst'],
  reihen: [['T1', 'T2', 'T3'], ['GRUEN', 'ROT']],
  teile: { LCD1: { typ: 'lcd', warum: 'Hier steht später, was die Anlage gerade macht.' }, T1: { typ: 'button', warum: 'Taste 1 für den Zahlencode.' }, T2: { typ: 'button', warum: 'Taste 2 für den Zahlencode.' }, T3: { typ: 'button', warum: 'Taste 3 für den Zahlencode.' }, SERVO1: { typ: 'servo', stufe: 1, warum: 'Der Servo ist das Schloss. Bei 0 Grad ist offen, bei 90 Grad ist der Riegel zu.' }, RG: { typ: 'resistor', r: 150, stufe: 1, warum: 'Vorwiderstand für die grüne LED.' }, GRUEN: { typ: 'led', color: 'gruen', stufe: 1, warum: 'Grün heißt, die Tür ist offen.' }, RR: { typ: 'resistor', r: 220, stufe: 1, warum: 'Vorwiderstand für die rote LED.' }, ROT: { typ: 'led', color: 'rot', stufe: 1, warum: 'Rot heißt, die Tür ist verriegelt.' }, SONAR: { typ: 'sonar', dist: 150, stufe: 2, warum: 'Der Sensor überwacht den Raum. Kommt jemand näher als 60 cm, reagiert die Anlage.' }, SUMMER1: { typ: 'buzzer', stufe: 2, warum: 'Der Summer macht den Lärm.' } },
  verbindungen: [['LCD1.vcc', '5V'], ['LCD1.gnd', 'GND'], { an: ['A4', 'LCD1.sda'], warum: 'A4 ist die Datenleitung SDA.' }, { an: ['A5', 'LCD1.scl'], warum: 'A5 ist der Takt SCL.' }, ...[1, 2, 3].flatMap((n) => [{ an: [`D${n + 1}`, `T${n}.1`], warum: `Pin ${n + 1} liest Taste ${n}.` }, [`T${n}.2`, 'GND']]), ['SERVO1.vcc', '5V'], ['SERVO1.gnd', 'GND'], { an: ['D9', 'SERVO1.signal'], warum: 'Pin 9 gibt dem Schloss den Winkel vor.' }, { an: ['D12', 'RG.1'], warum: 'Pin 12 schaltet die grüne LED.' }, ['RG.2', 'GRUEN.plus'], ['GRUEN.minus', 'GND'], { an: ['D11', 'RR.1'], warum: 'Pin 11 schaltet die rote LED.' }, ['RR.2', 'ROT.plus'], ['ROT.minus', 'GND'], ['SONAR.vcc', '5V'], ['SONAR.gnd', 'GND'], { an: ['D7', 'SONAR.trig'], warum: 'TRIG startet eine Messung.' }, { an: ['D6', 'SONAR.echo'], warum: 'ECHO meldet, wie lange der Schall unterwegs war.' }, { an: ['D8', 'SUMMER1.plus'], warum: 'Pin 8 schaltet den Summer.' }, ['SUMMER1.minus', 'GND']],
  kapitel: [
    { titel: 'Der Zahlencode', text: ['Den Anfang macht das Eingabefeld: drei Tasten und ein Display. Der geheime Code besteht aus vier Ziffern, hier 1, 3, 2, 2.', 'Das Programm sammelt vier Tastendrücke und vergleicht sie erst dann. Würde es schon nach der ersten falschen Ziffer schimpfen, könnte man den Code Stelle für Stelle erraten.'],
      code: `#include <LiquidCrystal_I2C.h>

const int TASTER[3] = {2, 3, 4};
const int CODE[4] = {1, 3, 2, 2};
LiquidCrystal_I2C lcd(0x27, 16, 2);

bool vorher[3] = {false, false, false};
int eingabe[4];
int anzahl = 0;

${LCDZ}
${TASTEN}
${EINGABE}
void setup() {
  for (int i = 0; i < 3; i++) pinMode(TASTER[i], INPUT_PULLUP);
  lcd.init();
  lcd.backlight();
  zeile(0, "Code eingeben");
}

void loop() {
  if (codeRichtig()) zeile(1, "Richtig!");
  delay(20);
}
`, erklaer: [
        ['#include <LiquidCrystal_I2C.h>', 'Holt fertigen Code für das Display dazu, eine Bibliothek.'],
        ['const int TASTER[3] = {2, 3, 4};', 'Eine Liste mit den drei Pins der Tasten.'],
        ['const int CODE[4] = {1, 3, 2, 2};', 'Der geheime Code. Such dir selbst vier Zahlen von 1 bis 3 aus.'],
        ['LiquidCrystal_I2C lcd(0x27, 16, 2);', 'Legt das Display an: Adresse 0x27, 16 Zeichen, 2 Zeilen.'],
        [['bool vorher[3] = {false, false, false};', 'int anzahl = 0;'], 'vorher merkt sich, welche Taste zuletzt unten war. eingabe sammelt deine Ziffern, anzahl sagt, wie viele es schon sind.'],
        [['void zeile(int nr, String text) {'], 'Schreibt eine ganze Zeile auf das Display. Die Leerzeichen am Ende überschreiben, was vorher dort stand.'],
        [['int neueTaste() {'], 'Geht alle drei Tasten durch und liefert die Nummer der Taste, die gerade eben gedrückt wurde. Sonst kommt 0 zurück.'],
        ['if (unten && !vorher[i]) taste = i + 1;', 'Zählt nur den Moment des Drückens: jetzt unten, vorher nicht. Sonst würde ein einziger Druck als viele Ziffern gelten. Plus eins, weil die Liste bei 0 beginnt, die Tasten aber 1, 2 und 3 heißen.'],
        [['bool codeRichtig() {'], 'Das Herz der Eingabe. Ohne neue Taste ist der Befehl sofort fertig. Sonst wird die Ziffer gemerkt und ein Stern mehr angezeigt. Erst bei vier Ziffern wird verglichen.'],
        ['for (int i = 0; i < anzahl; i++) sterne += "*";', 'Hängt für jede Ziffer einen Stern an den Text. So kann niemand mitlesen.'],
        ['if (eingabe[i] != CODE[i]) {', 'Vergleicht Ziffer für Ziffer. Eine falsche genügt und der Code gilt nicht.'],
        [['void setup() {'], 'Macht die drei Pins zu Eingängen, weckt das Display und zeigt den ersten Text.'],
        ['if (codeRichtig()) zeile(1, "Richtig!");', 'codeRichtig() liefert true oder false, du kannst es deshalb direkt in das if schreiben.'],
        ['delay(20);', 'Überbrückt das Prellen der Taster.']],
      ablauf: ['Du drückst Taste 3. Pin 4 geht auf LOW, neueTaste() liefert 3.', 'codeRichtig() schreibt die 3 in die Liste und zeigt einen Stern mehr.', 'Du hältst noch immer. vorher ist jetzt true, also kommt 0 zurück und nichts wird doppelt gezählt.', 'Nach der vierten Ziffer vergleicht die Schleife deine Eingabe mit dem Code.', 'Danach steht anzahl wieder auf 0, und du kannst neu tippen.'],
      frage: ['Wie viele verschiedene Codes gibt es mit drei Tasten und vier Stellen?', '81, nämlich 3 mal 3 mal 3 mal 3. Mit einer Stelle mehr wären es schon 243.'],
      probier: 'Tipp zuerst einen falschen Code und dann 1, 3, 2, 2.', seh: [['Ein falscher Code wird abgelehnt', (x) => x.lcd()[1].startsWith('Falscher')], ['Der richtige Code wird erkannt', (x) => x.lcd()[1].startsWith('Richtig')]],
      proben: [{ erwarte: { LCD1: 'Code eingeben' } }, ...tippe(1, 1, 2, 3), { was: 'falscher Code', erwarte: { LCD1: 'Falscher Code' } }, ...tippe(1, 3), { erwarte: { LCD1: 'Code **' } }, ...tippe(2, 2), { was: 'richtiger Code', erwarte: { LCD1: 'Richtig!' } }] },
    { titel: 'Schloss und Lichter', text: ['Mit dem richtigen Code bewegst du jetzt ein Schloss. Ein weiteres Mal der richtige Code sperrt es wieder zu.', 'Die Variable offen speichert den Zustand der Tür. Die Funktion tuer() bringt Servo, Lichter und Display auf denselben Stand. So kann nie das Display „offen“ sagen, während das Schloss zu ist.'],
      code: `#include <Servo.h>
#include <LiquidCrystal_I2C.h>

const int TASTER[3] = {2, 3, 4};
const int CODE[4] = {1, 3, 2, 2};
const int GRUEN = 12;
const int ROT = 11;
LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo schloss;

bool vorher[3] = {false, false, false};
int eingabe[4];
int anzahl = 0;
bool offen = true;

${LCDZ}
${TASTEN}
${EINGABE}
void tuer(bool auf) {
  offen = auf;
  schloss.write(auf ? 0 : 90);
  digitalWrite(GRUEN, auf);
  digitalWrite(ROT, !auf);
  zeile(0, auf ? "Offen" : "Verriegelt");
  zeile(1, "Code eingeben");
}

void setup() {
  for (int i = 0; i < 3; i++) pinMode(TASTER[i], INPUT_PULLUP);
  pinMode(GRUEN, OUTPUT);
  pinMode(ROT, OUTPUT);
  schloss.attach(9);
  lcd.init();
  lcd.backlight();
  tuer(true);
}

void loop() {
  if (codeRichtig()) tuer(!offen);
  delay(20);
}
`, erklaer: [
        ['#include <Servo.h>', 'Die Bibliothek für den Servo.'],
        [['const int GRUEN = 12;', 'const int ROT = 11;'], 'Die Pins der zwei Lichter.'],
        ['Servo schloss;', 'Legt den Servo an und nennt ihn schloss.'],
        ['bool offen = true;', 'Merkt sich, ob die Tür offen ist.'],
        [['void tuer(bool auf) {'], 'Bekommt true für offen und false für zu. Danach stellt der Befehl alles passend ein: Merkzettel, Schloss, Lichter und Display.'],
        ['schloss.write(auf ? 0 : 90);', 'Eine kurze Schreibweise für if und else. Ist auf wahr, gilt der Wert vor dem Doppelpunkt, sonst der danach.'],
        ['digitalWrite(ROT, !auf);', 'Rot leuchtet genau dann, wenn Grün nicht leuchtet. Das Ausrufezeichen dreht den Wert um.'],
        [['void setup() {'], 'Pins einstellen, Servo anmelden, Display wecken. Zum Schluss sorgt tuer(true) dafür, dass alles offen beginnt.'],
        ['if (codeRichtig()) tuer(!offen);', 'Dreht den Zustand um. Aus offen wird verriegelt und umgekehrt.']],
      ablauf: ['Du tippst den richtigen Code, codeRichtig() liefert true.', 'offen ist true, also ruft das Programm tuer(false) auf.', 'Der Servo bekommt 90 Grad und schiebt den Riegel vor.', 'Grün geht aus, Rot geht an, und das Display schreibt „Verriegelt“.', 'offen ist jetzt false. Der nächste richtige Code sperrt wieder auf.'],
      frage: ['Warum steht das alles in tuer() und nicht direkt in loop()?', 'So gibt es nur eine einzige Stelle, die den Zustand ändert. Vergisst du dort nichts, passen Schloss, Lichter und Anzeige immer zusammen.'],
      probier: 'Sperr mit 1, 3, 2, 2 zu und mit demselben Code wieder auf.', seh: [['Verriegelt: Rot leuchtet, der Riegel steht auf 90 Grad', (x) => x.an('ROT') && x.winkel('SERVO1') > 80], ['Wieder offen: Grün leuchtet', (x) => x.wechsel('GRUEN') >= 2 && x.an('GRUEN')]],
      proben: [{ warte: 1, erwarte: { GRUEN: 'an', ROT: 'aus', SERVO1: [0, 5], LCD1: 'Offen' } }, ...tippe(1, 3, 2, 2), { warte: 1, erwarte: { GRUEN: 'aus', ROT: 'an', SERVO1: [85, 95], LCD1: 'Verriegelt' } }, ...tippe(1, 3, 2, 2), { warte: 1, erwarte: { GRUEN: 'an', SERVO1: [0, 5] } }] },
    { titel: 'Alles zusammen', text: ['Die fertige Anlage kennt fünf Zustände: aus, sie startet, scharf, Warnung und Alarm. In jedem Zustand gelten andere Regeln. Diese Bauart heißt Zustandsautomat und steckt in Waschmaschinen, Ampeln und Aufzügen.', 'Mit delay() würde die Anlage während des Wartens keine Tasten bemerken. Darum schaut sie stattdessen auf die Uhr: millis() sagt, wie viele Millisekunden seit dem Start vergangen sind. seit merkt sich, wann der aktuelle Zustand begonnen hat.'],
      code: `#include <Servo.h>
#include <LiquidCrystal_I2C.h>

const int TASTER[3] = {2, 3, 4};
const int CODE[4] = {1, 3, 2, 2};
const int GRUEN = 12;
const int ROT = 11;
const int SUMMER = 8;
const int TRIG = 7;
const int ECHO = 6;
const int GRENZE = 60;          // Zentimeter

// Die fünf Zustände der Anlage
const int AUS = 0;
const int STARTET = 1;
const int SCHARF = 2;
const int WARNUNG = 3;
const int ALARM = 4;

LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo schloss;
int zustand = AUS;
unsigned long seit = 0;         // Beginn des Zustands

bool vorher[3] = {false, false, false};
int eingabe[4];
int anzahl = 0;

${LCDZ}
${TASTEN}
${EINGABE}
int messen() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long dauer = pulseIn(ECHO, HIGH, 25000);
  if (dauer == 0) return 400;
  return dauer / 58;
}

void wechsle(int neu) {
  zustand = neu;
  seit = millis();
  schloss.write(neu == AUS ? 0 : 90);
  digitalWrite(GRUEN, neu == AUS);
  digitalWrite(ROT, neu == SCHARF);
  digitalWrite(SUMMER, LOW);
  switch (neu) {
    case AUS:     zeile(0, "Anlage aus");     break;
    case STARTET: zeile(0, "Bitte gehen");    break;
    case SCHARF:  zeile(0, "Anlage scharf");  break;
    case WARNUNG: zeile(0, "Wer ist da?");    break;
    case ALARM:   zeile(0, "ALARM");          break;
  }
  zeile(1, "Code eingeben");
}

// Schaltet im angegebenen Takt um, ohne zu warten
bool takt(int dauer) {
  return (millis() / dauer) % 2 == 0;
}

void setup() {
  for (int i = 0; i < 3; i++) pinMode(TASTER[i], INPUT_PULLUP);
  pinMode(GRUEN, OUTPUT);
  pinMode(ROT, OUTPUT);
  pinMode(SUMMER, OUTPUT);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  schloss.attach(9);
  lcd.init();
  lcd.backlight();
  wechsle(AUS);
}

void loop() {
  if (codeRichtig()) {
    wechsle(zustand == AUS ? STARTET : AUS);
  }
  unsigned long dauer = millis() - seit;

  switch (zustand) {
    case STARTET:                          // fünf Sekunden zum Hinausgehen
      digitalWrite(ROT, takt(400));
      if (dauer > 5000) wechsle(SCHARF);
      break;
    case SCHARF:                           // Raum überwachen
      if (messen() < GRENZE) wechsle(WARNUNG);
      break;
    case WARNUNG:                          // acht Sekunden für den Code
      digitalWrite(ROT, takt(200));
      if (dauer > 8000) wechsle(ALARM);
      break;
    case ALARM:                            // laut, bis der Code stimmt
      digitalWrite(ROT, takt(100));
      digitalWrite(SUMMER, takt(250));
      break;
  }
  delay(20);
}
`, erklaer: [
        [['const int SUMMER = 8;', 'const int GRENZE = 60;'], 'Die neuen Pins und der Abstand, ab dem die Anlage reagiert.'],
        [['const int AUS = 0;', 'const int ALARM = 4;'], 'Jeder Zustand bekommt eine Nummer und einen Namen. Im Programm steht dann ALARM statt einer rätselhaften 4.'],
        [['int zustand = AUS;', 'unsigned long seit = 0;'], 'In welchem Zustand ist die Anlage, und seit wann?'],
        [['int messen() {'], 'Misst den Abstand mit Ultraschall. TRIG gibt den Startschuss, pulseIn() stoppt die Zeit bis zum Echo. Geteilt durch 58 ergibt das Zentimeter. Kommt kein Echo, liefert der Befehl 400.'],
        [['void wechsle(int neu) {'], 'Jeder Wechsel läuft durch diese eine Funktion. Sie merkt sich die Uhrzeit und stellt Schloss, Lichter, Summer und Display passend ein.'],
        ['digitalWrite(GRUEN, neu == AUS);', 'Der Vergleich ergibt true oder false und kann gleich als HIGH oder LOW dienen. Grün leuchtet also nur im Zustand AUS.'],
        [['bool takt(int dauer) {'], 'Teilt die Zeit in gleich lange Abschnitte. Bei geraden ist das Ergebnis true, bei ungeraden false. Damit blinkt etwas, ohne dass das Programm stehen bleibt.'],
        [['void setup() {'], 'Alle Pins bekommen ihre Rolle, dann beginnt die Anlage im Zustand AUS.'],
        [['if (codeRichtig()) {'], 'Der Code wird in jedem Zustand geprüft. Ist die Anlage aus, startet sie, sonst schaltet er sie ab.'],
        ['unsigned long dauer = millis() - seit;', 'So lange läuft der aktuelle Zustand schon. unsigned long ist nötig, weil ein int schon nach 32 Sekunden überläuft.'],
        [['switch (zustand) {'], 'Springt zu dem Abschnitt, der zum aktuellen Zustand gehört. break beendet ihn. Für AUS gibt es keinen Abschnitt, dann passiert nichts.']],
      ablauf: ['Der richtige Code bringt die Anlage von AUS nach STARTET. Rot blinkt, du hast fünf Sekunden zum Hinausgehen.', 'Danach ist sie SCHARF und misst ständig den Abstand.', 'Kommt jemand näher als 60 cm, folgt WARNUNG. Jetzt laufen acht Sekunden.', 'Ohne Code geht es weiter zu ALARM. takt() lässt Licht und Summer im Wechsel an- und ausgehen.', 'loop() läuft dabei immer weiter, etwa 50 Mal in der Sekunde. Deshalb kannst du den Code auch mitten im Alarm eintippen.'],
      frage: ['Der Einbrecher läuft während der Warnung wieder weg. Geht der Alarm trotzdem los?', 'Ja. Im Zustand WARNUNG wird der Abstand gar nicht mehr gemessen, nur noch die Zeit und der Code zählen.'],
      probier: 'Schalte mit 1, 3, 2, 2 scharf und warte fünf Sekunden. Stell den Sensor dann auf 30 cm. Gibst du den Code nicht ein, geht der Alarm los.', seh: [['Die Anlage ist scharf', (x) => x.lcd()[0].startsWith('Anlage scharf')], ['Sie hat jemanden bemerkt', (x) => x.lcd()[0].startsWith('Wer ist da')], ['Der Alarm heult', (x) => x.lcd()[0].startsWith('ALARM') && x.an('SUMMER1')], ['Mit dem Code ist wieder Ruhe', (x) => x.war('ALARM') && x.lcd()[0].startsWith('Anlage aus')]],
      proben: [{ warte: 1, was: 'nach dem Einschalten ist die Anlage aus', erwarte: { LCD1: 'Anlage aus', GRUEN: 'an', SERVO1: [0, 5] } }, ...tippe(1, 3, 2, 2), { was: 'Zeit zum Hinausgehen', erwarte: { LCD1: 'Bitte gehen', ROT: 'blinkt', SUMMER1: 'aus' } }, { warte: 4, was: 'danach scharf', erwarte: { LCD1: 'Anlage scharf', ROT: 'an', SERVO1: [85, 95], SUMMER1: 'aus' } }, { setze: { SONAR: 30 }, warte: 1, was: 'jemand kommt herein', erwarte: { LCD1: 'Wer ist da?' } }, { warte: 9, was: 'kein Code, also Alarm', erwarte: { LCD1: 'ALARM', SUMMER1: 'piept', ROT: 'blinkt' } }, ...tippe(1, 3, 2, 2), { was: 'mit dem Code ist Ruhe', warte: 1, erwarte: { LCD1: 'Anlage aus', SUMMER1: 'aus', GRUEN: 'an' } }] },
  ],
  hilfe: [['Eine Ziffer zählt doppelt', 'Echte Taster prellen. Erhöh das delay(20) am Ende von loop() auf 40.'], ['Die Anlage meldet sich sofort nach dem Scharfschalten', 'Der Sensor sieht etwas, das näher als 60 cm steht, zum Beispiel die Tischplatte. Dreh ihn weg oder verkleinere GRENZE.'], ['Das Schloss zittert', 'Der Servo braucht mehr Strom, als der USB-Anschluss liefert. Ein eigenes 5-V-Netzteil hilft, sein Minus muss mit GND verbunden sein.']],
  weiter: ['Sperr die Eingabe nach drei falschen Codes für eine halbe Minute.', 'Zähl auf dem Display die Sekunden bis zum Alarm herunter.', 'Lass dich den Code beim ersten Start selbst festlegen.'],
};
