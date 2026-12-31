// Hält Texte ruhig, die sich mit dem Strom ändern. Ohne Oberfläche, damit es prüfbar ist.
const HALTEN = 9, LAENGER = 45, TEXT = 3; // Sekunden
const RANG = { fehler: 0, warnung: 1, tipp: 2, idee: 3 };

// Meldungen: Neue erscheinen sofort. Verschwindet eine, ohne dass jemand etwas geändert hat, war vielleicht nur
// der Strom kurz weg. Dann bleibt sie stehen, und kommt sie wieder, das nächste Mal noch länger.
export class Ruhe {
  constructor() { this.neu(); }
  neu() { this.m = new Map(); this.n = 0; }
  // stand: ändert sich mit jedem Eingriff (Umbauen, Code, Klick). Dann gilt sofort die frische Liste.
  liste(frisch, t, stand) {
    if (stand !== this.stand) { this.stand = stand; this.neu(); }
    for (const x of frisch) {
      const o = this.m.get(x.id);
      if (!o) { this.m.set(x.id, { x, an: t, da: t, halten: HALTEN, nr: this.n++ }); continue; }
      if (t - o.da > 0.6) o.halten = Math.min(LAENGER, Math.max(o.halten, 3 * (t - o.da) + HALTEN)); // war weg und ist wieder da
      o.da = t; const schlimmer = RANG[x.level] < RANG[o.x.level];
      if (schlimmer || (t - o.an > TEXT && RANG[x.level] === RANG[o.x.level] && (x.title !== o.x.title || x.text !== o.x.text))) { o.x = x; o.an = t; }
    }
    for (const [id, o] of this.m) if (t - o.da > o.halten) this.m.delete(id);
    const all = [...this.m.values()].sort((a, b) => RANG[a.x.level] - RANG[b.x.level] || !!a.x.fehlt - !!b.x.fehlt /* was falsch ist, vor dem, was nur fehlt */ || a.nr - b.nr).map((o) => o.x);
    // Ideen kommen erst, wenn nichts mehr zu beheben ist
    return (all.some((x) => x.level === 'fehler' || x.level === 'warnung') ? all.filter((x) => x.level !== 'idee') : all).slice(0, 6);
  }
}

// Ein Satz zu einem Teil, das ständig an und aus geht: lieber den aussagekräftigen Zustand stehen lassen als flackern.
export class Satz {
  constructor(ruhe = 1.6) { this.pause = ruhe; this.wechsel = []; }
  // aktiv: fließt gerade Strom? Liefert { text, blinkt }
  zeige(id, text, aktiv, t) {
    if (id !== this.id) { this.id = id; this.wechsel = []; this.text = text; this.aktiv = aktiv; this.voll = aktiv ? text : null; this.seit = t; this.war = aktiv; this.blinkt = false; return { text, blinkt: false }; }
    if (aktiv !== this.war) { this.war = aktiv; this.wechsel.push(t); }
    this.wechsel = this.wechsel.filter((x) => t - x < 9); const war = this.blinkt; this.blinkt = this.wechsel.length >= 3; if (aktiv) this.voll = text;
    if (this.blinkt && this.voll) { if (!war || t - this.seit > 3) { if (this.text !== this.voll) this.seit = t; this.text = this.voll; } return { text: this.text, blinkt: true }; }
    if (text !== this.text && (aktiv !== this.aktiv || t - this.seit > this.pause)) { this.text = text; this.seit = t; } this.aktiv = aktiv;
    return { text: this.text, blinkt: false };
  }
}
