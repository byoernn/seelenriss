// Zeichnet den Kampf: Wesen, Ankündigungen am Boden, Geschosse, Effekte und die Leisten.
import { creatureFrames, ELEMENT_FARBE } from '../art/creatures.js';
import { drawPerson, umriss, glowSprite } from './scene.js';
import { text } from '../art/font.js';
import W from '../content/wesen.json' with { type: 'json' };
import { bush } from '../art/props.js';
import { bannChance, bannGrade, maxKraft, einsatzKosten } from '../sim/combat.js';
import { niederlageEndgueltig } from '../game/geld.js';

const tarnCache = new Map();
/** Ein lauerndes Wesen sieht aus wie ein Busch. Nur ein kurzes Glimmen der Augen verrät es. */
const tarnung = (m) => { const k = (m.id * 37) % 11; if (!tarnCache.has(k)) tarnCache.set(k, bush({ x: k * 13, y: k * 7 })); return tarnCache.get(k); };

const EL = (el) => (el === 'zone' ? ['#5a1420', '#a82a24', '#ff7a3a', '#ff9a5a', '#ffb080'] : el ? ELEMENT_FARBE[el] : ['#20182c', '#6a6080', '#b0a8c8', '#e0d8f0', '#ffffff']);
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

// Gang und Blick je Wesen, nur für das Bild: Die Beine folgen dem gelaufenen Weg.
const gaenge = new WeakMap();
function gang(m, t) {
  let g = gaenge.get(m); if (!g) gaenge.set(m, g = { x: m.x, y: m.y, weg: m.id * 3, zuletzt: -9, links: m.id % 2 === 1 });
  const dx = m.x - g.x, dy = m.y - g.y, d = Math.hypot(dx, dy); g.x = m.x; g.y = m.y;
  if (d > 0.02 && d < 24) { g.weg += d; g.zuletzt = t; }
  const vx = m.state === 'anlauf' || m.state === 'erholung' || m.dash ? m.aim?.x || 0 : dx * 4;
  if (m.state !== 'erschoepft' && m.state !== 'ruhe' && Math.abs(vx) > 0.25) g.links = vx < 0;
  return g;
}
/** Welches Bild zeigt das Wesen gerade? Treffer geht vor Angriff, Angriff vor Laufen. */
function bildVon(m, g, t) {
  const F = framesOf(m.c), schritt = m.c.boss ? 9 : 4;
  if (m.state === 'erschoepft') return F.bild('erschoepft');
  if (m.flash > 0) return F.bild('treffer');
  if (m.state === 'anlauf') return F.bild('anlauf');
  if (m.dash || (m.state === 'erholung' && m.t > W.formen[m.c.form].erholung - 7)) return F.bild('angriff');
  if (t - g.zuletzt < 0.12 && t >= g.zuletzt) return F.bild('lauf', Math.floor(g.weg / schritt) % 4);
  return F.bild('ruhe', Math.floor(t * 3 + m.id) % 2);
}

