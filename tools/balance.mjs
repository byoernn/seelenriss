// Balancing-Simulator: Ein Bot spielt Charaktere mit dem echten Kampf-Code von Level 1 durch die Risse.
// Aufruf: node tools/balance.mjs [--laeufe 30] [--ab 0: erster Startwert] [--art klug,verschwender] [--klasse …] [--riss gilde,wald,moor] [--boss] [--setze seele.faehigkeit=0.2]
// Bots: „klug“ haushaltet mit Seelenkraft, „verschwender“ nutzt jede Fähigkeit, bannt mit vollem
// Einsatz, zaubert auch ins Leere, heilt früh und bindet in der Stadt die Hälfte seiner Seelenkraft zu Splittern. Beide weichen gleich gut aus.
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import W from '../src/content/wesen.json' with { type: 'json' };
import CL from '../src/content/klassen.json' with { type: 'json' };
import { createRift, isBossLevel } from '../src/gen/rift.js';
import { createRun, step, TICK, faehigkeitKosten, heilenKosten, zoneBei, bannChance, bannGrade, bannVorrat, BANN_KEY } from '../src/sim/combat.js';
import { newCharacter, niederlage, KLASSEN } from '../src/game/soul.js';
import { niederlageKosten, kristallSchleifen, kannKristall } from '../src/game/geld.js';
import { werte } from '../src/game/stats.js';
import { lernen, kannLernen } from '../src/game/talents.js';
import { erzeuge, anlegen, PLAETZE, passt, gegenstandWerte } from '../src/game/items.js';
import { schleifen } from '../src/game/crystals.js';
import { rng, mix } from '../src/sim/rng.js';
import { free } from '../src/world/world.js';

const T = 16, len = Math.hypot;
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]; };
for (const x of process.argv.filter((_, i, a) => a[i - 1] === '--setze')) { const [k, v] = x.split('='); const p = k.split('.'), o = p.slice(0, -1).reduce((q, n) => q[n], k.startsWith('klassen.') ? { klassen: CL } : W); o[p.at(-1)] = JSON.parse(v); }

const BOTS = {
  klug: { ausweichen: 0.7, meidetZonen: true, reserve: 0.6, heilen: 0.42, faehigkeit: 'gezielt', bann: 'gezielt', heim: 0.6, bindet: 0 },
  verschwender: { ausweichen: 0.7, meidetZonen: false, reserve: 0, heilen: 0.8, faehigkeit: 'immer', bann: 'voll', heim: 0, bindet: 0.5 },
};

/** Weg über die Kacheln zum Ziel. Zonen kosten mehr, damit der kluge Bot sie umgeht. */
function wegfeld(map, x, y, meiden) {
  const { w, h } = map, dist = new Int32Array(w * h).fill(1 << 28), q = [[Math.floor((y - 3) / T) * w + Math.floor(x / T)]];
  map.frei ||= Uint8Array.from({ length: w * h }, (_, i) => (free(map, (i % w) * T + 8, Math.floor(i / w) * T + 11) ? 1 : 0));
  map.gift ||= Uint8Array.from({ length: w * h }, (_, i) => (zoneBei(map, (i % w) * T + 8, Math.floor(i / w) * T + 11) ? 1 : 0));
  dist[q[0][0]] = 0;
  for (let d = 0; d < q.length; d++) for (const i of q[d] || []) {
    if (dist[i] !== d) continue;
    const cx = i % w, cy = (i / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, j = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || !map.frei[j]) continue;
      const c = d + (meiden && map.gift[j] ? 14 : 1);
      if (c < dist[j]) { dist[j] = c; (q[c] ||= []).push(j); }
    }
  }
  return dist;
}

