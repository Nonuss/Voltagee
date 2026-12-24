// Laufzeit für den Arduino Uno R3: Pins, Zeit, Serial, Servo, Display
import { compileSketch, SketchError, SIZE } from './sketch.js';
import { Hd44780 } from './lcd.js';
import { bytes, lesbar } from './text.js';

export const PWM_PERIOD = { 3: 2040, 9: 2040, 10: 2040, 11: 2040, 5: 1024, 6: 1024 }; // µs: 490 Hz und 977 Hz
const pinLabel = (n) => (n < 14 ? n : `A${n - 14}`);
export const pinName = (n) => (n < 14 ? `D${n}` : `A${n - 14}`);

const trunc32 = (x) => x | 0;
const zch = (c) => (typeof c === 'number' ? String.fromCharCode(c & 255) : c);
const klein = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase()), gross = (s) => s.replace(/[a-z]/g, (c) => c.toUpperCase());
const vgl = (a, b) => { for (let i = 0; ; i++) { const x = i < a.length ? a.charCodeAt(i) : 0, y = i < b.length ? b.charCodeAt(i) : 0; if (x !== y || !x) return x - y; } };
const FAKTEN = new DataView(new ArrayBuffer(4));

export class Uno {
  constructor() {
    this.serial = []; // Ausgaben {t, s}
    this.program = null;
    this.error = null;
    this.sense = () => 0; // Spannung am Pin, setzt die Simulation
    this.vref = () => 5;
    this.schritt = false; // Programm hält an jeder Zeile an, die Schaltung läuft weiter
    this.S = {
      length: (s) => s.length, toInt: (s) => trunc32(parseInt(s, 10) || 0), toFloat: (s) => Math.fround(parseFloat(s) || 0),
      charAt: (s, i) => this.charAt(s, i), indexOf: (s, c, a = 0) => ((a &= 65535) >= s.length ? -1 : s.indexOf(zch(c), a)),
      substring: (s, a, b = 65535) => s.substring(a & 65535, b & 65535), equals: (a, b) => (a === b ? 1 : 0), equalsIgnoreCase: (a, b) => (klein(a) === klein(b) ? 1 : 0),
      startsWith: (a, b, i = 0) => (a.startsWith(b, i & 65535) && (i & 65535) + b.length <= a.length ? 1 : 0), endsWith: (a, b) => (a.endsWith(b) ? 1 : 0), c_str: (s) => s,
      lastIndexOf: (s, c, a) => { const z = zch(c); if (!z || !s) return -1; if (a !== undefined) { a &= 65535; if (a >= s.length) { if (typeof c === 'number') return -1; a = s.length - 1; } } return s.lastIndexOf(z, a ?? Infinity); },
      compareTo: (a, b) => vgl(a, b), reserve: () => 1, setCharAt: (s, i, c) => ((i &= 65535) < s.length ? s.slice(0, i) + zch(c) + s.slice(i + 1) : s), remove: (s, i, n = 65535) => ((i &= 65535) < s.length ? s.slice(0, i) + s.slice(i + (n & 65535)) : s),
      trim: (s) => s.replace(/^[ \t-\r]+|[ \t-\r]+$/g, ''), toUpperCase: gross, toLowerCase: klein, replace: (s, a, b) => (a ? s.split(a).join(b) : s), concat: (s, a) => s + a,
    };
    this.ep = new Uint8Array(1024).fill(255); // EEPROM: behält seine Werte bei Reset und neuem Programm
    this.reset();
  }
  reset() {
    this.pins = Array.from({ length: 20 }, () => ({ mode: 0, out: 0, pwm: null, tone: null, servo: null, last: 0 }));
    this.us = 0; this.t0 = null; this.limit = 0; this.simUs = 0; this.line = 0; this.depth = 0;
    this.dirty = false; this.poll = false; this.seed = 1; this.changed = true;
    this.flipAt = undefined; this.rx = []; this.tx = 0; this.baud = 0; this.halted = null;
    this.lcd = null; this.stop = null; this.pause = 0; this.tat = [];
    this.st = {}; this.epFrei = 0; this.warte = 1e6; this.intern = false; this.intr = null; this.haupt = null; this.sperre = false; this.dec = new TextDecoder();
    this.gen = this.program && !this.error ? this.start() : null;
  }
  start() {
    try { return this.program.make(this); } catch (e) { this.halted = { msg: e.message, line: this.line }; return null; }
  }
  load(code) {
    this.error = null;
    try { this.program = compileSketch(code); } catch (e) {
      if (!(e instanceof SketchError)) throw e;
      this.program = null; this.error = { msg: e.message, line: e.line };
    }
    this.serial = [];
    this.reset();
    return this.error;
  }
  // Programm laufen lassen, bis es auf die Schaltung warten muss. now, limit in µs
  run(now, limit) {
    this.simUs = now; this.limit = limit;
    if (!this.gen || this.stop) return;
    if (this.us < now - 1e6) this.us = now;
    if (this.intr) this._irq(now);
    let guard = 0;
    while (this.poll || this.us <= now + 1e-6) {
      this.poll = false;
      let r;
      try { r = this.gen.next(); } catch (e) {
        this.halted = { msg: e.friendly || 'Das Programm wurde angehalten.', line: this.line };
        if (!e.friendly) console.error(e);
        this.gen = null; return;
      }
      if (r.done) {
        if (!this.haupt) { this.gen = null; return; }
        const h = this.haupt; this.haupt = null; this.gen = h.gen; this.us = Math.max(h.us, this.us); this.poll = h.poll; this.depth = h.depth; this._irq(now); if (this.dirty) return; continue;
      }
      if (this.stop) return;
      if (this.poll || this.dirty || ++guard > 20000) return;
    }
  }
  // Interrupts an Pin 2 und 3: Flanke merken, Hauptprogramm kurz beiseitelegen, Funktion ausführen, weiter
  _irq(now) {
    if (!this.intr) return;
    for (const q of this.intr) { if (!q) continue; const x = this._dig(q.pin); if (x !== q.alt) { if (q.art === 1 || (q.art === 2 && !x) || (q.art === 3 && x)) q.da = true; q.alt = x; } }
    if (this.haupt || this.sperre || !this.gen) return;
    const q = this.intr.find((y) => y?.da); if (!q) return;
    q.da = false; this.haupt = { gen: this.gen, us: this.us, poll: this.poll, depth: this.depth }; this.us = now + 5; this.poll = false; this.gen = q.f(); this.sag([`Pin ${q.pin}`, 'unterbricht das Programm']);
  }
  *attachInterrupt(nr, f, art) { if (nr !== 0 && nr !== 1) this.fail(`Interrupt ${nr} gibt es am Uno nicht. Nur Pin 2 und 3 können das. Schreib digitalPinToInterrupt(2).`); yield* this._sync(6, true); const pin = nr + 2; (this.intr ||= [null, null])[nr] = { pin, f, art, alt: this._dig(pin), da: false }; }
  detachInterrupt(nr) { if (this.intr && (nr === 0 || nr === 1)) this.intr[nr] = null; }
  digitalPinToInterrupt(n) { return n === 2 ? 0 : n === 3 ? 1 : -1; }
  noInterrupts() { this.sperre = true; }
  *interrupts() { this.sperre = false; yield* this._sync(1, true); }
  nextWake() { return this.gen && !this.stop ? this.us : Infinity; }
  // Schrittlauf: anhalten, Variablen lesen, weiter. Die Uhr des Programms steht, solange es angehalten ist.
  *halt(line, vars) {
    const V = []; for (const [n, ty, f] of vars) { try { const x = f(); V.push([n, Array.isArray(x) ? this._feld(x, ty) : this._zeig(x, ty)]); } catch { /* gibt es an dieser Stelle noch nicht */ } }
    this.stop = { line, vars: V, tat: this.tat }; this.tat = []; yield;
  }
  _zeig(x, ty) { return ty === 'bool' ? (x ? 'true' : 'false') : ty === 'str' || ty === 'cstr' ? `"${lesbar(x)}"` : ty.startsWith('S:') ? `{${this.st[ty.slice(2)].map(([n, t, e]) => `${n}: ${t === 'arr' ? this._feld(x[`f_${n}`], e) : SIZE[t] || t === 'str' ? this._zeig(x[`f_${n}`], t) : '…'}`).join(', ')}}` : ty === 'char' ? (x > 31 && x < 127 ? `'${String.fromCharCode(x)}'` : String(x)) : this.fmt(x, ty); }
  _feld(a, ty) { if (ty === 'char' && !Array.isArray(a[0])) return `"${lesbar(this.cs(a))}"`; const L = a.slice(0, 12).map((x) => (Array.isArray(x) ? this._feld(x, ty) : this._zeig(x, ty))); return `${L.join(', ')}${a.length > 12 ? ', …' : ''}`; }
  weiter() { if (!this.stop) return; this.stop = null; const d = this.simUs - this.us; if (d > 0) { this.us += d; this.pause += d; } }
  sag(t) { if (this.schritt) this.tat.push(t); }
  bed(x, text) { this.tat.push([text, x ? 'stimmt' : 'stimmt nicht']); return x; }

