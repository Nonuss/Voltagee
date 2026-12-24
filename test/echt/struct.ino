#define ANZAHL 3
#define QUAD(x) ((x) * (x))
#define LAENGE(f) (sizeof(f) / sizeof(f[0]))
#define ZEIG(a, b) { Serial.print(a); Serial.print(": "); Serial.println(b); }
struct Punkt { int x; int y; };
struct Figur { Punkt ecken[ANZAHL]; float gross; const char* name; String farbe; byte n; };
typedef struct { long a; byte b; } Paar;
typedef unsigned long zeit_t2;
typedef enum { ROT, GRUEN = 5, BLAU } Farbe;
struct Voll { int a = 7; float b = 1.5; int c[3] = {1, 2, 3}; };
Punkt start = {1, 2}; Punkt liste[] = {{1, 2}, {3, 4}, {5, 6}}; Figur f = {{{1, 1}, {2, 2}}, 2.5, "Dreieck", "rot"};
int m[2][3] = {{1, 2, 3}, {4, 5, 6}}; int zaehler = 0;
int naechster() { return zaehler++; }
Punkt mitte(Punkt a, Punkt b) { a.x = (a.x + b.x) / 2; a.y = (a.y + b.y) / 2; return a; }
void schieb(Punkt &p, int dx) { p.x += dx; }
void tausche(int &a, int &b) { int t = a; a = b; b = t; }
void lang(String &s) { s += "!"; }
int laenge(const String &s) { return s.length(); }
Punkt neu(int x) { return {x, x * 2}; }
void setup() {
  Serial.begin(115200);
  ZEIG("quad", QUAD(3 + 1)); ZEIG("laenge", LAENGE(liste)); ZEIG("name", f.name);
  Punkt k = start; k.x = 50; ZEIG("start", start.x); Punkt h = mitte(start, k); ZEIG("mitte", h.x); ZEIG("start", start.x);
  schieb(start, 5); ZEIG("schieb", start.x); schieb(liste[1], 5); ZEIG("liste", liste[1].x);
  liste[2] = liste[0]; liste[2].y = 99; ZEIG("kopie", liste[0].y); ZEIG("kopie", liste[2].y);
  int a = 1, b = 2; tausche(a, b); ZEIG("tausch", a * 10 + b); tausche(m[0][0], m[1][2]); ZEIG("tausch", m[0][0]); tausche(liste[0].x, liste[0].y); ZEIG("tausch", liste[0].x);
  f.ecken[2].x = 8; ZEIG("ecke", f.ecken[1].y + f.ecken[2].x); lang(f.farbe); ZEIG("farbe", f.farbe); ZEIG("laenge", laenge(f.farbe)); ZEIG("n", f.n); ZEIG("gr", sizeof(Figur)); ZEIG("gr", sizeof(liste)); ZEIG("gr", sizeof(Paar));
  Voll v; ZEIG("voll", v.a + v.c[2]); v = Voll(); 
  m[naechster()][naechster()] += 10; ZEIG("m", m[0][1]); ZEIG("z", zaehler); liste[naechster() - 1].x += 3; ZEIG("l", liste[1].x); ZEIG("z", zaehler); liste[naechster() - 3].x++; ZEIG("l", liste[0].x); ZEIG("z", zaehler);
  Farbe c = BLAU; ZEIG("farbe", c); zeit_t2 t = 100000; ZEIG("t", t * 2); Paar p; p.a = 70000; p.b = 300; ZEIG("paar", p.a + p.b); p = {5, 6}; ZEIG("paar", p.a);
  for (Punkt &q : liste) q.x = 7; ZEIG("ref", liste[2].x); for (Punkt q : liste) q.x = 9; ZEIG("ref", liste[2].x); int w[] = {1, 2, 3}; for (int &x : w) x *= 2; ZEIG("ref", w[2]); for (const int &x : w) Serial.print(x); Serial.println();
  ZEIG("neu", neu(4).y); static Punkt s = {3, 4}; s.x++; ZEIG("s", s.x); bitToggle(a, 3); ZEIG("bit", a); bitToggle(a, 3); ZEIG("bit", a);
  #ifdef __AVR__
  Serial.println("uno");
  #else
  quatsch
  #endif
  #if ANZAHL > 2 && defined(QUAD)
  Serial.println("ja");
  #elif 1
  Serial.println("nein");
  #endif
}
void loop() {}