/** Spielt eine Ebene. Rückgabe: 'geschafft', 'heim', 'niederlage' oder 'fest' (Bot hängt). */
function ebeneSpielen(h, art, ebene, seed, B, z, stat) {
  const { map, spawns, boss } = createRift(seed, art, 1, ebene);
  const run = createRun(seed, map, h, spawns, ebene, art), p = run.p, fern = !!run.w.waffe.geschoss;
  if (art === 'grund') run.begleiter = { x: p.x, y: p.y, dir: 0, moving: false, cd: 90 };
  let ziel = null, feld = null, feldT = -99, bossT0 = 0, wirft = 0, warte = 0, bossStart = null, zuletzt = { x: p.x, y: p.y, t: 0 }, umweg = 0, umX = 0, umY = 0;
  const entschieden = new Map(), MAXT = 8 * 60 * TICK;
  while (!run.ende && run.tick < MAXT) {
    const leb = run.mobs.filter((m) => m.state !== 'weg');
    if (!leb.length) break;
    const kampf = leb.filter((m) => m.state !== 'ruhe' && m.state !== 'erschoepft' && len(m.x - p.x, m.y - p.y) < 170);
    const inp = { mx: 0, my: 0, hit: false, halten: true, dodge: false, cast: -1, bann: false };
    const hpA = h.hp / h.hpMax, bossDa = leb.find((m) => m.c.boss);
    if (bossDa && bossStart == null && bossDa.state !== 'ruhe') bossStart = run.tick;
    // Vorräte
    if (hpA < 0.65 && h.traenke > 0) inp.trank = true;
    else if (hpA < 0.35 && h.seelenkristalle > 0 && kampf.length) inp.seelenkristall = true;
    else if (hpA < B.heilen && h.seelenkraft >= heilenKosten(run.w, h)) inp.heilen = true;
    if (h.kraftkristalle > 0 && h.seelenkraft < niederlageKosten(h)) inp.kraftkristall = true;
    // Ziel: erschöpfte Wesen zuerst, dann das nächste
    if (!ziel || ziel.state === 'weg' || run.tick % 15 === 0) {
      const d = (m) => len(m.x - p.x, m.y - p.y);
      const mitWeg = kampf.length ? kampf : leb;
      const fd = kampf.length ? null : wegfeld(map, p.x, p.y, B.meidetZonen);
      const w = (m) => (fd ? fd[Math.floor((m.y - 3) / T) * map.w + Math.floor(m.x / T)] * T : d(m));
      const er = leb.filter((m) => m.state === 'erschoepft' && d(m) < 90).sort((a, b) => d(a) - d(b))[0];
      const neu = er || mitWeg.sort((a, b) => w(a) - w(b))[0];
      if (neu !== ziel) { ziel = neu; feldT = -99; }
    }
    if (run.tick - feldT > 10) { feld = wegfeld(map, ziel.x, ziel.y, B.meidetZonen); feldT = run.tick; }
    const dx = ziel.x - p.x, dy = ziel.y - p.y, d = len(dx, dy) || 1;
    const gehe = (x, y) => { const l = len(x, y) || 1; inp.mx = x / l; inp.my = y / l; };
    const weg = () => {
      const cx = Math.floor(p.x / T), cy = Math.floor((p.y - 3) / T); let b = null, bd = feld[cy * map.w + cx];
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = feld[(cy + j) * map.w + cx + i]; if (v < bd) { bd = v; b = [i, j]; } }
      if (b) gehe((cx + b[0]) * T + 8 - p.x, (cy + b[1]) * T + 11 - p.y); else gehe(dx, dy);
    };
    const sicht = (() => { for (let s = 0.1; s < 1; s += 0.1) if (!free(map, p.x + dx * s, p.y + dy * s)) return false; return true; })();
    const abstand = fern ? Math.min(run.w.reichweite * 0.7, 80) : 15 + ziel.c.r;
    if (ziel.state === 'erschoepft') {
      // Bannen oder Zerschlagen
      if (!entschieden.has(ziel.id)) {
        const g = bannGrade(h, ziel), pB = g ? bannChance(h, ziel, g) : 0;
        const schwach = h.crystals.some((c) => !c) || h.crystals.some((c) => c && c.stufe < ziel.c.stufe - 1) || ziel.c.boss;
        entschieden.set(ziel.id, ziel.c.story === 'sammlerin' ? 'bann' : g && (B.bann === 'voll' || (schwach && pB >= 0.2 && h.seelenkraft > niederlageKosten(h) * 0.5)) ? 'bann' : 'schlag');
      }
      if (entschieden.get(ziel.id) === 'bann' && (ziel.c.story === 'sammlerin' || bannGrade(h, ziel))) {
        if (d > 34) weg(); else if (warte > 0) warte--; else { wirft++; if (wirft <= (B.bann === 'voll' ? run.w.bannTicks : 2)) inp.bann = true; else { wirft = 0; warte = 3; if (ziel.t < 10 && ziel.c.story !== 'sammlerin') entschieden.set(ziel.id, 'schlag'); } }
      } else if (d > (fern ? 70 : abstand)) weg(); else { inp.hit = run.tick % 8 === 0; inp.halten = false; }
    } else {
      wirft = 0;
      if (!sicht || d > abstand + 4) weg(); else if (fern && d < 45) { gehe(-dx, -dy); if (!free(map, p.x + inp.mx * 10, p.y + inp.my * 10)) gehe(-dy, dx); }
      if (sicht && d <= (fern ? run.w.reichweite - 6 : run.w.reichweite + ziel.c.r + 4)) inp.hit = true;
      // Fähigkeiten
      if (kampf.length && (sicht || B.faehigkeit === 'immer')) {
        for (let i = 0; i < 3; i++) {
          const a = h.crystals[i];
          if (!a || p.cds[i] > 0) continue;
          const k = faehigkeitKosten(run.w, a), r = W.faehigkeiten[a.art].reichweite || 24;
          if (h.seelenkraft < k || d > r * (B.faehigkeit === 'immer' ? 1.5 : 1)) continue;
          const nah = kampf.filter((m) => len(m.x - p.x, m.y - p.y) < r + 8).length, stark = W.elemente[a.element].stark === ziel.c.element;
          const lohnt = ziel.c.boss || nah >= 2 || stark || ziel.c.selten || hpA < 0.5;
          if (B.faehigkeit === 'immer' || (lohnt && h.seelenkraft - k >= niederlageKosten(h) * B.reserve)) { inp.cast = i; break; }
        }
      }
    }
    // Ausweichen: Reaktion je Angriff einmal würfeln
    for (const m of kampf) if (m.state === 'anlauf' && m.t === 6) {
      const F = W.formen[m.c.form], q = len(m.x - p.x, m.y - p.y);
      if (q < F.reichweite + 20 && p.cdDodge === 0 && z.chance(B.ausweichen)) { const s = z.chance(0.5) ? 1 : -1; gehe(-m.aim.y * s, m.aim.x * s); if (!free(map, p.x + inp.mx * 30, p.y + inp.my * 30)) gehe(-inp.mx, -inp.my); inp.dodge = true; }
    }
    // Aus der Zone laufen
    if (B.meidetZonen && p.zone && !inp.dodge) { const zo = zoneBei(map, p.x, p.y); if (zo) { gehe(p.x - zo.x || 1, p.y - zo.y); if (!free(map, p.x + inp.mx * 8, p.y + inp.my * 8)) gehe(-inp.my, inp.mx); } }
    // Festgelaufen: kurz zur Seite
    if (run.tick - zuletzt.t >= 45) { if (len(p.x - zuletzt.x, p.y - zuletzt.y) < 4 && !kampf.length && ziel.state !== 'erschoepft') { umweg = 20; umX = z.next() * 2 - 1; umY = z.next() * 2 - 1; } zuletzt = { x: p.x, y: p.y, t: run.tick }; }
    if (umweg > 0) { umweg--; gehe(umX, umY); }
    step(run, inp);
    for (const e of run.events) {
      if (e.type === 'boss' || e.type === 'gebannt' && run.mobs[e.id].c.boss) { if (bossStart != null && !bossT0) { bossT0 = (run.tick - bossStart) / TICK; stat.boss.push([art, ebene, bossT0]); } }
      stat.n[e.type] = (stat.n[e.type] || 0) + 1;
      if (e.type === 'zone_schaden') stat.zone += e.dmg; if (e.type === 'schaden') stat.schaden += e.dmg;
      if (e.type === 'raub') { stat.raubSeele += e.seele; stat.raubKraft += e.kraft; }
    }
    run.events.length = 0;
  }
  stat.ticks += run.tick;
  for (const k of ['gesammelt', 'eingesetzt', 'verloren']) stat[k] += run.bilanz[k];
  // Beute
  h.roh += run.beute.roh; h.material += run.beute.material;
  for (const x of run.beute.items) h.inventar.push(erzeuge(x.seed, { level: x.level, seltenheit: x.seltenheit || undefined }));
  return run.ende || (run.tick >= MAXT ? 'fest' : 'geschafft');
}

