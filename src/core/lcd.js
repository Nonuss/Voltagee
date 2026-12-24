// Der Anzeigechip HD44780 nach Datenblatt: 80 Plätze Speicher, davon sind 2 mal 16 zu sehen. Das Fenster lässt sich verschieben.
const KANA = (c) => String.fromCharCode(0xff61 + c - 0xa1);
const RECHTS = { 0xe0: 'α', 0xe1: 'ä', 0xe2: 'β', 0xe3: 'ε', 0xe4: 'µ', 0xe5: 'σ', 0xe6: 'ρ', 0xe7: 'g', 0xe8: '√', 0xe9: '⁻', 0xea: 'j', 0xeb: 'ˣ', 0xec: '¢', 0xed: '£', 0xee: 'ñ', 0xef: 'ö', 0xf0: 'p', 0xf1: 'q', 0xf2: 'θ', 0xf3: '∞', 0xf4: 'Ω', 0xf5: 'ü', 0xf6: 'Σ', 0xf7: 'π', 0xf8: 'x', 0xf9: 'y', 0xfa: '千', 0xfb: '万', 0xfc: '円', 0xfd: '÷', 0xff: '█' };
export const EIGEN = 0xe000; // eigene Zeichen 0 bis 7 stehen im Text als Platzhalter
// Welches Zeichen der Chip zu einer Nummer zeigt (Zeichensatz A00, der auf fast allen Modulen sitzt)
export function zeichenVon(c) {
  if (c < 16) return String.fromCharCode(EIGEN + (c & 7));
  if (c < 32 || (c > 127 && c < 0xa1)) return ' ';
  if (c === 0x5c) return '¥'; if (c === 0x7e) return '→'; if (c === 0x7f) return '←'; if (c === 0xdf) return '°';
  if (c < 128) return String.fromCharCode(c);
  return c < 0xe0 ? KANA(c) : RECHTS[c] ?? ' ';
}
export class Hd44780 {
  constructor() { this.on = false; this.unter = false; this.block = false; this.ram = new Uint8Array(128).fill(32); this.cg = new Uint8Array(64); this.ad = 0; this.imCg = false; this.vor = 1; this.mit = false; this.schub = 0; }
  // Der Speicher hat zwei Zeilen zu 40 Plätzen: 0 bis 39 und 64 bis 103. Am Ende geht es in der anderen Zeile weiter.
  _weiter(d) { let a = this.ad + d; if (this.imCg) { this.ad = a & 63; return; } if (d > 0) { if (a === 40) a = 64; else if (a === 104) a = 0; } else if (a === 63) a = 39; else if (a === -1) a = 103; this.ad = a & 127; }
  _schieb(n) { this.schub = (this.schub + n + 40) % 40; }
  befehl(v) {
    if (v & 128) { this.ad = v & 127; this.imCg = false; }
    else if (v & 64) { this.ad = v & 63; this.imCg = true; }
    else if (v & 32) { /* Betriebsart: hier immer zwei Zeilen */ }
    else if (v & 16) { const r = v & 4 ? 1 : -1; if (v & 8) this._schieb(-r); else this._weiter(r); }
    else if (v & 8) { this.on = !!(v & 4); this.unter = !!(v & 2); this.block = !!(v & 1); }
    else if (v & 4) { this.vor = v & 2 ? 1 : -1; this.mit = !!(v & 1); }
    else if (v & 2) { this.ad = 0; this.imCg = false; this.schub = 0; }
    else if (v & 1) { this.ram.fill(32); this.ad = 0; this.imCg = false; this.schub = 0; this.vor = 1; }
  }
  daten(v) {
    if (this.imCg) this.cg[this.ad] = v & 31; else { this.ram[this.ad] = v; if (this.mit) this._schieb(this.vor); }
    this._weiter(this.vor);
  }
  platz(r, i) { return r * 64 + ((i + this.schub) % 40); }
  zeile(r) { let s = ''; for (let i = 0; i < 16; i++) s += zeichenVon(this.ram[this.platz(r, i)]); return s; }
  // Wo die Schreibmarke steht, wenn sie im Fenster liegt
  marke() { if (this.imCg) return null; for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) if (this.platz(r, i) === this.ad) return [i, r]; return null; }
  get buf() { return [0, 1].map((r) => [...this.zeile(r)]); }
}
