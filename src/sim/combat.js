// Kampf im Riss: reine Simulation mit festen Ticks (30 pro Sekunde), ohne DOM.
// Gleiche Eingaben und gleicher Startwert geben das gleiche Ergebnis.
import W from '../content/wesen.json' with { type: 'json' };
import { rng } from './rng.js';
import { move, free } from '../world/world.js';
import { T, WASSER } from '../world/tiles.js';

const M = W.moorriss, G = W.grund, S = W.seele;
/** Geschosse fliegen im Moor über das Wasser, nur Wände und Hindernisse halten sie auf. */
const flugFrei = (map, x, y) => free(map, x, y) || (map.biom === 'moor' && x >= 0 && y >= 0 && x < map.pw && y < map.ph && map.tiles[Math.floor(y / T) * map.w + Math.floor(x / T)] === WASSER);
import { abilityOf, createCreature } from '../gen/creature.js';
import { werte, klasse } from '../game/stats.js';
import { beuteChance } from '../game/items.js';

export const TICK = 30;
const HELD = W.held;
const len = (x, y) => Math.sqrt(x * x + y * y);
const norm = (x, y) => { const l = len(x, y) || 1; return { x: x / l, y: y / l }; };

/** Waffenanteil gegen ein Wesen: 20 % + 10 % je Level Vorsprung, 20 % bis 100 %. */
export const weaponShare = (level, stufe) => Math.max(0.2, Math.min(1, 0.2 + 0.1 * (level - stufe)));

/** Faktor aus den Elementen: stark ×1,5, schwach ×0,67. */
export function elementFactor(att, def) {
  if (!att || !def) return 1;
  if (W.elemente[att].stark === def) return 1.5;
  if (W.elemente[def].stark === att) return 0.67;
  return 1;
}

export function levelFor(xp) { let l = 1; while (l < W.xp.length && xp >= W.xp[l]) l++; return Math.min(l, W.xp.length - 1); }

/** Startet einen Abstieg in eine Riss-Ebene. map: Karte aus gen/rift.js, spawns: [{x,y,c,raum}] */
export function createRun(seed, map, hero, spawns, ebene = 1, ort = 'gilde') {
  return {
    seed, r: rng(seed), map, tick: 0, hero, ebene, flow: null,
    p: { x: map.start.x, y: map.start.y, face: { x: 0, y: 1 }, dir: 0, moving: false, cdHit: 0, swing: 0, dodge: null, cdDodge: 0, iframes: 0, cds: [0, 0, 0], cdTrank: 0, cdHeilen: 0, cdKristall: 0, zone: null, zoneT: 0, nachT: 0, bann: null, shield: 0, shieldT: 0, leap: null, hurt: 0 },
    mobs: spawns.map((s, i) => ({
      id: i, c: s.c, x: s.x, y: s.y, raum: s.raum, hp: s.c.hp, hpMax: s.c.hp, state: 'ruhe', t: 0, aim: { x: 0, y: 1 },
      st: {}, flash: 0, wach: false, dash: null, verh: s.verh || 'kammer', rudel: s.rudel || 0, home: { x: s.x, y: s.y }, ziel: null,
      versteckt: s.verh === 'lauern',
    })),
    shots: [], fx: [], events: [], beute: { roh: 0, material: 0, items: [] }, ende: null, ort, w: werte(hero, ort),
    bilanz: { gesammelt: 0, eingesetzt: 0, verloren: 0 },
  };
}

const ev = (run, type, data = {}) => run.events.push({ type, tick: run.tick, ...data });

/** Ticks nach der Erschöpfung, in denen ein Druck noch als alter Schlag zählt. */
const SCHONFRIST = 6;
/** Nur ein neuer Druck nach der Erschöpfung zerschlägt. Gehaltener Schlag, Brand, Spuren und Funken tun es nicht. */
const absicht = (m, druck) => druck != null && druck > (m.seit ?? -1) + SCHONFRIST;

/** Schaden an einem Wesen. Bei ≤ 25 % wird es erschöpft, Schaden kann es dann nicht töten, nur zerschlagen. */
function hurtMob(run, m, dmg, { element = null, weapon = false, druck = null, raub = null } = {}) {
  if (m.state === 'weg') return;
  m.wach = true;
  if (m.state === 'erschoepft') { // Die Sammlerin zerbricht nicht, sie muss aufgelöst werden
    if (m.c.story !== 'sammlerin' && absicht(m, druck)) smash(run, m);
    return;
  }
  let d = dmg * elementFactor(element, m.c.element) * (m.st.geschwaecht ? 1.2 : 1);
  if (weapon) d *= weaponShare(run.hero.level, m.c.stufe) * (m.c.huelle === 'glas' ? M.glasWaffe : 1);
  if (run.w.jaeger && m.hp < m.hpMax * 0.5) d *= 1 + run.w.jaeger / 100;
  d = Math.max(1, Math.round(d));
  if (raub) raeubern(run, m, Math.min(d, m.hp), raub);
  m.hp -= d; m.flash = 4;
  if (weapon || element) { // Rückstoß: etwa 3 Pixel weg vom Helden, Bosse 1 Pixel. Nahkämpfer stoßen nie aus der eigenen Reichweite.
    const v = norm(m.x - run.p.x, m.y - run.p.y), n = Math.min(m.c.boss ? 1 : 3, weapon && !run.w.waffe.geschoss ? Math.max(0, run.w.reichweite + m.c.r - len(m.x - run.p.x, m.y - run.p.y)) : 3);
    m.stoss = { x: v.x * n / 3, y: v.y * n / 3, t: 3 };
    run.fx.push({ k: 'funken', x: m.x, y: m.y - 8, dx: v.x, dy: v.y, t: 10, el: element, n: m.c.boss ? 9 : 6 });
  }
  run.fx.push({ k: 'zahl', x: m.x, y: m.y - 20, v: d, t: 24, el: element });
  if (element) applyStatus(run, m, element, d);
  if (m.c.story === 'sammlerin') sammlerinPhase(run, m);
  if (m.hp <= m.hpMax * 0.25) {
    m.hp = Math.max(1, m.hp); m.state = 'erschoepft'; m.seit = run.tick; m.t = Math.round(run.w.bannfenster * TICK); m.dash = null;
    ev(run, 'erschoepft', { id: m.id });
  } else if (m.state === 'ruhe') { m.state = 'jagt'; wakeRoom(run, m); }
}

function applyStatus(run, m, element, d) {
  const z = W.elemente[element].zustand;
  if (z === 'brennt') m.st.brennt = { t: 3 * TICK, dmg: Math.max(1, Math.round(d * 0.1)) };
  else if (z === 'verlangsamt') m.st.verlangsamt = 3 * TICK;
  else if (z === 'geschwaecht') m.st.geschwaecht = 4 * TICK;
  else if (z === 'springt' && !m.st.sprang) {
    const o = nearest(run, m.x, m.y, 48, (q) => q !== m);
    if (o) { o.st.sprang = true; hurtMob(run, o, d * 0.5, { element: null }); o.st.sprang = false; run.fx.push({ k: 'blitz', x0: m.x, y0: m.y - 8, x1: o.x, y1: o.y - 8, t: 6 }); }
  }
}

