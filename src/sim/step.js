// Ein Tick der Simulation (1/30 s).
// Deterministisch: kein Math.random, keine Uhrzeit, nur Ganzzahlen.
// step verändert den Zustand an Ort und Stelle (schneller als Kopieren)
// und liefert die Ereignisse dieses Ticks.

import { FP, div, len, norm, clamp, ticks } from './fixed.js';
import { next, range } from './rng.js';
import { isWall } from '../gen/testroom.js';
import { spawnCreature, addEntity } from './state.js';

// Werte für M1. Startwerte für das Balancing, siehe docs/spiel.md.
const P_SPEED = 34;              // 4 Kacheln/s
const DODGE_T = ticks(4);        // 0,4 s
const DODGE_SPEED = 85;          // 10 Kacheln/s
const DODGE_CD = ticks(30);      // 3 s
const ATK_CD = ticks(5);         // 0,5 s
const ATK_RANGE = 333;           // 1,3 Kacheln
const ATK_DMG = 20;
const ASSIST_RANGE = 5 * FP;     // Zielhilfe
const CD_FROM_HIT = 4;           // Waffentreffer senkt Abklingzeit um 0,15 s (4,5 Ticks, abgerundet)

export const CRYSTALS = [
  { kind: 'shot', aim: 'dir', range: 7 * FP, dmg: 40, cd: ticks(20), speed: 102, r: 40 },
  { kind: 'whirl', aim: 'self', range: 2 * FP, dmg: 30, cd: ticks(50) },
  { kind: 'leap', aim: 'point', range: 4 * FP, dmg: 45, cd: ticks(60), radius: 384, t: 9 },
];

const C_SPEED = 21;              // 2,5 Kacheln/s
const C_AGGRO = 14 * FP;        // Testraum: das Wesen bemerkt die Person fast überall
const C_REACH = 460;             // ab hier holt das Wesen aus
const C_WINDUP = 18;
const C_LUNGE = 8;
const C_LUNGE_SPEED = 77;
const C_RECOVER = 24;
const C_DMG = 12;
const C_RESPAWN = ticks(30);

/** Waffenanteil in Prozent: 20 % + 10 % je Level Vorsprung, höchstens 100 %. */
export function weaponShare(level, rank) {
  return clamp(20 + 10 * (level - rank), 20, 100);
}

export function step(state, commands = []) {
  const events = [];
  const p = state.ents.find((e) => e.id === state.playerId);
  for (const c of commands) applyCommand(state, p, c, events);

  updatePlayer(state, p, events);
  for (const e of state.ents) {
    if (e.kind === 'creature') updateCreature(state, e, p, events);
  }
  for (const e of state.ents) {
    if (e.kind === 'shot') updateShot(state, e, p, events);
  }
  separate(state);
  if (state.stress) stressShots(state);

  state.ents = state.ents.filter((e) => !e.dead);
  state.tick++;
  return { state, events };
}

function applyCommand(state, p, c, events) {
  if (c.actor !== 0) return;
  switch (c.t) {
    case 'move': {
      const [x, y] = c.dir;
      const l = len(x, y);
      // Länge bis FP erlaubt halbe Geschwindigkeit bei halbem Ausschlag.
      if (l > FP) [p.mx, p.my] = norm(x, y);
      else { p.mx = x | 0; p.my = y | 0; }
      break;
    }
    case 'attack':
      p.atkHeld = !!c.on;
      break;
    case 'dodge':
      if (p.dodgeCd === 0 && !p.leap) {
        const [dx, dy] = (p.mx || p.my) ? norm(p.mx, p.my) : [p.fx, p.fy];
        p.ddx = dx; p.ddy = dy;
        p.dodge = DODGE_T;
        p.dodgeCd = DODGE_CD;
        events.push({ t: 'dodge' });
      }
      break;
    case 'crystal':
      castCrystal(state, p, c.slot | 0, c.aim, events);
      break;
  }
}

function castCrystal(state, p, slot, aim, events) {
  const k = CRYSTALS[slot];
  if (!k || p.cd[slot] > 0 || p.leap || p.dodge) return;
  let [ax, ay] = aim ? [aim[0] | 0, aim[1] | 0] : autoAim(state, p, k);
  let dx = ax - p.x;
  let dy = ay - p.y;
  if (dx === 0 && dy === 0) { dx = p.fx; dy = p.fy; }
  const [nx, ny] = norm(dx, dy);
  p.fx = nx; p.fy = ny;
  p.cd[slot] = k.cd;
  p.cdMax[slot] = k.cd;
  events.push({ t: 'cast', slot, kind: k.kind });
  if (k.kind === 'shot') {
    addEntity(state, {
      kind: 'shot', team: 0, el: 'frost',
      x: p.x + div(nx * p.r, FP), y: p.y + div(ny * p.r, FP),
      vx: div(nx * k.speed, FP), vy: div(ny * k.speed, FP),
      r: k.r, life: div(k.range, k.speed), dmg: k.dmg,
    });
  } else if (k.kind === 'whirl') {
    p.whirl = 10;
    for (const e of state.ents) {
      if (e.kind === 'creature' && e.ai !== 'gone' && len(e.x - p.x, e.y - p.y) <= k.range + e.r) {
        damage(state, e, k.dmg, 'frost', events);
      }
    }
  } else if (k.kind === 'leap') {
    const l = Math.min(len(dx, dy), k.range);
    p.leap = { t: 0, sx: p.x, sy: p.y, ex: p.x + div(nx * l, FP), ey: p.y + div(ny * l, FP) };
  }
}