  // Pegel eines Ausgangs zur Zeit t (µs)
  level(n, t) {
    const p = this.pins[n];
    if (p.servo) { const x = (t - p.servo.t0) % 20000; return x >= 0 && x < p.servo.us ? 1 : 0; }
    if (p.tone) {
      if (t >= p.tone.end) return 0;
      const h = 500000 / p.tone.f; return Math.floor((t - p.tone.t0) / h + 1e-9) % 2 === 0 ? 1 : 0;
    }
    if (p.pwm != null) { const T = PWM_PERIOD[n]; return (((t % T) + T) % T) < (T * p.pwm) / 255 ? 1 : 0; }
    return p.out;
  }
  nextEdge(t, connected) {
    let best = Infinity;
    for (let n = 0; n < 20; n++) {
      if (!connected[n]) continue;
      const p = this.pins[n];
      if (p.mode !== 1) continue;
      let e = Infinity;
      if (p.servo) { const k = Math.floor((t - p.servo.t0) / 20000 + 1e-9), b = p.servo.t0 + k * 20000; e = t < b + p.servo.us - 1e-3 ? b + p.servo.us : b + 20000; }
      else if (p.tone) { const h = 500000 / p.tone.f; e = Math.min(p.tone.t0 + (Math.floor((t - p.tone.t0) / h + 1e-6) + 1) * h, t < p.tone.end - 1e-3 ? p.tone.end : Infinity); if (t >= p.tone.end) e = Infinity; }
      else if (p.pwm != null) { const T = PWM_PERIOD[n], b = Math.floor(t / T + 1e-9) * T, d = (T * p.pwm) / 255; e = t < b + d - 1e-3 ? b + d : b + T; }
      if (e > t + 1e-4 && e < best) best = e;
    }
    return best;
  }
  _set(p, o) { Object.assign(p, o); this.dirty = true; }
  *_sync(cost, write) {
    this.us += cost;
    if (write || this.dirty || this.us - this.simUs > 200) yield;
  }
  _pin(n) {
    if (!(n >= 0 && n < 20)) this.fail(`Pin ${n} gibt es am Uno nicht.`);
    return this.pins[n];
  }
  fail(m) { const e = new Error(m); e.friendly = m; throw e; }
  tooDeep() { this.fail('Eine Funktion ruft sich endlos selbst auf. Der Speicher des Arduino ist voll.'); }

