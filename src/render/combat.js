// Zeichnet den Kampf: Wesen, Ankündigungen am Boden, Geschosse, Effekte und die Leisten.
import { creatureFrames, ELEMENT_FARBE } from '../art/creatures.js';
import { drawPerson } from './scene.js';
import { text } from '../art/font.js';
import W from '../content/wesen.json' with { type: 'json' };
import { bush } from '../art/props.js';
import { bannChance, bannGrade, maxKraft, einsatzKosten } from '../sim/combat.js';

const tarnCache = new Map();
/** Ein lauerndes Wesen sieht aus wie ein Busch. Nur ein kurzes Glimmen der Augen verrät es. */
const tarnung = (m) => { const k = (m.id * 37) % 11; if (!tarnCache.has(k)) tarnCache.set(k, bush({ x: k * 13, y: k * 7 })); return tarnCache.get(k); };

const EL = (el) => (el ? ELEMENT_FARBE[el] : ['#20182c', '#6a6080', '#b0a8c8', '#e0d8f0', '#ffffff']);
const frameCache = new WeakMap();
const framesOf = (c) => { if (!frameCache.has(c)) frameCache.set(c, creatureFrames(c)); return frameCache.get(c); };

/** Liste für die Sortierung nach Fuß-Y. bframes: Bilder der Begleiterin, falls eine mitgeht. */
export function actors(run, t, bframes = null) {
  const list = [];
  const b = run.begleiter;
  if (b && bframes) list.push({ sortY: b.y, draw: (x, cam) => drawPerson(x, { x: b.x, y: b.y, dir: b.dir || 0, moving: !!b.moving, frames: bframes }, cam, t) });
  for (const m of run.mobs) {
    if (m.state === 'weg') continue;
    list.push({ sortY: m.y, draw: (x, cam) => drawMob(x, m, cam, t, run) });
  }
  return list;
}

function drawMob(x, m, cam, t, run) {
  if (m.versteckt && m.state === 'ruhe') {
    const b = tarnung(m), bx = Math.round(m.x) - b.ox - cam.x, by = Math.round(m.y) - b.oy - cam.y;
    x.drawImage(b.cv, bx, by);
    if ((t + m.id * 0.7) % 4 < 0.25) { x.fillStyle = EL(m.c.element)[4]; x.fillRect(bx + 11, by + 9, 1, 1); x.fillRect(bx + 15, by + 9, 1, 1); }
    return;
  }
  const F = framesOf(m.c);
  let fr = F.ruhe[Math.floor(t * 3 + m.id) % 2];
  if (m.state === 'anlauf') fr = F.anlauf;
  if (m.state === 'erschoepft') fr = F.erschoepft;
  let ox = 0;
  if (m.state === 'erschoepft') ox = Math.round(Math.sin(t * 6 + m.id) * 1.5);
  if (m.state === 'anlauf') ox = (Math.floor(t * 30) % 2) ? 1 : -1;
  const sx = Math.round(m.x) - fr.ox - cam.x + ox, sy = Math.round(m.y) - fr.oy - cam.y;
  if (m.flash > 0) { x.globalCompositeOperation = 'source-over'; x.filter = 'brightness(3)'; }
  x.drawImage(fr.cv, sx, sy);
  x.filter = 'none';
  // Lebensleiste, sobald wach
  if (m.wach && m.state !== 'erschoepft') {
    const w = m.c.boss ? 30 : 16, bx = Math.round(m.x) - (w >> 1) - cam.x, by = sy - 3;
    x.fillStyle = '#120c1c'; x.fillRect(bx - 1, by - 1, w + 2, 4);
    x.fillStyle = '#4a2030'; x.fillRect(bx, by, w, 2);
    x.fillStyle = EL(m.c.element)[3]; x.fillRect(bx, by, Math.max(1, Math.round(w * m.hp / m.hpMax)), 2);
    x.fillStyle = '#e8fff8'; x.fillRect(bx + Math.round(w * 0.25), by, 1, 2);
  }
  if (m.state === 'erschoepft') {
    const k = (Math.sin(t * 8) + 1) / 2;
    x.fillStyle = k > 0.5 ? '#e8fff8' : '#7cf0d8';
    x.fillRect(Math.round(m.x) - cam.x - 1, sy - 6, 3, 3);
    x.fillRect(Math.round(m.x) - cam.x, sy - 9, 1, 2);
    // Bannchance über dem Wesen. Grau: kein Bannkristall da.
    if (run && m.c.story !== 'sammlerin') {
      const h = run.hero, k2 = run.w.bannkraft, mk = maxKraft(h, m);
      const e = run.p.bann?.id === m.id ? Math.min(Math.max(0, mk), run.p.bann.t / run.w.bannTicks) : 0, g = mk < 0 ? 0 : bannGrade(h, m, k2, e);
      const p = bannChance(h, m, g || 1, k2, e), s = `${p < 0.1 ? (Math.floor(p * 1000) / 10).toString().replace('.', ',') : Math.round(p * 100)} %`;
      text(x, s, Math.round(m.x) - cam.x - s.length * 2, sy - 17, g ? (p >= 0.5 ? '#9ff0c0' : p >= 0.15 ? '#f0e0a0' : '#f0a090') : '#8a8498', '#120c1c');
    }
  }
}

