// Verhalten der Wesen aus Körperform und Eigenschaften.

import B from '../content/bausteine.json' with { type: 'json' };
import { FP, div, len, norm } from './fixed.js';
import { addEntity, move, distToSegment, pathDir, flowField } from './world.js';
import { generateCreature } from '../gen/creature.js';
import { mix, range } from './rng.js';
import { hurtPlayer, tickStatus, EXHAUST_T } from './combat.js';

const AGGRO = 3 * FP;            // so nah bemerkt ein Wesen die Person auch außerhalb seines Raums
// Sichtweite im Waldriss nach Verhalten, in Festkomma
const SIGHT = { room: AGGRO, pack: 5 * FP, roam: 4 * FP, lurk: 2 * FP };
const WANDER = { pack: 3, roam: 6 };   // Radius in Kacheln um den Heimatpunkt
const SOUL_STRIKE = 8;

/** Legt ein Wesen aus seinen Bausteinen an. */
export function spawnCreature(state, bs, x, y) {
  const f = B.forms[bs.form];
  const scale = 100 + 15 * (bs.rank - 1) + (bs.rarity === 'alt' ? 60 : 0);
  const hp = div(f.hp * scale, 100);
  return addEntity(state, {
    kind: 'creature',
    form: bs.form, el: bs.el, traits: bs.traits, husk: bs.husk, rarity: bs.rarity,
    rank: bs.rank, soulStrike: bs.soulStrike, look: bs.look,
    x, y, r: bs.rarity === 'alt' ? div(f.r * 120, 100) : f.r,
    hp, hpMax: hp, small: false,
    ai: 'idle', t: 0, tel: null, tx: 0, ty: 0, hitDone: false, trailT: 0, burstT: 0, room: -1, boss: false,
    // Verhalten im Ruhezustand: room (Gildenriss), pack, roam, lurk (Waldriss)
    behave: bs.behave || 'room', pack: bs.pack || 0, hidden: bs.behave === 'lurk',
    hx: x, hy: y, wx: x, wy: y, wt: 0,
    fx: FP, fy: 0,
    st: { burn: 0, burnDmg: 0, slow: 0, weak: 0 },
  });
}

/** Riss-Boss: fest vorgegeben, mit Mustern aus Angriff, Beschwören und Seelenwelle. */
export function spawnBoss(state, b, x, y) {
  const e = spawnCreature(state, { form: b.form, el: b.el, traits: b.traits, husk: b.husk, rarity: 'alt', rank: b.rank, soulStrike: true, look: b.look }, x, y);
  e.hp = e.hpMax = b.hp;
  e.r = b.r;
  e.boss = true;
  e.bossId = b.id;
  e.core = b.core;
  e.summon = b.summon;
  e.pat = 0;
  e.room = b.room;
  return e;
}

function dmgOf(e) {
  const f = B.forms[e.form];
  let d = div(f.dmg * (100 + 12 * (e.rank - 1)), 100);
  if (e.traits.includes('sammelt')) d *= 2;
  return d;
}

function speedOf(e) {
  const f = B.forms[e.form];
  return e.st.slow > 0 ? div(f.speed * 60, 100) : f.speed;
}

export function updateCreature(state, e, p, events) {
  if (e.ai === 'gone') return;
  tickStatus(state, e, events);
  if (e.ai === 'gone') return;
  const f = B.forms[e.form];
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const d = len(dx, dy);

  switch (e.ai) {
    case 'idle':
      if (d < SIGHT[e.behave]) wake(state, e, events);
      else if (WANDER[e.behave]) wander(state, e);
      break;

    case 'chase': {
      [e.fx, e.fy] = norm(dx, dy);
      const sp = speedOf(e);
      // Weg zur Person in Kacheln. Angriffe nur, wenn keine Wand dazwischen liegt.
      const flow = flowField(state.map, p.x, p.y);
      const steps = flow[div(e.y, FP) * state.map.w + div(e.x, FP)];
      const near = steps >= 0 && steps <= div(f.reach, FP) + 2;
      if (f.keep && d < f.keep) {
        move(state.map, e, -div(e.fx * sp, FP), -div(e.fy * sp, FP));
      } else if (d > f.reach || !near) {
        const [mx, my] = pathDir(state.map, e, p.x, p.y);
        move(state.map, e, div(mx * sp, FP), div(my * sp, FP));
      } else {
        if (f.keep) {
          // Flatterer kreisen seitlich, bevor sie schießen.
          const side = e.id % 2 ? 1 : -1;
          move(state.map, e, div(-e.fy * sp * side, FP * 2), div(e.fx * sp * side, FP * 2));
        }
        startWindup(state, e, p, events);
      }
      if (e.traits.includes('hinterlaesst') && ++e.trailT >= 15) {
        e.trailT = 0;
        addHazard(state, e.x, e.y, 70, 90, 1, 3, e.el);
      }
      break;
    }

    case 'windup':
      if (e.nova) {
        if (--e.t <= 0) nova(state, e, p, events);
        break;
      }
      if (e.t > 6) aimAt(e, p, f);
      if (--e.t <= 0) execute(state, e, p, f, events);
      break;

    case 'act':
      act(state, e, p, f, events);
      break;

    case 'recover':
      if (--e.t <= 0) e.ai = 'chase';
      break;

    case 'exhausted':
      if (e.burstT > 0 && --e.burstT === 0) {
        events.push({ t: 'burst', x: e.x, y: e.y, r: 384, el: e.el });
        if (len(p.x - e.x, p.y - e.y) <= 384 + p.r) hurtPlayer(state, p, 15, 0, e.el, events);
        e.tel = null;
      }
      // Während des Bannens läuft das Bannfenster nicht ab.
      if (!(p.bind && p.bind.target === e.id) && --e.t <= 0) {
        e.hp = div(e.hpMax * (e.boss ? 30 : 35), 100);
        e.ai = 'recover';
        e.t = 30;
        e.tel = null;
        events.push({ t: 'recovered', id: e.id });
      }
      break;
  }
}

