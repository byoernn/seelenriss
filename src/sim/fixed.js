// Festkomma-Rechnung für die Simulation.
// Eine Kachel hat FP Einheiten. Alle Werte sind Ganzzahlen.
// Division immer mit Math.trunc, damit jedes Gerät gleich rechnet.

export const FP = 256;
export const TICK_HZ = 30;

/** Ganzzahlige Quadratwurzel (abgerundet), nur für n >= 0. */
export function isqrt(n) {
  if (n < 2) return n;
  let x = n;
  let y = Math.trunc((x + 1) / 2);
  while (y < x) {
    x = y;
    y = Math.trunc((x + Math.trunc(n / x)) / 2);
  }
  return x;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Ganzzahlige Division, Richtung null. */
export function div(a, b) {
  return Math.trunc(a / b);
}

/** Länge eines Vektors in Festkomma. */
export function len(dx, dy) {
  return isqrt(dx * dx + dy * dy);
}

/** Vektor auf Länge FP bringen. Liefert [0, 0] für den Nullvektor. */
export function norm(dx, dy) {
  const l = len(dx, dy);
  if (l === 0) return [0, 0];
  return [div(dx * FP, l), div(dy * FP, l)];
}

/** Sekunden in Ticks. Nimmt Zehntelsekunden, damit kein Gleitkomma nötig ist. */
export function ticks(tenths) {
  return div(tenths * TICK_HZ, 10);
}
