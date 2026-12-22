// Isometrische Darstellung mit Canvas 2D.
// Liest den Zustand der Simulation nur. Gleitkomma ist hier erlaubt.

import { FP } from '../sim/fixed.js';
import { creatureLook } from '../gen/creature.js';

const TW = 64;          // Kachelbreite in Pixel bei Zoom 1
const TH = 32;          // Kachelhöhe
const WALL_H = 44;      // Wandhöhe
const SQ2 = Math.SQRT2;
const TAU = Math.PI * 2;

const EL_COLOR = {
  frost: [127, 212, 255],
  glut: [255, 122, 69],
  funke: [255, 224, 102],
  moder: [155, 227, 107],
  body: [236, 230, 245],
};
export const EL_CSS = Object.fromEntries(Object.entries(EL_COLOR).map(([k, v]) => [k, `rgb(${v})`]));
const SOUL = [168, 121, 255];
const ACC = [95, 240, 216];

/** Grundfarbe des Rumpfs je Hülle. */
const HUSK_COLOR = {
  schleim: [60, 110, 90],
  ratte: [90, 70, 60],
  knochen: [170, 160, 140],
  wachs: [150, 120, 60],
};

/** Welt (Festkomma) → Bildschirm relativ zum Ursprung, Zoom 1. */
function iso(x, y) {
  return [((x - y) * TW) / 2 / FP, ((x + y) * TH) / 2 / FP];
}