const wertvoll = (g) => (g ? Object.values(gegenstandWerte(g)).reduce((s, v) => s + v, 0) : 0);
/** Stadt: Talente, Ausrüstung, Kristalle ordnen, Tee und Bannkristalle. */
function stadt(h, B) {
  h.seelenkraft = Math.round(h.seelenkraft * (1 - B.bindet)); // Seelensplitter für Wünsche in der Stadt
  h.hpMax = werte(h).hpMax; h.hp = h.hpMax;
  for (let n = 0; n < 80; n++) { const pf = h.pfade.find((x) => kannLernen(h, x)); if (!pf) break; lernen(h, pf, n % 2); }
  for (const pl of PLAETZE) { let b = -1, bv = wertvoll(h.ausruestung[pl]); h.inventar.forEach((g, i) => { if (passt(g, pl) && wertvoll(g) > bv) { bv = wertvoll(g); b = i; } }); if (b >= 0) anlegen(h, pl, b); }
  if (h.inventar.length > 20) h.inventar.length = 20;
  const alle = [...h.crystals, ...h.kasten].filter(Boolean).sort((a, b) => b.schaden * (1 + 0.1 * (b.schliff || 0)) - a.schaden * (1 + 0.1 * (a.schliff || 0)));
  h.crystals = [alle[0] || null, alle[1] || null, alle[2] || null]; h.kasten = alle.slice(3, 8);
  h.traenke = Math.max(h.traenke || 0, 3); // Kräuter aus dem Umland
  while (bannVorrat(h, 1) + bannVorrat(h, 2) + bannVorrat(h, 3) < 4) {
    const g = [3, 2, 1].find((x) => h.level >= W.schleiferei.grade[x - 1][1] && h.roh >= W.schleiferei.grade[x - 1][0]);
    if (!g) break;
    h.roh -= W.schleiferei.grade[g - 1][0]; h[BANN_KEY(g)] = bannVorrat(h, g) + 1;
  }
  for (const a of ['seele', 'kraft']) while (kannKristall(h, a)) kristallSchleifen(h, a);
  for (const c of h.crystals) if (c) while (schleifen(h, c));
  h.hpMax = werte(h).hpMax; h.hp = h.hpMax;
}

