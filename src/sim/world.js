// Gemeinsame Helfer der Simulation: Figuren anlegen, bewegen, Wände.

import { FP, div, len, norm } from './fixed.js';
import { range } from './rng.js';
import { isWall } from '../gen/testroom.js';

export { isWall };

export function addEntity(state, ent) {
  ent.id = state.nextId++;
  state.ents.push(ent);
  return ent;
}

export function getPlayer(state) {
  return state.ents.find((e) => e.id === state.playerId);
}

/** Bewegt eine Figur und hält sie aus Wänden heraus, erst x, dann y. */
export function move(map, e, dx, dy) {
  if (dx && !collides(map, e.x + dx, e.y, e.r)) e.x += dx;
  if (dy && !collides(map, e.x, e.y + dy, e.r)) e.y += dy;
}

export function collides(map, x, y, r) {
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

export function wallAt(map, x, y) {
  return isWall(map, div(x, FP), div(y, FP));
}

/** Schiebt eine Figur aus einer Wand zum nächsten freien Punkt. */
export function unstick(map, e, fallback) {
  if (!collides(map, e.x, e.y, e.r)) return;
  for (let ring = 1; ring < 10; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (const [ox, oy] of [[i, -ring], [i, ring], [-ring, i], [ring, i]]) {
        const x = e.x + ox * 64;
        const y = e.y + oy * 64;
        if (!collides(map, x, y, e.r)) { e.x = x; e.y = y; return; }
      }
    }
  }
  e.x = fallback[0];
  e.y = fallback[1];
}

/** Freier Bodenpunkt mit Mindestabstand (in Kacheln) zu einem Punkt. */
export function freeSpot(state, x0, y0, minTiles) {
  const { map } = state;
  for (let i = 0; i < 60; i++) {
    const tx = range(state.rng, 1, map.w - 2);
    const ty = range(state.rng, 1, map.h - 2);
    if (isWall(map, tx, ty) || isWall(map, tx + 1, ty) || isWall(map, tx, ty + 1)) continue;
    const x = tx * FP + FP / 2;
    const y = ty * FP + FP / 2;
    const dx = div(x - x0, FP);
    const dy = div(y - y0, FP);
    if (dx * dx + dy * dy >= minTiles * minTiles) return [x, y];
  }
  return [x0, y0];
}

/** Dreht einen Vektor um einen Winkel, gegeben als cos und sin mal FP. */
export function rotate(x, y, c, s) {
  return [div(x * c - y * s, FP), div(x * s + y * c, FP)];
}
export const COS20 = 241;
export const SIN20 = 88;

/** Abstand eines Punktes zu einer Strecke (Festkomma). */
export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return len(px - ax, py - ay);
  let k = div(((px - ax) * dx + (py - ay) * dy) * 1024, l2);
  if (k < 0) k = 0;
  if (k > 1024) k = 1024;
  return len(px - (ax + div(dx * k, 1024)), py - (ay + div(dy * k, 1024)));
}

/** Wesen schieben sich gegenseitig weg. */
export function separate(state) {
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
