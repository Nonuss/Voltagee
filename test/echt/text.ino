String s = "  Hallo Welt  "; char feld[24] = "hier";
struct Punkt { int x; float y; char n[6]; };
void z(const char* w) { Serial.println(w); }
void setup() {
  Serial.begin(115200);
  s.trim(); Serial.println(s); Serial.println(s.indexOf('l', 4)); Serial.println(s.indexOf("lt", 3)); Serial.println(s.indexOf('l', 99)); Serial.println(s.lastIndexOf('l')); Serial.println(s.lastIndexOf('l', 5)); Serial.println(s.lastIndexOf("l", 3)); Serial.println(s.lastIndexOf("lt", 99));
  Serial.println(s.startsWith("Welt", 6)); Serial.println(s.startsWith("Welt", 7)); Serial.println(s.startsWith("Welt", 90)); Serial.println(s.endsWith("lt"));
  Serial.println(s.compareTo("Hallo")); Serial.println(s.compareTo("Hbllo")); Serial.println(String("a").compareTo("b")); Serial.println(s < "Hz"); Serial.println(s >= "Hz"); Serial.println(s <= s);
  s.setCharAt(0, 'h'); Serial.println(s); s.setCharAt(50, 'h'); Serial.println(s); s[1] = 'A'; Serial.println(s); s[1] += 1; Serial.println(s);
  s.remove(5); Serial.println(s); s.remove(1, 2); Serial.println(s); s.remove(9, 2); Serial.println(s); Serial.println(s.reserve(30));
  String u = "Äpfel und Öl"; Serial.println(u); Serial.println(u.length()); u.toUpperCase(); Serial.println(u); u.toLowerCase(); Serial.println(u); Serial.println(u.substring(0, 2)); Serial.println(u.substring(4, 1)); Serial.println(u.substring(5));
  Serial.println(u.equalsIgnoreCase("ÄPFEL und Öl")); Serial.println(String()); Serial.println(String().length()); Serial.println(String(3.14159, 4)); Serial.println(String(-5, BIN)); Serial.println(String(255, HEX)); Serial.println(String('x') + 5 + 1.5 + 'c');
  Serial.println(isAlphaNumeric('_')); Serial.println(isAlphaNumeric('7')); Serial.println(isPunct('!')); Serial.println(isSpace('\n')); Serial.println(isWhitespace('\n')); Serial.println(isControl(7)); Serial.println(isGraph(' ')); Serial.println(isPrintable(' ')); Serial.println(isUpperCase('b')); Serial.println(isLowerCase('b')); Serial.println(isHexadecimalDigit('F')); Serial.println(isHexadecimalDigit('G')); Serial.println(isAscii(200));
  for (int c = 0; c < 128; c++) { Serial.print(isAlphaNumeric(c) + 2 * isPunct(c) + 4 * isSpace(c) + 8 * isWhitespace(c) + 16 * isControl(c) + 32 * isGraph(c) + 64 * isPrintable(c) + 128 * isUpperCase(c) + 256 * isLowerCase(c) + 512 * isHexadecimalDigit(c)); Serial.print(' '); } Serial.println();
  Serial.println(toupper('q')); Serial.println((char)toupper('q')); Serial.println((char)tolower('Q')); Serial.println((char)toUpperCase('1'));
  Serial.println(atoi("  42abc")); Serial.println(atoi("70000")); Serial.println(atol("-70000")); Serial.println(atof("3.75x")); Serial.println(atoi("x"));
  strcat(feld, " und"); z(feld); strcpy(feld, "neu"); z(feld); Serial.println(sizeof(feld)); Serial.println(strlen(feld)); itoa(-255, feld, 10); z(feld); itoa(-255, feld, 16); z(feld); itoa(255, feld, 2); z(feld);
  Serial.println(sizeof(Punkt)); Punkt p = {3, 2.5, "Anna"}, q = p; q.x++; Serial.println(p.x); Serial.println(q.x); Serial.println(q.n); Serial.println(sizeof(p.n)); Serial.println(sizeof("abc")); Serial.println(sizeof(String)); Serial.println(strcmp("abc", "abd")); Serial.println(strcmp("b", "a"));
  Serial.println(radians(90), 5); Serial.println(degrees(1.5), 4); Serial.println(atan2(1, 2), 5); Serial.println(hypot(3, 4)); Serial.println(fmod(-5.5, 3)); Serial.println(trunc(-2.7)); Serial.println(asin(0.5), 4); Serial.println(acos(0.5), 4); Serial.println(atan(3), 4); Serial.println(EULER, 6); Serial.println(DEG_TO_RAD, 6);
  Serial.println("\x41" "B\101\t|"); Serial.println('\x41'); Serial.println((int)'\xDF'); Serial.println(B1010 + 1); Serial.print("ä"); Serial.write(195); Serial.write(182); Serial.println();
}
void loop() {}