/** Zielpunkt für Fähigkeiten ohne Zielen: das nächste Wesen, sonst geradeaus. */
function autoAim(state, p, k) {
  const t = nearestCreature(state, p, k.range + FP, true);
  if (t) return [t.x, t.y];
  return [p.x + div(p.fx * k.range, FP), p.y + div(p.fy * k.range, FP)];
}

function nearestCreature(state, p, maxDist, preferFront) {
  let best = null;
  let bestScore = Infinity;
  for (const e of state.ents) {
    if (e.kind !== 'creature' || e.ai === 'gone') continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = len(dx, dy);
    if (d > maxDist) continue;
    // Wesen hinter der Person zählen doppelt so weit.
    const behind = preferFront && dx * p.fx + dy * p.fy < 0;
    const score = behind ? d * 2 : d;
    if (score < bestScore) { bestScore = score; best = e; }
  }
  return best;
}

function updatePlayer(state, p, events) {
  if (p.atkCd > 0) p.atkCd--;
  if (p.atkAnim > 0) p.atkAnim--;
  if (p.dodgeCd > 0) p.dodgeCd--;
  if (p.whirl > 0) p.whirl--;
  for (let i = 0; i < p.cd.length; i++) if (p.cd[i] > 0) p.cd[i]--;

  if (p.leap) {
    const L = p.leap;
    const k = CRYSTALS[2];
    L.t++;
    p.x = L.sx + div((L.ex - L.sx) * L.t, k.t);
    p.y = L.sy + div((L.ey - L.sy) * L.t, k.t);
    if (L.t >= k.t) {
      p.leap = null;
      unstick(state, p);
      events.push({ t: 'impact', x: p.x, y: p.y });
      for (const e of state.ents) {
        if (e.kind === 'creature' && e.ai !== 'gone' && len(e.x - p.x, e.y - p.y) <= k.radius + e.r) {
          damage(state, e, k.dmg, 'frost', events);
        }
      }
    }
    return;
  }

  if (p.dodge > 0) {
    p.dodge--;
    move(state.map, p, div(p.ddx * DODGE_SPEED, FP), div(p.ddy * DODGE_SPEED, FP));
    return;
  }

  if (p.mx || p.my) {
    move(state.map, p, div(p.mx * P_SPEED, FP), div(p.my * P_SPEED, FP));
    if (!p.atkHeld) [p.fx, p.fy] = norm(p.mx, p.my);
  }

  if (p.atkHeld) {
    const t = nearestCreature(state, p, ASSIST_RANGE, true);
    if (t) [p.fx, p.fy] = norm(t.x - p.x, t.y - p.y);
    if (p.atkCd === 0) {
      p.atkCd = ATK_CD;
      p.atkAnim = 8;
      events.push({ t: 'swing' });
      let hit = false;
      for (const e of state.ents) {
        if (e.kind !== 'creature' || e.ai === 'gone') continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const d = len(dx, dy);
        if (d > ATK_RANGE + e.r) continue;
        // Bogen von 120 Grad: cos(60°) = 1/2.
        if ((dx * p.fx + dy * p.fy) * 2 < d * FP) continue;
        const dmg = div(ATK_DMG * weaponShare(p.level, e.rank), 100);
        damage(state, e, dmg, 'body', events);
        hit = true;
      }
      if (hit) for (let i = 0; i < p.cd.length; i++) p.cd[i] = Math.max(0, p.cd[i] - CD_FROM_HIT);
    }
  }
}

function updateCreature(state, e, p, events) {
  if (e.ai === 'gone') {
    if (--e.t <= 0) {
      spawnCreature(state, p, e);
      events.push({ t: 'spawn', id: e.id });
    }
    return;
  }
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const d = len(dx, dy);
  switch (e.ai) {
    case 'idle':
      if (d < C_AGGRO) e.ai = 'chase';
      break;
    case 'chase':
      if (d <= C_REACH) {
        e.ai = 'windup';
        e.t = C_WINDUP;
        e.tx = p.x; e.ty = p.y;
        [e.fx, e.fy] = norm(dx, dy);
      } else {
        [e.fx, e.fy] = norm(dx, dy);
        move(state.map, e, div(e.fx * C_SPEED, FP), div(e.fy * C_SPEED, FP));
      }
      break;
    case 'windup':
      // Ziel folgt der Person noch bis kurz vor dem Sprung.
      if (e.t > 6) { e.tx = p.x; e.ty = p.y; [e.fx, e.fy] = norm(dx, dy); }
      if (--e.t <= 0) { e.ai = 'lunge'; e.t = C_LUNGE; e.hitDone = false; }
      break;
    case 'lunge':
      move(state.map, e, div(e.fx * C_LUNGE_SPEED, FP), div(e.fy * C_LUNGE_SPEED, FP));
      if (!e.hitDone && d <= e.r + p.r && !p.dodge && !p.leap) {
        e.hitDone = true;
        hurtPlayer(state, p, C_DMG, events);
      }
      if (--e.t <= 0) { e.ai = 'recover'; e.t = C_RECOVER; }
      break;
    case 'recover':
      if (--e.t <= 0) e.ai = 'chase';
      break;
  }
}