/** Ankündigungen starker Angriffe am Boden: Linie, Kreis oder Kegel. */
export function floorFx(run, t) {
  return (x, cam) => {
    for (const m of run.mobs) {
      if (m.state !== 'anlauf') continue;
      const F = W.formen[m.c.form], col = m.c.seelenangriff ? '#c070f0' : '#ff4a3a';
      const k = 1 - m.t / F.anlauf;
      x.globalAlpha = 0.25 + 0.35 * k;
      x.fillStyle = col;
      const mx = m.x - cam.x, my = m.y - cam.y;
      if (F.angriff === 'stampfer' || F.angriff === 'wirbel') {
        const cx = mx + (F.angriff === 'stampfer' ? m.aim.x * 10 : 0), cy = my + (F.angriff === 'stampfer' ? m.aim.y * 10 : 0);
        const r = (F.angriff === 'stampfer' ? 22 : 26) + (m.c.boss ? 10 : 0);
        disc(x, cx, cy, r, k);
      } else {
        const l = F.angriff === 'satz' ? 42 : F.angriff === 'schuss' ? 60 : F.reichweite + 10, w = F.angriff === 'welle' ? 10 : 6;
        for (let s = 0; s < l * k; s++) x.fillRect(Math.round(mx + m.aim.x * s - w / 2), Math.round(my + m.aim.y * s - 1), w, 2);
      }
      x.globalAlpha = 1;
    }
    for (const f of run.fx) if (f.k === 'spur') {
      x.globalAlpha = Math.min(1, f.t / 30) * 0.6; x.fillStyle = EL(f.el)[2];
      x.fillRect(Math.round(f.x - cam.x) - 3, Math.round(f.y - cam.y) - 1, 7, 3);
      x.globalAlpha = 1;
    }
    // Bannfaden-Ziel
    const p = run.p;
    if (p.bann) {
      const m = run.mobs[p.bann.id];
      x.globalAlpha = 0.5; x.fillStyle = '#7cf0d8'; disc(x, m.x - cam.x, m.y - cam.y, 12 + 4 * Math.sin(t * 10), 1); x.globalAlpha = 1;
    }
  };
}

function disc(x, cx, cy, r, k) {
  const rr = Math.round(r);
  for (let j = -Math.round(rr * 0.55); j <= Math.round(rr * 0.55); j++) {
    const w = Math.round(Math.sqrt(Math.max(0, 1 - (j * j) / (rr * rr * 0.3))) * rr);
    const edge = Math.abs(j) === Math.round(rr * 0.55);
    if (edge || k > 0.95) x.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1);
    else { x.fillRect(Math.round(cx - w), Math.round(cy + j), 1, 1); x.fillRect(Math.round(cx + w - 1), Math.round(cy + j), 1, 1); }
  }
  const ir = Math.round(rr * k);
  for (let j = -Math.round(ir * 0.55); j <= Math.round(ir * 0.55); j++) {
    const w = Math.round(Math.sqrt(Math.max(0, 1 - (j * j) / (ir * ir * 0.3 + 0.01))) * ir);
    x.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1);
  }
}

