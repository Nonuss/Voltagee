// Schaut der laufenden Schaltung zu und sagt, ob etwas passiert ist. Die Tutorials fragen damit ihre Ziele ab.
export class Beobachter {
  constructor(sim, ids) { this.sim = sim; this.ids = ids; this.neu(); } // ids: Name im Tutorial zu Kennung auf der Werkbank
  neu() { this.w = new Map(); this.f = []; this.ton = 0; this.g = new Set(); this.fertig = new Set(); }
  el(n) { return this.sim.elById.get(this.ids[n]); }
  st(n) { return this.ids[n] ? this.sim.st(this.ids[n]) : {}; }
  strom(n) { const e = this.el(n); return e ? Math.max(Math.abs(e.mean[0]), e.rms[0]) : 0; }
  an(n) { return this.strom(n) > 4e-4; }
  wechsel(n) { return this.w.get(n)?.z || 0; }
  gedrueckt(n) { return !!this.st(n).pressed || !!this.el(n)?.part.props.hold; }
  wert(n, k) { return this.el(n)?.part.props[k]; }
  winkel(n) { return this.st(n).ang ?? 0; }
  dreht(n) { return Math.abs(this.st(n).w || 0) > 5; }
  klingt() { return this.freq() > 0; }
  freq() { const u = this.sim.uno, p = u.pins.find((q) => q.tone && q.tone.end > u.us); return p ? Math.round(p.tone.f) : 0; }
  toene() { return this.f; }
  lcd() { const l = this.sim.uno.lcd; return [0, 1].map((r) => (l?.buf?.[r] ? [].concat(l.buf[r]).map((x) => (typeof x === 'number' ? String.fromCharCode(x) : x)).join('') : '').padEnd(16)); }
  seriell() { return this.sim.uno.serial.slice(-12).map((x) => x.s).join(''); }
  war(s) { return this.g.has(s); }
  tick(ziele = []) { // einmal je Bild oder Schritt, liefert die Nummern der erreichten Ziele
    for (const n of Object.keys(this.ids)) { const an = this.an(n), o = this.w.get(n); if (!o) this.w.set(n, { an, z: 0 }); else if (o.an !== an) { o.an = an; o.z++; } if (this.dreht(n)) this.g.add('dreht'); }
    const f = this.freq(); if (f && f !== this.ton) this.f.push(f); this.ton = f; if (this.lcd()[0].startsWith('ALARM')) this.g.add('ALARM');
    ziele.forEach(([, t], i) => { if (!this.fertig.has(i)) { let ja = false; try { ja = t(this); } catch { /* noch nichts zu sehen */ } if (ja) this.fertig.add(i); } }); return this.fertig;
  }
}
