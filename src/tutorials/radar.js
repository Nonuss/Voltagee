const ZEILE = `// Schreibt eine ganze Zeile und füllt den Rest mit Leerzeichen
void zeile(int nr, String text) {
  while (text.length() < 16) text += " ";
  lcd.setCursor(0, nr);
  lcd.print(text);
}
`;
const MESSEN = `// Abstand in Zentimetern, 400 bedeutet: nichts gefunden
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
`;
export default {
  id: 'radar', titel: 'Radar mit Ultraschall', art: 'Großes Projekt', lex: ['ultraschall', 'servo', 'i2c'],
  kurz: 'Ein Servo schwenkt den Sensor hin und her. Kommt etwas näher als 30 cm, bleibt das Radar stehen, schlägt Alarm und zeigt dir Richtung und Abstand.',
  lernst: ['wie man mit Schall Abstände misst', 'wie ein Servo auf einen Winkel fährt', 'wie du ein Display ansteuerst', 'wie ein Programm sucht und dranbleibt'],
  teile: { SONAR: { typ: 'sonar', dist: 120, warum: 'Der Sensor schickt einen Ton aus, den du nicht hören kannst, und misst die Zeit bis zum Echo.' }, LCD1: { typ: 'lcd', warum: 'Das Display braucht nur vier Kabel. SDA überträgt die Daten, SCL gibt den Takt vor.' }, SERVO1: { typ: 'servo', stufe: 1, warum: 'Der Servo dreht seinen Arm auf einen Winkel zwischen 0 und 180 Grad und hält ihn dort.' }, R1: { typ: 'resistor', r: 220, stufe: 2, warum: 'Vorwiderstand für die Warn-LED.' }, LED1: { typ: 'led', color: 'rot', stufe: 2, warum: 'Leuchtet, solange ein Ziel in der Nähe ist.' }, SUMMER1: { typ: 'buzzer', stufe: 2, warum: 'Der aktive Summer piept von selbst, sobald er Spannung bekommt.' } },
  verbindungen: [['SONAR.vcc', '5V'], ['SONAR.gnd', 'GND'], { an: ['D7', 'SONAR.trig'], warum: 'Über TRIG startet der Arduino eine Messung.' }, { an: ['D6', 'SONAR.echo'], warum: 'ECHO bleibt so lange auf 5 V, wie der Schall unterwegs war.' }, ['LCD1.vcc', '5V'], ['LCD1.gnd', 'GND'], { an: ['A4', 'LCD1.sda'], warum: 'A4 ist am Uno fest für die Datenleitung SDA zuständig.' }, { an: ['A5', 'LCD1.scl'], warum: 'A5 ist am Uno fest für den Takt SCL zuständig.' }, ['SERVO1.vcc', '5V'], ['SERVO1.gnd', 'GND'], { an: ['D9', 'SERVO1.signal'], warum: 'Über die orange Leitung sagt der Arduino dem Servo den Winkel.' }, { an: ['D4', 'R1.1'], warum: 'Pin 4 schaltet die Warn-LED.' }, ['R1.2', 'LED1.plus'], ['LED1.minus', 'GND'], { an: ['D8', 'SUMMER1.plus'], warum: 'Pin 8 schaltet den Summer.' }, ['SUMMER1.minus', 'GND']],
  kapitel: [
    { titel: 'Abstand messen und anzeigen', text: ['Der Sensor arbeitet wie eine Fledermaus. Er sendet einen kurzen Ultraschallton und lauscht auf das Echo. Schall legt in einer Sekunde rund 343 Meter zurück, für einen Zentimeter hin und zurück braucht er also etwa 58 Mikrosekunden.', 'Das Display hängt an den beiden Leitungen SDA und SCL. Darüber könntest du noch viele andere Geräte anschließen, weil jedes eine eigene Adresse hat. Dieses hier hört auf 0x27.'],
      code: `#include <LiquidCrystal_I2C.h>

const int TRIG = 7;
const int ECHO = 6;
LiquidCrystal_I2C lcd(0x27, 16, 2);

${ZEILE}
${MESSEN}
void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  lcd.init();
  lcd.backlight();
}

void loop() {
  int abstand = messen();
  zeile(0, "Abstand");
  if (abstand >= 400) {
    zeile(1, "nichts gefunden");
  } else {
    zeile(1, String(abstand) + " cm");
  }
  delay(100);
}
`, erklaer: [
        ['#include <LiquidCrystal_I2C.h>', 'Holt fertigen Code für das Display dazu, eine Bibliothek. In der Arduino IDE installierst du sie ein Mal über den Bibliotheksverwalter.'],
        [['const int TRIG = 7;', 'const int ECHO = 6;'], 'Die zwei Pins des Sensors.'],
        ['LiquidCrystal_I2C lcd(0x27, 16, 2);', 'Legt das Display an und nennt es lcd. 0x27 ist seine Adresse, dann folgen 16 Zeichen und 2 Zeilen.'],
        [['void zeile(int nr, String text) {'], 'Schreibt eine ganze Zeile. nr ist 0 für oben und 1 für unten. String ist eine Variable für Text.'],
        ['while (text.length() < 16) text += " ";', 'Hängt Leerzeichen an, bis die Zeile voll ist. Sie überschreiben Reste vom letzten Text. So flackert das Display nicht wie beim Löschen.'],
        [['int messen() {'], 'Ein eigener Befehl, der den Abstand zurückgibt. TRIG geht 10 Mikrosekunden lang auf HIGH, das ist der Startschuss für den Sensor.'],
        ['long dauer = pulseIn(ECHO, HIGH, 25000);', 'Stoppt, wie viele Mikrosekunden ECHO auf HIGH bleibt. Nach 25 000 gibt es auf und liefert 0.'],
        ['if (dauer == 0) return 400;', 'Kein Echo heißt: nichts da. 400 steht hier für „zu weit weg“.'],
        ['return dauer / 58;', '58 Mikrosekunden entsprechen einem Zentimeter Abstand, weil der Schall hin und zurück muss.'],
        [['void setup() {'], 'TRIG gibt aus, ECHO misst. Danach wird das Display geweckt und sein Licht eingeschaltet.'],
        ['int abstand = messen();', 'Führt die Messung aus und hebt das Ergebnis auf.'],
        ['zeile(0, "Abstand");', 'Die obere Zeile bleibt immer gleich.'],
        [['if (abstand >= 400) {'], 'Je nach Ergebnis steht unten ein Hinweis oder die Zahl. String(abstand) macht aus der Zahl einen Text, das Plus hängt „ cm“ an.'],
        ['delay(100);', 'Zehn Messungen pro Sekunde. Der Sensor braucht die Pause, damit altes Echo verklingt.']],
      ablauf: ['Der Arduino gibt über TRIG den Startschuss.', 'Der Sensor sendet acht kurze Schwingungen mit 40 000 Hertz aus und setzt ECHO auf 5 V.', 'Der Schall trifft auf ein Hindernis und kommt zurück. Sobald ihn der Sensor hört, geht ECHO auf 0 V.', 'pulseIn() hat die Zeit gestoppt. Bei 6960 Mikrosekunden sind es 6960 / 58, also 120 cm.', 'Das Programm schickt den Text Zeichen für Zeichen über SDA an das Display.'],
      frage: ['Der Schall braucht für einen Zentimeter 29 Mikrosekunden. Warum wird durch 58 geteilt?', 'Gemessen wird der ganze Weg, also hin und zurück. Pro Zentimeter Abstand legt der Schall zwei Zentimeter zurück.'],
      probier: 'Wähl den Ultraschallsensor aus und verschieb den Abstand. Das Display zieht mit.', seh: [['Das Display zeigt den eingestellten Abstand', (x) => { const d = x.wert('SONAR', 'dist'), t = parseInt(x.lcd()[1], 10); return Math.abs(t - d) <= 2; }], ['Du hast ihn auf unter 30 cm gestellt', (x) => x.wert('SONAR', 'dist') < 30]],
      proben: [{ warte: 1, erwarte: { LCD1: '120 cm' } }, { setze: { SONAR: 25 }, warte: 1, erwarte: { LCD1: '25 cm' } }] },
    { titel: 'Der Servo schwenkt', text: ['Ein Servo bekommt 50 Mal in der Sekunde einen kurzen Puls. Die Länge des Pulses bestimmt den Winkel. Darum kümmert sich die Bibliothek Servo.h, du gibst nur Grad an.', 'Der Arm braucht Zeit für den Weg. Deshalb geht es in kleinen Schritten mit einer Pause dazwischen.', 'Beim echten Nachbau klebst du den Sensor auf den Arm des Servos. In Voltagee bleibt er am Brett stecken, den Abstand stellst du selbst ein.'],
      code: `#include <Servo.h>

Servo arm;

void setup() {
  arm.attach(9);
}

void loop() {
  for (int winkel = 15; winkel <= 165; winkel += 3) {
    arm.write(winkel);
    delay(40);
  }
  for (int winkel = 165; winkel >= 15; winkel -= 3) {
    arm.write(winkel);
    delay(40);
  }
}
`, erklaer: [
        ['#include <Servo.h>', 'Die Bibliothek für Servos. Sie erzeugt im Hintergrund die Pulse.'],
        ['Servo arm;', 'Legt einen Servo an und nennt ihn arm.'],
        ['arm.attach(9);', 'Sagt der Bibliothek, dass er an Pin 9 hängt. Ein pinMode() brauchst du dafür nicht.'],
        [['for (int winkel = 15; winkel <= 165; winkel += 3) {'], 'Zählt in Dreierschritten hinauf und schickt den Arm jedes Mal ein Stück weiter. Ganz an die Anschläge zu fahren schadet vielen Servos, darum 15 bis 165.'],
        [['for (int winkel = 165; winkel >= 15; winkel -= 3) {'], 'Dasselbe rückwärts. -= zieht bei jeder Runde drei ab.']],
      ablauf: ['arm.write() merkt sich nur den gewünschten Winkel.', 'Die Bibliothek schickt 50 Mal in der Sekunde einen Puls. Je länger er ist, desto größer der Winkel.', 'Der Servo vergleicht den Wunsch mit der Stellung seines Arms und dreht, bis beides gleich ist.', 'Nach 40 Millisekunden kommt der nächste Winkel. Aus vielen kleinen Schritten wird eine ruhige Bewegung.'],
      frage: ['Was passiert, wenn du die Pausen weglässt?', 'Das Programm wäre in einem Augenblick bei 165 Grad und gleich wieder bei 15. Der Arm käme nicht hinterher und würde nur in der Mitte zittern.'],
      probier: 'Der Arm schwenkt langsam hin und her.', seh: [['Der Arm war weit links', (x) => x.winkel('SERVO1') < 40], ['Der Arm war weit rechts', (x) => x.winkel('SERVO1') > 140]], proben: [{ warte: 1.4, erwarte: { SERVO1: [60, 170] } }] },
    { titel: 'Warnung bei Annäherung', text: ['Jetzt bekommt das Radar eine Stimme. Je näher etwas ist, desto schneller piept es, wie beim Einparken.', 'Dieses Kapitel braucht den Servo noch nicht. Teste neue Teile immer zuerst allein, dann weißt du bei einem Fehler sofort, wo du suchen musst.'],
      code: `const int TRIG = 7;
const int ECHO = 6;
const int LED = 4;
const int SUMMER = 8;

${MESSEN}
void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  pinMode(SUMMER, OUTPUT);
}

void loop() {
  int abstand = messen();
  if (abstand < 50) {
    digitalWrite(LED, HIGH);
    digitalWrite(SUMMER, HIGH);
    delay(40);
    digitalWrite(LED, LOW);
    digitalWrite(SUMMER, LOW);
    delay(abstand * 10);      // weiter weg heißt längere Pause
  } else {
    delay(50);
  }
}
`, erklaer: [
        [['const int LED = 4;', 'const int SUMMER = 8;'], 'Die Pins für Warnlicht und Summer.'],
        [['pinMode(LED, OUTPUT);', 'pinMode(SUMMER, OUTPUT);'], 'Beide geben etwas aus, also Ausgänge.'],
        ['if (abstand < 50) {', 'Nur unter 50 cm wird gewarnt.'],
        [['digitalWrite(LED, HIGH);', 'digitalWrite(SUMMER, LOW);'], 'Licht und Ton gehen für 40 Millisekunden an und dann gemeinsam aus. Ein aktiver Summer braucht kein tone(), Strom genügt.'],
        ['delay(abstand * 10);', 'Die Pause hängt vom Abstand ab. Bei 50 cm sind es 500 Millisekunden, bei 5 cm nur noch 50.'],
        [['} else {', 'delay(50);'], 'Ist nichts in der Nähe, wartet das Programm kurz und misst wieder.']],
      ablauf: ['Jeder Durchlauf beginnt mit einer Messung.', 'Ist etwas nahe, kommt ein kurzer Piep mit Lichtblitz.', 'Danach wartet das Programm. Je näher das Hindernis, desto kürzer.', 'Dann misst es neu. Deshalb wird das Piepen von selbst schneller, sobald etwas näher kommt.'],
      frage: ['Wie lange dauert es bei 30 cm von einem Piep zum nächsten?', '40 Millisekunden Ton und 300 Millisekunden Pause, dazu knapp 2 für die Messung. Das sind fast drei Pieptöne in der Sekunde.'],
      probier: 'Hol das Hindernis langsam näher heran.', seh: [['Weiter als 50 cm bleibt es still', (x) => x.wert('SONAR', 'dist') > 50 && !x.an('LED1')], ['Näher als 50 cm piept es', (x) => x.wert('SONAR', 'dist') < 50 && x.an('SUMMER1')]],
      proben: [{ setze: { SONAR: 120 }, erwarte: { LED1: 'aus', SUMMER1: 'aus' } }, { setze: { SONAR: 20 }, erwarte: { LED1: 'blinkt', SUMMER1: 'piept' } }] },
    { titel: 'Das Radar sucht', text: ['Zum Schluss arbeitet alles zusammen. Das Radar schwenkt und misst nach jedem Schritt. Findet es etwas, das näher als 30 cm ist, bleibt es stehen und meldet Winkel und Abstand. Ist das Ziel weg, sucht es weiter.', 'Die Variable schritt enthält die Richtung: plus drei oder minus drei Grad. Am Rand dreht das Programm nur das Vorzeichen um.'],
      code: `#include <Servo.h>
#include <LiquidCrystal_I2C.h>

const int TRIG = 7;
const int ECHO = 6;
const int LED = 4;
const int SUMMER = 8;
const int GRENZE = 30;     // Zentimeter

Servo arm;
LiquidCrystal_I2C lcd(0x27, 16, 2);
int winkel = 90;
int schritt = 3;

${ZEILE}
${MESSEN}
void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);
  pinMode(SUMMER, OUTPUT);
  arm.attach(9);
  arm.write(winkel);
  lcd.init();
  lcd.backlight();
}

void loop() {
  int abstand = messen();

  if (abstand < GRENZE) {              // Ziel gefunden, stehen bleiben
    zeile(0, "Ziel bei " + String(winkel) + " Grad");
    zeile(1, String(abstand) + " cm entfernt");
    digitalWrite(LED, HIGH);
    digitalWrite(SUMMER, HIGH);
    delay(60);
    digitalWrite(SUMMER, LOW);
    delay(60 + abstand * 8);
  } else {                             // weiter suchen
    digitalWrite(LED, LOW);
    zeile(0, "Suche");
    zeile(1, "Winkel " + String(winkel));
    winkel += schritt;
    if (winkel >= 165 || winkel <= 15) schritt = -schritt;
    arm.write(winkel);
    delay(40);
  }
}
`, erklaer: [
        ['const int GRENZE = 30;', 'Ab hier gilt etwas als Ziel. Der Wert steht oben, damit du ihn leicht ändern kannst.'],
        [['int winkel = 90;', 'int schritt = 3;'], 'Diesmal ohne const: winkel merkt sich, wo der Arm steht, schritt merkt sich die Richtung.'],
        ['arm.write(winkel);', 'Beim Start fährt der Arm in die Mitte.'],
        ['if (abstand < GRENZE) {', 'Ab hier teilt sich das Programm: Ziel gefunden oder weitersuchen.'],
        ['zeile(0, "Ziel bei " + String(winkel) + " Grad");', 'String() macht aus der Zahl einen Text, damit du ihn mit dem Plus zusammenhängen kannst.'],
        ['zeile(1, String(abstand) + " cm entfernt");', 'Darunter steht der Abstand.'],
        [['delay(60);', 'delay(60 + abstand * 8);'], 'Der Summer piept 60 Millisekunden. Die Pause danach wird kürzer, je näher das Ziel ist. Der Arm bekommt in dieser Zeit keinen neuen Winkel und bleibt stehen.'],
        [['} else {                             // weiter suchen', 'zeile(1, "Winkel " + String(winkel));'], 'Ohne Ziel geht das Licht aus, und das Display zeigt, wohin das Radar gerade schaut.'],
        ['winkel += schritt;', 'Ein Stück weiter in die aktuelle Richtung.'],
        ['if (winkel >= 165 || winkel <= 15) schritt = -schritt;', 'Am linken oder rechten Rand kehrt die Richtung um. || bedeutet „oder“. Aus plus drei wird minus drei.']],
      ablauf: ['Das Radar misst nach jedem kleinen Schritt.', 'Ist der Weg frei, dreht es sich um drei Grad weiter.', 'Kommt etwas näher als 30 cm, läuft nur noch der obere Block. winkel ändert sich nicht mehr, also bleibt der Arm stehen.', 'Ist das Ziel weg, läuft wieder der untere Block, und die Suche geht genau dort weiter.'],
      frage: ['Warum steht winkel ganz oben und nicht in loop()?', 'In loop() würde die Variable bei jedem Durchlauf neu mit 90 beginnen, und der Arm käme nie vom Fleck. Oben behält sie ihren Wert.'],
      probier: 'Lass das Radar suchen und stell den Abstand dann auf 20 cm. Danach wieder weiter weg.', seh: [['Das Radar sucht', (x) => x.lcd()[0].startsWith('Suche')], ['Es hat ein Ziel gemeldet und ist stehen geblieben', (x) => x.lcd()[0].startsWith('Ziel') && x.an('LED1')]],
      proben: [{ setze: { SONAR: 120 }, warte: 1, erwarte: { LCD1: 'Suche', LED1: 'aus' } }, { setze: { SONAR: 20 }, warte: 1, erwarte: { LCD1: '20 cm entfernt', LED1: 'an', SUMMER1: 'piept' } }, { setze: { SONAR: 200 }, warte: 1, erwarte: { LCD1: 'Suche', LED1: 'aus' } }] },
  ],
  hilfe: [['Das Display bleibt leer', 'Prüf, ob SDA an A4 und SCL an A5 steckt. Am echten Modul gibt es hinten eine kleine Schraube für den Kontrast. Manche Module haben die Adresse 0x3F statt 0x27.'], ['Der Sensor zeigt immer „nichts gefunden“', 'TRIG und ECHO sind leicht zu verwechseln. TRIG gehört an 7, ECHO an 6.'], ['Am echten Aufbau startet der Arduino immer wieder neu', 'Der Servo braucht beim Anlaufen viel Strom. Versorg ihn dann über ein eigenes 5-V-Netzteil und verbinde dessen Minus mit GND.']],
  weiter: ['Zeig in der oberen Zeile einen Balken, der mit dem Winkel wandert.', 'Gib die Messwerte über Serial aus und zeichne sie am Computer als Radarbild.'],
};
