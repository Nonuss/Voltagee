#include <EEPROM.h>
struct Stand { int punkte; char name[6]; float zeit; };
int z; float f = 1.25; long feld[3] = {1, -70000, 3};
void setup() {
  Serial.begin(115200);
  Serial.println(EEPROM.read(1000)); Serial.println(EEPROM.length());
  EEPROM.write(0, 300); Serial.println(EEPROM.read(0)); EEPROM[1] = 9; EEPROM[1] += 5; EEPROM[1]++; Serial.println(EEPROM[1]);
  EEPROM.put(10, f); EEPROM.get(10, z); Serial.println(z); float g; EEPROM.get(10, g); Serial.println(g);
  EEPROM.put(20, feld); long h[3]; EEPROM.get(20, h); Serial.println(h[1]);
  Stand s = {500, "Noah", 2.5}, t; EEPROM.put(40, s); EEPROM.get(40, t); Serial.println(t.name); Serial.println(t.punkte + t.zeit); Serial.println(EEPROM.read(42)); EEPROM.put(60, 5); Serial.println(EEPROM.read(61)); Serial.println(EEPROM.read(62));
  EEPROM.get(1000, z); Serial.println(z); unsigned long a = micros(); EEPROM.write(100, 1); EEPROM.write(101, 1); EEPROM.write(102, 1); unsigned long b = micros(); Serial.println((b - a) > 6000 && (b - a) < 8000);
  a = micros(); EEPROM.update(100, 1); Serial.println(micros() - a < 60);
}
void loop() {}
