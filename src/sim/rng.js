// Zufall für Simulation und Erzeugung: sfc32 mit 32-Bit-Ganzzahlen.
// Der Zustand ist ein Array aus 4 Zahlen und gehört zum Spielzustand.
// So lässt sich jeder Zustand speichern und genau fortsetzen.

/** 32-Bit-Hash einer Zeichenkette (FNV-1a). */
export function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Mischt zwei 32-Bit-Zahlen zu einer neuen. Für abgeleitete Startwerte. */
export function mix(a, b) {
  let h = Math.imul((a ^ 0x9e3779b9) >>> 0, 0x85ebca6b) ^ b;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Neuer Zustand eines Zufallsstroms aus einem Startwert. */
export function createRng(seed) {
  const s = [0x9e3779b9, 0x243f6a88, 0xb7e15162, seed >>> 0];
  for (let i = 0; i < 12; i++) next(s);
  return s;
}

/** Nächste Zahl 0 bis 2^32-1. Verändert den Zustand. */
export function next(s) {
  let [a, b, c, d] = s;
  const t = (((a + b) >>> 0) + d) >>> 0;
  d = (d + 1) >>> 0;
  a = b ^ (b >>> 9);
  b = (c + (c << 3)) >>> 0;
  c = ((c << 21) | (c >>> 11)) >>> 0;
  c = (c + t) >>> 0;
  s[0] = a >>> 0;
  s[1] = b;
  s[2] = c;
  s[3] = d;
  return t;
}

/** Ganzzahl im Bereich [lo, hi]. */
export function range(s, lo, hi) {
  return lo + (next(s) % (hi - lo + 1));
}

/** true mit Wahrscheinlichkeit pct Prozent. */
export function chance(s, pct) {
  return next(s) % 100 < pct;
}
