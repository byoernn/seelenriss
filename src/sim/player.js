// Die Person: Laufen, Waffe, Ausweichen, Kristall-Fähigkeiten, Bannen.
// Werte kommen aus Klasse, Level, Talenten und Ausrüstung (p.base), Kristallen (p.pas) und Resonanz (p.res).

import CL from '../content/klassen.json' with { type: 'json' };
import R from '../content/risse.json' with { type: 'json' };
import { FP, div, len, norm, clamp, ticks } from './fixed.js';
import { addEntity, move, unstick, rotate, COS20, SIN20, distToSegment, wallAt } from './world.js';
import { hitCreature, xpFor, rewardDefeat } from './combat.js';
import { addHazard } from './creatures.js';
import { essenceOf } from '../gen/ability.js';
import { refreshCrystals, hpMaxOf, ACTIVE } from './state.js';

const DODGE_T = ticks(4);        // 0,4 s
const DODGE_SPEED = 85;
const DODGE_CD = ticks(30);      // 3 s
const ASSIST_RANGE = 5 * FP;
export const BIND_RANGE = 3 * FP;
export const BIND_T = ticks(12); // 1,2 s
const CHARGE_MAX = 30;           // „sammelt“: 1 s Halten gibt doppelten Schaden

/** Waffenanteil in Prozent: 20 % + 10 % je Level Vorsprung, höchstens 100 %. */
export function weaponShare(level, rank) {
  return clamp(20 + 10 * (level - rank), 20, 100);
}

/** Wert aus Talenten und Ausrüstung. */
export function stat(p, k) {
  return p.base[k] || 0;
}

/** Grad des Bannkristalls, der für eine Stufe nötig ist (1 bis 4). */
export function gradeFor(rank) {
  for (let g = 0; g < R.bindGrades.length; g++) if (rank <= R.bindGrades[g]) return g + 1;
  return 99;
}

/** Kleinster vorhandener Bannkristall, der die Stufe bannt. 0 = keiner. */
function crystalFor(p, rank) {
  for (let g = gradeFor(rank); g <= 4; g++) if (p.bindCrystals[g - 1] > 0) return g;
  return 0;
}

export function bindTime(p, e) {
  const t = div(BIND_T * 100, 100 + stat(p, 'bindSpeed'));
  return e && e.boss ? t * 2 : t;
}

export function applyCommand(state, p, c, events) {
  switch (c.t) {
    case 'move': {
      const [x, y] = c.dir;
      const l = len(x | 0, y | 0);
      if (l > FP) [p.mx, p.my] = norm(x | 0, y | 0);
      else { p.mx = x | 0; p.my = y | 0; }
      break;
    }
    case 'attack':
      p.atkHeld = !!c.on;
      break;
    case 'dodge':
      if (p.dodgeCd === 0 && !p.leap && state.phase !== 'done') {
        if (p.bind) cancelBind(p, events);
        const [dx, dy] = (p.mx || p.my) ? norm(p.mx, p.my) : [p.fx, p.fy];
        p.ddx = dx; p.ddy = dy;
        p.dodge = DODGE_T;
        p.dodgeCd = div(DODGE_CD * 100, 100 + p.pas.tempo + stat(p, 'dodgeCd'));
        p.pull = null;
        events.push({ t: 'dodge' });
      }
      break;
    case 'crystal':
      cast(state, p, c.slot | 0, c.aim, c.hold | 0, events);
      break;
    case 'bind':
      p.bindHeld = !!c.on;
      if (!p.bindHeld && p.bind) cancelBind(p, events);
      break;
    case 'equip':
      equip(state, p, c.slot | 0, c.id ?? null, events);
      break;
  }
}

/** Kristall einsetzen oder herausnehmen. Nur an Rastpunkten und nach Ebenen im Probe-Riss. */
function equip(state, p, slot, id, events) {
  if (!state.canSwap || slot < 0 || slot >= ACTIVE + p.settings) return;
  const old = p.slots[slot];
  let ess = null;
  if (id !== null) {
    const i = p.box.findIndex((e) => e.id === id);
    if (i < 0) return;
    ess = p.box.splice(i, 1)[0];
  }
  if (old) p.box.push(old);
  p.slots[slot] = ess;
  if (slot < ACTIVE) p.cd[slot] = 0;
  refreshCrystals(p, state.biome);
  events.push({ t: 'equip', slot });
}