function smash(run, m) {
  m.state = 'weg';
  run.beute.roh += Math.round((1 + (m.c.selten ? 1 : 0) + (m.c.boss ? 4 : 0) + Math.floor(m.c.stufe / 5)) * (1 + run.w.roh / 100));
  run.beute.material += Math.round((1 + (m.c.boss ? 3 : 0) + Math.floor(m.c.stufe / 4)) * (1 + run.w.material / 100));
  gainXp(run, m);
  run.fx.push({ k: 'splitter', x: m.x, y: m.y - 8, t: 20 });
  ev(run, 'zerschlagen', { id: m.id });
  if (m.c.eigenschaften.includes('platzt')) area(run, m.x, m.y, 26, 10, 'gegner', m.c.element);
}

/** Neue Seelenkraft: erhöht Vorrat und gesamte Seelenkraft, also auch das Level. */
function sammeln(run, n) {
  const h = run.hero, before = h.level;
  h.xp += n; h.seelenkraft = (h.seelenkraft || 0) + n; run.bilanz.gesammelt += n;
  h.level = levelFor(h.xp);
  if (h.level > before) { run.w = werte(h, run.ort); h.hpMax = run.w.hpMax; h.hp = h.hpMax; ev(run, 'level', { level: h.level }); }
}
const einsetzen = (run, n) => { run.hero.seelenkraft -= n; run.bilanz.eingesetzt += n; };
/** Ein Teil der vorhandenen Seelenkraft geht verloren, nie mehr als da ist. Gibt die Menge zurück. */
function verlieren(run, n) {
  const v = Math.min(run.hero.seelenkraft || 0, Math.round(n));
  run.hero.seelenkraft -= v; run.bilanz.verloren += v;
  return v;
}
/** Raub durch einen Kristall: „zehrt“ nimmt Seele, „sammelt“ nimmt Seelenkraft aus dem Lohn des Wesens. */
function raeubern(run, m, d, raub) {
  const h = run.hero;
  if (raub.seele) h.hp = Math.min(h.hpMax, h.hp + Math.round(d * S.kristallRaubSeele));
  if (raub.kraft && !m.c.tutorial) {
    const lohn = seelenLohn(m.c), n = Math.min(Math.round(lohn * S.kristallRaubKraft), Math.round(lohn * S.kristallRaubMax) - (m.geraubt || 0));
    if (n > 0) { m.geraubt = (m.geraubt || 0) + n; sammeln(run, n); run.fx.push({ k: 'seele', x: m.x, y: m.y - 14, t: 16 }); }
  }
}

function gainXp(run, m, faktor = 1) {
  const h = run.hero;
  // xp ist die gesamte Seelenkraft (bestimmt das Level), seelenkraft die vorhandene.
  // Was der Charakter dem Wesen schon geraubt hat, fehlt im Lohn.
  sammeln(run, Math.max(0, Math.round(seelenLohn(m.c) * faktor) - (m.geraubt || 0)));
  if (m.dieb) { // Der Dieb gibt seine Beute zurück. Sie zählt nicht für das Level.
    h.hp = Math.min(h.hpMax, h.hp + (m.dieb.seele || 0));
    if (m.dieb.kraft) { h.seelenkraft += m.dieb.kraft; run.bilanz.verloren -= m.dieb.kraft; }
    ev(run, 'beute_zurueck', { seele: m.dieb.seele || 0, kraft: m.dieb.kraft || 0 }); m.dieb = null;
  }
  if (run.r.chance(beuteChance(m.c))) run.beute.items.push({ seed: (run.seed ^ (m.id * 7919)) >>> 0, level: m.c.stufe, seltenheit: m.c.boss ? 'rissgezeichnet' : m.c.selten ? 'verstaerkt' : null });
  if (m.c.boss) { run.beute.boss = (run.beute.boss || 0) + 1; h.splitter = (h.splitter || 0) + W.waehrung.boss; for (const k of ['seelenkristalle', 'kraftkristalle']) h[k] = Math.min(S.kristallMax, (h[k] || 0) + 1); ev(run, 'boss', { story: m.c.story || null, splitter: W.waehrung.boss }); }
}

/**
 * Weckt die Gruppe eines Wesens. Gildenriss: alle in der Kammer. Waldriss: das Rudel,
 * sonst nur Wesen in der Nähe. Lauernde Wesen bleiben versteckt, bis man nah herankommt.
 */
function wakeRoom(run, m) {
  m.versteckt = false;
  for (const o of run.mobs) {
    if (o === m || o.state !== 'ruhe') continue;
    const same = m.verh === 'kammer' ? o.raum === m.raum : m.rudel ? o.rudel === m.rudel : (!o.versteckt && len(o.x - m.x, o.y - m.y) < 90);
    if (same) { o.state = 'jagt'; o.wach = true; o.versteckt = false; }
  }
}

