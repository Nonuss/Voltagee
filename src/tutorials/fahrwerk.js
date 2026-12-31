const LINKS = `const int L_TEMPO = 5;      // linker Motor
const int L_VOR = 7;
const int L_ZURUECK = 8;
`;
const RECHTS = `const int R_TEMPO = 6;      // rechter Motor
const int R_VOR = 9;
const int R_ZURUECK = 10;
`;
const AUSL = `  pinMode(L_TEMPO, OUTPUT);
  pinMode(L_VOR, OUTPUT);
  pinMode(L_ZURUECK, OUTPUT);
`;
const AUSR = `  pinMode(R_TEMPO, OUTPUT);
  pinMode(R_VOR, OUTPUT);
  pinMode(R_ZURUECK, OUTPUT);
`;
const MOTOR = `// tempo von -255 (zurück) über 0 (aus) bis 255 (vor)
void linkerMotor(int tempo) {
  digitalWrite(L_VOR, tempo > 0);
  digitalWrite(L_ZURUECK, tempo < 0);
  analogWrite(L_TEMPO, abs(tempo));
}
`;
const MOTORR = `void rechterMotor(int tempo) {
  digitalWrite(R_VOR, tempo > 0);
  digitalWrite(R_ZURUECK, tempo < 0);
  analogWrite(R_TEMPO, abs(tempo));
}
`;
const STELL = `// Liest eine Richtung des Joysticks, von -255 bis 255
int stellung(int pin) {
  int wert = analogRead(pin) - 512;
  if (abs(wert) < 60) {
    return 0;                 // knapp um die Mitte gilt als losgelassen
  }
  return constrain(wert / 2, -255, 255);
}
`;
const w = (x, n) => x.st(n).w || 0;
export default {
  id: 'fahrwerk', titel: 'Fahrwerk mit Joystick', art: 'Großes Projekt', lex: ['hbruecke', 'motor', 'joystick', 'pwm', 'adc'],
  kurz: 'Zwei Motoren, die vorwärts, rückwärts und um die Kurve fahren. Du steuerst sie mit einem Joystick, wie bei einem ferngesteuerten Bagger.',
  lernst: ['wie ein Motor die Richtung wechselt', 'warum Motoren ihre eigene Batterie bekommen', 'wie du einen Joystick ausliest', 'wie aus Gas und Lenkung zwei Drehzahlen werden'],
  brett: '830',
  teile: {
    BAT: { typ: 'battery', v: 6, warum: 'Vier AA-Batterien nur für die Motoren. Der Arduino wäre mit ihrem Strom überfordert.' }, IC: { typ: 'l293d', warum: 'Der Motortreiber sitzt über dem Graben, die Kerbe zeigt nach links. Er schaltet den Strom aus der Batterie so, wie es der Arduino will.' }, ML: { typ: 'motor', warum: 'Der linke Motor hängt zwischen zwei Ausgängen des Treibers, nicht an GND. Nur so kann er in beide Richtungen drehen.' },
    JOY: { typ: 'joystick', stufe: 2, warum: 'Er liefert zwei Spannungen, eine für links und rechts und eine für oben und unten.' }, MR: { typ: 'motor', stufe: 3, warum: 'Der rechte Motor kommt an die zweite Hälfte des Chips.' },
  },
  verbindungen: [{ an: ['5V', 'IC.vcc'], warum: 'Die Logik im Chip läuft mit 5 V vom Arduino.' }, { an: ['BAT.plus', 'IC.vmotor'], warum: 'Der Strom für die Motoren kommt aus der Batterie.' }, { an: ['GND', 'IC.gnd', 'BAT.minus'], warum: 'Beide Minuspole müssen verbunden sein. Ohne gemeinsames GND versteht der Chip die Signale des Arduino nicht.' },
    { an: ['D5', 'IC.en12'], warum: 'Pin 5 kann PWM und bestimmt das Tempo.' }, { an: ['D7', 'IC.ein1'], warum: 'Pin 7 auf HIGH heißt vorwärts.' }, { an: ['D8', 'IC.ein2'], warum: 'Pin 8 auf HIGH heißt rückwärts.' }, { an: ['IC.aus1', 'ML.plus'], warum: 'Der eine Anschluss des Motors.' }, { an: ['IC.aus2', 'ML.minus'], warum: 'Und der andere.' },
    ['JOY.vcc', '5V'], ['JOY.gnd', 'GND'], { an: ['A0', 'JOY.x'], warum: 'A0 misst links und rechts.' }, { an: ['A1', 'JOY.y'], warum: 'A1 misst oben und unten.' }, { an: ['D2', 'JOY.taste'], warum: 'Pin 2 merkt, wenn du auf den Knüppel drückst.' },
    { an: ['D6', 'IC.en34'], warum: 'Pin 6 bestimmt das Tempo des rechten Motors.' }, { an: ['D9', 'IC.ein3'], warum: 'Rechts vorwärts.' }, { an: ['D10', 'IC.ein4'], warum: 'Rechts rückwärts.' }, { an: ['IC.aus3', 'MR.plus'], warum: 'Der rechte Motor am dritten Ausgang.' }, { an: ['IC.aus4', 'MR.minus'], warum: 'Und am vierten.' }],
  kapitel: [
    { titel: 'Vor und zurück', text: ['Ein Motor dreht andersherum, wenn der Strom andersherum durch ihn fließt. Du müsstest also ständig Plus und Minus vertauschen. Der <b>Motortreiber</b> macht das für dich.', 'Jeder seiner Ausgänge kann entweder an Plus oder an GND liegen. Der Motor hängt zwischen zwei Ausgängen. Liegt der eine an Plus und der andere an GND, dreht er vorwärts. Umgekehrt dreht er rückwärts.', 'Ein Motor braucht viel Strom, beim Anlaufen noch viel mehr. Ein Pin am Arduino darf höchstens 40 mA liefern. Deshalb kommt der Strom aus einer eigenen Batterie, und der Arduino gibt nur die Befehle.'],
      code: `${LINKS}
void setup() {
${AUSL}  digitalWrite(L_TEMPO, HIGH);   // volle Kraft
}

void loop() {
  digitalWrite(L_VOR, HIGH);     // vorwärts
  digitalWrite(L_ZURUECK, LOW);
  delay(2000);
  digitalWrite(L_VOR, LOW);      // beide gleich: bremsen
  delay(1000);
  digitalWrite(L_ZURUECK, HIGH); // rückwärts
  delay(2000);
  digitalWrite(L_ZURUECK, LOW);  // bremsen
  delay(1000);
}
`, erklaer: [
        [['const int L_TEMPO = 5;', 'const int L_ZURUECK = 8;'], 'Drei Leitungen für einen Motor: eine für das Tempo und zwei für die Richtung. Das L steht für links.'],
        [['pinMode(L_TEMPO, OUTPUT);', 'pinMode(L_ZURUECK, OUTPUT);'], 'Alle drei geben Befehle, also sind es Ausgänge.'],
        ['digitalWrite(L_TEMPO, HIGH);', 'Der Freigabe-Pin am Chip. Bei HIGH arbeiten die Ausgänge, bei LOW sind sie abgehängt.'],
        [['digitalWrite(L_VOR, HIGH);', 'digitalWrite(L_ZURUECK, LOW);'], 'Der erste Ausgang geht an Plus, der zweite an GND. Der Motor läuft vorwärts.'],
        ['delay(2000);', 'Zwei Sekunden fahren.'],
        ['digitalWrite(L_VOR, LOW);', 'Jetzt liegen beide Enden des Motors an GND. Er ist kurzgeschlossen und bremst sich selbst.'],
        ['delay(1000);', 'Eine Sekunde stehen, bevor es zurückgeht. Das schont Motor und Getriebe.'],
        ['digitalWrite(L_ZURUECK, HIGH);', 'Nun ist der zweite Ausgang an Plus. Der Strom fließt andersherum, der Motor dreht rückwärts.'],
        ['digitalWrite(L_ZURUECK, LOW);', 'Wieder bremsen, danach beginnt alles von vorne.']],
      ablauf: ['Pin 7 geht auf HIGH. Im Chip verbindet sich Ausgang 1 mit der Batterie und Ausgang 2 mit GND.', 'Beim Anlaufen fließt kurz ein Vielfaches des normalen Stroms, weil der Motor noch steht und nicht gegenhält.', 'Beim Bremsen dreht sich der Motor noch und erzeugt selbst Strom. Der fließt im Kreis und macht ihn langsamer.', 'Rund 1,5 V bleiben im Chip hängen. Der Motor bekommt also gut 4 V von den 6 V.'],
      frage: ['Was passiert, wenn beide Richtungspins auf HIGH stehen?', 'Dann liegen beide Enden des Motors an Plus. Zwischen ihnen gibt es keinen Unterschied, der Motor bremst genauso wie bei zwei Mal LOW.'],
      probier: 'Schau dem Motor zu. Wechsle auf „Strom“ und achte darauf, wie der Strom durch den Motor umdreht.', seh: [['Der Motor dreht vorwärts', (x) => w(x, 'ML') > 100], ['Der Motor steht', (x) => x.war('dreht') && Math.abs(w(x, 'ML')) < 5], ['Der Motor dreht rückwärts', (x) => w(x, 'ML') < -100]],
      proben: [{ warte: 1, erwarte: { ML: 'an' } }, { warte: 1.3, was: 'gebremst', erwarte: { ML: 'aus' } }, { warte: 1.5, was: 'rückwärts', erwarte: { ML: 'an' } }] },
    { titel: 'Eine Zahl für alles', text: ['Für jede Bewegung brauchst du drei Befehle. Praktischer wäre eine einzige Zahl: 255 heißt voll vorwärts, 0 heißt aus, -255 heißt voll zurück.', 'Genau dafür schreibst du einen eigenen Befehl. Er schaut auf das Vorzeichen, stellt die Richtung ein und gibt den Rest als Tempo weiter.', 'Das Tempo entsteht durch <b>PWM</b>: Der Pin schaltet fast tausend Mal in der Sekunde ein und aus. Je länger er jeweils an ist, desto schneller dreht der Motor.'],
      code: `${LINKS}
${MOTOR}
void setup() {
${AUSL}}

void loop() {
  for (int t = -255; t <= 255; t += 5) {   // langsam von zurück nach vor
    linkerMotor(t);
    delay(40);
  }
  linkerMotor(0);
  delay(1000);
}
`, erklaer: [
        ['void linkerMotor(int tempo) {', 'Der neue Befehl. In der Klammer steht die eine Zahl, die alles sagt.'],
        ['digitalWrite(L_VOR, tempo > 0);', 'tempo > 0 ist entweder wahr oder falsch, also HIGH oder LOW. Ein if brauchst du nicht.'],
        ['digitalWrite(L_ZURUECK, tempo < 0);', 'Dasselbe für die andere Richtung. Bei 0 sind beide LOW.'],
        ['analogWrite(L_TEMPO, abs(tempo));', 'abs() lässt das Minus weg. Aus -200 wird 200, denn ein negatives Tempo versteht analogWrite() nicht.'],
        ['for (int t = -255; t <= 255; t += 5) {', 'Zählt in Fünferschritten von ganz zurück bis ganz vor. t += 5 ist kurz für t = t + 5.'],
        ['linkerMotor(t);', 'Ein einziger Befehl für Richtung und Tempo.'],
        ['delay(40);', 'Rund hundert Schritte mit je 40 Millisekunden, das ergibt gut vier Sekunden.'],
        ['linkerMotor(0);', 'Aus. Die Freigabe ist jetzt LOW, der Motor läuft aus.'],
        ['delay(1000);', 'Eine Sekunde Pause.']],
      ablauf: ['Bei -255 läuft der Motor mit voller Kraft rückwärts.', 'Der Betrag wird kleiner, der Pin ist immer kürzer an, der Motor wird langsamer.', 'Rund um 0 reicht die Kraft nicht mehr gegen die Reibung, er bleibt stehen.', 'Danach dreht er in die andere Richtung an und wird immer schneller.'],
      frage: ['Warum bleibt der Motor schon vor der Null stehen?', 'Bei wenig Tempo sind die Stromstöße so kurz, dass sie die Reibung nicht überwinden. Das ist bei jedem echten Motor so.'],
      probier: 'Der Motor läuft langsam von ganz zurück nach ganz vor. Öffne unten das Oszilloskop und sieh dir Pin 5 an.', seh: [['Er dreht schnell rückwärts', (x) => w(x, 'ML') < -200], ['Er dreht schnell vorwärts', (x) => w(x, 'ML') > 200]],
      proben: [{ warte: 0.5, erwarte: { ML: 'an' } }, { warte: 3.3, was: 'vorwärts', erwarte: { ML: 'an' } }] },
    { titel: 'Der Joystick gibt Gas', text: ['Ein <b>Joystick</b> ist nichts anderes als zwei Drehknöpfe und ein Taster. Kippst du ihn, ändern sich zwei Spannungen, die der Arduino an A0 und A1 misst.', 'In der Mitte kommen ungefähr 512 heraus, aber nie genau. Ziehst du 512 ab, bekommst du Zahlen von rund -512 bis 511, mit der Mitte bei 0. Das passt fast schon zu deinem Motorbefehl.', 'Weil die Mitte nicht stimmt, würde der Motor im Ruhezustand leise brummen. Darum gibt es eine <b>tote Zone</b>: Alles knapp um die Mitte gilt als null.'],
      code: `${LINKS}const int LENKUNG = A0;
const int GAS = A1;

${MOTOR}
${STELL}
void setup() {
${AUSL}  Serial.begin(9600);
}

void loop() {
  int gas = -stellung(GAS);   // oben liefert kleine Werte
  linkerMotor(gas);
  Serial.println(gas);
  delay(50);
}
`, erklaer: [
        [['const int LENKUNG = A0;', 'const int GAS = A1;'], 'Die zwei Richtungen des Joysticks. Die Lenkung brauchst du erst im nächsten Kapitel.'],
        ['int stellung(int pin) {', 'Dieser Befehl gibt eine Zahl zurück, deshalb steht vorne int statt void. Er funktioniert für beide Richtungen.'],
        ['int wert = analogRead(pin) - 512;', 'Verschiebt die Mitte auf 0. Vorwärts und rückwärts bekommen so ein Vorzeichen.'],
        [['if (abs(wert) < 60) {', '    return 0;'], 'Die tote Zone. return beendet den Befehl sofort und liefert 0.'],
        ['return constrain(wert / 2, -255, 255);', 'Halbiert, damit aus 512 rund 255 wird. constrain() schneidet alles ab, was darüber hinausgeht. Aus -512 würde sonst -256.'],
        ['Serial.begin(9600);', 'Schaltet die Verbindung zum Computer ein, damit du die Werte mitlesen kannst.'],
        ['int gas = -stellung(GAS);', 'Beim Kippen nach oben sinkt die Spannung. Das Minus dreht das um, damit oben auch vorwärts heißt.'],
        ['linkerMotor(gas);', 'Dein Befehl aus dem letzten Kapitel, jetzt mit einer Zahl vom Joystick.'],
        ['Serial.println(gas);', 'Schreibt die Zahl in den seriellen Monitor.'],
        ['delay(50);', 'Zwanzig Mal in der Sekunde nachschauen.']],
      ablauf: ['Losgelassen misst A1 rund 503. Minus 512 ergibt -9, das liegt in der toten Zone. gas ist 0.', 'Ganz oben misst A1 fast 0. Minus 512 ergibt -512, halbiert -256, begrenzt auf -255.', 'Das Minus davor macht 255 daraus. Der Motor läuft voll vorwärts.', 'Auf halbem Weg kommen rund 128 heraus, der Motor läuft langsamer.'],
      frage: ['Der Motor soll erst reagieren, wenn du den Joystick deutlich kippst. Was änderst du?', 'Die 60 in der toten Zone, zum Beispiel auf 150.'],
      probier: 'Zieh den Joystick nach oben und nach unten. Auf der Werkbank springt er beim Loslassen in die Mitte zurück, mit den Reglern hier bleibt er stehen.', seh: [['Nach oben fährt der Motor vorwärts', (x) => w(x, 'ML') > 100], ['Nach unten fährt er rückwärts', (x) => w(x, 'ML') < -100], ['Losgelassen steht er still', (x) => x.war('dreht') && Math.abs(w(x, 'ML')) < 1]],
      proben: [{ was: 'losgelassen steht er', erwarte: { ML: 'aus' } }, { setze: { JOY: 'oben' }, warte: 1, erwarte: { ML: 'an' } }, { setze: { JOY: 'mitte' }, warte: 2.5, erwarte: { ML: 'aus' } }, { setze: { JOY: 'unten' }, warte: 1, erwarte: { ML: 'an' } }, { setze: { JOY: 'mitte' }, warte: 2.5, erwarte: { ML: 'aus' } }] },
    { titel: 'Zwei Räder, eine Lenkung', text: ['Ein Fahrzeug mit zwei angetriebenen Rädern braucht kein Lenkrad. Dreht das linke Rad schneller als das rechte, fährt es eine Rechtskurve. Drehen sie gegeneinander, dreht es sich am Stand.', 'Du mischst dafür zwei Zahlen: Links bekommt Gas plus Lenkung, rechts bekommt Gas minus Lenkung. Mehr ist es nicht.', 'Der zweite Motor kommt an die andere Hälfte desselben Chips.'],
      code: `${LINKS}${RECHTS}const int LENKUNG = A0;
const int GAS = A1;

${MOTOR}
${MOTORR}
${STELL}
void setup() {
${AUSL}${AUSR}}

void loop() {
  int gas = -stellung(GAS);
  int lenkung = stellung(LENKUNG);
  linkerMotor(constrain(gas + lenkung, -255, 255));
  rechterMotor(constrain(gas - lenkung, -255, 255));
  delay(20);
}
`, erklaer: [
        [['const int R_TEMPO = 6;', 'const int R_ZURUECK = 10;'], 'Drei Leitungen für den rechten Motor.'],
        [['void rechterMotor(int tempo) {', 'analogWrite(R_TEMPO, abs(tempo));'], 'Genau derselbe Befehl, nur mit den Pins für rechts.'],
        [['pinMode(R_TEMPO, OUTPUT);', 'pinMode(R_ZURUECK, OUTPUT);'], 'Auch diese drei sind Ausgänge.'],
        ['int lenkung = stellung(LENKUNG);', 'Rechts ergibt positive Zahlen, links negative.'],
        ['linkerMotor(constrain(gas + lenkung, -255, 255));', 'Beim Lenken nach rechts wird das linke Rad schneller. Gas und Lenkung zusammen können 510 ergeben, constrain() begrenzt auf 255.'],
        ['rechterMotor(constrain(gas - lenkung, -255, 255));', 'Und das rechte langsamer.'],
        ['delay(20);', 'Fünfzig Mal in der Sekunde, das fühlt sich an wie sofort.']],
      ablauf: ['Nur nach oben: gas ist 255, lenkung ist 0. Beide Motoren laufen gleich schnell vorwärts, es geht geradeaus.', 'Nur nach rechts: gas ist 0, lenkung ist 255. Links läuft vorwärts, rechts rückwärts, das Fahrzeug dreht sich am Stand.', 'Schräg nach rechts oben: Links bleibt bei 255, rechts wird 0. Das Fahrzeug fährt eine enge Rechtskurve.'],
      frage: ['Am echten Fahrzeug sitzen die Motoren spiegelverkehrt. Was fällt dir auf und was tust du?', 'Ein Rad dreht verkehrt herum. Vertausch einfach die zwei Kabel an diesem Motor, dann stimmt es ohne eine Änderung im Code.'],
      probier: 'Zieh den Joystick nach oben, nach rechts und nach links. Vergleich, wie sich die zwei Motoren drehen.', seh: [['Geradeaus: Beide drehen vorwärts', (x) => w(x, 'ML') > 100 && w(x, 'MR') > 100], ['Drehung nach rechts: Links vor, rechts zurück', (x) => w(x, 'ML') > 100 && w(x, 'MR') < -100], ['Drehung nach links: Links zurück, rechts vor', (x) => w(x, 'ML') < -100 && w(x, 'MR') > 100]],
      proben: [{ was: 'in Ruhe', erwarte: { ML: 'aus', MR: 'aus' } }, { setze: { JOY: 'oben' }, warte: 1, erwarte: { ML: 'an', MR: 'an' } }, { setze: { JOY: 'rechts' }, warte: 1, erwarte: { ML: 'an', MR: 'an' } }, { setze: { JOY: 'links' }, warte: 1, erwarte: { ML: 'an', MR: 'an' } }, { setze: { JOY: { x: 1, y: -1 } }, warte: 3, was: 'enge Kurve, rechts steht', erwarte: { ML: 'an', MR: 'aus' } }] },
    { titel: 'Der Notstopp', text: ['Alles, was fährt, braucht einen Notstopp. Im Joystick steckt schon ein Taster: Du drückst einfach auf den Knüppel.', 'Ein Druck hält das Fahrzeug an, der nächste gibt es wieder frei. Dafür merkt sich das Programm zwei Dinge: ob es gerade fahren darf und ob der Taster vorhin schon gedrückt war. Nur beim <b>Wechsel</b> von offen auf gedrückt passiert etwas.', 'Beim Notstopp soll der Motor nicht auslaufen, sondern bremsen. Dazu liegen beide Enden an GND, und die Freigabe bleibt an.'],
      code: `${LINKS}${RECHTS}const int LENKUNG = A0;
const int GAS = A1;
const int TASTE = 2;

bool darfFahren = true;
bool vorher = HIGH;           // Zustand des Tasters in der letzten Runde

${MOTOR}
${MOTORR}
${STELL}
void bremsen() {
  digitalWrite(L_VOR, LOW);
  digitalWrite(L_ZURUECK, LOW);
  digitalWrite(L_TEMPO, HIGH);
  digitalWrite(R_VOR, LOW);
  digitalWrite(R_ZURUECK, LOW);
  digitalWrite(R_TEMPO, HIGH);
}

void setup() {
${AUSL}${AUSR}  pinMode(TASTE, INPUT_PULLUP);
}

void loop() {
  bool jetzt = digitalRead(TASTE);
  if (vorher == HIGH && jetzt == LOW) {   // gerade eben gedrückt
    darfFahren = !darfFahren;
  }
  vorher = jetzt;

  if (darfFahren) {
    int gas = -stellung(GAS);
    int lenkung = stellung(LENKUNG);
    linkerMotor(constrain(gas + lenkung, -255, 255));
    rechterMotor(constrain(gas - lenkung, -255, 255));
  } else {
    bremsen();
  }
  delay(20);
}
`, erklaer: [
        ['const int TASTE = 2;', 'Der Taster im Joystick hängt an Pin 2.'],
        ['bool darfFahren = true;', 'Merkt sich, ob der Notstopp gerade gilt.'],
        ['bool vorher = HIGH;', 'Merkt sich, wie der Taster in der letzten Runde stand. Losgelassen heißt HIGH.'],
        [['void bremsen() {', 'digitalWrite(R_TEMPO, HIGH);'], 'Alle Richtungspins auf LOW, die Freigabe auf HIGH. Beide Motoren sind kurzgeschlossen und bremsen sich mit ihrem eigenen Strom.'],
        ['pinMode(TASTE, INPUT_PULLUP);', 'Ohne Druck zieht der eingebaute Widerstand den Pin auf HIGH.'],
        ['bool jetzt = digitalRead(TASTE);', 'Der Zustand in dieser Runde.'],
        [['if (vorher == HIGH && jetzt == LOW) {', 'darfFahren = !darfFahren;'], 'Vorhin offen und jetzt gedrückt, das ist genau ein Augenblick je Druck. Das Ausrufezeichen macht aus true false und umgekehrt.'],
        ['vorher = jetzt;', 'Für die nächste Runde aufheben.'],
        ['if (darfFahren) {', 'Fahren wie bisher.'],
        ['bremsen();', 'Sonst wird gebremst, in jeder Runde aufs Neue.']],
      ablauf: ['Du hältst den Joystick nach oben, beide Motoren laufen.', 'Drückst du auf den Knüppel, sieht das Programm: vorhin HIGH, jetzt LOW. darfFahren wird false.', 'Ab jetzt ruft jede Runde bremsen() auf. Die Motoren stehen nach einem Augenblick, egal, was der Joystick macht.', 'Erst der nächste Druck gibt sie wieder frei. Die 20 Millisekunden Pause am Ende überspringen das Prellen des Tasters.'],
      frage: ['Warum genügt nicht einfach „if (jetzt == LOW)“?', 'Ein Druck dauert viele Runden. In jeder würde darfFahren umschalten, und am Ende wäre es Zufall, ob das Fahrzeug steht.'],
      probier: 'Tippe kurz auf den Joystick und zieh ihn dann nach oben: Es passiert nichts. Tippe noch einmal, dann fährt er wieder.', seh: [['Notstopp: Der Joystick ist gekippt, aber alles steht', (x) => x.war('dreht') && Math.abs(x.st('JOY').zy ?? x.wert('JOY', 'y')) > 0.5 && Math.abs(w(x, 'ML')) < 2 && Math.abs(w(x, 'MR')) < 2 && x.ruhig('ML', 0.4)], ['Beide Motoren drehen vorwärts', (x) => w(x, 'ML') > 100 && w(x, 'MR') > 100]],
      proben: [{ setze: { JOY: 'oben' }, warte: 1, erwarte: { ML: 'an', MR: 'an' } }, { was: 'Notstopp', setze: { JOY: true }, warte: 1, erwarte: { ML: 'aus', MR: 'aus' } }, { was: 'bleibt stehen', setze: { JOY: false }, warte: 1, erwarte: { ML: 'aus', MR: 'aus' } }, { was: 'wieder frei', setze: { JOY: true }, warte: 1, erwarte: { ML: 'an', MR: 'an' } }] },
  ],
  hilfe: [['Der Motor rührt sich nicht', 'Fast immer fehlt das gemeinsame GND: Das Minus der Batterie muss mit GND am Arduino verbunden sein. Prüf auch, ob Freigabe und VCC am Chip angeschlossen sind.'], ['Der Motor dreht verkehrt herum', 'Vertausch seine beiden Kabel. Kaputt geht dabei nichts.'], ['Am echten Aufbau startet der Arduino immer wieder neu', 'Dann hängen die Motoren an seinen 5 V. Sie ziehen beim Anlaufen so viel, dass die Spannung einbricht. Nimm für sie eine eigene Batterie.']],
  weiter: ['Bau vorne einen Ultraschallsensor an und halte von selbst an, wenn etwas im Weg steht.', 'Lass das Tempo langsam steigen statt sofort, dann ruckt es beim Anfahren nicht.', 'Eine LED zeigt den Notstopp an.'],
};