/** Held: Figur, Schwung der Waffe, Schild, Bannfaden. */
export function heroDrawer(run, frames) {
  return (x, _p, cam, t) => {
    const p = run.p;
    const fake = { x: p.x, y: p.y, dir: p.dir, moving: p.moving || !!p.dodge, frames };
    if (p.iframes > 0 && Math.floor(t * 30) % 2) x.globalAlpha = 0.5;
    if (p.leap) { const k = Math.sin(Math.PI * p.leap.t / p.leap.n) * 10; fake.y -= k; }
    if (p.hurt > 0 && p.hurt % 2) x.filter = 'brightness(2.5) saturate(0.3)';
    drawPerson(x, fake, cam, t);
    x.filter = 'none'; x.globalAlpha = 1;
    if (p.swing > 0) {
      const k = 1 - p.swing / 8, base = Math.atan2(p.face.y, p.face.x), cx = p.x - cam.x, cy = p.y - 8 - cam.y;
      x.fillStyle = p.serieVoll > 0 ? '#ffe8a0' : '#e8fff8';
      const doppelt = run.hero.klasse === 'klingenlaeufer', r1 = doppelt ? 16 : 20; // Doppelklingen: zwei kurze Bögen gegeneinander
      for (const dir of doppelt ? [1, -1] : [1]) for (let a = -1.1; a <= 1.1; a += 0.12) {
        if (a > -1.1 + 2.2 * k + 0.3 || a < -1.1 + 2.2 * k - 0.9) continue;
        const ang = base + a * dir;
        for (let r = 8; r <= r1; r += 1) x.fillRect(Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r * 0.8), 1, 1);
      }
    }
    if (p.shot > 0) { x.fillStyle = '#fffbd0'; x.globalAlpha = p.shot / 6; x.fillRect(Math.round(p.x - cam.x + p.face.x * 9) - 1, Math.round(p.y - 10 - cam.y + p.face.y * 6) - 1, 3, 3); x.globalAlpha = 1; }
    if (p.shield > 0) {
      x.globalAlpha = 0.5 + 0.2 * Math.sin(t * 8); x.fillStyle = '#c8e8f0';
      for (let a = 0; a < Math.PI * 2; a += 0.15) x.fillRect(Math.round(p.x - cam.x + Math.cos(a) * 12), Math.round(p.y - 9 - cam.y + Math.sin(a) * 13), 1, 1);
      x.globalAlpha = 1;
    }
    if (p.bann) { // Kraftbalken über der Figur, Zielfaden zum Wesen. Der Teil über der möglichen Kraft bleibt dunkel.
      const m = run.mobs[p.bann.id], mk = Math.max(0, maxKraft(run.hero, m)), k = Math.min(p.bann.t / run.w.bannTicks, mk);
      const x0 = p.x - cam.x, y0 = p.y - 14 - cam.y, x1 = m.x - cam.x, y1 = m.y - 10 - cam.y;
      for (let s = 0; s <= 1; s += 0.05) {
        x.fillStyle = '#2a8a8a'; x.globalAlpha = 0.6;
        x.fillRect(Math.round(x0 + (x1 - x0) * s), Math.round(y0 + (y1 - y0) * s + Math.sin(s * 12 + t * 20)), 1, 1);
      }
      x.globalAlpha = 1;
      const bx = Math.round(x0) - 13, by = Math.round(p.y - cam.y) + 5;
      x.fillStyle = '#120c1c'; x.fillRect(bx - 1, by - 1, 28, 5);
      x.fillStyle = '#3a2a50'; x.fillRect(bx, by, 26, 3);
      x.fillStyle = '#5a4a6a'; x.fillRect(bx + Math.round(26 * mk), by, 26 - Math.round(26 * mk), 3);
      x.fillStyle = k >= mk && t % 0.3 < 0.15 ? '#e8fff8' : '#a070e0'; x.fillRect(bx, by, Math.max(1, Math.round(26 * k)), 3);
      const kosten = einsatzKosten(m, k);
      if (kosten) text(x, `-${kosten}`, bx + 29, by - 3, '#d8c0ff', '#120c1c');
    }
  };
}

