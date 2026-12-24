// Übersetzt Arduino-Code (C++-Teilmenge) in JavaScript-Generatoren.
// Wichtig: int hat 16 Bit, long 32 Bit, float 32 Bit, Division ganzer Zahlen schneidet ab.

import { bytes, lesbar } from './text.js';

export class SketchError extends Error {
  constructor(msg, line) { super(msg); this.name = 'SketchError'; this.line = line; }
}

const TYPES = {
  int: 'i16', short: 'i16', int16_t: 'i16', word: 'u16', uint16_t: 'u16', size_t: 'u16',
  long: 'i32', int32_t: 'i32', uint32_t: 'u32', byte: 'u8', uint8_t: 'u8', char: 'char', int8_t: 'i8',
  bool: 'bool', boolean: 'bool', float: 'f', double: 'f', String: 'str', void: 'void', auto: 'auto',
  Servo: 'Servo', LiquidCrystal_I2C: 'LCD', Stepper: 'Step',
};
export const SIZE = { i16: 2, u16: 2, i32: 4, u32: 4, u8: 1, i8: 1, char: 1, bool: 1, f: 4 };
const LIBS = { 'Servo.h': 'Servo', 'LiquidCrystal_I2C.h': 'LCD', 'Stepper.h': 'Step', 'EEPROM.h': 'EEPROM', 'Wire.h': '', 'Arduino.h': '', 'math.h': '', 'stdlib.h': '', 'string.h': '', 'stdio.h': '', 'ctype.h': '' };
const BYTES = { ...SIZE, str: 6, cstr: 2, Servo: 3, Step: 26 };
// Warum eine Bibliothek hier nicht geht und was man stattdessen nimmt
const OHNE = {
  'LiquidCrystal.h': 'LiquidCrystal.h ist für Displays mit vielen einzelnen Kabeln. Das Display hier hängt an nur zwei Datenkabeln. Nimm LiquidCrystal_I2C.h.',
  'pitches.h': 'pitches.h ist eine eigene Datei mit Notennamen, die im Sketch-Ordner liegen müsste. Schreib die Töne, die du brauchst, oben hin, zum Beispiel #define NOTE_C4 262',
  'Keyboard.h': 'Als Tastatur kann sich der Uno nicht ausgeben. Das können nur Boards wie Leonardo oder Micro.', 'Mouse.h': 'Als Maus kann sich der Uno nicht ausgeben. Das können nur Boards wie Leonardo oder Micro.',
  'SoftwareSerial.h': 'SoftwareSerial.h braucht ein zweites Gerät zum Reden, etwa ein Bluetooth-Modul. So eines gibt es hier nicht.',
};
const KEYWORDS = new Set(['if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'return', 'const', 'static', 'unsigned', 'signed', 'volatile', 'enum', 'true', 'false', 'struct', 'class', 'constexpr', 'auto']);

const CONSTS = {
  HIGH: ['1', 'i16'], LOW: ['0', 'i16'], INPUT: ['0', 'i16'], OUTPUT: ['1', 'i16'], INPUT_PULLUP: ['2', 'i16'],
  LED_BUILTIN: ['13', 'i16'], A0: ['14', 'i16'], A1: ['15', 'i16'], A2: ['16', 'i16'], A3: ['17', 'i16'], A4: ['18', 'i16'], A5: ['19', 'i16'],
  CHANGE: ['1', 'i16'], FALLING: ['2', 'i16'], RISING: ['3', 'i16'], DEFAULT: ['1', 'i16'], INTERNAL: ['3', 'i16'], EXTERNAL: ['0', 'i16'],
  EULER: ['2.7182817459106445', 'f'], DEG_TO_RAD: ['0.01745329238474369', 'f'], RAD_TO_DEG: ['57.295780181884766', 'f'],
  PI: ['3.1415927410125732', 'f'], TWO_PI: ['6.2831854820251465', 'f'], HALF_PI: ['1.5707963705062866', 'f'],
  LSBFIRST: ['0', 'i16'], MSBFIRST: ['1', 'i16'], DEC: ['10', 'i16'], HEX: ['16', 'i16'], BIN: ['2', 'i16'], OCT: ['8', 'i16'],
};

// Name: [Rückgabetyp, Argumentzahlen, blockiert?]
const FUNCS = {
  pinMode: ['void', [2], 1], digitalWrite: ['void', [2], 1], digitalRead: ['i16', [1], 1],
  analogRead: ['i16', [1], 1], analogWrite: ['void', [2], 1], delay: ['void', [1], 1], delayMicroseconds: ['void', [1], 1],
  tone: ['void', [2, 3], 1], noTone: ['void', [1], 1], pulseIn: ['u32', [2, 3], 1], shiftOut: ['void', [4], 1], shiftIn: ['u8', [3], 1],
  millis: ['u32', [0]], micros: ['u32', [0]], random: ['i32', [1, 2]], randomSeed: ['void', [1]],
  map: ['i32', [5]], pow: ['f', [2]], sqrt: ['f', [1]], sin: ['f', [1]], cos: ['f', [1]], tan: ['f', [1]],
  exp: ['f', [1]], log: ['f', [1]], log10: ['f', [1]], floor: ['f', [1]], ceil: ['f', [1]], fabs: ['f', [1]],
  round: ['i32', [1]], isDigit: ['bool', [1]], isAlpha: ['bool', [1]], bitRead: ['i16', [2]], bit: ['i32', [1]],
  attachInterrupt: ['void', [3], 1], detachInterrupt: ['void', [1]], digitalPinToInterrupt: ['i16', [1]], interrupts: ['void', [0], 1], noInterrupts: ['void', [0]], analogReference: ['void', [1]], pulseInLong: ['u32', [2, 3], 1],
  atan: ['f', [1]], atan2: ['f', [2]], asin: ['f', [1]], acos: ['f', [1]], fmod: ['f', [2]], trunc: ['f', [1]], hypot: ['f', [2]], radians: ['f', [1]], degrees: ['f', [1]], isinf: ['i16', [1]],
  isAlphaNumeric: ['bool', [1]], isAscii: ['bool', [1]], isWhitespace: ['bool', [1]], isSpace: ['bool', [1]], isControl: ['bool', [1]], isGraph: ['bool', [1]], isPrintable: ['bool', [1]], isPunct: ['bool', [1]], isUpperCase: ['bool', [1]], isLowerCase: ['bool', [1]], isHexadecimalDigit: ['bool', [1]],
  tolower: ['i16', [1]], toupper: ['i16', [1]], toLowerCase: ['i16', [1]], toUpperCase: ['i16', [1]],
  lround: ['i32', [1]], isnan: ['bool', [1]], lowByte: ['u8', [1]], highByte: ['u8', [1]],
};
// Makros: Eine eigene Variable darf trotzdem so heißen, zum Beispiel degrees
const MAKRO = new Set(['radians', 'degrees', 'bitRead', 'bit', 'lowByte', 'highByte', 'interrupts', 'noInterrupts', 'digitalPinToInterrupt']);
const METHODS = {
  Serial: {
    begin: ['void', [1], 0], print: ['void', [1, 2], 1], println: ['void', [0, 1, 2], 1], available: ['i16', [0]], read: ['i16', [0]],
    parseInt: ['i32', [0], 1], parseFloat: ['f', [0], 1], peek: ['i16', [0]], end: ['void', [0], 1], readString: ['str', [0], 1], readStringUntil: ['str', [1], 1], write: ['void', [1], 1], flush: ['void', [0], 1], setTimeout: ['void', [1]],
  },
  Servo: { attach: ['void', [1, 3], 1], write: ['void', [1], 1], writeMicroseconds: ['void', [1], 1], read: ['i16', [0]], detach: ['void', [0], 1], attached: ['bool', [0]] },
  Step: { setSpeed: ['void', [1], 1], step: ['void', [1], 1], version: ['i16', [0]] },
  LCD: { init: ['void', [0], 1], home: ['void', [0], 1], display: ['void', [0], 1], noDisplay: ['void', [0], 1], setBacklight: ['void', [1], 1], noCursor: ['void', [0], 1], noBlink: ['void', [0], 1], cursor: ['void', [0], 1], blink: ['void', [0], 1], scrollDisplayLeft: ['void', [0], 1], scrollDisplayRight: ['void', [0], 1], autoscroll: ['void', [0], 1], noAutoscroll: ['void', [0], 1], leftToRight: ['void', [0], 1], rightToLeft: ['void', [0], 1], createChar: ['void', [2], 1], write: ['void', [1], 1], backlight: ['void', [0], 1], noBacklight: ['void', [0], 1], clear: ['void', [0], 1], setCursor: ['void', [2], 1], print: ['void', [1, 2], 1] },
  EEPROM: { read: ['u8', [1]], write: ['void', [2], 1], update: ['void', [2], 1], length: ['u16', [0]], get: ['void', [2]], put: ['void', [2], 1] },
  str: { length: ['u16', [0]], toInt: ['i32', [0]], toFloat: ['f', [0]], charAt: ['char', [1]], indexOf: ['i16', [1, 2]], substring: ['str', [1, 2]], equals: ['bool', [1]], equalsIgnoreCase: ['bool', [1]], startsWith: ['bool', [1, 2]], compareTo: ['i16', [1]], reserve: ['u8', [1]], endsWith: ['bool', [1]], lastIndexOf: ['i16', [1, 2]], c_str: ['cstr', [0]],
    trim: ['void', [0]], toUpperCase: ['void', [0]], toLowerCase: ['void', [0]], replace: ['void', [2]], concat: ['void', [1]], setCharAt: ['void', [2]], remove: ['void', [1, 2]] },
};
const AENDERN = new Set(['trim', 'toUpperCase', 'toLowerCase', 'replace', 'concat', 'setCharAt', 'remove']); // verändern den Text selbst
const TEXTFUNKTIONEN = ['snprintf', 'sprintf', 'strcmp', 'strlen', 'dtostrf', 'strcpy', 'strcat', 'itoa', 'atoi', 'atol', 'atof'];

// Zerlegt Text in Zeichen und Wörter. Zeilen mit # gehen an amZaun, das liefert false, wenn die Zeile zu überspringen ist.
function zerlegen(src, line, amZaun) {
  const toks = [];
  let i = 0;
  const push = (t, v, extra) => toks.push({ t, v, line, ...extra });
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const l0 = line; i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; }
      if (i >= n) throw new SketchError('Der Kommentar wird nie mit */ beendet.', l0);
      i += 2; continue;
    }
    if (c === '#') {
      if (!amZaun) throw new SketchError('# geht in einem #define nicht.', line);
      let e = i, d = '', l0 = line;
      for (;;) { let f = src.indexOf('\n', e); if (f < 0) f = n; const z = src.slice(e, f).replace(/\r$/, ''); e = f; if (!z.endsWith('\\')) { d += z; break; } d += `${z.slice(0, -1)} `; e++; line++; if (e >= n) break; }
      i = e;
      // Zeilen in einem abgeschalteten #ifdef überspringt der echte Übersetzer auch
      let weiter = amZaun(d.replace(/\/\*.*?\*\//g, ' ').replace(/\/\/.*$/, '').trim(), l0, toks);
      while (!weiter) {
        if (i >= n) throw new SketchError('Zu diesem #ifdef fehlt das #endif.', l0);
        i++; line++; let f = src.indexOf('\n', i); if (f < 0) f = n; const z = src.slice(i, f).trim(); i = f;
        if (z[0] === '#') weiter = amZaun(z.replace(/\/\/.*$/, '').trim(), line, toks);
      }
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i; while (j < n && /\w/.test(src[j])) j++;
      const v = src.slice(i, j); i = j;
      push('id', v);
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const m = src.slice(i).match(/^(0[xX][0-9a-fA-F]+|0[bB][01]+|(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)([uUlLfF]*)/);
      i += m[0].length;
      if (/[A-Za-z_]/.test(src[i] || '')) throw new SketchError(`Mit der Zahl ${m[0]} stimmt etwas nicht. Namen dürfen nicht mit einer Ziffer beginnen.`, line);
      const body = m[1], suf = m[4].toLowerCase();
      const isF = /^[0-9.]/.test(body) && !/^0[xXbB]/.test(body) && (/[.eE]/.test(body) || suf.includes('f'));
      let val;
      if (isF) val = Math.fround(parseFloat(body));
      else if (/^0[0-7]+$/.test(body)) val = parseInt(body, 8);
      else val = Number(body);
      const hex = /^0[xXbB]/.test(body);
      let ty = 'f';
      if (!isF) {
        const u = suf.includes('u'), l = suf.includes('l');
        if (l) ty = u ? 'u32' : 'i32';
        else if (u) ty = val > 65535 ? 'u32' : 'u16';
        else ty = val <= 32767 ? 'i16' : hex && val <= 65535 ? 'u16' : val <= 2147483647 ? 'i32' : 'u32';
      }
      push('num', val, { ty }); continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1, s = '', roh = false;
      while (j < n && src[j] !== c) {
        if (src[j] === '\n') throw new SketchError('Hier fehlt ein schließendes Anführungszeichen.', line);
        if (src[j] === '\\') {
          j++;
          let m;
          if (src[j] === 'x' && (m = src.slice(j + 1).match(/^[0-9a-fA-F]+/))) {
            const x = parseInt(m[0], 16); if (x > 255) throw new SketchError(`Nach \\x gehören alle Zeichen von 0 bis 9 und A bis F noch zur Zahl, hier also ${m[0]}. Trenn den Text davor: "\\x${m[0].slice(0, 2)}" "${m[0].slice(2)}"`, line);
            s += String.fromCharCode(x); roh = true; j += m[0].length;
          } else if ((m = src.slice(j).match(/^[0-7]{1,3}/))) { s += String.fromCharCode(parseInt(m[0], 8) & 255); roh = true; j += m[0].length - 1; }
          else s += { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?' }[src[j]] ?? src[j];
        } else s += bytes(String.fromCodePoint(src.codePointAt(j))), src.codePointAt(j) > 65535 && j++;
        j++;
      }
      if (j >= n) throw new SketchError('Hier fehlt ein schließendes Anführungszeichen.', line);
      i = j + 1;
      if (c === '"') push('str', s);
      else {
        if (s.length > 1 && !roh && [...lesbar(s)].length === 1) throw new SketchError(`Das Zeichen ${lesbar(s)} braucht am Arduino zwei Plätze. Nimm doppelte Anführungszeichen, also "${lesbar(s)}".`, line);
        if (s.length !== 1) throw new SketchError("In einfachen Anführungszeichen darf nur ein einzelnes Zeichen stehen. Für Text nimm doppelte.", line);
        push('num', (s.charCodeAt(0) << 24) >> 24, { ty: 'char' });
      }
      continue;
    }
    const op = ['<<=', '>>=', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '->'].find((o) => src.startsWith(o, i)) || c;
    if (op.length === 1 && !'+-*/%=<>!&|^~?:;,.(){}[]'.includes(op)) throw new SketchError(`Das Zeichen ${op} gehört hier nicht hin.`, line);
    push('op', op); i += op.length;
  }
  return { toks, line };
}
// Vordefiniert ist am Uno zum Beispiel ARDUINO_AVR_UNO, wichtig für #ifdef
const VORGABEN = new Set(['ARDUINO', '__AVR__', 'ARDUINO_ARCH_AVR', 'ARDUINO_AVR_UNO', '__AVR_ATmega328P__', 'F_CPU', '__cplusplus', ...Object.keys(CONSTS).filter((k) => !/^A\d$/.test(k))]);
function tokenize(src) {
  const defines = new Map(), libs = new Set(), aus = [], wenn = [];
  let fertig = 0;
  // Setzt Makros ein, auch verschachtelte. Ein Makro ersetzt sich nie selbst.
  const einsetzen = (L, weg, zeile) => {
    const out = [];
    for (let i = 0; i < L.length; i++) {
      const t = zeile ? { ...L[i], line: zeile } : L[i], d = t.t === 'id' && !weg.has(t.v) ? defines.get(t.v) : null;
      if (!d || (d.namen && L[i + 1]?.v !== '(')) { out.push(t); continue; }
      const neu = new Set(weg).add(t.v);
      let T = d.toks;
      if (d.namen) {
        const a = [[]]; let k = i + 2, tief = 1;
        for (; k < L.length; k++) { const x = L[k]; if (x.t === 'op' && '([{'.includes(x.v)) tief++; if (x.t === 'op' && ')]}'.includes(x.v) && --tief === 0) break; if (x.t === 'op' && x.v === ',' && tief === 1) a.push([]); else a.at(-1).push(x); }
        if (k >= L.length) throw new SketchError(`Nach ${t.v} fehlt die schließende Klammer.`, t.line);
        const zahl = d.namen.length === 0 && a.length === 1 && !a[0].length ? 0 : a.length;
        if (zahl !== d.namen.length) throw new SketchError(`${t.v} braucht ${d.namen.length} ${d.namen.length === 1 ? 'Wert' : 'Werte'} in der Klammer, hier sind es ${zahl}.`, t.line);
        const voll = a.map((x) => einsetzen(x, weg)); T = T.flatMap((x) => { const q = x.t === 'id' ? d.namen.indexOf(x.v) : -1; return q < 0 ? [x] : voll[q]; }); i = k;
      }
      out.push(...einsetzen(T, neu, t.line).map((x) => (x.v === ';' && d.punkt ? { ...x, makro: t.v } : x)));
    }
    return out;
  };
  const spuele = (toks) => { aus.push(...einsetzen(toks.slice(fertig), new Set())); fertig = toks.length; };
  const da = (n) => defines.has(n) || VORGABEN.has(n);
  const amZaun = (d, line, toks) => {
    let m; const an = wenn.every((x) => x.an);
    if ((m = d.match(/^#\s*(ifdef|ifndef|if)\b\s*(.*)$/))) {
      let x = false;
      if (an) {
        if (m[1] === 'if') {
          let t = m[2].replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, n) => (da(n) ? '1' : '0')).replace(/\b[A-Za-z_]\w*\b/g, (n) => { const q = defines.get(n)?.toks; return q?.length === 1 && q[0].t === 'num' ? String(q[0].v) : '0'; });
          if (!/^[\d\s()!<>=&|+*/-]+$/.test(t)) throw new SketchError('Diese Bedingung nach #if versteht Voltagee nicht.', line);
          try { x = !!Number(new Function(`return ${t}`)()); } catch { throw new SketchError('Diese Bedingung nach #if versteht Voltagee nicht.', line); }
        } else x = da(m[2].trim()) === (m[1] === 'ifdef');
      }
      wenn.push({ an: x, war: x || !an, line });
    } else if (/^#\s*else\b/.test(d) || (m = d.match(/^#\s*elif\b\s*(.*)$/))) {
      const w = wenn.at(-1); if (!w) throw new SketchError('Vor diesem #else fehlt ein #ifdef.', line);
      if (m) { const merk = wenn.pop(); if (merk.war) wenn.push({ ...merk, an: false }); else { amZaun(`#if ${m[1]}`, line, toks); } } else { w.an = !w.war; w.war = true; }
    } else if (/^#\s*endif\b/.test(d)) { if (!wenn.pop()) throw new SketchError('Vor diesem #endif fehlt ein #ifdef.', line); }
    else if (!an) { /* übersprungen */ }
    else if ((m = d.match(/^#\s*include\s*[<"]([^>"]+)[>"]/))) {
      if (!(m[1] in LIBS)) throw new SketchError(OHNE[m[1]] || `Die Bibliothek ${m[1]} kennt Voltagee nicht. Möglich sind ${MIT.join(', ')}.`, line);
      libs.add(LIBS[m[1]]);
    } else if ((m = d.match(/^#\s*define\s+(\w+)(?:\(([^)]*)\))?\s*(.*)$/))) {
      spuele(toks);
      const T = zerlegen(m[3], line).toks; defines.set(m[1], { toks: T, namen: m[2] === undefined ? null : m[2].split(',').map((x) => x.trim()).filter(Boolean), punkt: T.at(-1)?.v === ';' });
    } else if ((m = d.match(/^#\s*undef\s+(\w+)/))) { spuele(toks); defines.delete(m[1]); }
    else if (!/^#\s*(pragma\b.*|error\b.*)?$/.test(d) || /^#\s*error/.test(d)) throw new SketchError(/error/.test(d) ? d.replace(/^#\s*error\s*/, '') : `Die Anweisung ${d.split(/\s/)[0]} wird nicht unterstützt.`, line);
    return wenn.every((x) => x.an);
  };
  const { toks, line } = zerlegen(src, 1, amZaun);
  if (wenn.length) throw new SketchError('Zu diesem #ifdef fehlt das #endif.', wenn[0].line);
  spuele(toks); aus.push({ t: 'eof', v: 'Ende', line });
  return { toks: aus, libs };
}
const MIT = Object.keys(LIBS).filter((k) => LIBS[k]);

const wrap = (js, ty) => ({
  i16: `((${js})<<16>>16)`, u16: `((${js})&65535)`, i32: `((${js})|0)`, u32: `((${js})>>>0)`, u8: `((${js})&255)`,
  i8: `((${js})<<24>>24)`, char: `((${js})<<24>>24)`, bool: `((${js})?1:0)`, f: `Math.fround(${js})`,
}[ty] || js);
// Ohne Prototyp, damit Namen wie constructor im Code nie ein Treffer sind
for (const o of [TYPES, SIZE, BYTES, LIBS, OHNE, CONSTS, FUNCS, METHODS, ...Object.values(METHODS)]) Object.setPrototypeOf(o, null);
const isNum = (t) => t in SIZE;
const isInt = (t) => isNum(t) && t !== 'f';
const promote = (t) => (['u8', 'i8', 'char', 'bool'].includes(t) ? 'i16' : t);
function common(a, b) {
  if (a === 'f' || b === 'f') return 'f';
  a = promote(a); b = promote(b);
  if (a === 'u32' || b === 'u32') return 'u32';
  if (a === 'i32' || b === 'i32') return 'i32';
  return a === 'u16' || b === 'u16' ? 'u16' : 'i16';
}

export const BEFEHLE = { funktionen: [...Object.keys(FUNCS), 'bitSet', 'bitClear', 'bitToggle', 'bitWrite', ...TEXTFUNKTIONEN], klassen: Object.fromEntries(Object.entries(METHODS).map(([k, v]) => [k === 'str' ? 'String' : k === 'LCD' ? 'LiquidCrystal_I2C' : k === 'Step' ? 'Stepper' : k, Object.keys(v)])) };

export function compileSketch(src) {
  const { toks, libs } = tokenize(src);
  let p = 0, tmpN = 0, temps = [], statics = [], curRet = null, loopDepth = 0, switchDepth = 0;
  const scopes = [new Map()];
  const funcs = new Map();
  const T = Object.create(TYPES), structs = new Map(); // eigene Typen: struct und typedef
  const istS = (t) => t.startsWith('S:');
  const enums = new Set(toks.filter((t, i) => t.t === 'id' && toks[i - 1]?.t === 'id' && toks[i - 1].v === 'enum').map((t) => t.v));
  const usedPins = new Set();
  const peek = (k = 0) => toks[Math.min(p + k, toks.length - 1)];
  const err = (m, l) => { throw new SketchError(m, l ?? peek().line); };
  const is = (v) => peek().t === 'op' && peek().v === v;
  const isId = (v) => peek().t === 'id' && peek().v === v;
  const eat = (v) => (is(v) ? (p++, true) : false);
  const show = (t) => (t.t === 'eof' ? 'das Ende des Codes' : t.t === 'str' ? `"${t.v}"` : `${t.v}`);
  const makroPunkt = (t) => { if (t.makro) err(`Hinter #define ${t.makro} steht ein Strichpunkt. Der gehört dort nicht hin.`, t.line); };
  const need = (v) => {
    if (eat(v)) return;
    makroPunkt(peek());
    if (v === ';') {
      const prev = toks[p - 1] || peek();
      err('Am Ende dieser Zeile fehlt ein Strichpunkt ( ; ).', prev.line);
    }
    if (v === '}') err('Eine geschweifte Klammer } fehlt.');
    err(`Hier fehlt ${v}. Gefunden wurde ${show(peek())}.`);
  };
  const look = (name) => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(name)) return scopes[i].get(name); return null; };
  const declare = (name, info, line) => {
    if (structs.has(name) && scopes.length === 1) err(`${name} heißt schon ein struct. Wähle einen anderen Namen.`, line);
    const s = scopes[scopes.length - 1];
    if (s.has(name)) err(`${name} gibt es an dieser Stelle schon. Wähle einen anderen Namen.`, line);
    if (scopes.length === 1 && ((name in FUNCS && !MAKRO.has(name)) || name in CONSTS)) err(`${name} ist ein Wort, das Arduino schon benutzt. Wähle einen anderen Namen.`, line);
    s.set(name, info);
    return info;
  };
  const tmp = () => { const t = `$${tmpN++}`; temps.push(t); return t; };

  function typeAhead(k = 0) {
    const t = peek(k);
    return t.t === 'id' && (t.v in T || ['const', 'constexpr', 'static', 'unsigned', 'signed', 'volatile'].includes(t.v) || enums.has(t.v) || (t.v === 'struct' && peek(k + 1).v in T));
  }
  function parseType(darfRef) {
    let ref = false, cst = false, stat = false, uns = null, base = null;
    const line = peek().line;
    for (;;) {
      const t = peek();
      if (t.t !== 'id') break;
      if (t.v === 'const' || t.v === 'constexpr') { cst = true; p++; } else if (t.v === 'static') { stat = true; p++; } else if (t.v === 'volatile') p++;
      else if (t.v === 'struct' && base === null && peek(1).v in T) p++;
      else if (t.v === 'unsigned') { uns = true; p++; } else if (t.v === 'signed') { uns = false; p++; }
      else if (base === null && enums.has(t.v)) { base = 'i16'; p++; }
      else if (base === 'i32' && t.v === 'long') err('long long gibt es hier nicht. Nimm long, das reicht bis rund 2 Milliarden.', line);
      else if (t.v in T && (base === null || (['i32', 'i16'].includes(base) && ['long', 'int'].includes(t.v)))) { base = base === 'i32' ? 'i32' : T[t.v]; p++; }
      else break;
    }
    if (base === null) { if (uns === null) err('Hier wird ein Datentyp erwartet, zum Beispiel int.', line); base = 'i16'; }
    if (uns) base = { i16: 'u16', i32: 'u32', char: 'u8' }[base] || err(base === 'u8' ? 'byte ist schon ohne Vorzeichen. Lass unsigned weg.' : 'unsigned passt nicht zu diesem Datentyp.', line);
    if (base === 'Servo' && !libs.has('Servo')) err('Für Servo fehlt ganz oben die Zeile #include <Servo.h>', line);
    if (base === 'Step' && !libs.has('Step')) err('Für den Schrittmotor fehlt ganz oben die Zeile #include <Stepper.h>', line);
    if (base === 'LCD' && !libs.has('LCD')) err('Für das Display fehlt ganz oben die Zeile #include <LiquidCrystal_I2C.h>', line);
    if (base === 'char' && is('*')) { p++; base = 'cstr'; cst = false; if (isId('const')) { cst = true; p++; } } // const char* ist fester Text
    if (is('*')) err('Zeiger ( * ) unterstützt Voltagee nicht. Um eine Variable in einer Funktion zu ändern, nimm & statt *.');
    if (is('&')) { if (!darfRef) err('Das & geht nur bei den Werten einer Funktion, zum Beispiel void plus(int &zahl).'); p++; ref = true; }
    return { ty: base, cst, stat, ref };
  }

  // Ein char-Feld wird überall, wo Text gebraucht wird, wie am Arduino bis zur ersten 0 gelesen
  const text = (e) => (e.ty === 'arr' && e.el === 'char' && e.dims === 1 ? { js: `rt.cs(${e.js})`, ty: 'cstr' } : e);
  const istText = (e) => e.ty === 'str' || e.ty === 'cstr';
  const conv = (e, ty, line) => {
    if (e.ty === ty) return istS(ty) && e.lv ? `rt.cp(${e.js})` : e.js; // ein struct wird beim Zuweisen kopiert
    if (e.ty === 'fn') err(`Nach ${e.name} fehlen die Klammern ( ).`, line);
    if (ty === 'str' || ty === 'cstr') e = text(e);
    if (e.ty === 'arr') err('Ein ganzes Feld passt hier nicht. Nimm einen Platz daraus, zum Beispiel mit [0].', line);
    if (ty === 'cstr') { if (e.ty === 'cstr') return e.js; err(e.ty === 'str' ? 'Hier braucht der Arduino festen Text. Häng .c_str() an den String.' : `Ein Wert vom Typ ${nameOf(e.ty)} passt hier nicht, erwartet wird Text.`, line); }
    if (ty === 'str' && e.ty === 'cstr') return e.js;
    if (ty === 'str') return `rt.str(${e.js},'${e.ty}')`;
    if (!isNum(ty) || !isNum(e.ty)) {
      if (e.ty === 'void') err('Diese Funktion liefert keinen Wert zurück.', line);
      err(`Ein Wert vom Typ ${nameOf(e.ty)} passt hier nicht, erwartet wird ${nameOf(ty)}.`, line);
    }
    if (ty === 'f') return isInt(e.ty) && !['i32', 'u32'].includes(e.ty) ? e.js : wrap(e.js, 'f');
    if (e.ty === 'f' && ty !== 'bool') return ty === 'u32' ? wrap(`Math.trunc(${e.js})`, 'u32') : wrap(`Math.trunc(${e.js})`, ty);
    if (ty === 'i32' && ['i16', 'u16', 'u8', 'i8', 'char', 'bool'].includes(e.ty)) return e.js;
    if (ty === 'i16' && ['u8', 'i8', 'char', 'bool'].includes(e.ty)) return e.js;
    return wrap(e.js, ty);
  };
  const cond = (e) => { if (e.ty === 'fn') err(`Nach ${e.name} fehlen die Klammern ( ).`); if (e.ty === 'str' || !isNum(e.ty)) err('Als Bedingung wird eine Zahl oder ein Vergleich gebraucht.'); return e.js; };

  // Ausdrücke
  const PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
  function binary(op, a, b, line) {
    a = text(a); b = text(b);
    if ((a.ty === 'cstr' || b.ty === 'cstr') && a.ty !== 'str' && b.ty !== 'str') { // Der Arduino rechnet hier mit Adressen statt mit Text
      if (op === '+') err(a.ty === b.ty ? 'Zwei Texte in Anführungszeichen kann der Arduino nicht mit + verbinden. Schreib sie zusammen in ein Paar Anführungszeichen.' : 'Text in Anführungszeichen und eine Zahl kann der Arduino nicht mit + verbinden. Pack die Zahl in String(…) oder gib beides nacheinander mit print aus.', line);
      if (op === '==' || op === '!=') err('So vergleicht der Arduino nicht den Text. Nimm strcmp(a, b) == 0 oder eine Variable vom Typ String.', line);
      err(`Mit Text kann man nicht ${op} rechnen.`, line);
    }
    if (a.ty === 'str' || b.ty === 'str') {
      if (op === '+') return { js: `(${conv(a, 'str', line)}+${conv(b, 'str', line)})`, ty: 'str' };
      if (['==', '!=', '<', '>', '<=', '>='].includes(op)) {
        for (const [x, y] of [[a, b], [b, a]]) if (isNum(x.ty)) err(`${nameOf(y.ty)} und ${nameOf(x.ty)} lassen sich nicht vergleichen. ${x.ty === 'char' ? `Nimm doppelte Anführungszeichen oder ein einzelnes Zeichen wie text[0].` : 'Mach aus dem Text zuerst eine Zahl, zum Beispiel mit text.toInt().'}`, line);
        if (a.ty !== 'str') err('Beim Vergleichen muss die Variable vom Typ String links stehen, der feste Text rechts.', line);
        return ['==', '!='].includes(op) ? { js: `(${a.js}${op}=${b.js}?1:0)`, ty: 'bool' } : { js: `(rt.strcmp(${a.js},${b.js})${op}0?1:0)`, ty: 'bool' };
      }
      err(`Mit Text kann man nicht ${op} rechnen.`, line);
    }
    if (!isNum(a.ty) || !isNum(b.ty)) err(`Mit ${nameOf(isNum(a.ty) ? b.ty : a.ty)} kann man hier nicht rechnen.`, line);
    if (op === '&&' || op === '||') return { js: `((${a.js})${op}(${b.js})?1:0)`, ty: 'bool' };
    if (op === '<<' || op === '>>') {
      if (a.ty === 'f' || b.ty === 'f') err('Bits verschieben geht nur mit ganzen Zahlen.', line);
      const t = promote(a.ty);
      const o = op === '>>' && t[0] === 'u' ? '>>>' : op;
      return { js: wrap(`(${a.js})${o}(${b.js})`, t), ty: t };
    }
    const t = common(a.ty, b.ty);
    const x = conv(a, t, line), y = conv(b, t, line);
    if (['==', '!=', '<', '>', '<=', '>='].includes(op)) return { js: `(${x}${op}${y}?1:0)`, ty: 'bool' };
    if (['|', '&', '^', '%'].includes(op) && t === 'f') err(`Der Rechenschritt ${op} geht nur mit ganzen Zahlen.`, line);
    if (t === 'f') return { js: `Math.fround(${x}${op}${y})`, ty: 'f' };
    if (op === '/' || op === '%') return { js: wrap(`rt.${op === '/' ? 'div' : 'mod'}(${x},${y})`, t), ty: t };
    if (op === '*' && t.endsWith('32')) return { js: wrap(`Math.imul(${x},${y})`, t), ty: t };
    return { js: wrap(`${x}${op}${y}`, t), ty: t };
  }
  function expr() { return assign(); }
  function assign() {
    const line = peek().line;
    const l = ternary();
    const t = peek();
    if (t.t === 'op' && (t.v === '=' || (t.v.endsWith('=') && t.v.length >= 2 && !['==', '!=', '<=', '>='].includes(t.v)))) {
      p++;
      if (l.zeichen) { // text[0] = 'A'
        if (l.zeichen.cst || !l.zeichen.lv) err('Diesen Text kann man nicht ändern.', line);
        const z = l.zeichen, r = assign(), i = tmp(), v = t.v === '=' ? r : binary(t.v.slice(0, -1), { js: `rt.charAt(${z.js},${i})`, ty: 'char' }, r, line);
        return { js: `(${i}=${l.platz},${z.lv}=rt.S.setCharAt(${z.lv},${i},${conv(v, 'char', line)}))`, ty: 'void' };
      }
      if (!l.lv) err('Links vom Gleichheitszeichen muss eine Variable stehen.', line);
      if (l.cst) err('Diese Variable ist const und darf nicht geändert werden.', line);
      if (t.v === '=' && istS(l.ty) && is('{')) return { js: `(${l.lv}=${structInit(l.ty)})`, ty: l.ty };
      const r = assign();
      if (t.v === '=') return { js: `(${l.lv}=${conv(r, l.ty, line)})`, ty: l.ty };
      const [pre, lv] = stable(l);
      const v = binary(t.v.slice(0, -1), { js: lv, ty: l.ty }, r, line);
      return { js: `(${pre}${lv}=${conv(v, l.ty, line)})`, ty: l.ty };
    }
    return l;
  }
  // Index nur einmal auswerten
  function stable(l) {
    if (l.obj) { const t = tmp(); return [`${t}=${l.obj},`, `${t}.f_${l.feld}`]; }
    if (!l.idx) return ['', l.lv];
    const t = tmp();
    return [`${l.kopf !== l.arr ? `${l.kopf},` : ''}${t}=rt.ix(${l.arr},${l.idx}),`, `${l.arr}[${t}]`];
  }
  function ternary() {
    const c = bin(0);
    if (!is('?')) return c;
    const line = peek().line; p++;
    const a = text(assign()); need(':'); const b = text(assign());
    if (istText(a) !== istText(b)) err('Vor und nach dem Doppelpunkt muss dieselbe Art von Wert stehen. Hier ist eines Text und das andere nicht.', line);
    const t = a.ty === b.ty ? a.ty : istText(a) ? 'str' : common(a.ty, b.ty);
    return { js: `((${cond(c)})?${conv(a, t, line)}:${conv(b, t, line)})`, ty: t };
  }
  function bin(min) {
    let l = unary();
    for (;;) {
      const t = peek();
      const pr = t.t === 'op' ? PREC[t.v] : 0;
      if (!pr || pr <= min) return l;
      p++;
      l = binary(t.v, l, bin(pr), t.line);
    }
  }
  function unary() {
    const t = peek();
    if (t.t === 'op') {
      if (t.v === '-' || t.v === '+' || t.v === '~' || t.v === '!') {
        p++;
        const e = unary();
        if (!isNum(e.ty)) err(`Vor ${nameOf(e.ty)} passt kein ${t.v}.`, t.line);
        if (t.v === '!') return { js: `((${e.js})?0:1)`, ty: 'bool' };
        const ty = promote(e.ty);
        if (t.v === '+') return { js: e.js, ty };
        if (t.v === '~' && ty === 'f') err('~ geht nur mit ganzen Zahlen.', t.line);
        return { js: ty === 'f' ? `(-(${e.js}))` : wrap(`${t.v}(${e.js})`, ty), ty };
      }
      if (t.v === '++' || t.v === '--') {
        p++;
        const e = unary();
        if (!e.lv || e.cst) err(`${t.v} braucht eine veränderbare Variable.`, t.line);
        const [pre, lv] = stable(e);
        return { js: `(${pre}${lv}=${wrap(`${lv}${t.v[0]}1`, e.ty)})`, ty: e.ty };
      }
      if (t.v === '&' || t.v === '*') err('Zeiger unterstützt Voltagee nicht.', t.line);
      makroPunkt(t);
      if (t.v === '(' && typeAhead(1)) {
        p++;
        const { ty } = parseType(); need(')');
        const e = unary();
        return { js: conv(e, ty, t.line), ty };
      }
    }
    return postfix();
  }
  function args() {
    need('(');
    const a = [];
    if (!is(')')) do a.push(assign()); while (eat(','));
    need(')');
    return a;
  }
  function checkArgs(name, sig, a, line) {
    if (!sig[1].includes(a.length)) err(`${name} braucht ${sig[1].join(' oder ')} ${sig[1].at(-1) === 1 ? 'Wert' : 'Werte'} in der Klammer, hier sind es ${a.length}.`, line);
  }
  function postfix() {
    let e = primary();
    for (;;) {
      const t = peek();
      if (t.t !== 'op') return e;
      if (t.v === '[') {
        p++;
        const i = expr(); need(']');
        if (!isInt(i.ty)) err('Der Platz in einem Feld muss eine ganze Zahl sein.', t.line);
        if (istText(e)) { e = { js: `rt.charAt(${e.js},${i.js})`, ty: 'char', ...(e.ty === 'str' ? { zeichen: e, platz: i.js } : {}) }; continue; }
        if (e.ty === 'EEPROM') { e = { js: `rt.EEPROM.read(${i.js})`, ty: 'u8', eep: i.js }; const o = peek(); if (o.t === 'op' && (o.v === '=' || /^([-+*/%&|^]|<<|>>)=$/.test(o.v) || o.v === '++' || o.v === '--')) { p++; const q = tmp(); const w = o.v === '=' ? assign() : binary(o.v.length === 3 ? o.v.slice(0, 2) : o.v[0], { js: `rt.EEPROM.read(${q})`, ty: 'u8' }, /^(\+\+|--)$/.test(o.v) ? { js: '1', ty: 'i16' } : assign(), t.line); e = { js: `(${q}=${i.js},yield* rt.EEPROM.write(${q},${conv(w, 'u8', t.line)}))`, ty: 'void' }; } continue; }
        if (!e.dims) err('Eckige Klammern gehen nur bei Feldern (Arrays).', t.line);
        let arr = e.js, kopf = e.js; if (!/^[\w$]+$/.test(arr)) { arr = tmp(); kopf = `(${arr}=${e.js})`; } // nur einmal auswerten
        const lv = `${kopf}[rt.ix(${arr},${i.js})]`;
        e = { js: lv, ty: e.dims > 1 ? 'arr' : e.el, el: e.el, dims: e.dims - 1, lv: e.dims > 1 ? null : lv, arr, kopf, idx: i.js, cst: e.cst };
      } else if (t.v === '++' || t.v === '--') {
        p++;
        if (!e.lv || e.cst) err(`${t.v} braucht eine veränderbare Variable.`, t.line);
        const [pre, lv] = stable(e), o = tmp();
        e = { js: `(${pre}${o}=${lv},${lv}=${wrap(`${o}${t.v[0]}1`, e.ty)},${o})`, ty: e.ty };
      } else if (t.v === '.') {
        p++;
        const m = peek(); p++;
        const kind = e.ty;
        if (istS(kind)) {
          const s = structs.get(kind.slice(2)), f = s.felder.find((x) => x.n === m.v);
          if (!f) { const near = nearest(String(m.v), s.felder.map((x) => x.n)); err(`${kind.slice(2)} hat kein ${m.v}.${near ? ` Meinst du ${near}?` : ''}`, m.line); }
          const js = `${e.js}.f_${f.n}`, cst = e.cst || f.cst;
          e = f.ty === 'arr' ? { js, ty: 'arr', el: f.el, dims: f.dims.length, cst } : { js, ty: f.ty, lv: isNum(f.ty) || istText(f) || istS(f.ty) ? js : null, obj: e.js, feld: f.n, cst };
          continue;
        }
        const sig = METHODS[kind]?.[m.v];
        if (kind === 'EEPROM' && ['begin', 'commit'].includes(m.v)) err(`EEPROM.${m.v} braucht nur der ESP. Am Uno lass die Zeile weg.`, m.line);
        if (kind === 'LCD' && m.v === 'begin') err('Dieses Display startest du mit init(). begin() kennt die Bibliothek am echten Arduino nicht in dieser Form.', m.line);
        if (kind === 'LCD' && m.v === 'println') err('Das Display kennt keine neue Zeile. Nimm setCursor(0, 1) und danach print.', m.line);
        if (kind === 'cstr' || kind === 'arr') err(`${m.v} geht nur bei einer Variable vom Typ String.`, m.line);
        if (!sig) err(`${nameOf(kind)} kennt den Befehl ${m.v} nicht.`, m.line);
        const a = args(); checkArgs(m.v, sig, a, m.line);
        for (const x of a) if (x.ty === 'fn') err(`Nach ${x.name} fehlen die Klammern ( ).`, m.line);
        if (kind === 'EEPROM') {
          const adr = a[0] ? conv(a[0], 'i16', m.line) : '', x = a[1];
          if (m.v === 'get' || m.v === 'put') {
            const ty = x.ty === 'arr' ? x.el : x.ty;
            if (istText({ ty })) err('Einen String kann der EEPROM nicht speichern. Nimm Zahlen oder ein char-Feld, zum Beispiel char name[10];', m.line);
            if (!isNum(ty) && !istS(ty)) err(`${nameOf(ty)} kann der EEPROM nicht speichern.`, m.line);
            if (m.v === 'put') { e = { js: `(yield* rt.eput(${adr},${x.js},'${ty}'))`, ty: 'void' }; continue; }
            if ((x.ty !== 'arr' && !x.lv) || x.cst) err('EEPROM.get braucht eine Variable, in die der Wert hineinkommt.', m.line);
            if (x.ty === 'arr') e = { js: `rt.eget(${adr},${x.js},'${ty}')`, ty: 'void' }; else { const [pre, lv] = stable(x); e = { js: `(${pre}${lv}=rt.eget(${adr},${lv},'${ty}')[0])`, ty: 'void' }; }
            continue;
          }
          e = { js: `${sig[2] ? '(yield* ' : ''}rt.EEPROM.${m.v}(${[adr, ...(x ? [conv(x, 'u8', m.line)] : [])].join(',')})${sig[2] ? ')' : ''}`, ty: sig[0] }; continue;
        }
        if (kind === 'LCD' && m.v === 'createChar') {
          if (a[1].ty !== 'arr' || a[1].el !== 'u8' || a[1].dims !== 1) err('Ein eigenes Zeichen steht in einem Feld vom Typ byte mit 8 Reihen, zum Beispiel byte herz[8] = {…};', m.line);
          e = { js: `(yield* ${e.js}.createChar(${conv(a[0], 'u8', m.line)},${a[1].js}))`, ty: 'void' }; continue;
        }
        if (kind === 'Step' && a.length) { e = { js: `(yield* ${e.js}.${m.v}(${conv(a[0], m.v === 'step' ? 'i16' : 'i32', m.line)}))`, ty: 'void' }; continue; }
        if (kind === 'LCD' && m.v === 'write' && !isNum(text(a[0]).ty)) err('lcd.write zeigt ein einzelnes Zeichen über seine Nummer. Für Text nimm lcd.print.', m.line);
        if (kind === 'str' && AENDERN.has(m.v)) {
          if (!e.lv || e.cst) err(`${m.v} verändert den Text. Dafür brauchst du eine Variable vom Typ String.`, m.line);
          const [pre, lv] = stable(e); e = { js: `(${pre}${lv}=rt.S.${m.v}(${[lv, ...a.map((x, i) => (m.v === 'remove' ? conv(x, 'u16', m.line) : m.v === 'setCharAt' ? conv(x, i ? 'char' : 'u16', m.line) : conv(x, 'str', m.line)))].join(',')}))`, ty: 'void' }; continue;
        }
        if (kind === 'str' && ['compareTo', 'startsWith', 'endsWith', 'equals', 'equalsIgnoreCase'].includes(m.v) && !istText(text(a[0]))) err(`${m.v} braucht Text in doppelten Anführungszeichen.`, m.line);
        if (kind === 'str') { for (const [i, x] of a.entries()) if (istText(text(x))) a[i] = { js: conv(x, 'str', m.line), ty: 'str' }; e = { js: `rt.S.${m.v}(${[e.js, ...a.map((x) => x.js)].join(',')})`, ty: sig[0] }; continue; }
        const list = a.map(text).map((x, i) => { if (x.ty === 'arr') err('Ein ganzes Feld lässt sich nicht ausgeben. Nimm eine Schleife.', m.line); if (istS(x.ty)) err(`Ein ganzes ${nameOf(x.ty)} lässt sich nicht ausgeben. Nimm einen Wert daraus, zum Beispiel mit einem Punkt.`, m.line); if (x.ty !== 'void' && !isNum(x.ty) && !istText(x)) err(`${nameOf(x.ty)} lässt sich hier nicht verwenden.`, m.line); return ['print', 'println'].includes(m.v) && i === 0 ? `${x.js},'${x.ty === 'void' ? err('Diese Funktion liefert keinen Wert zum Ausgeben.', m.line) : x.ty}'` : x.js; });
        const call = `${kind === 'Serial' ? 'rt.Serial' : e.js}.${m.v}(${list.join(',')})`;
        e = { js: sig[2] ? `(yield* ${call})` : call, ty: sig[0] };
      } else return e;
    }
  }
  function primary() {
    const t = peek(); p++;
    if (t.t === 'num') return { js: String(t.v), ty: t.ty, lit: t.v };
    if (t.t === 'str') { let s = t.v; while (peek().t === 'str') s += toks[p++].v; return { js: JSON.stringify(s), ty: 'cstr', platz: s.length + 1 }; }
    if (t.t === 'op' && t.v === '(') { const e = expr(); need(')'); return { ...e, js: `(${e.js})` }; }
    if (t.t === 'id') {
      const v = t.v;
      if (v === 'true' || v === 'false') return { js: v === 'true' ? '1' : '0', ty: 'bool' };
      const info = look(v);
      if (info) {
        if (info.ty === 'arr') return { js: info.js, ty: 'arr', el: info.el, dims: info.dims, cst: info.cst };
        return { js: info.js, ty: info.ty, lv: isNum(info.ty) || istText(info) || istS(info.ty) ? info.js : null, cst: info.cst };
      }
      if (v === 'EEPROM' && (is('.') || is('['))) { if (!libs.has('EEPROM')) err('Für den EEPROM fehlt ganz oben die Zeile #include <EEPROM.h>', t.line); return { js: 'EEPROM', ty: 'EEPROM' }; }
      if (funcs.has(v) && !is('(')) return { js: `f_${v}`, ty: 'fn', name: v };
      if (v in CONSTS) return { js: CONSTS[v][0], ty: CONSTS[v][1] };
      if (v === 'Serial') return is('.') ? { js: 'Serial', ty: 'Serial' } : { js: '1', ty: 'bool' }; // while (!Serial)
      if (/^B[01]{1,8}$/.test(v)) return { js: String(parseInt(v.slice(1), 2)), ty: 'i16' };
      if (v === 'static_cast' && eat('<')) { const { ty } = parseType(); need('>'); const a = args(); if (a.length !== 1) err('In der Klammer fehlt ein Wert.', t.line); return { js: conv(a[0], ty, t.line), ty }; }
      if (v === 'F' && is('(')) { const a = args(); return a[0]; }
      if (v === 'sizeof') {
        need('(');
        let r;
        if (typeAhead()) r = String(groesse(parseType().ty));
        else { const e = expr(); r = e.ty === 'arr' ? `rt.sizeof(${e.js},${groesse(e.el)})` : String(e.ty === 'cstr' && e.platz ? e.platz : groesse(e.ty)); }
        need(')');
        return { js: r, ty: 'u16' };
      }
      if (v in T && (isNum(T[v]) || T[v] === 'str') && is('(')) {
        const a = args(); const ty = T[v];
        if (ty === 'str' && !a.length) return { js: "''", ty };
        if (a.length < 1) err('In der Klammer fehlt ein Wert.', t.line);
        a[0] = text(a[0]);
        if (ty === 'str' && a.length === 2) { if (!isNum(a[0].ty)) err('Mit zwei Werten braucht String zuerst eine Zahl.', t.line); return { js: `rt.str(${a[0].js},'${a[0].ty}',${a[1].js})`, ty }; }
        return { js: conv(a[0], ty, t.line), ty };
      }
      if (v in T && istS(T[v]) && is('(')) { if (args().length) err(`Schreib die Werte in geschweifte Klammern, zum Beispiel ${v} x = {1, 2};`, t.line); return { js: leer(T[v]), ty: T[v] }; }
      if (v === 'attachInterrupt' && is('(')) {
        const a = args(); checkArgs(v, FUNCS[v], a, t.line);
        const f = a[1].ty === 'fn' && funcs.get(a[1].name);
        if (!f) err('Als zweiten Wert braucht attachInterrupt den Namen einer Funktion, ohne Klammern.', t.line);
        if (f.ty !== 'void' || f.params.length) err(`${a[1].name} muss mit void beginnen und leere Klammern haben, damit ein Interrupt sie aufrufen kann.`, t.line);
        return { js: `(yield* rt.attachInterrupt(${conv(a[0], 'i16', t.line)},${a[1].js},${conv(a[2], 'i16', t.line)}))`, ty: 'void' };
      }
      if (is('(')) {
        const a = args();
        for (const x of a) if (x.ty === 'fn') err(`Nach ${x.name} fehlen die Klammern ( ).`, t.line);
        if (funcs.has(v)) return rufe(v, a, t);
        if (['min', 'max'].includes(v)) {
          if (a.length !== 2) err(`${v} braucht 2 Werte.`, t.line);
          const ty = common(a[0].ty, a[1].ty);
          return { js: `Math.${v}(${conv(a[0], ty)},${conv(a[1], ty)})`, ty };
        }
        if (v === 'constrain') {
          if (a.length !== 3) err('constrain braucht 3 Werte: Wert, kleinster, größter.', t.line);
          const ty = common(common(a[0].ty, a[1].ty), a[2].ty);
          return { js: `rt.constrain(${a.map((x) => conv(x, ty)).join(',')})`, ty };
        }
        if (v === 'abs' || v === 'sq') {
          if (a.length !== 1) err(`${v} braucht 1 Wert.`, t.line);
          const ty = promote(a[0].ty);
          if (v === 'abs') return { js: wrap(`Math.abs(${a[0].js})`, ty), ty };
          return { js: wrap(ty.endsWith('32') ? `rt.sqi(${a[0].js})` : `rt.sq(${a[0].js})`, ty), ty };
        }
        if (['bitSet', 'bitClear', 'bitWrite', 'bitToggle'].includes(v)) {
          if (a.length !== (v === 'bitWrite' ? 3 : 2)) err(`${v} braucht ${v === 'bitWrite' ? 3 : 2} Werte.`, t.line);
          if (!a[0].lv || a[0].cst || !isInt(a[0].ty)) err(`${v} braucht zuerst eine veränderbare Variable mit einer ganzen Zahl.`, t.line);
          const [pre, lv] = stable(a[0]), an = v === 'bitToggle' ? `!(${lv}>>(${a[1].js})&1)` : v === 'bitSet' ? '1' : v === 'bitClear' ? '0' : a[2].js;
          return { js: `(${pre}${lv}=${wrap(`((${an})?${lv}|(1<<(${a[1].js})):${lv}&~(1<<(${a[1].js})))`, a[0].ty)})`, ty: a[0].ty };
        }
        if (v === 'strcmp' || v === 'strlen') {
          if (a.length !== (v === 'strcmp' ? 2 : 1)) err(`${v} braucht ${v === 'strcmp' ? '2 Texte' : '1 Text'}.`, t.line);
          return { js: `rt.${v}(${a.map((x) => conv(x, 'cstr', t.line)).join(',')})`, ty: v === 'strcmp' ? 'i16' : 'u16' };
        }
        if (['atoi', 'atol', 'atof'].includes(v)) {
          if (a.length !== 1) err(`${v} braucht 1 Text.`, t.line);
          return { js: `rt.${v}(${conv(a[0], 'cstr', t.line)})`, ty: { atoi: 'i16', atol: 'i32', atof: 'f' }[v] };
        }
        if (['strcpy', 'strcat', 'itoa'].includes(v)) {
          const z = a[v === 'itoa' ? 1 : 0]; if (a.length !== (v === 'itoa' ? 3 : 2)) err(`${v} braucht ${v === 'itoa' ? 3 : 2} Werte.`, t.line);
          if (z.ty !== 'arr' || z.el !== 'char' || z.dims !== 1 || z.cst) err(`${v} schreibt in ein char-Feld, zum Beispiel char text[17];`, t.line);
          return { js: v === 'itoa' ? `rt.itoa(${conv(a[0], 'i16', t.line)},${z.js},${conv(a[2], 'i16', t.line)})` : `rt.${v}(${z.js},${conv(a[1], 'cstr', t.line)})`, ty: 'cstr' };
        }
        if (v === 'snprintf' || v === 'sprintf' || v === 'dtostrf') {
          const k = v === 'dtostrf' ? 3 : 0, z = a[k], ab = v === 'snprintf' ? 2 : 1;
          if (a.length < (v === 'dtostrf' ? 4 : ab + 1)) err(`${v} braucht mehr Werte in der Klammer.`, t.line);
          if (z.ty !== 'arr' || z.el !== 'char' || z.dims !== 1 || z.cst) err(`${v} schreibt in ein char-Feld, zum Beispiel char text[17];`, t.line);
          if (v === 'dtostrf') return { js: `rt.dtostrf(${conv(a[0], 'f', t.line)},${a[1].js},${a[2].js},${z.js})`, ty: 'cstr' };
          const w = a.slice(ab + 1).map((x) => { x = text(x); if (x.ty === 'str') err('Hier braucht der Arduino festen Text. Häng .c_str() an den String.', t.line); return `[${x.js},'${x.ty}']`; });
          return { js: `rt.sprintf(${z.js},${ab === 2 ? a[1].js : 0},${conv(a[ab], 'cstr', t.line)},[${w.join(',')}])`, ty: 'i16' };
        }
        if (v in FUNCS) {
          const sig = FUNCS[v]; checkArgs(v, sig, a, t.line);
          for (const x of a) if (!isNum(x.ty)) err(`${v} braucht Zahlen.`, t.line);
          const intArgs = ['map', 'random', 'delay', 'delayMicroseconds', 'randomSeed'].includes(v);
          const list = a.map((x) => (intArgs ? conv(x, v.startsWith('delay') ? 'u32' : 'i32') : x.ty === 'f' && sig[0] !== 'f' && v !== 'round' ? conv(x, 'i16') : x.js));
          const call = `rt.${v}(${list.join(',')})`;
          return { js: sig[2] ? `(yield* ${call})` : sig[0] === 'f' ? `Math.fround(${call})` : call, ty: sig[0] };
        }
        if (v === 'yield' && !a.length) return { js: '0', ty: 'void' };
        const near = nearest(v, [...funcs.keys(), ...Object.keys(FUNCS)]);
        err(`Die Funktion ${v} gibt es nicht.${near ? ` Meinst du ${near}?` : ''}`, t.line);
      }
      if (/^Serial[123]$/.test(v)) err(`${v} gibt es nur am großen Mega. Der Uno hat eine einzige serielle Leitung, sie heißt Serial.`, t.line);
      if (v === 'pgm_read_byte' || v === 'PROGMEM') err('PROGMEM unterstützt Voltagee nicht. Lass es weg, die Felder dürfen hier ruhig im Arbeitsspeicher liegen.', t.line);
      if (['struct', 'class'].includes(v)) err(v === 'class' ? 'class unterstützt Voltagee nicht. Oft reicht ein struct mit ein paar Funktionen daneben.' : 'Ein struct gehört ganz nach oben, noch vor setup().', t.line);
      const all = [...scopes.flatMap((s) => [...s.keys()]), ...Object.keys(CONSTS), ...Object.keys(FUNCS)];
      const near = nearest(v, all);
      err(`${v} ist nicht bekannt.${near ? ` Meinst du ${near}?` : ' Fehlt weiter oben die Zeile, in der die Variable angelegt wird?'}`, t.line);
    }
    err(`Mit ${show(t)} kann ich hier nichts anfangen.`, t.line);
  }

  function rufe(v, a, t) {
    const f = funcs.get(v);
    for (let i = a.length; i < f.params.length && f.params[i].vorgabe; i++) { const merk = p; p = f.params[i].vorgabe; a.push(ternary()); p = merk; }
    if (f.params.length !== a.length) err(`${v} braucht ${f.params.length} ${f.params.length === 1 ? 'Wert' : 'Werte'}, hier sind es ${a.length}.`, t.line);
    const list = a.map((x, i) => {
      const q = f.params[i];
      if (q.dims) { if (x.ty !== 'arr' || x.el !== q.ty || x.dims !== q.dims) err(`${v} erwartet hier ein Feld vom Typ ${nameOf(q.ty)}.`, t.line); return x.js; }
      if (!q.ref) return conv(x, q.ty, t.line);
      if (!x.lv || x.cst) err(`${v} will diesen Wert verändern (&). Dafür brauchst du eine Variable.`, t.line);
      if (x.ty !== q.ty) err(`${v} braucht hier eine Variable vom Typ ${nameOf(q.ty)}, das ist aber ${nameOf(x.ty)}.`, t.line);
      if (istS(q.ty)) return x.js;
      if (x.obj) return `rt.ref(${x.obj},'f_${x.feld}')`;
      if (x.idx) return `rt.ref(${x.kopf},rt.ix(${x.arr},${x.idx}))`;
      return `{get v(){return ${x.lv}},set v(x){${x.lv}=x}}`;
    });
    return { js: `(yield* f_${v}(${list.join(',')}))`, ty: f.ty };
  }
  // struct: Größe in Byte, leerer Wert und Werte in geschweiften Klammern
  const groesse = (ty) => (istS(ty) ? structs.get(ty.slice(2)).felder.reduce((n, f) => n + (f.ty === 'arr' ? f.dims.reduce((x, d) => x * d, groesse(f.el)) : groesse(f.ty)), 0) : BYTES[ty] ?? 1);
  const leer = (ty) => (istS(ty) ? `({${structs.get(ty.slice(2)).felder.map((f) => `f_${f.n}:${f.wert ?? leerFeld(f)}`).join(',')}})` : ty === 'Servo' ? 'rt.newServo()' : ty === 'str' || ty === 'cstr' ? "''" : '0');
  const leerFeld = (f) => (f.ty === 'arr' ? `rt.arr([${f.dims}],null,${istS(f.el) || f.el === 'Servo' ? `()=>${leer(f.el)}` : leer(f.el)})` : leer(f.ty));
  function structInit(ty) {
    const line = peek().line, s = structs.get(ty.slice(2)), out = [];
    need('{');
    if (s.felder.some((f) => f.wert) && !is('}')) err(`${ty.slice(2)} hat schon Startwerte im struct. Beides zusammen geht am Arduino nicht.`, line);
    for (const f of s.felder) {
      if (is('}')) { out.push(`f_${f.n}:${f.wert ?? leerFeld(f)}`); continue; }
      out.push(`f_${f.n}:${feldWert(f, line)}`);
      if (!eat(',') && !is('}')) need('}');
    }
    if (!is('}')) err(`${ty.slice(2)} hat nur ${s.felder.length} Werte, hier stehen mehr.`, line);
    p++;
    return `({${out.join(',')}})`;
  }
  function feldWert(f, line) {
    if (f.ty !== 'arr') return istS(f.ty) && is('{') ? structInit(f.ty) : conv(assign(), f.ty, line);
    if (f.el === 'char' && f.dims.length === 1 && peek().t === 'str') { const z = zeichen(); zuViel({ js: String(f.dims[0]) }, JSON.parse(z).length, line); return `rt.arr([${f.dims}],${z},0)`; }
    if (!is('{')) err(`${f.n} ist ein Feld. Seine Werte gehören in eigene geschweifte Klammern.`, line);
    const l = initList(f.el, f.dims.length, line); zuViel({ js: String(f.dims[0]) }, l.n, line);
    return `rt.arr([${f.dims}],${l.js},${istS(f.el) ? `()=>${leer(f.el)}` : leer(f.el)})`;
  }
  // Rumpf eines struct: { int x; float y[3]; }
  function structRumpf(name) {
    const felder = []; need('{');
    while (!is('}')) {
      if (peek().t === 'eof') err('Eine geschweifte Klammer } fehlt.');
      if (peek().t === 'id' && (peek().v === name || !typeAhead()) && peek(1).v === '(') err('Funktionen in einem struct unterstützt Voltagee nicht. Schreib sie daneben.');
      const { ty, cst, stat } = parseType(); if (stat) err('static geht in einem struct hier nicht.');
      if (ty === 'void' || ty === 'auto' || ty === 'LCD' || ty === 'Step') err(`${nameOf(ty)} passt nicht in ein struct.`);
      if (ty === `S:${name}`) err('Ein struct kann sich nicht selbst enthalten.');
      do {
        const n = peek(); p++; if (n.t !== 'id' || KEYWORDS.has(n.v)) err(`Hier wird ein Name erwartet, gefunden wurde ${show(n)}.`, n.line);
        if (is('(')) err('Funktionen in einem struct unterstützt Voltagee nicht. Schreib sie daneben.', n.line);
        if (felder.some((f) => f.n === n.v)) err(`${n.v} gibt es in ${name} schon.`, n.line);
        const f = { n: n.v, ty, cst }; const dims = [];
        while (eat('[')) { const d = ternary(); let w; try { w = Number(new Function('rt', `${konst.join('')}return ${d.js}`)({ div: (a, b) => Math.trunc(a / b) })); } catch { w = NaN; } if (!(w > 0)) err('Hier braucht das Feld eine feste Zahl, zum Beispiel [10].', n.line); dims.push(w); need(']'); }
        if (dims.length) Object.assign(f, { ty: 'arr', el: ty, dims });
        if (eat('=')) f.wert = feldWert(f, n.line);
        felder.push(f);
      } while (eat(','));
      need(';');
    }
    p++;
    structs.set(name, { felder });
    statics.push(`rt.st[${JSON.stringify(name)}]=${JSON.stringify(felder.map((f) => [f.n, f.ty, f.el]))};`);
  }
  const konst = []; // feste Zahlen, die als Feldgröße im struct dienen dürfen

  // Anweisungen
  function initList(el, dims, line) {
    need('{');
    const items = [];
    while (!is('}')) {
      items.push(dims > 1 && !(el === 'char' && peek().t === 'str') ? initList(el, dims - 1, line) : dims > 1 ? { js: zeichen() } : istS(el) && is('{') ? { js: structInit(el) } : istS(el) && (peek().t === 'num' || peek().t === 'str') ? err(`Jedes ${nameOf(el)} braucht eigene geschweifte Klammern, zum Beispiel {{1, 2}, {3, 4}}.`) : { js: conv(assign(), el, line) });
      if (!eat(',')) break;
    }
    need('}');
    return { js: `[${items.map((x) => x.js).join(',')}]`, n: items.length };
  }
  const zeichen = () => { const q = JSON.parse(primary().js); return JSON.stringify([...Array.from(q, (c) => c.charCodeAt(0)), 0]); };
  const zuViel = (size, n, line) => { if (size && /^\d+$/.test(size.js) && n > +size.js) err(`Das Feld hat ${size.js} Plätze, hier stehen aber ${n} Werte.`, line); };
  function declVars(global, fest) {
    const line = peek().line;
    const { ty, cst, stat } = fest || parseType();
    const out = [];
    do {
      const nm = peek(); p++;
      if (nm.t !== 'id' || KEYWORDS.has(nm.v)) err(`Hier wird ein Name erwartet, gefunden wurde ${show(nm)}.`, nm.line);
      if (ty === 'void' && is('(')) err(`Vor ${nm.v}() fehlt eine schließende geschweifte Klammer }.`, nm.line);
      if (ty === 'void') err('Eine Variable kann nicht den Typ void haben.', nm.line);
      const js = `v_${nm.v}${global ? '' : `_${tmpN++}`}`;
      if (nm.v === 'PROGMEM') err('PROGMEM unterstützt Voltagee nicht. Lass es weg, die Felder dürfen hier ruhig im Arbeitsspeicher liegen.', nm.line);
      if (is('{') || (is('(') && isNum(ty))) err('Schreib die Werte mit einem Gleichheitszeichen, zum Beispiel int x = 5;', nm.line);
      if (ty === 'Servo' && eat('[')) { const n = expr(); need(']'); declare(nm.v, { js, ty: 'arr', el: ty, dims: 1, cst: true }, nm.line); (global || stat ? statics : out).push(`let ${js}=Array.from({length:${n.js}},()=>rt.newServo());`); continue; }
      if (ty === 'Servo') { declare(nm.v, { js, ty }, nm.line); (global || stat ? statics : out).push(`let ${js}=rt.newServo();`); continue; }
      if (ty === 'Step') {
        const a = is('(') ? args() : []; if (is('[')) err('Mehrere Schrittmotoren legst du einzeln an, jeden mit eigenem Namen.', nm.line);
        if (![3, 5, 6].includes(a.length)) err('Der Schrittmotor braucht die Schritte je Umdrehung und vier Pins, zum Beispiel Stepper motor(2048, 8, 10, 9, 11);', nm.line);
        declare(nm.v, { js, ty }, nm.line); (global || stat ? statics : out).push(`let ${js}=rt.newStepper(${a.map((x) => conv(x, 'i16', nm.line)).join(',')});`); continue;
      }
      if (ty === 'LCD') {
        const a = is('(') ? args() : [];
        if (a.length !== 3) err('Das Display braucht Adresse, Spalten und Zeilen, zum Beispiel lcd(0x27, 16, 2).', nm.line);
        declare(nm.v, { js, ty }, nm.line); statics.push(`let ${js}=rt.newLCD(${a.map((x) => x.js).join(',')});`); continue;
      }
      if (is('[')) {
        const dims = [];
        while (eat('[')) { dims.push(is(']') ? null : expr()); need(']'); }
        let init;
        if (eat('=')) {
          if (ty === 'char' && dims.length === 1 && peek().t === 'str') { init = zeichen(); zuViel(dims[0], JSON.parse(init).length, nm.line); } else { const l = initList(ty, dims.length, line); init = l.js; zuViel(dims[0], l.n, nm.line); }
        } else if (dims[0] === null) err('Das Feld braucht eine Größe in den eckigen Klammern.', nm.line);
        declare(nm.v, { js, ty: 'arr', el: ty, dims: dims.length, cst }, nm.line);
        const size = dims.map((d) => (d ? d.js : 'null')).join(',');
        (global || stat ? statics : out).push(`let ${js}=rt.arr([${size}],${init || 'null'},${istS(ty) ? `()=>${leer(ty)}` : leer(ty)});`);
        continue;
      }
      let init = ty === 'auto' ? '0' : leer(ty), vt = ty;
      if (eat('=')) {
        if (istS(ty) && is('{')) init = structInit(ty); else {
        const e = assign();
        if (e.ty === 'arr' && !(istText({ ty }) && text(e) !== e)) err('Ein Feld kann man nicht in eine einzelne Variable schreiben.', nm.line);
        if (ty === 'auto') { if (!isNum(e.ty) && !istText(e) && !istS(e.ty)) err('Mit auto geht das hier nicht. Schreib den Datentyp hin.', nm.line); vt = e.ty; }
        if (vt === 'str' && isNum(e.ty)) err(`Aus ${nameOf(e.ty)} wird nicht von selbst Text. Schreib String(…) darum herum.`, nm.line);
        init = conv(e, vt, nm.line); }
      } else if (ty === 'auto') err('auto braucht gleich einen Wert, zum Beispiel auto x = 5;', nm.line);
      declare(nm.v, { js, ty: vt, cst }, nm.line); if (global && cst && isInt(vt) && /^[\w\s()+\-*/<>&|.,]+$/.test(init)) konst.push(`const ${js}=${init};`);
      if (stat && !global) statics.push(`let ${js}=${init};`);
      else out.push(`let ${js}=${init};`);
    } while (eat(','));
    need(';');
    return out.join('');
  }
  // Schritt für Schritt: An jeder Zeile kann das Programm anhalten und seine Variablen zeigen
  const mark = (line) => {
    const V = new Map(); for (const sc of scopes) for (const [n, i] of sc) { V.delete(n); if (!i.cst && (isNum(i.ty) || istText(i) || istS(i.ty) || (i.ty === 'arr' && (isNum(i.el) || i.el === 'str' || istS(i.el))))) V.set(n, i); }
    return `rt.line=${line};rt.us+=1;if(rt.schritt)yield* rt.halt(${line},[${[...V].map(([n, i]) => `['${n}','${i.ty === 'arr' ? i.el : i.ty}',()=>${i.js}]`).join(',')}]);`;
  };
  function block() {
    need('{');
    scopes.push(new Map());
    let s = '';
    while (!is('}')) { if (peek().t === 'eof') err('Eine geschweifte Klammer } fehlt.', toks.at(-2)?.line); s += stmt(); }
    p++;
    scopes.pop();
    return `{${s}}`;
  }
  const edge = 'if(rt.us>rt.limit)yield;';
  function body() { scopes.push(new Map()); const s = stmt(); scopes.pop(); return s.startsWith('{') ? s : `{${s}}`; }
  const quelle = (a, b) => toks.slice(a, b).map((t, i, L) => (t.t === 'str' ? `"${lesbar(t.v)}"` : String(t.roh ?? t.v)) + (L[i + 1] && (/^[\w"]/.test(L[i + 1].roh ?? L[i + 1].v) || t.t !== 'op') && !/^[.()\[\],;]/.test(L[i + 1].v) && !/^[.(!\[]/.test(t.v) ? ' ' : t.t === 'op' && !/^[.()!\[\]]/.test(t.v) ? ' ' : '')).join('').trim();
  // Bedingungen erzählen im Schrittlauf, wie sie ausgegangen sind
  const bed = (js, a, b) => `(rt.schritt?rt.bed(${js},${JSON.stringify(quelle(a, b))}):${js})`;
  function parenCond(zahl) {
    need('(');
    if (is(')')) err('In der Klammer fehlt eine Bedingung.');
    const line = peek().line;
    const start = p;
    const e = expr();
    if (toks[start + 1]?.v === '=' && toks[start].t === 'id') err('Zum Vergleichen brauchst du zwei Gleichheitszeichen ( == ). Ein einzelnes = weist einen Wert zu.', line);
    const c = cond(e), end = p; need(')');
    return zahl ? c : bed(c, start, end);
  }
  function stmt() {
    const t = peek();
    if (is('{')) return block();
    if (eat(';')) return ';';
    if (t.t === 'id') {
      if (typeAhead() && !(peek(1).t === 'op' && peek(1).v === '(')) return mark(t.line) + declVars(false);
      switch (t.v) {
        case 'if': {
          p++;
          const c = parenCond(); let s = `${mark(t.line)}if(${c})${body()}`;
          if (isId('else')) { p++; s += `else ${body()}`; }
          return s;
        }
        case 'while': { p++; const c = parenCond(); loopDepth++; const b = body(); loopDepth--; return `${mark(t.line)}while(${c}){${edge}${mark(t.line)}${b}}`; }
        case 'do': {
          p++; loopDepth++; const b = body(); loopDepth--;
          if (!isId('while')) err('Nach do { } muss while (…); kommen.'); p++;
          const c = parenCond(); need(';');
          return `do{${edge}${mark(t.line)}${b}}while(${c});`;
        }
        case 'for': {
          p++; need('('); scopes.push(new Map());
          let init = '';
          if (typeAhead()) { // for (int x : feld)
            const merk = p, { ty, cst, ref } = parseType(true), n = peek();
            if (n.t === 'id' && peek(1).t === 'op' && peek(1).v === ':') {
              p += 2; const f = expr(); need(')'); if (f.ty !== 'arr' || f.dims !== 1) err('Nach dem Doppelpunkt muss ein Feld stehen.', t.line);
              const js = `v_${n.v}_${tmpN++}`, vt = ty === 'auto' ? f.el : ty; declare(n.v, { js, ty: vt, cst }, n.line); const e = tmp();
              if (vt !== f.el && ref && !cst) err('Mit & muss der Typ genau zum Feld passen.', n.line);
              if (ref && !cst && !istS(vt)) { const F = tmp(); scopes.at(-1).get(n.v).js = `${F}[${e}]`; loopDepth++; const b = body(); loopDepth--; scopes.pop(); return `{${mark(t.line)}${F}=${f.js};for(${e} of ${F}.keys()){${edge}${mark(t.line)}${b}}}`; }
              loopDepth++; const b = body(); loopDepth--; scopes.pop();
              return `{${mark(t.line)}for(${e} of ${f.js}){${edge}${mark(t.line)}let ${js}=${conv({ js: e, ty: f.el, lv: ref ? null : e }, vt, n.line)};${b}}}`;
            }
            p = merk;
          }
          if (!eat(';')) init = typeAhead() ? declVars(false) : (() => { let s = expr().js; while (eat(',')) s += ',' + expr().js; need(';'); return s + ';'; })();
          const ca = p, c = is(';') ? '1' : bed(cond(expr()), ca, p); need(';');
          let step = '';
          if (!is(')')) { step = expr().js; while (eat(',')) step += ',' + expr().js; }
          need(')'); loopDepth++; const b = body(); loopDepth--; scopes.pop();
          return `{${mark(t.line)}${init}for(;${c};${step}){${edge}${mark(t.line)}${b}}}`;
        }
        case 'switch': {
          p++; const v = parenCond(true); need('{'); switchDepth++; scopes.push(new Map());
          let s = `${mark(t.line)}switch(${v}){`;
          while (!is('}')) {
            if (isId('case')) { p++; const e = ternary(); need(':'); s += `case ${e.js}:`; }
            else if (isId('default')) { p++; need(':'); s += 'default:'; }
            else if (peek().t === 'eof') err('Eine geschweifte Klammer } fehlt.');
            else s += stmt();
          }
          p++; switchDepth--; scopes.pop();
          return s + '}';
        }
        case 'break': p++; need(';'); if (!loopDepth && !switchDepth) err('break geht nur in Schleifen oder switch.', t.line); return 'break;';
        case 'continue': p++; need(';'); if (!loopDepth) err('continue geht nur in Schleifen.', t.line); return 'continue;';
        case 'return': {
          p++;
          if (eat(';')) { if (curRet !== 'void') err('Hier fehlt der Wert, den die Funktion zurückgeben soll.', t.line); return 'return;'; }
          if (curRet === 'void') err('Eine void-Funktion gibt keinen Wert zurück.', t.line);
          if (istS(curRet) && is('{')) { const w = structInit(curRet); need(';'); return `${mark(t.line)}return ${w};`; }
          const e = expr(); need(';');
          if (curRet === 'str' && isNum(e.ty)) err(`Aus ${nameOf(e.ty)} wird nicht von selbst Text. Schreib String(…) darum herum.`, t.line);
          return `${mark(t.line)}return ${conv(e, curRet, t.line)};`;
        }
        case 'else': err('Dieses else hat kein passendes if davor.', t.line);
      }
    }
    const e = expr();
    if (e.ty === 'fn') err(`Nach ${e.name} fehlen die Klammern ( ).`, t.line);
    if (is('}') || !is(';')) need(';');
    p++;
    return `${mark(t.line)}${e.js};`;
  }

  // Durchlauf 0: eigene Typen, damit sie überall bekannt sind
  for (let i = 0, d = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t === 'op' && '{(['.includes(t.v)) d++; else if (t.t === 'op' && '})]'.includes(t.v)) d--;
    if (d || t.t !== 'id') continue;
    const ende = (k) => { let x = 0; do { if (toks[k].t === 'op' && toks[k].v === '{') x++; if (toks[k].t === 'op' && toks[k].v === '}') x--; k++; } while (x && k < toks.length); return k; };
    const neu = (n) => { if (n?.t !== 'id' || KEYWORDS.has(n.v)) err('Hier fehlt der Name des Typs.', n?.line ?? t.line); if (n.v in T) err(`${n.v} gibt es schon.`, n.line); return n.v; };
    if (t.v === 'typedef') {
      const a = toks[i + 1]; let k = i + 2;
      if (a?.v === 'struct' || a?.v === 'enum') { if (toks[k]?.t === 'id') k++; if (toks[k]?.v !== '{') { err('Dieses typedef versteht Voltagee nicht.', t.line); } k = ende(k); const n = neu(toks[k]); T[n] = a.v === 'struct' ? `S:${n}` : 'i16'; t.typ = n; if (a.v === 'struct' && toks[i + 2].t === 'id' && toks[i + 2].v !== n) T[toks[i + 2].v] = `S:${n}`; i = k; } else { const merk = p; p = i + 1; const { ty } = parseType(); T[neu(peek())] = ty; i = p; p = merk; }
    } else if (t.v === 'struct' && toks[i + 2]?.v === '{') T[neu(toks[i + 1])] = `S:${toks[i + 1].v}`;
  }

  // Durchlauf 1: Funktionsköpfe sammeln
  for (let i = 0, d = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t === 'op' && (t.v === '{' || t.v === '(' || t.v === '[')) d++;
    else if (t.t === 'op' && (t.v === '}' || t.v === ')' || t.v === ']')) d--;
    else if (d === 0 && t.t === 'id' && toks[i + 1]?.v === '(' && (toks[i - 1]?.t === 'id' || (toks[i - 1]?.v === '*' && toks[i - 2]?.v === 'char')) && !(t.v in T)) {
      let j = i - (toks[i - 1].v === '*' ? 2 : 1); while (j > 0 && toks[j - 1].t === 'id' && (toks[j - 1].v in T || ['unsigned', 'const', 'static', 'struct'].includes(toks[j - 1].v))) j--;
      let e = i + 1, dd = 0;
      do { if (toks[e].v === '(' && toks[e].t === 'op') dd++; if (toks[e].v === ')' && toks[e].t === 'op') dd--; e++; } while (dd && e < toks.length);
      if (toks[e]?.v !== '{' && toks[e]?.v !== ';') continue;
      if (!(toks[j].v in T) && toks[j].v !== 'struct' && !enums.has(toks[j].v) && toks[j].v !== 'unsigned' && toks[j].v !== 'const' && toks[j].v !== 'static') continue;
      if (toks[j].v === 'LiquidCrystal_I2C' || toks[j].v === 'Stepper') continue;
      const save = p; p = j; const { ty } = parseType(); p = i + 2;
      const params = [];
      if (isId('void') && peek(1).v === ')') p++;
      while (!is(')')) {
        let { ty: pt, cst, ref } = parseType(true); const n = peek();
        if (n.t === 'id') p++; else if (toks[e].v === '{') err('Hier fehlt der Name des Parameters.', n.line);
        let dims = 0; while (eat('[')) { if (!is(']')) p++; need(']'); dims++; }
        if (pt === 'char' && dims === 1 && cst) { pt = 'cstr'; dims = 0; } // const char text[]
        let vorgabe = 0; if (eat('=')) { vorgabe = p; for (let dd = 0; dd || !(is(',') || is(')')); p++) { if (is('(')) dd++; if (is(')')) dd--; } }
        if (pt === 'Servo' || pt === 'LCD' || pt === 'Step') { if (!ref && !dims) err(`Schreib ${nameOf(pt)} &${n.v}, sonst bekommt die Funktion nur eine Kopie.`, n.line); ref = false; }
        params.push({ ty: pt, name: n.v, dims, vorgabe, cst, ref: ref && !cst && !dims }); // const & ist nur zum Lesen da, dafür reicht der Wert
        if (!eat(',')) break;
      }
      const vor = funcs.get(t.v);
      if (vor?.defined && toks[e].v === '{') err(`Die Funktion ${t.v} gibt es zweimal. Gib einer davon einen anderen Namen.`, t.line);
      if (vor && !vor.defined) params.forEach((q, k) => { q.vorgabe ||= vor.params[k]?.vorgabe || 0; }); // Vorgaben stehen oft nur im Kopf weiter oben
      if (vor?.defined) { p = save; continue; }
      funcs.set(t.v, { ty, params, bodyAt: e, line: t.line, start: j, defined: toks[e].v === '{' || funcs.get(t.v)?.defined });
      p = save;
    }
  }

  // Durchlauf 2: übersetzen
  let out = '';
  const bodies = [];
  const done = new Set();
  while (peek().t !== 'eof') {
    if (eat(';')) continue;
    if (isId('struct') && peek(2).v === '{') {
      const n = peek(1).v; p += 2; structRumpf(n);
      if (!eat(';')) { if (peek().t !== 'id') err('Nach der letzten Klammer } eines struct fehlt ein Strichpunkt ( ; ).', toks[p - 1].line); statics.push(declVars(true, { ty: `S:${n}` })); }
      continue;
    }
    let alsTyp = false;
    if (isId('typedef')) {
      const n = peek().typ; p++;
      if (n && isId('struct')) { p++; if (peek().t === 'id') p++; structRumpf(n); p++; need(';'); continue; }
      if (!isId('enum')) { while (!eat(';')) p++; continue; }
      alsTyp = true;
    }
    if (isId('enum')) {
      p++; if (isId('class') || isId('struct')) err('enum class unterstützt Voltagee nicht. Nimm einfach enum.'); if (peek().t === 'id') p++; if (eat(':')) parseType(); need('{');
      let n = 0;
      while (!is('}')) { const id = peek(); p++; if (eat('=')) n = Number(new Function(`return ${ternary().js}`)()); declare(id.v, { js: String(n++), ty: 'i16', cst: true }, id.line); if (!eat(',')) break; }
      need('}'); if (alsTyp) p++; else if (peek().t === 'id') { statics.push(declVars(true, { ty: 'i16' })); continue; } need(';'); continue;
    }
    if (isId('class')) err('class unterstützt Voltagee nicht. Oft reicht ein struct mit ein paar Funktionen daneben.');
    const f = [...funcs.entries()].find(([, x]) => x.start === p) || [...funcs.entries()].find(([n]) => peek(1).v === n && peek(2).v === '(' && peek().t === 'id');
    if (f && f[1].start === p) {
      const [name, fn] = f;
      if (done.has(name)) err(`Die Funktion ${name} gibt es zweimal.`, fn.line);
      p = fn.bodyAt;
      if (eat(';')) continue;
      done.add(name);
      scopes.push(new Map()); temps = []; curRet = fn.ty;
      const ps = fn.params.map((q) => { const js = `p_${q.name}`; declare(q.name, q.dims ? { js, ty: 'arr', el: q.ty, dims: q.dims, cst: q.cst } : { js: q.ref && !istS(q.ty) ? `${js}.v` : js, ty: q.ty, cst: q.cst }, fn.line); return js; });
      const b = block(); scopes.pop();
      const dflt = fn.ty === 'void' ? '' : `return ${leer(fn.ty)};`;
      bodies.push(`function* f_${name}(${ps.join(',')}){${temps.length ? `let ${temps.join(',')};` : ''}${edge}if(++rt.depth>200)rt.tooDeep();try${b}finally{rt.depth--;}${dflt}}`);
      temps = []; continue;
    }
    if (f) { // Prototyp
      while (!eat(';')) p++;
      continue;
    }
    if (!typeAhead()) {
      if (is('}')) err('Hier ist eine geschweifte Klammer } zu viel.');
      const near = peek().t === 'id' ? nearest(peek().v, [...Object.keys(TYPES), ...Object.keys(T)]) : null;
      err(peek().t === 'id' && peek(1).v === '(' ? `${peek().v}(…) steht außerhalb einer Funktion. Befehle gehören in setup() oder loop().` : `Mit ${show(peek())} kann ich hier nichts anfangen.${near ? ` Meinst du ${near}?` : ''}`);
    }
    temps = [];
    const vor = statics.length, d = declVars(true);
    if (temps.length) statics.splice(vor, 0, `let ${temps.join(',')};`);
    statics.push(d);
  }
  for (const n of ['setup', 'loop']) {
    const f = funcs.get(n);
    if (!f || !done.has(n)) throw new SketchError(`Die Funktion void ${n}() { } fehlt. Jeder Arduino-Code braucht setup und loop.`, 1);
    if (f.params.length) throw new SketchError(`${n}() darf nichts in der Klammer haben.`, f.line);
  }
  out = `"use strict";${statics.join('')}${bodies.join('\n')}
return (function*(){yield* f_setup();for(;;){yield* f_loop();rt.us+=2;if(rt.us>rt.limit)yield;}})();`;
  void usedPins;
  const make = new Function('rt', out);
  return { make, js: out, libs };
}

const NAMES = { i16: 'int', u16: 'unsigned int', i32: 'long', u32: 'unsigned long', u8: 'byte', i8: 'int8_t', char: 'char', bool: 'bool', f: 'float', str: 'String', cstr: 'Text', auto: 'auto', void: 'void', arr: 'Feld (Array)', Servo: 'Servo', LCD: 'Display', Step: 'Stepper', Serial: 'Serial', EEPROM: 'EEPROM', fn: 'Funktion' };
const nameOf = (t) => NAMES[t] || (t?.startsWith('S:') ? t.slice(2) : t);

function nearest(v, list) {
  let best = null, bd = 3;
  const a = v.toLowerCase();
  for (const w of list) {
    const b = w.toLowerCase();
    if (Math.abs(a.length - b.length) > 2) continue;
    const d = lev(a, b) + (v === w ? 0 : a === b ? 0.5 : 0);
    if (d < bd && d < Math.max(2, a.length / 2)) { bd = d; best = w; }
  }
  return best;
}
function lev(a, b) {
  let r = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    for (let j = 1; j <= b.length; j++) q[j] = Math.min(r[j] + 1, q[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    r = q;
  }
  return r[b.length];
}
