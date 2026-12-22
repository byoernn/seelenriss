// M3: Gildenriss, Bosse, zwei Klassen, Fassungen, Resonanz, Spielstand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRun, step, hashState, defaultLoadout, bindTarget, bindBlocked, FP } from '../src/sim/index.js';
import { createLayer } from '../src/gen/rift.js';
import { checkDungeon } from '../src/gen/dungeon.js';
import { resonanceOf } from '../src/gen/resonance.js';
import { hitCreature } from '../src/sim/combat.js';
import { roomAt } from '../src/sim/world.js';
import { newWorld, createCharacter, checkName, rollPaths, settingsUnlocked } from '../src/game/character.js';
import { learn, talentStats, dormantCount, PATHS } from '../src/game/talents.js';
import { forge, upgrade, wear, equipStats } from '../src/game/equipment.js';
import { fuse, polish, dissolve, refine, setSlot } from '../src/game/crystals.js';
import { applyRun, buildLoadout, soulTear, bestiaryPercent, guildStarts } from '../src/game/run.js';
import CL from '../src/content/klassen.json' with { type: 'json' };

const player = (s) => s.ents.find((e) => e.kind === 'player');
const creatures = (s) => s.ents.filter((e) => e.kind === 'creature');
const ess = (id, form, el, extra = {}) => ({ id, form, el, traits: ['teilt'], husk: 'ratte', rarity: 'gewoehnlich', rank: 3, look: id, polish: 0, fused: 0, core: null, ...extra });
const newChar = (world, o = {}) => createCharacter(world, { name: 'Mira', cls: 'klingenwacht', mode: 'normal', look: {}, paths: ['bollwerk', 'klingentanz', 'jaeger'], seed: 3, ...o });

test('Gildenriss: alle 15 Ebenen sind zusammenhängend und haben Bosse auf 5, 10, 15', () => {
  for (const seed of [1, 2, 3]) {
    for (let layer = 1; layer <= 15; layer++) {
      const L = createLayer(seed, 'gilde', layer);
      assert.ok(checkDungeon(L.map), `seed ${seed} Ebene ${layer}`);
      assert.equal(!!L.boss, [5, 10, 15].includes(layer));
      assert.equal(L.haven, !!L.boss);
      assert.equal(L.last, layer === 15);
      assert.ok(L.groups.some((g) => g.room === L.map.exit) || L.boss);
    }
  }
});

test('Gildenriss: Wesen warten in ihrem Raum und greifen gemeinsam an', () => {
  const s = createRun({ seed: 4, rift: 'gilde' });
  const p = player(s);
  const cs = creatures(s);
  assert.ok(cs.length > 0 && cs.every((c) => c.ai === 'idle'));
  const room = cs[0].room;
  const r = s.map.rooms[room];
  p.x = r.cx * FP + FP / 2; p.y = r.cy * FP + FP / 2;
  assert.equal(roomAt(s.map, p.x, p.y), room);
  const { events } = step(s, []);
  assert.ok(events.some((e) => e.t === 'ambush'));
  assert.ok(cs.filter((c) => c.room === room).every((c) => c.ai !== 'idle'));
});

test('Gildenriss: Tore öffnen sich, wenn der Ausgangsraum leer ist', () => {
  const s = createRun({ seed: 4, rift: 'gilde' });
  const portals = s.ents.filter((e) => e.kind === 'portal');
  assert.equal(portals.length, 2);
  assert.ok(portals.every((e) => !e.open));
  for (const c of creatures(s)) if (c.room === s.exitRoom) c.ai = 'gone';
  step(s, []);
  assert.equal(s.phase, 'clear');
  assert.ok(portals.every((e) => e.open));
  const p = player(s);
  const d = portals.find((e) => e.to === 'deeper');
  p.x = d.x; p.y = d.y;
  step(s, []);
  assert.equal(s.layer, 2);
});