function nearest(run, x, y, r, filter = () => true) {
  let best = null, bd = r;
  for (const m of run.mobs) {
    if (m.state === 'weg' || !filter(m)) continue;
    const d = len(m.x - x, m.y - y);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}

/** Schaden am Helden. */
function hurtHero(run, dmg, soul = 0, element = null) {
  const p = run.p, h = run.hero, w = run.w, q = run.quelle;
  run.quelle = null;
  if (p.iframes > 0 || p.leap) return;
  if (q?.c.huelle === 'schlick') p.schlick = M.schlickTicks; // Schlick bremst
  dmg *= (1 - w.ruestung / 100) * (element ? 1 - w.elementwehr / 100 : 1);
  soul = Math.round(soul * (1 - w.seelenschutz / 100));
  if (p.shield > 0) { const a = Math.min(p.shield, dmg); p.shield -= a; dmg -= a; }
  dmg = Math.round(dmg);
  if (dmg > 0) {
    const nimmt = Math.min(h.hp, dmg);
    h.hp -= nimmt; p.hurt = 8;
    if (soul) { soul = verlieren(run, soul); run.fx.push({ k: 'seele', x: p.x, y: p.y - 20, t: 20 }); }
    if (q && q.state !== 'weg') stehlen(run, q, nimmt);
    ev(run, 'schaden', { dmg, soul, hp: h.hp, id: q?.id });
    if (p.bann) { p.bann = null; ev(run, 'bann_abbruch'); }
  }
  if (h.hp <= 0) unterliegen(run);
}

/** Raub durch ein Wesen: „zehrt“ nimmt Seele und heilt sich, „sammelt“ nimmt Seelenkraft. Der Dieb trägt die Beute. */
function stehlen(run, m, dmg) {
  const E = m.c.eigenschaften, schutz = 1 - run.w.seelenschutz / 100;
  let seele = 0, kraft = 0;
  if (E.includes('zehrt')) { seele = Math.round(dmg * S.raubSeele * schutz); m.hp = Math.min(m.hpMax, m.hp + seele); }
  if (E.includes('sammelt')) kraft = verlieren(run, S.raubKraft * 20 * m.c.stufe * schutz);
  if (!seele && !kraft) return;
  m.dieb = { seele: (m.dieb?.seele || 0) + seele, kraft: (m.dieb?.kraft || 0) + kraft };
  ev(run, 'raub', { id: m.id, seele, kraft });
}

/** Seele auf 0: Der Kampf ist verloren. Die Hälfte der Rohkristalle und des Materials bleibt im Riss. */
function unterliegen(run) {
  if (run.ende) return;
  run.beute.roh = Math.floor(run.beute.roh / 2);
  run.beute.material = Math.floor(run.beute.material / 2);
  run.ende = 'niederlage';
  ev(run, 'niederlage');
}

/** Fläche: trifft Wesen (seite 'held') oder den Helden (seite 'gegner'). */
function area(run, x, y, r, dmg, seite, element, soul = 0, druck = null, raub = null) {
  run.fx.push({ k: 'ring', x, y, r, t: 10, el: element });
  if (seite === 'held') { for (const m of run.mobs) if (m.state !== 'weg' && len(m.x - x, m.y - y) <= r + m.c.r) hurtMob(run, m, dmg, { element, druck, raub }); }
  else if (len(run.p.x - x, run.p.y - y) <= r + 4) hurtHero(run, dmg, soul, element);
}

function line(run, x, y, dir, l, w, dmg, seite, element, soul = 0, druck = null, raub = null) {
  run.fx.push({ k: 'strahl', x, y, dx: dir.x, dy: dir.y, l, w, t: 8, el: element });
  const test = (px, py, r) => {
    const rx = px - x, ry = py - y, along = rx * dir.x + ry * dir.y, side = Math.abs(rx * dir.y - ry * dir.x);
    return along >= -r && along <= l + r && side <= w / 2 + r;
  };
  if (seite === 'held') { for (const m of run.mobs) if (m.state !== 'weg' && test(m.x, m.y - 4, m.c.r)) hurtMob(run, m, dmg, { element, druck, raub }); }
  else if (test(run.p.x, run.p.y - 4, 4)) hurtHero(run, dmg, soul, element);
}

/** Hollertee aus der Kräuterstube (früher Heiltrank). */
export const TRANK = { heilung: S.tee, heilungStark: S.teeStark, abklingen: S.teeSekunden, kraeuter: 3 };

const spar = (w) => 1 - w.sparsamkeit / 100;
/** Kosten einer Kristall-Fähigkeit in Seelenkraft. w: Werte des Charakters. */
export const faehigkeitKosten = (w, a) => Math.max(1, Math.round(S.faehigkeit * 20 * a.stufe * spar(w)));
/** Kosten für einmal Heilen in Seelenkraft. */
export const heilenKosten = (w, h) => Math.max(1, Math.round(S.heilenKosten * 20 * h.level * spar(w)));

/** Heilen, Hollertee, Seelenkristall und Kraftkristall. */
function vorrat(run, inp) {
  const p = run.p, h = run.hero;
  for (const k of ['cdTrank', 'cdHeilen', 'cdKristall']) if (p[k] > 0) p[k]--;
  const fuellen = (anteil, el) => { h.hp = Math.min(h.hpMax, h.hp + Math.round(h.hpMax * anteil)); run.fx.push({ k: 'zahl', x: p.x, y: p.y - 26, v: '+', t: 24, el }); };
  if (inp.trank && (h.traenke || 0) > 0 && !p.cdTrank && h.hp < h.hpMax) {
    h.traenke--; fuellen(h.moorrezept ? TRANK.heilungStark : TRANK.heilung, 'moder'); p.cdTrank = TRANK.abklingen * TICK; ev(run, 'trank');
  }
  if (inp.heilen && !p.cdHeilen && h.hp < h.hpMax) {
    const k = heilenKosten(run.w, h);
    if (h.seelenkraft >= k) { einsetzen(run, k); fuellen(S.heilen, 'moder'); p.cdHeilen = S.heilenTicks; ev(run, 'heilen', { kosten: k }); }
    else { p.cdHeilen = 10; ev(run, 'zu_wenig'); }
  }
  if (inp.seelenkristall && (h.seelenkristalle || 0) > 0 && !p.cdKristall && h.hp < h.hpMax) {
    h.seelenkristalle--; fuellen(S.seelenkristall, 'glut'); p.cdKristall = S.kristallTicks; ev(run, 'seelenkristall');
  }
  if (inp.kraftkristall && (h.kraftkristalle || 0) > 0 && !p.cdKristall) { // zählt nicht für das Level
    h.kraftkristalle--; h.seelenkraft += Math.round(S.kraftkristall * 20 * h.level); p.cdKristall = S.kristallTicks;
    run.fx.push({ k: 'seele', x: p.x, y: p.y - 20, t: 20 }); ev(run, 'kraftkristall');
  }
}

/** Gefahrenzone unter dem Charakter oder null. */
export const zoneBei = (map, x, y) => (map.zonen || []).find((z) => ((x - z.x) / z.r) ** 2 + ((y - z.y) / (z.r * 0.7)) ** 2 < 1) || null;
/** Gefahrenzonen ziehen Seele ab, alle 0,5 s. Ausweichen und Sprung schützen. */
function stepZone(run) {
  const p = run.p, h = run.hero, z = zoneBei(run.map, p.x, p.y);
  if (z) {
    if (p.zone !== z.art) { p.zone = z.art; p.zoneT = 0; ev(run, 'zone', { art: z.art }); }
    p.zoneT++; p.nachT = W.zonen[z.art].nach;
  } else if (p.nachT > 0) p.nachT--;
  else { p.zone = null; p.zoneT = 0; return; }
  const Z = W.zonen[p.zone], t = p.zoneT + (Z.nach - p.nachT);
  if (p.zoneT <= Z.frei || t % 15 !== 0 || p.iframes > 0 || p.leap) return;
  const d = Math.max(1, Math.round(h.hpMax * Z.rate / 2 * (1 - run.w.seelenschutz / 100)));
  h.hp = Math.max(0, h.hp - d); p.hurt = 4;
  run.fx.push({ k: 'zahl', x: p.x, y: p.y - 22, v: d, t: 20, el: 'zone' });
  ev(run, 'zone_schaden', { dmg: d, hp: h.hp });
  if (h.hp <= 0) unterliegen(run);
}

/**
 * Ein Tick. inp: { mx, my, hit, halten, dodge, cast (0..2 oder -1), bann (gehalten), trank, heilen, seelenkristall, kraftkristall }.
 * ziel: Richtung { x, y } für cast. Ohne ziel zielt die Fähigkeit automatisch.
 * halten: Der Schlag kommt vom gehaltenen Knopf. Er trifft kein erschöpftes Wesen.
 */
export function step(run, inp) {
  if (run.ende) return;
  run.tick++;
  const p = run.p, h = run.hero, map = run.map;
  if (run.tick % 10 === 1) run.flow = flowField(map, p.x, p.y);
  for (let i = 0; i < 3; i++) if (p.cds[i] > 0) p.cds[i]--;
  if (p.cdHit > 0) p.cdHit--;
  if (p.cdDodge > 0) p.cdDodge--;
  vorrat(run, inp);
  if (p.iframes > 0) p.iframes--;
  if (p.hurt > 0) p.hurt--;
  if (p.swing > 0) p.swing--;
  if (p.serieVoll > 0) p.serieVoll--;
  if (p.shieldT > 0 && --p.shieldT === 0) p.shield = 0;

  // Bewegung, Ausweichen, Sprung
  const w = run.w, speed = 2.4 * w.tempo * (p.schlick > 0 ? M.schlickTempo : 1);
  if (p.schlick > 0) p.schlick--;
  if (p.leap) {
    const L = p.leap; L.t++;
    move(map, p, L.dx / L.n, L.dy / L.n);
    if (L.t >= L.n) { p.leap = null; area(run, p.x, p.y, L.radius, L.dmg, 'held', L.el, 0, L.druck, L.raub); }
  } else if (p.dodge) {
    move(map, p, p.dodge.dx, p.dodge.dy);
    if (--p.dodge.t <= 0) p.dodge = null;
  } else {
    const m = len(inp.mx, inp.my);
    p.moving = m > 0.15 && !p.bann;
    if (p.moving) {
      p.face = norm(inp.mx, inp.my);
      move(map, p, inp.mx * speed, inp.my * speed);
    }
    if (inp.dodge && p.cdDodge === 0) {
      const d = m > 0.15 ? norm(inp.mx, inp.my) : p.face, n = HELD.ausweichen.dauer;
      p.dodge = { dx: d.x * HELD.ausweichen.weg / n, dy: d.y * HELD.ausweichen.weg / n, t: n };
      p.iframes = n; p.cdDodge = w.ausweichen; p.bann = null;
      ev(run, 'ausweichen');
    }
  }
  if (Math.abs(p.face.x) > Math.abs(p.face.y) * 1.1) p.dir = p.face.x < 0 ? 1 : 2; else p.dir = p.face.y < 0 ? 3 : 0;

  // Waffe: Ziel automatisch, wenn ein Wesen nah ist
  if (inp.hit && p.cdHit === 0 && !p.dodge && !p.leap) {
    const fern = !!w.waffe.geschoss, reach = w.reichweite;
    const druck = inp.halten ? null : run.tick, trifft = (m) => m.state !== 'erschoepft' || absicht(m, druck);
    const tgt = nearest(run, p.x, p.y, fern ? reach : 44, trifft);
    if (tgt) p.face = norm(tgt.x - p.x, tgt.y - p.y);
    p.cdHit = w.waffeAbklingen; p.swing = fern ? 0 : 8; p.shot = fern ? 6 : 0; p.bann = null;
    let dmg = w.waffeSchaden;
    const K = klasse(h);
    if (K.serie && !fern) { // Klingenläufer: jeder 3. Treffer in Folge trifft doppelt
      if (!p.serie || run.tick - p.serie.t > K.serieTicks) p.serie = { n: 0, t: 0 };
      if (p.serie.n === K.serie - 1) { dmg *= 2; p.serieVoll = 8; }
    }
    let any = false;
    if (fern) {
      const v = w.waffe.geschoss;
      const nebel = !!w.waffe.nebel; // Nebelweber: langsame Nebelkugel, etwas größer
      run.shots.push({ seite: 'held', x: p.x + p.face.x * 6, y: p.y - 10 + p.face.y * 4, vx: p.face.x * v, vy: p.face.y * v, r: nebel ? 4 : 2, rest: reach, dmg, el: null, hit: new Set(), druck, waffe: true, bolzen: !nebel, nebelkugel: nebel });
    }
    if (!fern) for (const m of run.mobs) {
      if (m.state === 'weg' || !trifft(m)) continue;
      const dx = m.x - p.x, dy = (m.y - 4) - (p.y - 4), d = len(dx, dy);
      if (d > reach + m.c.r + 4) continue;
      if (d > 6 && (dx * p.face.x + dy * p.face.y) / d < 0.1) continue;
      hurtMob(run, m, dmg, { weapon: true, druck });
      any = true;
    }
    if (any) charge(run);
    if (K.serie && !fern) { if (any) { p.serie.n = (p.serie.n + 1) % K.serie; p.serie.t = run.tick; if (p.serieVoll === 8) ev(run, 'serie'); } else p.serie = null; }
    if (!fern) ev(run, 'schlag', { treffer: any });
  }

  // Kristall-Fähigkeit
  if (inp.cast >= 0 && h.crystals[inp.cast] && p.cds[inp.cast] === 0 && !p.dodge && !p.leap && h.seelenkraft < faehigkeitKosten(w, h.crystals[inp.cast])) {
    p.cds[inp.cast] = 10; ev(run, 'zu_wenig');
  } else if (inp.cast >= 0 && h.crystals[inp.cast] && p.cds[inp.cast] === 0 && !p.dodge && !p.leap) {
    const a = h.crystals[inp.cast];
    einsetzen(run, faehigkeitKosten(w, a));
    const tgt = nearest(run, p.x, p.y, 120);
    if (inp.ziel) p.face = norm(inp.ziel.x, inp.ziel.y); // von Hand gezielt
    else if (tgt && a.ziel !== 'selbst') p.face = norm(tgt.x - p.x, tgt.y - p.y);
    const mul = (1 + (w.kristallkraft + (w.b['el_' + a.element] || 0) + (w.b['form_' + a.art] || 0)) / 100) * (1 + 0.1 * (a.schliff || 0));
    cast(run, { ...a, schaden: Math.round(a.schaden * mul) });
    p.cds[inp.cast] = Math.round(a.abklingen * (1 - w.fokus / 100) * (1 - w.kristallRabatt / 100));
    p.bann = null;
    ev(run, 'kristall', { art: a.art });
  }

  // Bannen (M6): Halten lädt den Kraftbalken, Loslassen wirft den Bannkristall. Kurz tippen wirft mit dem kleinsten Einsatz.
  if (inp.bann) {
    const tgt = p.bann ? run.mobs[p.bann.id] : nearest(run, p.x, p.y, 48, (m) => m.state === 'erschoepft');
    if (tgt && tgt.state === 'erschoepft' && kannBannen(h, tgt, w.bannkraft) && len(tgt.x - p.x, tgt.y - p.y) < 56) {
      if (!p.bann) { p.bann = { id: tgt.id, t: 0 }; ev(run, 'bann_start'); }
      else if (p.bann.t < w.bannTicks) p.bann.t++;
    } else if (p.bann) { p.bann = null; ev(run, 'bann_abbruch'); }
  } else if (p.bann) {
    const tgt = run.mobs[p.bann.id];
    const kraft = Math.min(1, p.bann.t / w.bannTicks);
    p.bann = null;
    if (tgt && tgt.state === 'erschoepft' && kannBannen(h, tgt, w.bannkraft)) {
      run.fx.push({ k: 'wurf', x: p.x, y: p.y - 12, x1: tgt.x, y1: tgt.y - 8, t: 8 });
      banish(run, tgt, kraft);
    }
  }

  stepBegleiter(run);
  // Regeneration wirkt nur im Kampf, sonst füllt Warten die Seele kostenlos.
  if (p.shot > 0) p.shot--;
  const reg = w.regeneration;
  if (reg && run.tick % (5 * TICK) === 0 && imKampf(run)) h.hp = Math.min(h.hpMax, h.hp + Math.round(reg));

  for (const m of run.mobs) stepMob(run, m);
  stepShots(run);
  if (!run.ende) stepZone(run);
  for (const f of run.fx) f.t--;
  run.fx = run.fx.filter((f) => f.t > 0);
}

const imKampf = (run) => run.mobs.some((m) => m.state === 'jagt' || m.state === 'anlauf' || m.state === 'erholung');

/** Waffentreffer laden die Kristalle. */
function charge(run) { const l = run.w.ladung * (run.regel?.ladung || 1); for (let i = 0; i < 3; i++) run.p.cds[i] = Math.max(0, run.p.cds[i] - l); }

/** Wegsuche: Breitensuche über die Kacheln vom Helden aus. Jede Kachel kennt ihren Abstand. */
export function flowField(map, x, y) {
  const T = 16, w = map.w, h = map.h, dist = new Int16Array(w * h).fill(-1);
  const sx = Math.floor(x / T), sy = Math.floor((y - 3) / T);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;
  const q = new Int32Array(w * h); let qh = 0, qt = 0;
  dist[sy * w + sx] = 0; q[qt++] = sy * w + sx;
  while (qh < qt) {
    const i = q[qh++], cx = i % w, cy = (i / w) | 0, d = dist[i];
    if (d > 250) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, j = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || dist[j] >= 0) continue;
      if (!free(map, nx * T + 8, ny * T + 11)) continue;
      dist[j] = d + 1; q[qt++] = j;
    }
  }
  return { w, dist };
}

