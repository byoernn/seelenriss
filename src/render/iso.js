// Isometrische Darstellung mit Canvas 2D.
// Liest den Zustand der Simulation nur. Gleitkomma ist hier erlaubt.

import { FP } from '../sim/fixed.js';
import { creatureLook } from '../gen/creature.js';

const TW = 64;          // Kachelbreite in Pixel bei Zoom 1
const TH = 32;          // Kachelhöhe
const WALL_H = 44;      // Wandhöhe
const SQ2 = Math.SQRT2;

const EL_COLOR = {
  frost: [127, 212, 255],
  glut: [255, 122, 69],
  body: [236, 230, 245],
};

/** Welt (Festkomma) → Bildschirm relativ zum Ursprung, Zoom 1. */
function iso(x, y) {
  return [((x - y) * TW) / 2 / FP, ((x + y) * TH) / 2 / FP];
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let dpr = 1;
  let scale = 1;
  let cssW = 0;
  let cssH = 0;
  let floor = null;      // vorgerendeter Boden
  let floorKey = null;
  let wallSprite = null;
  const glowCache = new Map();
  const lookCache = new Map();
  const fx = [];          // Schadenszahlen und Splitter
  let renderScale = 1;   // wird bei Ruckeln gesenkt

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2) * renderScale;
    cssW = canvas.clientWidth;
    cssH = canvas.clientHeight;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    // Etwa 12 Kacheln Höhe sichtbar, auf großen Bildschirmen etwas mehr Zoom.
    scale = Math.max(0.8, Math.min(2.2, cssH / 380)) * dpr;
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

  function look(seed) {
    let l = lookCache.get(seed);
    if (!l) { l = creatureLook(seed); lookCache.set(seed, l); }
    return l;
  }

  /** Boden einmal in ein eigenes Canvas zeichnen. */
  function buildFloor(map) {
    const S = 2; // doppelte Auflösung, damit der Boden bei Zoom scharf bleibt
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
    for (let ty = 0; ty < map.h; ty++) {
      for (let tx = 0; tx < map.w; tx++) {
        if (map.tiles[ty * map.w + tx]) continue;
        const sx = ox + (tx - ty) * (TW / 2);
        const sy = (tx + ty) * (TH / 2);
        const v = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
        const l = 15 + (v % 5);
        g.fillStyle = `hsl(265 22% ${l}%)`;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + TW / 2, sy + TH / 2);
        g.lineTo(sx, sy + TH);
        g.lineTo(sx - TW / 2, sy + TH / 2);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.35)';
        g.lineWidth = 1;
        g.stroke();
        // Leuchtende Nähte des Risses auf manchen Kacheln.
        if (v % 11 === 0) {
          g.strokeStyle = 'rgba(95,240,216,0.55)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(sx - 10, sy + 10);
          g.lineTo(sx + 2, sy + 15);
          g.lineTo(sx - 2, sy + 20);
          g.lineTo(sx + 12, sy + 24);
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
    // Deckfläche
    g.fillStyle = '#3a2d55';
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(TW / 2, TH / 2); g.lineTo(0, TH); g.lineTo(-TW / 2, TH / 2); g.closePath();
    g.fill();
    // linke Seite
    g.fillStyle = '#271d3b';
    g.beginPath();
    g.moveTo(-TW / 2, TH / 2); g.lineTo(0, TH); g.lineTo(0, TH + WALL_H); g.lineTo(-TW / 2, TH / 2 + WALL_H); g.closePath();
    g.fill();
    // rechte Seite
    g.fillStyle = '#1e1630';
    g.beginPath();
    g.moveTo(TW / 2, TH / 2); g.lineTo(0, TH); g.lineTo(0, TH + WALL_H); g.lineTo(TW / 2, TH / 2 + WALL_H); g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(168,121,255,0.35)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-TW / 2, TH / 2); g.lineTo(0, 0); g.lineTo(TW / 2, TH / 2);
    g.stroke();
    return c;
  }

  /**
   * Zeichnet ein Bild.
   * @param state Zustand der Simulation
   * @param prev Map id → [x, y] vom vorigen Tick
   * @param alpha 0..1 Anteil bis zum nächsten Tick
   * @param preview Zielvorschau { kind, aim, range, radius } oder null
   */
  function draw(state, prev, alpha, preview, timeMs) {
    const { map } = state;
    const key = state.seed + ':' + map.w + 'x' + map.h;
    if (floorKey !== key) { floor = buildFloor(map); floorKey = key; }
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
    const toScreen = (x, y) => {
      const [sx, sy] = iso(x, y);
      return [camX + sx * scale, camY + sy * scale];
    };

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b0812';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Boden
    const f = floor;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(
      f.canvas,
      camX - f.ox * scale,
      camY,
      (f.canvas.width / f.S) * scale,
      (f.canvas.height / f.S) * scale,
    );

    // Bodenmarkierungen: Zielvorschau und Ansagen der Wesen
    if (preview) drawPreview(preview, player, toScreen);
    for (const e of state.ents) {
      if (e.kind === 'creature' && e.ai === 'windup') {
        drawGroundCircle(toScreen, e.tx, e.ty, e.r + 60, 'rgba(255,70,120,0.18)', 'rgba(255,70,120,0.8)');
      }
    }

    // Wände und Figuren nach Tiefe sortiert
    const items = [];
    for (let ty = 0; ty < map.h; ty++) {
      for (let tx = 0; tx < map.w; tx++) {
        if (map.tiles[ty * map.w + tx]) items.push({ d: (tx + ty + 1) * FP, wall: true, tx, ty });
      }
    }
    for (const e of state.ents) {
      if (e.kind === 'creature' && e.ai === 'gone') continue;
      const [x, y] = pos(e);
      items.push({ d: x + y, e, x, y });
    }
    items.sort((a, b) => a.d - b.d);

    const margin = 120 * scale;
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
      else if (e.kind === 'creature') drawCreature(e, sx, sy, timeMs);
      else if (e.kind === 'shot') drawShot(e, sx, sy);
    }

    drawFx(toScreen, timeMs);
  }

  function drawGroundCircle(toScreen, x, y, r, fill, stroke) {
    const [sx, sy] = toScreen(x, y);
    const rx = ((r * TW) / 2 / FP) * SQ2 * scale;
    const ry = ((r * TH) / 2 / FP) * SQ2 * scale;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2 * scale;
    ctx.stroke();
  }

  function drawPreview(pv, player, toScreen) {
    const fill = 'rgba(127,212,255,0.14)';
    const stroke = 'rgba(127,212,255,0.9)';
    if (pv.kind === 'self') {
      drawGroundCircle(toScreen, player.x, player.y, pv.range, fill, stroke);
    } else if (pv.kind === 'point') {
      drawGroundCircle(toScreen, player.x, player.y, pv.range, 'rgba(0,0,0,0)', 'rgba(127,212,255,0.3)');
      drawGroundCircle(toScreen, pv.aim[0], pv.aim[1], pv.radius, fill, stroke);
    } else {
      const [ax, ay] = toScreen(player.x, player.y);
      const [bx, by] = toScreen(pv.aim[0], pv.aim[1]);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 10 * scale;
      ctx.globalAlpha = 0.35;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    }
  }

  function shadow(sx, sy, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * scale, r * 0.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayer(p, sx, sy, time) {
    const s = scale;
    let lift = 0;
    if (p.leap) {
      const k = p.leap.t / 9;
      lift = Math.sin(k * Math.PI) * 40 * s;
    }
    shadow(sx, sy, 14);
    if (p.whirl > 0) {
      const k = 1 - p.whirl / 10;
      ctx.strokeStyle = `rgba(127,212,255,${1 - k})`;
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 90 * k * s, 45 * k * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = p.dodge > 0 ? 0.45 : 1;
    const y = sy - lift;
    // Umhang
    ctx.fillStyle = '#2f6f78';
    ctx.beginPath();
    ctx.moveTo(sx, y - 34 * s);
    ctx.lineTo(sx + 11 * s, y - 2 * s);
    ctx.lineTo(sx - 11 * s, y - 2 * s);
    ctx.closePath();
    ctx.fill();
    // Kristall auf der Brust
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow(EL_COLOR.frost, 24), sx - 9 * s, y - 31 * s, 18 * s, 18 * s);
    ctx.globalCompositeOperation = 'source-over';
    // Kopf
    ctx.fillStyle = '#e9d8c4';
    ctx.beginPath();
    ctx.arc(sx, y - 38 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
    // Schwert in Blickrichtung
    const [fsx, fsy] = iso(p.fx, p.fy);
    const fl = Math.hypot(fsx, fsy) || 1;
    let ang = Math.atan2(fsy / fl, fsx / fl);
    if (p.atkAnim > 0) ang += (p.atkAnim / 8 - 0.5) * 2.2;
    const hx = sx + Math.cos(ang) * 8 * s;
    const hy = y - 18 * s + Math.sin(ang) * 4 * s;
    ctx.strokeStyle = '#d8e2f0';
    ctx.lineWidth = 3 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + Math.cos(ang) * 26 * s, hy + Math.sin(ang) * 13 * s);
    ctx.stroke();
    if (p.atkAnim > 4) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      ctx.ellipse(sx, y - 12 * s, 34 * s, 17 * s, 0, ang - 1, ang + 1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawCreature(e, sx, sy, time) {
    const s = scale;
    const L = look(e.look);
    const rgb = EL_COLOR[e.el] || EL_COLOR.frost;
    const bw = 22 * (L.body / 100);
    let bh = 16 * (L.height / 100);
    let squash = 1;
    if (e.ai === 'windup') squash = 0.7;
    if (e.ai === 'lunge') squash = 1.25;
    const bob = Math.sin(time / 180 + e.id) * 2;
    shadow(sx, sy, bw);
    const cy = sy - (bh + 10) * s + bob * s;
    // Beine
    ctx.strokeStyle = `rgba(${rgb},0.55)`;
    ctx.lineWidth = 2.5 * s;
    for (let i = 0; i < L.legs; i++) {
      const side = i % 2 ? 1 : -1;
      const k = Math.floor(i / 2) / Math.max(1, L.legs / 2 - 1) - 0.5;
      const step = Math.sin(time / 120 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(sx + side * bw * 0.4 * s, cy + bh * 0.3 * s);
      ctx.lineTo(sx + side * (bw * 0.6 + L.legLen * 0.3) * s, cy + (bh * 0.2 + k * 6) * s);
      ctx.lineTo(sx + side * (bw * 0.5 + L.legLen * 0.35) * s + step * s, sy - 1 * s);
      ctx.stroke();
    }
    // Leuchten
    ctx.globalCompositeOperation = 'lighter';
    const gs = bw * 3 * s;
    ctx.drawImage(glow(rgb, 32), sx - gs / 2, cy - gs / 2, gs, gs);
    ctx.globalCompositeOperation = 'source-over';
    // Rumpf, halb durchsichtig
    ctx.fillStyle = `rgba(${rgb[0] * 0.35 | 0},${rgb[1] * 0.4 | 0},${rgb[2] * 0.6 | 0},0.78)`;
    ctx.beginPath();
    ctx.ellipse(sx, cy, bw * s / squash, bh * s * squash, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(${rgb},0.9)`;
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();
    // Stacheln
    ctx.fillStyle = `rgba(${rgb},0.85)`;
    for (let i = 0; i < L.spikes; i++) {
      const a = Math.PI * (1.15 + (0.7 * (i + 0.5)) / L.spikes);
      const bx = sx + Math.cos(a) * bw * s / squash;
      const by = cy + Math.sin(a) * bh * s * squash;
      ctx.beginPath();
      ctx.moveTo(bx - 3 * s, by + 2 * s);
      ctx.lineTo(bx + Math.cos(a) * 9 * s, by + Math.sin(a) * 9 * s);
      ctx.lineTo(bx + 3 * s, by + 2 * s);
      ctx.fill();
    }
    // Kern
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glow(rgb, 16), sx - 8 * s, cy - 8 * s, 16 * s, 16 * s);
    ctx.globalCompositeOperation = 'source-over';
    // Augen in Blickrichtung
    const [fsx, fsy] = iso(e.fx, e.fy);
    const fl = Math.hypot(fsx, fsy) || 1;
    const ex = sx + (fsx / fl) * bw * 0.45 * s;
    const ey = cy - bh * 0.2 * s + (fsy / fl) * bh * 0.3 * s;
    ctx.fillStyle = e.ai === 'windup' ? '#ff4678' : '#f4fbff';
    for (let i = 0; i < L.eyes; i++) {
      const o = (i - (L.eyes - 1) / 2) * 5 * s;
      ctx.beginPath();
      ctx.arc(ex + o, ey, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Lebensbalken
    if (e.hp < e.hpMax) {
      const w = 30 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(sx - w / 2, cy - (bh + 14) * s, w, 4 * s);
      ctx.fillStyle = e.hp * 4 <= e.hpMax ? '#f7e463' : '#ff6b8a';
      ctx.fillRect(sx - w / 2, cy - (bh + 14) * s, (w * e.hp) / e.hpMax, 4 * s);
    }
  }

  function drawShot(e, sx, sy) {
    const s = scale;
    const rgb = EL_COLOR[e.el] || EL_COLOR.frost;
    const y = sy - 16 * s;
    ctx.globalCompositeOperation = 'lighter';
    const g = (e.r / 2) * s;
    ctx.drawImage(glow(rgb, 16), sx - g, y - g, g * 2, g * 2);
    ctx.globalCompositeOperation = 'source-over';
  }

  function pushEvents(events, timeMs) {
    for (const ev of events) {
      if (ev.t === 'hit') {
        fx.push({ kind: 'num', x: ev.x, y: ev.y, v: ev.dmg, el: ev.el, t0: timeMs, life: 700 });
      } else if (ev.t === 'defeated') {
        for (let i = 0; i < 14; i++) {
          fx.push({ kind: 'spark', x: ev.x, y: ev.y, a: (i / 14) * Math.PI * 2, t0: timeMs, life: 600 });
        }
      } else if (ev.t === 'impact') {
        fx.push({ kind: 'ring', x: ev.x, y: ev.y, t0: timeMs, life: 350 });
      }
    }
    if (fx.length > 200) fx.splice(0, fx.length - 200);
  }

  function drawFx(toScreen, time) {
    const s = scale;
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i];
      const k = (time - f.t0) / f.life;
      if (k >= 1) { fx.splice(i, 1); continue; }
      const [sx, sy] = toScreen(f.x, f.y);
      if (f.kind === 'num') {
        ctx.globalAlpha = 1 - k;
        ctx.font = `600 ${Math.round(13 * s)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = f.el === 'body' ? '#ece6f5' : '#9fe2ff';
        ctx.fillText(String(f.v), sx, sy - (40 + k * 30) * s);
      } else if (f.kind === 'spark') {
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = '#bfefff';
        const d = k * 40 * s;
        ctx.fillRect(sx + Math.cos(f.a) * d, sy - 20 * s + Math.sin(f.a) * d * 0.5 - k * 20 * s, 3 * s, 3 * s);
      } else if (f.kind === 'ring') {
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = '#7fd4ff';
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 110 * k * s, 55 * k * s, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  /** Bildschirmpunkt (CSS-Pixel) → Welt (Festkomma), bezogen auf die Person. */
  function screenToWorld(cssX, cssY, player) {
    const dx = (cssX * dpr - canvas.width / 2) / scale;
    const dy = (cssY * dpr - canvas.height * 0.55) / scale;
    const wx = (dx / (TW / 2) + dy / (TH / 2)) / 2;
    const wy = (dy / (TH / 2) - dx / (TW / 2)) / 2;
    return [Math.round(player.x + wx * FP), Math.round(player.y + wy * FP)];
  }

  /** Bildschirmrichtung → Weltrichtung (Länge 1), für Stick und Tastatur. */
  function screenDirToWorld(dx, dy) {
    const wx = dx / (TW / 2) + dy / (TH / 2);
    const wy = dy / (TH / 2) - dx / (TW / 2);
    const l = Math.hypot(wx, wy) || 1;
    return [wx / l, wy / l];
  }

  /** CSS-Pixel pro Kachel entlang der Bildschirmachse, für das Zielen per Ziehen. */
  function pixelsPerTile() {
    return (TW / 2) * SQ2 * (scale / dpr);
  }

  resize();
  return { resize, draw, pushEvents, screenToWorld, screenDirToWorld, pixelsPerTile, setRenderScale };
}
