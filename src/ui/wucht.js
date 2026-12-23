// Wucht im Kampf: kurze Trefferpause, Bildschirmwackeln und Vibration. Alles liegt außerhalb der Simulation.
/** Je Ereignis: Pause in s, Wackeln in Pixeln und s, Vibration in ms. */
const WUCHT = {
  treffer: [0.045, 1, 0.08, 0], schaden: [0.07, 2, 0.16, 25], zone_schaden: [0, 1, 0.08, 10], erschoepft: [0.08, 2, 0.12, 15],
  zerschlagen: [0.09, 3, 0.18, 30], gebannt: [0.06, 1, 0.12, [15, 30, 25]], boss: [0.25, 4, 0.5, [40, 40, 80]], niederlage: [0.3, 4, 0.5, [60, 50, 120]], ausweichen: [0, 0, 0, 8],
};
const z = { pause: 0, t: 0, n: 1, a: 0 };
/** wackeln und vibration: Einstellungen des Geräts. */
export function wucht(name, { wackeln = true, vibration = true } = {}) {
  const w = WUCHT[name]; if (!w) return;
  z.pause = Math.max(z.pause, w[0]);
  if (wackeln && w[1] && w[1] >= z.a * (z.t / z.n)) { z.a = w[1]; z.t = z.n = w[2]; }
  if (vibration && w[3]) { try { navigator.vibrate?.(w[3]); } catch { /* Gerät kann nicht vibrieren */ } }
}
/** Verbraucht die Trefferpause. Gibt die Zeit zurück, die für die Simulation bleibt. */
export function pausiert(dt) { const n = Math.min(z.pause, dt); z.pause -= n; return dt - n; }
/** Versatz der Kamera in ganzen Pixeln. */
export function beben(dt, zeit) {
  if (z.t <= 0) return null;
  z.t -= dt; const k = z.a * Math.max(0, z.t / z.n);
  return { x: Math.round(Math.sin(zeit * 71) * k), y: Math.round(Math.cos(zeit * 97) * k * 0.7) };
}
export const wuchtStand = () => ({ ...z });
export function wuchtAus() { z.pause = 0; z.t = 0; }