/** Erschöpftes Wesen in Reichweite zum Bannen, sonst null. */
export function bindTarget(state, p) {
  let best = null;
  let bd = 1 << 30;
  for (const e of state.ents) {
    if (e.kind !== 'creature' || e.ai !== 'exhausted' || !crystalFor(p, e.rank)) continue;
    const d = len(e.x - p.x, e.y - p.y) - e.r;
    if (d <= BIND_RANGE && d < bd) { bd = d; best = e; }
  }
  return best;
}

/** Erschöpftes Wesen in Reichweite, für das kein passender Bannkristall da ist. */
export function bindBlocked(state, p) {
  for (const e of state.ents) {
    if (e.kind !== 'creature' || e.ai !== 'exhausted') continue;
    if (len(e.x - p.x, e.y - p.y) - e.r <= BIND_RANGE && !crystalFor(p, e.rank)) return e;
  }
  return null;
}

function cancelBind(p, events) {
  p.bind = null;
  events.push({ t: 'bindCancel' });
}

export function gainXp(state, p, xp, events) {
  if (p.level >= CL.maxLevel) return;
  p.xp += xp;
  while (p.level < CL.maxLevel && p.xp >= CL.xp[p.level]) {
    p.xp -= CL.xp[p.level];
    p.level++;
    const old = p.hpMax;
    p.hpMax = hpMaxOf(p.cls, p.level, p.base);
    p.hp += p.hpMax - old;
    events.push({ t: 'levelUp', level: p.level });
  }
}

/** Ein Tick der Person. */
export function updatePlayer(state, p, events) {
  if (p.atkCd > 0) p.atkCd--;
  if (p.atkAnim > 0) p.atkAnim--;
  if (p.dodgeCd > 0) p.dodgeCd--;
  if (p.whirl > 0) p.whirl--;
  for (let i = 0; i < ACTIVE; i++) if (p.cd[i] > 0) p.cd[i]--;
  tickPlayerStatus(state, p, events);
  if (p.shieldT > 0 && --p.shieldT === 0) {
    if (p.shieldBurst) burst(state, p, p.x, p.y, 384, p.shieldBurst, p.shieldEl, events);
    p.shield = 0;
    p.shieldBurst = 0;
  }
  if (p.pulses) {
    const P = p.pulses;
    if (--P.t <= 0) {
      areaHit(state, p, p.x, p.y, P.r, P.dmg, P.el, P.mods, events);
      p.whirl = 10;
      P.left--;
      P.t = 8;
      if (P.left <= 0) p.pulses = null;
    }
  }

  if (p.leap) { updateLeap(state, p, events); return; }
  if (p.dodge > 0) {
    p.dodge--;
    const sp = div(DODGE_SPEED * (100 + p.pas.tempo + stat(p, 'speed')), 100);
    move(state.map, p, div(p.ddx * sp, FP), div(p.ddy * sp, FP));
    return;
  }
  if (p.pull) {
    move(state.map, p, p.pull.vx, p.pull.vy);
    if (--p.pull.t <= 0) p.pull = null;
  }

  if (p.bindHeld && !p.bind && state.phase === 'fight') {
    const t = bindTarget(state, p);
    if (t) {
      p.bind = { target: t.id, t: 0, T: bindTime(p, t) };
      events.push({ t: 'bindStart', id: t.id });
    }
  }
  if (p.bind) { updateBind(state, p, events); return; }

  let sp = div(CL[p.cls].speed * (100 + p.pas.tempo + stat(p, 'speed')), 100);
  if (p.st.slow > 0) sp = div(sp * 60, 100);
  if (p.mx || p.my) {
    move(state.map, p, div(p.mx * sp, FP), div(p.my * sp, FP));
    if (!p.atkHeld) [p.fx, p.fy] = norm(p.mx, p.my);
  }
  if (p.atkHeld) weapon(state, p, events);
}

function tickPlayerStatus(state, p, events) {
  const st = p.st;
  if (st.slow > 0) st.slow--;
  if (st.weak > 0) st.weak--;
  if (st.burn > 0) {
    st.burn--;
    if (st.burn % 10 === 0) { p.hp -= st.burnDmg; events.push({ t: 'hurt', dmg: st.burnDmg, soul: 0 }); }
  }
  const regen = p.pas.regen + stat(p, 'regen');
  if (regen && state.tick % 150 === 0 && p.hp > 0) p.hp = Math.min(p.hpMax, p.hp + regen);
}

