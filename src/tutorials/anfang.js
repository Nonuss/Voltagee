export default {
  id: 'erste-schritte', titel: 'Dein erster Arduino', art: 'Für den Einstieg', grund: true, lex: ['stromkreis', 'led', 'variable', 'bedingung', 'pullup', 'pwm'],
  kurz: 'Von der ersten leuchtenden LED bis zum Licht, das du schaltest und dimmst. Du brauchst kein Vorwissen.',
  lernst: ['was Strom und Spannung sind und wie ein Steckbrett innen verbunden ist', 'warum jede LED einen Widerstand braucht', 'wie ein Programm aufgebaut ist und was jede Zeile macht', 'wie der Arduino einen Taster und einen Drehknopf liest'],
  teile: { R1: { typ: 'resistor', r: 220, warum: 'Der Widerstand begrenzt den Strom auf rund 13 mA. Ohne ihn brennt die LED durch.' }, LED1: { typ: 'led', color: 'rot', warum: 'Das lange Bein ist Plus und steckt in derselben Reihe wie der Widerstand. Das kurze Bein geht weiter zu GND.' }, T1: { typ: 'button', stufe: 2, warum: 'Der Taster sitzt über der Rinne in der Mitte. Beim Drücken verbindet er die linke mit der rechten Seite.' }, POTI: { typ: 'pot', pos: 0.7, stufe: 4, warum: 'Der Drehknopf teilt die 5 V auf. Am mittleren Bein kommt je nach Stellung mehr oder weniger davon heraus.' } },
  verbindungen: [{ an: ['D9', 'R1.1'], warum: 'Pin 9 versorgt die LED. Er kann die 5 V ein- und ausschalten.' }, ['R1.2', 'LED1.plus'], ['LED1.minus', 'GND'], { an: ['D2', 'T1.1'], warum: 'Pin 2 schaut nach, ob der Taster gedrückt ist.' }, ['T1.2', 'GND'], ['POTI.links', 'GND'], ['POTI.rechts', '5V'], { an: ['A0', 'POTI.mitte'], warum: 'A0 ist ein analoger Eingang. Er misst, wie viel Spannung am mittleren Bein liegt.' }],
  kapitel: [
    { titel: 'Eine LED leuchtet', text: ['Du bringst jetzt eine kleine Lampe zum Leuchten und schreibst dein erstes Programm dafür.', '<b>Spannung</b> ist der Antrieb, gemessen in Volt. Stell dir den Druck in einer Wasserleitung vor. <b>Strom</b> ist das, was dadurch fließt, gemessen in Ampere. Unsere LED braucht nur ein paar Tausendstel davon, also Milliampere.', 'Strom fließt nur, wenn er im Kreis laufen kann: vom Pluspol durch deine Teile und zurück zum Minuspol. Ist der Kreis irgendwo offen, fließt nirgends etwas. Bei uns ist Pin 9 das Plus und GND das Minus.', 'Der Weg ist also: Pin 9, Widerstand, LED, GND. Genau in dieser Reihenfolge baust du gleich.'],
      code: `void setup() {
  pinMode(9, OUTPUT);     // Pin 9 gibt Spannung aus
  digitalWrite(9, HIGH);  // einschalten: 5 V
}

void loop() {
}
`, erklaer: [
        ['void setup() {', 'Jedes Arduino-Programm hat zwei Teile. Alles in den geschwungenen Klammern von setup() läuft ein Mal, gleich nach dem Einschalten. Der Arduino geht dabei Zeile für Zeile von oben nach unten.'],
        ['pinMode(9, OUTPUT);', 'Ein Pin kann etwas ausgeben oder etwas messen. Hier sagst du: Pin 9 ist ein Ausgang. Ohne diese Zeile wäre er ein Eingang und könnte die LED nicht versorgen.'],
        ['digitalWrite(9, HIGH);', 'Legt 5 V an Pin 9. Er bleibt so, bis du etwas anderes sagst. Mit LOW wären es 0 V und die LED bliebe dunkel.'],
        [['void loop() {'], 'Der zweite Teil. Er würde sich endlos wiederholen, ist hier aber leer. Weglassen darfst du ihn trotzdem nicht, der Arduino verlangt beide.']],
      probier: 'Die LED leuchtet sofort. Schalte auf „Strom“ und schau zu, wie er vom Pin durch den Widerstand und die LED zu GND läuft.', seh: [['Die LED leuchtet', (x) => x.an('LED1')]],
      ablauf: ['Der Arduino startet und führt setup() aus.', 'Pin 9 wird zum Ausgang und bekommt 5 V.', 'Zwischen Pin 9 und GND liegen jetzt 5 V. Der Kreis ist geschlossen, also fließt Strom.', 'Die LED braucht davon rund 2 V. Der Rest fällt am Widerstand ab, und der lässt nur rund 13 Milliampere durch.', 'Danach läuft loop() endlos im Kreis und tut nichts. Der Pin bleibt trotzdem eingeschaltet.'],
      frage: ['Was passiert, wenn du die LED umdrehst?', 'Sie bleibt dunkel. Eine LED lässt Strom nur vom langen zum kurzen Bein durch. Kaputt geht sie davon bei 5 V nicht.'],
      proben: [{ erwarte: { LED1: 'an' } }] },
    { titel: 'Die LED blinkt', text: ['Am Aufbau ändert sich nichts. Du änderst nur das Programm, und schon macht dieselbe Schaltung etwas anderes. Das ist der große Vorteil eines Arduino.', 'Zum Blinken braucht es vier Schritte: einschalten, warten, ausschalten, warten. Und dann wieder von vorne. Für das „wieder von vorne“ ist loop() da.', 'Neu ist auch, dass der Pin einen Namen bekommt. In langen Programmen weiß niemand mehr, was die 9 war. LED versteht jeder sofort.'],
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
`, erklaer: [
        ['const int LED = 9;', 'Gibt der Zahl 9 den Namen LED. int heißt: Es ist eine ganze Zahl. const heißt: Sie ändert sich nie. Steckst du die LED später um, änderst du nur diese eine Zeile.'],
        ['pinMode(LED, OUTPUT);', 'Dasselbe wie vorhin, nur mit dem Namen. Überall, wo LED steht, setzt der Arduino die 9 ein. Es genügt ein Mal, darum steht es in setup().'],
        ['digitalWrite(LED, HIGH);', 'Schaltet die LED ein.'],
        ['delay(500);', 'Wartet 500 Millisekunden, also eine halbe Sekunde. Die LED bleibt in dieser Zeit, wie sie ist.'],
        ['digitalWrite(LED, LOW);', 'Schaltet die LED aus. Danach folgt noch eine Pause, sonst ginge sie sofort wieder an und du würdest das Aus nie sehen.']],
      probier: 'Öffne unten den Code und ändere eine der beiden Zahlen bei delay() auf 50. Dann blitzt die LED nur noch kurz.', seh: [['Die LED geht an und wieder aus', (x) => x.wechsel('LED1') >= 3]],
      ablauf: ['setup() macht Pin 9 zum Ausgang.', 'loop() schaltet ihn ein und wartet eine halbe Sekunde. Es fließt Strom, die LED leuchtet.', 'Dann schaltet loop() ihn aus. An beiden Enden der Schaltung liegen 0 V, also fließt kein Strom.', 'Nach der zweiten Pause ist loop() am Ende angekommen und beginnt wieder oben.'],
      frage: ['Was siehst du, wenn du beide Pausen löschst?', 'Die LED scheint dauernd zu leuchten, nur etwas schwächer. Sie geht dann viele Tausend Mal in der Sekunde an und aus, so schnell sieht kein Auge. Dieser Trick kommt im letzten Kapitel wieder.'],
      proben: [{ erwarte: { LED1: 'blinkt' } }] },
    { titel: 'Licht auf Knopfdruck', text: ['Bisher hat der Arduino nur etwas ausgegeben. Jetzt soll er auf dich hören. Dazu kommt ein Taster zwischen Pin 2 und GND.', 'Pin 2 wird ein Eingang: Er misst, ob gerade 5 V oder 0 V anliegen. Drückst du, verbindet der Taster ihn mit GND, das sind 0 V.', 'Und wenn du loslässt? Dann ist der Pin mit nichts verbunden. Er hängt in der Luft und fängt Störungen auf wie eine Antenne, mal liest er das eine, mal das andere. Darum schaltest du im Arduino einen Widerstand dazu, der den Pin sanft auf 5 V zieht. Er heißt Pull-up.', 'So ist immer klar, was gilt: losgelassen HIGH, gedrückt LOW. Das wirkt verkehrt herum, ist aber überall so üblich.'],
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
`, erklaer: [
        ['const int TASTER = 2;', 'Auch der Taster bekommt einen Namen für seinen Pin.'],
        ['pinMode(TASTER, INPUT_PULLUP);', 'Pin 2 wird ein Eingang. PULLUP schaltet im Chip den Widerstand nach 5 V dazu, du musst also keinen einbauen.'],
        ['if (digitalRead(TASTER) == LOW) {', 'digitalRead() schaut nach, was am Pin anliegt. == fragt, ob das LOW ist. if heißt „wenn“: Stimmt es, läuft der Block darunter.'],
        [['} else {', '  }'], 'else heißt „sonst“. Dieser Block läuft, wenn der Taster nicht gedrückt ist. Es läuft immer genau einer der beiden.']],
      probier: 'Drück auf den Taster und halt ihn gedrückt. Klickst du ihn nur kurz an, erscheint daneben der Schalter „Gedrückt halten“. Damit bleibt er unten.', seh: [['Losgelassen ist die LED dunkel', (x) => !x.gedrueckt('T1') && !x.an('LED1')], ['Gedrückt leuchtet sie', (x) => x.gedrueckt('T1') && x.an('LED1')]],
      ablauf: ['loop() fragt viele Tausend Mal in der Sekunde: Liegt an Pin 2 LOW?', 'Losgelassen zieht der Pull-up den Pin auf 5 V. Die Antwort ist nein, also wird die LED ausgeschaltet.', 'Drückst du, ist der Pin direkt mit GND verbunden. Diese Verbindung ist viel stärker als der Widerstand, also sinkt er auf 0 V.', 'Jetzt ist die Antwort ja, und die LED geht an. Für dich passiert das sofort.'],
      frage: ['Der Taster und die LED sind durch kein Kabel verbunden. Wie weiß die LED, dass du drückst?', 'Sie weiß es gar nicht. Der Arduino sieht den Taster und schaltet dann die LED. Weil das Programm dazwischensitzt, kannst du frei bestimmen, was ein Druck bewirkt.'],
      proben: [{ erwarte: { LED1: 'aus' } }, { setze: { T1: true }, erwarte: { LED1: 'an' } }, { setze: { T1: false }, erwarte: { LED1: 'aus' } }] },
    { titel: 'Einmal drücken, an bleibt an', text: ['Ein Lichtschalter merkt sich seinen Zustand. Dein Programm kann das auch, und zwar mit einer <b>Variablen</b>. Das ist ein Platz im Speicher mit einem Namen. Du legst einen Wert hinein, liest ihn später wieder und darfst ihn jederzeit ändern.', 'Hier brauchst du zwei davon. licht merkt sich, ob das Licht gerade an ist. vorher merkt sich, wie der Taster beim letzten Durchlauf stand.', 'Wozu das zweite? loop() läuft so schnell, dass ein kurzer Druck viele Durchläufe dauert. Ohne vorher würde das Licht die ganze Zeit hin- und herschalten. Du willst aber nur auf den einen Moment reagieren, in dem der Taster hinuntergeht.', 'Dazu kommt noch etwas aus der echten Welt: Die Kontakte im Taster federn beim Drücken ein paar Tausendstelsekunden nach. Das heißt Prellen. Eine kurze Pause am Ende überbrückt es.'],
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
`, erklaer: [
        ['bool licht = false;', 'Eine Variable vom Typ bool kennt nur true (wahr) und false (falsch). Am Anfang ist das Licht aus. Weil sie außerhalb von loop() steht, behält sie ihren Wert von Durchlauf zu Durchlauf.'],
        ['bool vorher = HIGH;', 'Am Anfang ist der Taster losgelassen, das bedeutet HIGH.'],
        ['bool jetzt = digitalRead(TASTER);', 'Liest den Taster ein Mal und hebt das Ergebnis auf. Diese Variable steht innerhalb von loop() und wird in jedem Durchlauf neu angelegt.'],
        ['if (jetzt == LOW && vorher == HIGH) {', '&& bedeutet „und“. Beides stimmt nur in dem einen Durchlauf, in dem der Taster gerade hinuntergegangen ist.'],
        ['licht = !licht;', 'Das Rufzeichen bedeutet „nicht“. Aus false wird true, aus true wird false.'],
        ['vorher = jetzt;', 'Was jetzt gilt, ist beim nächsten Durchlauf die Vergangenheit. Diese Zeile muss nach dem if stehen.'],
        ['digitalWrite(LED, licht);', 'true wirkt wie HIGH, false wie LOW. Deshalb kannst du die Variable direkt einsetzen.'],
        ['delay(20);', 'In diesen 20 Millisekunden schaut niemand auf den Taster. Bis dahin hat er ausgefedert.']],
      probier: 'Klick den Taster kurz an und lass ihn wieder los. Mit dem nächsten Klick geht das Licht aus.', seh: [['Das Licht bleibt an, obwohl der Taster losgelassen ist', (x) => !x.gedrueckt('T1') && x.an('LED1')], ['Mit dem nächsten Druck geht es wieder aus', (x) => x.wechsel('LED1') >= 2 && !x.an('LED1')]],
      ablauf: ['Losgelassen sind jetzt und vorher beide HIGH. Das if stimmt nicht, alles bleibt, wie es ist.', 'Du drückst: jetzt ist LOW, vorher noch HIGH. Das if stimmt, licht wechselt auf true.', 'Beim nächsten Durchlauf ist auch vorher LOW. Das if stimmt nicht mehr, egal wie lange du drückst.', 'Du lässt los: vorher wird wieder HIGH. Jetzt ist das Programm bereit für den nächsten Druck.'],
      frage: ['Was passiert, wenn du die Zeile „vorher = jetzt;“ löschst?', 'vorher bleibt für immer HIGH. Solange du drückst, stimmt das if in jedem Durchlauf und das Licht flackert alle 20 Millisekunden.'],
      proben: [{ setze: { T1: true } }, { setze: { T1: false }, erwarte: { LED1: 'an' } }, { setze: { T1: true } }, { setze: { T1: false }, erwarte: { LED1: 'aus' } }] },
    { titel: 'Heller und dunkler', text: ['Ein digitaler Pin kennt nur 0 V oder 5 V, nichts dazwischen. Zum Dimmen schaltet der Arduino die LED deshalb rund 490 Mal in der Sekunde ein und aus. Dein Auge ist dafür zu langsam und sieht nur den Durchschnitt. Ist sie die halbe Zeit an, wirkt sie dunkler.', 'Das heißt <b>PWM</b> und geht nur an den Pins mit der Welle: 3, 5, 6, 9, 10 und 11.', 'Wie hell es wird, bestimmst du mit einem Drehknopf. Er liefert eine Spannung irgendwo zwischen 0 und 5 V. Ein digitaler Eingang würde daraus nur HIGH oder LOW machen. Die <b>analogen Eingänge</b> A0 bis A5 messen genauer und liefern eine Zahl von 0 bis 1023.', 'Die LED will aber eine Zahl von 0 bis 255. Dazwischen muss das Programm also umrechnen.'],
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
`, erklaer: [
        ['const int POTI = A0;', 'A0 ist der erste analoge Eingang. Er braucht kein pinMode(), messen kann er von Haus aus.'],
        ['bool licht = true;', 'Diesmal ist das Licht am Anfang an, damit du gleich etwas siehst.'],
        ['int knopf = analogRead(POTI);', 'Misst die Spannung am mittleren Bein. 0 V ergeben 0, 2,5 V rund 512, 5 V ergeben 1023.'],
        ['int helligkeit = map(knopf, 0, 1023, 0, 255);', 'map() rechnet von einem Bereich in den anderen um. Aus 0 bis 1023 wird 0 bis 255, die Mitte bleibt dabei die Mitte.'],
        [['if (licht) {'], 'licht ist schon wahr oder falsch, ein Vergleich mit == ist deshalb nicht nötig.'],
        ['analogWrite(LED, helligkeit);', 'Startet das schnelle Ein und Aus. Bei 128 ist der Pin die halbe Zeit eingeschaltet, bei 255 durchgehend.'],
        ['analogWrite(LED, 0);', 'Null Anteil heißt dauerhaft aus.']],
      probier: 'Wähl das Potentiometer aus und dreh daran. Im Oszilloskop siehst du an Pin 9, wie die Pulse breiter und schmaler werden.', seh: [['Weit zurückgedreht leuchtet die LED nur schwach', (x) => x.wert('POTI', 'pos') < 0.3 && x.strom('LED1') < 0.006 && x.strom('LED1') > 0], ['Voll aufgedreht leuchtet sie hell', (x) => x.wert('POTI', 'pos') > 0.9 && x.strom('LED1') > 0.01]],
      ablauf: ['Du drehst am Knopf. Der Schleifer wandert, und am mittleren Bein ändert sich die Spannung.', 'analogRead() misst sie und liefert eine Zahl, zum Beispiel 512.', 'map() macht daraus 127.', 'analogWrite() schaltet Pin 9 damit jeweils die Hälfte der Zeit ein. Während „ein“ fließt der volle Strom, während „aus“ gar keiner.', 'Dein Auge mischt beides zu einem schwächeren Licht.'],
      frage: ['Wird die LED bei halber Zeit mit 2,5 V betrieben?', 'Nein. Am Pin liegen immer entweder 5 V oder 0 V. Nur der Durchschnitt sind 2,5 V. Mit echten 2,5 V würde sie wegen des Widerstands viel schwächer leuchten.'],
      proben: [{ setze: { POTI: 0.2 }, erwarte: { LED1: 'an' } }, { setze: { POTI: 1 }, erwarte: { LED1: 'an' } }, { setze: { T1: true } }, { setze: { T1: false }, erwarte: { LED1: 'aus' } }] },
  ],
  hilfe: [['Die LED bleibt dunkel', 'Prüf, ob das lange Bein beim Widerstand steckt und ob GND mit der blauen Schiene verbunden ist.'], ['Die LED leuchtet dauernd', 'Dann fehlt oft das INPUT_PULLUP oder der Taster sitzt um 90 Grad verdreht.'], ['Am echten Arduino kommt der Code nicht an', 'Wähl in der Arduino IDE unter Werkzeuge das Board Arduino Uno und den richtigen Port.']],
  weiter: ['Häng eine zweite LED mit eigenem Widerstand an Pin 10 und lass die beiden abwechselnd leuchten.', 'Lass den Taster nicht nur ein- und ausschalten, sondern zwischen aus, halb hell und ganz hell wechseln.'],
};