test('Boss: gebannt gibt Kernkristall, Rastpunkt füllt die Seele', () => {
  const L = defaultLoadout();
  L.bindCrystals = [0, 0, 1, 0];
  L.soul = 50;
  const s = createRun({ seed: 6, rift: 'gilde', loadout: L, startLayer: 5 });
  const p = player(s);
  const boss = s.ents.find((e) => e.id === s.boss);
  assert.ok(boss.boss && boss.hpMax >= 900);
  for (const c of creatures(s)) if (c !== boss) c.ai = 'gone';
  hitCreature(s, boss, { dmg: 100000, el: 'body', from: null }, []);
  assert.equal(boss.ai, 'exhausted');
  boss.x = p.x + FP + boss.r; boss.y = p.y;
  assert.equal(bindTarget(s, p).id, boss.id);
  step(s, [{ actor: 0, t: 'bind', on: true }]);
  let bound = null;
  for (let i = 0; i < 100 && !bound; i++) bound = step(s, []).events.find((e) => e.t === 'bound');
  assert.ok(bound);
  assert.ok(bound.ess.core);
  assert.deepEqual(p.bindCrystals, [0, 0, 0, 0]);
  assert.deepEqual(s.bosses, [5]);
  assert.equal(p.loot.items.length, 1);
  step(s, []);
  assert.equal(s.phase, 'clear');
  assert.ok(s.canSwap);
  assert.equal(p.soul, 80);
});

test('Bannkristall: zu niedriger Grad bannt nicht', () => {
  const s = createRun({ seed: 5, rift: 'tutorial' });
  const p = player(s);
  const c = creatures(s)[0];
  c.rank = 15;
  hitCreature(s, c, { dmg: 10000, el: 'body', from: null }, []);
  c.x = p.x + FP; c.y = p.y;
  assert.equal(bindTarget(s, p), null);
  assert.equal(bindBlocked(s, p).id, c.id);
  p.bindCrystals = [0, 1, 0, 0];
  assert.equal(bindTarget(s, p).id, c.id);
});

test('Splitterschütze schießt Bolzen, die Wesen treffen', () => {
  const s = createRun({ seed: 5, rift: 'tutorial', loadout: defaultLoadout('splitterschuetze') });
  const p = player(s);
  const c = creatures(s)[0];
  c.x = p.x + 4 * FP; c.y = p.y;
  c.ai = 'recover'; c.t = 1000;
  const hp = c.hp;
  step(s, [{ actor: 0, t: 'attack', on: true }]);
  assert.ok(s.ents.some((e) => e.kind === 'shot' && e.wpn));
  for (let i = 0; i < 20; i++) step(s, []);
  assert.ok(c.hp < hp);
});

test('Fassungen geben nur passive Boni, Resonanz zählt alle 5 Plätze', () => {
  const L = defaultLoadout();
  L.settings = 2;
  L.slots = [ess(1, 'flatterer', 'frost'), null, null, ess(2, 'panzerer', 'frost'), ess(3, 'wirbler', 'frost')];
  const s = createRun({ seed: 5, rift: 'tutorial', loadout: L });
  const p = player(s);
  assert.equal(p.abs.length, 3);
  assert.equal(p.abs[1], null);
  assert.ok(p.res.list.some((r) => r.id === 'gleichklang'));
  const none = createRun({ seed: 5, rift: 'tutorial', loadout: { ...L, slots: [L.slots[0], null, null, null, null] } });
  const sum = (x) => Object.values(x).reduce((a, b) => a + b, 0);
  assert.ok(sum(p.pas) > sum(player(none).pas));
});

test('Resonanz: Gleichklang, Vollklang, Vielklang, Formklang', () => {
  const five = [1, 2, 3, 4, 5].map((i) => ess(i, i < 4 ? 'wirbler' : 'kriecher', 'glut'));
  const r = resonanceOf(five, 'gilde');
  assert.equal(r.elDmg.glut, 30);
  assert.equal(r.statusPct, 50);
  assert.equal(r.formPct.wirbler, 20);
  const mixed = resonanceOf([ess(1, 'wirbler', 'glut'), ess(2, 'wirbler', 'frost'), ess(3, 'kriecher', 'funke'), ess(4, 'kriecher', 'moder'), null], 'gilde');
  assert.equal(mixed.cdr, 10);
});

