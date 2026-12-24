# Voltagee: Steckpläne für KI

Du entwirfst Schaltungen für Voltagee, eine Werkbank mit Arduino Uno und Steckbrett im Browser (https://nonuss.github.io/Voltagee/).
Du beschreibst nur, welche Teile es gibt und was womit verbunden ist. Löcher, Kabelwege und Kabelfarben legt Voltagee selbst fest. Danach rechnet es die Schaltung durch, führt den Code aus und meldet Fehler.

## So gehst du vor

1. Überlege dir die Schaltung und wähle die Pins.
2. Schreib den Plan als JSON.
3. Lass ihn prüfen. Bei Fehlern lies die Meldungen, verbessere den Plan und prüfe noch einmal, bis `ok` auf `true` steht.
4. Gib den ganzen Plan in einem einzigen Codeblock aus, nie nur die geänderten Stellen.

Ohne Zugriff auf einen Browser oder ein Terminal gibst du den Plan einfach aus. Der Mensch fügt ihn unter https://nonuss.github.io/Voltagee/#/agent ein und schickt dir die Meldungen zurück.

## Der Plan

```json
{
  "titel": "Licht auf Knopfdruck",
  "teile": {
    "LED1": { "typ": "led", "color": "gruen" },
    "R1": { "typ": "resistor", "r": 150 },
    "T1": { "typ": "button" }
  },
  "verbindungen": [
    ["D9", "R1.1"],
    ["R1.2", "LED1.plus"],
    ["LED1.minus", "GND"],
    ["D2", "T1.1"],
    ["T1.2", "GND"]
  ],
  "code": [
    "const int LED = 9;",
    "const int TASTER = 2;",
    "",
    "void setup() {",
    "  pinMode(LED, OUTPUT);",
    "  pinMode(TASTER, INPUT_PULLUP);",
    "}",
    "",
    "void loop() {",
    "  digitalWrite(LED, digitalRead(TASTER) == LOW ? HIGH : LOW);",
    "}"
  ],
  "proben": [
    {
      "was": "losgelassen bleibt es dunkel",
      "erwarte": {
        "LED1": "aus"
      }
    },
    {
      "was": "gedrückt leuchtet es",
      "setze": {
        "T1": "gedrückt"
      },
      "erwarte": {
        "LED1": "an"
      }
    }
  ]
}
```

- `teile`: Name und Typ. Namen bestehen aus Buchstaben und Ziffern.
- `verbindungen`: jede Zeile ist eine Verbindung mit zwei oder mehr Enden. Teile schreibst du als `Name.anschluss`, Pins als `D0` bis `D13`, `A0` bis `A5`, `GND`, `5V`, `3.3V`, `VIN`. Mehrere Verbindungen am selben Anschluss sind erlaubt.
- `reihen`: freiwillig. Teile, die der Reihe nach von links nach rechts nebeneinander sitzen sollen, zum Beispiel `[["T1", "T2", "T3"], ["LED1", "LED2", "LED3"]]`. Nimm das für Tasten, Balkenanzeigen und Lauflichter.
- `brett`: freiwillig. `"830"` nimmt gleich das große Steckbrett, sonst entscheidet Voltagee.
- `code`: der vollständige Sketch, als Text oder als Liste von Zeilen.
- `proben`: Prüfungen, die nacheinander laufen. Schreib für jede Funktion mindestens eine.
- Der Arduino ist automatisch dabei, sobald du einen seiner Pins verwendest. Ohne Arduino brauchst du eine Quelle: `battery`, `lab` oder `ac`. Steckbrett, Schienen und Kabel nennst du nie.

## Proben

- `setze` und `erwarte` nennen Teile immer beim Namen, nie nach Typ oder Pin, zum Beispiel `"setze": { "POTI1": 0.5, "US1": 40 }`.
- `setze`: Taster `"gedrückt"` oder `"los"`, Schalter `"rechts"` oder `"links"`, Potentiometer 0 bis 1, `ldr` in Lux, `ntc` und `tmp36` in °C, `sonar` in cm, `solar` in Watt je Quadratmeter, `reed` und `pir` `true` oder `false` (Magnet da, jemand bewegt sich), Joystick `"links"`, `"rechts"`, `"oben"`, `"unten"`, `"mitte"`, `"gedrückt"` oder genau `{ "x": 0.5, "y": 0 }` von -1 bis 1. Ein Taster bleibt gedrückt, bis du ihn loslässt. Er prellt dabei wie ein echter.
- Jede Probe kennt nur `was`, `setze`, `sende`, `warte` und `erwarte`, jedes höchstens einmal. Zuerst wird gesetzt und gesendet, dann gewartet, dann geprüft. Passiert etwas nacheinander, etwa erst erwärmen und dann abkühlen, schreib dafür mehrere Proben.
- `sende`: Text an den seriellen Monitor.
- `warte`: Sekunden bis zur Prüfung, ohne Angabe 0.5, höchstens 20.
- `erwarte`: `"an"`, `"aus"` oder `"blinkt"` für LED, Lampe, Summer, Piezo, Motor und Relais. Servo: Winkel `90` oder Bereich `[80, 100]`. Schrittmotor: `"an"`, solange er sich dreht, oder wie viele Grad er sich seit dem Start gedreht hat, gegen den Uhrzeigersinn positiv, zum Beispiel `[85, 95]`. LCD: ein Text, der darauf stehen muss. `"seriell"`: ein Text, der seit dem Start im Monitor aufgetaucht ist. Bei Zahlen mit Einheit wie `250 cm` sind 1 Prozent Abweichung erlaubt. `"R1.2": [2.4, 2.6]`: Spannung gegen GND in Volt.

## Bauteile

| typ | Teil | Anschlüsse | Einstellungen |
|---|---|---|---|
| battery | Batterie | plus, minus | v: 9, 1.5, 3, 6 |
| lab | Labornetzgerät | plus, minus | v: 0 bis 30 V; ilim: 0.01 bis 3 A |
| ac | Wechselspannung | 1, 2 | amp: 0.1 bis 20 V; freq: 0.2, 0.5, 1, 2, 5, 10, 50, 100, 440, 1000; shape: sinus, rechteck, dreieck; offset: -10 bis 10 V |
| solar | Solarmodul | plus, minus | sun: 1 bis 1000 W/m² |
| resistor | Widerstand | 1, 2 | r: jeder Wert der Reihe E12 von 1 Ω bis 1 MΩ, zum Beispiel 220, "4,7k" |
| pot | Potentiometer | links, mitte, rechts | pos: 0 bis 1; r: 1000, 2000, 5000, 10000, 50000, 100000 |
| elko | Elko | plus, minus | c: 0.000001, 0.0000022, 0.0000047, 0.00001, 0.000022, 0.000047, 0.0001, 0.00022, 0.00047, 0.001, 0.0022; vmax: 6.3, 10, 16, 25, 50 |
| kerko | Keramikkondensator | 1, 2 | c: 1e-11, 2.2e-11, 1e-10, 1e-9, 1e-8, 2.2e-8, 4.7e-8, 1e-7, 2.2e-7, 4.7e-7, 0.000001 |
| coil | Spule | 1, 2 | l: 0.00001, 0.0001, 0.001, 0.01, 0.1, 1 |
| trafo | Transformator | p1, p2, s1, s2 | ratio: 0.1, 0.2, 0.5, 1, 2, 5 |
| fuse | Sicherung | 1, 2 | i: 0.1, 0.2, 0.5, 1, 2, 3 |
| button | Taster | 1, 2 | hold: true oder false |
| slide | Schiebeschalter | links, mitte, rechts | on: true oder false |
| reed | Reedkontakt | 1, 2 | magnet: true oder false |
| relay | Relais 5 V | spule1, spule2, com, no, nc | keine |
| led | LED | plus, minus | color: rot, orange, gelb, gruen, blau, weiss |
| rgb | RGB-LED | rot, kathode, gruen, blau | keine |
| seg7 | Siebensegment-Anzeige | e, d, kathode, c, punkt, g, f, a, b | keine |
| lcd | LCD-Display (I2C) | gnd, vcc, sda, scl | keine |
| lamp | Glühlampe | 1, 2 | v: 3.5, 6, 12 |
| buzzer | Aktiver Summer | plus, minus | keine |
| piezo | Piezo-Lautsprecher | 1, 2 | keine |
| motor | Gleichstrommotor | plus, minus | load: true oder false |
| stepper | Schrittmotor mit Treiber | in1, in2, in3, in4, gnd, vcc | keine |
| servo | Servomotor | gnd, vcc, signal | keine |
| ldr | Lichtsensor (LDR) | 1, 2 | lux: 0.1 bis 10000 Lux |
| ntc | Temperaturfühler (NTC) | 1, 2 | temp: -20 bis 100 °C |
| tmp36 | Temperatursensor TMP36 | plus, signal, gnd | temp: -40 bis 125 °C |
| sonar | Ultraschallsensor HC-SR04 | vcc, trig, echo, gnd | dist: 2 bis 400 cm |
| pir | Bewegungsmelder HC-SR501 | vcc, signal, gnd | move: true oder false; zeit: 3, 5, 10, 30, 60, 300 |
| joystick | Joystick | gnd, vcc, x, y, taste | x: -1 bis 1; y: -1 bis 1; hold: true oder false |
| diode | Diode | plus, minus | model: 1N4007, 1N4148, 1N5819 |
| zener | Zenerdiode | plus, minus | vz: 3.3, 5.1, 6.2, 9.1, 12 |
| npn | NPN-Transistor | c, b, e | model: BC547, PN2222A |
| pnp | PNP-Transistor | c, b, e | keine |
| mosfet | MOSFET IRLZ44N | gate, drain, source | keine |
| ne555 | Timer NE555 | gnd, trigger, ausgang, reset, steuerung, schwelle, entladen, vcc | keine |
| hc595 | Schieberegister 74HC595 | qb, qc, qd, qe, qf, qg, qh, gnd, weiter, loeschen, takt, uebernahme, oe, daten, qa, vcc | keine |
| l293d | Motortreiber L293D | en12, ein1, aus1, gnd, gnd2, aus2, ein2, vmotor, en34, ein3, aus3, gnd3, gnd4, aus4, ein4, vcc | keine |
| meter | Multimeter | rot, schwarz | mode: V, A, O |

Beim NPN PN2222A und BC547 heißen die Anschlüsse immer c, b und e, Voltagee kennt die Reihenfolge der Beine.

## Regeln der Elektronik

- Jede LED braucht einen eigenen Vorwiderstand. An 5 V: Rot, Gelb und Orange 220 Ω, Grün, Blau und Weiß 150 Ω. Auch jeder Balken der Siebensegment-Anzeige braucht einen (330 Ω).
- Ein Pin liefert höchstens 20 mA, alle zusammen höchstens 200 mA.
- Motor, Relais und Lampe nie direkt an einen Pin: MOSFET mit `source` an GND, `gate` über 220 Ω an den Pin, `drain` an die Last, das andere Ende der Last an 5V. Bei Motor und Relais dazu eine Diode mit `minus` an 5V und `plus` am Drain.
- Taster zwischen Pin und GND, im Code `INPUT_PULLUP`. Gedrückt liest man LOW. Echte Taster prellen: Nach jeder erkannten Änderung mindestens 20 ms warten, bevor du wieder liest.
- Potentiometer: `rechts` an 5V, `links` an GND, `mitte` an den analogen Pin. So steigt der Wert beim Aufdrehen, und 1 ist ganz aufgedreht.
- LDR und NTC bilden mit 10 kΩ einen Spannungsteiler an einem analogen Pin.
- `analogWrite` geht nur an 3, 5, 6, 9, 10, 11. Solange `tone()` läuft, sind 3 und 11 dafür tabu, mit `Servo.h` 9 und 10.
- Schieberegister `hc595`: `vcc` und `loeschen` an 5V, `gnd` und `oe` an GND, `daten`, `takt` und `uebernahme` an je einen Pin. `shiftOut(DATEN, TAKT, MSBFIRST, wert)` legt Bit 0 an `qa` und Bit 7 an `qh`, sichtbar wird es, wenn `uebernahme` von LOW auf HIGH geht. Alle Ausgänge zusammen höchstens 70 mA: 470 Ω je LED, bei Grün, Blau und Weiß 330 Ω. Für mehr Ausgänge `weiter` an `daten` des nächsten Chips.
- Motor in beide Richtungen: `l293d` mit `vcc` und `vmotor` an 5V und `gnd` an GND, Motor zwischen `aus1` und `aus2`. `ein1` und `ein2` bestimmen die Richtung, `en12` an einem PWM-Pin die Drehzahl. Die Freilaufdioden sind eingebaut. Rund 1,5 V bleiben im Chip.
- `pir` liefert 3,3 V, solange sich jemand bewegt und danach noch so viele Sekunden wie `zeit`. `reed` zwischen Pin und GND mit `INPUT_PULLUP`, mit Magnet liest man LOW. Der Joystick braucht `gnd`, `vcc`, `x` und `y` an analogen Pins, `taste` mit `INPUT_PULLUP`. Links und oben sind 0, die Mitte liegt nur ungefähr bei 512.
- Schrittmotor `stepper`: `vcc` an 5V, `gnd` an GND, `in1` bis `in4` an vier Pins. Der Treiber ist dabei, er braucht keinen MOSFET. Mit `Stepper.h` in dieser Reihenfolge: `Stepper motor(2048, IN1, IN3, IN2, IN4);`, dann `setSpeed(10)` in `setup()`, höchstens 15. 2048 Schritte sind eine Umdrehung, positiv gegen den Uhrzeigersinn. `step()` kommt erst zurück, wenn alle Schritte getan sind. Soll nebenbei etwas anderes laufen, mach kleine Portionen.
- Ein Solarmodul `solar` liefert höchstens 183 mA und ist nur für Aufbauten ohne Arduino gedacht.
- Das LCD hängt an A4 (`sda`) und A5 (`scl`). Dann sind diese beiden Pins vergeben. Adresse 0x27, 16 Zeichen, 2 Zeilen. Starten mit `lcd.init()` und `lcd.backlight()`, das dauert eine gute Sekunde.
- Lass D0 und D1 frei, sie gehören dem seriellen Monitor.
- Der Aufbau muss auf ein Steckbrett mit 63 Spalten passen. Bis etwa 35 Teile geht das gut.

## Was der Code kann

Voltagee versteht einen Teil von C++. Zahlen verhalten sich wie am Uno: `int` hat 16 Bit, für `millis()` nimm `unsigned long`.

- Funktionen: `pinMode`, `digitalWrite`, `digitalRead`, `analogRead`, `analogWrite`, `delay`, `delayMicroseconds`, `tone`, `noTone`, `pulseIn`, `shiftOut`, `shiftIn`, `millis`, `micros`, `random`, `randomSeed`, `map`, `pow`, `sqrt`, `sin`, `cos`, `tan`, `exp`, `log`, `log10`, `floor`, `ceil`, `fabs`, `round`, `isDigit`, `isAlpha`, `bitRead`, `bit`, `attachInterrupt`, `detachInterrupt`, `digitalPinToInterrupt`, `interrupts`, `noInterrupts`, `analogReference`, `pulseInLong`, `atan`, `atan2`, `asin`, `acos`, `fmod`, `trunc`, `hypot`, `radians`, `degrees`, `isinf`, `isAlphaNumeric`, `isAscii`, `isWhitespace`, `isSpace`, `isControl`, `isGraph`, `isPrintable`, `isPunct`, `isUpperCase`, `isLowerCase`, `isHexadecimalDigit`, `tolower`, `toupper`, `toLowerCase`, `toUpperCase`, `lround`, `isnan`, `lowByte`, `highByte`, `bitSet`, `bitClear`, `bitToggle`, `bitWrite`, `snprintf`, `sprintf`, `strcmp`, `strlen`, `dtostrf`, `strcpy`, `strcat`, `itoa`, `atoi`, `atol`, `atof`, `abs`, `min`, `max`, `sq`, `constrain`, `sizeof`
- Bibliotheken: `Servo.h`, `Stepper.h`, `LiquidCrystal_I2C.h`, `EEPROM.h`, `Wire.h`
- Serial: `begin`, `print`, `println`, `available`, `read`, `parseInt`, `parseFloat`, `peek`, `end`, `readString`, `readStringUntil`, `write`, `flush`, `setTimeout`
- Servo: `attach`, `write`, `writeMicroseconds`, `read`, `detach`, `attached`
- Stepper: `setSpeed`, `step`, `version`
- LiquidCrystal_I2C: `init`, `home`, `display`, `noDisplay`, `setBacklight`, `noCursor`, `noBlink`, `cursor`, `blink`, `scrollDisplayLeft`, `scrollDisplayRight`, `autoscroll`, `noAutoscroll`, `leftToRight`, `rightToLeft`, `createChar`, `write`, `backlight`, `noBacklight`, `clear`, `setCursor`, `print`
- EEPROM: `read`, `write`, `update`, `length`, `get`, `put`
- String: `length`, `toInt`, `toFloat`, `charAt`, `indexOf`, `substring`, `equals`, `equalsIgnoreCase`, `startsWith`, `compareTo`, `reserve`, `endsWith`, `lastIndexOf`, `c_str`, `trim`, `toUpperCase`, `toLowerCase`, `replace`, `concat`, `setCharAt`, `remove`
- Erlaubt sind eigene Funktionen mit Vorgabewerten und Referenzen wie `int &x`, Felder, `struct` ohne eigene Funktionen darin, `typedef`, `enum`, `switch`, `static`, `constexpr`, `auto`, `const char*` für Text, `for (int x : feld)`, `#define` mit und ohne Klammern und `#ifdef`.
- Text und Zahl verbindest du mit `String("Wert: ") + zahl`, nie mit `"Wert: " + zahl`.
- Interrupts gehen an D2 und D3 mit `attachInterrupt(digitalPinToInterrupt(2), funktion, FALLING)`. Variablen, die darin geändert werden, brauchen `volatile`. In der Funktion kein `delay`.
- Eigene Zeichen am LCD: `byte herz[8] = {…}; lcd.createChar(0, herz); lcd.write(0);` nach `createChar` immer zuerst `setCursor`. In den Proben erscheinen sie als ◆.
- Nicht erlaubt sind andere Zeiger, `class`, `enum class`, `PROGMEM` und andere Bibliotheken.
- Umlaute auf dem LCD vermeiden, das echte Display zeigt sie falsch an. Das Gradzeichen ist `(char)223`.

## Prüfen

Mit Terminal, im Ordner des Projekts:

```
node werkzeug/plan.mjs plan.json
```

Mit Browser, in der Konsole von https://nonuss.github.io/Voltagee/:

```js
await voltagee.pruefe(plan)   // nur prüfen, liefert den Bericht
await voltagee.baue(plan)     // prüfen und auf die Werkbank legen
voltagee.plan()               // den Aufbau auf der Werkbank als Plan holen
```

Der Bericht enthält `ok`, `meldungen` mit `art`, `code`, `wo`, `text` und oft `hilfe`, dazu `proben`, `messwerte`, `lcd` und `seriell`. Bei `ok: true` steht unter `lage`, in welchem Loch jedes Bein steckt.

Als Link: `https://nonuss.github.io/Voltagee/#plan=` und dahinter der Plan als JSON, mit `encodeURIComponent` verpackt.