/** Richtung zur Nachbarkachel, die dem Helden näher ist. */
function flowDir(run, m) {
  const f = run.flow; if (!f) return null;
  const T = 16, cx = Math.floor(m.x / T), cy = Math.floor((m.y - 3) / T), here = f.dist[cy * f.w + cx];
  let best = null, bd = here < 0 ? 1e9 : here;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const d = f.dist[(cy + dy) * f.w + cx + dx];
    if (d >= 0 && d < bd && (dx === 0 || dy === 0 || (f.dist[cy * f.w + cx + dx] >= 0 && f.dist[(cy + dy) * f.w + cx] >= 0))) { bd = d; best = [dx, dy]; }
  }
  if (!best) return null;
  return norm((cx + best[0]) * T + 8 - m.x, (cy + best[1]) * T + 11 - m.y);
}

/** Vorrat an Bannkristallen eines Grades (1 bis 4). */
/** Anzahl der Güten eines Bannkristalls (I bis V). */
export const BANN_GRADE = 5;
export const BANN_KEY = (g) => (g === 1 ? 'bannkristalle' : 'bannkristalle' + g);
export const bannVorrat = (h, g) => h[BANN_KEY(g)] || 0;

/** Seelenstufe: Level aus der gesamten Seelenkraft, ohne Obergrenze und mit Nachkommastellen (Entwurf M6, Kapitel 2.1). */
export function seelenstufe(xp) {
  const X = W.xp;
  let l = 1;
  while (l < X.length && xp >= X[l]) l++;
  if (l < X.length) return l + (xp - X[l - 1]) / (X[l] - X[l - 1]);
  let basis = X[X.length - 1]; // über die Tabelle hinaus mit derselben Formel weiter
  for (;;) { const schritt = Math.round(100 * l * Math.sqrt(l)); if (xp < basis + schritt) return l + (xp - basis) / schritt; basis += schritt; l++; }
}

