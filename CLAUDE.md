# Voltagee

Lern- und Bauwerkzeug für Elektronik. Leitidee und Gestaltungswerte stehen in `KONZEPT.md`.

## Regeln
- Es muss fachlich stimmen. Neue Bauteile, Projekte und Texte immer mit Test oder Nachrechnung.
- Sichtbarer Text: Deutsch (Österreich), „du“, keine Gedankenstriche, keine Emojis, keine technischen Zusatzinfos.
- Jede fertige Änderung auf `main` pushen. `.github/workflows/seite.yml` prüft, baut und veröffentlicht nach https://nonuss.github.io/Voltagee/
- `npm install` ersetzt den Verweis `node_modules`. Danach: `rm -rf node_modules.nosync; mv node_modules node_modules.nosync && ln -s node_modules.nosync node_modules` (hält iCloud heraus).

## Aufbau
- `src/core`: Rechenkern ohne DOM. `sim.js` (Simulation, Messfenster), `elements.js` (Bauteilmodelle), `sketch.js` (Arduino-Übersetzer), `netlist`, `edit`, `terminals`.
- `src/advisor`: Helfer, der Fehler findet und Vorschläge baut.
  `passend.js` rechnet den richtigen Wert für das gewählte Teil (LED, Widerstand, Sicherung). Warnung, Tipp und Auswahl müssen denselben Wert nennen, siehe `test/passend.test.js`.
- `src/parts`: Katalog und Zeichnungen. `src/projects`: 22 Projekte.
- `src/lexikon`: Texte und Bilder zum Nachschlagen.
- `src/ui`: Werkbank, Stromansicht (`flow.js`), Bewegung und Hinweis dazu (`strom.js`), Oszilloskop (`code.js`), Messwerte als Text (`werte.js`).

## Messwerte
- Anzeigen nie aus `e.mean`, `e.rms` oder `vMean` lesen, das sind Werte eines einzelnen Bildes. Immer `src/ui/werte.js` nehmen (ganze Perioden, Effektivwert mit ~).

- Bewegung in der Stromansicht kommt nur aus `src/ui/strom.js` (`bewegung`, `jetzt`): schnelle Größen aus Messfenstern mit Schwingungsanteilen, langsame aus dem Augenblick. Der Hinweis oben links ist `lage`. Tests in `test/strom.test.js`.
- Lexikonbilder rechnen mit denselben Formeln wie die Werkbank.

## Sicherheit
- Code und Titel aus geteilten Links sind fremder Text: immer maskieren, siehe `test/sicherheit.test.js`.
