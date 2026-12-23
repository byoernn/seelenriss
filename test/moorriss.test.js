import test from 'node:test';
import assert from 'node:assert/strict';
import { createRift, stufeMoor, MOORBOSSE } from '../src/gen/rift.js';
import { free } from '../src/world/world.js';

/** Alle Punkte, die man vom Start aus zu Fuß erreicht (Raster 4 px). */
function erreichbar(map) {
  const S = 4, seen = new Set(), key = (x, y) => `${Math.round(x / S)},${Math.round(y / S)}`, q = [[map.start.x, map.start.y]];
  seen.add(key(map.start.x, map.start.y));
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (seen.has(k) || !free(map, nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return (x, y) => { for (let j = -12; j <= 12; j += S) for (let i = -12; i <= 12; i += S) if (seen.has(key(x + i, y + j))) return true; return false; };
}

test('Moorriss: Stufe 40 bis 65, Bosse auf Ebene 5, 10 und 15', () => {
  assert.equal(stufeMoor(1), 40); assert.equal(stufeMoor(15), 65);
  for (const e of [5, 10, 15]) {
    const { spawns } = createRift(500 + e, 'moor', 1, e);
    const b = spawns.find((s) => s.c.boss);
    assert.equal(b.c.name, MOORBOSSE[e].name);
  }
});

test('Moorriss: Inseln, Wesen, Herz und Ausgang sind über Stege erreichbar', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const ebene = 1 + (seed % 15);
    const { map, spawns } = createRift(seed * 7919, 'moor', 1, ebene);
    assert.equal(map.biom, 'moor');
    assert.ok(map.objects.some((o) => o.type === 'steg'), `seed ${seed}: kein Steg`);
    const ok = erreichbar(map);
    for (const o of map.dungeon.rooms) assert.ok(ok(o.cx * 16 + 8, o.cy * 16 + 10), `seed ${seed}: Insel ${o.index} nicht erreichbar`);
    for (const s of spawns) assert.ok(ok(s.x, s.y), `seed ${seed}: Wesen bei ${s.x},${s.y}`);
    const herz = map.objects.find((o) => o.type === 'herz');
    assert.ok(ok(herz.x, herz.y + 14), `seed ${seed}: Herz`);
    for (const s of spawns) assert.ok(['glas', 'schlick', 'irrlicht', 'schuppe'].includes(s.c.huelle));
  }
});

test('Moorriss: Glas, Schlick, Abtauchen, Geschosse über Wasser, Bannkristall V', async () => {
  const { createRun, step, bannGrade } = await import('../src/sim/combat.js');
  const { newCharacter } = await import('../src/game/soul.js');
  const { WASSER, T } = await import('../src/world/tiles.js');
  const W = (await import('../src/content/wesen.json', { with: { type: 'json' } })).default;
  // Bannkristall V bannt bis Stufe 70
  assert.equal(bannGrade({ bannkristalle4: 1, bannkristalle5: 1 }, 40), 4);
  assert.equal(bannGrade({ bannkristalle4: 1, bannkristalle5: 1 }, 67), 5);
  assert.equal(bannGrade({ bannkristalle5: 1 }, 71), 0);
  assert.equal(W.xp.length - 1, 65);

  const h = newCharacter(1, 'Test', 'normal', { seed: 3 });
  h.level = 60;
  const { map, spawns } = createRift(4242, 'moor', 1, 3);
  const run = createRun(4242, map, h, spawns, 3, 'moor');
  // Abtauchen: Das Wesen ist danach an anderer Stelle, nahe beim Helden
  const m = run.mobs.find((x) => !x.c.boss);
  m.verh = 'tauchen'; m.rudel = 0; m.state = 'jagt'; m.wach = true; m.tauch = 1;
  run.p.x = m.x + 40; run.p.y = m.y; run.p.iframes = 999;
  const vorher = [m.x, m.y];
  step(run, {});
  assert.notDeepEqual([m.x, m.y], vorher);
  assert.equal(m.state, 'erholung');
  assert.ok(Math.hypot(m.x - run.p.x, m.y - run.p.y) < 90);
  // Schlick bremst den Helden nach einem Treffer
  run.p.iframes = 0; m.c.huelle = 'schlick'; m.c.form = 'wirbler';
  run.quelle = m;
  const { hp } = h;
  m.state = 'anlauf'; m.t = 1; m.x = run.p.x + 10; m.y = run.p.y;
  step(run, {});
  assert.ok(h.hp < hp);
  assert.ok(run.p.schlick > 0);
  // Geschosse fliegen über Wasser
  let wx = -1, wy = -1;
  for (let ty = 4; ty < map.h - 4 && wx < 0; ty++) for (let tx = 4; tx < map.w - 4; tx++) if (map.tiles[ty * map.w + tx] === WASSER && map.tiles[ty * map.w + tx + 1] === WASSER && map.tiles[ty * map.w + tx + 2] === WASSER && !map.walk.some((b) => tx * T >= b.x - 32 && tx * T <= b.x + b.w + 32 && ty * T >= b.y - 32 && ty * T <= b.y + b.h + 32)) { wx = tx; wy = ty; break; }
  run.shots.push({ seite: 'gegner', x: wx * T + 2, y: wy * T + 2, vx: 1, vy: 0, r: 3, rest: 30, dmg: 1, el: null, soul: 0, hit: new Set() });
  const s = run.shots[run.shots.length - 1];
  step(run, {});
  assert.ok(s.rest > 0, 'Geschoss über Wasser gestoppt');
});

test('Kapitel 3: Texte in beiden Sprachen, Fährmann als Story-Wesen, neue Erfolge', async () => {
  const DE = (await import('../src/i18n/de.json', { with: { type: 'json' } })).default;
  const EN = (await import('../src/i18n/en.json', { with: { type: 'json' } })).default;
  for (const k of ['talk.fenno_k3', 'talk.mara_k3', 'talk.kaja_rian', 'talk.kaja_grund', 'story.altfenn_fetzen', 'story.rian_fetzen', 'story.faehrmann', 'story.grund_spalt', 'talk.pfeife', 'talk.linn_danke']) {
    assert.ok(DE[k] && EN[k], k);
    assert.equal(DE[k].length, EN[k].length, `${k}: gleich viele Zeilen`);
  }
  const { spawns } = createRift(99, 'moor', 1, 15, { story: 'faehrmann' });
  const b = spawns.find((s) => s.c.boss);
  assert.equal(b.c.story, 'faehrmann');
  assert.equal(createRift(99, 'moor', 1, 15).spawns.find((s) => s.c.boss).c.story, undefined);
  const { ERFOLGE } = await import('../src/save/progress.js');
  assert.equal(ERFOLGE.length, 21);
  for (const id of ['kapitel3', 'moorriss', 'faehrmann']) assert.ok(ERFOLGE.some(([e]) => e === id) && DE['erfolg.' + id] && EN['erfolg.' + id]);
});