const B = W.bannen;
/** e^x nur mit +, −, ×, ÷: auf jedem Gerät dasselbe Ergebnis (Math.exp darf je nach Gerät abweichen). */
export function expGleich(x) {
  let n = 0;
  while (x > 0.5) { x /= 2; n++; }
  while (x < -0.5) { x /= 2; n++; }
  let s = 1, t = 1;
  for (let i = 1; i < 18; i++) { t = t * x / i; s += t; }
  while (n-- > 0) s *= s;
  return s;
}
/** Chance (0 bis 1), dass ein Bannkristall des Grads g das Wesen m bannt. */
export function bannChance(h, m, g, bannkraft = 0, kraft = 0) {
  if (m.c.story === 'sammlerin') return 1;
  if (m.c.tutorial) return 1; // Das erste Bannen im Tutorial gelingt immer.
  const abstand = m.c.stufe - seelenstufe(h.xp || 0);
  let p = B.max / (1 + expGleich((abstand + B.versatz) / B.breite));
  p *= B.guete[g - 1] || 1;
  const rest = Math.max(0, Math.min(1, m.hp / (m.hpMax * 0.25)));
  p *= 1 + B.restleben * (1 - rest);
  if (m.c.story) p *= B.story; else if (m.c.boss) p *= B.boss; else if (m.c.selten) p *= B.selten;
  p *= 1 + bannkraft / 100;
  p *= einsatzMal(kraft);
  p *= 1 + B.fehlBonus * (m.fehl || 0); // Jeder Fehlschlag lockert die Seele.
  return Math.max(B.min, Math.min(B.max, p));
}

