# Konzept: Voltagee

**Lesart:** Lern- und Bauwerkzeug für Elektronik, Zielgruppe Anfänger mit Arduino und Steckbrett. Funktionale Web-App, Ehrgeiz-Stufe B (Signatur-Moment, sonst zuverlässig).
**Regler:** VARIANCE 5, MOTION 6, DENSITY 6. Bewegung zeigt hier Physik, nicht Dekoration.

**Leitidee:** Voltagee ist ein Werktisch, bei dem man das Licht ausmacht und den Strom fließen sieht.

**Signatur-Moment:** Umschalten von „Bauen“ auf „Strom“. Das Licht geht aus, das Steckbrett wird durchsichtig, Ladungen wandern durch Kabel, Federn und Bauteile. Auf Wunsch kippt der Aufbau und die Spannung wird zur Höhe.

**Drei Richtungen:** sicher (Schaltplan mit Messwerten), mutig (Werktisch mit Licht aus), verrückt (Fahrt als Ladung durch das Kabel). Gewählt: mutig, weil Bauen und Verstehen am selben Ort bleiben.

**Vorbilder und übernommene Prinzipien**
- Bruno Simon, Portfolio (WebGL, fremde Branche): anfassen statt lesen.
- Shopify Editions „Renaissance“ (fremde Branche): Fachinhalte wie Ausstellungsstücke zeigen, ein Objekt je Thema.
- PhET, Falstad, Wokwi, Tinkercad Circuits: echte Simulation, sofortige Rückmeldung. Lücke dort: keiner sagt einem, was als Nächstes fehlt.

**Gestaltungswerte**
- Hell (Bauen): Matte #D5DDD9, Flächen #F4F7F5, Tinte #16211D. Dunkel (Strom): #0D1412.
- Akzent Kupfer #B4501F, im Dunkeln #F08A4B. Rot nur für Fehler, dann als volle Fläche mit großem Titel. Was nur fehlt, steht genauso groß auf Tinte.
- Messgrößen haben überall dieselbe Farbe: Spannung, Strom, Widerstand.
- Schrift: Schibsted Grotesk, Zahlen und Code Martian Mono.
- Radius 6 / 10, Raster 4 px, Symbole Phosphor.

**Physik**
- Knotenanalyse mit Newton-Verfahren, Trapezregel mit Fehlerkontrolle.
- Dioden mit Shockley-Gleichung und Bahnwiderstand (Lambert W), Bipolartransistor nach Ebers-Moll, MOSFET quadratisch.
- Kabelströme aus der Knotenregel, Ströme in den Steckbrettfedern aus den Teilsummen.
- Arduino-Code wird in Voltagee übersetzt und im Takt der Schaltung ausgeführt (int 16 Bit, PWM 490/980 Hz, ADC 10 Bit).

## Kurs (31.12.2026)
Zuerst verstehen, dann bauen. „Lernen“ ist eine eigene Ansicht mit großer Lesespalte: eine Frage als Überschrift, die kurze Antwort, dann die Ursache Schritt für Schritt, mit Bildern zum Verstellen, Rechnungen und Verweisen. Erst danach geht es auf die Werkbank. Dort ist die Teileleiste weg und die Anleitung breit, mit Reglern und einer Rechnung, die mitläuft. Der Kurs beginnt mit neun Schaltungen ohne Arduino. Filme nur dort, wo Bewegung mehr erklärt als Text (fünf Stück, gezeichnet und gerechnet, mit Text im Bild und wahlweise der Stimme des Geräts).
