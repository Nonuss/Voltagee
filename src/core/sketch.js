// Übersetzt Arduino-Code (C++-Teilmenge) in JavaScript-Generatoren.
// Wichtig: int hat 16 Bit, long 32 Bit, float 32 Bit, Division ganzer Zahlen schneidet ab.

export class SketchError extends Error {
  constructor(msg, line) { super(msg); this.name = 'SketchError'; this.line = line; }
}

const TYPES = {
  int: 'i16', short: 'i16', int16_t: 'i16', word: 'u16', uint16_t: 'u16', size_t: 'u16',
  long: 'i32', int32_t: 'i32', uint32_t: 'u32', byte: 'u8', uint8_t: 'u8', char: 'char', int8_t: 'i8',
  bool: 'bool', boolean: 'bool', float: 'f', double: 'f', String: 'str', void: 'void',
  Servo: 'Servo', LiquidCrystal_I2C: 'LCD',
};
const SIZE = { i16: 2, u16: 2, i32: 4, u32: 4, u8: 1, i8: 1, char: 1, bool: 1, f: 4 };
const LIBS = { 'Servo.h': 'Servo', 'LiquidCrystal_I2C.h': 'LCD', 'Wire.h': '', 'Arduino.h': '', 'math.h': '' };
const KEYWORDS = new Set(['if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'return', 'const', 'static', 'unsigned', 'signed', 'volatile', 'enum', 'true', 'false', 'struct', 'class']);

const CONSTS = {
  HIGH: ['1', 'i16'], LOW: ['0', 'i16'], INPUT: ['0', 'i16'], OUTPUT: ['1', 'i16'], INPUT_PULLUP: ['2', 'i16'],
  LED_BUILTIN: ['13', 'i16'], A0: ['14', 'i16'], A1: ['15', 'i16'], A2: ['16', 'i16'], A3: ['17', 'i16'], A4: ['18', 'i16'], A5: ['19', 'i16'],
  PI: ['3.1415927410125732', 'f'], TWO_PI: ['6.2831854820251465', 'f'], HALF_PI: ['1.5707963705062866', 'f'],
  DEC: ['10', 'i16'], HEX: ['16', 'i16'], BIN: ['2', 'i16'], OCT: ['8', 'i16'],
};

// Name: [Rückgabetyp, Argumentzahlen, blockiert?]
const FUNCS = {
  pinMode: ['void', [2], 1], digitalWrite: ['void', [2], 1], digitalRead: ['i16', [1], 1],
  analogRead: ['i16', [1], 1], analogWrite: ['void', [2], 1], delay: ['void', [1], 1], delayMicroseconds: ['void', [1], 1],
  tone: ['void', [2, 3], 1], noTone: ['void', [1], 1], pulseIn: ['u32', [2, 3], 1],
  millis: ['u32', [0]], micros: ['u32', [0]], random: ['i32', [1, 2]], randomSeed: ['void', [1]],
  map: ['i32', [5]], pow: ['f', [2]], sqrt: ['f', [1]], sin: ['f', [1]], cos: ['f', [1]], tan: ['f', [1]],
  exp: ['f', [1]], log: ['f', [1]], log10: ['f', [1]], floor: ['f', [1]], ceil: ['f', [1]], fabs: ['f', [1]],
  round: ['i32', [1]], isDigit: ['bool', [1]], isAlpha: ['bool', [1]], bitRead: ['i16', [2]], bit: ['i32', [1]],
};
const METHODS = {
  Serial: {
    begin: ['void', [1], 0], print: ['void', [1, 2], 1], println: ['void', [0, 1, 2], 1], available: ['i16', [0]], read: ['i16', [0]],
    parseInt: ['i32', [0], 1], readString: ['str', [0], 1], readStringUntil: ['str', [1], 1], write: ['void', [1], 1], flush: ['void', [0]], setTimeout: ['void', [1]],
  },
  Servo: { attach: ['void', [1, 3], 1], write: ['void', [1], 1], writeMicroseconds: ['void', [1], 1], read: ['i16', [0]], detach: ['void', [0], 1], attached: ['bool', [0]] },
  LCD: { init: ['void', [0], 1], begin: ['void', [0, 2], 1], backlight: ['void', [0], 1], noBacklight: ['void', [0], 1], clear: ['void', [0], 1], setCursor: ['void', [2], 1], print: ['void', [1, 2], 1] },
  str: { length: ['u16', [0]], toInt: ['i32', [0]], toFloat: ['f', [0]], charAt: ['char', [1]], indexOf: ['i16', [1]], substring: ['str', [1, 2]], equals: ['bool', [1]] },
};

function tokenize(src) {
  const toks = [], defines = new Map(), libs = new Set();
  let i = 0, line = 1;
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
      let e = src.indexOf('\n', i); if (e < 0) e = n;
      const d = src.slice(i, e).replace(/\/\/.*$/, '').trim(); i = e;
      let m;
      if ((m = d.match(/^#\s*include\s*[<"]([^>"]+)[>"]/))) {
        if (!(m[1] in LIBS)) throw new SketchError(`Die Bibliothek ${m[1]} kennt Voltagee nicht. Möglich sind Servo.h und LiquidCrystal_I2C.h.`, line);
        libs.add(LIBS[m[1]]);
      } else if ((m = d.match(/^#\s*define\s+(\w+)(\(?)\s*(.*)$/))) {
        if (m[2]) throw new SketchError('#define mit Klammern (Makrofunktion) wird nicht unterstützt. Schreib stattdessen eine Funktion.', line);
        defines.set(m[1], tokenize(m[3]).toks.map((t) => ({ ...t, line })).filter((t) => t.t !== 'eof'));
      } else throw new SketchError(`Die Anweisung ${d.split(/\s/)[0]} wird nicht unterstützt.`, line);
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i; while (j < n && /\w/.test(src[j])) j++;
      const v = src.slice(i, j); i = j;
      if (defines.has(v)) for (const t of defines.get(v)) toks.push({ ...t, line });
      else push('id', v);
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
      let j = i + 1, s = '';
      while (j < n && src[j] !== c) {
        if (src[j] === '\n') throw new SketchError('Hier fehlt ein schließendes Anführungszeichen.', line);
        if (src[j] === '\\') {
          j++;
          const e = { n: '\n', t: '\t', r: '\r', 0: '\0', '\\': '\\', "'": "'", '"': '"' }[src[j]];
          s += e ?? src[j];
        } else s += src[j];
        j++;
      }
      if (j >= n) throw new SketchError('Hier fehlt ein schließendes Anführungszeichen.', line);
      i = j + 1;
      if (c === '"') push('str', s);
      else {
        if ([...s].length !== 1) throw new SketchError("In einfachen Anführungszeichen darf nur ein einzelnes Zeichen stehen. Für Text nimm doppelte.", line);
        push('num', s.charCodeAt(0), { ty: 'char' });
      }
      continue;
    }
    const op = ['<<=', '>>=', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '->'].find((o) => src.startsWith(o, i)) || c;
    if (op.length === 1 && !'+-*/%=<>!&|^~?:;,.(){}[]'.includes(op)) throw new SketchError(`Das Zeichen ${op} gehört hier nicht hin.`, line);
    push('op', op); i += op.length;
  }
  push('eof', 'Ende');
  return { toks, libs };
}

const wrap = (js, ty) => ({
  i16: `((${js})<<16>>16)`, u16: `((${js})&65535)`, i32: `((${js})|0)`, u32: `((${js})>>>0)`, u8: `((${js})&255)`,
  i8: `((${js})<<24>>24)`, char: `((${js})<<24>>24)`, bool: `((${js})?1:0)`, f: `Math.fround(${js})`,
}[ty] || js);
// Ohne Prototyp, damit Namen wie constructor im Code nie ein Treffer sind
for (const o of [TYPES, SIZE, LIBS, CONSTS, FUNCS, METHODS, ...Object.values(METHODS)]) Object.setPrototypeOf(o, null);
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

export const BEFEHLE = { funktionen: Object.keys(FUNCS), klassen: Object.fromEntries(Object.entries(METHODS).map(([k, v]) => [k === 'str' ? 'String' : k === 'LCD' ? 'LiquidCrystal_I2C' : k, Object.keys(v)])) };

export function compileSketch(src) {
  const { toks, libs } = tokenize(src);
  let p = 0, tmpN = 0, temps = [], statics = [], curRet = null, loopDepth = 0, switchDepth = 0;
  const scopes = [new Map()];
  const funcs = new Map();
  const enums = new Set();
  const usedPins = new Set();
  const peek = (k = 0) => toks[Math.min(p + k, toks.length - 1)];
  const err = (m, l) => { throw new SketchError(m, l ?? peek().line); };
  const is = (v) => peek().t === 'op' && peek().v === v;
  const isId = (v) => peek().t === 'id' && peek().v === v;
  const eat = (v) => (is(v) ? (p++, true) : false);
  const show = (t) => (t.t === 'eof' ? 'das Ende des Codes' : t.t === 'str' ? `"${t.v}"` : `${t.v}`);
  const need = (v) => {
    if (eat(v)) return;
    if (v === ';') {
      const prev = toks[p - 1] || peek();
      err('Am Ende dieser Zeile fehlt ein Strichpunkt ( ; ).', prev.line);
    }
    if (v === '}') err('Eine geschweifte Klammer } fehlt.');
    err(`Hier fehlt ${v}. Gefunden wurde ${show(peek())}.`);
  };
  const look = (name) => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(name)) return scopes[i].get(name); return null; };
  const declare = (name, info, line) => {
    const s = scopes[scopes.length - 1];
    if (s.has(name)) err(`${name} gibt es an dieser Stelle schon. Wähle einen anderen Namen.`, line);
    if (scopes.length === 1 && (name in FUNCS || name in CONSTS)) err(`${name} ist ein Wort, das Arduino schon benutzt. Wähle einen anderen Namen.`, line);
    s.set(name, info);
    return info;
  };
  const tmp = () => { const t = `$${tmpN++}`; temps.push(t); return t; };

  function typeAhead(k = 0) {
    const t = peek(k);
    return t.t === 'id' && (t.v in TYPES || ['const', 'static', 'unsigned', 'signed', 'volatile'].includes(t.v) || enums.has(t.v));
  }
  function parseType() {
    let cst = false, stat = false, uns = null, base = null;
    const line = peek().line;
    for (;;) {
      const t = peek();
      if (t.t !== 'id') break;
      if (t.v === 'const') { cst = true; p++; } else if (t.v === 'static') { stat = true; p++; } else if (t.v === 'volatile') p++;
      else if (t.v === 'unsigned') { uns = true; p++; } else if (t.v === 'signed') { uns = false; p++; }
      else if (base === null && enums.has(t.v)) { base = 'i16'; p++; }
      else if (t.v in TYPES && (base === null || (['i32', 'i16'].includes(base) && ['long', 'int'].includes(t.v)))) { base = base === 'i32' ? 'i32' : TYPES[t.v]; p++; }
      else break;
    }
    if (base === null) { if (uns === null) err('Hier wird ein Datentyp erwartet, zum Beispiel int.', line); base = 'i16'; }
    if (uns) base = { i16: 'u16', i32: 'u32', char: 'u8', u8: 'u8' }[base] || err('unsigned passt nicht zu diesem Datentyp.', line);
    if (base === 'Servo' && !libs.has('Servo')) err('Für Servo fehlt ganz oben die Zeile #include <Servo.h>', line);
    if (base === 'LCD' && !libs.has('LCD')) err('Für das Display fehlt ganz oben die Zeile #include <LiquidCrystal_I2C.h>', line);
    if (is('*')) err('Zeiger ( * ) unterstützt Voltagee nicht.');
    if (is('&')) err('Referenzen ( & ) unterstützt Voltagee nicht.');
    return { ty: base, cst, stat };
  }

  const conv = (e, ty, line) => {
    if (e.ty === ty) return e.js;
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
  const cond = (e) => { if (e.ty === 'str' || !isNum(e.ty)) err('Als Bedingung wird eine Zahl oder ein Vergleich gebraucht.'); return e.js; };

  // Ausdrücke
  const PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
  function binary(op, a, b, line) {
    if (a.ty === 'str' || b.ty === 'str') {
      if (op === '+') return { js: `(${conv(a, 'str', line)}+${conv(b, 'str', line)})`, ty: 'str' };
      if (op === '==' || op === '!=') return { js: `(${conv(a, 'str', line)}${op}=${conv(b, 'str', line)}?1:0)`, ty: 'bool' };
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
      if (!l.lv) err('Links vom Gleichheitszeichen muss eine Variable stehen.', line);
      if (l.cst) err('Diese Variable ist const und darf nicht geändert werden.', line);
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
    if (!l.idx) return ['', l.lv];
    const t = tmp();
    return [`${t}=rt.ix(${l.arr},${l.idx}),`, `${l.arr}[${t}]`];
  }
  function ternary() {
    const c = bin(0);
    if (!is('?')) return c;
    const line = peek().line; p++;
    const a = assign(); need(':'); const b = assign();
    const t = a.ty === b.ty ? a.ty : a.ty === 'str' || b.ty === 'str' ? 'str' : common(a.ty, b.ty);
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
        if (e.ty === 'str') { e = { js: `rt.charAt(${e.js},${i.js})`, ty: 'char' }; continue; }
        if (!e.dims) err('Eckige Klammern gehen nur bei Feldern (Arrays).', t.line);
        const lv = `${e.js}[rt.ix(${e.js},${i.js})]`;
        e = { js: lv, ty: e.dims > 1 ? 'arr' : e.el, el: e.el, dims: e.dims - 1, lv: e.dims > 1 ? null : lv, arr: e.js, idx: i.js, cst: e.cst };
      } else if (t.v === '++' || t.v === '--') {
        p++;
        if (!e.lv || e.cst) err(`${t.v} braucht eine veränderbare Variable.`, t.line);
        const [pre, lv] = stable(e), o = tmp();
        e = { js: `(${pre}${o}=${lv},${lv}=${wrap(`${o}${t.v[0]}1`, e.ty)},${o})`, ty: e.ty };
      } else if (t.v === '.') {
        p++;
        const m = peek(); p++;
        const kind = e.ty;
        const sig = METHODS[kind]?.[m.v];
        if (!sig) err(`${nameOf(kind)} kennt den Befehl ${m.v} nicht.`, m.line);
        const a = args(); checkArgs(m.v, sig, a, m.line);
        if (kind === 'str') { e = { js: `rt.S.${m.v}(${[e.js, ...a.map((x) => x.js)].join(',')})`, ty: sig[0] }; continue; }
        const list = a.map((x, i) => (['print', 'println'].includes(m.v) && i === 0 ? `${x.js},'${x.ty === 'void' ? err('Diese Funktion liefert keinen Wert zum Ausgeben.', m.line) : x.ty}'` : x.js));
        const call = `${kind === 'Serial' ? 'rt.Serial' : e.js}.${m.v}(${list.join(',')})`;
        e = { js: sig[2] ? `(yield* ${call})` : call, ty: sig[0] };
      } else return e;
    }
  }
  function primary() {
    const t = peek(); p++;
    if (t.t === 'num') return { js: String(t.v), ty: t.ty, lit: t.v };
    if (t.t === 'str') { let s = t.v; while (peek().t === 'str') s += toks[p++].v; return { js: JSON.stringify(s), ty: 'str' }; }
    if (t.t === 'op' && t.v === '(') { const e = expr(); need(')'); return { ...e, js: `(${e.js})` }; }
    if (t.t === 'id') {
      const v = t.v;
      if (v === 'true' || v === 'false') return { js: v === 'true' ? '1' : '0', ty: 'bool' };
      const info = look(v);
      if (info) {
        if (info.ty === 'arr') return { js: info.js, ty: 'arr', el: info.el, dims: info.dims, cst: info.cst };
        return { js: info.js, ty: info.ty, lv: isNum(info.ty) || info.ty === 'str' ? info.js : null, cst: info.cst };
      }
      if (v in CONSTS) return { js: CONSTS[v][0], ty: CONSTS[v][1] };
      if (v === 'Serial') return { js: 'Serial', ty: 'Serial' };
      if (v === 'F' && is('(')) { const a = args(); return a[0]; }
      if (v === 'sizeof') {
        need('(');
        let r;
        if (typeAhead()) r = String(SIZE[parseType().ty] ?? 1);
        else { const e = expr(); r = e.ty === 'arr' ? `rt.sizeof(${e.js},${SIZE[e.el]})` : String(SIZE[e.ty] ?? 1); }
        need(')');
        return { js: r, ty: 'u16' };
      }
      if (['long', 'int', 'float', 'char', 'byte', 'String', 'double', 'bool', 'word'].includes(v) && is('(')) {
        const a = args(); const ty = TYPES[v];
        if (a.length < 1) err('In der Klammer fehlt ein Wert.', t.line);
        if (ty === 'str' && a.length === 2) return { js: `rt.fmt(${a[0].js},'${a[0].ty}',${a[1].js})`, ty };
        return { js: conv(a[0], ty, t.line), ty };
      }
      if (is('(')) {
        const a = args();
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
        if (v in FUNCS) {
          const sig = FUNCS[v]; checkArgs(v, sig, a, t.line);
          for (const x of a) if (!isNum(x.ty)) err(`${v} braucht Zahlen.`, t.line);
          const intArgs = ['map', 'random', 'delay', 'delayMicroseconds', 'randomSeed'].includes(v);
          const list = a.map((x) => (intArgs ? conv(x, v.startsWith('delay') ? 'u32' : 'i32') : x.ty === 'f' && sig[0] !== 'f' && v !== 'round' ? conv(x, 'i16') : x.js));
          const call = `rt.${v}(${list.join(',')})`;
          return { js: sig[2] ? `(yield* ${call})` : sig[0] === 'f' ? `Math.fround(${call})` : call, ty: sig[0] };
        }
        const f = funcs.get(v);
        if (!f) {
          const near = nearest(v, [...funcs.keys(), ...Object.keys(FUNCS)]);
          err(`Die Funktion ${v} gibt es nicht.${near ? ` Meinst du ${near}?` : ''}`, t.line);
        }
        if (f.params.length !== a.length) err(`${v} braucht ${f.params.length} Werte, hier sind es ${a.length}.`, t.line);
        const list = a.map((x, i) => (f.params[i].dims ? x.js : conv(x, f.params[i].ty, t.line)));
        return { js: `(yield* f_${v}(${list.join(',')}))`, ty: f.ty };
      }
      if (['attachInterrupt', 'struct', 'class'].includes(v)) err(`${v} unterstützt Voltagee noch nicht.`, t.line);
      const all = [...scopes.flatMap((s) => [...s.keys()]), ...Object.keys(CONSTS), ...Object.keys(FUNCS)];
      const near = nearest(v, all);
      err(`${v} ist nicht bekannt.${near ? ` Meinst du ${near}?` : ' Fehlt weiter oben die Zeile, in der die Variable angelegt wird?'}`, t.line);
    }
    err(`Mit ${show(t)} kann ich hier nichts anfangen.`, t.line);
  }

  // Anweisungen
  function initList(el, dims, line) {
    need('{');
    const items = [];
    while (!is('}')) {
      items.push(dims > 1 ? initList(el, dims - 1, line) : { js: conv(assign(), el, line) });
      if (!eat(',')) break;
    }
    need('}');
    return { js: `[${items.map((x) => x.js).join(',')}]`, n: items.length };
  }
  function declVars(global) {
    const line = peek().line;
    const { ty, cst, stat } = parseType();
    const out = [];
    do {
      const nm = peek(); p++;
      if (nm.t !== 'id' || KEYWORDS.has(nm.v)) err(`Hier wird ein Name erwartet, gefunden wurde ${show(nm)}.`, nm.line);
      if (ty === 'void' && is('(')) err(`Vor ${nm.v}() fehlt eine schließende geschweifte Klammer }.`, nm.line);
      if (ty === 'void') err('Eine Variable kann nicht den Typ void haben.', nm.line);
      const js = `v_${nm.v}${global ? '' : `_${tmpN++}`}`;
      if (ty === 'Servo') { declare(nm.v, { js, ty }, nm.line); (global || stat ? statics : out).push(`let ${js}=rt.newServo();`); continue; }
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
          if (ty === 'char' && peek().t === 'str') { const s = primary(); declare(nm.v, { js, ty: 'str', cst }, nm.line); (global || stat ? statics : out).push(`let ${js}=${s.js};`); continue; }
          init = initList(ty, dims.length, line).js;
        } else if (dims[0] === null) err('Das Feld braucht eine Größe in den eckigen Klammern.', nm.line);
        declare(nm.v, { js, ty: 'arr', el: ty, dims: dims.length, cst }, nm.line);
        const size = dims.map((d) => (d ? d.js : 'null')).join(',');
        (global || stat ? statics : out).push(`let ${js}=rt.arr([${size}],${init || 'null'},${ty === 'str' ? "''" : 0});`);
        continue;
      }
      let init = ty === 'str' ? "''" : '0';
      if (eat('=')) {
        const e = assign();
        init = conv(e, ty, nm.line);
        if (e.ty === 'arr') err('Ein Feld kann man nicht in eine einzelne Variable schreiben.', nm.line);
      }
      declare(nm.v, { js, ty, cst }, nm.line);
      if (stat && !global) statics.push(`let ${js}=${init};`);
      else out.push(`let ${js}=${init};`);
    } while (eat(','));
    need(';');
    return out.join('');
  }
  const mark = (line) => `rt.line=${line};rt.us+=1;`;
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
  function parenCond() {
    need('(');
    if (is(')')) err('In der Klammer fehlt eine Bedingung.');
    const line = peek().line;
    const start = p;
    const e = expr();
    if (toks[start + 1]?.v === '=' && toks[start].t === 'id') err('Zum Vergleichen brauchst du zwei Gleichheitszeichen ( == ). Ein einzelnes = weist einen Wert zu.', line);
    need(')');
    return cond(e);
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
          if (!eat(';')) init = typeAhead() ? declVars(false) : (() => { let s = expr().js; while (eat(',')) s += ',' + expr().js; need(';'); return s + ';'; })();
          const c = is(';') ? '1' : cond(expr()); need(';');
          let step = '';
          if (!is(')')) { step = expr().js; while (eat(',')) step += ',' + expr().js; }
          need(')'); loopDepth++; const b = body(); loopDepth--; scopes.pop();
          return `{${mark(t.line)}${init}for(;${c};${step}){${edge}${mark(t.line)}${b}}}`;
        }
        case 'switch': {
          p++; const v = parenCond(); need('{'); switchDepth++; scopes.push(new Map());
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
          const e = expr(); need(';');
          return `${mark(t.line)}return ${conv(e, curRet, t.line)};`;
        }
        case 'else': err('Dieses else hat kein passendes if davor.', t.line);
      }
    }
    const e = expr();
    if (is('}') || !is(';')) need(';');
    p++;
    return `${mark(t.line)}${e.js};`;
  }

  // Durchlauf 1: Funktionsköpfe sammeln
  for (let i = 0, d = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t === 'op' && (t.v === '{' || t.v === '(' || t.v === '[')) d++;
    else if (t.t === 'op' && (t.v === '}' || t.v === ')' || t.v === ']')) d--;
    else if (d === 0 && t.t === 'id' && toks[i + 1]?.v === '(' && toks[i - 1]?.t === 'id' && !(t.v in TYPES)) {
      let j = i - 1; while (j > 0 && toks[j - 1].t === 'id' && (toks[j - 1].v in TYPES || ['unsigned', 'const', 'static'].includes(toks[j - 1].v))) j--;
      let e = i + 1, dd = 0;
      do { if (toks[e].v === '(' && toks[e].t === 'op') dd++; if (toks[e].v === ')' && toks[e].t === 'op') dd--; e++; } while (dd && e < toks.length);
      if (toks[e]?.v !== '{' && toks[e]?.v !== ';') continue;
      if (!(toks[j].v in TYPES) && toks[j].v !== 'unsigned' && toks[j].v !== 'const' && toks[j].v !== 'static') continue;
      if (toks[j].v === 'LiquidCrystal_I2C') continue;
      const save = p; p = j; const { ty } = parseType(); p = i + 2;
      const params = [];
      if (isId('void') && peek(1).v === ')') p++;
      while (!is(')')) {
        const { ty: pt } = parseType(); const n = peek(); p++;
        if (n.t !== 'id') err('Hier fehlt der Name des Parameters.', n.line);
        let dims = 0; while (eat('[')) { if (!is(']')) p++; need(']'); dims++; }
        params.push({ ty: pt, name: n.v, dims });
        if (!eat(',')) break;
      }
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
    if (isId('enum')) {
      p++; if (peek().t === 'id') { enums.add(peek().v); p++; } need('{');
      let n = 0;
      while (!is('}')) { const id = peek(); p++; if (eat('=')) n = Number(new Function(`return ${ternary().js}`)()); declare(id.v, { js: String(n++), ty: 'i16', cst: true }, id.line); if (!eat(',')) break; }
      need('}'); need(';'); continue;
    }
    if (isId('struct') || isId('class')) err(`${peek().v} unterstützt Voltagee nicht.`);
    const f = [...funcs.entries()].find(([, x]) => x.start === p) || [...funcs.entries()].find(([n]) => peek(1).v === n && peek(2).v === '(' && peek().t === 'id');
    if (f && f[1].start === p) {
      const [name, fn] = f;
      if (done.has(name)) err(`Die Funktion ${name} gibt es zweimal.`, fn.line);
      p = fn.bodyAt;
      if (eat(';')) continue;
      done.add(name);
      scopes.push(new Map()); temps = []; curRet = fn.ty;
      const ps = fn.params.map((q) => { const js = `p_${q.name}`; declare(q.name, q.dims ? { js, ty: 'arr', el: q.ty, dims: q.dims } : { js, ty: q.ty }, fn.line); return js; });
      const b = block(); scopes.pop();
      const dflt = fn.ty === 'void' ? '' : `return ${fn.ty === 'str' ? "''" : 0};`;
      bodies.push(`function* f_${name}(${ps.join(',')}){${temps.length ? `let ${temps.join(',')};` : ''}${edge}if(++rt.depth>200)rt.tooDeep();try${b}finally{rt.depth--;}${dflt}}`);
      temps = []; continue;
    }
    if (f) { // Prototyp
      while (!eat(';')) p++;
      continue;
    }
    if (!typeAhead()) {
      if (is('}')) err('Hier ist eine geschweifte Klammer } zu viel.');
      const near = peek().t === 'id' ? nearest(peek().v, Object.keys(TYPES)) : null;
      err(peek().t === 'id' && peek(1).v === '(' ? `${peek().v}(…) steht außerhalb einer Funktion. Befehle gehören in setup() oder loop().` : `Mit ${show(peek())} kann ich hier nichts anfangen.${near ? ` Meinst du ${near}?` : ''}`);
    }
    temps = [];
    const start = statics.length;
    const d = declVars(true);
    void start;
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

const NAMES = { i16: 'int', u16: 'unsigned int', i32: 'long', u32: 'unsigned long', u8: 'byte', i8: 'int8_t', char: 'char', bool: 'bool', f: 'float', str: 'String', void: 'void', arr: 'Feld (Array)', Servo: 'Servo', LCD: 'Display', Serial: 'Serial' };
const nameOf = (t) => NAMES[t] || t;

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
