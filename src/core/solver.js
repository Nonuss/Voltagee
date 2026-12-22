// Lineares Gleichungssystem und Halbleiterkennlinien

// Gauß mit Spaltenpivotsuche, A zeilenweise in Float64Array, Lösung in b
export function solveLinear(n, A, b) {
  for (let k = 0; k < n; k++) {
    let p = k, max = Math.abs(A[k * n + k]);
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(A[i * n + k]);
      if (v > max) { max = v; p = i; }
    }
    if (max < 1e-18) return false;
    if (p !== k) {
      for (let j = k; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; }
      const t = b[k]; b[k] = b[p]; b[p] = t;
    }
    const piv = A[k * n + k];
    for (let i = k + 1; i < n; i++) {
      const f = A[i * n + k] / piv;
      if (f === 0) continue;
      for (let j = k + 1; j < n; j++) A[i * n + j] -= f * A[k * n + j];
      b[i] -= f * b[k];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i * n + j] * b[j];
    b[i] = s / A[i * n + i];
  }
  return true;
}

export const VT = 0.025852; // Temperaturspannung bei 300 K

// W(e^x), Lambertsche W-Funktion ohne Überlauf
export function wExp(x) {
  if (x < -30) return Math.exp(x);
  let w = x > 1 ? x - Math.log(x) : Math.exp(x) / (1 + Math.exp(x));
  if (w <= 0) w = 1e-12;
  for (let i = 0; i < 30; i++) {
    // löse w + ln w = x
    const f = w + Math.log(w) - x;
    const d = f / (1 + 1 / w);
    let nw = w - d;
    if (nw <= 0) nw = w / 4;
    if (Math.abs(nw - w) <= 1e-14 * Math.max(nw, 1e-30)) { w = nw; break; }
    w = nw;
  }
  return w;
}

// Diode mit Bahnwiderstand: liefert [Strom, Leitwert] bei Klemmenspannung v
export function diodeIV(v, is, nvt, rs) {
  const x = Math.log((is * rs) / nvt) + (v + is * rs) / nvt;
  const w = wExp(x);
  return [(nvt / rs) * w - is, w / (rs * (1 + w))];
}
// Sättigungsstrom so wählen, dass bei Strom i genau vf anliegt
export const satCurrent = (vf, i, nvt, rs) => i / (Math.exp((vf - i * rs) / nvt) - 1);

export function pnjlim(vn, vo, vt, vc) {
  if (vn > vc && Math.abs(vn - vo) > 2 * vt) {
    if (vo > 0) {
      const a = 1 + (vn - vo) / vt;
      return a > 0 ? vo + vt * Math.log(a) : vc;
    }
    return vt * Math.log(vn / vt);
  }
  return vn;
}
