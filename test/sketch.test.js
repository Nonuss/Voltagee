import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Uno } from '../src/core/uno.js';

function run(code, ms = 100, setup) {
  const u = new Uno();
  setup?.(u);
  const e = u.load(code);
  if (e) return { e, u };
  for (let t = 0; t <= ms * 1000; t += 500) { u.edgeUs = t; u.run(t, t + 500); u.dirty = false; for (let i = 0; i < 300 && u.gen && u.us <= t; i++) { u.run(t, t + 500); u.dirty = false; } }
  return { u, out: u.serial.map((s) => s.s).join('') };
}
const calc = (body, pre = '') => run(`${pre}\nvoid setup(){Serial.begin(115200);${body}}\nvoid loop(){}`, 300).out;

test('int hat 16 Bit und läuft über', () => {
  assert.equal(calc('int a=32767; a++; Serial.print(a);'), '-32768');
  assert.equal(calc('int a=200*200; Serial.print(a);'), '-25536');
  assert.equal(calc('long a=200L*200; Serial.print(a);'), '40000');
  assert.equal(calc('unsigned int a=0; a--; Serial.print(a);'), '65535');
  assert.equal(calc('byte b=250; b+=10; Serial.print(b);'), '4');
  assert.equal(calc('unsigned long a=0; a--; Serial.print(a);'), '4294967295');
});
test('Division und Umwandlung wie in C', () => {
  assert.equal(calc('Serial.print(7/2);'), '3');
  assert.equal(calc('Serial.print(-7/2);'), '-3');
  assert.equal(calc('Serial.print(-7%3);'), '-1');
  assert.equal(calc('Serial.print(7/2.0);'), '3.50');
  assert.equal(calc('float x=5.0/1024*512; Serial.print(x,3);'), '2.500');
  assert.equal(calc('int a=3.9; Serial.print(a);'), '3');
  assert.equal(calc('Serial.print((float)1/3,4);'), '0.3333');
  assert.equal(calc('Serial.print(map(512,0,1023,0,255));'), '127');
  assert.equal(calc('Serial.print(constrain(300,0,255));'), '255');
});
test('Felder, Schleifen, Funktionen, Text', () => {
  assert.equal(calc('for(int i=0;i<n;i++) Serial.print(f[i]);', 'const int f[]={2,3,5}; const int n=sizeof(f)/sizeof(f[0]);'), '235');
  assert.equal(calc('Serial.print(fak(7));', 'long fak(int n){ if(n<2) return 1; return n*fak(n-1); }'), '5040');
  assert.equal(calc('String s="T: "; s+=21; s=s+" C"; Serial.print(s);'), 'T: 21 C');
  assert.equal(calc('char c=\'A\'; c++; Serial.print(c); Serial.print(c+1);'), 'B67');
  assert.equal(calc('int m[2][2]={{1,2},{3,4}}; m[1][0]+=5; Serial.print(m[1][0]);'), '8');
  assert.equal(calc('int i=0; while(true){ i++; if(i==4) break; } switch(i){case 3: Serial.print("x"); case 4: Serial.print("y"); break; default: Serial.print("z");}'), 'y');
  assert.equal(calc('Serial.print(255,HEX); Serial.print(5,BIN);'), 'FF101');
  assert.equal(calc('int a=1; { int a=2; Serial.print(a);} Serial.print(a);'), '21');
  assert.equal(calc('zaehl(); zaehl(); Serial.print(zaehl());', 'int zaehl(){ static int n=0; n++; return n; }'), '3');
  assert.equal(calc('Serial.print(LED);', '#define LED 9 // Pin'), '9');
  assert.equal(calc('int x=5; x = x>3 ? x*2 : 0; Serial.print(x);'), '10');
  assert.equal(calc('int a[3]={0,0,0}; int i=0; a[i++]+=7; Serial.print(a[0]); Serial.print(i);'), '71');
});
test('delay und millis', () => {
  const { u } = run('void setup(){pinMode(13,OUTPUT);}\nvoid loop(){digitalWrite(13,HIGH);delay(10);digitalWrite(13,LOW);delay(10);}', 25);
  assert.equal(u.pins[13].out, 1);
  assert.equal(u.pins[13].mode, 1);
  const r = run('unsigned long t=0;int n=0;void setup(){Serial.begin(9600);}void loop(){ if(millis()-t>=20){t=millis();n++;} if(n==3){Serial.print(t);n++;} }', 90);
  assert.equal(r.out, '60');
});
test('Fehlermeldungen treffen Zeile und Ursache', () => {
  const E = (c) => run(c).e;
  let e = E('void setup(){\n pinMode(13,OUTPUT)\n digitalWrite(13,HIGH);\n}\nvoid loop(){}');
  assert.equal(e.line, 2); assert.match(e.msg, /Strichpunkt/);
  e = E('void setup(){ digitalwrite(13,HIGH); }\nvoid loop(){}'); assert.match(e.msg, /digitalWrite/);
  e = E('void setup(){ x=5; }\nvoid loop(){}'); assert.match(e.msg, /nicht bekannt/);
  e = E('void setup(){}'); assert.match(e.msg, /loop/);
  e = E('int a=1;\nvoid setup(){ if(a=2){} }\nvoid loop(){}'); assert.match(e.msg, /zwei Gleichheitszeichen/);
  e = E('void setup(){\n if(1){\n}\nvoid loop(){}'); assert.match(e.msg, /Klammer|erwartet|anfangen/);
  e = E('void setup(){ Servo s; }\nvoid loop(){}'); assert.match(e.msg, /Servo.h/);
  const r = run('int f[3];void setup(){ int i=5; f[i]=1; }\nvoid loop(){}'); assert.match(r.u.halted.msg, /Platz 5/);
});
test('Endlosschleife ohne Pause blockiert nicht', () => {
  const { u } = run('void setup(){ while(1){} }\nvoid loop(){}', 20);
  assert.ok(u.us >= 19000);
});
// Verglichen mit dem echten Übersetzer avr-gcc 7.3 für den Uno
const meldet = (body, muster, pre = '') => { const r = run(`${pre}\nvoid setup(){Serial.begin(115200);${body}}\nvoid loop(){}`); assert.ok(r.e, `wird fälschlich angenommen: ${body}`); assert.match(r.e.msg, muster); };
test('Was der echte Übersetzer ablehnt oder falsch rechnet, lehnt auch Voltagee ab', () => {
  meldet('String s = "a" + "b";', /zusammen in ein Paar/);
  meldet('int w=5; Serial.println("Wert: " + w);', /String\(/);
  meldet('int n = "abc".length();', /String/);
  meldet('int i=1; Serial.print(i ? "a" : 5);', /Doppelpunkt/);
  meldet('int a[2]={1,2,3};', /2 Plätze/);
  meldet('char t[3]="abc";', /3 Plätze/);
  meldet('const char* a="x"; if(a=="x") Serial.print(1);', /strcmp/);
  const lcd = '#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27,16,2);';
  meldet('lcd.begin();', /init/, lcd); meldet('lcd.println("a");', /setCursor/, lcd);
  meldet('f(1);', /2 Werte/, 'void f(int a,int b){}');
  meldet('', /zweimal/, 'int f(int a){return a;}\nint f(int b){return b;}');
});
test('Übliche Schreibweisen aus Arduino-Beispielen', () => {
  assert.equal(calc('Serial.print(P+B1010+static_cast<int>(2.9));', 'constexpr int P=5;'), '17');
  assert.equal(calc('for(int i=0;i<2;i++) Serial.print(T[i]);', 'const char* T[]={"rot","blau"};'), 'rotblau');
  assert.equal(calc('int s=0; for(int x : F) s+=x; auto y=s*2; Serial.print(y);', 'int F[]={1,2,3};'), '12');
  assert.equal(calc('Serial.print(f(1)); Serial.print(f(1,5));', 'int f(int, int b=10);\nint f(int a,int b){return a+b;}'), '116');
  assert.equal(calc('Serial.print(g(AN));', 'enum Z{AUS,AN};\nint g(Z z){return z==AN?7:3;}'), '7');
  assert.equal(calc('byte b=0; bitSet(b,3); bitWrite(b,0,1); bitClear(b,3); Serial.print(b); Serial.print(lowByte(0x1234)); Serial.print(highByte(0x1234));'), '15218');
  assert.equal(calc('String s="  Hallo "; s.trim(); s.toUpperCase(); s.replace("L","-"); Serial.print(s); Serial.print(s.startsWith("HA"));'), 'HA--O1');
  assert.equal(calc('int w=42; Serial.print(String("Wert: ")+w); Serial.print("x"+String(w));'), 'Wert: 42x42');
});
test('char-Felder und snprintf wie am Uno', () => {
  assert.equal(calc('char t[17]; snprintf(t,sizeof(t),"%02d:%3d|%-4s|%c",7,42,"ab",65); Serial.print(t); Serial.print(strlen(t));'), '07: 42|ab  |A13');
  assert.equal(calc('char t[5]; snprintf(t,sizeof(t),"%d",123456L > 0 ? 12345 : 0); Serial.print(t);'), '1234');
  assert.equal(calc('char z[8]; dtostrf(3.14159,6,2,z); Serial.print(z); Serial.print(strcmp("a","a"));'), '  3.140');
  assert.match(run('void setup(){char t[9]; sprintf(t,"%f",1.5);}void loop(){}').u.halted?.msg || '', /Fragezeichen/);
  assert.match(run('void setup(){char t[4]; sprintf(t,"%d",12345);}void loop(){}').u.halted?.msg || '', /größer/);
});
test('Das Display braucht so lang wie mit der echten Bibliothek', () => {
  const r = run('#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27,16,2);\nvoid setup(){Serial.begin(9600);lcd.init();Serial.print(millis());}void loop(){}', 1300);
  assert.ok(Math.abs(+r.out - 1066) < 5, r.out);
});

test('Der allererste Messwert nach dem Start stimmt schon', async () => {
  const { Sim } = await import('../src/core/sim.js'), { project } = await import('../src/projects/index.js'), c = project('dimmer').make().c, s = new Sim(); c.parts.find((p) => p.type === 'pot').props.pos = 0.5;
  s.setCircuit(c); assert.equal(s.setCode('void setup() { Serial.begin(9600); Serial.println(analogRead(A0)); }\nvoid loop() { }'), null); s.advance(0.3, 5000); const a = parseInt(s.uno.serial.map((x) => x.s).join(''), 10); assert.ok(a > 480 && a < 545, String(a));
});

// Diese drei Programme liefen, mit avr-gcc übersetzt, auf dem nachgebildeten ATmega328P. Dessen Ausgabe steht in test/echt.
for (const n of ['text', 'struct', 'eep']) test(`Ausgabe Zeile für Zeile wie am echten Chip: ${n}`, () => {
  const lies = (e) => readFileSync(new URL(`./echt/${n}.${e}`, import.meta.url), 'utf8');
  const { e, u, out } = run(lies('ino'), 600); assert.equal(e, undefined); assert.equal(u.halted, null);
  assert.deepEqual(out.split('\n'), lies('txt').split('\n'));
});
const nein = (code, re) => { const u = new Uno(), e = u.load(`${code.includes('void setup') ? code : `void setup(){${code}}`}\nvoid loop(){}`); assert.ok(e, `angenommen: ${code}`); assert.match(e.msg, re); };
test('Was der echte Übersetzer ablehnt, lehnen wir mit einer verständlichen Meldung ab', () => {
  nein('String s; if ("a" == s) {}', /links stehen/); nein('String s; if (s == \'a\') {}', /doppelte Anführungszeichen/); nein('String s; bool b = s.startsWith(\'a\');', /doppelten/);
  nein('#define LED 13;\nvoid setup(){pinMode(LED, OUTPUT);}', /Hinter #define LED steht ein Strichpunkt/); nein('#include <LiquidCrystal.h>\nvoid setup(){}', /LiquidCrystal_I2C/); nein('#include "pitches.h"\nvoid setup(){}', /NOTE_C4/);
  nein('void g(int &x) {}\nvoid setup(){g(5);}', /Variable/); nein('void g(int &x) {}\nvoid setup(){long l; g(l);}', /Typ int/); nein('struct P {int x;};\nvoid setup(){P p = {1, 2};}', /nur 1 Werte/); nein('struct P {int x;};\nvoid setup(){P p; p.y = 2;}', /hat kein y/);
  nein('unsigned byte x;', /ohne Vorzeichen/); nein('long long x;', /long long/); nein('void f(){}\nvoid setup(){f;}', /fehlen die Klammern/); nein('EEPROM.write(0, 1);', /EEPROM\.h/); nein('char c = \'ä\';', /zwei Plätze/); nein('#ifdef X\nvoid setup(){}', /#endif/);
  nein('void f(int x){}\nvoid setup(){attachInterrupt(0, f, CHANGE);}', /leere Klammern/); nein('void f(){}\nvoid setup(){attachInterrupt(0, f(), CHANGE);}', /ohne Klammern/);
});
test('Ein Interrupt unterbricht auch ein langes delay', () => {
  const u = new Uno(); let v = 5; u.sense = () => v;
  assert.equal(u.load('volatile int n = 0; volatile unsigned long w = 0; void f() { n++; w = millis(); }\nvoid setup() { Serial.begin(115200); pinMode(2, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(2), f, FALLING); delay(500); Serial.print(n); Serial.print(" "); Serial.print(w); Serial.print(" "); Serial.print(millis()); }\nvoid loop() {}'), null);
  for (let t = 0; t < 7e5; t += 500) { v = (t > 1e5 && t < 1.5e5) || (t > 3e5 && t < 3.5e5) ? 0 : 5; for (let i = 0; i < 20; i++) { u.run(t, t + 500); u.dirty = false; } }
  assert.match(u.serial.map((x) => x.s).join(''), /^2 300 50\d$/);
});
test('delay in einem Interrupt hält mit einer Erklärung an', () => {
  const u = new Uno(); let v = 5; u.sense = () => v; u.load('void f() { delay(10); }\nvoid setup() { attachInterrupt(0, f, FALLING); }\nvoid loop() {}');
  for (let t = 0; t < 1e5; t += 500) { v = t > 5e4 ? 0 : 5; for (let i = 0; i < 9; i++) { u.run(t, t + 500); u.dirty = false; } } assert.match(u.halted.msg, /Interrupt/);
});
test('Der EEPROM behält seine Werte nach Reset und neuem Programm', () => {
  const { u } = run('#include <EEPROM.h>\nvoid setup(){EEPROM.put(5, 1234);}\nvoid loop(){}'); u.load('#include <EEPROM.h>\nint x;void setup(){Serial.begin(9600);EEPROM.get(5, x);Serial.print(x);}\nvoid loop(){}');
  for (let t = 0; t < 1e5; t += 500) u.run(t, t + 500); assert.equal(u.serial.map((x) => x.s).join(''), '1234');
});
test('Display: eigene Zeichen, Schreibmarke, Schieben und Zeilenumbruch wie der HD44780', () => {
  const L = (body) => run(`#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27,16,2); byte h[8] = {0,10,31,31,14,4,0,0};\nvoid setup(){lcd.init();lcd.backlight();${body}}\nvoid loop(){}`, 1500).u.lcd;
  let l = L('lcd.createChar(1, h); lcd.setCursor(2, 0); lcd.write(1); lcd.print((char)223);'); assert.equal(l.zeile(0), `  \ue001°${' '.repeat(12)}`); assert.deepEqual([...l.cg.slice(8, 16)], [0, 10, 31, 31, 14, 4, 0, 0]);
  l = L('lcd.print("0123456789012345678901234567890123456789Zeile2"); lcd.cursor();'); assert.equal(l.zeile(1), 'Zeile2          '); assert.deepEqual(l.marke(), [6, 1]); assert.ok(l.unter && !l.block);
  l = L('lcd.print("ABC"); lcd.scrollDisplayLeft();'); assert.equal(l.zeile(0), `BC${' '.repeat(14)}`);
  l = L('lcd.setCursor(9, 0); lcd.rightToLeft(); lcd.print("123");'); assert.equal(l.zeile(0).trim(), '321'); assert.equal(l.zeile(0).indexOf('3'), 7);
  l = L('lcd.setCursor(16, 0); lcd.autoscroll(); lcd.print("Lauf");'); assert.equal(l.zeile(0), `${' '.repeat(12)}Lauf`); assert.equal(L('lcd.print("\\\\~");').zeile(0).slice(0, 2), '¥→');
});

test('Stepper.h: Zeiten wie am echten Chip, flush wartet, falsche Aufrufe werden erklärt', () => {
  const K = '#include <Stepper.h>\nStepper motor(2048, 8, 10, 9, 11);\n';
  const zeit = (u, n) => +calc(`${''}motor.setSpeed(${u}); unsigned long a = micros(); motor.step(${n}); Serial.print(micros() - a);`, K); const z = zeit(10, 100); assert.ok(z > 287000 && z < 294000, `${z}`); assert.ok(Math.abs(zeit(15, 101) - 197000) < 2500);
  assert.equal(calc('motor.step(3); Serial.print(motor.version()); Serial.print(sizeof(motor));', K), '526');
  const f = +calc('unsigned long a = micros(); Serial.print("0123456789"); Serial.flush(); Serial.print(" "); Serial.print(micros() - a);').split(' ')[1]; assert.ok(f > 860 && f < 960, `${f}`);
  const fehler = (c) => run(c + '\nvoid setup() {}\nvoid loop() {}').e?.msg ?? ''; assert.match(fehler('Stepper m(2048, 8, 9);'), /include <Stepper\.h>/); assert.match(fehler('#include <Stepper.h>\nStepper m(8, 9);'), /vier Pins/);
});
