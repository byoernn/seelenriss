// Aussehen eines Wesens aus seinem Startwert.
// M1 kennt nur die Körperform Springer. Weitere Bausteine kommen mit M2.

import { createRng, range } from '../sim/rng.js';

/**
 * Teile eines Wesens für die Darstellung. Alle Werte sind Ganzzahlen,
 * damit dasselbe Wesen auf jedem Gerät gleich aussieht.
 */
export function creatureLook(seed) {
  const rng = createRng(seed);
  return {
    body: range(rng, 70, 100),        // Rumpfbreite in Prozent
    height: range(rng, 80, 120),      // Rumpfhöhe in Prozent
    legs: range(rng, 2, 4) * 2,       // Beinpaare mal 2
    legLen: range(rng, 30, 55),
    eyes: range(rng, 1, 3),
    spikes: range(rng, 0, 5),
    hue: range(rng, -12, 12),         // kleine Farbabweichung zum Element
  };
}