/** Geschosse und Effekte über allem (vor dem Licht). */
export function topFx(run, t) {
  return (x, cam) => {
    for (const s of run.shots) {
      const P = EL(s.el), sx = Math.round(s.x - cam.x), sy = Math.round(s.y - cam.y);
      if (s.nebelkugel) { const r = 2 + Math.sin(t * 20 + s.x) * 0.5; x.globalAlpha = 0.45; x.fillStyle = '#9a80d0'; x.fillRect(Math.round(sx - r - 1), Math.round(sy - r - 1), Math.round(2 * r + 2), Math.round(2 * r + 2)); x.globalAlpha = 1; x.fillStyle = '#d8c8ff'; x.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 3, 3); x.fillStyle = '#ffffff'; x.fillRect(Math.round(sx), Math.round(sy) - 1, 1, 1); continue; }
      if (s.bolzen) { const l = Math.hypot(s.vx, s.vy) || 1, dx = s.vx / l, dy = s.vy / l; for (let i = 0; i < 6; i++) { x.fillStyle = i < 2 ? '#e8fff8' : '#8a6a4a'; x.fillRect(Math.round(sx - dx * i), Math.round(sy - dy * i), 1, 1); } continue; }
      if (s.art === 'welle') { x.fillStyle = P[2]; x.fillRect(sx - 5, sy + 1, 10, 3); x.fillStyle = P[4]; x.fillRect(sx - 3, sy, 6, 2); continue; }
      x.fillStyle = s.seite === 'gegner' && s.soul ? '#c070f0' : P[3]; x.fillRect(sx - 2, sy - 2, 4, 4);
      x.fillStyle = P[4]; x.fillRect(sx - 1, sy - 1, 2, 2);
      x.fillStyle = P[2]; x.fillRect(Math.round(sx - s.vx), Math.round(sy - s.vy), 2, 2);
    }
    for (const f of run.fx) {
      const P = EL(f.el);
      if (f.k === 'zahl') { text(x, String(f.v), Math.round(f.x - cam.x - 4), Math.round(f.y - cam.y - (24 - f.t) * 0.6), f.el ? P[4] : '#ffffff', '#120c1c'); continue; }
      if (f.k === 'ring') { x.globalAlpha = f.t / 10; x.fillStyle = P[3]; disc(x, f.x - cam.x, f.y - cam.y, f.r * (1.1 - f.t / 20), 0); x.globalAlpha = 1; continue; }
      if (f.k === 'strahl') {
        x.globalAlpha = f.t / 8; x.fillStyle = P[3];
        for (let s = 0; s < f.l; s++) x.fillRect(Math.round(f.x + f.dx * s - cam.x - f.w / 2), Math.round(f.y + f.dy * s - cam.y - 1), f.w, 2);
        x.fillStyle = P[4];
        for (let s = 0; s < f.l; s++) x.fillRect(Math.round(f.x + f.dx * s - cam.x - 1), Math.round(f.y + f.dy * s - cam.y), 2, 1);
        x.globalAlpha = 1; continue;
      }
      if (f.k === 'blitz') { x.fillStyle = '#fffbd0'; for (let s = 0; s <= 1; s += 0.08) x.fillRect(Math.round(f.x0 + (f.x1 - f.x0) * s - cam.x + (s * 31 % 3) - 1), Math.round(f.y0 + (f.y1 - f.y0) * s - cam.y), 1, 1); continue; }
      if (f.k === 'wurf') { // Der Bannkristall fliegt zum Wesen.
        const k = 1 - f.t / 8, fx = f.x + (f.x1 - f.x) * k, fy = f.y + (f.y1 - f.y) * k - Math.sin(k * Math.PI) * 10;
        x.fillStyle = '#7cf0d8'; x.fillRect(Math.round(fx - cam.x) - 1, Math.round(fy - cam.y) - 2, 3, 4);
        x.fillStyle = '#e8fff8'; x.fillRect(Math.round(fx - cam.x), Math.round(fy - cam.y) - 2, 1, 2);
      }
      if (f.k === 'splitter' || f.k === 'bann') {
        const k = 1 - f.t / (f.k === 'bann' ? 30 : 20);
        for (let i = 0; i < 10; i++) {
          const a = i * 0.63 + f.x, r = (f.k === 'bann' ? 1 - k : k) * 22;
          x.fillStyle = i % 2 ? '#7cf0d8' : (f.k === 'bann' ? '#e8fff8' : '#b3aab0');
          x.fillRect(Math.round(f.x - cam.x + Math.cos(a) * r), Math.round(f.y - cam.y + Math.sin(a) * r * 0.7), 2, 2);
        }
        continue;
      }
      if (f.k === 'blasen') { // Abtauchen im Moor: Ringe und Blasen
        const k = 1 - f.t / 24, cx = Math.round(f.x - cam.x), cy = Math.round(f.y - cam.y - 2);
        x.fillStyle = '#9ab8a0';
        for (let i = 0; i < 10; i++) { const a = i * 0.628; x.fillRect(Math.round(cx + Math.cos(a) * (4 + k * 10)), Math.round(cy + Math.sin(a) * (2 + k * 5)), 1, 1); }
        x.fillStyle = '#d8e8d0';
        for (let i = 0; i < 4; i++) x.fillRect(cx - 4 + i * 3, Math.round(cy - 2 - k * (6 + i * 2)), 1, 1);
        continue;
      }
      if (f.k === 'seele') { x.fillStyle = '#c070f0'; for (let i = 0; i < 5; i++) x.fillRect(Math.round(f.x - cam.x + Math.sin(i * 2 + f.t) * 6), Math.round(f.y - cam.y - (20 - f.t) - i * 2), 1, 2); }
    }
  };
}