/** Ein Wesen bemerkt die Person. Ein Rudel jagt gemeinsam, ein Lauerer zeigt sich. */
function wake(state, e, events) {
  e.ai = 'chase';
  if (e.hidden) { e.hidden = false; events.push({ t: 'lurk', id: e.id, x: e.x, y: e.y }); }
  if (e.pack) {
    for (const o of state.ents) {
      if (o.kind === 'creature' && o.pack === e.pack && o.ai === 'idle') { o.ai = 'chase'; o.hidden = false; }
    }
    events.push({ t: 'howl', x: e.x, y: e.y });
  }
}

/** Umherstreifen um den Heimatpunkt mit halbem Tempo. Neues Ziel nach Ankunft oder nach 4 s. */
function wander(state, e) {
  if (--e.wt <= 0 || len(e.wx - e.x, e.wy - e.y) < 64) {
    const R = WANDER[e.behave] * FP;
    e.wx = e.hx + range(state.rng, -R, R);
    e.wy = e.hy + range(state.rng, -R, R);
    e.wt = 120;
  }
  const [nx, ny] = norm(e.wx - e.x, e.wy - e.y);
  const sp = div(speedOf(e), 2);
  const x0 = e.x;
  const y0 = e.y;
  move(state.map, e, div(nx * sp, FP), div(ny * sp, FP));
  if (e.x === x0 && e.y === y0) e.wt = 0;
  else [e.fx, e.fy] = [nx, ny];
}

function startWindup(state, e, p, events) {
  const f = B.forms[e.form];
  if (e.boss) {
    e.pat = (e.pat + 1) % 4;
    if (e.pat === 2) { summon(state, e, events); e.ai = 'recover'; e.t = 30; return; }
    if (e.pat === 3) {
      e.ai = 'windup';
      e.t = 36;
      e.nova = true;
      e.tel = { type: 'circle', x: e.x, y: e.y, r: 640, soul: true };
      return;
    }
  }
  e.ai = 'windup';
  e.t = e.traits.includes('sammelt') ? div(f.windup * 3, 2) : f.windup;
  aimAt(e, p, f);
  if (e.traits.includes('zieht') && !p.dodge && !p.leap) {
    const [nx, ny] = norm(e.x - p.x, e.y - p.y);
    p.pull = { vx: div(nx * 32, FP), vy: div(ny * 32, FP), t: 8 };
    events.push({ t: 'pulled' });
  }
}

/** Ziel und Ansage am Boden aktualisieren. */
function aimAt(e, p, f) {
  [e.fx, e.fy] = norm(p.x - e.x, p.y - e.y);
  e.tx = p.x;
  e.ty = p.y;
  const soul = e.soulStrike;
  const ahead = (l) => [e.x + div(e.fx * l, FP), e.y + div(e.fy * l, FP)];
  switch (f.attack) {
    case 'wave': { const [x2, y2] = ahead(div(f.reach * 5, 4)); e.tel = { type: 'line', x: e.x, y: e.y, x2, y2, w: 80, soul }; break; }
    case 'shot': { const [x2, y2] = ahead(f.reach); e.tel = { type: 'line', x: e.x, y: e.y, x2, y2, w: 30, soul }; break; }
    case 'lunge': e.tel = { type: 'circle', x: p.x, y: p.y, r: e.r + 60, soul }; break;
    case 'slam': { const [x, y] = ahead(200); e.tel = { type: 'circle', x, y, r: 300, soul }; break; }
    case 'beam': { const [x2, y2] = ahead(f.reach + 128); e.tel = { type: 'line', x: e.x, y: e.y, x2, y2, w: 77, soul }; break; }
    case 'spin': e.tel = { type: 'circle', x: e.x, y: e.y, r: 410, soul }; break;
  }
}

