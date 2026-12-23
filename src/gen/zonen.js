// Gefahrenzonen einer Riss-Ebene: schädlicher Boden, Giftnebel oder Atemnot (docs/spiel.md, Kapitel 8).
// Eigener Zufallsstrom: Karte und Wesen eines Startwerts ändern sich durch die Zonen nicht.
import { rng } from '../sim/rng.js';
import { T } from '../world/tiles.js';
import { free } from '../world/world.js';

const inZone = (z, x, y, rand = 0) => ((x - z.x) / (z.r + rand)) ** 2 + ((y - z.y) / (z.r * 0.7 + rand)) ** 2 < 1;
const mitte = (i, w) => [(i % w) * T + 8, Math.floor(i / w) * T + 11];

/** Alle Kacheln, die man vom Start aus erreicht. zu(x, y): gesperrter Punkt. */
function erreichbar(map, zu) {
  const { w, h } = map, da = new Uint8Array(w * h), q = [Math.floor((map.start.y - 3) / T) * w + Math.floor(map.start.x / T)];
  da[q[0]] = 1;
  for (let k = 0; k < q.length; k++) {
    const cx = q[k] % w, cy = Math.floor(q[k] / w);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, j = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || da[j]) continue;
      const [x, y] = mitte(j, w);
      if (!free(map, x, y) || zu(x, y)) continue;
      da[j] = 1; q.push(j);
    }
  }
  return da;
}

/** Zonen in Kammern und Lichtungen. Man kann jede Zone umgehen. art: 'boden', 'nebel' oder 'atem'. */
export function createZonen(seed, map, d, art, ebene, rund) {
  const r = rng(seed), out = [], chance = Math.min(0.75, 0.4 + ebene * 0.03);
  const herz = map.objects.find((o) => o.type === 'herz'), voll = erreichbar(map, () => false);
  d.order.forEach((room, i) => {
    if (i === 0 || room === d.core || !r.chance(chance)) return;
    for (let versuch = 0; versuch < 12; versuch++) {
      const radius = 22 + r.int(15);
      const u = r.next() * 2 - 1, v = r.next() * 2 - 1;
      const z = rund
        ? { art, r: radius, x: Math.round((room.cx + u * room.rad * 0.6) * T + 8), y: Math.round((room.cy + v * room.rad * 0.55) * T + 10) }
        : { art, r: radius, x: Math.round((room.x + room.w / 2 + u * room.w * 0.3) * T), y: Math.round((room.y + room.h / 2 + v * room.h * 0.25) * T) };
      if (!free(map, z.x, z.y) || inZone(z, map.start.x, map.start.y, 48) || inZone(z, herz.x, herz.y, 48)) continue;
      if (out.some((o) => Math.sqrt((o.x - z.x) ** 2 + (o.y - z.y) ** 2) < o.r + z.r + 24)) continue;
      const alle = [...out, z], zu = (x, y) => alle.some((o) => inZone(o, x, y, 4)), rest = erreichbar(map, zu);
      let verloren = 0;
      for (let k = 0; k < voll.length; k++) if (voll[k] && !rest[k] && !zu(...mitte(k, map.w))) verloren++;
      if (verloren > 3) continue; // Die Zone versperrt einen Weg.
      out.push(z);
      break;
    }
  });
  return out;
}