/** Ein Charakter von Level 1 bis zum Ende der Risse oder bis zum Tod. */
export function leben(klasse, bot, seed, risse) {
  const B = BOTS[bot], z = rng(mix(seed, 99)), h = newCharacter(1 + (seed % 1000), 'Bot', 'normal', { klasse, seed });
  const out = { klasse, bot, seed, tot: null, geschafft: [], niederlagen: 0, fest: 0, level: {}, versuche: 0, stat: { ticks: 0, boss: [], n: {}, zone: 0, schaden: 0, raubSeele: 0, raubKraft: 0, gesammelt: 0, eingesetzt: 0, verloren: 0 }, spur: [] };
  // Tutorial: ein sicherer Einstieg
  const tut = createRift(1337, 'tutorial'); let s = 0;
  void tut;
  for (let n = 0; n < 3; n++) { const r = ebeneSpielen(h, 'tutorial', 1, 1337, B, z, out.stat); stadt(h, B); if (r === 'geschafft') break; }
  for (const art of risse) {
    let rast = 0, ebene = 1; const bis = art === 'grund' ? 5 : 15;
    for (let v = 0; v < 60; v++) {
      out.versuche++; ebene = rast + 1; let ende = null;
      for (; ebene <= bis; ebene++) {
        const vor = { sk: h.seelenkraft, L: h.level, d: out.stat.schaden + out.stat.zone, g: out.stat.gesammelt, e: out.stat.eingesetzt, v: out.stat.verloren, t: out.stat.ticks, k: out.stat.n.kristall || 0, h: out.stat.n.heilen || 0 };
        const r = ebeneSpielen(h, art, ebene, mix(seed, 1000 * risse.indexOf(art) + 31 * ++s) & 0x7fffffff, B, z, out.stat);
        (out.verlauf ||= []).push([`${art}${ebene}`, vor.L, vor.sk / niederlageKosten({ level: vor.L }), (out.stat.schaden + out.stat.zone - vor.d) / h.hpMax, out.stat.gesammelt - vor.g, out.stat.eingesetzt - vor.e, out.stat.verloren - vor.v, (out.stat.ticks - vor.t) / 30, out.stat.n.kristall - vor.k || 0, (out.stat.n.heilen || 0) - vor.h, r === 'niederlage' ? 1 : 0]);
        if (r === 'fest') { out.fest++; ende = 'heim'; break; }
        if (r === 'niederlage') { ende = r; break; }
        if (isBossLevel(ebene) && ebene > rast) { rast = ebene; h.hp = Math.min(h.hpMax, h.hp + Math.round(h.hpMax * W.seele.rast)); ende = 'rast'; ebene++; break; }
        // Vor dem Boss beachtet der kluge Bot die Ansage des Spiels: Übersteht er eine Niederlage?
        if (B.heim && v < 30 && isBossLevel(ebene + 1) && h.seelenkraft < niederlageKosten(h) * 1.3) { ende = 'heim'; break; }
        // Der kluge Bot kehrt um, wenn Tee und Seelenkraft für die nächste Ebene nicht reichen.
        if (v < 30 && !h.traenke && h.hp < h.hpMax * B.heim && h.seelenkraft < heilenKosten(werte(h), h) + niederlageKosten(h)) { ende = 'heim'; break; }
      }
      if (ende === 'niederlage') {
        out.niederlagen++;
        if (niederlage(h) === 'tod') { out.tot = `${art}${ebene}`; out.endLevel = h.level; out.sk = h.seelenkraft; return out; }
      }
      stadt(h, B);
      if (rast % 5 === 0 && ende === 'rast') out.spur.push(`${art}${rast}:L${h.level}/${h.seelenkraft}`);
      if (rast >= bis) break;
    }
    if (rast < bis) { out.haengt = `${art}${ebene}`; break; }
    out.geschafft.push(art); out.level[art] = h.level;
  }
  out.endLevel = h.level; out.sk = h.seelenkraft;
  return out;
}

