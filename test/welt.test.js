import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadMap, free, move, doorAt, talkAt, doorExit } from '../src/world/world.js';
import { T, SOLID } from '../src/world/tiles.js';

const read = (n) => loadMap(JSON.parse(readFileSync(new URL(`../src/content/karten/${n}.json`, import.meta.url))));
const town = read('hollerfurt'), inn = read('herberge'), guild = read('gildenhaus'), shop = read('schleiferei'), smith = read('schmiede'), arch = read('archiv');

/** Erreichbare Fuß-Positionen im 4-Pixel-Raster ab Start. */
function reach(map, from) {
  const S = 4, seen = new Set(), q = [[Math.round(from.x / S), Math.round(from.y / S)]];
  seen.add(q[0].join());
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = [x + dx, y + dy];
      if (seen.has(k.join()) || !free(map, k[0] * S, k[1] * S)) continue;
      seen.add(k.join()); q.push(k);
    }
  }
  return (x, y) => seen.has([Math.round(x / S), Math.round(y / S)].join());
}

test('Karten sind gültiges Tiled-Format', () => {
  for (const n of ['hollerfurt', 'herberge']) {
    const j = JSON.parse(readFileSync(new URL(`../src/content/karten/${n}.json`, import.meta.url)));
    assert.equal(j.orientation, 'orthogonal'); assert.equal(j.tilewidth, T);
    assert.equal(j.layers[0].data.length, j.width * j.height);
  }
});

test('Startpunkte sind frei', () => {
  assert.ok(free(town, town.start.x, town.start.y));
  assert.ok(free(inn, inn.start.x, inn.start.y));
});

test('Herberge ist vom Start aus erreichbar, und man kommt wieder hinaus', () => {
  const ok = reach(town, town.start), door = town.doors.find((d) => d.ziel === 'herberge');
  assert.ok(ok(door.x + door.w / 2, door.y + 10), 'Tür der Herberge erreichbar');
  assert.ok(doorAt(town, { x: door.x + door.w / 2, y: door.y + 9 }, -1), 'Tür löst vom freien Platz aus');
  const back = doorExit(town, 'herberge');
  assert.ok(free(town, back.x, back.y), 'Platz vor der Tür frei');
  const okIn = reach(inn, inn.start), exit = inn.doors[0];
  assert.ok(okIn(exit.x + exit.w / 2, exit.y), 'Ausgang erreichbar');
});

test('Alle Personen sind ansprechbar', () => {
  for (const m of [town, inn, guild, shop, smith, arch]) {
    const ok = reach(m, m.start);
    for (const tk of m.talk) {
      let found = false;
      for (let y = tk.y; y < tk.y + tk.h && !found; y += 2) for (let x = tk.x; x < tk.x + tk.w && !found; x += 2) if (ok(x, y) && talkAt(m, { x, y })) found = true;
      assert.ok(found, `${m.name}: ${tk.text}`);
    }
  }
});

test('Wasser blockiert, die Brücke trägt', () => {
  const wx = [...town.tiles.keys()].find((i) => town.tiles[i] === 4 && Math.floor(i / town.w) === 25);
  assert.equal(free(town, (wx % town.w) * T + 8, 25 * T + 10), false);
  const b = town.walk[0];
  assert.ok(free(town, b.x + b.w / 2, b.y + b.h / 2));
  const ok = reach(town, town.start);
  assert.ok(ok(b.x + b.w - 10, b.y + b.h / 2), 'andere Flussseite erreichbar');
});

test('Bewegung gleitet an Wänden und geht nie in Hindernisse', () => {
  const who = { ...town.start };
  for (let i = 0; i < 3000; i++) {
    const a = (i * 0.37) % (Math.PI * 2);
    move(town, who, Math.cos(a) * 2, Math.sin(a) * 2);
    assert.ok(free(town, who.x, who.y));
  }
  const w = { x: 200, y: 120 };
  const inn2 = inn; const p = { x: 100, y: 60 }; // unter dem Regal an der Wand
  move(inn2, p, 2, -3);
  assert.ok(free(inn2, p.x, p.y));
  assert.ok(w);
});

test('Tür löst nur in Laufrichtung aus', () => {
  const d = town.doors.find((x) => x.ziel === 'herberge');
  const who = { x: d.x + d.w / 2, y: d.y + 3 };
  assert.ok(doorAt(town, who, -1));
  assert.equal(doorAt(town, who, 1), null);
});

test('Boden-Arten mit Kollision sind Wasser, Wand, Mauer, Risswand und Waldwand', () => {
  assert.deepEqual([...SOLID].sort(), [11, 4, 6, 7, 9]);
});

test('Alle Häuser mit Ziel: Tür erreichbar, Ausgang erreichbar, Kellertreppe erreichbar', () => {
  const ok = reach(town, town.start);
  for (const [name, m] of [['gildenhaus', guild], ['schleiferei', shop], ['schmiede', smith], ['archiv', arch], ['herberge', inn]]) {
    const door = town.doors.find((d) => d.ziel === name);
    assert.ok(door && ok(door.x + door.w / 2, door.y + 10), `Tür ${name}`);
    const okIn = reach(m, m.start), exit = m.doors[0];
    assert.ok(okIn(exit.x + exit.w / 2, exit.y), `Ausgang ${name}`);
  }
  const st = guild.rifts[0], okG = reach(guild, guild.start);
  assert.ok(okG(st.x + st.w / 2, st.y + st.h + 8), 'Kellertreppe erreichbar');
});
