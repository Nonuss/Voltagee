const PINS = `const int DATEN = 11;
const int UEBERNAHME = 12;
const int TAKT = 13;
`;
const ZEIG = `// Schickt acht Bits zum Schieberegister und zeigt sie an
void zeig(byte muster) {
  digitalWrite(UEBERNAHME, LOW);
  shiftOut(DATEN, TAKT, MSBFIRST, muster);
  digitalWrite(UEBERNAHME, HIGH);
}
`;
const SETUP = `  pinMode(DATEN, OUTPUT);
  pinMode(TAKT, OUTPUT);
  pinMode(UEBERNAHME, OUTPUT);
`;
const Q = ['qa', 'qb', 'qc', 'qd', 'qe', 'qf', 'qg', 'qh'], F = ['rot', 'rot', 'gelb', 'gruen', 'gruen', 'gelb', 'rot', 'rot'], FARBE = { rot: 'rote', gelb: 'gelbe', gruen: 'grüne' };
const alle = [0, 1, 2, 3, 4, 5, 6, 7], L = alle.map((i) => `L${i}`);
const zahl = (x) => L.filter((n) => x.an(n)).length;
export default {
  id: 'lichtleiste', titel: 'Acht Lichter an drei Pins', art: 'Großes Projekt', lex: ['schieberegister', 'schleife', 'poti', 'taster'],
  kurz: 'Ein kleiner Chip macht aus drei Pins acht Ausgänge. Du baust damit ein Lauflicht, eine Pegelanzeige und am Ende ein Spiel, bei dem du im richtigen Moment drücken musst.',
  lernst: ['wie ein Schieberegister Pins vermehrt', 'was Nullen und Einsen mit Lichtern zu tun haben', 'wie du mit Bits rechnest', 'wie aus einem Lauflicht ein Geschicklichkeitsspiel wird'],
  brett: '830', reihen: [L],
  teile: {
    IC: { typ: 'hc595', warum: 'Der Chip sitzt über dem Graben, damit seine zwei Beinreihen nicht verbunden sind. Die Kerbe zeigt nach links, dort ist Pin 1.' },
    ...Object.fromEntries(alle.flatMap((i) => { const stufe = i < 4 ? 0 : 1, r = F[i] === 'gruen' ? 330 : 470; return [[`R${i}`, { typ: 'resistor', r, stufe, warum: F[i] === 'gruen' ? 'Grün braucht etwa 3 V, für den Widerstand bleibt weniger übrig. Deshalb reichen 330 Ω.' : 'Mit 470 Ω fließen rund 6 mA. So bleibt der Chip auch dann unter seiner Grenze, wenn alle acht leuchten.' }], [`L${i}`, { typ: 'led', color: F[i], stufe, warum: `Die ${FARBE[F[i]]} LED an Ausgang Q${'ABCDEFGH'[i]}.` }]]; })),
    POTI: { typ: 'pot', pos: 0.4, stufe: 3, warum: 'Mit dem Drehknopf stellst du ein, wie viele Lichter leuchten.' }, T1: { typ: 'button', stufe: 4, warum: 'Dein Stopp-Knopf für das Spiel.' },
  },
  verbindungen: [{ an: ['5V', 'IC.vcc'], warum: 'Der Chip bekommt 5 V.' }, { an: ['GND', 'IC.gnd'], warum: 'Und GND.' }, { an: ['5V', 'IC.loeschen'], warum: 'Löschen gilt bei LOW. Mit 5 V bleibt es ausgeschaltet.' }, { an: ['GND', 'IC.oe'], warum: 'Bei LOW sind die Ausgänge eingeschaltet, deshalb kommt dieser Pin fest an GND.' }, { an: ['D11', 'IC.daten'], warum: 'Über Pin 11 kommen die Bits, eines nach dem anderen.' }, { an: ['D13', 'IC.takt'], warum: 'Pin 13 gibt den Takt. Bei jedem Schlag rückt alles einen Platz weiter.' }, { an: ['D12', 'IC.uebernahme'], warum: 'Mit Pin 12 sagst du: Jetzt anzeigen.' },
    ...alle.flatMap((i) => [{ an: [`IC.${Q[i]}`, `R${i}.1`], warum: `Ausgang Q${'ABCDEFGH'[i]} schaltet diese LED.` }, [`R${i}.2`, `L${i}.plus`], [`L${i}.minus`, 'GND']]), ['POTI.links', 'GND'], ['POTI.rechts', '5V'], { an: ['A0', 'POTI.mitte'], warum: 'A0 misst die Stellung des Drehknopfs.' }, { an: ['D2', 'T1.1'], warum: 'Pin 2 liest den Taster.' }, ['T1.2', 'GND']],
  kapitel: [
    { titel: 'Ein Chip, der sich etwas merkt', text: ['Acht LEDs an acht Pins, das geht. Aber dann bleibt am Arduino kaum noch Platz. Ein <b>Schieberegister</b> kommt mit drei Pins aus.', 'Stell dir acht Plätze in einer Reihe vor. Über die Datenleitung kommt immer nur ein Wert herein, 1 für an oder 0 für aus. Bei jedem Schlag auf der Taktleitung rücken alle einen Platz weiter und machen vorne Platz für den nächsten.', 'Nach acht Schlägen ist die Reihe voll. Erst dann sagst du über die dritte Leitung: Übernehmen. Alle Ausgänge schalten im selben Augenblick um.', 'Für den Anfang schließt du vier LEDs an.'],
      code: `${PINS}
${ZEIG}
void setup() {
${SETUP}}

void loop() {
  zeig(0b00000101);   // erstes und drittes Licht
  delay(700);
  zeig(0b00001010);   // zweites und viertes Licht
  delay(700);
}
`, erklaer: [
        [['const int DATEN = 11;', 'const int TAKT = 13;'], 'Die drei Leitungen zum Chip bekommen Namen.'],
        ['void zeig(byte muster) {', 'Ein eigener Befehl. Ein byte ist eine Zahl aus genau acht Bits, also passend für acht Ausgänge.'],
        ['digitalWrite(UEBERNAHME, LOW);', 'Übernehmen bleibt auf LOW, während die Bits hineinwandern. Die Lichter ändern sich noch nicht.'],
        ['shiftOut(DATEN, TAKT, MSBFIRST, muster);', 'Schiebt alle acht Bits hinaus und schlägt dazu acht Mal den Takt. Das Bit ganz links geht zuerst und wandert am weitesten, bis zum letzten Ausgang.'],
        ['digitalWrite(UEBERNAHME, HIGH);', 'Der Wechsel auf HIGH zeigt das neue Muster an.'],
        [['pinMode(DATEN, OUTPUT);', 'pinMode(UEBERNAHME, OUTPUT);'], 'Alle drei Leitungen sind Ausgänge, der Arduino redet und der Chip hört zu.'],
        ['zeig(0b00000101);', '0b heißt: Hier kommen Nullen und Einsen. Ganz rechts steht das erste Licht, ganz links das achte.'],
        [['delay(700);', 'delay(700);'], 'Kurz stehen lassen, damit du das Muster siehst. Danach ist das andere dran.']],
      ablauf: ['shiftOut() legt das erste Bit an die Datenleitung und schaltet den Takt kurz ein und aus.', 'Das passiert acht Mal und dauert zusammen rund ein Zehntel einer Tausendstelsekunde.', 'In dieser Zeit leuchtet noch das alte Muster.', 'Dann geht Übernehmen auf HIGH, und die Ausgänge springen gemeinsam auf das neue.'],
      frage: ['Welche Lichter leuchten bei zeig(0b00001111)?', 'Die ersten vier. Rechts steht das erste Licht, von dort wird nach links gezählt.'],
      probier: 'Die Lichter wechseln sich ab. Ändere im Code eine 0 zu einer 1 und schau, welches Licht dazukommt.', seh: [['Das erste und das dritte Licht leuchten zusammen', (x) => x.an('L0') && x.an('L2') && !x.an('L1') && !x.an('L3')], ['Das zweite und das vierte Licht leuchten zusammen', (x) => x.an('L1') && x.an('L3') && !x.an('L0') && !x.an('L2')]],
      proben: [{ warte: 0, erwarte: { L0: 'blinkt', L1: 'blinkt', L2: 'blinkt', L3: 'blinkt' } }] },
    { titel: 'Bis 255 zählen', text: ['Jetzt kommen die anderen vier LEDs dazu. Am Arduino brauchst du dafür keinen einzigen Pin mehr.', 'Acht Lichter können 256 verschiedene Muster zeigen. Jedes Muster ist zugleich eine Zahl. So rechnen alle Computer: Sie haben nur Nullen und Einsen und nennen das <b>Binärsystem</b>.', 'Das erste Licht zählt 1, das zweite 2, das dritte 4, das vierte 8 und so weiter, immer doppelt so viel. Leuchten das erste und das dritte, bedeutet das 1 plus 4, also 5.'],
      code: `${PINS}
${ZEIG}
void setup() {
${SETUP}}

void loop() {
  for (int zahl = 0; zahl < 256; zahl++) {
    zeig(zahl);
    delay(150);
  }
}
`, erklaer: [
        ['for (int zahl = 0; zahl < 256; zahl++) {', 'Zählt von 0 bis 255. Größer kann eine Zahl aus acht Bits nicht werden.'],
        ['zeig(zahl);', 'Eine gewöhnliche Zahl genügt. Im Speicher besteht sie ohnehin aus Nullen und Einsen, die Lichter machen sie sichtbar.'],
        ['delay(150);', 'So schnell, dass etwas passiert, und so langsam, dass du mitlesen kannst.']],
      ablauf: ['Das erste Licht wechselt bei jeder Zahl. Es zeigt, ob sie gerade oder ungerade ist.', 'Das zweite wechselt halb so oft, das dritte noch einmal halb so oft.', 'Sind alle Lichter bis zu einer Stelle an, gehen sie beim nächsten Schritt aus und das nächste geht an. Das ist genau wie bei 99 und 100.', 'Nach 255 sind alle an, danach beginnt es wieder bei 0.'],
      frage: ['Das zweite und das vierte Licht leuchten. Welche Zahl ist das?', '2 plus 8, also 10.'],
      probier: 'Schau dem Zähler zu. Mit delay(30) kommt auch das letzte Licht nach wenigen Sekunden dran.', seh: [['Das erste Licht wechselt bei jeder Zahl', (x) => x.wechsel('L0') >= 6], ['Das vierte Licht ist dazugekommen, die Zahl ist mindestens 8', (x) => x.an('L3')], ['Das sechste Licht leuchtet, die Zahl ist mindestens 32', (x) => x.an('L5')]],
      proben: [{ warte: 0, erwarte: { L0: 'blinkt', L1: 'blinkt' } }, { warte: 4, was: 'große Zahlen erreichen die hinteren Lichter', erwarte: { L5: 'an' } }] },
    { titel: 'Das Lauflicht', text: ['Ein Licht soll von einem Ende zum anderen laufen und zurück. Du könntest acht Muster aufschreiben. Schöner ist es, das Muster zu berechnen.', 'Der Trick heißt <b>Schieben</b>. 1 << 3 bedeutet: Nimm die 1 und rück sie drei Plätze nach links. Heraus kommt 0b00001000, also leuchtet das vierte Licht.', 'Damit steht in stelle einfach die Nummer des Lichts. Eine zweite Variable merkt sich, ob es gerade hinauf- oder hinuntergeht.'],
      code: `${PINS}
int stelle = 0;       // welches Licht gerade leuchtet
int richtung = 1;     // 1 heißt weiter, -1 heißt zurück

${ZEIG}
void setup() {
${SETUP}}

void loop() {
  zeig(1 << stelle);
  delay(90);
  stelle = stelle + richtung;
  if (stelle == 0 || stelle == 7) {
    richtung = -richtung;
  }
}
`, erklaer: [
        ['int stelle = 0;', 'Merkt sich die Nummer des Lichts, von 0 bis 7. Sie steht außerhalb von loop(), sonst würde sie in jeder Runde vergessen.'],
        ['int richtung = 1;', 'Um so viel ändert sich stelle in jeder Runde.'],
        ['zeig(1 << stelle);', 'Rückt die 1 an die richtige Stelle und zeigt das Muster an.'],
        ['delay(90);', 'Bestimmt das Tempo. Kleiner heißt schneller.'],
        ['stelle = stelle + richtung;', 'Einen Platz weiter oder einen zurück.'],
        ['if (stelle == 0 || stelle == 7) {', 'Die zwei senkrechten Striche heißen oder. Gemeint ist: An einem der beiden Enden angekommen?'],
        ['richtung = -richtung;', 'Aus 1 wird -1 und umgekehrt. Das Licht dreht um.']],
      ablauf: ['stelle ist 0. 1 << 0 ist einfach 1, das erste Licht leuchtet.', 'In jeder Runde wird stelle um 1 größer, und die 1 rückt einen Platz weiter.', 'Bei 7 dreht richtung auf -1. Ab jetzt wird stelle kleiner.', 'Bei 0 dreht sie wieder um, und alles beginnt von vorne.'],
      frage: ['Was zeigt 3 << 2?', '3 ist 0b11, also zwei Lichter nebeneinander. Um zwei Plätze gerückt wird daraus 0b1100, das dritte und das vierte Licht. Probier zeig(3 << stelle) aus.'],
      probier: 'Das Licht läuft hin und her. Mach es mit delay(40) schneller.', seh: [['Das Licht ist am anderen Ende angekommen', (x) => x.an('L7')], ['Es ist umgekehrt und wieder am Anfang', (x) => x.wechsel('L7') >= 2 && x.an('L0')]],
      proben: [{ warte: 0, erwarte: { L0: 'blinkt', L4: 'blinkt', L7: 'blinkt' } }] },
    { titel: 'Die Pegelanzeige', text: ['Mit einem Drehknopf stellst du jetzt ein, wie viele Lichter leuchten. So eine Anzeige kennst du von Verstärkern.', 'Der Arduino misst die Stellung als Zahl von 0 bis 1023. Du brauchst aber 0 bis 8 Lichter. Das rechnest du mit einer Multiplikation und einer Division um.', 'Und dann noch ein Trick mit Bits: 1 << 5 ist 32, in Bits 0b100000. Ziehst du 1 ab, bleibt 31, in Bits 0b11111. Das sind genau fünf Lichter.'],
      code: `${PINS}const int POTI = A0;

${ZEIG}
void setup() {
${SETUP}}

void loop() {
  int wert = analogRead(POTI);            // 0 bis 1023
  int anzahl = wert * 9 / 1024;           // 0 bis 8
  zeig((1 << anzahl) - 1);
  delay(20);
}
`, erklaer: [
        ['const int POTI = A0;', 'Der Drehknopf hängt an einem analogen Eingang.'],
        ['int wert = analogRead(POTI);', 'Misst die Spannung am Schleifer.'],
        ['int anzahl = wert * 9 / 1024;', 'Teilt den Bereich in neun gleich große Stücke, von 0 bis 8. Zuerst wird malgenommen und dann geteilt. Umgekehrt käme immer 0 heraus, weil bei ganzen Zahlen alles nach dem Komma wegfällt.'],
        ['zeig((1 << anzahl) - 1);', 'Zuerst rückt die 1 an die Stelle hinter dem letzten Licht. Minus 1 macht daraus lauter Einsen.'],
        ['delay(20);', 'Fünfzig Mal in der Sekunde nachsehen reicht, das wirkt sofort.']],
      ablauf: ['Der Drehknopf steht auf 40 Prozent. Der Arduino misst rund 409.', '409 mal 9 durch 1024 ergibt 3,59. Bei ganzen Zahlen fällt alles nach dem Komma weg, es bleibt 3.', '1 << 3 ist 8, minus 1 ist 7. In Bits sind das 0b111, also drei Lichter.', 'Ganz rechts kommt 8 heraus. 1 << 8 ist 256, minus 1 ist 255, und alle acht leuchten.'],
      frage: ['Warum nimmt das Programm 9 und nicht 8?', 'Es gibt neun Möglichkeiten: kein Licht, ein Licht und so weiter bis acht. Mit 8 würde das letzte Licht nie leuchten.'],
      probier: 'Dreh das Potentiometer langsam von links nach rechts.', seh: [['Kein Licht, der Drehknopf steht ganz links', (x) => x.wert('POTI', 'pos') < 0.1 && zahl(x) === 0], ['Alle acht leuchten', (x) => zahl(x) === 8]],
      proben: [{ setze: { POTI: 0 }, warte: 0.3, erwarte: { L0: 'aus' } }, { setze: { POTI: 0.4 }, warte: 0.3, erwarte: { L2: 'an', L3: 'aus' } }, { setze: { POTI: 1 }, warte: 0.3, erwarte: { L0: 'an', L7: 'an' } }] },
    { titel: 'Triff die Mitte', text: ['Zum Schluss wird aus dem Lauflicht ein Spiel. Das Licht läuft hin und her, und du drückst den Taster genau dann, wenn eines der beiden <b>grünen</b> Lichter in der Mitte leuchtet.', 'Triffst du, blinken alle, und die nächste Runde läuft schneller. Drückst du daneben, bleibt das Licht kurz stehen, damit du siehst, wo du warst. Dann beginnt es wieder im Tempo vom Anfang.', 'Ein delay() würde den Taster überhören. Deshalb wartet das Programm mit einer Schleife, die währenddessen ständig nachsieht. Der Drehknopf bestimmt, wie schnell es losgeht.'],
      code: `${PINS}const int POTI = A0;
const int TASTER = 2;

int stelle = 0;       // welches Licht gerade leuchtet
int richtung = 1;     // 1 heißt weiter, -1 heißt zurück
int pause;            // Tempo, kleiner heißt schneller

${ZEIG}
// Wartet und meldet sofort, wenn in dieser Zeit gedrückt wird
bool gedruecktIn(unsigned long dauer) {
  unsigned long start = millis();
  while (millis() - start < dauer) {
    if (digitalRead(TASTER) == LOW) {
      return true;
    }
  }
  return false;
}

// Neue Runde: Der Drehknopf stellt das Tempo ein, von 220 bis 80
void neuBeginnen() {
  pause = map(analogRead(POTI), 0, 1023, 220, 80);
}

void getroffen() {
  for (int i = 0; i < 4; i++) {
    zeig(255);
    delay(120);
    zeig(0);
    delay(120);
  }
  pause = max(35, pause - 20);      // schneller, aber nie unter 35
}

void daneben() {
  delay(1200);                      // stehen lassen, zum Ärgern
  neuBeginnen();
}

void setup() {
${SETUP}  pinMode(TASTER, INPUT_PULLUP);
  neuBeginnen();
}

void loop() {
  zeig(1 << stelle);
  if (gedruecktIn(pause)) {
    if (stelle == 3 || stelle == 4) {
      getroffen();
    } else {
      daneben();
    }
    while (digitalRead(TASTER) == LOW) {
    }                               // warten, bis losgelassen ist
    delay(30);
  }
  stelle = stelle + richtung;
  if (stelle == 0 || stelle == 7) {
    richtung = -richtung;
  }
}
`, erklaer: [
        ['const int TASTER = 2;', 'Der Stopp-Knopf hängt an Pin 2.'],
        ['int pause;', 'Das Tempo steht jetzt in einer Variable, weil es sich im Spiel ändert. Einen Wert bekommt sie erst später, in setup().'],
        [['void neuBeginnen() {'], 'map() rechnet von einem Bereich in einen anderen um. Aus 0 wird 220, aus 1023 wird 80. Drehst du nach rechts, beginnt das Spiel also schneller.'],
        [['bool gedruecktIn(unsigned long dauer) {', '  return false;'], 'Wartet wie delay(), schaut dabei aber tausende Male auf den Taster. Bei einem Druck endet der Befehl sofort und antwortet mit true, sonst am Ende mit false.'],
        [['void getroffen() {', '    zeig(0);'], 'Alle Lichter blinken vier Mal. 255 heißt alle an, 0 heißt alle aus.'],
        ['pause = max(35, pause - 20);', 'Zwanzig Millisekunden kürzer. max() nimmt die größere der beiden Zahlen, damit die Pause nie unter 35 fällt.'],
        [['void daneben() {'], 'Das Licht bleibt über eine Sekunde stehen, dann beginnt es wieder mit dem Tempo vom Drehknopf.'],
        ['neuBeginnen();', 'Auch gleich beim Start, damit pause von Anfang an einen Wert hat.'],
        ['pinMode(TASTER, INPUT_PULLUP);', 'Der Taster zieht den Pin beim Drücken auf LOW.'],
        ['if (gedruecktIn(pause)) {', 'Die Pause zwischen zwei Lichtern ist zugleich die Zeit, in der du drücken kannst.'],
        ['if (stelle == 3 || stelle == 4) {', 'Gezählt wird ab 0. 3 und 4 sind das vierte und das fünfte Licht, also die beiden grünen.'],
        ['getroffen();', 'Der Befehl für einen Treffer.'],
        ['daneben();', 'Und der für alle anderen Lichter.'],
        ['while (digitalRead(TASTER) == LOW) {', 'Solange du den Taster noch hältst, passiert nichts. Sonst würde ein langer Druck gleich mehrmals zählen.'],
        ['}                               // warten', 'Die Klammern sind leer, die Schleife tut nichts außer warten.'],
        ['delay(30);', 'Ein Taster prellt beim Loslassen, er schaltet kurz hin und her. Nach 30 Millisekunden ist er ruhig.']],
      ablauf: ['Das Licht läuft wie vorher, nur steckt die Pause jetzt in gedruecktIn().', 'Drückst du, bricht das Warten sofort ab. stelle sagt, welches Licht in diesem Augenblick leuchtet.', 'Ist es 3 oder 4, blinkt alles, und pause wird kleiner. Sonst gilt wieder das Tempo vom Drehknopf.', 'Mit jedem Treffer ist jedes Licht 20 Millisekunden kürzer an. Schneller als 35 wird es nie.'],
      frage: ['Warum kann man nicht schummeln, indem man den Taster einfach hält?', 'Beim ersten Licht nach dem Drücken zählt der Druck sofort, meist daneben. Danach wartet das Programm, bis du losgelassen hast.'],
      probier: 'Drück den Taster, wenn ein grünes Licht leuchtet. Zu leicht? Dreh das Potentiometer nach rechts, bevor du das nächste Mal danebendrückst.', seh: [['Getroffen, alle acht Lichter blinken', (x) => zahl(x) === 8], ['Du hast auch einmal danebengedrückt', (x) => [0, 1, 2, 5, 6, 7].some((i) => x.lange(`L${i}`, 0.5))]],
      proben: [{ warte: 0, was: 'das Licht läuft', erwarte: { L0: 'blinkt', L7: 'blinkt' } }] },
  ],
  hilfe: [['Es leuchtet gar nichts', 'Prüf die Kerbe am Chip, sie muss nach links zeigen. Dann ist links oben VCC und rechts unten GND.'], ['Am echten Chip flackern die Lichter wild', 'Meist hängt Löschen oder Ausgänge ein in der Luft. Löschen gehört an 5 V, Ausgänge ein an GND.'], ['Die Lichter leuchten in der falschen Reihenfolge', 'QA sitzt allein auf der oberen Seite, neben VCC. QB bis QH liegen unten nebeneinander.']],
  weiter: ['Lass zwei Lichter von außen zur Mitte laufen und wieder zurück.', 'Häng einen Summer dazu, der bei einem Treffer piept.', 'Schließ ein zweites Schieberegister an den Ausgang Weiter an. Dann hast du sechzehn Lichter, immer noch mit drei Pins.'],
};
