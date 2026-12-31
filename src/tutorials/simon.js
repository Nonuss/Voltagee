const KOPF = `const int LEDS[4] = {8, 9, 10, 11};
const int TASTER[4] = {2, 3, 4, 5};
`;
const L = (n, color, r, pin, w) => ({ [`LED${n}`]: { typ: 'led', color, warum: w }, [`R${n}`]: { typ: 'resistor', r, warum: r === 220 ? '220 Ω begrenzen den Strom auf rund 14 mA.' : 'Diese Farbe braucht mehr Spannung, deshalb reichen hier 150 Ω.' } });
const ZWEI = (x) => [1, 2, 3, 4].filter((n) => x.gedrueckt(`T${n}`) && x.an(`LED${n}`)).length >= 2;
export default {
  id: 'merkspiel', titel: 'Merkspiel mit Licht und Ton', art: 'Großes Projekt', lex: ['liste', 'schleife', 'taster', 'summer'],
  kurz: 'Vier Lichter spielen dir eine Folge vor, du drückst sie nach. Jede Runde kommt ein Licht dazu und es wird schneller.',
  lernst: ['wie du mit Listen vier LEDs auf einmal steuerst', 'wie du eigene Funktionen schreibst', 'wie Zufall am Arduino funktioniert', 'wie aus kleinen Bausteinen ein ganzes Spiel wird'],
  brett: '830', reihen: [['LED1', 'LED2', 'LED3', 'LED4'], ['T1', 'T2', 'T3', 'T4']],
  teile: { ...L(1, 'rot', 220, 8, 'Rot ist das erste Feld im Spiel.'), ...L(2, 'gelb', 220, 9, 'Gelb ist das zweite Feld.'), ...L(3, 'gruen', 150, 10, 'Grün ist das dritte Feld.'), ...L(4, 'blau', 150, 11, 'Blau ist das vierte Feld.'),
    T1: { typ: 'button', stufe: 1, warum: 'Der Taster für Rot.' }, T2: { typ: 'button', stufe: 1, warum: 'Der Taster für Gelb.' }, T3: { typ: 'button', stufe: 1, warum: 'Der Taster für Grün.' }, T4: { typ: 'button', stufe: 1, warum: 'Der Taster für Blau.' }, PIEZO: { typ: 'piezo', stufe: 2, warum: 'Die Scheibe im Piezo biegt sich, wenn sich die Spannung ändert. Passiert das ein paar Hundert Mal in der Sekunde, hörst du einen Ton.' } },
  verbindungen: [...[[1, 8, 'rote'], [2, 9, 'gelbe'], [3, 10, 'grüne'], [4, 11, 'blaue']].flatMap(([n, p, f]) => [{ an: [`D${p}`, `R${n}.1`], warum: `Pin ${p} schaltet die ${f} LED.` }, [`R${n}.2`, `LED${n}.plus`], [`LED${n}.minus`, 'GND'], { an: [`D${n + 1}`, `T${n}.1`], warum: `Pin ${n + 1} liest diesen Taster.` }, [`T${n}.2`, 'GND']]), { an: ['D12', 'PIEZO.1'], warum: 'Pin 12 macht den Ton.' }, ['PIEZO.2', 'GND']],
  kapitel: [
    { titel: 'Vier Lichter', text: ['Vier LEDs heißt vier Mal dasselbe: Pin, Widerstand, LED, GND. Bau sie der Reihe nach auf, dann behältst du den Überblick.', 'Im Code wären vier fast gleiche Blöcke mühsam. Stattdessen legst du die vier Pinnummern in eine <b>Liste</b> und gehst sie mit einer <b>Schleife</b> durch. Die Liste ist wie ein Regal mit vier Fächern, und i ist die Nummer des Fachs, in das du gerade greifst.', 'Grün und Blau bekommen einen kleineren Widerstand. Sie brauchen selbst rund 3 V statt 2 V, es bleibt also weniger Spannung übrig, die den Strom antreibt.'],
      code: `const int LEDS[4] = {8, 9, 10, 11};

void setup() {
  for (int i = 0; i < 4; i++) {
    pinMode(LEDS[i], OUTPUT);
  }
}

void loop() {
  for (int i = 0; i < 4; i++) {
    digitalWrite(LEDS[i], HIGH);
    delay(150);
    digitalWrite(LEDS[i], LOW);
  }
}
`, erklaer: [
        ['const int LEDS[4] = {8, 9, 10, 11};', 'Eine Liste, in der Fachsprache Array. Die 4 in der eckigen Klammer sagt, wie viele Zahlen hineinpassen. Gezählt wird ab 0, LEDS[0] ist also die 8 und LEDS[3] die 11.'],
        [['void setup() {'], 'Die Schleife macht alle vier Pins zu Ausgängen. In der ersten Runde ist i gleich 0, dann steht hier pinMode(8, OUTPUT), in der zweiten pinMode(9, OUTPUT) und so weiter.'],
        [['digitalWrite(LEDS[i], HIGH);', 'digitalWrite(LEDS[i], LOW);'], 'Ein Licht geht an, bleibt 150 Millisekunden und geht wieder aus. Weil i mit jeder Runde wächst, ist danach das nächste dran.']],
      ablauf: ['setup() geht die Liste ein Mal durch und stellt alle vier Pins ein.', 'loop() beginnt bei i gleich 0, also bei Rot an Pin 8.', 'Nach dem Ausschalten wird i um eins größer. Pin 9 ist dran, dann 10 und 11.', 'Bei i gleich 4 endet die Schleife. loop() beginnt von vorne und Rot leuchtet wieder.'],
      frage: ['Was musst du ändern, damit das Licht von Blau nach Rot läuft?', 'Nur die Reihenfolge in der Liste: {11, 10, 9, 8}. Der Rest des Programms bleibt gleich.'],
      probier: 'Die Lichter laufen von Rot bis Blau durch.', seh: [['Alle vier LEDs haben geleuchtet', (x) => [1, 2, 3, 4].every((n) => x.wechsel(`LED${n}`) >= 2)]], proben: [{ erwarte: { LED1: 'blinkt', LED2: 'blinkt', LED3: 'blinkt', LED4: 'blinkt' } }] },
    { titel: 'Jedem Licht sein Taster', text: ['Zu jeder LED kommt ein Taster. Alle vier hängen mit einer Seite an GND und mit der anderen an einem eigenen Pin.', 'Im Arduino zieht der eingebaute Widerstand jeden dieser Pins auf 5 V. Drückst du, wird der Pin mit GND verbunden und fällt auf 0 V. Gedrückt bedeutet also LOW.', 'Bevor du das Spiel schreibst, prüfst du mit einem kleinen Programm, ob jeder Taster zum richtigen Licht gehört. Das spart später viel Sucherei.'],
      code: `${KOPF}
void setup() {
  for (int i = 0; i < 4; i++) {
    pinMode(LEDS[i], OUTPUT);
    pinMode(TASTER[i], INPUT_PULLUP);
  }
}

void loop() {
  for (int i = 0; i < 4; i++) {
    bool gedrueckt = digitalRead(TASTER[i]) == LOW;
    digitalWrite(LEDS[i], gedrueckt);
  }
}
`, erklaer: [
        ['const int TASTER[4] = {2, 3, 4, 5};', 'Die zweite Liste. Sie hat dieselbe Reihenfolge wie die LEDs: Platz 0 ist Rot, Platz 3 ist Blau. So gehören LEDS[i] und TASTER[i] immer zusammen.'],
        ['pinMode(TASTER[i], INPUT_PULLUP);', 'Jeder Taster wird ein Eingang, der ohne Druck auf 5 V gezogen wird.'],
        ['bool gedrueckt = digitalRead(TASTER[i]) == LOW;', 'digitalRead() liefert LOW, wenn du drückst. Der Vergleich mit == macht daraus true oder false, und das Ergebnis wird aufgehoben.'],
        ['digitalWrite(LEDS[i], gedrueckt);', 'true schaltet die LED ein, false schaltet sie aus. Ein if brauchst du dafür nicht.']],
      ablauf: ['Die Schleife schaut den ersten Taster an und stellt gleich die erste LED passend ein.', 'Danach kommen die anderen drei dran.', 'Ein ganzer Durchgang dauert weit weniger als eine Tausendstelsekunde. Für dich sieht es aus, als würde der Arduino alle vier gleichzeitig beobachten.', 'Deshalb können auch mehrere Lichter zugleich leuchten. Jedes richtet sich nur nach seinem eigenen Taster.'],
      frage: ['Warum steht in diesem Programm kein delay()?', 'Während einer Pause schaut der Arduino auf keinen Taster. Ohne Pause reagiert er sofort.'],
      probier: 'Drück alle vier Taster nacheinander. Zwei zugleich gehen auch: Schalte bei einem „Gedrückt halten“ ein. Er bleibt unten, während du den nächsten drückst. Grün und Blau drückst du direkt auf dem Steckbrett.', seh: [...[1, 2, 3, 4].map((n) => [`${['Rot', 'Gelb', 'Grün', 'Blau'][n - 1]} leuchtet mit seinem Taster`, (x) => x.gedrueckt(`T${n}`) && x.an(`LED${n}`)]), ['Zwei Lichter leuchten gemeinsam', ZWEI]],
      proben: [{ erwarte: { LED1: 'aus', LED4: 'aus' } }, ...[1, 2, 3, 4].flatMap((n) => [{ setze: { [`T${n}`]: true }, erwarte: { [`LED${n}`]: 'an', [`LED${(n % 4) + 1}`]: 'aus' } }, { setze: { [`T${n}`]: false } }]), { setze: { T1: true, T2: true, T4: true }, was: 'drei Taster zugleich', erwarte: { LED1: 'an', LED2: 'an', LED3: 'aus', LED4: 'an' } }] },
    { titel: 'Jedem Licht sein Ton', text: ['Töne helfen beim Merken. tone() schaltet einen Pin so oft in der Sekunde um, wie du angibst. 262 Mal ergibt ein C, 523 Mal das C eine Oktave höher.', 'Zum Vorspielen brauchst du später Licht und Ton zusammen, für eine bestimmte Zeit. Dafür schreibst du dir einen eigenen Befehl, eine <b>Funktion</b>. Sie heißt zeige(), und du musst ihr nur sagen, welches Feld und wie lange.', 'Beim Drücken selbst soll nichts warten. Deshalb folgt dort jedes Licht direkt seinem Taster, und der Ton läuft nebenher.'],
      code: `${KOPF}const int TOENE[4] = {262, 330, 392, 523};  // C, E, G und hohes C
const int PIEZO = 12;

void zeige(int feld, int dauer) {
  digitalWrite(LEDS[feld], HIGH);
  tone(PIEZO, TOENE[feld]);
  delay(dauer);
  digitalWrite(LEDS[feld], LOW);
  noTone(PIEZO);
  delay(80);
}

void setup() {
  for (int i = 0; i < 4; i++) {
    pinMode(LEDS[i], OUTPUT);
    pinMode(TASTER[i], INPUT_PULLUP);
  }
  pinMode(PIEZO, OUTPUT);
  for (int i = 0; i < 4; i++) {
    zeige(i, 300);                 // jedes Feld stellt sich vor
  }
}

void loop() {
  int ton = 0;                     // 0 bedeutet Stille
  for (int i = 0; i < 4; i++) {
    bool unten = digitalRead(TASTER[i]) == LOW;
    digitalWrite(LEDS[i], unten);  // jedes Licht folgt seinem Taster
    if (unten) ton = TOENE[i];
  }
  if (ton > 0) {
    tone(PIEZO, ton);
  } else {
    noTone(PIEZO);
  }
  delay(10);
}
`, erklaer: [
        ['const int TOENE[4] = {262, 330, 392, 523};', 'Die dritte Liste: Jedes Feld bekommt seinen Ton. Die Zahlen sind Schwingungen pro Sekunde, gemessen in Hertz.'],
        ['const int PIEZO = 12;', 'Der Pin für den Ton.'],
        [['void zeige(int feld, int dauer) {'], 'Ein eigener Befehl. feld sagt, welches Licht dran ist, dauer sagt, wie lange. Er schaltet Licht und Ton ein, wartet, schaltet beides aus und macht eine kleine Pause.'],
        ['pinMode(PIEZO, OUTPUT);', 'Auch der Piezo hängt an einem Ausgang.'],
        ['zeige(i, 300);', 'Der Aufruf. Beim Einschalten stellt sich jedes Feld ein Mal vor, 300 Millisekunden lang.'],
        ['int ton = 0;', 'Merkt sich, welcher Ton gespielt werden soll. 0 steht für Stille. In jedem Durchlauf wird neu entschieden.'],
        [['bool unten = digitalRead(TASTER[i]) == LOW;', 'if (unten) ton = TOENE[i];'], 'Jedes Licht folgt sofort seinem Taster, wie im letzten Kapitel. Ist er unten, wird sein Ton vorgemerkt.'],
        [['if (ton > 0) {'], 'Wurde ein Ton vorgemerkt, klingt er. Sonst wird es still. tone() läuft im Hintergrund weiter, das Programm muss dabei nicht warten.'],
        ['delay(10);', 'Eine winzige Pause überbrückt das Prellen der Taster. Sonst kann der Ton am Anfang kurz kratzen.']],
      ablauf: ['Beim Einschalten ruft setup() vier Mal zeige() auf. Du siehst und hörst alle Felder.', 'Danach fragt loop() ständig alle vier Taster ab und stellt die Lichter ein.', 'Drückst du einen, startet tone(). Der Chip schaltet Pin 12 im Takt des Tons ein und aus, und die Scheibe im Piezo schwingt mit.', 'Hältst du zwei Taster, leuchten beide Lichter. Zu hören ist nur einer, weil der Piezo immer nur einen Ton spielen kann. Es gewinnt der Taster, der in der Liste weiter hinten steht.', 'Lässt du alles los, bleibt ton bei 0 und noTone() macht es still.'],
      frage: ['Warum benutzt loop() hier nicht einfach zeige()?', 'zeige() wartet mit delay(), bis Licht und Ton fertig sind. In dieser Zeit sieht der Arduino keinen anderen Taster. Hältst du zwei, würden die Lichter abwechselnd an und aus gehen statt gemeinsam zu leuchten.'],
      probier: 'Schalte oben den Ton ein und drück die Taster. Halt dann einen mit „Gedrückt halten“ fest und drück einen zweiten dazu. Beide Lichter leuchten.', seh: [['Beim Drücken klingt ein Ton', (x) => x.klingt() && [1, 2, 3, 4].some((n) => x.gedrueckt(`T${n}`) && x.an(`LED${n}`))], ['Zwei Lichter leuchten gemeinsam', ZWEI]], proben: [{ warte: 2, was: 'nach der Vorstellung ist es still', erwarte: { PIEZO: 'aus', LED4: 'aus' } }, { setze: { T2: true }, warte: 0.25, erwarte: { LED2: 'an', PIEZO: 'an' } }, { setze: { T2: false }, warte: 0.6, erwarte: { LED2: 'aus', PIEZO: 'aus' } }, { setze: { T1: true, T2: true }, warte: 1, was: 'zwei Taster zugleich', erwarte: { LED1: 'an', LED2: 'an', PIEZO: 'an' } }] },
    { titel: 'Das Spiel', text: ['Jetzt setzt du alles zusammen. Das Programm merkt sich eine Folge von Zahlen zwischen 0 und 3. Jede Runde hängt es eine zufällige dran, spielt die ganze Folge vor und wartet dann auf deine Tasten.', 'Echten Zufall kennt der Arduino nicht. random() rechnet eine Zahlenreihe aus, die nur zufällig aussieht und nach jedem Einschalten gleich wäre. Deshalb nimmt das Spiel den Moment deines ersten Tastendrucks als Startwert. Den triffst du nie zwei Mal auf die Mikrosekunde genau.'],
      code: `${KOPF}const int TOENE[4] = {262, 330, 392, 523};
const int PIEZO = 12;

int folge[50];
int laenge = 0;

void zeige(int feld, int dauer) {
  digitalWrite(LEDS[feld], HIGH);
  tone(PIEZO, TOENE[feld]);
  delay(dauer);
  digitalWrite(LEDS[feld], LOW);
  noTone(PIEZO);
  delay(80);
}

// Welcher Taster ist unten? -1 bedeutet keiner
int gedrueckt() {
  for (int i = 0; i < 4; i++) {
    if (digitalRead(TASTER[i]) == LOW) return i;
  }
  return -1;
}

// Lauflicht, bis jemand drückt
void warteAufStart() {
  int i = 0;
  while (true) {
    digitalWrite(LEDS[i], HIGH);
    for (int t = 0; t < 15; t++) {
      if (gedrueckt() >= 0) {
        digitalWrite(LEDS[i], LOW);
        while (gedrueckt() >= 0) delay(5);
        randomSeed(micros());
        return;
      }
      delay(10);
    }
    digitalWrite(LEDS[i], LOW);
    i = (i + 1) % 4;
  }
}

// Wartet höchstens fünf Sekunden auf einen Druck
int warteAufTaster() {
  unsigned long start = millis();
  while (millis() - start < 5000) {
    int feld = gedrueckt();
    if (feld >= 0) {
      digitalWrite(LEDS[feld], HIGH);
      tone(PIEZO, TOENE[feld]);
      delay(30);
      while (digitalRead(TASTER[feld]) == LOW) delay(5);
      digitalWrite(LEDS[feld], LOW);
      noTone(PIEZO);
      delay(50);
      return feld;
    }
    delay(5);
  }
  return -1;
}

void alleLeds(bool an) {
  for (int i = 0; i < 4; i++) digitalWrite(LEDS[i], an);
}

void verloren() {
  for (int n = 0; n < 3; n++) {
    alleLeds(HIGH);
    tone(PIEZO, 110);
    delay(250);
    alleLeds(LOW);
    noTone(PIEZO);
    delay(150);
  }
  laenge = 0;
}

void setup() {
  for (int i = 0; i < 4; i++) {
    pinMode(LEDS[i], OUTPUT);
    pinMode(TASTER[i], INPUT_PULLUP);
  }
  pinMode(PIEZO, OUTPUT);
}

void loop() {
  if (laenge == 0) warteAufStart();
  if (laenge == 50) laenge = 0;        // die Liste ist voll

  folge[laenge] = random(4);           // eine neue Zahl von 0 bis 3
  laenge++;
  delay(700);

  int tempo = max(150, 420 - laenge * 20);
  for (int i = 0; i < laenge; i++) {   // vorspielen
    zeige(folge[i], tempo);
  }
  for (int i = 0; i < laenge; i++) {   // nachdrücken lassen
    if (warteAufTaster() != folge[i]) {
      verloren();
      return;                          // loop() beginnt von vorne
    }
  }
}
`, erklaer: [
        ['int folge[50];', 'Die Liste für die Melodie, mit Platz für fünfzig Schritte. Ohne const, weil das Spiel sie selbst füllt.'],
        ['int laenge = 0;', 'So viele Schritte gelten gerade. 0 bedeutet, dass noch kein Spiel läuft.'],
        [['int gedrueckt() {'], 'Dieser Befehl gibt ein Ergebnis zurück, deshalb steht int statt void davor. return liefert die Nummer des gedrückten Tasters. Ist keiner unten, kommt −1, denn die 0 gehört schon zu Rot.'],
        [['void warteAufStart() {'], 'while (true) läuft endlos. Darin wandert das Lauflicht, und alle 10 Millisekunden wird nach einem Taster geschaut. Drückst du, wartet das Programm, bis du wieder loslässt. Dann beendet return den Befehl.'],
        ['randomSeed(micros());', 'Gibt dem Zufall seinen Startwert. micros() zählt die Mikrosekunden seit dem Einschalten.'],
        ['i = (i + 1) % 4;', 'Zählt 0, 1, 2, 3 und dann wieder 0. Das % liefert den Rest beim Teilen durch 4.'],
        [['int warteAufTaster() {'], 'Wartet höchstens fünf Sekunden auf deinen Druck. Licht und Ton bleiben an, solange du hältst. Danach kommt die Nummer des Feldes zurück, oder −1, wenn die Zeit um ist.'],
        [['void alleLeds(bool an) {'], 'Schaltet alle vier Lichter gemeinsam ein oder aus.'],
        [['void verloren() {'], 'Drei Mal blinken und tief brummen. Danach wird laenge wieder 0, und das Spiel kann neu beginnen.'],
        ['if (laenge == 0) warteAufStart();', 'Läuft kein Spiel, kommt das Lauflicht. Folgt auf das if nur ein einziger Befehl, darfst du die geschwungenen Klammern weglassen.'],
        ['if (laenge == 50) laenge = 0;', 'Mehr als fünfzig Schritte passen nicht in die Liste. Wer so weit kommt, beginnt von vorne.'],
        [['folge[laenge] = random(4);', 'delay(700);'], 'Schreibt eine Zufallszahl von 0 bis 3 an die nächste freie Stelle und macht laenge um eins größer. Dann kommt eine kurze Pause zum Aufpassen.'],
        ['int tempo = max(150, 420 - laenge * 20);', 'Mit jeder Runde wird es um 20 Millisekunden schneller, aber nie schneller als 150.'],
        [['for (int i = 0; i < laenge; i++) {   // vorspielen'], 'Spielt die ganze Folge vor. Hier ist zeige() genau richtig, denn beim Vorspielen sollst du nur zuschauen.'],
        [['for (int i = 0; i < laenge; i++) {   // nachdrücken'], 'Vergleicht jeden Druck mit der gemerkten Folge. != heißt „ist nicht gleich“. Ein Fehler oder fünf Sekunden Pause beenden das Spiel.']],
      ablauf: ['Das Lauflicht läuft, bis du einen Taster drückst und wieder loslässt.', 'Das Programm hängt eine Zufallszahl an die Folge und spielt sie vor.', 'Nun wartet es auf dich und vergleicht jeden Druck mit der Stelle in der Folge.', 'War alles richtig, beginnt loop() von vorne. laenge ist jetzt größer als 0, also geht es ohne Lauflicht mit einem Schritt mehr weiter.', 'Bei einem Fehler blinkt und brummt es, laenge wird 0 und das Lauflicht kommt zurück.'],
      frage: ['Warum fragt das Spiel nicht einfach nach zehn fertigen Zufallszahlen?', 'Dann wäre jede Runde eine neue Folge. Zum Merken musst du aber dieselbe Folge wieder hören, nur um einen Schritt länger. Deshalb bleibt die Liste stehen und wächst.'],
      probier: 'Drück einen beliebigen Taster zum Starten. Schau zu und drück die Folge nach. Drück immer nur kurz, denn das Spiel wartet, bis du loslässt.', seh: [['Das Spiel hat begonnen und spielt dir ein Licht vor', (x) => x.klingt()], ['Du hast es richtig nachgedrückt', (x) => x.toene().slice(x.toene().lastIndexOf(110) + 1).length >= 4]], proben: [{ was: 'Lauflicht vor dem Start', erwarte: { LED1: 'blinkt', PIEZO: 'aus' } }] },
  ],
  hilfe: [['Das Spiel reagiert nicht mehr', 'Schau, ob ein Taster noch auf „Gedrückt halten“ steht. Er hat dann einen gelben Ring. Das Spiel wartet, bis alle losgelassen sind.'], ['Ein Taster löst das falsche Licht aus', 'Zwei Kabel sind vertauscht. Die Taster hängen an 2, 3, 4 und 5, die LEDs in derselben Reihenfolge an 8, 9, 10 und 11.'], ['Ein Licht bleibt an, obwohl niemand drückt', 'Der Taster sitzt vermutlich verdreht. Die Seiten, die er verbindet, müssen links und rechts liegen.'], ['Das Spiel bricht sofort ab', 'Drück erst, wenn die ganze Folge vorgespielt ist.']],
  weiter: ['Zeig die erreichte Runde auf einem LCD an A4 und A5.', 'Spiel nach jeder zehnten Runde eine kleine Melodie.', 'Lass zwei Leute gegeneinander spielen, die sich abwechseln.'],
};
