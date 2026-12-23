// Seelenwesen aus Bausteinen: Körperform, Element, Eigenschaft, Hülle, Stufe.
import W from '../content/wesen.json' with { type: 'json' };
import { rng } from '../sim/rng.js';

export const FORMEN = Object.keys(W.formen);
export const ELEMENTE = Object.keys(W.elemente);
export const EIGENSCHAFTEN = W.eigenschaften;
const SILBEN = ['ka', 'mo', 'ri', 'sel', 'vu', 'tar', 'ny', 'lo', 'gra', 'fen', 'ix', 'ul', 'bra', 'zo', 'mi', 'dur'];

/** Erzeugt ein Wesen. opt: { stufe, huellen, form, element, eigenschaft, selten } */
export function createCreature(seed, opt = {}) {
  const r = rng(seed);
  const form = opt.form || r.pick(FORMEN);
  const element = opt.element || r.pick(ELEMENTE);
  const huellen = opt.huellen || Object.keys(W.huellen);
  const huelle = opt.huelle || r.pick(huellen);
  const selten = opt.selten ?? r.chance(0.15);
  const eig = [opt.eigenschaft || r.pick(EIGENSCHAFTEN)];
  if (selten) { let e2 = r.pick(EIGENSCHAFTEN); while (e2 === eig[0]) e2 = r.pick(EIGENSCHAFTEN); eig.push(e2); }
  const name = (r.pick(SILBEN) + r.pick(SILBEN) + (r.chance(0.5) ? r.pick(SILBEN) : '')).replace(/^./, (c) => c.toUpperCase());
  const stufe = opt.stufe || 1, F = W.formen[form];
  const S = W.seele, hpMul = (1 + S.lebenProStufe * (stufe - 1)) * (selten ? 1.3 : 1) * (opt.boss ? 3.2 * S.bossLeben : 1) * S.gegnerLeben;
  return {
    seed, name, form, element, huelle, eigenschaften: eig, selten, stufe, boss: !!opt.boss,
    hp: Math.round(F.hp * hpMul), schaden: Math.round(F.schaden * (1 + S.schadenProStufe * (stufe - 1)) * (opt.boss ? 1.3 : 1) * S.gegnerSchaden),
    r: F.r + (opt.boss ? 3 : 0) + (selten ? 1 : 0), seelenangriff: selten || !!opt.boss,
  };
}

/** Fähigkeit aus der Essenz eines Wesens. */
export function abilityOf(c) {
  const art = W.formen[c.form].faehigkeit, A = W.faehigkeiten[art];
  const power = (1 + 0.1 * (c.stufe - 1)) * (c.selten ? 1.15 : 1);
  return {
    art, element: c.element, eigenschaften: c.eigenschaften, stufe: c.stufe, name: c.name,
    form: c.form, huelle: c.huelle, biom: W.huellen[c.huelle].biom, selten: !!c.selten, schliff: 0, verschmolzen: 0,
    schaden: Math.round(A.schaden * power * (c.eigenschaften.includes('sammelt') ? 1.4 : 1)),
    abklingen: Math.round(A.abklingen * (c.eigenschaften.includes('sammelt') ? 1.2 : 1)),
    ziel: A.ziel, passiv: { art: W.huellen[c.huelle].passiv, wert: W.huellen[c.huelle].wert },
  };
}
