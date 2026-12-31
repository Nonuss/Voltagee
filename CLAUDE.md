# Voltagee

Lern- und Bauwerkzeug für Elektronik. Leitidee und Gestaltungswerte stehen in `KONZEPT.md`.

## Regeln
- Es muss fachlich stimmen. Neue Bauteile, Projekte und Texte immer mit Test oder Nachrechnung.
- Sichtbarer Text: Deutsch (Österreich), „du“, keine Gedankenstriche, keine Emojis, keine technischen Zusatzinfos.
- Jede fertige Änderung auf `main` pushen. `.github/workflows/seite.yml` prüft, baut und veröffentlicht nach https://nonuss.github.io/Voltagee/
- `npm install` ersetzt den Verweis `node_modules`. Danach: `rm -rf node_modules.nosync; mv node_modules node_modules.nosync && ln -s node_modules.nosync node_modules` (hält iCloud heraus).

## Aufbau
- `src/core`: Rechenkern ohne DOM. `sim.js` (Simulation, Messfenster), `elements.js` (Bauteilmodelle), `sketch.js` (Arduino-Übersetzer), `netlist`, `edit`, `terminals`.
  Der Übersetzer darf nichts annehmen, was avr-gcc für den Uno ablehnt oder anders rechnet (Text + Zahl, zwei Texte mit +, `lcd.begin()`), siehe `test/sketch.test.js`. Displayzeiten in `uno.js` sind mit der echten Bibliothek gemessen (`init()` rund 1,07 s). Ohne `lcd.init()` zeigt das Display oben Kästchen wie in echt. Nach jedem Start wartet der Uno 10 ms (`ANLAUF` in `sim.js`), sonst wäre der erste Messwert 0.
  `edit.js`: Beim Verschieben bleiben eingesteckte und angeklemmte Enden von Teilen mit Kabeln, wo sie sind (`test/edit.test.js`).
- `src/advisor`: Helfer, der Fehler findet und Vorschläge baut.
  `passend.js` rechnet den richtigen Wert für das gewählte Teil (LED, Widerstand, Sicherung). Warnung, Tipp und Auswahl müssen denselben Wert nennen, siehe `test/passend.test.js`.
  `richtung.js` dreht falsch gesteckte LEDs und Summer nach jeder Änderung um. Von Hand Umgepoltes trägt `fest: true` und bleibt.
- `src/agent`: Agentenmodus für KI (`#/agent`, `window.voltagee`, `#plan=`, `werkzeug/plan.mjs`). `plan.js` liest Pläne, `legen.js` legt und verdrahtet sie, `pruefen.js` simuliert und meldet, `anleitung.js` ist der Text für die KI.
  Taster prellen in den Proben (`PRELLEN` in `pruefen.js`), unbekannte Felder in Proben sind Fehler, Zahlen mit Einheit dürfen 1 Prozent abweichen.
  Nach Änderungen an Katalog, Arduino-Befehlen oder Anleitung: `npm run anleitung` (schreibt `public/agent.md`).
- `src/raetsel` und `src/ui/raetsel.js`: 18 kaputte Aufbauten zum Fehlersuchen, jeder mit Lösung und Test. `src/ui/schritt.js`: Programm Zeile für Zeile.
- `src/nachbau/liste.js` (ohne DOM) und `src/ui/nachbau.js` (`#/nachbauen`): Einkaufsliste mit Farbringen, Steckplan, Prüfliste, Programm als Datei. Häkchen hängen an Löchern, nicht an Nummern.
- `src/ui/lernen.js`, `src/kurs` (`#/lernen/<id>/<Kapitel>`): der Kurs zum Lesen. `src/tutorials/grund` sind neun Grundlagen ohne Arduino, `src/tutorials/lektionen` die Lektionen zu allen Arduino-Kapiteln (werden in `index.js` in die Kapitel gemischt). Jedes Kapitel braucht `warum` (Frage), `kern` (kurze Antwort) und `lektion` (Bausteine `h`, `bild`, `kette`, `rechne`, `formel`, `irrtum`, `merk`, `teil`, `film`), dazu möglichst `regler` und `jetzt` (Rechnung neben der Werkbank, `messen.js`). Nie nur sagen, dass etwas so ist, immer die Ursache nennen.
  Verweise: `[[poti|Text]]` ins Nachschlagewerk, `[[kurs:poti/0|Text]]` in ein Kapitel (ab 0 gezählt). `test/kurs.test.js` prüft Verweise, rechnet jede Rechnung nach und vergleicht Bilder und Filme mit dem Rechenkern.
  Filme (`filme.js`, `film.js`) sind gezeichnet, nicht aufgenommen: Szenen mit Dauer, Text und Zeichenfunktion.