function drawMob(x, m, cam, t, run) {
  if (m.versteckt && m.state === 'ruhe') {
    const b = tarnung(m), bx = Math.round(m.x) - b.ox - cam.x, by = Math.round(m.y) - b.oy - cam.y;
    x.drawImage(b.cv, bx, by);
    if ((t + m.id * 0.7) % 4 < 0.25) { x.fillStyle = EL(m.c.element)[4]; x.fillRect(bx + 11, by + 9, 1, 1); x.fillRect(bx + 15, by + 9, 1, 1); }
    return;
  }
  const g = gang(m, t), fr = bildVon(m, g, t);
  let ox = 0;
  if (m.state === 'erschoepft') ox = Math.round(Math.sin(t * 6 + m.id) * 1.5);
  if (m.state === 'anlauf') ox = (Math.floor(t * 30) % 2) ? 1 : -1;
  const mx = Math.round(m.x) - cam.x + ox, sy = Math.round(m.y) - fr.oy - cam.y;
  // Die Bilder blicken nach rechts. Für links zeichnet eine gespiegelte Achse.
  if (g.links) { x.save(); x.translate(mx + 1, 0); x.scale(-1, 1); } const sx = g.links ? -fr.ox : mx - fr.ox;
  if (m.flash > 0) { x.globalCompositeOperation = 'source-over'; x.filter = 'brightness(3)'; }
  x.drawImage(fr.cv, sx, sy);
  x.filter = 'none';
  // Helle Kontur in der Farbe des Elements: Das Wesen löst sich vom Boden. Seltene und Bosse leuchten stärker.
  x.globalAlpha = m.state === 'erschoepft' ? 0.9 : m.c.boss || m.c.selten ? 0.75 : 0.5; x.drawImage(umriss(fr.cv, m.state === 'erschoepft' ? '#7cf0d8' : EL(m.c.element)[3]), sx - 1, sy - 1); x.globalAlpha = 1;
  if (g.links) x.restore();
  // Dieb: Er trägt geraubte Seele (rot) oder Seelenkraft (violett).
  if (m.dieb) {
    const bx = Math.round(m.x) - cam.x - 2, by = sy - 11 + Math.round(Math.sin(t * 5));
    x.fillStyle = '#120c1c'; x.fillRect(bx - 1, by, 6, 5); x.fillRect(bx, by - 1, 4, 7);
    x.fillStyle = m.dieb.kraft ? '#c090ff' : '#ff6a5a'; x.fillRect(bx, by, 4, 5); x.fillStyle = '#ffffff'; x.fillRect(bx + 1, by + 1, 1, 1);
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

/** Lebensleisten über allen Figuren. Liegt eine Leiste auf dem Helden, rückt sie unter das Wesen. */
function leisten(x, run, cam) {
  const p = run.p, hx = Math.round(p.x - cam.x), hy = Math.round(p.y - cam.y);
  for (const m of run.mobs) {
    if (m.state === 'weg' || m.state === 'erschoepft' || !m.wach || (m.versteckt && m.state === 'ruhe')) continue;
    const w = m.c.boss ? 40 : 16, h = m.c.boss ? 3 : 2, mx = Math.round(m.x) - cam.x, my = Math.round(m.y) - cam.y, bx = mx - (w >> 1);
    let by = my - (m.c.boss ? 72 : m.c.form === 'flatterer' ? 27 : 21);
    if (bx - 1 < hx + 9 && bx + w + 1 > hx - 9 && by + h + 1 > hy - 30 && by - 1 < hy + 2) by = my + 4;
    x.fillStyle = '#120c1c'; x.fillRect(bx - 1, by - 1, w + 2, h + 2);
    x.fillStyle = '#4a2030'; x.fillRect(bx, by, w, h);
    const f = Math.max(1, Math.round(w * m.hp / m.hpMax));
    x.fillStyle = EL(m.c.element)[3]; x.fillRect(bx, by, f, h); x.fillStyle = EL(m.c.element)[4]; x.fillRect(bx, by, f, 1);
    x.fillStyle = '#e8fff8'; x.fillRect(bx + Math.round(w * 0.25), by, 1, h);
  }
}

const ZONE_FARBE = { boden: ['#241006', '#8a4410', '#ffa838', '#fff0a0'], nebel: ['#24401c', '#4a7a2c', '#8ac840', '#d0f080'], atem: ['#3c3820', '#7a7038', '#c8b858', '#f8f0b0'] };
/** Gefahrenzonen: eigene Farbe, eigene Bewegung, klarer Rand. */
function zonen(x, run, cam, t) {
  for (const z of run.map.zonen || []) {
    const cx = Math.round(z.x - cam.x), cy = Math.round(z.y - cam.y), rx = z.r, ry = z.r * 0.7;
    if (cx < -60 || cy < -60 || cx > x.canvas.width + 60 || cy > x.canvas.height + 60) continue;
    const P = ZONE_FARBE[z.art];
    for (let j = -Math.floor(ry); j <= ry; j++) {
      const w = Math.floor(Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)) * rx);
      x.globalAlpha = z.art === 'boden' ? 0.6 : 0.5; x.fillStyle = P[0]; x.fillRect(cx - w, cy + j, w * 2 + 1, 1);
    }
    x.globalAlpha = 1;
    // Rand: helle Striche, die langsam wandern
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * Math.PI * 2; if ((i + Math.floor(t * 4)) % 4 === 0) continue;
      x.fillStyle = i % 2 ? P[2] : P[1]; x.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 2, 1);
    }
    for (let i = 0; i < 26; i++) { // Glut steigt, Nebel treibt, Gasblasen platzen
      const u = ((i * 0.618) % 1) * 2 - 1, v = ((i * 0.377 + 0.13) % 1) * 2 - 1;
      if (u * u + v * v > 0.8) continue;
      const k = (t * (z.art === 'boden' ? 0.7 : 0.35) + i * 0.29) % 1, px = cx + u * rx, py = cy + v * ry;
      if (z.art === 'boden') { x.fillStyle = P[1]; x.fillRect(Math.round(px) - 3, Math.round(py), 7, 1); x.fillStyle = P[2]; x.fillRect(Math.round(px) - 1, Math.round(py), 3, 1); x.fillStyle = P[3]; x.globalAlpha = 1 - k; x.fillRect(Math.round(px + Math.sin(k * 6 + i) * 2), Math.round(py - k * 14), 1, 2); }
      else if (z.art === 'nebel') { x.globalAlpha = 0.35 * Math.sin(k * Math.PI); x.fillStyle = P[2]; const dx = Math.sin(t * 0.6 + i) * 8; x.fillRect(Math.round(px + dx) - 6, Math.round(py - 5), 12, 3); x.fillRect(Math.round(px + dx) - 4, Math.round(py - 7), 8, 7); x.fillStyle = P[3]; x.fillRect(Math.round(px + dx) - 2, Math.round(py - 6), 3, 1); }
      else { const r = Math.round(1 + k * 3); x.globalAlpha = 0.9 - k * 0.6; x.fillStyle = P[2]; x.fillRect(Math.round(px) - r, Math.round(py - k * 8), 1, r); x.fillRect(Math.round(px) + r, Math.round(py - k * 8), 1, r); x.fillRect(Math.round(px) - r + 1, Math.round(py - k * 8) - 1, r * 2 - 1, 1); x.fillStyle = P[3]; x.fillRect(Math.round(px) - r + 1, Math.round(py - k * 8), 1, 1); }
      x.globalAlpha = 1;
    }
  }
}