/** Seelenkraft, die ein Wesen ohne Abstands-Faktor gibt. */
const seelenLohn = (c) => 20 * c.stufe * (c.selten ? 2 : 1) * (c.boss ? 5 : 1);
const frei = (m) => m.c.tutorial || m.c.story === 'sammlerin';
/** Kosten in Seelenkraft für die Kraft k (0 bis 1). Tutorial und Sammlerin: 0. */
export const einsatzKosten = (m, k) => frei(m) ? 0 : Math.max(1, Math.round(seelenLohn(m.c) * (B.einsatz.min + (B.einsatz.max - B.einsatz.min) * k)));
/** Faktor auf die Bannchance für die Kraft k. */
export const einsatzMal = (k) => 1 + (B.einsatz.malMax - 1) * k;
/** Größte Kraft, die die Seelenkraft erlaubt. -1: nicht einmal der kleinste Einsatz. */
export function maxKraft(h, m) {
  if (frei(m)) return 1;
  const s = h.seelenkraft || 0;
  if (einsatzKosten(m, 0) > s) return -1;
  if (einsatzKosten(m, 1) <= s) return 1;
  let lo = 0, hi = 1; // größtes k mit Kosten ≤ Seelenkraft
  for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (einsatzKosten(m, mid) <= s) lo = mid; else hi = mid; }
  return lo;
}
/** Bannen möglich: ein Bannkristall da und genug Seelenkraft für den kleinsten Einsatz. */
export const kannBannen = (h, m, bannkraft = 0) => m.c.story === 'sammlerin' || (bannGrade(h, m, bannkraft) > 0 && maxKraft(h, m) >= 0);

/** Welcher Bannkristall? Der kleinste Grad, der fast so gut ist wie der beste vorhandene (höchstens 2 Prozentpunkte und höchstens 10 % weniger). 0: keiner da. */
export function bannGrade(h, m, bannkraft = 0, einsatz = 0) {
  const da = [1, 2, 3, 4, 5].filter((g) => g <= BANN_GRADE && bannVorrat(h, g) > 0);
  if (!da.length) return 0;
  const best = Math.max(...da.map((g) => bannChance(h, m, g, bannkraft, einsatz)));
  return da.find((g) => bannChance(h, m, g, bannkraft, einsatz) >= best - Math.min(0.02, best * 0.1));
}

function banish(run, m, kraft = 0) {
  const h = run.hero, p = run.p;
  if (m.c.story === 'sammlerin') { // Auflösen statt Bannen: kein Kristall, die Fragmente kehren zurück
    m.state = 'weg'; p.bann = null;
    for (const o of run.mobs) if (o.state !== 'weg' && o.echo) { o.state = 'weg'; run.fx.push({ k: 'bann', x: o.x, y: o.y - 8, t: 30 }); }
    gainXp(run, m);
    run.fx.push({ k: 'bann', x: m.x, y: m.y - 8, t: 30 }, { k: 'ring', x: m.x, y: m.y, r: 80, t: 20 });
    ev(run, 'aufgeloest', { id: m.id });
    return;
  }
  const e = Math.min(kraft, maxKraft(h, m)), kosten = einsatzKosten(m, e);
  const g = bannGrade(h, m, run.w.bannkraft, e), chance = bannChance(h, m, g, run.w.bannkraft, e);
  p.bann = null;
  h[BANN_KEY(g)] = bannVorrat(h, g) - 1;
  if (kosten) einsetzen(run, kosten); // Der Einsatz ist bei Erfolg und Fehlschlag weg.
  if (!run.r.chance(chance)) { // Fehlschlag: Das Wesen reißt sich los.
    m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * B.fehlLeben));
    m.fehl = (m.fehl || 0) + 1;
    m.t = Math.max(1, m.t - B.fehlTicks); m.flash = 6;
    run.fx.push({ k: 'ring', x: m.x, y: m.y - 6, r: 22, t: 12 });
    ev(run, 'bann_fehl', { id: m.id, chance, grad: g, kraft: e, kosten });
    return;
  }
  m.state = 'weg';
  const a = abilityOf(m.c);
  a.id = `${run.seed}-${m.id}`;
  if (m.c.boss) a.kern = true;
  if (m.c.story) { a.story = m.c.story; a.passiv = m.c.story === 'faehrmann' ? { art: 'seelenschutz', wert: 15 } : { art: 'jaeger', wert: 15 }; a.schaden = Math.round(a.schaden * 1.2); }
  const slot = h.crystals.indexOf(null);
  if (slot >= 0) h.crystals[slot] = a; else (h.kasten ||= []).push(a);
  run.w = werte(h, run.ort);
  gainXp(run, m, Math.max(B.lohnMin, Math.min(B.lohnMax, expGleich((m.c.stufe - seelenstufe(h.xp)) / 10 * 0.6931471805599453))));
  run.fx.push({ k: 'bann', x: m.x, y: m.y - 8, t: 30 });
  ev(run, 'gebannt', { id: m.id, slot, art: a.art, element: a.element, chance, grad: g, kraft: e, kosten });
}

function cast(run, a) {
  const p = run.p, f = p.face, el = a.element, E = a.eigenschaften;
  const raub = E.includes('zehrt') || E.includes('sammelt') ? { seele: E.includes('zehrt'), kraft: E.includes('sammelt') } : null;
  const A = W.faehigkeiten[a.art];
  switch (a.art) {
    case 'schuss': case 'welle': {
      const dirs = E.includes('teilt') ? [-0.25, 0, 0.25] : [0];
      for (const da of dirs) {
        const d = norm(f.x - f.y * da, f.y + f.x * da);
        run.shots.push({
          seite: 'held', x: p.x + d.x * 6, y: p.y - 6 + d.y * 6, vx: d.x * A.tempo, vy: d.y * A.tempo, r: A.r, rest: A.reichweite,
          dmg: a.schaden * (dirs.length > 1 ? 0.5 : 1), el, art: a.art, pierce: a.art === 'welle' || E.includes('durchdringt'), prall: E.includes('prallt') ? 2 : 0,
          platzt: E.includes('platzt'), spur: E.includes('hinterlaesst'), raub, hit: new Set(), druck: run.tick,
        });
      }
      break;
    }
    case 'strahl': line(run, p.x, p.y - 6, f, A.reichweite, A.breite + (E.includes('durchdringt') ? 3 : 0), a.schaden, 'held', el, 0, run.tick, raub); break;
    case 'wirbel': area(run, p.x, p.y - 4, A.reichweite, a.schaden, 'held', el, 0, run.tick, raub); if (E.includes('zieht')) pull(run, p.x, p.y, 60); break;
    case 'sprung': p.leap = { dx: f.x * A.reichweite, dy: f.y * A.reichweite, n: A.dauer, t: 0, radius: A.radius, dmg: a.schaden, el, druck: run.tick, raub }; break;
    case 'schild': p.shield = Math.round(a.schaden * 1.5); p.shieldT = A.dauer; area(run, p.x, p.y, A.radius, a.schaden * 0.5, 'held', el, 0, run.tick, raub); break;
  }
}

function pull(run, x, y, r) {
  for (const m of run.mobs) if (m.state !== 'weg' && len(m.x - x, m.y - y) < r) move(run.map, m, (x - m.x) * 0.4, (y - m.y) * 0.4);
}

