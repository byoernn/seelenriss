// Story bis Kapitel 2 (docs/spiel.md, Kapitel 2): Kapitel, Szenen, Erinnerungsfetzen, Aufträge.
// Szenen zeigt die Stadt einmal, sobald ihre Bedingung erfüllt ist. Texte stehen in i18n unter scene.*.

import R from '../content/risse.json' with { type: 'json' };

export const RIFT_IDS = ['gilde', 'wald'];

/** Fortschritt eines Charakters in einem Riss. */
export function riftStory(ch, rift) {
  return ch.story.rifts[rift];
}

/** Hat der Charakter den Boss dieses Risses auf dieser Ebene besiegt? */
export function beat(ch, rift, layer) {
  return riftStory(ch, rift).bosses.includes(layer);
}

/**
 * Kapitel: 0 Prolog, 1 Die Gilde, 2 Der stille Wald, 3 Kapitel 2 abgeschlossen.
 * Kapitel 1 endet mit dem Boss auf Ebene 15 im Gildenriss, Kapitel 2 mit dem Boss auf Ebene 15 im Waldriss.
 */
export function chapterOf(ch) {
  if (!ch.story.tutorial) return 0;
  if (!beat(ch, 'gilde', R.gilde.layers)) return 1;
  if (!beat(ch, 'wald', R.wald.layers)) return 2;
  return 3;
}

export function riftOpen(ch, rift) {
  if (rift === 'gilde') return ch.story.tutorial;
  if (rift === 'wald') return chapterOf(ch) >= 2;
  return false;
}

/** Einstiege: Ebene 1 und die Ebene nach jedem erreichten Rastpunkt. */
export function riftStarts(ch, rift) {
  const D = R[rift];
  return [1, ...riftStory(ch, rift).havens.filter((l) => l < D.layers).map((l) => l + 1)];
}

/**
 * Szenen in Reihenfolge. when: Bedingung. lines: Sprecher und Textschlüssel.
 * reward: einmalige Belohnung beim ersten Zeigen (Story-Auftrag).
 */
export const SCENES = [
  { id: 'prolog', when: (ch) => !ch.story.tutorial, lines: ['kaja', 'kaja'] },
  { id: 'gilde', when: (ch) => ch.story.tutorial, lines: ['kaja', 'ysolde', 'ysolde'] },
  { id: 'gilde5', when: (ch) => beat(ch, 'gilde', 5), lines: ['ansgar', 'ysolde'] },
  { id: 'gilde10', when: (ch) => beat(ch, 'gilde', 10), lines: ['fenno', 'ysolde'] },
  { id: 'kapitel2', when: (ch) => beat(ch, 'gilde', 15), lines: ['ysolde', 'ysolde', 'berit', 'ysolde'], reward: 'anchor' },
  { id: 'wald5', when: (ch) => beat(ch, 'wald', 5), lines: ['ysolde', 'fenno'] },
  { id: 'wald10', when: (ch) => beat(ch, 'wald', 10), lines: ['berit', 'ysolde'] },
  { id: 'wald15', when: (ch) => beat(ch, 'wald', 15), lines: ['tamas', 'tamas', 'fenno', 'fenno', 'ysolde'], memory: 'tamas' },
];

/** Szenen, die der Charakter noch nicht gesehen hat. Der Prolog läuft vor dem Tutorial. */
export function pendingScenes(ch) {
  return SCENES.filter((s) => !ch.story.scenes.includes(s.id) && s.when(ch));
}

/**
 * Markiert eine Szene als gesehen und gibt die Belohnung.
 * @returns {{ anchor?: 'carried'|'chest', memory?: string }}
 */
export function seeScene(ch, world, id) {
  const s = SCENES.find((x) => x.id === id);
  if (!s || ch.story.scenes.includes(id)) return {};
  ch.story.scenes.push(id);
  const out = {};
  if (s.reward === 'anchor') {
    // Story-Auftrag: ein Seelenanker. Trägt der Charakter schon einen, kommt er in die Truhe.
    if (ch.anchor) { world.chests[ch.mode].anchors++; out.anchor = 'chest'; } else { ch.anchor = true; out.anchor = 'carried'; }
  }
  if (s.memory && !ch.story.memories.includes(s.memory)) {
    ch.story.memories.push(s.memory);
    out.memory = s.memory;
  }
  return out;
}

/** Bringt einen Charakter aus M3 (Spielstand v1) auf den Stand von M4. */
export function migrateChar(ch) {
  const st = ch.story;
  if (!st.rifts) {
    st.rifts = { gilde: { bosses: st.bosses || [], havens: st.havens || [] }, wald: { bosses: [], havens: [] } };
    delete st.bosses;
    delete st.havens;
  }
  for (const r of RIFT_IDS) if (!st.rifts[r]) st.rifts[r] = { bosses: [], havens: [] };
  // Wer das Tutorial schon kennt, sieht den Prolog nicht noch einmal.
  if (!st.scenes) st.scenes = st.tutorial ? ['prolog'] : [];
  if (!st.memories) st.memories = [];
  if (ch.deepest.wald === undefined) ch.deepest.wald = 0;
  ch.v = 2;
  return ch;
}

export function newStory() {
  return { tutorial: false, rifts: { gilde: { bosses: [], havens: [] }, wald: { bosses: [], havens: [] } }, scenes: [], memories: [] };
}
