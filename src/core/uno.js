// Laufzeit für den Arduino Uno R3: Pins, Zeit, Serial, Servo, Display
import { compileSketch, SketchError } from './sketch.js';

export const PWM_PERIOD = { 3: 2040, 9: 2040, 10: 2040, 11: 2040, 5: 1024, 6: 1024 }; // µs: 490 Hz und 977 Hz
const pinLabel = (n) => (n < 14 ? n : `A${n - 14}`);
export const pinName = (n) => (n < 14 ? `D${n}` : `A${n - 14}`);

const trunc32 = (x) => x | 0;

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
      charAt: (s, i) => this.charAt(s, i), indexOf: (s, c) => s.indexOf(typeof c === 'number' ? String.fromCharCode(c) : c),
      substring: (s, a, b) => s.substring(a, b), equals: (a, b) => (a === b ? 1 : 0), equalsIgnoreCase: (a, b) => (a.toLowerCase() === b.toLowerCase() ? 1 : 0),
      startsWith: (a, b) => (a.startsWith(b) ? 1 : 0), endsWith: (a, b) => (a.endsWith(b) ? 1 : 0), lastIndexOf: (s, c) => s.lastIndexOf(typeof c === 'number' ? String.fromCharCode(c) : c), c_str: (s) => s,
      trim: (s) => s.trim(), toUpperCase: (s) => s.toUpperCase(), toLowerCase: (s) => s.toLowerCase(), replace: (s, a, b) => (a ? s.split(a).join(b) : s), concat: (s, a) => s + a,
    };
    this.reset();
  }
  reset() {
    this.pins = Array.from({ length: 20 }, () => ({ mode: 0, out: 0, pwm: null, tone: null, servo: null, last: 0 }));
    this.us = 0; this.t0 = null; this.limit = 0; this.simUs = 0; this.line = 0; this.depth = 0;
    this.dirty = false; this.poll = false; this.seed = 1; this.changed = true;
    this.flipAt = undefined; this.rx = []; this.tx = 0; this.baud = 0; this.halted = null;
    this.lcd = null; this.stop = null; this.pause = 0; this.tat = [];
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
    let guard = 0;
    while (this.poll || this.us <= now + 1e-6) {
      this.poll = false;
      let r;
      try { r = this.gen.next(); } catch (e) {
        this.halted = { msg: e.friendly || 'Das Programm wurde angehalten.', line: this.line };
        if (!e.friendly) console.error(e);
        this.gen = null; return;
      }
      if (r.done) { this.gen = null; return; }
      if (this.stop) return;
      if (this.poll || this.dirty || ++guard > 20000) return;
    }
  }
  nextWake() { return this.gen && !this.stop ? this.us : Infinity; }
  // Schrittlauf: anhalten, Variablen lesen, weiter. Die Uhr des Programms steht, solange es angehalten ist.
  *halt(line, vars) {
    const V = []; for (const [n, ty, f] of vars) { try { const x = f(); V.push([n, Array.isArray(x) ? this._feld(x, ty) : this._zeig(x, ty)]); } catch { /* gibt es an dieser Stelle noch nicht */ } }
    this.stop = { line, vars: V, tat: this.tat }; this.tat = []; yield;
  }
  _zeig(x, ty) { return ty === 'bool' ? (x ? 'true' : 'false') : ty === 'str' || ty === 'cstr' ? `"${x}"` : ty === 'char' ? (x > 31 && x < 127 ? `'${String.fromCharCode(x)}'` : String(x)) : this.fmt(x, ty); }
  _feld(a, ty) { if (ty === 'char' && !Array.isArray(a[0])) return `"${this.cs(a)}"`; const L = a.slice(0, 12).map((x) => (Array.isArray(x) ? this._feld(x, ty) : this._zeig(x, ty))); return `${L.join(', ')}${a.length > 12 ? ', …' : ''}`; }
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
    const ref = this.vref();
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
  *delay(ms) { this.sag(['Gewartet', ms >= 1000 ? `${String(ms / 1000).replace('.', ',')} s` : `${ms} ms`]); this.us += ms * 1000; yield; }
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
  bitRead(x, n) { return (x >>> n) & 1; } bit(n) { return 1 << n; }
  round(x) { return trunc32(x >= 0 ? x + 0.5 : x - 0.5); }
  lround(x) { return this.round(x); } isnan(x) { return Number.isNaN(x) ? 1 : 0; } lowByte(x) { return x & 255; } highByte(x) { return (x >> 8) & 255; }
  // Text in char-Feldern, wie am Uno mit einer 0 am Ende
  cs(a) { let s = ''; for (const c of a) { if (!c) break; s += String.fromCharCode(c & 255); } return s; }
  strcmp(a, b) { return a === b ? 0 : a < b ? -1 : 1; } strlen(s) { return s.length; }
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
  isDigit(c) { return c >= 48 && c <= 57 ? 1 : 0; } isAlpha(c) { return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ? 1 : 0; }

  arr(dims, init, zero) {
    const make = (d, src) => {
      const n = dims[d] ?? (src ? src.length : 0);
      if (src && src.length > n) this.fail(`Das Feld hat ${n} Plätze, es stehen aber ${src.length} Werte darin.`);
      if (n > 2048) this.fail('Das Feld ist zu groß. Der Uno hat nur 2 Kilobyte Arbeitsspeicher.');
      return Array.from({ length: n }, (_, i) => (d + 1 < dims.length ? make(d + 1, src?.[i]) : src?.[i] ?? zero));
    };
    return make(0, init);
  }
  ix(a, i) { if (!(i >= 0 && i < a.length)) this.fail(`Platz ${i} gibt es in diesem Feld nicht. Erlaubt sind 0 bis ${a.length - 1}.`); return i; }
  sizeof(a, s) { return Array.isArray(a[0]) ? a.length * this.sizeof(a[0], s) : a.length * s; }
  charAt(s, i) { return i < s.length ? s.charCodeAt(i) : 0; }
  str(v, ty) { return this.fmt(v, ty); }
  fmt(v, ty, arg) {
    if (ty === 'str' || ty === 'cstr') return v;
    if (ty === 'char') return String.fromCharCode(v & 255);
    if (ty === 'f') { if (Number.isNaN(v)) return 'nan'; if (!Number.isFinite(v)) return 'inf'; if (Math.abs(v) > 4294967040) return 'ovf'; return v.toFixed(Math.min(arg ?? 2, 10)); }
    if (arg && arg !== 10) return (v >>> 0).toString(arg).toUpperCase();
    return String(v);
  }
  *_print(s) {
    if (!this.baud) return; if (s.trim()) this.sag(['Gesendet', s.trim().slice(0, 40)]);
    this.tx = Math.max(this.tx, this.us) + (s.length * 1e7) / this.baud;
    const over = this.tx - this.us - (64 * 1e7) / this.baud;
    if (over > 0) { this.us += over; yield; }
    const last = this.serial.at(-1);
    if (last && last.s.length < 400) last.s += s; else this.serial.push({ s });
    if (this.serial.length > 200) this.serial.splice(0, 100);
    this.serialN = (this.serialN || 0) + 1;
  }
  get Serial() {
    if (this._ser) return this._ser;
    const rt = this;
    const next = function* () { const t0 = rt.us; while (!rt.rx.length) { if (rt.us - t0 > 1e6) return -1; rt.us += 1000; yield; } return rt.rx.shift(); };
    return (this._ser = {
      begin(b) { rt.baud = b; },
      *print(v, ty, a) { yield* rt._print(rt.fmt(v, ty, a)); },
      *println(v, ty, a) { yield* rt._print((ty ? rt.fmt(v, ty, a) : '') + '\n'); },
      *write(v) { yield* rt._print(typeof v === 'number' ? String.fromCharCode(v & 255) : v); },
      available: () => rt.rx.length, read: () => (rt.rx.length ? rt.rx.shift() : -1), flush() {}, setTimeout() {},
      *parseInt() { let c = yield* next(); while (c >= 0 && c !== 45 && !(c >= 48 && c <= 57)) c = yield* next(); let s = ''; while (c === 45 || (c >= 48 && c <= 57)) { s += String.fromCharCode(c); if (!rt.rx.length) break; c = rt.rx[0]; if (c >= 48 && c <= 57) rt.rx.shift(); else break; } return trunc32(parseInt(s, 10) || 0); },
      *readString() { let s = '', c; while ((c = yield* next()) >= 0) s += String.fromCharCode(c); return s; },
      *readStringUntil(e) { let s = '', c; while ((c = yield* next()) >= 0 && c !== e) s += String.fromCharCode(c); return s; },
    });
  }
  sendSerial(s) { for (const c of s) this.rx.push(c.charCodeAt(0) & 255); if (this.rx.length > 64) this.rx.length = 64; }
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
  newLCD(addr, cols, rows) {
    const rt = this;
    const l = (this.lcd = { addr, cols, rows, on: false, light: true, da: false, x: 0, y: 0, buf: Array.from({ length: rows }, () => Array(cols).fill(' ')) });
    const put = (s) => { for (const c of s) { if (l.y < rows && l.x < cols) l.buf[l.y][l.x] = c; l.x++; } };
    return {
      // Die Zeiten sind am übersetzten Programm mit der echten Bibliothek gemessen. init() wartet dort über eine Sekunde.
      *init() { rt.us += 50000; yield; l.light = false; rt.us += 1016000; yield; l.on = l.da = true; l.buf.forEach((r) => r.fill(' ')); l.x = l.y = 0; },
      *display() { l.on = true; rt.us += 396; }, *noDisplay() { l.on = false; rt.us += 396; }, *noCursor() { rt.us += 396; }, *noBlink() { rt.us += 396; },
      *backlight() { l.light = true; rt.us += 60; }, *noBacklight() { l.light = false; rt.us += 60; }, *setBacklight(v) { l.light = !!v; rt.us += 60; },
      *clear() { l.buf.forEach((r) => r.fill(' ')); l.x = l.y = 0; rt.us += 2400; yield; }, *home() { l.x = l.y = 0; rt.us += 2400; yield; },
      *setCursor(x, y) { l.x = x; l.y = y; rt.us += 396; },
      *print(v, ty, a) { const s = rt.fmt(v, ty, a); put(s); rt.us += 396 * s.length; yield; },
    };
  }
}