test('Gildenriss bleibt mit Bot deterministisch', () => {
  const run = () => {
    const s = createRun({ seed: 12, rift: 'gilde', loadout: defaultLoadout('splitterschuetze') });
    for (let i = 0; i < 1500; i++) {
      const p = player(s);
      const t = creatures(s)[0];
      const cmds = [{ actor: 0, t: 'attack', on: true }];
      if (t) cmds.push({ actor: 0, t: 'move', dir: [Math.sign(t.x - p.x) * 200, Math.sign(t.y - p.y) * 200] });
      step(s, cmds);
    }
    return hashState(s);
  };
  assert.equal(run(), run());
});

test('Charakter: Namensfilter, 3 Pfade, Fassungen nach Story', () => {
  assert.equal(checkName('Mira'), null);
  assert.equal(checkName(''), 'length');
  assert.equal(checkName('x'.repeat(17)), 'length');
  assert.equal(checkName('<b>'), 'chars');
  assert.equal(checkName('www.foo.de'), 'chars');
  assert.equal(checkName('Fuck You'), 'blocked');
  const paths = rollPaths('splitterschuetze', 9);
  assert.equal(new Set(paths).size, 3);
  assert.ok(paths.every((x) => CL.splitterschuetze.paths.includes(x)));
  const w = newWorld();
  const ch = newChar(w);
  assert.equal(settingsUnlocked(ch), 0);
  ch.story.tutorial = true;
  assert.equal(settingsUnlocked(ch), 1);
  ch.story.rifts.gilde.bosses.push(5);
  assert.equal(settingsUnlocked(ch), 2);
});

test('Talente: 1 Punkt je Level, Gabelung, nach Levelverlust ruhen die letzten', () => {
  const w = newWorld();
  const ch = newChar(w);
  assert.ok(!learn(ch, 'bollwerk'));
  ch.level = 6;
  for (let i = 0; i < 3; i++) assert.ok(learn(ch, 'bollwerk'));
  assert.ok(learn(ch, 'bollwerk', 1));             // Gabelung auf Stufe 4
  assert.equal(ch.talents[3].choice, 1);
  assert.ok(learn(ch, 'jaeger'));
  assert.ok(!learn(ch, 'jaeger'));                 // keine Punkte mehr
  assert.ok(!learn({ ...ch, level: 20 }, 'windlauf'));   // fremder Pfad
  const before = talentStats(ch);
  ch.level = 4;
  assert.equal(dormantCount(ch), 2);
  assert.notDeepEqual(talentStats(ch), before);
  assert.equal(PATHS.bollwerk.length, 10);
});

test('Schmiede: fertigen, verbessern, anlegen', () => {
  const w = newWorld();
  const ch = newChar(w);
  ch.level = 3; ch.material = 20; ch.gold = 500;
  const it = forge(ch, 'weapon');
  assert.ok(it && it.slot === 'weapon' && it.stats.wpn > 0);
  assert.equal(ch.material, 16);
  const v0 = it.stats.wpn;
  assert.ok(upgrade(ch, it));
  assert.ok(wear(ch, 'weapon', it.id));
  assert.ok(equipStats(ch).wpn > v0 || equipStats(ch).wpn === Math.floor(v0 * 1.1));
  const L = buildLoadout(ch);
  assert.equal(L.stats.wpn, equipStats(ch).wpn);
});

