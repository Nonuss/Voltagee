const PINS = `const int ROT = 10;
const int GELB = 9;
const int GRUEN = 8;
`;
const AUSGANG = `  pinMode(ROT, OUTPUT);
  pinMode(GELB, OUTPUT);
  pinMode(GRUEN, OUTPUT);
`;
const AMPEL = `// Stellt alle drei Lichter auf ein Mal ein
void ampel(bool rot, bool gelb, bool gruen) {
  digitalWrite(ROT, rot);
  digitalWrite(GELB, gelb);
  digitalWrite(GRUEN, gruen);
}
`;
const WARTE = `// Wartet wie delay(), schaut dabei aber ständig auf den Taster
void warte(unsigned long dauer) {
  unsigned long start = millis();
  while (millis() - start < dauer) {
    if (digitalRead(TASTER) == LOW) {
      wunsch = true;
    }
  }
}
`;
export default {
  id: 'ampel-kurs', titel: 'Programmieren lernen mit einer Ampel', art: 'Für den Einstieg', grund: true, lex: ['code', 'schleife', 'zeit', 'ldr', 'spannungsteiler'],
  kurz: 'Eine Ampel, die mit jedem Kapitel klüger wird. Dabei lernst du alles, was in fast jedem Arduino-Programm vorkommt.',
  lernst: ['wie du mit Schleifen und eigenen Befehlen kurze Programme schreibst', 'wie du dem Arduino beim Denken zuschaust', 'wie er wartet und trotzdem auf dich hört', 'wie er Licht misst und danach entscheidet'],
  reihen: [['LROT', 'LGELB', 'LGRUEN']],
  teile: {
    RR: { typ: 'resistor', r: 220, warum: 'Jede LED bekommt ihren eigenen Widerstand. Das ist der für Rot.' }, LROT: { typ: 'led', color: 'rot', warum: 'Das rote Licht der Ampel.' },
    RE: { typ: 'resistor', r: 220, warum: 'Der Widerstand für Gelb.' }, LGELB: { typ: 'led', color: 'gelb', warum: 'Das gelbe Licht.' },
    RN: { typ: 'resistor', r: 150, warum: 'Grün braucht etwa 3 V statt 2 V. Für den Widerstand bleibt weniger übrig, deshalb ist er kleiner.' }, LGRUEN: { typ: 'led', color: 'gruen', warum: 'Das grüne Licht.' },
    T1: { typ: 'button', stufe: 4, warum: 'Der Knopf für Leute, die über die Straße wollen.' },
    LDR1: { typ: 'ldr', lux: 300, stufe: 5, warum: 'Der Lichtsensor liegt zwischen 5 V und A0. Bei Licht leitet er gut und zieht A0 nach oben.' }, RL: { typ: 'resistor', r: 10000, stufe: 5, warum: 'Er liegt zwischen A0 und GND und zieht A0 nach unten. Wer von beiden besser leitet, gewinnt.' },
  },
  verbindungen: [{ an: ['D10', 'RR.1'], warum: 'Pin 10 schaltet Rot.' }, ['RR.2', 'LROT.plus'], ['LROT.minus', 'GND'], { an: ['D9', 'RE.1'], warum: 'Pin 9 schaltet Gelb.' }, ['RE.2', 'LGELB.plus'], ['LGELB.minus', 'GND'], { an: ['D8', 'RN.1'], warum: 'Pin 8 schaltet Grün.' }, ['RN.2', 'LGRUEN.plus'], ['LGRUEN.minus', 'GND'], { an: ['D2', 'T1.1'], warum: 'Pin 2 liest den Taster.' }, ['T1.2', 'GND'], ['5V', 'LDR1.1'], { an: ['A0', 'LDR1.2', 'RL.1'], warum: 'A0 misst die Spannung zwischen Sensor und Widerstand.' }, ['RL.2', 'GND']],
  kapitel: [
    { titel: 'Drei Lichter der Reihe nach', text: ['Drei LEDs heißt drei Stromkreise. Jeder hat einen eigenen Pin und einen eigenen Widerstand, nur den Rückweg über GND teilen sie sich. So kann der Arduino jedes Licht einzeln schalten.', 'Eine Ampel ist eine feste Abfolge: Rot, Rot mit Gelb, Grün, Gelb und wieder Rot. Genau so schreibst du das Programm, eine Zeile nach der anderen.', 'Achte auf eine Sache: Ein Pin bleibt eingeschaltet, bis du ihn ausschaltest. Du musst also nicht nur an das neue Licht denken, sondern auch das alte abdrehen.'],
      code: `${PINS}
void setup() {
${AUSGANG}}

void loop() {
  digitalWrite(ROT, HIGH);     // nur Rot
  delay(2000);
  digitalWrite(GELB, HIGH);    // Rot und Gelb zusammen
  delay(700);
  digitalWrite(ROT, LOW);
  digitalWrite(GELB, LOW);
  digitalWrite(GRUEN, HIGH);   // nur Grün
  delay(2000);
  digitalWrite(GRUEN, LOW);
  digitalWrite(GELB, HIGH);    // nur Gelb
  delay(1000);
  digitalWrite(GELB, LOW);     // gleich beginnt es wieder mit Rot
}
`, erklaer: [
        [['const int ROT = 10;', 'const int GRUEN = 8;'], 'Drei Namen für drei Pins. Ab hier musst du dir keine Nummern mehr merken.'],
        [['pinMode(ROT, OUTPUT);', 'pinMode(GRUEN, OUTPUT);'], 'Alle drei werden Ausgänge, jeder braucht seine eigene Zeile.'],
        [['digitalWrite(ROT, HIGH);', 'delay(2000);'], 'Rot geht an und bleibt zwei Sekunden allein.'],
        [['digitalWrite(GELB, HIGH);    // Rot und Gelb', 'delay(700);'], 'Gelb kommt dazu. Rot leuchtet weiter, weil es niemand ausgeschaltet hat.'],
        [['digitalWrite(ROT, LOW);', 'digitalWrite(GRUEN, HIGH);'], 'Zuerst gehen Rot und Gelb aus, dann Grün an. Das dauert nur Millionstelsekunden, für dich passiert es gleichzeitig.'],
        [['digitalWrite(GRUEN, LOW);', 'digitalWrite(GELB, LOW); '], 'Nach Grün kommt eine Sekunde Gelb. Danach ist loop() zu Ende und beginnt oben wieder mit Rot.']],
      probier: 'Schau dir einen ganzen Durchgang an. Ändere dann im Code die erste Pause auf 4000. Rot dauert dann doppelt so lange.', seh: [['Rot leuchtet allein', (x) => x.an('LROT') && !x.an('LGELB') && !x.an('LGRUEN')], ['Rot und Gelb leuchten zusammen', (x) => x.an('LROT') && x.an('LGELB')], ['Grün leuchtet allein', (x) => x.an('LGRUEN') && !x.an('LROT') && !x.an('LGELB')]],
      ablauf: ['Der Arduino arbeitet loop() Zeile für Zeile ab. Zwei Dinge auf einmal kann er nicht.', 'Bei jedem delay() bleibt er stehen, und die Lichter bleiben so, wie sie zuletzt waren.', 'Zwischen den Pausen schaltet er blitzschnell um.', 'Am Ende springt er zurück an den Anfang von loop().'],
      frage: ['Was passiert, wenn du „digitalWrite(ROT, LOW);“ vergisst?', 'Rot leuchtet für immer weiter, auch bei Grün. Der Pin behält seinen letzten Zustand.'],
      proben: [{ warte: 1, was: 'zuerst nur Rot', erwarte: { LROT: 'an', LGELB: 'aus', LGRUEN: 'aus' } }, { warte: 2.3, was: 'dann Grün', erwarte: { LROT: 'aus', LGELB: 'aus', LGRUEN: 'an' } }] },
    { titel: 'Grün blinkt: die Schleife', text: ['In Österreich blinkt Grün, bevor Gelb kommt. Vier Mal ein und aus wären sechzehn fast gleiche Zeilen. Das geht kürzer.', 'Mit einer <b>Schleife</b> schreibst du den Block nur ein Mal und sagst dazu, wie oft er laufen soll. for ist die Schleife zum Zählen.', 'Sie braucht dafür eine Zählvariable. Meist heißt sie i. Programmierer zählen ab 0, vier Durchgänge sind also 0, 1, 2 und 3.'],
      code: `${PINS}
void setup() {
${AUSGANG}}

void loop() {
  digitalWrite(ROT, HIGH);
  delay(2000);
  digitalWrite(GELB, HIGH);
  delay(700);
  digitalWrite(ROT, LOW);
  digitalWrite(GELB, LOW);
  digitalWrite(GRUEN, HIGH);
  delay(2000);

  for (int i = 0; i < 4; i++) {   // vier Mal blinken
    digitalWrite(GRUEN, LOW);
    delay(400);
    digitalWrite(GRUEN, HIGH);
    delay(400);
  }

  digitalWrite(GRUEN, LOW);
  digitalWrite(GELB, HIGH);
  delay(1000);
  digitalWrite(GELB, LOW);
}
`, erklaer: [
        ['for (int i = 0; i < 4; i++) {', 'Drei Angaben, getrennt durch Strichpunkte. Der Anfang: i ist 0. Die Bedingung: Weiter geht es, solange i kleiner als 4 ist. Der Schritt: Nach jeder Runde wird i um eins größer.'],
        [['    digitalWrite(GRUEN, LOW);', '    digitalWrite(GRUEN, HIGH);'], 'Dieser Block steht zwischen den Klammern der Schleife und läuft vier Mal. Grün war schon an, deshalb kommt zuerst das Aus.'],
        ['delay(400);', 'Eine Pause nach dem Ausschalten und eine nach dem Einschalten. Ein Blinken dauert damit 0,8 Sekunden.']],
      probier: 'Zähl mit, wie oft Grün blinkt. Mach dann aus der 4 eine 6.', seh: [['Grün hat vor Gelb geblinkt', (x) => x.wechsel('LGRUEN') >= 8]],
      ablauf: ['i startet bei 0. Die Bedingung stimmt, der Block läuft.', 'Danach wird i zu 1, und die Bedingung wird wieder geprüft. So geht es weiter mit 2 und 3.', 'Nach der vierten Runde ist i gleich 4. 4 ist nicht kleiner als 4, also endet die Schleife.', 'Das Programm läuft unter der schließenden Klammer weiter und schaltet auf Gelb.'],
      frage: ['Wie oft läuft „for (int i = 0; i <= 4; i++)“?', 'Fünf Mal, nämlich für 0, 1, 2, 3 und 4. Der Unterschied zwischen < und <= ist einer der häufigsten Fehler überhaupt.'],
      proben: [{ warte: 1, erwarte: { LROT: 'an', LGRUEN: 'aus' } }, { warte: 5, was: 'Grün blinkt', erwarte: { LGRUEN: 'blinkt' } }] },
    { titel: 'Ein eigener Befehl', text: ['Für jeden Wechsel brauchst du bis zu drei digitalWrite(). Das ist lang, und man vergisst leicht ein Licht.', 'Deshalb erfindest du einen eigenen Befehl. In der Fachsprache heißt er <b>Funktion</b>. Er bekommt einen Namen, einen Block mit Anweisungen und in der Klammer die Angaben, die er braucht.', 'Danach sagt ampel(true, false, false) alles auf ein Mal: Rot an, Gelb aus, Grün aus. Das Programm macht genau dasselbe wie vorher, aber du kannst es fast wie einen Satz lesen.'],
      code: `${PINS}
${AMPEL}
void setup() {
${AUSGANG}}

void loop() {
  ampel(true, false, false);      // Rot
  delay(2000);
  ampel(true, true, false);       // Rot und Gelb
  delay(700);
  ampel(false, false, true);      // Grün
  delay(2000);
  for (int i = 0; i < 4; i++) {   // Grün blinkt
    ampel(false, false, false);
    delay(400);
    ampel(false, false, true);
    delay(400);
  }
  ampel(false, true, false);      // Gelb
  delay(1000);
}
`, erklaer: [
        ['void ampel(bool rot, bool gelb, bool gruen) {', 'Hier entsteht der neue Befehl. In der Klammer stehen drei Platzhalter. Beim Aufruf bekommen sie der Reihe nach ihre Werte. void heißt, dass der Befehl kein Ergebnis zurückgibt.'],
        [['  digitalWrite(ROT, rot);', 'digitalWrite(GRUEN, gruen);'], 'ROT in Großbuchstaben ist die Pinnummer, rot in Kleinbuchstaben der Platzhalter. Für den Arduino sind das zwei verschiedene Namen.'],
        ['ampel(true, false, false);', 'Der Aufruf. rot wird true, gelb und gruen werden false. Der Arduino springt nach oben, führt die drei Zeilen aus und macht dann hier weiter.'],
        [['    ampel(false, false, false);', 'ampel(false, false, true);'], 'Auch in einer Schleife kannst du deinen Befehl verwenden. Alles aus, dann nur Grün an.'],
        ['ampel(true, true, false);', 'Rot und Gelb gemeinsam, Grün aus.'],
        ['ampel(false, true, false);', 'Nur Gelb. Grün geht dabei von selbst aus, weil der Befehl immer alle drei Lichter einstellt.']],
      probier: 'Erfinde mit deinem Befehl eine eigene Abfolge, zum Beispiel eine Ampel, die auch bei Grün Gelb zeigt.', seh: [['Die Ampel läuft wie vorher', (x) => x.wechsel('LROT') >= 2 && x.wechsel('LGRUEN') >= 2]],
      ablauf: ['Beim Start merkt sich der Arduino nur, dass es den Befehl ampel() gibt. Ausgeführt wird dabei noch nichts.', 'Erst wenn ampel() in loop() vorkommt, springt er dorthin.', 'Die Werte aus der Klammer wandern in die Platzhalter, die drei Pins werden gesetzt.', 'Danach geht es in loop() genau hinter dem Aufruf weiter.'],
      frage: ['Du steckst Gelb an Pin 7 um. Wie viele Zeilen musst du ändern?', 'Eine einzige, nämlich const int GELB = 9. Genau dafür sind die Namen da.'],
      proben: [{ warte: 1, erwarte: { LROT: 'an', LGELB: 'aus', LGRUEN: 'aus' } }, { warte: 2.3, erwarte: { LROT: 'aus', LGRUEN: 'an' } }, { warte: 6, was: 'nach dem Blinken wieder Rot', erwarte: { LROT: 'an', LGRUEN: 'aus' } }] },
    { titel: 'Der Arduino schreibt dir', text: ['Bei drei Lichtern siehst du, was das Programm macht. Bei größeren Projekten geht das nicht mehr. Dann hilft es, wenn der Arduino dir schreibt.', 'Über das USB-Kabel kann er Text an deinen Computer schicken. Lesen kannst du ihn im <b>seriellen Monitor</b>, das ist das Feld unten neben dem Code.', 'Nebenbei lernst du zählen: Eine Variable merkt sich, wie oft die Ampel schon durchgelaufen ist.'],
      code: `${PINS}
int runde = 0;          // so oft ist die Ampel durchgelaufen

${AMPEL}
void setup() {
${AUSGANG}  Serial.begin(9600);
  Serial.println("Die Ampel startet");
}

void loop() {
  runde = runde + 1;
  Serial.print("Runde ");
  Serial.println(runde);

  ampel(true, false, false);
  delay(2000);
  ampel(true, true, false);
  delay(700);
  ampel(false, false, true);
  Serial.println("  freie Fahrt");
  delay(2000);
  ampel(false, true, false);
  delay(1000);
}
`, erklaer: [
        ['int runde = 0;', 'Diesmal ohne const, denn der Wert soll sich ja ändern. Die Variable steht ganz oben, damit sie nicht bei jedem Durchlauf wieder bei 0 beginnt.'],
        ['Serial.begin(9600);', 'Öffnet die Verbindung zum Computer. 9600 ist das Tempo. Stell am echten Arduino im Monitor dieselbe Zahl ein, sonst kommen nur wirre Zeichen an.'],
        ['Serial.println("Die Ampel startet");', 'Schickt den Text zwischen den Anführungszeichen. Weil er in setup() steht, kommt er nur ein Mal.'],
        ['runde = runde + 1;', 'In Mathematik wäre das falsch, hier ist es ein Auftrag: Nimm den alten Wert, zähl eins dazu und speichere das Ergebnis wieder in runde.'],
        ['Serial.print("Runde ");', 'Schreibt das Wort, bleibt aber in derselben Zeile.'],
        ['Serial.println(runde);', 'Ohne Anführungszeichen: Es wird nicht das Wort runde ausgegeben, sondern die Zahl, die darin steht. Danach beginnt eine neue Zeile.'],
        ['Serial.println("  freie Fahrt");', 'So siehst du, an welcher Stelle das Programm gerade ist. Das ist das beste Mittel, um Fehler zu finden.']],
      probier: 'Öffne unten den seriellen Monitor und lies mit.', seh: [['Der Arduino meldet sich', (x) => x.seriell().includes('Runde')], ['Er zählt weiter', (x) => x.seriell().includes('Runde 2')]],
      ablauf: ['Serial.begin() macht die Leitung bereit.', 'Jedes print() legt Text in eine Warteschlange. Der Arduino verschickt ihn Zeichen für Zeichen, während das Programm schon weiterläuft.', 'Am echten Arduino blinkt dabei das kleine Licht mit der Aufschrift TX.', 'In jeder Runde wächst runde um eins, und du siehst die neue Zahl.'],
      frage: ['Was steht im Monitor, wenn du Serial.println("runde"); schreibst?', 'Immer nur das Wort runde. In Anführungszeichen ist es Text, ohne sie ist es die Variable.'],
      proben: [{ warte: 1, erwarte: { seriell: 'Runde 1', LROT: 'an' } }, { warte: 6, erwarte: { seriell: 'Runde 2' } }] },
    { titel: 'Warten und trotzdem zuhören', text: ['Jetzt bekommt die Ampel einen Knopf. Die Autos haben Grün, bis jemand über die Straße will.', 'Dabei gibt es ein Problem: Während delay(3000) schläft der Arduino drei Sekunden. Drückst du in dieser Zeit und lässt wieder los, hat er nichts davon bemerkt.', 'Die Lösung ist eine Stoppuhr. <b>millis()</b> sagt dir, wie viele Millisekunden das Programm schon läuft. Du merkst dir die Startzeit und schaust immer wieder nach, ob genug vergangen ist. Und weil du dabei wach bist, kannst du in jeder Runde auch den Taster prüfen.', 'Daraus machst du einen Befehl warte(). Drückt jemand, merkt er sich das in der Variablen wunsch, und die Ampel erfüllt ihn, sobald es passt.'],
      code: `${PINS}const int TASTER = 2;

bool wunsch = false;    // will jemand hinüber?

${AMPEL}
${WARTE}
void setup() {
${AUSGANG}  pinMode(TASTER, INPUT_PULLUP);
}

void loop() {
  ampel(false, false, true);        // Autos haben Grün
  warte(3000);

  if (wunsch) {
    for (int i = 0; i < 4; i++) {   // Grün blinkt
      ampel(false, false, false);
      warte(400);
      ampel(false, false, true);
      warte(400);
    }
    ampel(false, true, false);      // Gelb
    warte(1000);
    ampel(true, false, false);      // Rot, Leute dürfen gehen
    wunsch = false;                 // Wunsch erfüllt
    warte(4000);
    ampel(true, true, false);       // Rot und Gelb
    warte(700);
  }
}
`, erklaer: [
        ['const int TASTER = 2;', 'Der Pin für den Knopf.'],
        ['bool wunsch = false;', 'Ein Merkzettel. Er steht außerhalb der Befehle, damit warte() ihn ausfüllen und loop() ihn lesen kann.'],
        ['void warte(unsigned long dauer) {', 'Der neue Befehl bekommt gesagt, wie lange er warten soll. unsigned long ist eine ganze Zahl mit viel Platz. Ein int wäre bei Millisekunden schon nach 32 Sekunden voll.'],
        ['unsigned long start = millis();', 'Schaut auf die Uhr und merkt sich, wann das Warten begonnen hat.'],
        ['while (millis() - start < dauer) {', 'while heißt „solange“. Jetzt minus Start ist die vergangene Zeit. Solange sie kürzer ist als dauer, geht es im Kreis.'],
        [['if (digitalRead(TASTER) == LOW) {'], 'Das passiert bei jeder Runde, also viele Tausend Mal pro Sekunde. Auch ein ganz kurzer Druck wird so bemerkt.'],
        ['pinMode(TASTER, INPUT_PULLUP);', 'Der Taster hängt zwischen Pin 2 und GND. Der Widerstand im Chip sorgt dafür, dass ohne Druck sicher HIGH gelesen wird.'],
        ['warte(3000);', 'Ersetzt delay(3000). Es dauert genauso lang, aber der Arduino schläft dabei nicht.'],
        ['if (wunsch) {', 'Hat niemand gedrückt, wird der ganze Block übersprungen und Grün bleibt.'],
        [['ampel(false, false, false);', 'warte(400);'], 'Auch beim Blinken wartet die Ampel mit offenen Ohren.'],
        [['ampel(false, true, false);', 'warte(1000);'], 'Nach dem Blinken kommt eine Sekunde Gelb.'],
        ['wunsch = false;', 'Bei Rot ist der Wunsch erfüllt, der Merkzettel wird geleert. Wer danach drückt, kommt in der nächsten Runde dran.'],
        [['warte(4000);', 'warte(700);'], 'Vier Sekunden zum Hinübergehen, dann kündigt Rot mit Gelb das nächste Grün an.']],
      probier: 'Drück den Taster während Grün und lass ihn gleich wieder los. Die Ampel hat es sich gemerkt.', seh: [['Ohne Druck bleibt Grün', (x) => x.an('LGRUEN') && !x.wechsel('LROT')], ['Nach dem Druck wird es Rot', (x) => x.an('LROT') && !x.an('LGRUEN')], ['Danach haben die Autos wieder Grün', (x) => x.wechsel('LROT') >= 2 && x.an('LGRUEN')]],
      ablauf: ['Die Ampel steht auf Grün. warte() läuft im Kreis und prüft jedes Mal die Uhr und den Taster.', 'Du drückst kurz. Pin 2 geht auf LOW, und wunsch wird true.', 'Du lässt los. wunsch bleibt true, denn eine Variable vergisst nichts.', 'Sind die drei Sekunden um, sieht loop() den Wunsch und schaltet über Gelb auf Rot.', 'Danach beginnt alles wieder mit Grün.'],
      frage: ['Warum steht „wunsch = false;“ erst bei Rot und nicht gleich am Anfang des Blocks?', 'Wer noch während des Blinkens drückt, wird durch dasselbe Rot mit bedient. Würdest du früher löschen, käme gleich danach ein zweites, unnötiges Rot.'],
      proben: [{ warte: 4, was: 'ohne Druck bleibt Grün', erwarte: { LGRUEN: 'an', LROT: 'aus' } }, { setze: { T1: true }, warte: 0.1 }, { setze: { T1: false }, warte: 8, was: 'kurz gedrückt, die Ampel wird Rot', erwarte: { LROT: 'an', LGRUEN: 'aus' } }, { warte: 6, was: 'danach wieder Grün', erwarte: { LGRUEN: 'an', LROT: 'aus' } }] },
    { titel: 'In der Nacht nur Gelb', text: ['Viele Ampeln blinken in der Nacht nur gelb. Dafür muss der Arduino wissen, wie hell es ist.', 'Ein Lichtsensor ändert seinen Widerstand, der Arduino kann aber nur Spannungen messen. Hier hilft ein <b>Spannungsteiler</b>: Sensor und 10 kΩ liegen hintereinander zwischen 5 V und GND, und A0 misst in der Mitte.', 'Ist es hell, leitet der Sensor gut, und A0 rückt näher an die 5 V. Ist es dunkel, leitet er schlecht, und der feste Widerstand zieht A0 Richtung 0 V.', 'Das Programm teilst du in zwei Befehle: tag() und nacht(). loop() entscheidet nur noch, welcher dran ist.'],
      code: `${PINS}const int TASTER = 2;
const int SENSOR = A0;
const int DUNKEL = 300;    // darunter ist es Nacht

bool wunsch = false;

${AMPEL}
${WARTE}
void tag() {
  ampel(false, false, true);
  warte(3000);
  if (wunsch) {
    for (int i = 0; i < 4; i++) {
      ampel(false, false, false);
      warte(400);
      ampel(false, false, true);
      warte(400);
    }
    ampel(false, true, false);
    warte(1000);
    ampel(true, false, false);
    wunsch = false;
    warte(4000);
    ampel(true, true, false);
    warte(700);
  }
}

void nacht() {
  ampel(false, true, false);
  warte(600);
  ampel(false, false, false);
  warte(600);
}

void setup() {
${AUSGANG}  pinMode(TASTER, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int licht = analogRead(SENSOR);
  Serial.println(licht);
  if (licht < DUNKEL) {
    nacht();
  } else {
    tag();
  }
}
`, erklaer: [
        ['const int SENSOR = A0;', 'Zum Messen von Spannungen brauchst du einen analogen Eingang.'],
        ['const int DUNKEL = 300;', 'Die Grenze zwischen Tag und Nacht. Sie steht oben, weil du sie am echten Aufbau an dein Zimmer anpassen musst.'],
        [['void tag() {'], 'Alles aus dem letzten Kapitel, nur in einen eigenen Befehl gepackt. Die Klammer ist leer, weil er keine Angaben braucht.'],
        [['void nacht() {'], 'Gelb an, warten, alles aus, warten. Mehr macht die Ampel in der Nacht nicht.'],
        ['int licht = analogRead(SENSOR);', 'Misst die Spannung in der Mitte des Spannungsteilers. Je heller, desto größer die Zahl.'],
        ['Serial.println(licht);', 'Zeigt dir den Messwert. So findest du heraus, welche Grenze passt, statt zu raten.'],
        [['if (licht < DUNKEL) {'], 'Die Entscheidung. Jeder Durchlauf von loop() misst neu und wählt dann einen der beiden Befehle.']],
      probier: 'Öffne den seriellen Monitor, wähl den Lichtsensor aus und mach es langsam dunkler. Beobachte, bei welcher Zahl die Ampel umschaltet.', seh: [['Bei Licht arbeitet sie normal', (x) => x.wert('LDR1', 'lux') > 20 && x.an('LGRUEN')], ['Im Dunkeln blinkt nur Gelb', (x) => x.wert('LDR1', 'lux') < 5 && x.an('LGELB') && !x.an('LGRUEN') && !x.an('LROT')]],
      ablauf: ['Es wird dunkel, und der Widerstand des Sensors steigt.', 'Er lässt weniger Strom durch. Am festen Widerstand fällt dadurch weniger Spannung ab, und genau diese Spannung misst A0.', 'analogRead() liefert eine kleinere Zahl. Liegt sie unter 300, ruft loop() nacht() auf.', 'Umgeschaltet wird erst, wenn der laufende Befehl fertig ist. Deshalb kann es ein paar Sekunden dauern.'],
      frage: ['Der Sensor steht genau an der Grenze, einmal liest er 299, dann wieder 301. Was passiert?', 'Die Ampel wechselt ständig zwischen Tag und Nacht. Besser sind zwei Grenzen mit Abstand dazwischen. Wie das geht, lernst du im Tutorial „Lüftung, die mitdenkt“.'],
      proben: [{ warte: 2, was: 'bei Licht Grün', erwarte: { LGRUEN: 'an', LGELB: 'aus' } }, { setze: { LDR1: 2 }, warte: 4, was: 'im Dunkeln blinkt Gelb', erwarte: { LGELB: 'blinkt', LGRUEN: 'aus', LROT: 'aus' } }] },
  ],
  hilfe: [['Ein Licht bleibt dunkel', 'Vergleich die Pinnummer im Code mit dem Kabel. Rot gehört an 10, Gelb an 9 und Grün an 8.'], ['Der serielle Monitor bleibt leer', 'Prüf, ob Serial.begin(9600) in setup() steht. Am echten Arduino muss im Monitor dieselbe Zahl eingestellt sein.'], ['Die Ampel bleibt immer im Nachtmodus', 'Schau im Monitor, welche Zahl bei Licht kommt, und setz DUNKEL etwas darunter. Kommt immer 0, fehlt die Verbindung vom Sensor zu 5 V.']],
  weiter: ['Gib den Fußgängern eine eigene kleine Ampel mit Rot und Grün.', 'Lass einen Summer ticken, solange die Leute gehen dürfen.', 'Zeig im seriellen Monitor an, wie viele Leute schon gedrückt haben.'],
};