function stepMob(run, m) {
  if (m.state === 'weg') return;
  const p = run.p, F = W.formen[m.c.form];
  if (m.flash > 0) m.flash--;
  if (m.stoss) { move(run.map, m, m.stoss.x, m.stoss.y); if (--m.stoss.t <= 0) m.stoss = null; }
  for (const k of ['verlangsamt', 'geschwaecht']) if (m.st[k] > 0) m.st[k]--;
  if (m.st.brennt) { if (--m.st.brennt.t % 15 === 0 && m.state !== 'erschoepft') hurtMob(run, m, m.st.brennt.dmg); if (m.st.brennt && m.st.brennt.t <= 0) m.st.brennt = null; }
  if (m.state === 'weg') return;
  const dx = p.x - m.x, dy = p.y - m.y, d = len(dx, dy);
  const sp = F.tempo * (m.st.verlangsamt ? 0.5 : 1) * (m.c.boss ? 1.1 : 1) * (run.regel?.mobTempo || 1);
  m.t--;
  switch (m.state) {
    case 'ruhe': {
      const sicht = m.versteckt ? 34 : 96;
      if (d < sicht) {
        const auf = m.versteckt;
        m.state = 'jagt'; m.wach = true; wakeRoom(run, m); ev(run, auf ? 'auftauchen' : 'gesehen', { id: m.id });
        if (auf) m.t = 12; // kurzer Moment zum Reagieren
        break;
      }
      // Umherstreifen: kleine Wege um den Startpunkt. Ein Rudel folgt dem ersten Tier.
      if (m.verh === 'streifen' || m.verh === 'rudel') {
        const lead = m.rudel ? run.mobs.find((o) => o.rudel === m.rudel && o.state !== 'weg') : m;
        if (lead === m) {
          if (!m.ziel || m.t <= 0) { const v = norm(run.r.next() * 2 - 1, run.r.next() * 2 - 1), rr = 12 + run.r.next() * 40; m.ziel = { x: m.home.x + v.x * rr, y: m.home.y + v.y * rr }; m.t = 60 + run.r.int(90); }
        } else if (lead) m.ziel = { x: lead.x + ((m.id % 3) - 1) * 14, y: lead.y + ((m.id >> 1) % 2 ? 12 : -10) };
        if (m.ziel) {
          const zx = m.ziel.x - m.x, zy = m.ziel.y - m.y, zd = len(zx, zy);
          if (zd > 3) { const v = norm(zx, zy); move(run.map, m, v.x * sp * 0.35, v.y * sp * 0.35); m.aim = v; }
        }
      }
      break;
    }
    case 'jagt': {
      if (m.verh === 'tauchen' && tauchen(run, m, d)) break;
      const reach = F.reichweite + (m.c.boss ? 8 : 0);
      if (d <= reach && m.t <= 0) {
        m.state = 'anlauf'; m.t = F.anlauf; m.aim = norm(dx, dy); ev(run, 'anlauf', { id: m.id });
        break;
      }
      let vx = dx / (d || 1), vy = dy / (d || 1);
      if (d > 28) { const fd = flowDir(run, m); if (fd) { vx = fd.x; vy = fd.y; } }
      if (F.abstand && d < F.abstand) { vx = -vx * 0.5; vy = -vy * 0.5; if (!free(run.map, m.x + vx * 6, m.y + vy * 6)) { vx = 0; vy = 0; } }
      else if (d < m.c.r + 9) { vx = 0; vy = 0; } // nicht in den Helden laufen
      // seitlich ausweichen, wenn andere Wesen im Weg sind
      for (const o of run.mobs) if (o !== m && o.state !== 'weg') {
        const ox = m.x - o.x, oy = m.y - o.y, od = len(ox, oy);
        if (od < 14 && od > 0) { vx += ox / od * 0.6; vy += oy / od * 0.6; }
      }
      const v = norm(vx, vy), k = Math.min(1, len(vx, vy));
      if (!(F.abstand && Math.abs(d - F.abstand) < 10)) move(run.map, m, v.x * sp * k, v.y * sp * k);
      break;
    }
    case 'anlauf':
      if (m.c.form !== 'flatterer' && m.c.form !== 'kriecher') m.aim = norm(m.aim.x * 3 + dx / (d || 1), m.aim.y * 3 + dy / (d || 1));
      if (m.t <= 0) { attack(run, m, F); m.state = 'erholung'; m.t = F.erholung; }
      break;
    case 'erholung':
      if (m.dash) { move(run.map, m, m.dash.x, m.dash.y); if (len(p.x - m.x, p.y - m.y) < 10 && !m.dash.hit) { m.dash.hit = true; run.quelle = m; hurtHero(run, m.c.schaden, seelenSchaden(m.c), m.c.element); } if (--m.dash.t <= 0) m.dash = null; }
      if (m.t <= 0) { m.state = 'jagt'; m.t = 10; }
      break;
    case 'erschoepft':
      if (m.t <= 0 && (!p.bann || p.bann.id !== m.id)) { m.state = 'jagt'; m.hp = Math.round(m.hpMax * 0.4); m.t = 20; ev(run, 'erholt', { id: m.id }); }
      break;
  }
}

/** Moor: Das Wesen taucht ab und kommt nahe beim Helden wieder hoch. Liefert true, wenn es getaucht ist. */
function tauchen(run, m, d) {
  const [a, b] = M.tauchenTicks;
  if (m.tauch == null) m.tauch = a + run.r.int(b - a);
  if (--m.tauch > 0 || d > 220) return false;
  m.tauch = a + run.r.int(b - a);
  const p = run.p;
  for (let k = 0; k < 16; k++) {
    const v = norm(run.r.next() * 2 - 1, run.r.next() * 2 - 1), rr = 48 + run.r.next() * 36;
    const x = p.x + v.x * rr, y = p.y + v.y * rr;
    if (!free(run.map, x, y)) continue;
    run.fx.push({ k: 'blasen', x: m.x, y: m.y, t: 24 }, { k: 'blasen', x, y, t: 24 });
    m.x = x; m.y = y; m.state = 'erholung'; m.t = 26; m.dash = null;
    ev(run, 'abtauchen', { id: m.id });
    return true;
  }
  return false;
}

/** Sammlerin: Bei 70 % und 45 % Leben ruft sie ein Echo aus den Fetzen, die man kennt. */
const ECHOS = [
  { name: 'Grauhirsch', form: 'springer', element: 'moder', eigenschaft: 'zehrt', huelle: 'pelz' },
  { name: 'Fährmann', form: 'schlaengler', element: 'frost', eigenschaft: 'zieht', huelle: 'schuppe' },
];
function sammlerinPhase(run, m) {
  m.phase ||= 0;
  if (m.phase >= G.phasen.length || m.hp > m.hpMax * G.phasen[m.phase]) return;
  const E = ECHOS[m.phase++];
  const c = createCreature(run.seed + 911 * m.phase, { stufe: m.c.stufe - 4, form: E.form, element: E.element, eigenschaft: E.eigenschaft, huelle: E.huelle, selten: false });
  c.name = E.name; c.story = 'echo'; c.hp = Math.round(c.hp * 1.5);
  const v = norm(run.p.x - m.x, run.p.y - m.y);
  let x = m.x - v.y * 40, y = m.y + v.x * 40;
  if (!free(run.map, x, y)) { x = m.x; y = m.y + 20; }
  run.mobs.push({ id: run.mobs.length, c, x, y, raum: m.raum, hp: c.hp, hpMax: c.hp, state: 'jagt', t: 20, aim: { x: 0, y: 1 }, st: {}, flash: 0, wach: true, dash: null, verh: 'kammer', rudel: 0, home: { x, y }, ziel: null, versteckt: false, echo: true });
  run.fx.push({ k: 'ring', x, y, r: 30, t: 20 });
  ev(run, 'echo', { id: run.mobs.length - 1, name: E.name });
}