const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let dpr = 1;
  let scale = 1;
  let floor = null;
  let floorKey = null;
  let wallSprite = null;
  const glowCache = new Map();
  const lookCache = new Map();
  const fx = [];
  let renderScale = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2) * renderScale;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    scale = Math.max(0.8, Math.min(2.2, canvas.clientHeight / 380)) * dpr;
    wallSprite = null;
  }

  function setRenderScale(s) {
    if (s !== renderScale) { renderScale = s; resize(); }
  }

  function glow(rgb, size) {
    const key = rgb.join(',') + ':' + size;
    let c = glowCache.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = size * 2;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size, size, 0, size, size, size);
    grad.addColorStop(0, `rgba(${rgb},0.85)`);
    grad.addColorStop(0.35, `rgba(${rgb},0.35)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size * 2, size * 2);
    glowCache.set(key, c);
    return c;
  }

  function addGlow(rgb, x, y, d) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow(rgb, 32), x - d / 2, y - d / 2, d, d);
    ctx.globalCompositeOperation = 'source-over';
  }

  function look(seed) {
    let l = lookCache.get(seed);
    if (!l) { l = creatureLook(seed); lookCache.set(seed, l); }
    return l;
  }

  function buildFloor(map, rift) {
    const S = 2;
    const w = (map.w + map.h) * (TW / 2);
    const h = (map.w + map.h) * (TH / 2);
    const c = document.createElement('canvas');
    c.width = w * S;
    c.height = h * S;
    const g = c.getContext('2d');
    g.scale(S, S);
    const ox = map.h * (TW / 2);
    g.fillStyle = '#120d1c';
    g.fillRect(0, 0, w, h);
    const hue = rift === 'tutorial' ? 30 : 265;
    const sat = rift === 'tutorial' ? 12 : 22;
    for (let ty = 0; ty < map.h; ty++) {
      for (let tx = 0; tx < map.w; tx++) {
        if (map.tiles[ty * map.w + tx]) continue;
        const sx = ox + (tx - ty) * (TW / 2);
        const sy = (tx + ty) * (TH / 2);
        const v = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
        g.fillStyle = `hsl(${hue} ${sat}% ${15 + (v % 5)}%)`;
        g.beginPath();
        g.moveTo(sx, sy); g.lineTo(sx + TW / 2, sy + TH / 2); g.lineTo(sx, sy + TH); g.lineTo(sx - TW / 2, sy + TH / 2);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.35)';
        g.lineWidth = 1;
        g.stroke();
        if (v % 11 === 0) {
          g.strokeStyle = 'rgba(95,240,216,0.55)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(sx - 10, sy + 10); g.lineTo(sx + 2, sy + 15); g.lineTo(sx - 2, sy + 20); g.lineTo(sx + 12, sy + 24);
          g.stroke();
        }
      }
    }
    return { canvas: c, ox, S };
  }

  function buildWallSprite() {
    const s = scale;
    const w = TW * s;
    const h = (TH + WALL_H) * s;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w) + 2;
    c.height = Math.ceil(h) + 2;
    const g = c.getContext('2d');
    g.translate(1 + w / 2, 1);
    g.scale(s, s);
    g.fillStyle = '#3a2d55';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(TW / 2, TH / 2); g.lineTo(0, TH); g.lineTo(-TW / 2, TH / 2); g.closePath(); g.fill();
    g.fillStyle = '#271d3b';
    g.beginPath(); g.moveTo(-TW / 2, TH / 2); g.lineTo(0, TH); g.lineTo(0, TH + WALL_H); g.lineTo(-TW / 2, TH / 2 + WALL_H); g.closePath(); g.fill();
    g.fillStyle = '#1e1630';
    g.beginPath(); g.moveTo(TW / 2, TH / 2); g.lineTo(0, TH); g.lineTo(0, TH + WALL_H); g.lineTo(TW / 2, TH / 2 + WALL_H); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(168,121,255,0.35)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(-TW / 2, TH / 2); g.lineTo(0, 0); g.lineTo(TW / 2, TH / 2); g.stroke();
    return c;
  }

  let toScreen = null;

  /**
   * Zeichnet ein Bild.
   * @param prev Map id → [x, y] vom vorigen Tick
   * @param alpha 0..1 Anteil bis zum nächsten Tick
   * @param preview Zielvorschau oder null
   * @param bindable Wesen, das gerade gebannt werden kann, oder null
   */
  function draw(state, prev, alpha, preview, timeMs, bindable) {
    const { map } = state;
    const key = `${state.seed}:${state.rift}:${state.layer}`;
    if (floorKey !== key) { floor = buildFloor(map, state.rift); floorKey = key; }
    if (!wallSprite) wallSprite = buildWallSprite();

    const pos = (e) => {
      const p = prev.get(e.id);
      if (!p) return [e.x, e.y];
      const dx = e.x - p[0];
      const dy = e.y - p[1];
      if (Math.abs(dx) > 2 * FP || Math.abs(dy) > 2 * FP) return [e.x, e.y];
      return [p[0] + dx * alpha, p[1] + dy * alpha];
    };

    const player = state.ents.find((e) => e.id === state.playerId);
    const [px, py] = pos(player);
    const [psx, psy] = iso(px, py);
    const camX = canvas.width / 2 - psx * scale;
    const camY = canvas.height * 0.55 - psy * scale;
    toScreen = (x, y) => {
      const [sx, sy] = iso(x, y);
      return [camX + sx * scale, camY + sy * scale];
    };

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b0812';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(floor.canvas, camX - floor.ox * scale, camY, (floor.canvas.width / floor.S) * scale, (floor.canvas.height / floor.S) * scale);

    // Bodenebene: Flächen, Tore, Ansagen, Zielvorschau
    for (const e of state.ents) {
      if (e.kind === 'hazard') {
        const c = EL_COLOR[e.el] || EL_COLOR.body;
        const a = 0.18 + 0.06 * Math.sin(timeMs / 150 + e.id);
        groundCircle(e.x, e.y, e.r, rgba(c, a), rgba(c, 0.5));
      } else if (e.kind === 'portal') {
        drawPortal(e, timeMs);
      } else if (e.kind === 'creature' && e.tel) {
        drawTelegraph(e.tel, e.ai === 'windup' ? 1 - e.t / 25 : 1);
      }
    }
    if (preview) drawPreview(preview, player);

    // Wände und Figuren nach Tiefe sortiert
    const items = [];
    for (let ty = 0; ty < map.h; ty++) {
      for (let tx = 0; tx < map.w; tx++) {
        if (map.tiles[ty * map.w + tx]) items.push({ d: (tx + ty + 1) * FP, wall: true, tx, ty });
      }
    }
    for (const e of state.ents) {
      if (e.kind === 'hazard' || e.kind === 'portal') continue;
      const [x, y] = pos(e);
      items.push({ d: x + y, e, x, y });
    }
    items.sort((a, b) => a.d - b.d);

    const margin = 140 * scale;
    for (const it of items) {
      if (it.wall) {
        const [sx, sy] = toScreen(it.tx * FP, it.ty * FP);
        if (sx < -margin || sx > canvas.width + margin || sy < -margin || sy > canvas.height + margin) continue;
        ctx.drawImage(wallSprite, sx - wallSprite.width / 2, sy - WALL_H * scale - 1);
        continue;
      }
      const [sx, sy] = toScreen(it.x, it.y);
      if (sx < -margin || sx > canvas.width + margin || sy < -margin || sy > canvas.height + margin) continue;
      const e = it.e;
      if (e.kind === 'player') drawPlayer(e, sx, sy, timeMs);
      else if (e.kind === 'creature') drawCreature(e, sx, sy, timeMs, bindable && bindable.id === e.id);
      else if (e.kind === 'shot') drawShot(e, sx, sy, timeMs);
    }

    // Leuchtfaden beim Bannen
    if (player.bind) {
      const c = state.ents.find((e) => e.id === player.bind.target);
      if (c) drawBindThread(player, c, pos, timeMs);
    }
    drawFx(timeMs);
  }

  function groundCircle(x, y, r, fill, stroke, lw = 2) {
    const [sx, sy] = toScreen(x, y);
    const rx = ((r * TW) / 2 / FP) * SQ2 * scale;
    const ry = ((r * TH) / 2 / FP) * SQ2 * scale;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw * scale; ctx.stroke(); }
  }

  function groundLine(x1, y1, x2, y2, w, color, alpha) {
    const [ax, ay] = toScreen(x1, y1);
    const [bx, by] = toScreen(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(4, (w * TW) / FP) * scale;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawTelegraph(tel, k) {
    const c = tel.soul ? SOUL : [255, 70, 120];
    const a = 0.12 + 0.2 * Math.max(0, Math.min(1, k));
    if (tel.type === 'circle') groundCircle(tel.x, tel.y, tel.r, rgba(c, a), rgba(c, 0.85));
    else {
      groundLine(tel.x, tel.y, tel.x2, tel.y2, tel.w * 2, rgba(c, 1), a + 0.05);
      groundLine(tel.x, tel.y, tel.x2, tel.y2, 4, rgba(c, 1), 0.8);
    }
  }

  function drawPortal(e, time) {
    const c = e.to === 'anchor' ? ACC : SOUL;
    const pulse = 0.5 + 0.5 * Math.sin(time / 300);
    groundCircle(e.x, e.y, e.r, rgba(c, 0.15 + 0.15 * pulse), rgba(c, 0.95), 3);
    const [sx, sy] = toScreen(e.x, e.y);
    const s = scale;
    addGlow(c, sx, sy - 24 * s, 90 * s);
    ctx.strokeStyle = rgba(c, 1);
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    if (e.to === 'anchor') {
      // Anker: Schaft, Querbalken, Bogen
      ctx.moveTo(sx, sy - 44 * s); ctx.lineTo(sx, sy - 12 * s);
      ctx.moveTo(sx - 8 * s, sy - 36 * s); ctx.lineTo(sx + 8 * s, sy - 36 * s);
      ctx.moveTo(sx - 12 * s, sy - 20 * s); ctx.quadraticCurveTo(sx, sy - 4 * s, sx + 12 * s, sy - 20 * s);
    } else {
      // Pfeil nach unten: tiefer
      ctx.moveTo(sx, sy - 46 * s); ctx.lineTo(sx, sy - 12 * s);
      ctx.moveTo(sx - 10 * s, sy - 22 * s); ctx.lineTo(sx, sy - 12 * s); ctx.lineTo(sx + 10 * s, sy - 22 * s);
    }
    ctx.stroke();
  }

  function drawPreview(pv, player) {
    const c = EL_COLOR[pv.el] || EL_COLOR.frost;
    const fill = rgba(c, 0.14);
    const stroke = rgba(c, 0.9);
    if (pv.kind === 'self') groundCircle(player.x, player.y, pv.range, fill, stroke);
    else if (pv.kind === 'point') {
      groundCircle(player.x, player.y, pv.range, null, rgba(c, 0.3));
      groundCircle(pv.aim[0], pv.aim[1], pv.radius, fill, stroke);
    } else {
      groundLine(player.x, player.y, pv.aim[0], pv.aim[1], 20, stroke, 0.35);
      groundLine(player.x, player.y, pv.aim[0], pv.aim[1], 4, stroke, 1);
    }
  }

  function shadow(sx, sy, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * scale, r * 0.5 * scale, 0, 0, TAU);
    ctx.fill();
  }

  function drawPlayer(p, sx, sy, time) {
    const s = scale;
    let lift = 0;
    if (p.leap) lift = Math.sin((p.leap.t / p.leap.T) * Math.PI) * 40 * s;
    shadow(sx, sy, 14);
    const chest = p.abs.find(Boolean);
    const rgb = chest ? EL_COLOR[chest.el] : EL_COLOR.body;
    if (p.whirl > 0) {
      const k = 1 - p.whirl / 10;
      ctx.strokeStyle = rgba(rgb, 1 - k);
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 110 * k * s, 55 * k * s, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = p.dodge > 0 ? 0.45 : 1;
    const y = sy - lift;
    ctx.fillStyle = '#2f6f78';
    ctx.beginPath(); ctx.moveTo(sx, y - 34 * s); ctx.lineTo(sx + 11 * s, y - 2 * s); ctx.lineTo(sx - 11 * s, y - 2 * s); ctx.closePath(); ctx.fill();
    addGlow(rgb, sx, y - 22 * s, 20 * s);
    ctx.fillStyle = '#e9d8c4';
    ctx.beginPath(); ctx.arc(sx, y - 38 * s, 6 * s, 0, TAU); ctx.fill();
    // Schild am Arm (Klingenwacht)
    ctx.fillStyle = '#4b5d7a';
    ctx.beginPath(); ctx.ellipse(sx - 10 * s, y - 18 * s, 5 * s, 8 * s, 0, 0, TAU); ctx.fill();
    const [fsx, fsy] = iso(p.fx, p.fy);
    const fl = Math.hypot(fsx, fsy) || 1;
    let ang = Math.atan2(fsy / fl, fsx / fl);
    if (p.atkAnim > 0) ang += (p.atkAnim / 8 - 0.5) * 2.2;
    const hx = sx + Math.cos(ang) * 8 * s;
    const hy = y - 18 * s + Math.sin(ang) * 4 * s;
    ctx.strokeStyle = '#d8e2f0';
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(ang) * 26 * s, hy + Math.sin(ang) * 13 * s); ctx.stroke();
    if (p.atkAnim > 4) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 6 * s;
      ctx.beginPath(); ctx.ellipse(sx, y - 12 * s, 34 * s, 17 * s, 0, ang - 1, ang + 1); ctx.stroke();
    }
    if (p.shield > 0) {
      const c = EL_COLOR[p.shieldEl] || EL_COLOR.body;
      ctx.fillStyle = rgba(c, 0.12);
      ctx.strokeStyle = rgba(c, 0.8);
      ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.ellipse(sx, y - 20 * s, 24 * s, 30 * s, 0, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawCreature(e, sx, sy, time, isBindable) {
    const s = scale;
    const L = look(e.look);
    const rgb = EL_COLOR[e.el] || EL_COLOR.frost;
    const husk = HUSK_COLOR[e.husk] || [80, 80, 110];
    const size = e.r / 90;
    const bw = 22 * (L.body / 100) * size;
    const bh = 16 * (L.height / 100) * size;
    const exhausted = e.ai === 'exhausted';
    let squash = 1;
    if (e.ai === 'windup') squash = 0.75;
    if (e.ai === 'act') squash = 1.2;
    const wob = exhausted ? Math.sin(time / 90 + e.id) * 4 * s : 0;
    const bob = Math.sin(time / 180 + e.id) * 2 * s;
    const hover = e.form === 'flatterer' ? 18 * s : 0;
    shadow(sx, sy, bw);
    const cx = sx + wob;
    const cy = sy - (bh + 10) * s - hover + bob;
    const fill = `rgba(${(husk[0] * 0.6 + rgb[0] * 0.25) | 0},${(husk[1] * 0.6 + rgb[1] * 0.25) | 0},${(husk[2] * 0.6 + rgb[2] * 0.25) | 0},${e.husk === 'schleim' ? 0.65 : 0.85})`;
    const [fsx, fsy] = iso(e.fx, e.fy);
    const fl = Math.hypot(fsx, fsy) || 1;
    const dirX = fsx / fl;
    const dirY = fsy / fl;

    if (exhausted) {
      const k = 0.5 + 0.5 * Math.sin(time / 120);
      groundCircle(e.x, e.y, e.r + 40, rgba([247, 228, 99], 0.08 + 0.1 * k), rgba([247, 228, 99], 0.6));
    }
    if (isBindable) groundCircle(e.x, e.y, e.r + 70, null, rgba(ACC, 0.9), 3);
    if (e.rarity === 'alt') groundCircle(e.x, e.y, e.r + 20, null, 'rgba(255,215,120,0.7)', 2);

    ctx.lineCap = 'round';
    switch (e.form) {
      case 'kriecher': {
        ctx.strokeStyle = rgba(rgb, 0.5);
        ctx.lineWidth = 2 * s;
        for (let i = 0; i < 6; i++) {
          const side = i % 2 ? 1 : -1;
          const o = ((i >> 1) - 1) * bw * 0.5;
          const st = Math.sin(time / 90 + i) * 2;
          ctx.beginPath(); ctx.moveTo(cx + o * s * 0.6, cy + bh * 0.4 * s); ctx.lineTo(cx + o * s + st * s, sy + side * 2 * s); ctx.stroke();
        }
        body(cx, cy + bh * 0.4 * s, bw * 1.4, bh * 0.55, squash, fill, rgb);
        break;
      }
      case 'flatterer': {
        const flap = Math.sin(time / 70 + e.id) * 0.6;
        ctx.fillStyle = rgba(rgb, 0.35);
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + side * bw * 2.2 * s, cy - (10 + flap * 14) * s);
          ctx.lineTo(cx + side * bw * 1.4 * s, cy + 6 * s);
          ctx.closePath();
          ctx.fill();
        }
        body(cx, cy, bw * 0.8, bh * 0.8, squash, fill, rgb);
        break;
      }
      case 'panzerer': {
        body(cx, cy, bw * 1.2, bh * 1.1, squash, fill, rgb);
        // Schild vorn
        ctx.fillStyle = `rgba(${husk.map((v) => Math.min(255, v + 40)).join(',')},0.95)`;
        ctx.strokeStyle = rgba(rgb, 0.9);
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.ellipse(cx + dirX * bw * 0.9 * s, cy + dirY * bh * 0.5 * s, bw * 0.5 * s, bh * 0.9 * s, 0, 0, TAU);
        ctx.fill(); ctx.stroke();
        break;
      }
      case 'schlaengler': {
        for (let i = 4; i >= 1; i--) {
          const wav = Math.sin(time / 120 + i) * 4 * s;
          const kx = cx - dirX * i * 9 * s - dirY * wav;
          const ky = cy - dirY * i * 5 * s + dirX * wav * 0.5 + i * 2 * s;
          body(kx, ky, bw * (0.7 - i * 0.08), bh * (0.6 - i * 0.06), 1, fill, rgb, false);
        }
        body(cx, cy, bw * 0.8, bh * 0.7, squash, fill, rgb);
        break;
      }
      case 'wirbler': {
        const rot = time / (e.ai === 'act' ? 40 : 200);
        ctx.strokeStyle = rgba(rgb, 0.8);
        ctx.lineWidth = 3 * s;
        for (let i = 0; i < 3; i++) {
          const a = rot + (i * TAU) / 3;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * bw * 0.6 * s, cy + Math.sin(a) * bh * 0.4 * s);
          ctx.lineTo(cx + Math.cos(a + 0.5) * bw * 1.7 * s, cy + Math.sin(a + 0.5) * bh * 1.0 * s);
          ctx.stroke();
        }
        body(cx, cy, bw, bh, squash, fill, rgb);
        break;
      }
      default: { // springer
        ctx.strokeStyle = rgba(rgb, 0.55);
        ctx.lineWidth = 2.5 * s;
        for (let i = 0; i < L.legs; i++) {
          const side = i % 2 ? 1 : -1;
          const k = Math.floor(i / 2) / Math.max(1, L.legs / 2 - 1) - 0.5;
          const st = Math.sin(time / 120 + i) * 3;
          ctx.beginPath();
          ctx.moveTo(cx + side * bw * 0.4 * s, cy + bh * 0.3 * s);
          ctx.lineTo(cx + side * (bw * 0.6 + L.legLen * 0.3) * s, cy + (bh * 0.2 + k * 6) * s);
          ctx.lineTo(cx + side * (bw * 0.5 + L.legLen * 0.35) * s + st * s, sy - 1 * s);
          ctx.stroke();
        }
        body(cx, cy, bw, bh, squash, fill, rgb);
      }
    }
    // Hüllen-Merkmal
    if (e.husk === 'ratte' || e.husk === 'knochen') {
      ctx.fillStyle = e.husk === 'knochen' ? 'rgba(235,225,200,0.9)' : rgba(rgb, 0.85);
      const n = 2 + L.spikes;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (1.15 + (0.7 * (i + 0.5)) / n);
        const bx = cx + Math.cos(a) * bw * s;
        const by = cy + Math.sin(a) * bh * s;
        ctx.beginPath();
        ctx.moveTo(bx - 3 * s, by + 2 * s); ctx.lineTo(bx + Math.cos(a) * 8 * s, by + Math.sin(a) * 8 * s); ctx.lineTo(bx + 3 * s, by + 2 * s);
        ctx.fill();
      }
    } else if (e.husk === 'wachs') {
      ctx.fillStyle = 'rgba(240,200,120,0.8)';
      for (let i = 0; i < 3; i++) {
        const dx = (i - 1) * bw * 0.5 * s;
        ctx.beginPath(); ctx.ellipse(cx + dx, cy + bh * 0.8 * s + i * s, 2 * s, 4 * s, 0, 0, TAU); ctx.fill();
      }
    }
    // Augen
    const ex = cx + dirX * bw * 0.45 * s;
    const ey = cy - bh * 0.2 * s + dirY * bh * 0.3 * s;
    ctx.fillStyle = e.ai === 'windup' ? (e.soulStrike ? rgba(SOUL, 1) : '#ff4678') : exhausted ? '#f7e463' : '#f4fbff';
    for (let i = 0; i < L.eyes; i++) {
      const o = (i - (L.eyes - 1) / 2) * 5 * s;
      ctx.beginPath(); ctx.arc(ex + o, ey, 1.8 * s, 0, TAU); ctx.fill();
    }
    // Lebensbalken
    if (e.hp < e.hpMax) {
      const w = 30 * s;
      const top = cy - (bh + 14) * s;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(cx - w / 2, top, w, 4 * s);
      ctx.fillStyle = exhausted ? '#f7e463' : '#ff6b8a';
      ctx.fillRect(cx - w / 2, top, (w * Math.max(0, e.hp)) / e.hpMax, 4 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(cx - w / 2 + w / 4, top, 1, 4 * s);
    }
    // Zustände
    if (e.st.burn > 0) addGlow(EL_COLOR.glut, cx, cy - bh * s, 18 * s);
    if (e.st.slow > 0) { ctx.strokeStyle = rgba(EL_COLOR.frost, 0.7); ctx.lineWidth = 1.5 * s; ctx.strokeRect(cx - bw * s, cy - bh * s, bw * 2 * s, bh * 2 * s); }
  }

  function body(x, y, w, h, squash, fill, rgb, lit = true) {
    const s = scale;
    if (lit) addGlow(rgb, x, y, w * 3 * s);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, (w * s) / squash, h * s * squash, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = rgba(rgb, 0.9);
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();
  }

  function drawShot(e, sx, sy, time) {
    const s = scale;
    const rgb = EL_COLOR[e.el] || EL_COLOR.frost;
    if (e.wave) {
      const k = 0.5 + 0.5 * Math.sin(time / 60);
      ctx.strokeStyle = rgba(rgb, 0.8);
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.ellipse(sx, sy, (e.r / 4 + k * 4) * s, (e.r / 8 + k * 2) * s, 0, 0, TAU);
      ctx.stroke();
      addGlow(rgb, sx, sy - 4 * s, (e.r / 2) * s);
      return;
    }
    const g = Math.max(14, e.r / 2) * s;
    addGlow(e.soul ? SOUL : rgb, sx, sy - 16 * s, g * 2);
  }

  function drawBindThread(p, c, pos, time) {
    const [px, py] = pos(p);
    const [cx, cy] = pos(c);
    const [ax, ay] = toScreen(px, py);
    const [bx, by] = toScreen(cx, cy);
    const s = scale;
    ctx.strokeStyle = rgba(ACC, 0.9);
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const x = ax + (bx - ax) * k;
      const y = ay - 22 * s + (by - ay) * k + Math.sin(k * 9 + time / 60) * 4 * s * Math.sin(k * Math.PI);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    addGlow(ACC, bx, by - 22 * s, 40 * s);
  }

  function pushEvents(events, timeMs) {
    for (const ev of events) {
      if (ev.t === 'hit') {
        fx.push({ kind: 'num', x: ev.x, y: ev.y, v: ev.dmg, el: ev.el, t0: timeMs, life: 700, jx: (Math.random() - 0.5) * 16 });
      } else if (ev.t === 'shattered') {
        for (let i = 0; i < 16; i++) fx.push({ kind: 'spark', x: ev.x, y: ev.y, a: (i / 16) * TAU, el: ev.el, t0: timeMs, life: 650 });
      } else if (ev.t === 'bound') {
        fx.push({ kind: 'implode', x: ev.x, y: ev.y, el: ev.el, t0: timeMs, life: 600 });
      } else if (ev.t === 'impact' || ev.t === 'burst') {
        if (!ev.small) fx.push({ kind: 'ring', x: ev.x, y: ev.y, r: ev.r || 384, el: ev.el, t0: timeMs, life: 350 });
      } else if (ev.t === 'beam') {
        fx.push({ kind: 'beam', x: ev.x1, y: ev.y1, x2: ev.x2, y2: ev.y2, el: ev.el, t0: timeMs, life: 250 });
      } else if (ev.t === 'chain') {
        fx.push({ kind: 'beam', x: ev.x1, y: ev.y1, x2: ev.x2, y2: ev.y2, el: 'funke', t0: timeMs, life: 200, thin: true });
      } else if (ev.t === 'exhausted') {
        fx.push({ kind: 'ring', x: ev.x, y: ev.y, r: 200, el: 'funke', t0: timeMs, life: 400 });
      }
    }
    if (fx.length > 240) fx.splice(0, fx.length - 240);
  }

  function drawFx(time) {
    const s = scale;
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i];
      const k = (time - f.t0) / f.life;
      if (k >= 1) { fx.splice(i, 1); continue; }
      const c = EL_COLOR[f.el] || EL_COLOR.body;
      const [sx, sy] = toScreen(f.x, f.y);
      ctx.globalAlpha = 1 - k;
      if (f.kind === 'num') {
        ctx.font = `600 ${Math.round(13 * s)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = f.el === 'body' ? '#ece6f5' : rgba(c, 1);
        ctx.fillText(String(f.v), sx + f.jx * s, sy - (40 + k * 30) * s);
      } else if (f.kind === 'spark') {
        ctx.fillStyle = rgba(c, 1);
        const d = k * 46 * s;
        ctx.fillRect(sx + Math.cos(f.a) * d, sy - 20 * s + Math.sin(f.a) * d * 0.5 - k * 20 * s, 3 * s, 3 * s);
      } else if (f.kind === 'implode') {
        ctx.strokeStyle = rgba(ACC, 1);
        ctx.lineWidth = 3 * s;
        ctx.beginPath(); ctx.ellipse(sx, sy - 20 * s, 60 * (1 - k) * s, 30 * (1 - k) * s, 0, 0, TAU); ctx.stroke();
        addGlow(c, sx, sy - 20 * s, 60 * (1 - k) * s);
      } else if (f.kind === 'ring') {
        groundCircle(f.x, f.y, f.r * (0.4 + 0.6 * k), null, rgba(c, 1), 3);
      } else if (f.kind === 'beam') {
        const [bx, by] = toScreen(f.x2, f.y2);
        ctx.strokeStyle = rgba(c, 1);
        ctx.lineWidth = (f.thin ? 2 : 8) * s * (1 - k);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx, sy - 18 * s); ctx.lineTo(bx, by - 18 * s); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  function screenToWorld(cssX, cssY, player) {
    const dx = (cssX * dpr - canvas.width / 2) / scale;
    const dy = (cssY * dpr - canvas.height * 0.55) / scale;
    const wx = (dx / (TW / 2) + dy / (TH / 2)) / 2;
    const wy = (dy / (TH / 2) - dx / (TW / 2)) / 2;
    return [Math.round(player.x + wx * FP), Math.round(player.y + wy * FP)];
  }

  function screenDirToWorld(dx, dy) {
    const wx = dx / (TW / 2) + dy / (TH / 2);
    const wy = dy / (TH / 2) - dx / (TW / 2);
    const l = Math.hypot(wx, wy) || 1;
    return [wx / l, wy / l];
  }

  function pixelsPerTile() {
    return (TW / 2) * SQ2 * (scale / dpr);
  }

  resize();
  return { resize, draw, pushEvents, screenToWorld, screenDirToWorld, pixelsPerTile, setRenderScale };
}
