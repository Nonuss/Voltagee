const KOPF = `const int LEDS[4] = {8, 9, 10, 11};
const int TASTER[4] = {2, 3, 4, 5};
`;
const L = (n, color, r, pin, w) => ({ [`LED${n}`]: { typ: 'led', color, warum: w }, [`R${n}`]: { typ: 'resistor', r, warum: r === 220 ? '220 Ω begrenzen den Strom auf rund 14 mA.' : 'Diese Farbe braucht mehr Spannung, deshalb reichen hier 150 Ω.' } });
export default {
  id: 'merkspiel', titel: 'Merkspiel mit Licht und Ton', art: 'Großes Projekt', lex: ['led', 'taster', 'summer', 'code'],
  kurz: 'Vier Lichter spielen dir eine Folge vor, du drückst sie nach. Jede Runde kommt ein Licht dazu und es wird schneller.',
  lernst: ['wie du mit Listen vier LEDs auf einmal steuerst', 'wie du eigene Funktionen schreibst', 'wie Zufall am Arduino funktioniert', 'wie aus kleinen Bausteinen ein ganzes Spiel wird'],
  brett: '830', reihen: [['LED1', 'LED2', 'LED3', 'LED4'], ['T1', 'T2', 'T3', 'T4']],
  teile: { ...L(1, 'rot', 220, 8, 'Rot ist das erste Feld im Spiel.'), ...L(2, 'gelb', 220, 9, 'Gelb ist das zweite Feld.'), ...L(3, 'gruen', 150, 10, 'Grün ist das dritte Feld.'), ...L(4, 'blau', 150, 11, 'Blau ist das vierte Feld.'),
    T1: { typ: 'button', stufe: 1, warum: 'Der Taster für Rot.' }, T2: { typ: 'button', stufe: 1, warum: 'Der Taster für Gelb.' }, T3: { typ: 'button', stufe: 1, warum: 'Der Taster für Grün.' }, T4: { typ: 'button', stufe: 1, warum: 'Der Taster für Blau.' }, PIEZO: { typ: 'piezo', stufe: 2, warum: 'Die Scheibe im Piezo biegt sich, wenn sich die Spannung ändert. Passiert das ein paar Hundert Mal in der Sekunde, hörst du einen Ton.' } },
  verbindungen: [...[[1, 8, 'rote'], [2, 9, 'gelbe'], [3, 10, 'grüne'], [4, 11, 'blaue']].flatMap(([n, p, f]) => [{ an: [`D${p}`, `R${n}.1`], warum: `Pin ${p} schaltet die ${f} LED.` }, [`R${n}.2`, `LED${n}.plus`], [`LED${n}.minus`, 'GND'], { an: [`D${n + 1}`, `T${n}.1`], warum: `Pin ${n + 1} liest diesen Taster.` }, [`T${n}.2`, 'GND']]), { an: ['D12', 'PIEZO.1'], warum: 'Pin 12 macht den Ton.' }, ['PIEZO.2', 'GND']],
  kapitel: [
    { titel: 'Vier Lichter', text: ['Vier LEDs heißt vier Mal dasselbe: Pin, Widerstand, LED, GND. Bau sie der Reihe nach auf, dann behältst du den Überblick.', 'Im Code wären vier fast gleiche Blöcke mühsam. Stattdessen legst du die Pins in eine Liste und gehst sie mit einer Schleife durch.'],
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
`, erklaer: [['const int LEDS[4] = {8, 9, 10, 11};', 'Eine Liste mit vier Zahlen. Gezählt wird ab 0, LEDS[0] ist also die 8.'], ['for (int i = 0; i < 4; i++) {', 'Wiederholt den Block für i gleich 0, 1, 2 und 3.']],
      probier: 'Die Lichter laufen von Rot bis Blau durch.', seh: [['Alle vier LEDs haben geleuchtet', (x) => [1, 2, 3, 4].every((n) => x.wechsel(`LED${n}`) >= 2)]], proben: [{ erwarte: { LED1: 'blinkt', LED2: 'blinkt', LED3: 'blinkt', LED4: 'blinkt' } }] },
    { titel: 'Jedem Licht sein Taster', text: ['Zu jeder LED kommt ein Taster. Alle vier hängen mit einem Bein an GND und mit dem anderen an einem eigenen Pin.', 'Bevor du das Spiel schreibst, prüfst du mit einem kleinen Programm, ob jeder Taster zum richtigen Licht gehört. Das spart später viel Sucherei.'],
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
`, erklaer: [['bool gedrueckt = digitalRead(TASTER[i]) == LOW;', 'Der Vergleich ergibt true oder false. Das Ergebnis lässt sich gleich an die LED weitergeben.']],
      probier: 'Drück alle vier Taster nacheinander.', seh: [1, 2, 3, 4].map((n) => [`${['Rot', 'Gelb', 'Grün', 'Blau'][n - 1]} leuchtet mit seinem Taster`, (x) => x.gedrueckt(`T${n}`) && x.an(`LED${n}`)]),
      proben: [{ erwarte: { LED1: 'aus', LED4: 'aus' } }, ...[1, 2, 3, 4].flatMap((n) => [{ setze: { [`T${n}`]: true }, erwarte: { [`LED${n}`]: 'an', [`LED${(n % 4) + 1}`]: 'aus' } }, { setze: { [`T${n}`]: false } }])] },
    { titel: 'Jedem Licht sein Ton', text: ['Töne helfen beim Merken. tone() schaltet einen Pin so oft in der Sekunde um, wie du angibst. 262 Mal ergibt ein C, 523 Mal das C eine Oktave höher.', 'Licht und Ton gehören ab jetzt immer zusammen. Deshalb bekommen sie eine eigene Funktion: zeige() macht beides und du brauchst nur zu sagen, welches Feld und wie lange.'],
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
}

void loop() {
  for (int i = 0; i < 4; i++) {
    if (digitalRead(TASTER[i]) == LOW) {
      zeige(i, 300);
    }
  }
}
`, erklaer: [['void zeige(int feld, int dauer) {', 'Eine eigene Funktion. In den Klammern stehen die Angaben, die sie beim Aufruf bekommt.'], ['tone(PIEZO, TOENE[feld]);', 'Startet den Ton. Er klingt weiter, bis noTone() kommt.']],
      probier: 'Schalte oben den Ton ein und drück die Taster. Die vier Töne passen immer zusammen.', seh: [['Beim Drücken klingt ein Ton', (x) => x.klingt()]], proben: [{ erwarte: { PIEZO: 'aus' } }, { setze: { T2: true }, warte: 0.25, erwarte: { LED2: 'an', PIEZO: 'an' } }, { setze: { T2: false }, warte: 0.6, erwarte: { LED2: 'aus', PIEZO: 'aus' } }] },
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
`, erklaer: [['int folge[50];', 'Platz für fünfzig Schritte. In laenge steht, wie viele davon gerade gelten.'], ['randomSeed(micros());', 'Setzt den Startwert für den Zufall. micros() zählt die Mikrosekunden seit dem Einschalten.'], ['int tempo = max(150, 420 - laenge * 20);', 'Mit jeder Runde wird es um 20 Millisekunden schneller, aber nie schneller als 150.'], ['if (warteAufTaster() != folge[i]) {', 'Vergleicht deinen Druck mit der gemerkten Folge. Ein Fehler oder fünf Sekunden Pause beenden das Spiel.']],
      probier: 'Drück einen beliebigen Taster zum Starten. Schau zu und drück die Folge nach.', seh: [['Das Spiel hat begonnen und spielt dir ein Licht vor', (x) => x.klingt()], ['Du hast es richtig nachgedrückt', (x) => x.toene().slice(x.toene().lastIndexOf(110) + 1).length >= 4]], proben: [{ was: 'Lauflicht vor dem Start', erwarte: { LED1: 'blinkt', PIEZO: 'aus' } }] },
  ],
  hilfe: [['Ein Taster löst das falsche Licht aus', 'Zwei Kabel sind vertauscht. Die Taster hängen an 2, 3, 4 und 5, die LEDs in derselben Reihenfolge an 8, 9, 10 und 11.'], ['Ein Licht bleibt an, obwohl niemand drückt', 'Der Taster sitzt vermutlich verdreht. Die Seiten, die er verbindet, müssen links und rechts liegen.'], ['Das Spiel bricht sofort ab', 'Drück erst, wenn die ganze Folge vorgespielt ist.']],
  weiter: ['Zeig die erreichte Runde auf einem LCD an A4 und A5.', 'Spiel nach jeder zehnten Runde eine kleine Melodie.', 'Lass zwei Leute gegeneinander spielen, die sich abwechseln.'],
};