/** Begleiterin (Kaja im Grund): folgt dem Helden, gibt im Kampf einen Schild und heilt bei wenig Leben. */
function stepBegleiter(run) {
  const b = run.begleiter, p = run.p, h = run.hero;
  if (!b) return;
  const zx = p.x - p.face.x * 20 - 10, zy = p.y - p.face.y * 14 + 4, d = len(zx - b.x, zy - b.y);
  b.moving = d > 6;
  if (d > 140) { b.x = p.x; b.y = p.y + 2; } // nachholen
  else if (b.moving) { const v = norm(zx - b.x, zy - b.y), sp = Math.min(d, 2.6); move(run.map, b, v.x * sp, v.y * sp); b.dir = Math.abs(v.x) > Math.abs(v.y) ? (v.x < 0 ? 1 : 2) : (v.y < 0 ? 3 : 0); }
  if (b.cd > 0) { b.cd--; return; }
  if (!imKampf(run)) return;
  b.cd = G.kajaTicks;
  if (h.hp < h.hpMax * 0.4) { h.hp = Math.min(h.hpMax, h.hp + Math.round(h.hpMax * G.kajaHeilung)); ev(run, 'kaja', { was: 'heilung' }); }
  else { p.shield = Math.max(p.shield, G.kajaSchild); p.shieldT = 150; ev(run, 'kaja', { was: 'schild' }); }
  run.fx.push({ k: 'ring', x: p.x, y: p.y - 6, r: 24, t: 14 });
}

/** Seelenkraft, die ein Seelenangriff nimmt. Im Tutorial keine. */
const seelenSchaden = (c) => (c.seelenangriff && !c.tutorial ? Math.round(20 * c.stufe * (c.boss ? S.seelenangriffBoss : S.seelenangriff)) : 0);

function attack(run, m, F) {
  run.quelle = m;
  const soul = seelenSchaden(m.c), dmg = m.c.schaden, el = m.c.element;
  switch (F.angriff) {
    case 'schuss': {
      const n = m.c.eigenschaften.includes('teilt') ? [-0.2, 0, 0.2] : [0];
      for (const da of n) { const d = norm(m.aim.x - m.aim.y * da, m.aim.y + m.aim.x * da); run.shots.push({ seite: 'gegner', quelle: m.id, x: m.x, y: m.y - 14, vx: d.x * 3.2, vy: d.y * 3.2, r: 3, rest: 150, dmg, el, soul, hit: new Set(), prall: m.c.eigenschaften.includes('prallt') ? 2 : 0 }); }
      break;
    }
    case 'welle': run.shots.push({ seite: 'gegner', quelle: m.id, x: m.x, y: m.y - 3, vx: m.aim.x * 2.6, vy: m.aim.y * 2.6, r: 6, rest: F.reichweite + 24, dmg, el, soul, art: 'welle', pierce: true, hit: new Set() }); break;
    case 'satz': m.dash = { x: m.aim.x * 4.5, y: m.aim.y * 4.5, t: 9 }; break;
    case 'stampfer': area(run, m.x + m.aim.x * 10, m.y + m.aim.y * 10, 22 + (m.c.boss ? 10 : 0), dmg, 'gegner', el, soul); break;
    case 'peitsche': line(run, m.x, m.y - 6, m.aim, F.reichweite + 8, 7, dmg, 'gegner', el, soul); break;
    case 'wirbel': area(run, m.x, m.y - 4, 26 + (m.c.boss ? 10 : 0), dmg, 'gegner', el, soul); break;
  }
}

function stepShots(run) {
  for (const s of run.shots) {
    s.x += s.vx; s.y += s.vy; s.rest -= len(s.vx, s.vy);
    if (s.spur && run.tick % 6 === 0) run.fx.push({ k: 'spur', x: s.x, y: s.y + 4, t: 90, el: s.el, dmg: Math.round(s.dmg * 0.1) });
    if (!flugFrei(run.map, s.x, s.y + 6) && s.art !== 'welle') {
      if (s.prall > 0) { s.prall--; if (!flugFrei(run.map, s.x - s.vx, s.y + 6)) s.vy = -s.vy; else s.vx = -s.vx; s.x += s.vx; s.y += s.vy; } else s.rest = 0;
    }
    if (s.seite === 'held') {
      for (const m of run.mobs) {
        if (m.state === 'weg' || s.hit.has(m.id) || (m.state === 'erschoepft' && !absicht(m, s.druck ?? null))) continue;
        if (len(m.x - s.x, m.y - 6 - s.y) <= s.r + m.c.r + 2) {
          s.hit.add(m.id); hurtMob(run, m, s.dmg, { element: s.el, weapon: !!s.waffe, druck: s.druck ?? null, raub: s.raub || null });
          if (s.waffe) { charge(run); ev(run, 'schlag', { treffer: true }); }
          if (!s.pierce) { s.rest = 0; break; }
        }
      }
    } else if (len(run.p.x - s.x, run.p.y - 6 - s.y) <= s.r + 4 && !s.hit.has('p')) {
      s.hit.add('p'); if (run.p.iframes <= 0) { run.quelle = run.mobs[s.quelle]; hurtHero(run, s.dmg, s.soul, s.el); if (!s.pierce) s.rest = 0; }
    }
    if (s.rest <= 0 && s.waffe && !s.hit.size) { s.waffe = false; ev(run, 'schlag', { treffer: false }); }
    if (s.rest <= 0 && s.platzt) area(run, s.x, s.y + 6, 22, s.dmg * 0.6, 'held', s.el, 0, s.druck ?? null);
  }
  run.shots = run.shots.filter((s) => s.rest > 0);
  // Spuren am Boden
  for (const f of run.fx) if (f.k === 'spur' && f.t % 15 === 0) for (const m of run.mobs) if (m.state !== 'weg' && m.state !== 'erschoepft' && len(m.x - f.x, m.y - f.y) < 10) hurtMob(run, m, f.dmg, { element: f.el });
}

/** Alle Wesen eines Raums besiegt? */
export const roomClear = (run, raum) => run.mobs.every((m) => m.raum !== raum || m.state === 'weg');
