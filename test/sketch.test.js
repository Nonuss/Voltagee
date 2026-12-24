import test from 'node:test';
import assert from 'node:assert/strict';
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