test('Schleiferei: verschmelzen, schleifen, auflösen, Plätze', () => {
  const w = newWorld();
  const ch = newChar(w);
  ch.raw = 100; ch.gold = 1000; ch.nextCrystalId = 10;
  ch.box.push(ess(1, 'wirbler', 'glut', { traits: ['zieht'] }), ess(2, 'wirbler', 'glut', { traits: ['platzt'], rank: 5 }), ess(3, 'kriecher', 'frost'));
  assert.equal(fuse(ch, 1, 3), null);
  const f = fuse(ch, 1, 2, 'platzt');
  assert.equal(f.rank, 6);
  assert.deepEqual(f.traits, ['platzt']);
  assert.equal(f.fused, 1);
  assert.ok(polish(ch, f.id));
  assert.equal(f.polish, 1);
  const raw = ch.raw;
  assert.ok(dissolve(ch, 3));
  assert.ok(ch.raw > raw);
  assert.ok(setSlot(ch, 0, f.id));
  assert.ok(!setSlot(ch, 3, null));              // Fassung noch nicht frei
  assert.ok(refine(ch, 2));
  assert.equal(ch.bindCrystals[1], 1);
});

test('Abstieg übernehmen: Beute, Bestiarium, Rastpunkte, Hardcore-Tod', () => {
  const w = newWorld();
  const ch = newChar(w);
  const s = createRun({ seed: 6, rift: 'gilde', loadout: buildLoadout(ch), startLayer: 5 });
  const p = player(s);
  p.loot.gold = 30; p.loot.items.push({ seed: 77, level: 5, rarity: 'rissgezeichnet' });
  p.loot.seen.form.wirbler = 1; p.loot.known.form.wirbler = 1;
  s.bosses.push(5);
  s.result = { reason: 'anchor', layer: 5 };
  const sum = applyRun(ch, w, s);
  assert.equal(ch.gold, 30);
  assert.equal(ch.items.length, 1);
  assert.equal(ch.items[0].rarity, 'rissgezeichnet');
  assert.deepEqual(guildStarts(ch), [1, 6]);
  assert.ok(bestiaryPercent(w) > 0);
  assert.equal(sum.died, false);
  const hc = newChar(w, { mode: 'hardcore' });
  hc.anchor = true;
  assert.equal(soulTear(hc, w).died, true);       // Hardcore: Anker hilft nicht
  const nm = newChar(w);
  nm.anchor = true;
  const r = soulTear(nm, w);
  assert.ok(r.anchor && !r.died && nm.level === 1 && !nm.anchor);
});

test('Im Tutorial-Riss reißt die Seele nicht', () => {
  const s = createRun({ seed: 5, rift: 'tutorial' });
  const p = player(s);
  p.soul = 0;
  step(s, []);
  assert.equal(p.soul, 1);
  assert.notEqual(s.phase, 'done');
});

test('truegames.progress v1: Erfolge mit Titel, Werte mit Text, Zeitpunkt bleibt', async () => {
  const { buildProgress, ACHIEVEMENTS } = await import('../src/save/progress.js');
  const w = newWorld();
  const ch = newChar(w);
  ch.story.tutorial = true;
  const a = buildProgress(w, [ch], '2026-12-22T10:00:00Z');
  assert.equal(a.v, 1);
  assert.equal(a.achievements.length, ACHIEVEMENTS.length);
  for (const x of a.achievements) assert.ok(/^[a-z0-9_]{1,40}$/.test(x.id) && x.title.de.length <= 60 && x.title.en.length <= 60);
  for (const s of Object.values(a.stats)) assert.ok(s.label.de && Number.isInteger(s.value));
  assert.equal(a.achievements.find((x) => x.id === 'riftmancer').unlockedAt, '2026-12-22T10:00:00Z');
  const b = buildProgress(w, [ch], '2026-12-22T11:00:00Z');
  assert.equal(b.achievements.find((x) => x.id === 'riftmancer').unlockedAt, '2026-12-22T10:00:00Z');
  assert.equal(b.level, 1);
  assert.equal(b.levelTitle.de, 'Klingenwacht Mira');
});