function updateBind(state, p, events) {
  const e = state.ents.find((x) => x.id === p.bind.target);
  if (!e || e.ai !== 'exhausted' || len(e.x - p.x, e.y - p.y) - e.r > BIND_RANGE + FP) {
    cancelBind(p, events);
    return;
  }
  [p.fx, p.fy] = norm(e.x - p.x, e.y - p.y);
  if (++p.bind.t < p.bind.T) return;
  p.bind = null;
  const g = crystalFor(p, e.rank);
  p.bindCrystals[g - 1]--;
  e.ai = 'gone';
  p.loot.bound++;
  const reward = rewardDefeat(state, p, e, true, events);
  // Boss: der Kernkristall ist die Essenz. Sonst die Essenz des Wesens.
  const ess = reward.core || { ...essenceOf(e), id: p.nextCrystalId++ };
  events.push({ t: 'bound', id: e.id, x: e.x, y: e.y, el: e.el, ess, xp: xpFor(e) });
  addEssence(state, p, ess, events);
}

/** Neue Essenz: in einen freien aktiven Platz, sonst in den Beutel des Abstiegs. */
export function addEssence(state, p, ess, events) {
  for (let i = 0; i < ACTIVE; i++) {
    if (p.slots[i]) continue;
    p.slots[i] = ess;
    p.cd[i] = 0;
    refreshCrystals(p, state.biome);
    events.push({ t: 'equip', slot: i });
    return;
  }
  p.box.push(ess);
}

function nearestCreature(state, p, maxDist) {
  let best = null;
  let bestScore = 1 << 30;
  for (const e of state.ents) {
    if (e.kind !== 'creature' || e.ai === 'gone' || e.hidden) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = len(dx, dy);
    if (d > maxDist) continue;
    const score = dx * p.fx + dy * p.fy < 0 ? d * 2 : d;
    if (score < bestScore) { bestScore = score; best = e; }
  }
  return best;
}

/** Schaden der Waffe vor Waffenanteil. */
export function weaponDmg(p) {
  const W = CL.weapons[CL[p.cls].weapon];
  return div((W.dmg + W.dmgPerLevel * (p.level - 1) + stat(p, 'wpn')) * (100 + stat(p, 'power') + p.pas.kraft), 100);
}

function weapon(state, p, events) {
  const W = CL.weapons[CL[p.cls].weapon];
  const range = div(W.range * (100 + stat(p, 'range')), 100);
  const t = nearestCreature(state, p, W.melee ? ASSIST_RANGE : range + FP);
  if (t) [p.fx, p.fy] = norm(t.x - p.x, t.y - p.y);
  if (p.atkCd > 0) return;
  p.atkCd = div(W.cd * 100, 100 + stat(p, 'atkSpeed'));
  p.atkAnim = 8;
  events.push({ t: 'swing' });
  const base = weaponDmg(p);
  if (!W.melee) {
    // Ganz nah: Der Bolzen trifft sofort, sonst würde er hinter dem Ziel entstehen.
    if (t && len(t.x - p.x, t.y - p.y) <= p.r + t.r + W.r) {
      weaponHit(state, p, t, base, [p.x, p.y], events);
      chargeFromHit(p);
      return;
    }
    addEntity(state, {
      kind: 'shot', team: 0, wave: false, bolt: true, el: 'body',
      x: p.x + div(p.fx * p.r, FP), y: p.y + div(p.fy * p.r, FP),
      vx: div(p.fx * W.speed, FP), vy: div(p.fy * W.speed, FP),
      r: W.r, life: div(range, W.speed), dmg: base, soul: 0,
      bounce: 0, pierce: false, pierceWalls: false, mods: {}, hits: [], wpn: true,
    });
    return;
  }
  let hit = false;
  for (const e of state.ents) {
    if (e.kind !== 'creature' || e.ai === 'gone') continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = len(dx, dy);
    if (d > W.range + e.r) continue;
    if ((dx * p.fx + dy * p.fy) * 2 < d * FP) continue;     // Bogen von 120 Grad
    weaponHit(state, p, e, base, [p.x, p.y], events);
    hit = true;
  }
  if (hit) chargeFromHit(p);
}

/** Waffentreffer mit Waffenanteil. */
export function weaponHit(state, p, e, base, from, events) {
  hitCreature(state, e, { dmg: div(base * weaponShare(p.level, e.rank), 100), el: 'body', from, status: false, hunter: stat(p, 'hunter') }, events);
}

