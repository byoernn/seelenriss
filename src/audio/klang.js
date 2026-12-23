// Musik und Töne mit der Web Audio API. Die Stücke sind Notendaten im Spiel, keine Audiodateien.
// Der Ton startet erst nach der ersten Berührung (Regel der Browser). Musik und Ton sind getrennt regelbar.

const N = (s) => { // 'C4' → MIDI-Nummer
  const m = /^([A-G])(#|b)?(\d)$/.exec(s);
  return 12 * (Number(m[3]) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
};
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
/** Takt als Text: 8 Achtel, '.' = Pause. */
const takt = (s) => s.trim().split(/\s+/).map((x) => (x === '.' ? null : N(x)));
const akk = (s) => s.split(' ').map(N);

/** Eigene Stücke. Jedes Stück: Tempo, Takte der Melodie, Akkord je Takt, Klangfarben. */
export const STUECKE = {
  stadt: {
    bpm: 88, mel: 'triangle', lp: 2400, vol: 0.9,
    takte: [
      'F#5 . A5 . F#5 E5 D5 .', 'D5 . F#5 . B4 . . .', 'B4 . D5 E5 F#5 . E5 D5', 'C#5 . E5 . A4 . . .',
      'A5 . F#5 . D5 E5 F#5 .', 'F#5 E5 D5 . B4 . D5 .', 'E5 . D5 B4 G4 . B4 .', 'A4 . C#5 E5 D5 . . .',
    ],
    akkorde: ['D3 F#3 A3', 'B2 D3 F#3', 'G2 B2 D3', 'A2 C#3 E3', 'D3 F#3 A3', 'B2 D3 F#3', 'G2 B2 D3', 'A2 C#3 E3'],
  },
  umland: {
    bpm: 96, mel: 'square', lp: 1800, vol: 0.7,
    takte: [
      'D5 . G5 . B5 . A5 G5', 'E5 . G5 . C5 . . .', 'B4 . D5 . G5 . F#5 G5', 'A5 . F#5 . D5 . . .',
      'G5 . D5 . B4 . D5 .', 'E5 G5 E5 . C5 . E5 .', 'D5 . B4 . G4 . B4 D5', 'A4 . C5 . B4 . . .',
    ],
    akkorde: ['G2 B2 D3', 'C3 E3 G3', 'G2 B2 D3', 'D3 F#3 A3', 'G2 B2 D3', 'C3 E3 G3', 'G2 B2 D3', 'D3 F#3 A3'],
  },
  gilde: {
    bpm: 70, mel: 'triangle', lp: 1500, vol: 0.85, tropfen: true,
    takte: ['A4 . . C5 B4 . A4 .', '. . F4 . A4 . C5 .', 'B4 . . D5 C5 . B4 .', 'G4 . . . E4 . . .', 'A4 . . . E5 . D5 C5', 'A4 . . . F4 . . .', 'G4 . B4 . D5 . C5 B4', 'E4 . . . . . . .'],
    akkorde: ['A2 E3 A3', 'F2 C3 F3', 'G2 D3 G3', 'E2 B2 E3', 'A2 E3 A3', 'F2 C3 F3', 'G2 D3 G3', 'E2 B2 E3'],
  },
  wald: {
    bpm: 64, mel: 'sine', lp: 1300, vol: 1, schweben: true,
    takte: ['E5 . . G5 . . B4 .', '. . E5 . D5 . . .', 'F#5 . . A5 . G5 . F#5', 'E5 . . . . . B4 .', 'G5 . . . E5 . . D5', 'B4 . . . . . A4 .', 'D5 . E5 . G5 . . F#5', 'E5 . . . . . . .'],
    akkorde: ['E2 B2 E3', 'C3 G3 C4', 'D3 A3 D4', 'E2 B2 E3', 'E2 B2 E3', 'G2 D3 G3', 'D3 A3 D4', 'B2 F#3 B3'],
  },
  // Graufenn: dorisch auf D, ruhig, wie Nebel über Wasser
  fenn: {
    bpm: 76, mel: 'triangle', lp: 1600, vol: 0.85,
    takte: ['D5 . . F5 E5 . D5 .', 'C5 . A4 . . . G4 .', 'A4 . C5 . D5 . E5 F5', 'E5 . . . C5 . . .', 'D5 . A5 . G5 . F5 E5', 'D5 . C5 . A4 . . .', 'G4 . A4 . C5 . B4 G4', 'A4 . . . . . . .'],
    akkorde: ['D2 A2 D3', 'C2 G2 C3', 'F2 C3 F3', 'A2 E3 A3', 'D2 A2 D3', 'G2 D3 G3', 'C3 G3 C4', 'A2 E3 A3'],
  },
  // Moorriss: langsam, viel Pause, Blasen aus der Tiefe
  moor: {
    bpm: 58, mel: 'sine', lp: 1100, vol: 1, schweben: true, blasen: true,
    takte: ['G4 . . . Eb5 . . D5', '. . C5 . . . . .', 'Bb4 . . C5 . . G4 .', '. . . . . . . .', 'Ab4 . . . C5 . Eb5 .', 'D5 . . . . . Bb4 .', 'C5 . . Bb4 . G4 . .', 'G4 . . . . . . .'],
    akkorde: ['C2 G2 C3', 'Ab2 Eb3 Ab3', 'Bb2 F3 Bb3', 'C2 G2 C3', 'F2 C3 F3', 'G2 D3 G3', 'Ab2 Eb3 Ab3', 'G2 D3 G3'],
  },
  // Grund: phrygisch auf A, tief, mit Herzschlag
  grund: {
    bpm: 54, mel: 'triangle', lp: 1000, vol: 0.95, schweben: true, puls: true,
    takte: ['A4 . . . Bb4 . A4 .', 'E5 . . . . . D5 .', 'C5 . . D5 . . Bb4 .', 'A4 . . . . . . .', 'F5 . . E5 . . D5 .', 'E5 . . . Bb4 . . .', 'C5 . D5 . E5 . F5 .', 'E5 . . . . . . .'],
    akkorde: ['A1 E2 A2', 'Bb1 F2 Bb2', 'F2 C3 F3', 'A1 E2 A2', 'D2 A2 D3', 'Bb1 F2 Bb2', 'C2 G2 C3', 'E2 B2 E3'],
  },
};
for (const s of Object.values(STUECKE)) { s.noten = s.takte.map(takt); s.akk = s.akkorde.map(akk); }

let ctx = null, master = null, musikBus = null, tonBus = null, timer = null;
let stueck = null, aktuell = null, schritt = 0, naechste = 0, gainNow = null;
const pegel = { musik: 1, ton: 1 };
const STUFEN = { aus: 0, leise: 0.5, laut: 1 };

function start() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  musikBus = ctx.createGain(); musikBus.connect(master);
  tonBus = ctx.createGain(); tonBus.connect(master);
  setzePegel(pegel.musik, pegel.ton);
  timer = setInterval(plane, 60);
  if (stueck) wechsle(stueck, true);
}

/** Startet den Ton nach der ersten Berührung. */
export function initKlang() {
  const go = () => { start(); };
  for (const e of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(e, go, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
}

/** Lautstärke: 'aus', 'leise' oder 'laut'. */
export function setzePegel(musik, ton) {
  pegel.musik = typeof musik === 'string' ? STUFEN[musik] ?? 1 : musik;
  pegel.ton = typeof ton === 'string' ? STUFEN[ton] ?? 1 : ton;
  if (!ctx) return;
  musikBus.gain.setTargetAtTime(pegel.musik * 0.55, ctx.currentTime, 0.1);
  tonBus.gain.setTargetAtTime(pegel.ton * 0.8, ctx.currentTime, 0.05);
}

/** Wechselt das Stück mit kurzer Blende. name: ein Schlüssel aus STUECKE oder null. */
export function wechsle(name, sofort = false) {
  if (name === aktuell && !sofort) return;
  stueck = name;
  if (!ctx) return;
  aktuell = name;
  if (gainNow) { const g = gainNow; g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => g.disconnect(), 2500); }
  gainNow = null;
  if (!name) return;
  gainNow = ctx.createGain(); gainNow.gain.value = 0; gainNow.connect(musikBus);
  gainNow.gain.setTargetAtTime(STUECKE[name].vol, ctx.currentTime + 0.3, 0.6);
  schritt = 0; naechste = ctx.currentTime + 0.35;
}

function ton(ziel, typ, f, t0, dauer, vol, { a = 0.01, lp = 0, detune = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = typ; o.frequency.value = f; o.detune.value = detune;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + dauer);
  let n = o;
  if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
  n.connect(g); g.connect(ziel);
  o.start(t0); o.stop(t0 + dauer + 0.05);
}

/** Plant die Noten der nächsten 0,25 s voraus. */
function plane() {
  if (!ctx || !aktuell || !gainNow || ctx.state !== 'running') return;
  const S = STUECKE[aktuell], achtel = 60 / S.bpm / 2;
  while (naechste < ctx.currentTime + 0.25) {
    const takte = S.noten.length, ti = Math.floor(schritt / 8) % takte, k = schritt % 8;
    const n = S.noten[ti][k];
    if (n) {
      let len = 1; while (k + len < 8 && S.noten[ti][k + len] === null && len < 3) len++;
      ton(gainNow, S.mel, hz(n), naechste, achtel * len * 1.6, 0.16, { lp: S.lp, a: S.mel === 'sine' ? 0.05 : 0.01 });
      if (S.schweben) ton(gainNow, 'sine', hz(n + 12), naechste + 0.02, achtel * len * 2, 0.03, { a: 0.1, detune: 7 });
    }
    const A = S.akk[ti];
    if (k === 0) { // Fläche: Akkord, weich
      for (const a of A) ton(gainNow, 'sine', hz(a + 12), naechste, achtel * 8.5, 0.045, { a: 0.4, detune: (a % 3) * 3 });
      ton(gainNow, 'triangle', hz(A[0]), naechste, achtel * 3.5, 0.2, { a: 0.02 });
    }
    if (k === 4) ton(gainNow, 'triangle', hz(A[0] + (S.bpm > 80 ? 7 : 0)), naechste, achtel * 3.5, 0.16, { a: 0.02 });
    if (S.tropfen && k === 6 && (schritt >> 3) % 3 === 1) ton(gainNow, 'sine', hz(N('E6') + (schritt % 5)), naechste, 0.5, 0.05, { a: 0.003 });
    if (S.blasen && k % 2 === 1 && (schritt * 7) % 11 === 3) { // zwei kurze, tiefe Töne wie aufsteigende Blasen
      const b = N('C4') + ((schritt * 5) % 7);
      ton(gainNow, 'sine', hz(b), naechste, 0.12, 0.05, { a: 0.004 }); ton(gainNow, 'sine', hz(b + 5), naechste + 0.09, 0.1, 0.04, { a: 0.004 });
    }
    if (S.puls && (k === 0 || k === 1)) ton(gainNow, 'sine', hz(A[0]), naechste, k === 0 ? 0.4 : 0.3, k === 0 ? 0.2 : 0.12, { a: 0.008, lp: 300 }); // Herzschlag
    naechste += achtel; schritt++;
  }
}

/** Ein Ton, der von f0 nach f1 gleitet. */
function gleiten(typ, f0, f1, dauer, vol) {
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = typ; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dauer);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dauer);
  o.connect(g); g.connect(tonBus); o.start(t); o.stop(t + dauer + 0.05);
}
/** Kurze Töne für Ereignisse. */
const TOENE = {
  schlag: () => { const t = ctx.currentTime; ton(tonBus, 'square', 220, t, 0.08, 0.08, { lp: 900 }); ton(tonBus, 'triangle', 110, t, 0.1, 0.12); },
  treffer: () => { const t = ctx.currentTime; ton(tonBus, 'square', 330, t, 0.06, 0.1, { lp: 1600 }); ton(tonBus, 'triangle', 90, t, 0.12, 0.18); },
  schaden: () => { const t = ctx.currentTime; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.2); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; o.connect(f); f.connect(g); g.connect(tonBus); o.start(t); o.stop(t + 0.25); },
  kristall: () => { const t = ctx.currentTime; [76, 83, 88].forEach((n, i) => ton(tonBus, 'triangle', hz(n), t + i * 0.04, 0.25, 0.07)); },
  gebannt: () => { const t = ctx.currentTime; [64, 67, 71, 76, 79].forEach((n, i) => ton(tonBus, 'sine', hz(n), t + i * 0.07, 0.5, 0.1, { a: 0.01 })); },
  fehl: () => { const t = ctx.currentTime; [71, 67, 62].forEach((n, i) => ton(tonBus, 'triangle', hz(n), t + i * 0.06, 0.18, 0.07, { lp: 1400 })); },
  level: () => { const t = ctx.currentTime; [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => ton(tonBus, 'triangle', hz(n), t + i * 0.06, 0.4, 0.09)); },
  kraut: () => { const t = ctx.currentTime; ton(tonBus, 'sine', hz(84), t, 0.25, 0.08); ton(tonBus, 'sine', hz(91), t + 0.06, 0.3, 0.06); },
  ausweichen: () => gleiten('triangle', 520, 1300, 0.14, 0.07),
  erschoepft: () => { const t = ctx.currentTime; gleiten('triangle', 660, 220, 0.35, 0.1); ton(tonBus, 'sine', hz(88), t + 0.12, 0.6, 0.08, { a: 0.01 }); ton(tonBus, 'sine', hz(95), t + 0.2, 0.6, 0.05, { a: 0.01 }); },
  niederlage: () => { const t = ctx.currentTime; [64, 60, 57, 52, 45].forEach((n, i) => ton(tonBus, 'triangle', hz(n), t + i * 0.16, 0.7, 0.12, { lp: 1200 })); gleiten('sawtooth', 160, 40, 1.1, 0.08); },
  boss: () => { const t = ctx.currentTime; for (const [n, d] of [[33, 0], [40, 0], [34, 0.35], [41, 0.35]]) ton(tonBus, 'sawtooth', hz(n), t + d, 0.8, 0.12, { lp: 700, a: 0.03 }); },
  tuer: () => { const t = ctx.currentTime; ton(tonBus, 'triangle', 140, t, 0.12, 0.1, { lp: 600 }); },
  riss: () => { const t = ctx.currentTime; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(660, t + 0.5); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.2); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); o.connect(g); g.connect(tonBus); o.start(t); o.stop(t + 0.75); },
};
export function spiele(name) {
  if (!ctx || ctx.state !== 'running' || !pegel.ton || !TOENE[name]) return;
  TOENE[name]();
}
