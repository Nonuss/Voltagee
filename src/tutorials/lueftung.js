const LCDZ = `void zeile(int nr, String text) {
  while (text.length() < 16) text += " ";
  lcd.setCursor(0, nr);
  lcd.print(text);
}
`;
const TEMP = `// Mittelwert aus zehn Messungen, in Grad Celsius
float temperatur() {
  long summe = 0;
  for (int i = 0; i < 10; i++) {
    summe += analogRead(FUEHLER);
    delay(2);
  }
  float volt = summe / 10.0 * 5.0 / 1024.0;
  return (volt - 0.5) * 100.0;
}
`;
export default {
  id: 'lueftung', titel: 'Lüftung, die mitdenkt', art: 'Großes Projekt', lex: ['tmp36', 'mosfet', 'selbstinduktion', 'pwm'],
  kurz: 'Ein Temperaturfühler, ein Drehknopf für die Wunschtemperatur und ein Ventilator, der umso schneller läuft, je wärmer es ist.',
  lernst: ['wie du aus einer Spannung eine Temperatur berechnest', 'wie ein winziger Pin einen Motor steuert', 'wozu die Diode am Motor gut ist', 'warum gute Regler nicht ständig ein- und ausschalten'],
  teile: { FUEHLER: { typ: 'tmp36', temp: 21, warum: 'Der TMP36 gibt bei 0 Grad 0,5 V aus und für jedes Grad mehr 10 Millivolt dazu.' }, LCD1: { typ: 'lcd', warum: 'Das Display zeigt Temperatur und Wunsch.' }, POTI: { typ: 'pot', pos: 0.52, stufe: 1, warum: 'Damit stellst du die Wunschtemperatur ein.' }, RG: { typ: 'resistor', r: 220, stufe: 2, warum: 'Begrenzt den kurzen Stromstoß, wenn sich das Gate des MOSFET auflädt.' }, RP: { typ: 'resistor', r: 10000, stufe: 2, warum: 'Zieht das Gate auf GND, solange der Arduino startet. Sonst könnte der Motor von selbst anlaufen.' }, Q1: { typ: 'mosfet', stufe: 2, warum: 'Der MOSFET ist ein elektrischer Schalter. Der Pin steuert ihn, den Strom für den Motor liefert die 5-V-Leitung.' }, D1X: { typ: 'diode', stufe: 2, warum: 'Der Ring zeigt zu Plus. Beim Abschalten erzeugt die Motorspule eine Spannungsspitze. Die Diode leitet sie im Kreis, bis sie abgebaut ist.' }, MOTOR1: { typ: 'motor', stufe: 2, warum: 'Der Motor treibt den Ventilator an.' }, T1: { typ: 'button', stufe: 3, warum: 'Ein Druck startet das Stoßlüften.' } },
  verbindungen: [['FUEHLER.plus', '5V'], ['FUEHLER.gnd', 'GND'], { an: ['A0', 'FUEHLER.signal'], warum: 'A0 misst die Spannung des Fühlers.' }, ['LCD1.vcc', '5V'], ['LCD1.gnd', 'GND'], { an: ['A4', 'LCD1.sda'], warum: 'A4 ist die Datenleitung SDA.' }, { an: ['A5', 'LCD1.scl'], warum: 'A5 ist der Takt SCL.' }, ['POTI.links', 'GND'], ['POTI.rechts', '5V'], { an: ['A1', 'POTI.mitte'], warum: 'A1 misst die Stellung des Drehknopfs.' }, { an: ['D6', 'RG.1'], warum: 'Pin 6 kann PWM, damit lässt sich die Drehzahl steuern.' }, { an: ['RG.2', 'Q1.gate', 'RP.1'], warum: 'Führt das Signal zum Gate.' }, ['RP.2', 'GND'], ['Q1.source', 'GND'], { an: ['Q1.drain', 'MOTOR1.minus', 'D1X.plus'], warum: 'Hier schaltet der MOSFET den Motor nach GND durch.' }, ['MOTOR1.plus', '5V'], ['D1X.minus', '5V'], { an: ['D2', 'T1.1'], warum: 'Pin 2 liest den Taster.' }, ['T1.2', 'GND']],
  kapitel: [
    { titel: 'Temperatur messen', text: ['Der Fühler sieht aus wie ein Transistor, ist aber ein kleines Messgerät. Seine Spannung steigt gleichmäßig mit der Temperatur.', 'Der Arduino teilt 5 V in 1024 Stufen, eine Stufe sind also knapp 5 Millivolt oder ein halbes Grad. Der Mittelwert aus zehn Messungen macht die Anzeige ruhiger.'],
      code: `#include <LiquidCrystal_I2C.h>

const int FUEHLER = A0;
LiquidCrystal_I2C lcd(0x27, 16, 2);

${LCDZ}
${TEMP}
void setup() {
  lcd.init();
  lcd.backlight();
}

void loop() {
  float ist = temperatur();
  zeile(0, "Temperatur");
  zeile(1, String(ist, 1) + " C");
  delay(200);
}
`, erklaer: [
        ['#include <LiquidCrystal_I2C.h>', 'Holt fertigen Code für das Display dazu, eine Bibliothek.'],
        ['const int FUEHLER = A0;', 'Der Fühler gibt eine Spannung aus, also gehört er an einen analogen Eingang.'],
        ['LiquidCrystal_I2C lcd(0x27, 16, 2);', 'Legt das Display an: Adresse 0x27, 16 Zeichen, 2 Zeilen.'],
        [['void zeile(int nr, String text) {'], 'Schreibt eine ganze Zeile auf das Display. Die Leerzeichen am Ende überschreiben, was vorher dort stand.'],
        [['float temperatur() {'], 'Ein eigener Befehl, der eine Kommazahl zurückgibt. Er misst zehn Mal, zählt alles in summe zusammen und rechnet dann um.'],
        ['summe += analogRead(FUEHLER);', '+= zählt den neuen Messwert zur Summe dazu.'],
        ['float volt = summe / 10.0 * 5.0 / 1024.0;', 'Zuerst der Durchschnitt, dann zurück in Volt. Der Punkt bei 10.0 sorgt dafür, dass mit Kommazahlen gerechnet wird.'],
        ['return (volt - 0.5) * 100.0;', '0,5 V sind 0 Grad, danach kommen 10 Millivolt je Grad dazu.'],
        [['void setup() {'], 'Weckt das Display auf und schaltet sein Licht ein.'],
        ['float ist = temperatur();', 'Misst und hebt das Ergebnis auf.'],
        ['zeile(0, "Temperatur");', 'Die obere Zeile.'],
        ['zeile(1, String(ist, 1) + " C");', 'String(ist, 1) macht aus der Zahl einen Text mit einer Stelle nach dem Komma.'],
        ['delay(200);', 'Fünf Mal pro Sekunde neu anzeigen genügt.']],
      ablauf: ['Der Fühler gibt bei 21 Grad 0,71 V aus.', 'analogRead() vergleicht das mit 5 V und liefert rund 145.', 'Das Programm rechnet zurück: 145 mal 5 durch 1024 sind 0,708 V. Minus 0,5 und mal 100 ergibt 20,8 Grad.', 'Auf dem Display steht deshalb 20.8, obwohl es 21 Grad hat. Feiner als ein halbes Grad kann der Arduino hier nicht unterscheiden.'],
      frage: ['Welche Spannung liefert der Fühler bei minus 10 Grad?', '0,4 V. Genau dafür beginnt er bei 0 Grad schon mit 0,5 V, so bleibt auch bei Frost eine positive Spannung übrig.'],
      probier: 'Wähl den Temperatursensor aus und verstell die Temperatur.', seh: [['Das Display zeigt die eingestellte Temperatur', (x) => Math.abs(parseFloat(x.lcd()[1]) - x.wert('FUEHLER', 'temp')) < 1], ['Du hast es wärmer als 28 Grad gemacht', (x) => x.wert('FUEHLER', 'temp') > 28]],
      proben: [{ warte: 1, erwarte: { LCD1: '20.8 C' } }, { setze: { FUEHLER: 30 }, warte: 1, erwarte: { LCD1: ' C' } }] },
    { titel: 'Die Wunschtemperatur', text: ['Mit dem Drehknopf sagst du der Anlage, wie warm es sein darf. Das Programm rechnet seine Stellung in einen Bereich von 15 bis 35 Grad um.'],
      code: `#include <LiquidCrystal_I2C.h>

const int FUEHLER = A0;
const int POTI = A1;
LiquidCrystal_I2C lcd(0x27, 16, 2);

${LCDZ}
${TEMP}
void setup() {
  lcd.init();
  lcd.backlight();
}

void loop() {
  float ist = temperatur();
  int soll = map(analogRead(POTI), 0, 1023, 15, 35);
  zeile(0, "Ist  " + String(ist, 1) + " C");
  zeile(1, "Soll " + String(soll) + " C");
  delay(200);
}
`, erklaer: [
        ['const int POTI = A1;', 'Der Drehknopf bekommt den zweiten analogen Eingang.'],
        ['int soll = map(analogRead(POTI), 0, 1023, 15, 35);', 'Misst die Stellung und rechnet sie um. Ganz links sind 15 Grad, ganz rechts 35.'],
        ['zeile(0, "Ist  " + String(ist, 1) + " C");', 'Oben steht, wie warm es ist.'],
        ['zeile(1, "Soll " + String(soll) + " C");', 'Darunter steht, wie warm es sein soll. soll ist ein int und hat deshalb kein Komma.']],
      ablauf: ['Du drehst, und die Spannung am mittleren Bein ändert sich.', 'analogRead() liefert eine Zahl zwischen 0 und 1023.', 'map() macht daraus ganze Grade. Rund 51 Stufen des Knopfs ergeben denselben Wert, so springt die Anzeige nicht ständig.', 'Das Display zeigt beide Werte untereinander.'],
      frage: ['Du möchtest von 10 bis 30 Grad einstellen. Was änderst du?', 'Nur die letzten beiden Zahlen in map(): aus 15 und 35 werden 10 und 30.'],
      probier: 'Dreh am Potentiometer und stell 22 Grad ein.', seh: [['Der Wunsch steht auf 22 Grad', (x) => x.lcd()[1].startsWith('Soll 22')]], proben: [{ warte: 1, erwarte: { LCD1: 'Soll 2' } }, { setze: { POTI: 1 }, warte: 1, erwarte: { LCD1: 'Soll 35 C' } }, { setze: { POTI: 0 }, warte: 1, erwarte: { LCD1: 'Soll 15 C' } }] },
    { titel: 'Der Motor', text: ['Ein Pin liefert höchstens 20 Milliampere, der Motor braucht ein Vielfaches davon. Deshalb schaltet der Pin nur einen MOSFET, und der schaltet den Motor.', 'Achte auf die Diode. Im Motor steckt eine Spule, und eine Spule will ihren Strom behalten. Schaltest du ihn plötzlich ab, treibt sie die Spannung hoch. Ohne Diode könnte das den MOSFET zerstören.', 'Dieses kleine Programm lässt den Motor nur an- und auslaufen, damit du den Aufbau prüfen kannst.'],
      code: `const int MOTOR = 6;

void setup() {
  pinMode(MOTOR, OUTPUT);
}

void loop() {
  for (int tempo = 100; tempo <= 255; tempo += 5) {  // schneller
    analogWrite(MOTOR, tempo);
    delay(60);
  }
  analogWrite(MOTOR, 0);                             // aus
  delay(1500);
}
`, erklaer: [
        ['const int MOTOR = 6;', 'Pin 6 steuert den MOSFET. Er kann PWM, du erkennst es an der Welle neben der Zahl.'],
        ['pinMode(MOTOR, OUTPUT);', 'Der Pin gibt das Steuersignal aus.'],
        ['for (int tempo = 100; tempo <= 255; tempo += 5) {', 'Zählt in Fünferschritten hinauf. Es beginnt nicht bei 0, denn mit zu wenig Spannung brummt ein Motor nur und kommt nicht los.'],
        ['analogWrite(MOTOR, tempo);', 'Schaltet den MOSFET sehr schnell ein und aus. Der Motor ist zu träge dafür und dreht einfach langsamer.'],
        ['delay(60);', 'Eine kleine Pause pro Schritt, damit du das Schnellerwerden siehst.'],
        [['analogWrite(MOTOR, 0);', 'delay(1500);'], 'Null heißt ganz aus. In den eineinhalb Sekunden läuft der Ventilator aus.']],
      ablauf: ['Pin 6 legt 5 V an das Gate des MOSFET. Der Weg von Drain nach Source geht auf.', 'Jetzt fließt Strom von der 5-V-Leitung durch den Motor und den MOSFET nach GND. Der Pin selbst liefert davon fast nichts.', 'Einen Augenblick später geht der Pin auf 0 V, und der MOSFET sperrt.', 'Die Spule im Motor treibt den Strom weiter. Er läuft in dieser Zeit im Kreis durch die Diode.', 'Das wiederholt sich fast tausend Mal in der Sekunde. Je länger „ein“ dauert, desto schneller dreht der Ventilator.'],
      frage: ['Wozu ist der Widerstand mit 10 kΩ zwischen Gate und GND da?', 'Beim Einschalten ist Pin 6 noch kein Ausgang, das Gate würde in der Luft hängen. Der Widerstand hält es auf 0 V, und der Motor bleibt aus, bis dein Programm läuft.'],
      probier: 'Der Ventilator wird schneller und bleibt dann kurz aus. Schau dir in der Ansicht „Strom“ an, wann die Diode leitet.', seh: [['Der Ventilator dreht sich', (x) => x.dreht('MOTOR1')], ['Er ist wieder ausgelaufen', (x) => x.war('dreht') && !x.dreht('MOTOR1')]],
      proben: [{ warte: 1.5, erwarte: { MOTOR1: 'an' } }] },
    { titel: 'Die Regelung', text: ['Jetzt entscheidet das Programm selbst. Bei genau 22 Grad einzuschalten und darunter sofort wieder aus wäre schlecht: An der Grenze würde der Motor ständig hin- und herschalten.', 'Darum gibt es zwei Grenzen. Ein Grad über dem Wunsch geht der Ventilator an, erst beim Wunsch selbst wieder aus. Dieser Abstand heißt Hysterese. Dein Kühlschrank macht es genauso.', 'Dazu kommt noch ein Taster für das Stoßlüften: zehn Sekunden mit voller Kraft.'],
      code: `#include <LiquidCrystal_I2C.h>

const int FUEHLER = A0;
const int POTI = A1;
const int MOTOR = 6;
const int TASTER = 2;
LiquidCrystal_I2C lcd(0x27, 16, 2);

bool laeuft = false;
bool stoss = false;
unsigned long stossSeit = 0;

${LCDZ}
${TEMP}
void setup() {
  pinMode(MOTOR, OUTPUT);
  pinMode(TASTER, INPUT_PULLUP);
  lcd.init();
  lcd.backlight();
}

void loop() {
  float ist = temperatur();
  int soll = map(analogRead(POTI), 0, 1023, 15, 35);

  if (ist > soll + 1) laeuft = true;     // zu warm
  if (ist < soll) laeuft = false;        // kühl genug

  if (digitalRead(TASTER) == LOW) {      // Stoßlüften
    stoss = true;
    stossSeit = millis();
  }
  if (millis() - stossSeit > 10000) stoss = false;

  int tempo = 0;
  if (laeuft) {
    tempo = map((ist - soll) * 10, 0, 100, 120, 255);
    tempo = constrain(tempo, 120, 255);
  }
  if (stoss) tempo = 255;
  analogWrite(MOTOR, tempo);

  zeile(0, String(ist, 1) + " C, Soll " + String(soll));
  if (stoss) {
    zeile(1, "Stosslueften");
  } else if (laeuft) {
    zeile(1, "Luefter " + String(map(tempo, 0, 255, 0, 100)) + " %");
  } else {
    zeile(1, "Luefter aus");
  }
  delay(100);
}
`, erklaer: [
        ['const int TASTER = 2;', 'Der Taster für das Stoßlüften.'],
        [['bool laeuft = false;', 'unsigned long stossSeit = 0;'], 'Drei Merkzettel: Läuft der Lüfter gerade? Wird stoßgelüftet? Und seit wann?'],
        ['pinMode(TASTER, INPUT_PULLUP);', 'Ohne Druck zieht der eingebaute Widerstand den Pin auf 5 V.'],
        ['if (ist > soll + 1) laeuft = true;', 'Mehr als ein Grad zu warm: einschalten.'],
        ['if (ist < soll) laeuft = false;', 'Kühler als der Wunsch: ausschalten. Dazwischen stimmt keine der beiden Zeilen, dann bleibt alles, wie es war.'],
        [['if (digitalRead(TASTER) == LOW) {'], 'Merkt sich den Wunsch und die Uhrzeit.'],
        ['if (millis() - stossSeit > 10000) stoss = false;', 'Jetzt minus Startzeit ist die vergangene Zeit. Nach zehn Sekunden ist Schluss. Mit delay() würde die Anzeige so lange stehen bleiben.'],
        ['int tempo = 0;', 'Ohne Grund zum Lüften bleibt es bei 0.'],
        ['if (laeuft) {', 'Nur wenn der Lüfter laufen soll, wird das Tempo berechnet.'],
        ['tempo = map((ist - soll) * 10, 0, 100, 120, 255);', 'Je weiter die Temperatur über dem Wunsch liegt, desto schneller. Mal zehn deshalb, weil map() nur mit ganzen Zahlen rechnet.'],
        ['tempo = constrain(tempo, 120, 255);', 'Hält den Wert in den erlaubten Grenzen, auch bei großer Hitze.'],
        ['if (stoss) tempo = 255;', 'Stoßlüften geht vor. Es steht nach der Berechnung und überschreibt sie.'],
        ['zeile(0, String(ist, 1) + " C, Soll " + String(soll));', 'Beide Temperaturen in einer Zeile.'],
        [['if (stoss) {', 'zeile(1, "Luefter aus");'], 'else if fragt nur weiter, wenn die erste Frage nicht gestimmt hat. So steht immer genau eine Meldung da. Das letzte map() rechnet in Prozent um. Umlaute kennt das Display nicht.'],
        ['delay(100);', 'Kürzer als bisher, damit der Taster schneller bemerkt wird.']],
      ablauf: ['Es wird wärmer. Bis ein Grad über dem Wunsch passiert noch nichts.', 'Darüber wird laeuft true, und der Ventilator startet.', 'Er kühlt, die Temperatur sinkt wieder unter die obere Grenze. laeuft bleibt true, der Lüfter läuft weiter.', 'Erst unter dem Wunsch selbst geht er aus. Dann ist genug Abstand, bis er wieder anspringen muss.'],
      frage: ['Der Wunsch steht auf 25 Grad, es hat 25,5. Läuft der Lüfter?', 'Das hängt davon ab, was vorher war. Kam die Temperatur von oben, läuft er noch. Kam sie von unten, ist er noch aus. Genau das ist Hysterese.'],
      probier: 'Stell den Fühler langsam wärmer, bis der Ventilator anspringt, und dann wieder kühler. Drück danach den Taster.', seh: [['Bei Wärme läuft der Ventilator', (x) => x.lcd()[1].startsWith('Luefter') && !x.lcd()[1].includes('aus') && x.dreht('MOTOR1')], ['Bei Kühle bleibt er aus', (x) => x.lcd()[1].startsWith('Luefter aus')], ['Das Stoßlüften funktioniert', (x) => x.lcd()[1].startsWith('Stoss') && x.dreht('MOTOR1')]],
      proben: [{ was: 'bei 21 Grad und Wunsch 25 bleibt er aus', warte: 1.5, erwarte: { LCD1: 'Luefter aus' } }, { was: 'bei 32 Grad läuft er', setze: { FUEHLER: 32 }, warte: 1.5, erwarte: { LCD1: 'Luefter 8', MOTOR1: 'an' } }, { was: 'bei 25,5 Grad läuft er weiter', setze: { FUEHLER: 25.5 }, warte: 1, erwarte: { LCD1: 'Luefter 4', MOTOR1: 'an' } }, { was: 'bei 24 Grad geht er aus', setze: { FUEHLER: 24 }, warte: 1, erwarte: { LCD1: 'Luefter aus' } }, { was: 'Stoßlüften auf Knopfdruck', setze: { T1: true }, warte: 0.5 }, { setze: { T1: false }, warte: 1, erwarte: { LCD1: 'Stosslueften', MOTOR1: 'an' } }] },
  ],
  hilfe: [['Der Motor dreht sich nicht', 'Schau auf die Reihenfolge der Beine beim MOSFET: Gate, Drain, Source. Source muss an GND.'], ['Die Temperatur stimmt nicht', 'Der Fühler hat eine flache Seite. Zeigt sie zu dir, ist links Plus, in der Mitte das Signal und rechts GND. Verkehrt herum wird er heiß, dann sofort abstecken.'], ['Die Anzeige springt, sobald der Motor läuft', 'Der Motor stört die Versorgung. Ein Elko mit 100 µF zwischen 5 V und GND beruhigt sie.']],
  weiter: ['Speichere die höchste Temperatur und zeig sie abwechselnd an.', 'Lass eine LED blinken, wenn es mehr als zehn Grad über dem Wunsch hat.', 'Ersetz den Motor durch eine Lampe und mach daraus einen Dämmerungsschalter.'],
};