const mittel = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0), r1 = (x) => Math.round(x * 10) / 10;
if (process.send && process.argv.includes('--kind')) {
  process.on('message', (m) => { if (!m) process.exit(0); process.send(leben(...m)); });
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const N = +arg('laeufe', 30), bots = String(arg('art', 'klug,verschwender')).split(','), klassen = String(arg('klasse', KLASSEN.join())).split(','), risse = String(arg('riss', 'gilde')).split(',');
  const jobs = []; for (const k of klassen) for (const b of bots) for (let i = 0; i < N; i++) jobs.push([k, b, 5000 + (i + +arg('ab', 0)) * 7919, risse]);
  const ergebnis = []; let j = 0;
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), jobs.length) }, () => new Promise((fertig) => {
    const c = fork(process.argv[1], ['--kind', ...process.argv.slice(2)]);
    const weiter = () => { if (j < jobs.length) c.send(jobs[j++]); else { c.kill(); fertig(); } };
    c.on('message', (m) => { ergebnis.push(m); weiter(); }); weiter();
  })));
  if (arg('json', false)) { console.log(JSON.stringify(ergebnis)); process.exit(0); }
  console.log('Klasse            Bot           tot   durch  Niederl.  Tod bei (Median)  Boss s: 5/10/15        min  Level  eingesetzt  hängt');
  for (const k of klassen) for (const b of bots) {
    const E = ergebnis.filter((e) => e.klasse === k && e.bot === b), bs = (a, e) => E.flatMap((x) => x.stat.boss.filter((q) => q[0] === a && q[1] === e).map((q) => q[2]));
    const tote = E.filter((e) => e.tot).map((e) => e.tot).sort((x, y) => risse.indexOf(x.replace(/\d+/, '')) * 100 + +x.match(/\d+/)[0] - risse.indexOf(y.replace(/\d+/, '')) * 100 - +y.match(/\d+/)[0]);
    console.log(k.padEnd(17), b.padEnd(13), `${tote.length}/${E.length}`.padEnd(6), `${E.filter((e) => e.geschafft.length === risse.length).length}`.padEnd(6), String(r1(mittel(E.map((e) => e.niederlagen)))).padEnd(9), String(tote[tote.length >> 1] || '–').padEnd(17),
      risse.map((a) => [5, 10, 15].map((e) => Math.round(mittel(bs(a, e)))).join('/')).join(' ').padEnd(22), String(Math.round(mittel(E.map((e) => e.stat.ticks / 1800)))).padEnd(4), String(r1(mittel(E.map((e) => e.endLevel)))).padEnd(6), `${Math.round(100 * mittel(E.map((e) => (e.stat.eingesetzt + e.stat.verloren) / Math.max(1, e.stat.gesammelt))))} %`.padEnd(11), `${E.reduce((s, e) => s + e.fest, 0)}/${E.filter((e) => e.haengt).length}`);
  }
  for (const b of bots) { const n = (k) => ergebnis.filter((e) => e.bot === b).reduce((q, e) => q + (e.stat.n[k] || 0), 0); console.log(`${b}: Bannen gelingt ${Math.round(100 * n('gebannt') / Math.max(1, n('gebannt') + n('bann_fehl')))} % der Versuche, Raub ${n('raub')}-mal, zurückgeholt ${n('beute_zurueck')}-mal, Kristalle ${n('seelenkristall') + n('kraftkristall')}, Zonenschaden ${Math.round(100 * ergebnis.filter((e) => e.bot === b).reduce((q, e) => q + e.stat.zone, 0) / Math.max(1, ergebnis.filter((e) => e.bot === b).reduce((q, e) => q + e.stat.zone + e.stat.schaden, 0)))} % des Schadens`); }
  if (arg('verlauf', false)) for (const b of bots) {
    console.log(`\n${b}: Ebene  n  Level  Seelenkraft/Niederlage  Schaden/Seele  gesammelt  eingesetzt  verloren  Sekunden  Fähigkeiten  Heilen  Niederlagen %`);
    const G = new Map(); for (const e of ergebnis) if (e.bot === b) for (const v of e.verlauf || []) { if (!G.has(v[0])) G.set(v[0], []); G.get(v[0]).push(v); }
    for (const a of risse) for (let e = 1; e <= 15; e++) { const v = G.get(a + e); if (!v) continue; const m = (i, f = 1) => String(r1(mittel(v.map((x) => x[i])) * f)).padEnd(8); console.log((a + e).padEnd(9), String(v.length).padEnd(5), m(1), m(2), m(3), m(4), m(5), m(6), m(7), m(8), m(9), m(10, 100)); }
  }
}