  *pinMode(n, m) {
    const p = this._pin(n); yield* this._sync(4, true); this.sag([`Pin ${pinLabel(n)}`, m === 1 ? 'ist jetzt ein Ausgang' : m === 2 ? 'ist ein Eingang mit innerem Widerstand' : 'ist ein Eingang']);
    this._set(p, { mode: m === 1 ? 1 : 0, out: m === 2 ? 1 : m === 0 ? 0 : p.out, pwm: m === 1 ? p.pwm : null });
  }
  *digitalWrite(n, v) {
    const p = this._pin(n), o = v ? 1 : 0; this.sag([`Pin ${pinLabel(n)}`, p.mode === 1 ? (o ? 'an, 5 V' : 'aus, 0 V') : o ? 'innerer Widerstand an' : 'innerer Widerstand aus']);
    if (p.out === o && p.pwm == null && !p.tone && !p.servo) { this.us += 4; return; }
    yield* this._sync(4, true);
    if (p.out !== o) { p.flips = (p.flips || 0) + 1; p.flipAt = this.flipAt = this.us; }
    this._set(p, { out: o, pwm: null });
  }
  *analogWrite(n, v) {
    const p = this._pin(n);
    yield* this._sync(8, true);
    v = trunc32(v); this.sag([`Pin ${pinLabel(n)}`, n in PWM_PERIOD ? `${Math.round(((v & 255) / 255) * 100)} % der Zeit an` : v < 128 ? 'aus, 0 V' : 'an, 5 V']);
    if (!(n in PWM_PERIOD)) this._set(p, { mode: 1, pwm: null, out: v < 128 ? 0 : 1 });
    else if (v <= 0) this._set(p, { mode: 1, pwm: null, out: 0 });
    else if (v === 255) this._set(p, { mode: 1, pwm: null, out: 1 });
    else this._set(p, { mode: 1, pwm: v & 255, out: 0 });
  }
  _dig(n) {
    const p = this.pins[n], v = this.sense(n), ref = this.vref();
    if (v > 0.6 * ref) p.last = 1; else if (v < 0.3 * ref) p.last = 0;
    return p.last;
  }
  *digitalRead(n) { const p = this._pin(n); yield* this._sync(4); p.pwm = null; const x = this._dig(n); this.sag([`Pin ${pinLabel(n)} gelesen`, x ? 'HIGH' : 'LOW']); return x; }
  *analogRead(n) {
    if (n < 6) n += 14;
    if (!(n >= 14 && n < 20)) this.fail('analogRead geht nur an den Pins A0 bis A5.');
    yield* this._sync(112);
    const ref = this.intern ? 1.1 : this.vref();
    const u = this.sense(n), x = Math.max(0, Math.min(1023, Math.floor((u / ref) * 1024))); this.sag([`Pin ${pinLabel(n)} gemessen`, `${x}, das sind ${Math.max(0, u).toFixed(2).replace('.', ',')} V`]); return x;
  }
  // Wie in der Arduino-Bibliothek: je Bit Daten anlegen, Takt hoch, Takt tief
  *shiftOut(d, c, o, v) {
    const s = this.schritt; this.schritt = false; v &= 255;
    for (let i = 0; i < 8; i++) { yield* this.digitalWrite(d, o ? (v >> (7 - i)) & 1 : (v >> i) & 1); yield* this.digitalWrite(c, 1); yield* this.digitalWrite(c, 0); }
    this.schritt = s; this.sag(['Hinausgeschoben', `${v.toString(2).padStart(8, '0')}, das ist ${v}`]);
  }
  *shiftIn(d, c, o) {
    const s = this.schritt; this.schritt = false; let v = 0;
    for (let i = 0; i < 8; i++) { yield* this.digitalWrite(c, 1); const b = yield* this.digitalRead(d); v |= b << (o ? 7 - i : i); yield* this.digitalWrite(c, 0); yield* this._sync(3.5); }
    this.schritt = s; this.sag(['Hereingeschoben', String(v)]); return v;
  }
  analogReference(m) { if (m === 0) this.fail('Für EXTERNAL braucht der Pin AREF eine eigene Spannung. Das bildet Voltagee nicht nach.'); this.intern = m === 3; }
  *delay(ms) { if (this.haupt && ms > 0) this.fail('In einer Interrupt-Funktion steht die Uhr still. delay() würde dort hängen bleiben. Merk dir nur etwas und erledige den Rest in loop().'); this.sag(['Gewartet', ms >= 1000 ? `${String(ms / 1000).replace('.', ',')} s` : `${ms} ms`]); this.us += ms * 1000; yield; }
  *delayMicroseconds(u) { this.us += u; yield; }
  millis() { const m = Math.floor((this.us - this.pause) / 1000) >>> 0; this.sag(['millis()', `${m}`]); return m; }
  micros() { return (Math.floor((this.us - this.pause) / 4) * 4) >>> 0; }
  *tone(n, f, d) {
    const p = this._pin(n);
    for (const q of this.pins) if (q !== p && q.tone && q.tone.end > this.us) return;
    yield* this._sync(20, true);
    f = Math.max(31, f & 65535); this.sag([`Ton an Pin ${pinLabel(n)}`, `${f} Hz`]);
    this._set(p, { mode: 1, pwm: null, out: 0, tone: { f, t0: p.tone && p.tone.end > this.us && p.tone.f === f ? p.tone.t0 : this.us, end: d ? this.us + d * 1000 : Infinity } });
  }
  *noTone(n) { const p = this._pin(n); yield* this._sync(10, true); this._set(p, { tone: null, out: 0 }); }
  pulseInLong(n, v, t) { return this.pulseIn(n, v, t); }
  *pulseIn(n, val, timeout = 1000000) {
    this._pin(n); yield* this._sync(4);
    const start = this.simUs, want = val ? 1 : 0;
    const wait = (this._w = (t) => t - start > timeout);
    while (this._dig(n) === want) { this.poll = true; yield; this.us = this.simUs; if (wait(this.us)) return 0; }
    while (this._dig(n) !== want) { this.poll = true; yield; this.us = this.simUs; if (wait(this.us)) return 0; }
    const a = this.edgeUs;
    while (this._dig(n) === want) { this.poll = true; yield; this.us = this.simUs; if (wait(this.us)) return 0; }
    return Math.round(this.edgeUs - a) >>> 0;
  }
  randomSeed(s) { if (s) this.seed = s >>> 0; }
  random(a, b) {
    if (b === undefined) { b = a; a = 0; }
    if (a >= b) return a;
    this.seed = (this.seed % 2147483647) || 1;
    this.seed = Number((16807n * BigInt(this.seed)) % 2147483647n);
    return a + (this.seed % (b - a));
  }
  map(x, a, b, c, d) { return trunc32(this.div(Math.imul(x - a, d - c), b - a) + c); }
  constrain(x, a, b) { return x < a ? a : x > b ? b : x; }
  div(a, b) { return b === 0 ? -1 : Math.trunc(a / b); }
  mod(a, b) { return b === 0 ? a : a % b; }
  sq(x) { return x * x; } sqi(x) { return Math.imul(x, x); }
  pow(a, b) { return a ** b; } sqrt(x) { return Math.sqrt(x); } sin(x) { return Math.sin(x); } cos(x) { return Math.cos(x); } tan(x) { return Math.tan(x); }
  exp(x) { return Math.exp(x); } log(x) { return Math.log(x); } log10(x) { return Math.log10(x); }
  floor(x) { return Math.floor(x); } ceil(x) { return Math.ceil(x); } fabs(x) { return Math.abs(x); }
  atan(x) { return Math.atan(x); } atan2(a, b) { return Math.atan2(a, b); } asin(x) { return Math.asin(x); } acos(x) { return Math.acos(x); } fmod(a, b) { return a % b; } trunc(x) { return Math.trunc(x); } hypot(a, b) { return Math.hypot(a, b); }
  radians(x) { return x * Math.fround(Math.PI / 180); } degrees(x) { return x * Math.fround(180 / Math.PI); } isinf(x) { return x === Infinity ? 1 : x === -Infinity ? -1 : 0; }
  bitRead(x, n) { return (x >>> n) & 1; } bit(n) { return 1 << n; }
  round(x) { return trunc32(x >= 0 ? x + 0.5 : x - 0.5); }
  lround(x) { return this.round(x); } isnan(x) { return Number.isNaN(x) ? 1 : 0; } lowByte(x) { return x & 255; } highByte(x) { return (x >> 8) & 255; }
  // Text in char-Feldern, wie am Uno mit einer 0 am Ende
  cs(a) { let s = ''; for (const c of a) { if (!c) break; s += String.fromCharCode(c & 255); } return s; }
  strcmp(a, b) { return vgl(a, b); } atoi(s) { return (trunc32(parseInt(s, 10) || 0) << 16) >> 16; } atol(s) { return trunc32(parseInt(s, 10) || 0); } atof(s) { return Math.fround(parseFloat(s) || 0); } strcpy(a, s) { this._hinein(a, s); return s; } strcat(a, s) { const t = this.cs(a) + s; this._hinein(a, t); return t; }
  itoa(v, a, b) { const s = b === 10 ? String(v) : (v & 65535).toString(b); this._hinein(a, s); return s; } strlen(s) { return s.length; }
  _hinein(a, s) { if (s.length + 1 > a.length) this.fail(`Der Text braucht mit dem Abschluss ${s.length + 1} Plätze, das Feld hat nur ${a.length}. Mach es größer.`); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); a[s.length] = 0; }
  dtostrf(x, w, n, a) { const s = x.toFixed(Math.max(0, n)); this._hinein(a, w < 0 ? s.padEnd(-w) : s.padStart(w)); return this.cs(a); }
  sprintf(a, size, f, L) {
    let k = 0;
    const s = f.replace(/%([-0+ ]*)(\d*)(?:\.(\d+))?(l?)([a-zA-Z%])/g, (g, fl, w, pr, l, c) => {
      if (c === '%') return '%';
      if (k >= L.length) this.fail(`Für ${g} fehlt ein Wert.`);
      const [v, ty] = L[k++]; let t;
      if (c === 's') { if (ty !== 'cstr') this.fail('%s ist für Text, hier steht aber eine Zahl.'); t = pr === undefined ? v : v.slice(0, +pr); }
      else if ('fFeEgG'.includes(c)) this.fail('Mit %f gibt der Uno nur ein Fragezeichen aus. Nimm dtostrf oder String(wert, 1).');
      else {
        if (ty === 'cstr' || ty === 'f') this.fail(`${g} ist für ganze Zahlen.`);
        if (c === 'c') t = String.fromCharCode(v & 255);
        else if ('diuxX'.includes(c)) { const lang = ty === 'i32' || ty === 'u32'; if (lang !== !!l) this.fail(lang ? `Diese Zahl ist vom Typ long. Schreib %l${c} statt ${g}.` : `Diese Zahl ist kein long. Schreib ${g.replace('l', '')} statt ${g}.`); const x = 'di'.includes(c) ? (lang ? v | 0 : (v << 16) >> 16) : lang ? v >>> 0 : v & 65535; t = /x/i.test(c) ? x.toString(16) : String(x); if (c === 'X') t = t.toUpperCase(); if (fl.includes('+') && x >= 0 && 'di'.includes(c)) t = `+${t}`; }
        else this.fail(`${g} kennt der Uno nicht.`);
      }
      return fl.includes('-') ? t.padEnd(+w) : fl.includes('0') && c !== 's' ? (/^[-+]/.test(t) ? t[0] + t.slice(1).padStart(+w - 1, '0') : t.padStart(+w, '0')) : t.padStart(+w);
    });
    if (size) { const n = Math.min(size, a.length) - 1; this._hinein(a, s.slice(0, Math.max(0, n))); } else this._hinein(a, s);
    return s.length;
  }
  isAlphaNumeric(c) { return this.isAlpha(c) || this.isDigit(c); } isAscii(c) { return c >= 0 && c < 128 ? 1 : 0; } isWhitespace(c) { return c === 32 || c === 9 ? 1 : 0; } isSpace(c) { return c === 32 || (c >= 9 && c <= 13) ? 1 : 0; } isControl(c) { return (c >= 0 && c < 32) || c === 127 ? 1 : 0; }
  isGraph(c) { return c > 32 && c < 127 ? 1 : 0; } isPrintable(c) { return c > 31 && c < 127 ? 1 : 0; } isPunct(c) { return this.isGraph(c) && !this.isAlphaNumeric(c) ? 1 : 0; } isUpperCase(c) { return c >= 65 && c <= 90 ? 1 : 0; } isLowerCase(c) { return c >= 97 && c <= 122 ? 1 : 0; } isHexadecimalDigit(c) { return this.isDigit(c) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102) ? 1 : 0; }
  tolower(c) { return this.toLowerCase(c); } toupper(c) { return this.toUpperCase(c); }
  toLowerCase(c) { return this.isUpperCase(c) ? c + 32 : c; } toUpperCase(c) { return this.isLowerCase(c) ? c - 32 : c; }
  isDigit(c) { return c >= 48 && c <= 57 ? 1 : 0; } isAlpha(c) { return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ? 1 : 0; }

  arr(dims, init, zero) {
    const make = (d, src) => {
      const n = dims[d] ?? (src ? src.length : 0);
      if (src && src.length > n) this.fail(`Das Feld hat ${n} Plätze, es stehen aber ${src.length} Werte darin.`);
      if (n > 2048) this.fail('Das Feld ist zu groß. Der Uno hat nur 2 Kilobyte Arbeitsspeicher.');
      return Array.from({ length: n }, (_, i) => (d + 1 < dims.length ? make(d + 1, src?.[i]) : src?.[i] ?? (typeof zero === 'function' ? zero() : zero)));
    };
    return make(0, init);
  }
  ix(a, i) { if (!(i >= 0 && i < a.length)) this.fail(`Platz ${i} gibt es in diesem Feld nicht. Erlaubt sind 0 bis ${a.length - 1}.`); return i; }
  // struct: kopieren, Größe in Byte, Werte in den EEPROM und zurück
  cp(x) { if (Array.isArray(x)) return x.map((y) => this.cp(y)); if (x && typeof x === 'object' && !x.attach) { const o = {}; for (const k in x) o[k] = this.cp(x[k]); return o; } return x; }
  gr(ty, x) { if (Array.isArray(x)) return x.length * (x.length ? this.gr(ty, x[0]) : 0); if (ty.startsWith('S:')) return this.st[ty.slice(2)].reduce((n, [f, t, e]) => n + this.gr(t === 'arr' ? e : t, x[`f_${f}`]), 0); return SIZE[ty] ?? 1; }
  ea(a) { if (!(a >= 0 && a < 1024)) this.fail(`Adresse ${a} gibt es im EEPROM nicht. Erlaubt sind 0 bis 1023.`); return a; }
  // Jedes Schreiben dauert laut Datenblatt 3,4 ms. Das Programm läuft gleich weiter, erst der nächste Zugriff muss warten.
  epWarten() { this.us = Math.max(this.us + 2, this.epFrei || 0); }
  *epSchreib(a, v) { this.ea(a); this.epWarten(); this.ep[a] = v; this.epFrei = this.us + 3400; yield; }
  *_byte(a, v) { this.ea(a); this.epWarten(); if (this.ep[a] !== v) yield* this.epSchreib(a, v); return a + 1; }
  *eput(a, x, ty) {
    if (Array.isArray(x)) { for (const y of x) a = yield* this.eput(a, y, ty); return a; }
    if (ty.startsWith('S:')) { for (const [f, t, e] of this.st[ty.slice(2)]) a = yield* this.eput(a, x[`f_${f}`], t === 'arr' ? e : t); return a; }
    const n = SIZE[ty]; if (ty === 'str' || !n) this.fail('Einen String kann der EEPROM nicht speichern, nur Zahlen und char-Felder.');
    if (ty === 'f') FAKTEN.setFloat32(0, x, true); else FAKTEN.setInt32(0, x, true); for (let i = 0; i < n; i++) a = yield* this._byte(a, FAKTEN.getUint8(i)); return a;
  }
  eget(a, x, ty) { // liefert [Wert, nächste Adresse], Felder und struct werden an Ort und Stelle gefüllt
    if (Array.isArray(x)) { for (let i = 0; i < x.length; i++) [x[i], a] = this.eget(a, x[i], ty); return [x, a]; }
    if (ty.startsWith('S:')) { for (const [f, t, e] of this.st[ty.slice(2)]) [x[`f_${f}`], a] = this.eget(a, x[`f_${f}`], t === 'arr' ? e : t); return [x, a]; }
    const n = SIZE[ty]; if (ty === 'str' || !n) this.fail('Einen String kann der EEPROM nicht speichern, nur Zahlen und char-Felder.');
    FAKTEN.setInt32(0, 0); for (let i = 0; i < n; i++) FAKTEN.setUint8(i, this.ep[this.ea(a + i)]);
    return [{ f: () => FAKTEN.getFloat32(0, true), i16: () => FAKTEN.getInt16(0, true), u16: () => FAKTEN.getUint16(0, true), i32: () => FAKTEN.getInt32(0, true), u32: () => FAKTEN.getUint32(0, true), u8: () => FAKTEN.getUint8(0), bool: () => (FAKTEN.getUint8(0) ? 1 : 0), i8: () => FAKTEN.getInt8(0), char: () => FAKTEN.getInt8(0) }[ty](), a + n];
  }
  get EEPROM() {
    const rt = this;
    return (this._eep ||= { read: (a) => { rt.ea(a); rt.epWarten(); return rt.ep[a]; }, length: () => 1024, *write(a, v) { yield* rt.epSchreib(a, v & 255); }, *update(a, v) { yield* rt._byte(a, v & 255); } });
  }
  // Referenz auf eine einfache Variable: Die Funktion liest und schreibt das Original
  ref(o, k) { return { get v() { return o[k]; }, set v(x) { o[k] = x; } }; }
  sizeof(a, s) { return Array.isArray(a[0]) ? a.length * this.sizeof(a[0], s) : a.length * s; }
  charAt(s, i) { return i < s.length ? s.charCodeAt(i) : 0; }
  // String(zahl, HEX) schreibt klein und rechnet int mit 16 Bit, anders als Serial.print
  str(v, ty, b) { if (b === undefined || b === 10 || ty === 'f' || ty === 'str' || ty === 'cstr') return this.fmt(v, ty, b); return b < 2 ? '' : (ty === 'i32' || ty === 'u32' ? v >>> 0 : v & 65535).toString(b); }
  fmt(v, ty, arg) {
    if (ty === 'str' || ty === 'cstr') return v;
    if (ty === 'char') return String.fromCharCode(v & 255);
    if (ty === 'f') { if (Number.isNaN(v)) return 'nan'; if (!Number.isFinite(v)) return 'inf'; if (Math.abs(v) > 4294967040) return 'ovf'; return v.toFixed(Math.min(arg ?? 2, 10)); }
    if (arg && arg !== 10) return (v >>> 0).toString(arg).toUpperCase();
    return String(v);
  }
  *_print(s) {
    if (!this.baud) return; if (s.trim()) this.sag(['Gesendet', lesbar(s).trim().slice(0, 40)]);
    this.tx = Math.max(this.tx, this.us) + (s.length * 1e7) / this.baud;
    const over = this.tx - this.us - (64 * 1e7) / this.baud;
    if (over > 0) { this.us += over; yield; }
    s = this.dec.decode(Uint8Array.from(s, (c) => c.charCodeAt(0) & 255), { stream: true });
    const last = this.serial.at(-1);
    if (last && last.s.length < 400) last.s += s; else this.serial.push({ s });
    if (this.serial.length > 200) this.serial.splice(0, 100);
    this.serialN = (this.serialN || 0) + 1;
  }
  get Serial() {
    if (this._ser) return this._ser;
    const rt = this;
    const next = function* () { const t0 = rt.us; while (!rt.rx.length) { if (rt.us - t0 > rt.warte) return -1; rt.us += 1000; yield; } return rt.rx.shift(); };
    return (this._ser = {
      begin(b) { rt.baud = b; },
      *print(v, ty, a) { yield* rt._print(rt.fmt(v, ty, a)); },
      *println(v, ty, a) { yield* rt._print((ty ? rt.fmt(v, ty, a) : '') + '\n'); },
      *write(v) { yield* rt._print(typeof v === 'number' ? String.fromCharCode(v & 255) : v); },
      available: () => rt.rx.length, read: () => (rt.rx.length ? rt.rx.shift() : -1), peek: () => (rt.rx.length ? rt.rx[0] : -1), *flush() { if (rt.haupt) return; while (rt.tx > rt.us) { rt.us += Math.min(rt.tx - rt.us, 10000); yield; } }, *end() { yield* this.flush(); rt.baud = 0; }, setTimeout(ms) { rt.warte = ms * 1000; },
      *parseFloat() { let c = yield* next(); while (c >= 0 && c !== 45 && c !== 46 && !(c >= 48 && c <= 57)) c = yield* next(); let s = ''; while (c >= 0) { s += String.fromCharCode(c); if (!rt.rx.length) { const t0 = rt.us; while (!rt.rx.length && rt.us - t0 <= rt.warte) { rt.us += 1000; yield; } if (!rt.rx.length) break; } c = rt.rx[0]; if ((c >= 48 && c <= 57) || (c === 46 && !s.includes('.'))) rt.rx.shift(); else break; } return Math.fround(parseFloat(s) || 0); },
      *parseInt() { let c = yield* next(); while (c >= 0 && c !== 45 && !(c >= 48 && c <= 57)) c = yield* next(); let s = ''; while (c === 45 || (c >= 48 && c <= 57)) { s += String.fromCharCode(c); if (!rt.rx.length) break; c = rt.rx[0]; if (c >= 48 && c <= 57) rt.rx.shift(); else break; } return trunc32(parseInt(s, 10) || 0); },
      *readString() { let s = '', c; while ((c = yield* next()) >= 0) s += String.fromCharCode(c); return s; },
      *readStringUntil(e) { let s = '', c; while ((c = yield* next()) >= 0 && c !== e) s += String.fromCharCode(c); return s; },
    });
  }
  sendSerial(s) { for (const c of bytes(s)) this.rx.push(c.charCodeAt(0) & 255); if (this.rx.length > 64) this.rx.length = 64; }
  newServo() {
    const rt = this;
    return {
      pin: -1, us: 1500, lo: 544, hi: 2400,
      *attach(n, lo = 544, hi = 2400) { const p = rt._pin(n); this.pin = n; this.lo = lo; this.hi = hi; yield* rt._sync(10, true); rt.usesServo = true; rt._set(p, { mode: 1, pwm: null, tone: null, servo: { us: this.us, t0: rt.us } }); },
      *write(a) { if (a >= 544) { yield* this.writeMicroseconds(a); return; } a = Math.max(0, Math.min(180, a)); yield* this.writeMicroseconds(Math.trunc((a * (this.hi - this.lo)) / 180) + this.lo); },
      *writeMicroseconds(u) { this.us = Math.max(this.lo, Math.min(this.hi, u)); if (this.pin >= 0 && rt.pins[this.pin].servo) { yield* rt._sync(5, true); rt.pins[this.pin].servo.us = this.us; rt.dirty = true; } },
      read() { return Math.round(((this.us - this.lo) * 180) / (this.hi - this.lo)); },
      *detach() { if (this.pin >= 0) { yield* rt._sync(5, true); rt._set(rt.pins[this.pin], { servo: null }); this.pin = -1; } },
      attached() { return this.pin >= 0 ? 1 : 0; },
    };
  }
  // Wie Stepper.h: step() wartet, bis der nächste Schritt fällig ist, und kommt erst zurück, wenn alle Schritte getan sind
  newStepper(n, ...pins) {
    const rt = this, B = { 2: ['01', '11', '10', '00'], 4: ['1010', '0110', '0101', '1001'], 5: ['01101', '01001', '01011', '01010', '11010', '10010', '10110', '10100', '10101', '00101'] }[pins.length];
    for (const q of pins) this._set(this._pin(q), { mode: 1, pwm: null }); const teil = (a, b) => (b ? Math.trunc(a / b) : -1); let nr = 0, zuletzt = 0, warte = 0;
    return {
      *setSpeed(w) { warte = teil(teil(60000000, n), w) >>> 0; rt.us += 80; },
      *step(k) {
        if (rt.haupt && k) rt.fail('In einer Interrupt-Funktion steht die Uhr still. step() würde dort hängen bleiben. Merk dir nur etwas und erledige den Rest in loop().'); rt.sag(['Schrittmotor', `${k} Schritte`]);
        for (let rest = k === -32768 ? 0 : Math.abs(k); rest > 0;) {
          const jetzt = rt.micros(), fehlt = warte - ((jetzt - zuletzt) >>> 0); if (fehlt > 0) { rt.us += Math.min(fehlt, 10000); yield; continue; }
          zuletzt = jetzt; rt.us += 6; nr = k > 0 ? (nr + 1 === n ? 0 : nr + 1) : (nr || n) - 1; rest--; const b = B[nr % B.length]; for (let i = 0; i < pins.length; i++) yield* rt.digitalWrite(pins[i], +b[i]);
        }
      },
      version() { return 5; },
    };
  }
  newLCD(addr, cols, rows) {
    const rt = this;
    const l = (this.lcd = Object.assign(new Hd44780(), { addr, cols, rows, light: true, da: false }));
    // Die Befehle sind dieselben Bytes, die auch die echte Bibliothek schickt. Die Zeiten sind am übersetzten Programm gemessen, init() wartet dort über eine Sekunde.
    const bef = (v) => { l.befehl(v); rt.us += 396; }, dat = (v) => { l.daten(v & 255); rt.us += 396; }; let ctl = 4, art = 2;
    const anz = (bit, an) => { ctl = an ? ctl | bit : ctl & ~bit; bef(8 | ctl); }, modus = (bit, an) => { art = an ? art | bit : art & ~bit; bef(4 | art); };
    const zeile = [0, 64, 20, 84];
    return {
      *init() { rt.us += 50000; yield; l.light = false; rt.us += 1016000; yield; ctl = 4; art = 2; const u = rt.us; [40, 12, 1, 6, 2].forEach(bef); rt.us = u; l.da = true; },
      *display() { anz(4, true); }, *noDisplay() { anz(4, false); }, *cursor() { anz(2, true); }, *noCursor() { anz(2, false); }, *blink() { anz(1, true); }, *noBlink() { anz(1, false); },
      *scrollDisplayLeft() { bef(24); }, *scrollDisplayRight() { bef(28); }, *leftToRight() { modus(2, true); }, *rightToLeft() { modus(2, false); }, *autoscroll() { modus(1, true); }, *noAutoscroll() { modus(1, false); },
      *backlight() { l.light = true; rt.us += 60; }, *noBacklight() { l.light = false; rt.us += 60; }, *setBacklight(v) { l.light = !!v; rt.us += 60; },
      *clear() { bef(1); rt.us += 2004; yield; }, *home() { bef(2); rt.us += 2004; yield; },
      *setCursor(x, y) { x &= 255; y &= 255; if (y > rows) y = rows - 1; bef(128 | (x + (zeile[y] ?? 0))); },
      *createChar(n, f) { if (f.length < 8) rt.fail(`Ein eigenes Zeichen hat 8 Reihen, hier stehen nur ${f.length}.`); bef(64 | ((n & 7) << 3)); for (let i = 0; i < 8; i++) dat(f[i]); yield; },
      *write(v) { dat(v); yield; },
      *print(v, ty, a) { for (const c of rt.fmt(v, ty, a)) dat(c.charCodeAt(0)); yield; },
    };
  }
}
