# Voltagee

Schaltungen mit Arduino und Steckbrett im Browser bauen und zusehen, wie der Strom fließt.

**Zur Anwendung:** https://nonuss.github.io/Voltagee/

- **Bauen:** realistisches Steckbrett, Arduino Uno und rund 40 weitere Bauteile. Der Helfer sagt, was noch fehlt, und baut es auf Wunsch gleich ein. Freie Stromkreise ohne Arduino gehen genauso.
- **Strom:** Das Licht geht aus, und du siehst an jeder Stelle, wohin wie viel Strom fließt. Mit Zeitlupe, Messwerten und Oszilloskop.
- **Nachschlagen:** 69 Begriffe von Spannung über Induktion bis zum Programmieren, jeder mit einem Bild, an dem du selbst drehen kannst.

- **Lernen:** ein Kurs mit 54 Lektionen, von der ersten Lampe bis zur Alarmanlage. Jede beantwortet eine Warum-Frage zum Lesen, danach baust du es auf der Werkbank. Fünf kurze Erklärfilme. Dazu 31 Projekte und 18 kaputte Aufbauten zum Fehlersuchen.
- **Echt nachbauen:** Einkaufsliste, Steckplan und Programm als Datei für jeden Aufbau.

## Rechnen

Der Rechenkern löst die Kirchhoffschen Regeln für jede Schaltung (Knotenanalyse mit Newton-Verfahren, Trapezregel mit Fehlerkontrolle). Arduino-Code wird übersetzt und im Takt der Schaltung ausgeführt. Die Bauteile sind Modelle: Echte Teile streuen, ein echter Aufbau kann leicht andere Werte zeigen.

## Entwickeln

```bash
npm install
npm run dev
npm test
```

Jeder Stand auf `main` wird geprüft, gebaut und veröffentlicht.

Arduino ist eine Marke der Arduino SA. Voltagee steht in keiner Verbindung zu Arduino.