/** Ankündigungen starker Angriffe am Boden: Linie, Kreis oder Kegel. */
export function floorFx(run, t, ziel = null) {
  return (x, cam) => {
    zonen(x, run, cam, t);
    { // Licht unter dem Helden statt über ihm
      const p = run.p; x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.55;
      x.drawImage(glowSprite(44, 'warm'), Math.round(p.x) - 44 - cam.x, Math.round(p.y) - 30 - cam.y, 88, 60); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }
    if (ziel) zielHilfe(x, run, cam, t, ziel);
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

/** Von Hand zielen: Richtung und Fläche der Fähigkeit am Boden. */
function zielHilfe(x, run, cam, t, z) {
  const a = run.hero.crystals[z.i]; if (!a) return;
  const p = run.p, A = W.faehigkeiten[a.art], px = p.x - cam.x, py = p.y - 4 - cam.y, l = Math.hypot(z.x, z.y) || 1, dx = z.x / l, dy = z.y / l;
  x.fillStyle = EL(a.element)[3];
  if (a.art === 'wirbel' || a.art === 'schild') { x.globalAlpha = 0.3; disc(x, px, py, A.reichweite || A.radius, 1); x.globalAlpha = 1; return; }
  const w = a.art === 'strahl' ? A.breite + 2 : a.art === 'welle' ? 10 : 4, n = A.reichweite;
  for (let s = 10; s < n; s++) { x.globalAlpha = (s + Math.floor(t * 40)) % 8 < 5 ? 0.6 : 0.25; x.fillRect(Math.round(px + dx * s - w / 2), Math.round(py + dy * s - 1), w, 2); }
  x.globalAlpha = 0.45; if (a.art === 'sprung') disc(x, px + dx * n, py + dy * n, A.radius, 1); else disc(x, px + dx * n, py + dy * n, 6, 1);
  x.globalAlpha = 1;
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

/** Kontur des Helden vom letzten Bild. Sie scheint durch große Wesen und Bäume. */
let kontur = null;
/** Held: Figur, Schwung der Waffe, Schild, Bannfaden. */
export function heroDrawer(run, frames) {
  return (x, _p, cam, t) => {
    const p = run.p;
    const fake = { x: p.x, y: p.y, dir: p.dir, moving: p.moving || !!p.dodge, frames };
    if (p.iframes > 0 && Math.floor(t * 30) % 2) x.globalAlpha = 0.5;
    if (p.leap) { const k = Math.sin(Math.PI * p.leap.t / p.leap.n) * 10; fake.y -= k; }
    if (p.hurt > 0 && p.hurt % 2) x.filter = 'brightness(2.5) saturate(0.3)';
    drawPerson(x, fake, cam, t);
    { const fr = frames[fake.dir || 0][fake.moving ? [1, 2, 3, 2][Math.floor(t * 9) % 4] : 0]; const u = kontur = { cv: umriss(fr.cv, '#ffe9b0'), x: Math.round(fake.x) - fr.ox - cam.x - 1, y: Math.round(fake.y) - fr.oy - cam.y - 1 }; x.drawImage(u.cv, u.x, u.y); }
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
    if (p.zone) { // In einer Gefahrenzone: Zeichen über dem Kopf, bei Atemnot der restliche Atem
      const zx = Math.round(p.x - cam.x), zy = Math.round(p.y - cam.y) - 34, Z = W.zonen[p.zone], P = ZONE_FARBE[p.zone];
      if (p.zone === 'atem' && p.zoneT < Z.frei) { x.fillStyle = '#120c1c'; x.fillRect(zx - 11, zy + 2, 22, 4); x.fillStyle = '#c8e8f0'; x.fillRect(zx - 10, zy + 3, Math.round(20 * (1 - p.zoneT / Z.frei)), 2); }
      else if (Math.floor(t * 6) % 2) { x.fillStyle = '#120c1c'; x.fillRect(zx - 2, zy - 2, 4, 9); x.fillStyle = P[3]; x.fillRect(zx - 1, zy - 1, 2, 5); x.fillRect(zx - 1, zy + 5, 2, 1); }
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
    if (kontur) { x.globalAlpha = 0.45; x.drawImage(kontur.cv, kontur.x, kontur.y); x.globalAlpha = 1; }
    leisten(x, run, cam);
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
      if (f.k === 'funken') { // Treffer: heller Stern, dann Splitter in Stoßrichtung
        const k = 1 - f.t / 10, fx = f.x - cam.x, fy = f.y - cam.y, C = f.el ? P : ['', '#8a7a60', '#c9b48a', '#ffe9b0', '#ffffff'];
        if (f.t > 6) { const r = f.t - 3; x.fillStyle = '#ffffff'; x.fillRect(Math.round(fx - r), Math.round(fy), r * 2 + 1, 1); x.fillRect(Math.round(fx), Math.round(fy - r), 1, r * 2 + 1); x.fillStyle = C[4]; x.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 3, 3); }
        for (let i = 0; i < f.n; i++) {
          const a = (i / (f.n - 1) - 0.5) * 2, r = 5 + k * (14 + (i * 7 % 5) * 3), qx = f.dx - f.dy * a * 0.8, qy = f.dy + f.dx * a * 0.8;
          x.fillStyle = C[f.t > 4 ? 4 - (i & 1) : 2 + (i & 1)]; x.fillRect(Math.round(fx + qx * r), Math.round(fy + qy * r * 0.8 + k * k * 8), f.t > 5 ? 2 : 1, f.t > 5 ? 2 : 1);
        }
        continue;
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
  g.push([run.p.x, run.p.y - 4, 44, 'warm', 0.22]); // das Hauptlicht liegt unter der Figur (floorFx)
  return g;
}

/** Anzeige oben links: Seele, Seelenkraft, Level, Bannkristalle, Rohkristalle. */
export function hud(x, run, labels, rand = { x: 0, y: 0 }) {
  x.save(); x.translate(rand.x, rand.y);
  const h = run.anzeige || run.hero;
  const bar = (y, v, max, c1, c2, label) => {
    x.fillStyle = '#120c1c'; x.fillRect(6, y, 84, 7);
    x.fillStyle = c2; x.fillRect(7, y + 1, 82, 5);
    x.fillStyle = c1; x.fillRect(7, y + 1, Math.round(82 * v / max), 5);
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(7, y + 1, Math.round(82 * v / max), 1);
    text(x, label, 94, y - 1, '#efe6d4', '#120c1c');
  };
  bar(6, h.hp, h.hpMax, h.hp < h.hpMax * 0.3 && Math.floor(performance.now() / 200) % 2 ? '#ffb0a0' : '#e8604e', '#4a2030', `${h.hp}`);
  // Seelenkraft als Zahl. Rot: Die nächste Niederlage wäre endgültig.
  const rot = !run.sicher && niederlageEndgueltig(h);
  x.fillStyle = rot ? '#ff7a6a' : '#c090ff'; for (const [a, b, c] of [[2, 0, 1], [1, 1, 3], [0, 2, 5], [1, 3, 3], [2, 4, 1]]) x.fillRect(7 + a, 17 + b, c, 1);
  text(x, `${labels.kraft} ${h.seelenkraft}`, 15, 15, rot ? '#ff9a8a' : '#e0ccff', '#120c1c');
  text(x, `${labels.level} ${h.level}`, 7, 26, '#efe6d4', '#120c1c');
  const bx = 48;
  x.fillStyle = '#7cf0d8'; x.fillRect(bx, 28, 3, 5); x.fillStyle = '#e8fff8'; x.fillRect(bx, 28, 1, 2);
  text(x, `${[1, 2, 3, 4, 5].reduce((s, g) => s + (h[g === 1 ? 'bannkristalle' : 'bannkristalle' + g] || 0), 0)}`, bx + 5, 26, '#efe6d4', '#120c1c');
  x.fillStyle = '#958c97'; x.fillRect(bx + 16, 29, 4, 4); x.fillStyle = '#cfc6c4'; x.fillRect(bx + 16, 29, 2, 2);
  text(x, `${h.roh + run.beute.roh}`, bx + 22, 26, '#efe6d4', '#120c1c');
  if (run.ebene > 1 || labels.ebene) text(x, `${labels.ebene} ${run.ebene}`, 7, 36, '#c8ffe8', '#120c1c');
  x.restore();
}
