// Boden-Arten der Kachelkarten. Die Nummern sind die Tile-IDs (gid) im Tiled-Format.
export const T = 16; // Kachelgröße in Pixel
export const GRAS = 1, ERDE = 2, PFLASTER = 3, WASSER = 4, DIELEN = 5, WAND = 6, MAUER = 7, RISSBODEN = 8, RISSWAND = 9, WALDBODEN = 10, WALDWAND = 11;
/** Boden-Arten, auf denen man nicht laufen kann. */
export const SOLID = new Set([WASSER, WAND, MAUER, RISSWAND, WALDWAND]);
/** Boden-Arten, die als Wand mit Krone und Fläche gezeichnet werden. */
export const WALLS = new Set([WAND, MAUER, RISSWAND]);