function execute(state, e, p, f, events) {
  const dmg = dmgOf(e);
  const soul = e.soulStrike ? SOUL_STRIKE : 0;
  e.tel = null;
  events.push({ t: 'attack', id: e.id, kind: f.attack });
  switch (f.attack) {
    case 'wave':
      shoot(state, e, dmg, soul, 50, 80, div(div(f.reach * 5, 4), 50));
      break;
    case 'shot':
      shoot(state, e, dmg, soul, 70, 35, div(f.reach * 3, 2 * 70));
      break;
    case 'lunge':
      e.ai = 'act'; e.t = 8; e.hitDone = false;
      return;
    case 'slam': {
      const cx = e.x + div(e.fx * 200, FP);
      const cy = e.y + div(e.fy * 200, FP);
      events.push({ t: 'burst', x: cx, y: cy, r: 300, el: e.el });
      if (len(p.x - cx, p.y - cy) <= 300 + p.r) strike(state, e, p, dmg, soul, events);
      break;
    }
    case 'beam': {
      const x2 = e.x + div(e.fx * (f.reach + 128), FP);
      const y2 = e.y + div(e.fy * (f.reach + 128), FP);
      events.push({ t: 'beam', x1: e.x, y1: e.y, x2, y2, el: e.el, team: 1 });
      if (distToSegment(p.x, p.y, e.x, e.y, x2, y2) <= 77 + p.r) strike(state, e, p, dmg, soul, events);
      break;
    }
    case 'spin':
      e.ai = 'act'; e.t = 15;
      return;
  }
  e.ai = 'recover';
  e.t = f.recover;
}

function act(state, e, p, f, events) {
  const dmg = dmgOf(e);
  const soul = e.soulStrike ? SOUL_STRIKE : 0;
  if (f.attack === 'lunge') {
    move(state.map, e, div(e.fx * 77, FP), div(e.fy * 77, FP));
    if (!e.hitDone && len(p.x - e.x, p.y - e.y) <= e.r + p.r) {
      e.hitDone = true;
      strike(state, e, p, dmg, soul, events);
    }
  } else if (f.attack === 'spin') {
    if (e.t % 5 === 0) {
      events.push({ t: 'burst', x: e.x, y: e.y, r: 410, el: e.el, small: true });
      if (len(p.x - e.x, p.y - e.y) <= 410 + p.r) strike(state, e, p, dmg, e.t === 15 ? soul : 0, events);
    }
  }
  if (--e.t <= 0) { e.ai = 'recover'; e.t = f.recover; }
}

/** Treffer eines Wesens an der Person, mit Lebensraub bei „zehrt“. */
function strike(state, e, p, dmg, soul, events) {
  const done = hurtPlayer(state, p, dmg, soul, e.el, events);
  if (done > 0 && e.traits.includes('zehrt')) e.hp = Math.min(e.hpMax, e.hp + div(done * 30, 100));
}

function shoot(state, e, dmg, soul, speed, r, life) {
  addEntity(state, {
    kind: 'shot', team: 1, src: e.id, el: e.el,
    x: e.x, y: e.y, vx: div(e.fx * speed, FP), vy: div(e.fy * speed, FP),
    r, life, dmg, soul,
    bounce: e.traits.includes('prallt') ? 2 : 0,
    pierceWalls: e.traits.includes('durchdringt'),
    pierce: false, burst: false, drain: 0, pull: false, trail: false, hits: [],
  });
}

export function addHazard(state, x, y, r, life, team, dmg, el) {
  addEntity(state, { kind: 'hazard', team, x, y, r, life, dmg, el });
}

export { EXHAUST_T };

/** Boss ruft 2 Wesen herbei, höchstens 4 gleichzeitig. */
function summon(state, e, events) {
  const alive = state.ents.filter((x) => x.kind === 'creature' && x.summoned && x.ai !== 'gone').length;
  if (alive >= 4) return;
  for (let i = 0; i < 2; i++) {
    const bs = generateCreature(mix(e.look, state.tick + i), { rank: Math.max(1, e.rank - 3), fixed: { form: e.summon[0], el: e.summon[1], husk: e.husk, rarity: 'gewoehnlich', soulStrike: false } });
    const c = spawnCreature(state, bs, e.x + (i ? 200 : -200), e.y + 100);
    c.room = e.room;
    c.ai = 'chase';
    c.summoned = true;
  }
  events.push({ t: 'summon', x: e.x, y: e.y, el: e.el });
}

/** Seelenwelle des Bosses: großer Kreis, kostet Leben und Seele. */
function nova(state, e, p, events) {
  e.nova = false;
  e.tel = null;
  events.push({ t: 'burst', x: e.x, y: e.y, r: 640, el: e.el, soul: true });
  if (len(p.x - e.x, p.y - e.y) <= 640 + p.r) hurtPlayer(state, p, dmgOf(e), 15, e.el, events);
  e.ai = 'recover';
  e.t = 45;
}