/** Leuchten der Geschosse und Kristalle für das Licht. */
export function glows(run) {
  const g = [];
  for (const s of run.shots) g.push([s.x, s.y, 14, s.el === 'frost' ? 'day' : s.el === 'glut' ? 'fire' : 'riss']);
  if (run.p.bann) g.push([run.p.x, run.p.y - 12, 22, 'riss']);
  g.push([run.p.x, run.p.y - 10, 44, 'warm']);
  return g;
}

/** Leisten oben links: Leben, Seele, Level, Bannkristalle, Rohkristalle. */
export function hud(x, run, labels) {
  const h = run.anzeige || run.hero;
  const bar = (y, v, max, c1, c2, label) => {
    x.fillStyle = '#120c1c'; x.fillRect(6, y, 84, 7);
    x.fillStyle = c2; x.fillRect(7, y + 1, 82, 5);
    x.fillStyle = c1; x.fillRect(7, y + 1, Math.round(82 * v / max), 5);
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(7, y + 1, Math.round(82 * v / max), 1);
    text(x, label, 94, y - 1, '#efe6d4', '#120c1c');
  };
  bar(6, h.hp, h.hpMax, '#d84a4a', '#4a2030', `${h.hp}`);
  bar(16, h.soul, 100, '#a070e0', '#2a2040', `${h.soul}`);
  text(x, `${labels.level} ${h.level}`, 7, 26, '#efe6d4', '#120c1c');
  const bx = 48;
  x.fillStyle = '#7cf0d8'; x.fillRect(bx, 28, 3, 5); x.fillStyle = '#e8fff8'; x.fillRect(bx, 28, 1, 2);
  text(x, `${[1, 2, 3, 4, 5].reduce((s, g) => s + (h[g === 1 ? 'bannkristalle' : 'bannkristalle' + g] || 0), 0)}`, bx + 5, 26, '#efe6d4', '#120c1c');
  x.fillStyle = '#958c97'; x.fillRect(bx + 16, 29, 4, 4); x.fillStyle = '#cfc6c4'; x.fillRect(bx + 16, 29, 2, 2);
  text(x, `${h.roh + run.beute.roh}`, bx + 22, 26, '#efe6d4', '#120c1c');
  if (run.ebene > 1 || labels.ebene) text(x, `${labels.ebene} ${run.ebene}`, 7, 36, '#c8ffe8', '#120c1c');
}