function updateShot(state, s, p, events) {
  s.x += s.vx;
  s.y += s.vy;
  if (--s.life <= 0 || isWall(state.map, div(s.x, FP), div(s.y, FP))) {
    s.dead = true;
    return;
  }
  if (s.team === 0) {
    for (const e of state.ents) {
      if (e.kind !== 'creature' || e.ai === 'gone') continue;
      if (len(e.x - s.x, e.y - s.y) <= e.r + s.r) {
        damage(state, e, s.dmg, s.el, events);
        s.dead = true;
        return;
      }
    }
  } else if (!p.dodge && !p.leap && len(p.x - s.x, p.y - s.y) <= p.r + s.r) {
    hurtPlayer(state, p, s.dmg, events);
    s.dead = true;
  }
}

function damage(state, e, dmg, el, events) {
  e.hp -= dmg;
  events.push({ t: 'hit', id: e.id, dmg, el, x: e.x, y: e.y });
  if (e.hp <= 0) {
    e.hp = 0;
    e.ai = 'gone';
    e.t = C_RESPAWN;
    events.push({ t: 'defeated', id: e.id, x: e.x, y: e.y });
  }
}

function hurtPlayer(state, p, dmg, events) {
  p.hp -= dmg;
  events.push({ t: 'hurt', dmg });
  if (p.hp <= 0) {
    // M1: Zusammenbruch setzt nur zurück. Die echten Folgen kommen mit M2.
    p.hp = p.hpMax;
    p.x = p.start[0];
    p.y = p.start[1];
    events.push({ t: 'collapse' });
  }
}

/** Bewegt eine Figur und hält sie aus Wänden heraus, erst x, dann y. */
function move(map, e, dx, dy) {
  if (dx && !collides(map, e.x + dx, e.y, e.r)) e.x += dx;
  if (dy && !collides(map, e.x, e.y + dy, e.r)) e.y += dy;
}

function collides(map, x, y, r) {
  const x0 = div(x - r, FP);
  const x1 = div(x + r, FP);
  const y0 = div(y - r, FP);
  const y1 = div(y + r, FP);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (isWall(map, tx, ty)) return true;
    }
  }
  return false;
}

/** Nach einem Sprung in eine Wand: zum nächsten freien Punkt schieben. */
function unstick(state, p) {
  if (!collides(state.map, p.x, p.y, p.r)) return;
  for (let ring = 1; ring < 8; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (const [ox, oy] of [[i, -ring], [i, ring], [-ring, i], [ring, i]]) {
        const x = p.x + ox * 64;
        const y = p.y + oy * 64;
        if (!collides(state.map, x, y, p.r)) { p.x = x; p.y = y; return; }
      }
    }
  }
  p.x = p.start[0];
  p.y = p.start[1];
}

/** Wesen schieben sich gegenseitig weg, damit sie nicht übereinander stehen. */
function separate(state) {
  const cs = state.ents.filter((e) => e.kind === 'creature' && e.ai !== 'gone');
  for (let i = 0; i < cs.length; i++) {
    for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i];
      const b = cs[j];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const min = a.r + b.r;
      if (dx > min || dx < -min || dy > min || dy < -min) continue;
      const d = len(dx, dy);
      if (d >= min) continue;
      if (d === 0) { dx = 1; dy = 0; }
      const [nx, ny] = norm(dx, dy);
      const push = div(min - d, 2) + 1;
      move(state.map, a, -div(nx * push, FP), -div(ny * push, FP));
      move(state.map, b, div(nx * push, FP), div(ny * push, FP));
    }
  }
}

/** Belastungsprobe: Wesen feuern laufend harmlose Geschosse (etwa 200 gleichzeitig). */
function stressShots(state) {
  const cs = state.ents.filter((e) => e.kind === 'creature' && e.ai !== 'gone');
  if (cs.length === 0) return;
  for (let i = 0; i < 4; i++) {
    const c = cs[next(state.rng) % cs.length];
    const [vx, vy] = norm(range(state.rng, -100, 100), range(state.rng, -100, 100));
    addEntity(state, {
      kind: 'shot', team: 1, el: 'glut',
      x: c.x, y: c.y, vx: div(vx * 40, FP), vy: div(vy * 40, FP),
      r: 30, life: 50, dmg: 1,
    });
  }
}
