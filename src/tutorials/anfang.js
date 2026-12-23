export default {
  id: 'erste-schritte', titel: 'Dein erster Arduino', art: 'Für den Einstieg', lex: ['stromkreis', 'steckbrett', 'led', 'pullup', 'pwm'],
  kurz: 'Von der ersten leuchtenden LED bis zum Licht, das du schaltest und dimmst. Du brauchst kein Vorwissen.',
  lernst: ['wie ein Steckbrett innen verbunden ist', 'warum jede LED einen Widerstand braucht', 'wie ein Programm aufgebaut ist', 'wie der Arduino einen Taster und einen Drehknopf liest'],
  teile: { R1: { typ: 'resistor', r: 220, warum: 'Der Widerstand begrenzt den Strom auf rund 14 mA. Ohne ihn brennt die LED durch.' }, LED1: { typ: 'led', color: 'rot', warum: 'Das lange Bein ist Plus und steckt in derselben Reihe wie der Widerstand. Das kurze Bein geht weiter zu GND.' }, T1: { typ: 'button', stufe: 2, warum: 'Der Taster sitzt über der Rinne in der Mitte. Beim Drücken verbindet er die linke mit der rechten Seite.' }, POTI: { typ: 'pot', pos: 0.7, stufe: 4, warum: 'Der Drehknopf teilt die 5 V auf. Am mittleren Bein kommt je nach Stellung mehr oder weniger davon heraus.' } },
  verbindungen: [{ an: ['D9', 'R1.1'], warum: 'Pin 9 versorgt die LED. Er kann die 5 V ein- und ausschalten.' }, ['R1.2', 'LED1.plus'], ['LED1.minus', 'GND'], { an: ['D2', 'T1.1'], warum: 'Pin 2 schaut nach, ob der Taster gedrückt ist.' }, ['T1.2', 'GND'], ['POTI.links', 'GND'], ['POTI.rechts', '5V'], { an: ['A0', 'POTI.mitte'], warum: 'A0 ist ein analoger Eingang. Er misst, wie viel Spannung am mittleren Bein liegt.' }],
  kapitel: [
    { titel: 'Eine LED leuchtet', text: ['Strom fließt nur, wenn er im Kreis laufen kann: vom Pluspol durch deine Teile und zurück zum Minuspol. Beim Arduino ist ein Pin dein Plus und GND dein Minus.', 'Auf dem Steckbrett sind immer die fünf Löcher einer Reihe innen verbunden. Teile, die in derselben Reihe stecken, berühren sich also schon, ganz ohne Kabel. Die langen Schienen am Rand sind über die ganze Länge verbunden.'],
      code: `void setup() {
  pinMode(9, OUTPUT);     // Pin 9 gibt Spannung aus
  digitalWrite(9, HIGH);  // einschalten: 5 V
}

void loop() {
}
`, erklaer: [['pinMode(9, OUTPUT);', 'Sagt dem Arduino, dass Pin 9 etwas ausgeben soll. Sonst wäre er ein Eingang.'], ['digitalWrite(9, HIGH);', 'Legt 5 V an den Pin. Mit LOW wären es 0 V.']],
      probier: 'Die LED leuchtet sofort. Schalte auf „Strom“ und schau zu, wie er vom Pin durch den Widerstand und die LED zu GND läuft.', seh: [['Die LED leuchtet', (x) => x.an('LED1')]],
      proben: [{ erwarte: { LED1: 'an' } }] },
    { titel: 'Die LED blinkt', text: ['Jedes Arduino-Programm hat zwei Teile. setup() läuft einmal beim Start. loop() läuft danach immer wieder von vorne, so schnell es geht.', 'Zum Blinken musst du nur ein- und ausschalten und dazwischen warten. Am Aufbau ändert sich nichts, nur am Code.'],
      code: `const int LED = 9;        // ab hier heißt Pin 9 einfach LED

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  digitalWrite(LED, HIGH);
  delay(500);             // 500 Millisekunden warten
  digitalWrite(LED, LOW);
  delay(500);
}
`, erklaer: [['const int LED = 9;', 'Gibt der Zahl 9 einen Namen. Steckst du die LED später um, änderst du nur diese eine Zeile.'], ['delay(500);', 'Wartet eine halbe Sekunde. In dieser Zeit macht der Arduino nichts anderes.']],
      probier: 'Ändere eine der beiden Zahlen bei delay() auf 50. Dann blitzt die LED nur noch kurz.', seh: [['Die LED geht an und wieder aus', (x) => x.wechsel('LED1') >= 3]], proben: [{ erwarte: { LED1: 'blinkt' } }] },
    { titel: 'Licht auf Knopfdruck', text: ['Jetzt soll der Arduino auf dich reagieren. Dazu kommt ein Taster zwischen Pin 2 und GND.', 'Ist der Taster offen, hinge der Pin eigentlich in der Luft und würde zufällige Werte lesen. INPUT_PULLUP schaltet im Arduino einen Widerstand nach 5 V dazu. Losgelassen liest du deshalb HIGH, gedrückt LOW. Das wirkt anfangs verkehrt, ist aber überall so üblich.'],
      code: `const int LED = 9;
const int TASTER = 2;

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(TASTER, INPUT_PULLUP);
}

void loop() {
  if (digitalRead(TASTER) == LOW) {  // LOW bedeutet gedrückt
    digitalWrite(LED, HIGH);
  } else {
    digitalWrite(LED, LOW);
  }
}
`, erklaer: [['pinMode(TASTER, INPUT_PULLUP);', 'Pin 2 wird ein Eingang und bekommt innen einen Widerstand nach 5 V.'], ['if (digitalRead(TASTER) == LOW) {', 'Fragt, ob der Taster gedrückt ist. Wenn ja, läuft der erste Block, sonst der bei else.']],
      probier: 'Klick auf den Taster und halte ihn gedrückt.', seh: [['Losgelassen ist die LED dunkel', (x) => !x.gedrueckt('T1') && !x.an('LED1')], ['Gedrückt leuchtet sie', (x) => x.gedrueckt('T1') && x.an('LED1')]],
      proben: [{ erwarte: { LED1: 'aus' } }, { setze: { T1: true }, erwarte: { LED1: 'an' } }, { setze: { T1: false }, erwarte: { LED1: 'aus' } }] },
    { titel: 'Einmal drücken, an bleibt an', text: ['Ein Lichtschalter merkt sich seinen Zustand. Dein Programm kann das auch: Eine Variable speichert, ob das Licht gerade an ist.', 'Wichtig ist, nur auf den Moment des Drückens zu reagieren und nicht auf die ganze Zeit, in der der Taster unten ist. Dafür merkt sich das Programm auch, wie der Taster beim letzten Durchlauf stand.', 'Echte Taster prellen: Die Kontakte federn ein paar Tausendstelsekunden nach. Die kurze Pause am Ende überbrückt das.'],
      code: `const int LED = 9;
const int TASTER = 2;

bool licht = false;    // ist das Licht gerade an?
bool vorher = HIGH;    // so stand der Taster zuletzt

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(TASTER, INPUT_PULLUP);
}

void loop() {
  bool jetzt = digitalRead(TASTER);
  if (jetzt == LOW && vorher == HIGH) {  // gerade erst gedrückt
    licht = !licht;                      // aus an wird aus, aus aus wird an
  }
  vorher = jetzt;
  digitalWrite(LED, licht);
  delay(20);                             // Prellen überbrücken
}
`, erklaer: [['bool licht = false;', 'Eine Variable vom Typ bool kennt nur true und false. Weil sie außerhalb von loop() steht, bleibt ihr Wert erhalten.'], ['if (jetzt == LOW && vorher == HIGH) {', 'Stimmt nur in dem einen Moment, in dem der Taster nach unten geht. && bedeutet „und“.'], ['licht = !licht;', 'Das Rufzeichen dreht den Wert um.']],
      probier: 'Klick den Taster kurz an und lass ihn wieder los. Mit dem nächsten Klick geht das Licht aus.', seh: [['Das Licht bleibt an, obwohl der Taster losgelassen ist', (x) => !x.gedrueckt('T1') && x.an('LED1')], ['Mit dem nächsten Druck geht es wieder aus', (x) => x.wechsel('LED1') >= 2 && !x.an('LED1')]],
      proben: [{ setze: { T1: true } }, { setze: { T1: false }, erwarte: { LED1: 'an' } }, { setze: { T1: true } }, { setze: { T1: false }, erwarte: { LED1: 'aus' } }] },
    { titel: 'Heller und dunkler', text: ['Ein Pin kann nur 0 V oder 5 V ausgeben, nichts dazwischen. Zum Dimmen schaltet der Arduino die LED rund 490 Mal in der Sekunde ein und aus. Dein Auge sieht nur den Durchschnitt. Das heißt PWM und geht an den Pins mit der Welle: 3, 5, 6, 9, 10 und 11.', 'Wie hell es wird, bestimmst du mit einem Drehknopf. Der Arduino misst seine Spannung an A0 und macht daraus eine Zahl von 0 bis 1023.'],
      code: `const int LED = 9;
const int TASTER = 2;
const int POTI = A0;

bool licht = true;
bool vorher = HIGH;

void setup() {
  pinMode(LED, OUTPUT);
  pinMode(TASTER, INPUT_PULLUP);
}

void loop() {
  bool jetzt = digitalRead(TASTER);
  if (jetzt == LOW && vorher == HIGH) {
    licht = !licht;
  }
  vorher = jetzt;

  int knopf = analogRead(POTI);                  // 0 bis 1023
  int helligkeit = map(knopf, 0, 1023, 0, 255);  // umrechnen auf 0 bis 255
  if (licht) {
    analogWrite(LED, helligkeit);
  } else {
    analogWrite(LED, 0);
  }
  delay(20);
}
`, erklaer: [['int knopf = analogRead(POTI);', 'Misst die Spannung am Drehknopf. 0 V ergeben 0, 5 V ergeben 1023.'], ['map(knopf, 0, 1023, 0, 255)', 'Rechnet den großen Bereich auf den kleinen um, weil analogWrite() nur bis 255 geht.'], ['analogWrite(LED, helligkeit);', 'Bei 128 ist der Pin die halbe Zeit eingeschaltet, bei 255 durchgehend.']],
      probier: 'Wähl das Potentiometer aus und dreh daran. Im Oszilloskop siehst du an Pin 9, wie die Pulse breiter und schmaler werden.', seh: [['Weit zurückgedreht leuchtet die LED nur schwach', (x) => x.wert('POTI', 'pos') < 0.3 && x.strom('LED1') < 0.006 && x.strom('LED1') > 0], ['Voll aufgedreht leuchtet sie hell', (x) => x.wert('POTI', 'pos') > 0.9 && x.strom('LED1') > 0.01]],
      proben: [{ setze: { POTI: 0.2 }, erwarte: { LED1: 'an' } }, { setze: { POTI: 1 }, erwarte: { LED1: 'an' } }, { setze: { T1: true } }, { setze: { T1: false }, erwarte: { LED1: 'aus' } }] },
  ],
  hilfe: [['Die LED bleibt dunkel', 'Prüf, ob das lange Bein beim Widerstand steckt und ob GND mit der blauen Schiene verbunden ist.'], ['Die LED leuchtet dauernd', 'Dann fehlt oft das INPUT_PULLUP oder der Taster sitzt um 90 Grad verdreht.'], ['Am echten Arduino kommt der Code nicht an', 'Wähl in der Arduino IDE unter Werkzeuge das Board Arduino Uno und den richtigen Port.']],
  weiter: ['Häng eine zweite LED mit eigenem Widerstand an Pin 10 und lass die beiden abwechselnd leuchten.', 'Lass das Licht nach zehn Sekunden von selbst ausgehen. Die Funktion millis() hilft dir dabei.'],
};