/** Jeder Waffentreffer senkt die Abklingzeit aller Kristalle. */
export function chargeFromHit(p) {
  const n = CL[p.cls].cdFromHit + stat(p, 'cdFromHit');
  for (let i = 0; i < ACTIVE; i++) p.cd[i] = Math.max(0, p.cd[i] - n);
}

// ---- Kristall-Fähigkeiten ----

/** Schaden einer Fähigkeit mit Fokus, Element-Boni und Resonanz. */
function abilityDmg(p, ab, base) {
  const pct = 100 + p.pas.fokus + stat(p, 'focus') + stat(p, 'el_' + ab.el) + (p.res.elDmg[ab.el] || 0) + (p.res.formPct[ab.form] || 0);
  return div(base * pct, 100);
}

function cast(state, p, slot, aim, hold, events) {
  const ab = p.abs[slot];
  if (!ab || p.cd[slot] > 0 || p.leap || p.dodge || p.bind || state.phase === 'done') return;
  let [ax, ay] = aim ? [aim[0] | 0, aim[1] | 0] : autoAim(state, p, ab);
  let dx = ax - p.x;
  let dy = ay - p.y;
  if (dx === 0 && dy === 0) { dx = p.fx; dy = p.fy; }
  const [nx, ny] = norm(dx, dy);
  if (ab.aim !== 'self') { p.fx = nx; p.fy = ny; }
  const charge = ab.mods.sammelt ? clamp(hold, 0, CHARGE_MAX) : 0;
  const dmg = abilityDmg(p, ab, div(ab.dmg * (100 + div(charge * 100, CHARGE_MAX)), 100));
  const cd = div(ab.cd * (100 - Math.min(50, stat(p, 'cdr') + p.res.cdr)), 100);
  p.cd[slot] = cd;
  p.cdMax[slot] = cd;
  events.push({ t: 'cast', slot, kind: ab.kind, el: ab.el });
  const n = ab.mods.teilt ? 3 : 1;
  const part = n > 1 ? div(dmg * 50, 100) : dmg;
  const dirs = n > 1 ? [[nx, ny], rotate(nx, ny, COS20, SIN20), rotate(nx, ny, COS20, -SIN20)] : [[nx, ny]];
  const mods = { ...ab.mods, statusPct: p.res.statusPct };

  switch (ab.kind) {
    case 'shot':
    case 'wave':
      for (const [vx, vy] of dirs) {
        addEntity(state, {
          kind: 'shot', team: 0, wave: ab.kind === 'wave', el: ab.el,
          x: p.x + div(vx * p.r, FP), y: p.y + div(vy * p.r, FP),
          vx: div(vx * ab.speed, FP), vy: div(vy * ab.speed, FP),
          r: ab.r, life: div(ab.range, ab.speed), dmg: part, soul: 0,
          bounce: ab.mods.prallt ? 2 : 0,
          pierce: ab.kind === 'wave' || !!ab.mods.durchdringt,
          pierceWalls: false, mods, hits: [],
        });
      }
      break;
    case 'beam':
      for (const [vx, vy] of dirs) beam(state, p, vx, vy, ab, part, mods, events);
      break;
    case 'whirl': {
      const r = div(ab.range * (ab.mods.platzt ? 150 : 100), 100);
      p.whirl = 10;
      areaHit(state, p, p.x, p.y, r, part, ab.el, mods, events);
      if (n > 1) p.pulses = { left: 2, t: 8, r, dmg: part, el: ab.el, mods };
      break;
    }
    case 'leap': {
      const l = Math.min(len(dx, dy), ab.range);
      const r = div(ab.radius * (ab.mods.platzt ? 150 : 100), 100);
      p.leap = { t: 0, T: ab.t, sx: p.x, sy: p.y, ex: p.x + div(nx * l, FP), ey: p.y + div(ny * l, FP), r, dmg, el: ab.el, mods };
      break;
    }
    case 'shield':
      p.shield = dmg * 3;
      p.shieldT = ab.t;
      p.shieldEl = ab.el;
      p.shieldBurst = ab.mods.platzt ? dmg : 0;
      areaHit(state, p, p.x, p.y, 384, div(dmg * 50, 100), ab.el, { ...mods, zieht: false }, events);
      if (ab.mods.zieht) pullAll(state, p.x, p.y, 3 * FP, events);
      events.push({ t: 'shield' });
      break;
  }
}

