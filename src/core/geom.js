// Raster: 1 Einheit = 2,54 mm (ein Lochabstand). U = Pixel je Einheit in der Zeichnung.
export const U = 20;
export const key = (x, y) => `${Math.round(x * 100)},${Math.round(y * 100)}`;
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Zeilen des Steckbretts (lokale y-Werte), Abstände wie beim echten Brett
export const ROWS = { j: 4, i: 5, h: 6, g: 7, f: 8, e: 11, d: 12, c: 13, b: 14, a: 15 };
export const RAILS = { '-o': 0, '+o': 1, '-u': 18, '+u': 19 };
export const BOARD = {
  400: { cols: 30, railStart: 0, groups: 5 },
  830: { cols: 63, railStart: 2, groups: 10 },
};

const cache = {};
// Alle Löcher eines Bretts: {x, y, strip, name}
export function boardHoles(size) {
  if (cache[size]) return cache[size];
  const b = BOARD[size];
  const out = [];
  for (const [name, y] of Object.entries(RAILS)) {
    let n = 1;
    for (let g = 0; g < b.groups; g++)
      for (let k = 0; k < 5; k++) out.push({ x: b.railStart + g * 6 + k, y, strip: name, name: `${name}${n++}` });
  }
  for (let c = 0; c < b.cols; c++)
    for (const [r, y] of Object.entries(ROWS))
      out.push({ x: c, y, strip: `${y < 10 ? 't' : 'b'}${c + 1}`, name: `${r}${c + 1}` });
  return (cache[size] = out);
}

const names = {};
export function holePos(size, name) {
  names[size] ||= new Map(boardHoles(size).map((h) => [h.name, h]));
  const h = names[size].get(name);
  if (!h) throw new Error(`Loch ${name} gibt es nicht`);
  return [h.x, h.y];
}

// Drehung in 90-Grad-Schritten
export function rotate(dx, dy, rot = 0) {
  switch (((rot % 4) + 4) % 4) {
    case 1: return [-dy, dx];
    case 2: return [-dx, -dy];
    case 3: return [dy, -dx];
    default: return [dx, dy];
  }
}

// Kabelverlauf als kubische Kurve (Rasterkoordinaten)
export function wireCurve(w) {
  const [a, b] = [w.a, w.b];
  const L = dist(a, b) || 0.01;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  let ox, oy;
  if (w.bend) [ox, oy] = w.bend;
  else {
    const straight = Math.abs(a[0] - b[0]) < 0.6 || Math.abs(a[1] - b[1]) < 0.1;
    const s = straight && L < 9 ? 0 : Math.min(1.6, L * 0.08);
    ox = (-(b[1] - a[1]) / L) * s;
    oy = ((b[0] - a[0]) / L) * s;
    if (oy < 0) { ox = -ox; oy = -oy; }
  }
  const cx = mx + ox * 1.33, cy = my + oy * 1.33;
  const f = 0.45;
  return [a, [a[0] + (cx - a[0]) * (1 - f * 0.35), a[1] + (cy - a[1]) * (1 - f * 0.35)],
    [b[0] + (cx - b[0]) * (1 - f * 0.35), b[1] + (cy - b[1]) * (1 - f * 0.35)], b];
}
export function bez(c, t) {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
  return [a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]];
}