- `src/tutorials`: Tutorials in Kapiteln, je Datei Teile, Verbindungen, Code, Ziele (`seh`) und Proben. Nach Änderungen an Teilen oder Verbindungen: `npm run legen` oder `npm run legen <id>` (schreibt `aufbau.json`). Ablauf in `src/ui/tutorial.js`.
  Jedes Kapitel braucht `erklaer` für jede neue Codezeile (Text oder `[Anfang, Ende]`, siehe `stelle` in `woerter.js`), `ablauf` (was gerade passiert, Ursache für Ursache) und `frage` mit Antwort. `bauteile.js` erklärt jedes Bauteil, `woerter.js` jedes Wort im Code. Tests melden, was fehlt.
  Tutorials ohne Arduino tragen `ohne: true`. Die Tests stehen in `tutorials.test.js` und geteilt in `tutorials-a/b.test.js`, die gemeinsame Hilfe in `test/hilfe`.
  Programme mit mehreren Tastern müssen auch dann stimmen, wenn mehrere gehalten werden (`Gedrückt halten`).
- `src/parts`: Katalog und Zeichnungen. Neue Teile brauchen einen Test in `test/teile.test.js` mit Datenblattwerten. `src/projects`: 31 Projekte. Kein Teil darf auf einem anderen liegen, immer im Browser ansehen.
- `src/core/text.js` (String), `lcd.js` (HD44780), Schrittmotor in `elements.js` (`Stepper`, 28BYJ-48 nach Datenblatt). Der Übersetzer kennt auch struct, Referenzen, Makros, Interrupts, EEPROM und `Stepper.h`. Der EEPROM überlebt `resetUno()`, aber nicht `open()`.
- `src/lexikon`: Texte und Bilder zum Nachschlagen, Gruppe „Programmieren“ in `bilder/prog.js`. `test/lexikon.test.js` prüft Verweise und rechnet die Bilder nach. `figur.js` zeigt die bewegten Bilder, auch in den Tutorials.
- `src/ui`: Werkbank (`stage.js`, mehrere Finger drücken mehrere Taster, `mehr`), Stromansicht (`flow.js`), Bewegung und Hinweis dazu (`strom.js`), Oszilloskop (`code.js`), Messwerte als Text (`werte.js`), ruhige Meldungen (`ruhe.js`, nichts darf im Takt des Stroms wechseln).

- In Tutorials und Projekten meldet sich der Helfer erst, wenn alles steckt, und nur bei Fehler oder Warnung (`raet`, `helfer` in `panels.js`). Bei der Fehlersuche bleibt er still.
- Die wichtigste Meldung steht groß auf voller Fläche (`kopf`, `art`, `melden` in `panels.js`): rot für falsch, dunkel für „fehlt noch“ (`fehlt: true` in `advise`) und Warnungen. Das Teil dazu ist auf der Werkbank umrandet (`mark` in `stage.js`), am Handy steht der Streifen `.melde` über der unteren Leiste. Titel sind ganze Sätze, die auch groß gut klingen. Findet der Helfer nichts, heißt es „Kein Fehler gefunden“, nie „Funktioniert“.

## Messwerte
- Anzeigen nie aus `e.mean`, `e.rms` oder `vMean` lesen, das sind Werte eines einzelnen Bildes. Immer `src/ui/werte.js` nehmen (ganze Perioden, Effektivwert mit ~).

- Bewegung in der Stromansicht kommt nur aus `src/ui/strom.js` (`bewegung`, `jetzt`): schnelle Größen aus Messfenstern mit Schwingungsanteilen, langsame aus dem Augenblick. Der Hinweis oben links ist `lage`. Tests in `test/strom.test.js`.
- Lexikonbilder rechnen mit denselben Formeln wie die Werkbank.

## Sicherheit
- Code und Titel aus geteilten Links sind fremder Text: immer maskieren, siehe `test/sicherheit.test.js`.
