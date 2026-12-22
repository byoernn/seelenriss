// Talentbaum: 3 Pfade pro Charakter, je 10 Stufen, Gabelungen auf Stufe 4 und 8.
// Jedes Level ab 2 gibt 1 Talentpunkt. Nach verlorenen Leveln ruhen die zuletzt gelernten Talente.

import T from '../content/talente.json' with { type: 'json' };

export const PATHS = T.paths;

export function points(ch) {
  return ch.level - 1;
}

/** Gelernte Stufen eines Pfads (Anzahl). */
export function progress(ch, path) {
  return ch.talents.filter((t) => t.path === path).length;
}

/** Kann der Charakter die nächste Stufe dieses Pfads lernen? */
export function canLearn(ch, path) {
  if (!ch.paths.includes(path)) return false;
  if (ch.talents.length >= points(ch)) return false;
  return progress(ch, path) < PATHS[path].length;
}

/** Lernt die nächste Stufe. choice: 0 oder 1 an Gabelungen. */
export function learn(ch, path, choice = 0) {
  if (!canLearn(ch, path)) return false;
  const step = progress(ch, path);
  const opts = PATHS[path][step];
  ch.talents.push({ path, step, choice: Math.min(choice, opts.length - 1) });
  return true;
}

/** Wirksame Talente: die ersten (Level − 1) in Reihenfolge des Lernens. */
export function activeTalents(ch) {
  return ch.talents.slice(0, Math.max(0, points(ch)));
}

export function dormantCount(ch) {
  return Math.max(0, ch.talents.length - points(ch));
}

/** Summe der Werte aller wirksamen Talente. */
export function talentStats(ch) {
  const out = {};
  for (const t of activeTalents(ch)) {
    const eff = PATHS[t.path][t.step][t.choice];
    for (const [k, v] of Object.entries(eff)) out[k] = (out[k] || 0) + v;
  }
  return out;
}

/** Alle Talente zurücksetzen (in der Gilde, kostet Gold). */
export function resetTalents(ch, cost) {
  if (ch.gold < cost) return false;
  ch.gold -= cost;
  ch.talents = [];
  return true;
}
