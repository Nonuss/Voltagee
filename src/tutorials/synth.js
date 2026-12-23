const LESEN = `// Welche Taste ist gedrückt? -1 bedeutet keine
int taste() {
  int wert = analogRead(TASTEN);
  if (wert > 976) return 0;
  if (wert > 852) return 1;
  if (wert > 673) return 2;
  if (wert > 469) return 3;
  if (wert > 180) return 4;
  return -1;
}
`;
const K = (n, w) => ({ typ: 'button', warum: w });
export default {
  id: 'synthesizer', titel: 'Mini-Synthesizer', art: 'Großes Projekt', lex: ['spannungsteiler', 'adc', 'frequenz'],
  kurz: 'Fünf Tasten an einem einzigen Pin, ein Drehknopf für die Tonhöhe und eine Aufnahme, die deine Melodie wieder abspielt.',
  lernst: ['wie fünf Tasten mit nur einem Pin auskommen', 'was ein Spannungsteiler ist', 'wie Töne und Oktaven zusammenhängen', 'wie du eine Aufnahme speicherst und abspielst'],
  brett: '830', reihen: [['K1', 'K2', 'K3', 'K4', 'K5', 'REC', 'PLAY']],
  teile: { RU: { typ: 'resistor', r: 10000, warum: 'Er zieht den Eingang auf 0 V, wenn keine Taste gedrückt ist.' }, K1: K(1, 'Die erste Taste verbindet A0 direkt mit 5 V.'), RA: { typ: 'resistor', r: 1000, warum: 'Der erste Widerstand der Kette. Ab der zweiten Taste muss der Strom durch ihn hindurch.' }, K2: K(2, 'Die zweite Taste.'), RB: { typ: 'resistor', r: 2200, warum: 'Der zweite Widerstand der Kette.' }, K3: K(3, 'Die dritte Taste.'), RC: { typ: 'resistor', r: 4700, warum: 'Der dritte Widerstand der Kette.' }, K4: K(4, 'Die vierte Taste.'), RD: { typ: 'resistor', r: 10000, warum: 'Der letzte Widerstand der Kette.' }, K5: K(5, 'Die fünfte Taste. Hier muss der Strom durch alle vier Widerstände.'), PIEZO: { typ: 'piezo', stufe: 1, warum: 'Er macht aus schnellen Spannungswechseln einen Ton.' }, POTI: { typ: 'pot', pos: 0.4, stufe: 1, warum: 'Damit wählst du die Tonlage.' }, REC: { typ: 'button', stufe: 2, warum: 'Startet und beendet die Aufnahme.' }, PLAY: { typ: 'button', stufe: 2, warum: 'Spielt die Aufnahme ab.' }, RL: { typ: 'resistor', r: 220, stufe: 2, warum: 'Vorwiderstand für die Aufnahme-LED.' }, LED1: { typ: 'led', color: 'rot', stufe: 2, warum: 'Leuchtet, solange aufgenommen wird.' } },
  verbindungen: [{ an: ['A0', 'RU.1', 'K1.2', 'K2.2', 'K3.2', 'K4.2', 'K5.2'], warum: 'Alle fünf Tasten führen zu diesem einen Eingang.' }, ['RU.2', 'GND'], ['5V', 'K1.1', 'RA.1'], { an: ['RA.2', 'K2.1', 'RB.1'], warum: 'Verbindet die Kette mit der zweiten Taste.' }, { an: ['RB.2', 'K3.1', 'RC.1'], warum: 'Verbindet die Kette mit der dritten Taste.' }, { an: ['RC.2', 'K4.1', 'RD.1'], warum: 'Verbindet die Kette mit der vierten Taste.' }, { an: ['RD.2', 'K5.1'], warum: 'Das Ende der Kette führt zur fünften Taste.' }, { an: ['D8', 'PIEZO.1'], warum: 'Pin 8 gibt den Ton aus.' }, ['PIEZO.2', 'GND'], ['POTI.links', 'GND'], ['POTI.rechts', '5V'], { an: ['A1', 'POTI.mitte'], warum: 'A1 misst die Stellung des Drehknopfs.' }, { an: ['D2', 'REC.1'], warum: 'Pin 2 liest die Aufnahmetaste.' }, ['REC.2', 'GND'], { an: ['D3', 'PLAY.1'], warum: 'Pin 3 liest die Abspieltaste.' }, ['PLAY.2', 'GND'], { an: ['D4', 'RL.1'], warum: 'Pin 4 schaltet die Aufnahme-LED.' }, ['RL.2', 'LED1.plus'], ['LED1.minus', 'GND']],
  kapitel: [
    { titel: 'Fünf Tasten, ein Pin', text: ['Mit einem Pin pro Taste wäre der Arduino schnell voll. Hier hilft ein Trick: Jede Taste führt über unterschiedlich viele Widerstände zu 5 V. Zusammen mit den 10 kΩ nach GND ergibt das einen Spannungsteiler, und jede Taste erzeugt eine andere Spannung.', 'Bei der ersten Taste misst A0 die vollen 5 V. Bei der letzten liegen 17,9 kΩ dazwischen, übrig bleiben rund 1,8 V. Der Arduino erkennt am Messwert, welche Taste es war.'],
      code: `const int TASTEN = A0;

${LESEN}
void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.print(analogRead(TASTEN));
  Serial.print("  Taste ");
  Serial.println(taste());
  delay(200);
}
`, erklaer: [['if (wert > 852) return 1;', 'Die Grenzen liegen immer genau zwischen zwei Messwerten. Die Tasten ergeben etwa 1023, 930, 775, 572 und 367.'], ['Serial.println(taste());', 'Schickt den Wert zum Computer. Unten im seriellen Monitor kannst du mitlesen.']],
      probier: 'Öffne den seriellen Monitor und drück die Tasten der Reihe nach.', seh: [1, 2, 3, 4, 5].map((n) => [`Taste ${n} wird erkannt`, (x) => x.gedrueckt(`K${n}`) && x.seriell().trimEnd().endsWith(`Taste ${n - 1}`)]),
      proben: [{ erwarte: { seriell: 'Taste -1' } }, ...[[1, '1023  Taste 0'], [2, 'Taste 1'], [3, 'Taste 2'], [4, 'Taste 3'], [5, 'Taste 4']].flatMap(([n, t]) => [{ setze: { [`K${n}`]: true }, erwarte: { seriell: t } }, { setze: { [`K${n}`]: false } }])] },
    { titel: 'Töne und Oktaven', text: ['Ein Ton ist eine schnelle Schwingung. 262 Schwingungen in der Sekunde sind ein C, 440 sind das A, nach dem Orchester stimmen. Verdoppelst du die Zahl, klingt derselbe Ton eine Oktave höher.', 'Die fünf Tasten spielen C, D, E, G und A. Diese Tonleiter heißt Pentatonik. In ihr klingt fast jede Reihenfolge gut, deshalb kannst du einfach drauflos spielen.'],
      code: `const int TASTEN = A0;
const int POTI = A1;
const int PIEZO = 8;
const int TOENE[5] = {262, 294, 330, 392, 440};  // C, D, E, G, A

${LESEN}
void setup() {
  pinMode(PIEZO, OUTPUT);
}

void loop() {
  int oktave = map(analogRead(POTI), 0, 1023, 0, 3);  // 0 bis 3
  int t = taste();
  if (t >= 0) {
    tone(PIEZO, TOENE[t] * (1 << oktave));
  } else {
    noTone(PIEZO);
  }
  delay(10);
}
`, erklaer: [['TOENE[t] * (1 << oktave)', '1 << oktave ergibt 1, 2, 4 oder 8. Jede Verdopplung ist eine Oktave höher.']],
      probier: 'Schalte oben den Ton ein, halte eine Taste und dreh am Potentiometer.', seh: [['Ein Ton klingt', (x) => x.klingt()], ['Du hast eine hohe Lage gespielt', (x) => x.toene().some((f) => f > 1000)]],
      proben: [{ erwarte: { PIEZO: 'aus' } }, { setze: { K3: true }, erwarte: { PIEZO: 'an' } }, { setze: { K3: false }, erwarte: { PIEZO: 'aus' } }] },
    { titel: 'Aufnehmen und abspielen', text: ['Eine Melodie besteht aus Tönen und ihren Längen. Das Programm schreibt bei der Aufnahme jeden Wechsel in zwei Listen: welche Taste es war und wie lange sie gedrückt blieb. Auch Pausen zählen, sie haben die Nummer -1.', 'Der Uno hat nur 2 Kilobyte Arbeitsspeicher. Hundert Einträge brauchen davon 400 Byte, das passt gut.'],
      code: `const int TASTEN = A0;
const int POTI = A1;
const int PIEZO = 8;
const int REC = 2;
const int PLAY = 3;
const int LED = 4;
const int TOENE[5] = {262, 294, 330, 392, 440};
const int PLATZ = 100;

int noten[100];                // welche Taste, -1 ist eine Pause
unsigned int dauern[100];      // wie lange, in Millisekunden
int anzahl = 0;
bool aufnahme = false;
bool recVorher = false;
int letzte = -1;
unsigned long seit = 0;

${LESEN}
void spiele(int t) {
  if (t < 0) {
    noTone(PIEZO);
    return;
  }
  int oktave = map(analogRead(POTI), 0, 1023, 0, 3);
  tone(PIEZO, TOENE[t] * (1 << oktave));
}

// Den letzten Ton mit seiner Länge in die Listen schreiben
void merken() {
  if (anzahl >= PLATZ) return;
  noten[anzahl] = letzte;
  dauern[anzahl] = min(millis() - seit, 60000);
  anzahl++;
}

void abspielen() {
  for (int i = 0; i < anzahl; i++) {
    spiele(noten[i]);
    delay(dauern[i]);
  }
  noTone(PIEZO);
}

void setup() {
  pinMode(PIEZO, OUTPUT);
  pinMode(LED, OUTPUT);
  pinMode(REC, INPUT_PULLUP);
  pinMode(PLAY, INPUT_PULLUP);
}

void loop() {
  int t = taste();
  if (t != letzte) {                         // etwas hat sich geändert
    if (aufnahme) merken();
    letzte = t;
    seit = millis();
    spiele(t);
  }

  bool rec = digitalRead(REC) == LOW;
  if (rec && !recVorher) {                   // Aufnahme umschalten
    if (aufnahme) merken();
    aufnahme = !aufnahme;
    if (aufnahme) anzahl = 0;
    seit = millis();
    digitalWrite(LED, aufnahme);
  }
  recVorher = rec;

  if (digitalRead(PLAY) == LOW && !aufnahme) abspielen();
  delay(10);
}
`, erklaer: [['if (t != letzte) {', 'Nur bei einer Änderung passiert etwas. So steht jeder Ton genau ein Mal in der Liste.'], ['dauern[anzahl] = min(millis() - seit, 60000);', 'Die Länge ergibt sich aus der Uhrzeit jetzt minus der Uhrzeit beim letzten Wechsel. Mehr als 65 535 passt nicht in ein unsigned int, darum die Grenze.'], ['if (aufnahme) anzahl = 0;', 'Eine neue Aufnahme überschreibt die alte.']],
      probier: 'Drück die Aufnahmetaste, spiel ein paar Töne und drück sie noch einmal. Danach die Abspieltaste.', seh: [['Die Aufnahme läuft', (x) => x.an('LED1')], ['Du hast etwas aufgenommen', (x) => x.wechsel('LED1') >= 2 && !x.an('LED1')], ['Deine Melodie klingt ohne dein Zutun', (x) => x.klingt() && ![1, 2, 3, 4, 5].some((n) => x.gedrueckt(`K${n}`)) && x.wechsel('LED1') >= 2]],
      proben: [{ setze: { REC: true }, warte: 0.2 }, { setze: { REC: false }, warte: 0.3, was: 'Aufnahme läuft', erwarte: { LED1: 'an' } }, { setze: { K1: true }, erwarte: { PIEZO: 'an' } }, { setze: { K1: false }, warte: 0.3, erwarte: { PIEZO: 'aus' } }, { setze: { K4: true }, warte: 0.6 }, { setze: { K4: false }, warte: 0.2 }, { setze: { REC: true }, warte: 0.2 }, { setze: { REC: false }, warte: 0.2, was: 'Aufnahme beendet', erwarte: { LED1: 'aus' } }, { setze: { PLAY: true }, warte: 0.15 }, { setze: { PLAY: false }, warte: 0.5, was: 'die Melodie spielt von selbst', erwarte: { PIEZO: 'an' } }] },
  ],
  hilfe: [['Eine Taste spielt den falschen Ton', 'Zwei Widerstände der Kette sind vertauscht. Die Reihenfolge ist 1 kΩ, 2,2 kΩ, 4,7 kΩ und 10 kΩ.'], ['Es klingt auch ohne Taste', 'Dann fehlt der 10-kΩ-Widerstand von A0 nach GND und der Eingang hängt in der Luft.'], ['Zwei Tasten auf einmal ergeben nur einen Ton', 'Das ist bei dieser Schaltung normal. Es gilt immer die Taste mit weniger Widerstand.']],
  weiter: ['Bau mit einem Schalter eine zweite Tonleiter ein, zum Beispiel C, Es, F, G und B.', 'Lass die Aufnahme als Schleife laufen und spiel darüber.', 'Ergänze ein Vibrato, bei dem die Tonhöhe leicht schwankt.'],
};
