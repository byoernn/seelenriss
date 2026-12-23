// Stand eines laufenden Abstiegs: aus einem Lauf wird ein JSON-Wert und umgekehrt.
// Die Karte steht nicht darin, sie entsteht aus dem Startwert neu. Geschosse und Effekte verfallen.
import { rng } from './rng.js';
import { free } from '../world/world.js';

export const LAUF_FORMAT = 1;

/** Kurze Prüfsumme der Kacheln. Ändert sich der Erzeuger, passt der alte Stand nicht mehr zur Karte. */
export function kartenSumme(map) {
  let h = map.w * 31 + map.h;
  for (let i = 0; i < map.tiles.length; i++) h = (Math.imul(h, 31) + map.tiles[i]) | 0;
  return h;
}

export function laufSichern(run) {
  return JSON.parse(JSON.stringify({
    v: LAUF_FORMAT, karte: kartenSumme(run.map), tick: run.tick, zufall: run.r.stand(),
    p: { ...run.p, dodge: null, leap: null, bann: null, swing: 0, shot: 0 },
    mobs: run.mobs, beute: run.beute, bilanz: run.bilanz, begleiter: run.begleiter || null,
  }));
}

/** Setzt den gesicherten Stand in einen neuen Lauf derselben Ebene. Gibt false zurück, wenn er nicht passt. */
export function laufLaden(run, s) {
  if (!s || s.v !== LAUF_FORMAT || s.karte !== kartenSumme(run.map) || !Array.isArray(s.mobs)) return false;
  const c = JSON.parse(JSON.stringify(s));
  run.tick = c.tick; run.r = rng(run.seed, c.zufall);
  Object.assign(run.p, c.p); run.mobs = c.mobs; run.beute = c.beute;
  if (c.bilanz) run.bilanz = c.bilanz;
  if (c.begleiter) run.begleiter = c.begleiter;
  if (!free(run.map, run.p.x, run.p.y)) { run.p.x = run.map.start.x; run.p.y = run.map.start.y; }
  return true;
}
