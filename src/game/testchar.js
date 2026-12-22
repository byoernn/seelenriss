// Nur in der Testfassung (Build mit --test): ein Charakter, der direkt vor dem Waldriss steht.
// So lässt sich Kapitel 2 auf dem Handy prüfen, ohne den Gildenriss ganz zu spielen.

import { createCharacter } from './character.js';
import { generateCreature } from '../gen/creature.js';
import { essenceOf } from '../gen/ability.js';
import { CLASSES } from './character.js';
import { rollPaths } from './character.js';
import CL from '../content/klassen.json' with { type: 'json' };

export function createTestChar(world, cls = CLASSES[0]) {
  const seed = 4242;
  const ch = createCharacter(world, {
    name: 'Testwald', cls, mode: 'normal',
    look: { body: 0, skin: 1, hair: 2, cloak: 3 }, paths: rollPaths(cls, seed), seed,
  });
  ch.level = 17;
  ch.xp = 0;
  ch.gold = 1500;
  ch.raw = 40;
  ch.material = 40;
  ch.bindCrystals = [2, 2, 4, 0];
  ch.story.tutorial = true;
  ch.story.rifts.gilde = { bosses: [5, 10, 15], havens: [5, 10, 15] };
  ch.story.scenes = ['prolog', 'gilde', 'gilde5', 'gilde10'];
  ch.deepest.gilde = 15;
  const fixed = [
    { form: 'flatterer', el: 'glut', husk: 'wachs' },
    { form: 'schlaengler', el: 'funke', husk: 'knochen' },
    { form: 'springer', el: 'frost', husk: 'ratte' },
    { form: 'panzerer', el: 'moder', husk: 'schleim' },
    { form: 'wirbler', el: 'glut', husk: 'wachs' },
  ];
  ch.slots = fixed.map((f, i) => ({ ...essenceOf(generateCreature(seed + i, { rank: 16, fixed: { ...f, rarity: 'selten' } })), id: ch.nextCrystalId++ }));
  if (!CL[cls]) throw new Error('Klasse');
  return ch;
}
