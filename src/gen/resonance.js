// Resonanz: Zusatzboni aus dem Satz aller 5 Kristalle (docs/spiel.md, Kapitel 6).
// Aktive Plätze und Fassungen zählen gleich.

import B from '../content/bausteine.json' with { type: 'json' };

/**
 * @param {Array<object|null>} slots 5 Essenzen oder null
 * @param {string} biome Biom des Risses, zum Beispiel 'gilde'
 */
export function resonanceOf(slots, biome) {
  const ess = slots.filter(Boolean);
  const res = { list: [], elDmg: {}, statusPct: 0, cdr: 0, formPct: {}, passivePct: 0 };
  const count = (key) => {
    const m = {};
    for (const e of ess) m[e[key]] = (m[e[key]] || 0) + 1;
    return m;
  };
  const els = count('el');
  for (const [el, n] of Object.entries(els)) {
    if (n >= 5) {
      res.list.push({ id: 'vollklang', el });
      res.elDmg[el] = 30;
      res.statusPct = 50;
    } else if (n >= 3) {
      res.list.push({ id: 'gleichklang', el });
      res.elDmg[el] = 15;
    }
  }
  if (Object.keys(els).length >= 4) {
    res.list.push({ id: 'vielklang' });
    res.cdr = 10;
  }
  for (const [form, n] of Object.entries(count('form'))) {
    if (n >= 3) {
      res.list.push({ id: 'formklang', form });
      res.formPct[form] = 20;
    }
  }
  const inBiome = ess.filter((e) => B.husks[e.husk]?.biome === biome).length;
  if (inBiome >= 3) {
    res.list.push({ id: 'biomklang', biome });
    res.passivePct = 50;
  }
  return res;
}