function autoAim(state, p, ab) {
  if (ab.aim === 'self') return [p.x, p.y];
  const t = nearestCreature(state, p, ab.range + FP);
  if (t) return [t.x, t.y];
  return [p.x + div(p.fx * ab.range, FP), p.y + div(p.fy * ab.range, FP)];
}

function beam(state, p, nx, ny, ab, dmg, mods, events) {
  let l = 0;
  const stepL = 64;
  while (l < ab.range) {
    const x = p.x + div(nx * (l + stepL), FP);
    const y = p.y + div(ny * (l + stepL), FP);
    if (!ab.mods.durchdringt && wallAt(state.map, x, y)) break;
    l += stepL;
  }
  const x2 = p.x + div(nx * l, FP);
  const y2 = p.y + div(ny * l, FP);
  events.push({ t: 'beam', x1: p.x, y1: p.y, x2, y2, el: ab.el, team: 0 });
  for (const e of [...state.ents]) {
    if (e.kind !== 'creature' || e.ai === 'gone') continue;
    if (distToSegment(e.x, e.y, p.x, p.y, x2, y2) <= ab.width + e.r) abilityHit(state, p, e, dmg, ab.el, mods, [p.x, p.y], x2, y2, events);
  }
  endEffects(state, p, mods, ab.el, dmg, x2, y2, events);
}

function updateLeap(state, p, events) {
  const L = p.leap;
  L.t++;
  p.x = L.sx + div((L.ex - L.sx) * L.t, L.T);
  p.y = L.sy + div((L.ey - L.sy) * L.t, L.T);
  if (L.t < L.T) return;
  p.leap = null;
  unstick(state.map, p, p.start);
  events.push({ t: 'impact', x: p.x, y: p.y, r: L.r, el: L.el });
  areaHit(state, p, p.x, p.y, L.r, L.dmg, L.el, L.mods, events);
  endEffects(state, p, { ...L.mods, platzt: false }, L.el, L.dmg, p.x, p.y, events);
}

/** Trifft alle Wesen in einem Kreis. */
export function areaHit(state, p, x, y, r, dmg, el, mods, events) {
  for (const e of [...state.ents]) {
    if (e.kind !== 'creature' || e.ai === 'gone') continue;
    if (len(e.x - x, e.y - y) <= r + e.r) abilityHit(state, p, e, dmg, el, mods, [x, y], x, y, events);
  }
}

/** Treffer einer Fähigkeit mit den Abwandlungen „zehrt“ und „zieht“. */
export function abilityHit(state, p, e, dmg, el, mods, from, cx, cy, events) {
  const done = hitCreature(state, e, { dmg, el, from, hunter: stat(p, 'hunter'), statusPct: mods.statusPct || 0 }, events);
  if (mods.zehrt && done > 0) p.hp = Math.min(p.hpMax, p.hp + Math.max(1, div(done * 10, 100)));
  if (mods.zieht && e.ai !== 'gone' && !e.boss) {
    const [nx, ny] = norm(cx - e.x, cy - e.y);
    const d = Math.min(128, len(cx - e.x, cy - e.y));
    move(state.map, e, div(nx * d, FP), div(ny * d, FP));
  }
  return done;
}

function pullAll(state, x, y, r, events) {
  for (const e of state.ents) {
    if (e.kind !== 'creature' || e.ai === 'gone' || e.boss) continue;
    const d = len(x - e.x, y - e.y);
    if (d > r || d === 0) continue;
    const [nx, ny] = norm(x - e.x, y - e.y);
    move(state.map, e, div(nx * Math.min(d - e.r, 192), FP), div(ny * Math.min(d - e.r, 192), FP));
  }
  events.push({ t: 'pull', x, y });
}

/** Abwandlungen am Ende einer Fähigkeit: „platzt“ und „hinterlässt“. */
export function endEffects(state, p, mods, el, dmg, x, y, events) {
  if (mods.platzt) burst(state, p, x, y, 300, div(dmg * 50, 100), el, events);
  if (mods.hinterlaesst) addHazard(state, x, y, 230, 90, 0, Math.max(1, div(dmg * 15, 100)), el);
}

function burst(state, p, x, y, r, dmg, el, events) {
  events.push({ t: 'burst', x, y, r, el });
  areaHit(state, p, x, y, r, dmg, el, {}, events);
}
