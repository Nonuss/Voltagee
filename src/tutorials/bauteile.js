// So erklären die Tutorials jedes Bauteil, wenn es zum ersten Mal vorkommt:
// [was es ist, wie es funktioniert, worauf du achtest], dazu das bewegte Bild aus dem Nachschlagewerk
export const BAUTEIL = {
  uno: { lex: 'arduino', text: [
    'Der Arduino ist ein kleiner Computer auf einer Platine. Der schwarze Chip führt dein Programm aus. Die Buchsen am Rand heißen Pins, über sie spricht der Chip mit deinen Teilen.',
    'Ein Pin kann ein Ausgang sein. Dann legt der Chip dort 0 V oder 5 V an. Oder er ist ein Eingang, dann misst der Chip, was von außen kommt. Welche Rolle ein Pin spielt, bestimmst du im Programm.',
    'GND ist der Minuspol. Es gibt ihn mehrfach, alle GND-Buchsen sind innen verbunden. Ein Pin soll höchstens 20 Milliampere liefern. Für eine LED reicht das, für einen Motor nicht.'] },
  board: { lex: 'steckbrett', text: [
    'Auf dem Steckbrett verbindest du Teile, ohne zu löten. Unter den Löchern liegen Metallfedern, die jedes Beinchen festhalten.',
    'Eine Feder verbindet immer fünf Löcher nebeneinander, also a bis e oder f bis j mit derselben Nummer. Was in derselben Fünfergruppe steckt, ist verbunden, als wäre ein Kabel dazwischen. Die Schienen am Rand laufen über die ganze Länge und verteilen Plus und Minus.',
    'Steck nie beide Beine eines Teils in dieselbe Fünfergruppe. Der Strom nimmt dann den Weg durch die Feder und lässt das Teil aus.'] },
  led: { lex: 'led', text: [
    'LED heißt Leuchtdiode. Sie leuchtet, sobald Strom durch sie fließt, und wird dabei kaum warm.',
    'Innen sitzt ein winziger Kristall aus zwei Schichten. Der Strom kommt nur in einer Richtung hindurch, vom langen Bein (Plus) zum kurzen Bein (Minus). An der Grenze der Schichten geben die Elektronen Energie ab, und die siehst du als Licht.',
    'Eine LED bremst den Strom nicht. Bei Rot steigt er ab etwa 2 V steil an, bei Blau ab etwa 3 V. Darum gehört immer ein Widerstand in denselben Stromkreis.'] },
  resistor: { lex: 'widerstand', text: [
    'Ein Widerstand bremst den Strom. Wie stark, steht in Ohm (Ω). 1 kΩ sind 1000 Ω.',
    'Drinnen liegt eine dünne Schicht, die schlechter leitet als Kupfer. Die Elektronen kommen nur mühsam hindurch und geben dabei Energie ab, der Widerstand wird warm. Wie viel Strom fließt, kannst du ausrechnen: Spannung geteilt durch Widerstand. Liegen an 1 kΩ 6 V, fließen 6 Milliampere.',
    'Er hat keine Richtung, du kannst ihn beliebig herum einstecken. Die farbigen Ringe verraten den Wert: Rot, Rot, Braun bedeutet 220 Ω.'] },
  button: { lex: 'taster', text: [
    'Ein Taster ist eine Brücke für den Strom, die nur da ist, solange du drückst.',
    'Er hat vier Beine, aber nur zwei Anschlüsse. Die beiden linken Beine sind innen immer verbunden, die beiden rechten auch. Beim Drücken legt sich ein Metallplättchen über beide Seiten.',
    'Setz ihn über die Rinne in der Mitte des Steckbretts. Dann liegen die zwei Seiten sicher in getrennten Reihen.'] },
  pot: { lex: 'poti', text: [
    'Ein Potentiometer, kurz Poti, ist ein Drehknopf mit drei Beinen.',
    'Zwischen den beiden äußeren Beinen liegt eine Bahn, die schlecht leitet. Das mittlere Bein ist mit einem Schleifer verbunden, der über diese Bahn wandert. Nimmst du die Mitte und nur ein äußeres Bein, bekommst du einen Widerstand zum Einstellen. Schließt du beide äußeren Beine an Plus und Minus an, kommt in der Mitte eine Spannung zum Einstellen heraus.',
    'Vertauschst du die äußeren zwei Beine, funktioniert alles, nur dreht der Knopf in die andere Richtung.'] },
  ldr: { lex: 'ldr', text: [
    'Ein Lichtsensor, kurz LDR, ist ein Widerstand, der sich mit der Helligkeit ändert.',
    'Licht schlägt in seinem Material Elektronen los, die dann beim Leiten helfen. Je heller es ist, desto kleiner wird sein Widerstand. Im Dunkeln ist es oft über eine Million Ohm, in einem hellen Raum sind es nur noch einige Hundert bis wenige Tausend.',
    'Der Arduino kann nur Spannungen messen, keine Widerstände. Darum kommt ein fester Widerstand dazu. Die beiden teilen sich die 5 V, und die Spannung dazwischen verrät die Helligkeit.'] },
  piezo: { lex: 'summer', text: [
    'Ein Piezo macht Töne. Er ist ein ganz einfacher Lautsprecher.',
    'In ihm liegt eine dünne Scheibe, die sich verbiegt, sobald sich die Spannung ändert. Schaltest du den Pin 440 Mal in der Sekunde ein und aus, schwingt sie 440 Mal und stößt die Luft an. Das hörst du als Ton.',
    'Mit Dauerstrom klickt er nur ein Mal. Er braucht den ständigen Wechsel, und den macht tone() für dich.'] },
  buzzer: { lex: 'summer', text: [
    'Ein aktiver Summer piept, sobald er Spannung bekommt.',
    'Er hat eine kleine Schaltung eingebaut, die das schnelle Ein und Aus selbst erledigt. Du brauchst nur digitalWrite(), dafür kannst du die Tonhöhe nicht verändern.',
    'Er hat Plus und Minus. Das Plus ist meist auf dem Gehäuse aufgedruckt.'] },
  sonar: { lex: 'ultraschall', text: [
    'Der Ultraschallsensor misst Abstände mit Schall, den du nicht hören kannst.',
    'Eine der beiden Dosen ist ein Lautsprecher, die andere ein Mikrofon. Der Arduino gibt über TRIG den Startschuss. Danach hält der Sensor ECHO so lange auf 5 V, wie der Schall hin und zurück unterwegs war.',
    'Er hört nur, was zurückkommt. Weiche Dinge wie Vorhänge schlucken den Schall, schräge Flächen lenken ihn weg.'] },
  lcd: { lex: 'i2c', text: [
    'Das Display zeigt zwei Zeilen mit je 16 Zeichen.',
    'Auf der Rückseite sitzt ein kleiner Übersetzer. Über die Leitung SDA kommen die Zeichen Bit für Bit herein, SCL gibt den Takt dazu vor. So reichen zwei Datenleitungen, dazu kommen 5 V und GND.',
    'Es merkt sich, was dasteht, bis du etwas anderes darüberschreibst. Für das Zählen gilt: Die erste Zeile hat die Nummer 0, das erste Zeichen auch.'] },
  servo: { lex: 'servo', text: [
    'Ein Servo ist ein Motor, der auf einen bestimmten Winkel fährt und dort bleibt.',
    'Er bekommt 50 Mal in der Sekunde einen kurzen Puls. Die Länge des Pulses steht für den Winkel. Innen misst er mit einem Poti, wo sein Arm gerade steht, und dreht so lange, bis beides zusammenpasst.',
    'Rot gehört an 5 V, Braun an GND und Orange an den Pin. Beim Anfahren zieht er viel Strom, für mehr als einen kleinen Servo ist deshalb ein eigenes Netzteil besser.'] },
  tmp36: { lex: 'tmp36', text: [
    'Der TMP36 ist ein Thermometer, das seine Messung als Spannung ausgibt.',
    'Bei 0 Grad liefert er 0,5 V, mit jedem Grad kommen 10 Millivolt dazu. Bei 20 Grad sind das 0,7 V. Der Arduino misst diese Spannung und rechnet zurück.',
    'Er sieht aus wie ein Transistor. Zeigt die flache Seite zu dir, ist links Plus, in der Mitte das Signal und rechts GND. Verkehrt herum wird er heiß.'] },
  mosfet: { lex: 'mosfet', text: [
    'Ein MOSFET ist ein Schalter, den du mit Spannung bedienst statt mit dem Finger.',
    'Er hat drei Beine. Liegt am Gate 5 V an, öffnet sich innen ein Weg zwischen Drain und Source, und der große Strom kann fließen. Bei 0 V ist der Weg zu. In das Gate selbst fließt dabei fast nichts, deshalb schafft das auch ein schwacher Pin.',
    'Von vorne gesehen ist die Reihenfolge Gate, Drain, Source. Source gehört an GND, der Motor hängt am Drain.'] },
  diode: { lex: 'selbstinduktion', text: [
    'Eine Diode ist ein Einbahnweg für den Strom.',
    'Hier sitzt sie verkehrt herum neben dem Motor und tut im Betrieb nichts. Erst beim Abschalten wird sie wichtig: Die Spule im Motor treibt den Strom noch kurz weiter. Durch die Diode kann er im Kreis laufen, bis er abgeklungen ist.',
    'Der Ring auf dem Gehäuse zeigt zu Plus. Andersherum wäre sie ein Kurzschluss.'] },
  motor: { lex: 'motor', text: [
    'Ein Motor macht aus Strom eine Drehung.',
    'In ihm steckt eine Spule zwischen Magneten. Fließt Strom, wird die Spule selbst zum Magneten und stößt sich ab. Ein Umschalter auf der Achse wechselt im richtigen Moment die Richtung, dadurch dreht sie sich immer weiter.',
    'Er braucht viel mehr Strom, als ein Pin liefern darf, beim Anlaufen besonders. Häng ihn nie direkt an einen Pin.'] },
  reed: { lex: 'reed', text: [
    'Ein Reedkontakt ist ein Schalter, den ein Magnet betätigt.',
    'In einem Glasrohr liegen zwei dünne Metallzungen knapp nebeneinander. Kommt ein Magnet in die Nähe, ziehen sie sich an und berühren sich. Dann kann Strom fließen.',
    'Er hat kein Plus und kein Minus. Das Glas ist empfindlich, bieg die Beine deshalb nicht direkt am Rohr.'] },
  pir: { lex: 'bewegungsmelder', text: [
    'Ein Bewegungsmelder merkt, wenn sich ein warmer Körper vor ihm bewegt.',
    'Er vergleicht die Wärme aus zwei Blickrichtungen. Geht jemand vorbei, wird zuerst die eine und dann die andere wärmer. Dann legt er 3,3 V an seinen Ausgang und hält sie noch ein paar Sekunden.',
    'Nach dem Einschalten braucht ein echter rund eine Minute, bis er verlässlich arbeitet. Wer ganz still steht, wird nicht bemerkt.'] },
  joystick: { lex: 'joystick', text: [
    'In einem Joystick stecken zwei Potentiometer und ein Taster.',
    'Das eine Potentiometer dreht sich mit, wenn du den Knüppel nach links oder rechts kippst, das andere bei oben und unten. So entstehen zwei Spannungen zwischen 0 und 5 V. Drückst du den Knüppel hinein, verbindet der Taster SW mit GND.',
    'In der Mitte kommt nie genau die Hälfte heraus. Dein Programm sollte kleine Abweichungen deshalb übersehen.'] },
  hc595: { lex: 'schieberegister', text: [
    'Ein Schieberegister macht aus drei Pins acht Ausgänge.',
    'Es hat innen acht Plätze in einer Reihe. Bei jedem Taktschlag rückt alles einen Platz weiter und vorne kommt ein neues Bit herein. Geht die Leitung Übernehmen auf HIGH, erscheinen alle acht zugleich an den Ausgängen.',
    'Die Kerbe zeigt, wo Pin 1 ist. Alle Ausgänge zusammen vertragen nur 70 mA, deshalb bekommt jede LED hier 470 Ω.'] },
  l293d: { lex: 'hbruecke', text: [
    'Ein Motortreiber lässt Motoren in beide Richtungen laufen.',
    'Jeder Ausgang kann entweder an Plus oder an GND liegen. Der Motor hängt zwischen zwei Ausgängen. Liegt der linke an Plus und der rechte an GND, dreht er in die eine Richtung, umgekehrt in die andere. Der Freigabe-Pin schaltet das Ganze ein.',
    'Er braucht zwei Versorgungen: 5 V für seine Logik und Plus für den Motor. Rund 1,5 V bleiben immer im Chip, der Motor bekommt also etwas weniger.'] },
  solar: { lex: 'solar', text: [
    'Ein Solarmodul macht aus Licht Strom.',
    'Das Licht schlägt in jeder Zelle Elektronen los, die nur in eine Richtung weiterkommen. Jede Zelle bringt rund 0,5 V, zwölf in Reihe ergeben 6 V.',
    'Doppelt so viel Licht heißt doppelt so viel Strom. Im Zimmer ist es viel dunkler als in der Sonne, da reicht es kaum für eine LED.'] },
  battery: { lex: 'spannung', text: [
    'Eine Batterie treibt den Strom an.',
    'In ihr läuft eine chemische Reaktion, die Elektronen am Minuspol sammelt und am Pluspol abzieht. Dieser Unterschied ist die Spannung. Jede AA-Zelle bringt 1,5 V, vier hintereinander ergeben 6 V.',
    'Verbinde Plus und Minus nie direkt. Dann fließt so viel Strom, dass Kabel und Batterie heiß werden.'] },
  slide: { lex: 'schalter', text: [
    'Ein Schiebeschalter öffnet und schließt einen Stromkreis und bleibt in seiner Stellung.',
    'Innen gleitet ein Stück Metall. Es verbindet den mittleren Anschluss entweder mit dem linken oder mit dem rechten.',
    'Nimm immer die Mitte und eine Seite. Links und rechts sind nie miteinander verbunden.'] },
  lamp: { lex: 'leistung', text: [
    'Eine Glühlampe leuchtet, weil ein dünner Draht sehr heiß wird.',
    'Der Strom zwängt sich durch Wolframdraht und erhitzt ihn auf über 2000 Grad. Kalt lässt der Draht viel mehr Strom durch als heiß, deshalb gibt es beim Einschalten einen kurzen Stoß.',
    'Eine Richtung hat sie nicht. Achte auf die Spannung, für die sie gebaut ist. Bei zu viel brennt der Draht durch.'] },
  npn: { lex: 'transistor', text: [
    'Ein Transistor lässt einen kleinen Strom einen großen steuern.',
    'Er hat drei Beine. Fließt etwas Strom von der Basis zum Emitter, öffnet sich der Weg vom Kollektor zum Emitter. Durch ihn fließt dann rund hundert Mal so viel.',
    'Ab etwa 0,7 V an der Basis öffnet er. Davor gehört immer ein Widerstand, sonst fließt dort zu viel. Achte auf die Reihenfolge der Beine, sie ist je nach Typ verschieden.'] },
  elko: { lex: 'kondensator', text: [
    'Ein Elko speichert für kurze Zeit elektrische Ladung.',
    'Innen sind zwei lange Folien aufgewickelt, die sich nicht berühren. Legst du eine Spannung an, sammeln sich auf der einen Elektronen, auf der anderen fehlen sie. Nimmst du die Spannung weg, bleibt der Unterschied, bis er sich über einen anderen Weg ausgleicht.',
    'Er hat Plus und Minus. Der helle Streifen und das kurze Bein markieren Minus. Verkehrt angeschlossen wird er heiß und kann platzen.'] },
  meter: { lex: 'multimeter', text: [
    'Ein Messgerät zeigt dir, was du nicht sehen kannst: Spannung, Strom oder Widerstand.',
    'Für die Spannung hältst du es an zwei Punkte, ohne etwas umzubauen. Es vergleicht nur und lässt fast keinen Strom durch. Für den Strom muss es selbst Teil des Kreises werden, denn es zählt, was durch es hindurchfließt. Dafür hat es dann fast keinen Widerstand.',
    'Halte es deshalb nie direkt an Plus und Minus, solange es auf Strom gestellt ist. Das wäre ein Kurzschluss.'] },
};
