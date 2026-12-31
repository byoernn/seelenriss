// Seelenriss, M2 Prototyp: Stadt mit Personen, Prolog, Tutorial-Riss als Dungeon,
// Kampf mit Waffe und Kristallen, Bannen oder Zerschlagen, Seele und Seelenkraft.
import hollerfurtJson from './content/karten/hollerfurt.json';
import herbergeJson from './content/karten/herberge.json';
import gildenhausJson from './content/karten/gildenhaus.json';
import schleifereiJson from './content/karten/schleiferei.json';
import schmiedeJson from './content/karten/schmiede.json';
import archivJson from './content/karten/archiv.json';
import hollerfelderJson from './content/karten/hollerfelder.json';
import graufennJson from './content/karten/graufenn.json';
import fennhausJson from './content/karten/fennhaus.json';
import { load, ladeWelt, saveAll, ersetzen, wipe, all, beiFehler, beiVeraltet, veraltet } from './save/store.js';
import { laufSichern, laufLaden } from './sim/laufstand.js';
import { newCharacter, niederlage, memorial, migrate } from './game/soul.js';
import { niederlageKosten, niederlageEndgueltig, seelenStand } from './game/geld.js';
import { werte, klasse } from './game/stats.js';
import { erzeuge } from './game/items.js';
import { ergaenze } from './game/crystals.js';
import { openService, closeService, initServices } from './ui/services.js';
import { createNavigation } from 'truegames-core/navigation';
import { loadMap, move, doorAt, talkAt, doorExit, riftAt, SPEED, addGeometry } from './world/world.js';
import { prepareScene, drawScene } from './render/scene.js';
import { createOutput } from './render/crt.js';
import { charFrames, heldLook } from './art/chars.js';
import { creatureFrames } from './art/creatures.js';
import { createInput } from './input/input.js';
import { canvas } from './art/noise.js';
import { text, wrap, measure } from './art/font.js';
import { ELEMENT_FARBE } from './art/creatures.js';
import { createRift, isBossLevel } from './gen/rift.js';
import W from './content/wesen.json' with { type: 'json' };
import { FRAGEN, frageOffen, antworten, tat, gruss, geschenk, geschenkNehmen, vertrauen } from './game/vertrauen.js';
import { createRun, step, roomClear, TICK, bannGrade, bannVorrat, TRANK, kannBannen, faehigkeitKosten, heilenKosten } from './sim/combat.js';
import { actors, floorFx, heroDrawer, topFx, glows, hud } from './render/combat.js';
import { t, lang } from './i18n/index.js';
import { drawTitel } from './art/titel.js';
import { initKlang, setzePegel, wechsle, spiele } from './audio/klang.js';
import { initPixelFenster } from './ui/pixelrahmen.js';
import { ERFOLGE, fortschritt, schreibeFortschritt } from './save/progress.js';
import { sicherungErstellen, sicherungPruefen, MAX_BYTES } from './save/sicherung.js';
import { saveFile, openFile } from 'truegames-core/files';
import { tagHeute, tagesInfo, tagesStand, ebenenSeed, versuchEnde, REGEL_WERTE } from './game/tagesriss.js';
import { merken, dazwischen } from './render/zwischen.js';
import { wucht, pausiert, beben, wuchtStand, wuchtAus } from './ui/wucht.js';
import { maleKnopf, PALETTE } from './ui/kampfknoepfe.js';
import { log, metric, initDiag, setDiag, flushDiag, addSink, diagOn, diagCount, diagRun, onDiag, diagText, diagExport, VERSION } from './diag/log.js';

const $ = (id) => document.getElementById(id);
document.documentElement.lang = lang;
const MAPS = { hollerfurt: hollerfurtJson, herberge: herbergeJson, gildenhaus: gildenhausJson, schleiferei: schleifereiJson, schmiede: schmiedeJson, archiv: archivJson, hollerfelder: hollerfelderJson, graufenn: graufennJson, fennhaus: fennhausJson };
const maps = {}, scenes = {};
const getMap = (n) => (maps[n] ||= loadMap(MAPS[n]));
const getScene = (n) => (scenes[n] ||= prepareScene(getMap(n)));

// Einstellungen (nur auf diesem Gerät)
const settings = { sprache: null, crt: 'leicht', musik: 'laut', ton: 'laut', fps: false, vibration: true, wackeln: !matchMedia('(prefers-reduced-motion: reduce)').matches };
const debug = __TEST__ && location.hash.includes('debug'); // Kollision zeigen, nur beim Entwickeln
try { Object.assign(settings, JSON.parse(localStorage.getItem('seelenriss.einstellungen') || '{}')); } catch { /* ohne Speicher */ }
const saveSettings = () => { try { localStorage.setItem('seelenriss.einstellungen', JSON.stringify(settings)); } catch { /* ohne Speicher */ } };

// Bildgrößen: kleines Bild mit 270 Zeilen, Ausgabe in Geräte-Auflösung
const view = $('view');
const low = canvas(480, 270), lx = low.getContext('2d');
let LW = 480, LH = 270;
/** Rand der Anzeige in Bildpunkten: Notch und runde Ecken (safe-area) verdecken sie nicht. */
const rand = { x: 0, y: 0 };
function resize() {
  const w = innerWidth, h = innerHeight;
  LH = 270; LW = Math.max(400, Math.min(640, Math.round(270 * w / h)));
  low.width = LW; low.height = LH;
  const s = getComputedStyle(document.documentElement);
  rand.x = Math.ceil((parseFloat(s.getPropertyValue('padding-left')) || 0) * LW / w); rand.y = Math.ceil((parseFloat(s.getPropertyValue('padding-top')) || 0) * LH / h);
  const dpr = Math.min(devicePixelRatio || 1, 1440 / h, 3);
  view.width = Math.round(w * dpr); view.height = Math.round(h * dpr);
}
addEventListener('resize', resize); resize();
const out = createOutput(view);

// ---------- Diagnose ----------
// Gemeinsamer Baustein aus truegames-core. Fehler, Ladezeiten und Netzfehler erfasst er selbst.
// Testfassung als Artifact: kein Versand (keine eigene API), Protokoll zusätzlich in die Datenbank des Artifacts.
const testfassung = !!window.claude?.use;
$('sicherung-row').hidden = testfassung; // im Artifact gibt es keine Downloads
initDiag({ endpoint: testfassung ? null : '/api/v1/diag', lang });
const diagState = { sink: false };
const startInfo = () => log('start', {
  stand: VERSION, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, low: `${LW}x${LH}`,
  out: `${view.width}x${view.height}`, gl: out.kind, crt: settings.crt, sprache: lang, touch: 'ontouchstart' in window,
});
if (testfassung) {
  setDiag(true);
  window.claude.use('db').then((db) => {
    if (!db) return;
    addSink((b) => db.collection('diagnose').add({ ...b, zeit: new Date().toISOString() }));
    diagState.sink = true;
  }).catch(() => {});
}
if (diagOn()) startInfo();
onDiag(() => { syncDiagBand(); syncSettings(); });
addEventListener('resize', () => log('groesse', { w: innerWidth, h: innerHeight }));
document.addEventListener('visibilitychange', () => { log('sichtbar', { an: !document.hidden }); if (document.hidden) flushDiag(true); });
const perf = { frames: 0, slow: 0, worst: 0, t: 0, ms: 0 };

// Spielzustand (M2: ohne Speichern, jeder Start beginnt mit dem Prolog)
let heroFrames = charFrames('held');
const player = { x: 0, y: 0, dir: 0, moving: false, frames: heroFrames };
/** Aussehen und Werte nach einem Wechsel des Charakters. */
function refreshHero() {
  const h = game.hero;
  heroFrames = charFrames(heldLook(h.aussehen, h.klasse)); player.frames = heroFrames;
  h.hpMax = werte(h).hpMax; h.hp = Math.min(h.hp, h.hpMax);
  for (const a of [...h.crystals, ...h.fassungen, ...h.kasten]) if (a) ergaenze(a);
}
const newWorld = () => ({ flags: { prolog: true, tutorial: false }, gedenktafel: [], bestiar: {}, truhe: { normal: { kristalle: [], items: [] }, hardcore: { kristalle: [], items: [] } }, naechsteId: 2, aktiv: 1 });
const game = {
  mode: 'welt', map: 'hollerfurt', dialog: null, fade: null, time: 0, near: null, cam: { x: 0, y: 0 },
  flags: { prolog: true, tutorial: false }, hero: newCharacter(1, 'Riftmancer'), run: null, riftScene: null, hint: null, acc: 0, seen: new Set(),
  world: newWorld(), choice: null, ebene: 0, art: null,
};
game.flags = game.world.flags;

// ---------- Speichern ----------
let andere = 0; // lebende Charaktere außer dem aktiven, für die Fortschrittsdatei
/** Schreibt Welt, Charakter und den laufenden Abstieg zusammen. Der Stand gilt ab dem Aufruf, nicht erst nach einem await. */
async function persist() {
  const h = game.hero, T = game.tages, run = game.run;
  if (h.name === '…') return; // noch kein Charakter angelegt
  if (game.titel) return; // Vor dem Start ist nichts verändert. Sonst ginge der gemerkte Lauf im Riss verloren.
  const vorher = { ...game.world.erfolge }, p = fortschritt(game.world, h, andere + 1);
  for (const [id] of ERFOLGE) if (game.world.erfolge[id] && !vorher[id]) { (game.erfolge ||= []).push({ id, t: 4 }); log('erfolg', { id }); }
  game.world.lauf = run && !run.zu ? {
    held: h.id, art: game.art, ebene: game.ebene, ...game.bau, run: laufSichern(run),
    tages: T ? { info: T.info, snap: T.snap, ebene: T.ebene, ms: performance.now() - T.start, hero: h } : null,
  } : null;
  // Im Tagesriss gilt der Stand vor dem Abstieg (der Charakter kommt unverändert zurück).
  await saveAll([['world', 'stand', game.world], ['characters', h.id, T ? T.snap : h]]);
  if (veraltet()) return; // Ein anderes Fenster war neuer, diese Seite lädt neu
  schreibeFortschritt(p);
  andere = (await all('characters')).filter((c) => !c.tot && c.id !== game.hero.id).length;
}
// Zwei Fenster: Der neuere Stand gilt. Nicht auf `storage` hören: Im Riss speichert das andere Fenster alle paar Sekunden. Dieses Fenster lädt neu und zeigt wieder das Titelbild.
beiVeraltet(() => { log('speicher', { was: 'anderes_fenster' }); flushDiag(true); location.reload(); });
const zurueckImFenster = () => { if (!document.hidden) veraltet(); };
document.addEventListener('visibilitychange', zurueckImFenster); addEventListener('focus', zurueckImFenster);
let fehlerZeit = -1e9;
beiFehler((art) => {
  log('fehler', { speicher: art });
  if (performance.now() - fehlerZeit < 60000) return;
  fehlerZeit = performance.now();
  game.hint = { key: art === 'kein_speicher' ? 'hint.kein_speicher' : 'hint.speicher_fehler', t: 10 };
});
async function restore() {
  const w = await ladeWelt();
  if (!w) return false;
  game.world = { ...newWorld(), ...w }; game.flags = game.world.flags;
  const h = await load('characters', w.aktiv);
  if (h && !h.tot) game.hero = migrate(h); else game.gefallen = true; // Der Tod steht schon im Speicher
  refreshHero();
  return true;
}
// Schnittstelle für die Fenster der Dienste
const api = {
  t, persist,
  aussehen() { refreshHero(); persist(); },
  characters: () => all('characters'),
  async switchHero(id) {
    await persist();
    const h = await load('characters', id);
    if (!h || h.tot) return;
    game.hero = migrate(h); game.world.aktiv = id; refreshHero(); await persist();
    log('wechsel', { id, klasse: h.klasse, level: h.level });
  },
  async createHero(f) {
    if (game.hero && !game.hero.tot && game.hero.name !== '…') await persist();
    const id = game.world.naechsteId++;
    game.hero = newCharacter(id, f.name, f.modus, { klasse: f.klasse, aussehen: f.aussehen, pfade: f.pfade, seed: f.seed });
    game.world.aktiv = id; game.gefallen = false; refreshHero(); await persist();
    navigator.storage?.persist?.().catch(() => {}); // Der Browser soll den Stand nicht von selbst löschen
    log('neu', { id, klasse: f.klasse, modus: f.modus, pfade: f.pfade });
  },
};
function newCharacterScreen(grund, danach) {
  openService('neu', game, api, { pflicht: true, grund, danach });
}
Object.assign(player, getMap('hollerfurt').start);
const input = createInput($('stick-zone'), $('stick-base'), $('stick-knob'));
const kaja = getMap('hollerfurt').objects.find((o) => o.name === 'kaja');
const rissObj = getMap('hollerfurt').objects.find((o) => o.type === 'riss');

// ---------- Gespräche ----------
function say(key, who = null, then = null, vars = null) {
  // Verborgenes Ende „Allein“: Kaja ist nicht dabei, darum gibt es eigene Zeilen.
  if (game.flags.allein && !game.flags.abspann && t(key + '_allein') !== key + '_allein') key += '_allein';
  log('dialog', { key });
  const lines = t(key);
  game.dialog = { lines: (Array.isArray(lines) ? [...lines] : [lines]).map((l) => fill(l, vars)), i: 0, who, then };
  if (key.startsWith('story.abspann') && game.flags.wiederholt) game.dialog.lines = game.dialog.lines.filter((l) => !/\b50\b/.test(l)); // Lohn der Gilde nur beim ersten Mal
  if (game.flags.allein && key.startsWith('story.abspann')) game.dialog.lines.unshift(t('story.abspann_allein'));
}
/** Kapitel 2 beginnt, wenn ein Charakter im Gildenriss den Rastpunkt nach Ebene 10 erreicht hat. */
const KAPITEL2_RAST = 10;
function talkKey(target) {
  const n = target.text;
  const F = game.flags;
  if (n === 'kaja') {
    if (F.finale && !F.ende) return 'talk.kaja_wahl';
    if (F.finale) return F.rianZurueck ? 'talk.kaja_rian_da' : 'talk.kaja_tief';
    if (F.kapitel3_ende) return 'talk.kaja_finale';
    if (F.faehrmann && !F.kapitel3_ende) return 'talk.kaja_grund';
    if (F.rianFetzen && !F.rian) return 'talk.kaja_rian';
    if (F.rian) return 'talk.kaja_k3';
    return F.tutorial ? 'talk.kaja_nach' : 'talk.kaja_prolog';
  }
  if (n === 'fenno' && F.kapitel2_ende && !F.altfenn) return 'talk.fenno_k3';
  if (n === 'mara') return F.faehrmann ? 'talk.mara_danach' : F.altfenn && !F.kapitel3 ? 'talk.mara_k3' : F.kapitel3 ? 'talk.mara_riss' : 'talk.mara';
  if (n === 'ottlieb' && F.altfenn) return F.faehrmann ? 'talk.ottlieb_danach' : 'talk.ottlieb_k3';
  if (n === 'linn') return F.pfeifeZurueck ? 'talk.linn_danach' : F.pfeife ? 'talk.linn_danke' : 'talk.linn';
  if (n === 'ysolde') {
    const F = game.flags;
    if (!F.kapitel1) return 'talk.ysolde_k1';
    if (F.tamas && !F.kapitel2_ende) return 'talk.ysolde_k2_ende';
    if (F.kapitel2 && !F.kapitel2_ende) return 'talk.ysolde_k2_nach';
    if (!F.kapitel2 && game.hero.rast >= KAPITEL2_RAST) return 'talk.ysolde_k2';
    if (F.finale) return F.ende && F.ende !== 'heim' ? 'talk.ysolde_finale_' + F.ende : 'talk.ysolde_finale';
    if (F.kapitel3_ende) return 'talk.ysolde_k3_danach';
    if (F.kapitel2_ende && !F.altfenn) return 'talk.ysolde_k3';
    if (F.kapitel2_ende) return 'talk.ysolde_k2_danach';
    return game.hero.rast >= 5 ? 'talk.ysolde_boss' : 'talk.ysolde_nach';
  }
  if (n === 'rian') return 'talk.rian';
  if (n === 'tamas') return game.flags.finale ? (game.flags.ende === 'siegel' ? 'talk.tamas_finale_siegel' : 'talk.tamas_finale') : game.flags.kapitel2_ende ? 'talk.tamas_danach' : 'talk.tamas';
  return 'talk.' + n;
}
function openDialog(target) {
  if (target.obj.frames) {
    const dx = player.x - (target.obj.x + 8), dy = player.y - target.obj.y;
    target.obj.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
  }
  const key = talkKey(target);
  let then = null;
  if (key === 'talk.ysolde_k1') then = () => { game.flags.kapitel1 = true; game.hero.fassungFrei = Math.max(game.hero.fassungFrei, 1); game.hint = { key: 'hint.fassung', t: 5 }; persist(); };
  if (target.obj.dienst) then = () => openService(target.obj.dienst, game, api);
  // Kapitel 3: Altfenn, der Moorriss, Rians Stimme, der Grund
  const F = game.flags, h = game.hero;
  const kap3 = (stand, f) => () => { f(); log('kapitel', { n: 3, stand }); persist(); };
  if (key === 'talk.fenno_k3') then = kap3('altfenn', () => { F.altfenn = true; game.hint = { key: 'hint.altfenn', t: 6 }; });
  if (key === 'talk.mara_k3') then = kap3('start', () => { F.kapitel3 = true; game.shake = 0.6; getMap('graufenn').objects.find((o) => o.name === 'moorriss').hidden = false; game.hint = { key: 'hint.kapitel3', t: 6 }; });
  if (key === 'talk.kaja_rian') then = kap3('rian', () => { F.rian = true; });
  if (key === 'talk.kaja_grund') then = kap3('ende', () => { F.kapitel3_ende = true; if (h.seelenanker < 1) h.seelenanker = 1; game.hint = { key: 'hint.kapitel3_ende', t: 6 }; });
  if (key === 'talk.kaja_finale') F.allein = vertrauen(game.world, 'kaja') <= -2;
  if (key === 'talk.kaja_finale') then = () => choose([
    { label: t('ui.grund_hinab'), fn: () => { log('kapitel', { n: 4, stand: 'start' }); game.fade = { t: 0, then: () => enterRift('grund', 1) }; } },
    { label: t('ui.noch_nicht'), fn: () => {} },
  ]);
  if (key === 'talk.kaja_tief' || key === 'talk.kaja_rian_da') then = () => askGilde('tief');
  if (key === 'talk.kaja_wahl') then = () => endeWaehlen(null);
  if (key === 'talk.pfeife') then = () => { F.pfeife = true; target.obj.hidden = true; game.hint = { key: 'hint.pfeife', t: 5 }; persist(); };
  if (key === 'talk.linn_danke') then = () => { F.pfeifeZurueck = true; tat(game.world, 'pfeife'); h.heller = (h.heller || 0) + 25; h.moosbeeren = (h.moosbeeren || 0) + 2; game.hint = { key: 'hint.linn_dank', t: 5 }; log('auftrag', { was: 'pfeife' }); persist(); };
  if (key === 'talk.ysolde_k2') then = () => { game.flags.kapitel2 = true; game.hint = { key: 'hint.kapitel2', t: 6 }; log('kapitel', { n: 2, stand: 'start' }); persist(); };
  if (key === 'talk.ysolde_k2_ende') then = () => { game.flags.kapitel2_ende = true; tat(game.world, 'tamas_gefunden'); if (game.hero.seelenanker < 1) game.hero.seelenanker = 1; game.hint = { key: 'hint.kapitel2_ende', t: 6 }; log('kapitel', { n: 2, stand: 'ende' }); persist(); };
  if (target.text === 'ysolde') {
    const vorher = then;
    then = () => {
      vorher?.();
      const h = game.hero;
      if (game.flags.kapitel1) h.fassungFrei = Math.max(h.fassungFrei, 1);
      if (game.flags.kapitel1 && !h.spiegel) { h.spiegel = 'bereit'; if (!game.hint) game.hint = { key: 'hint.spiegel', t: 6 }; log('spiegel', { stand: 'erhalten' }); persist(); }
    };
  }
  // Vertrauen (M6): erst die Frage, dann ein Geschenk, dann das, was das Gespräch sonst auslöst.
  const wer = target.text, V = game.world;
  const g = geschenk(V, wer);
  if (g) { const weiter = then; then = () => say('geschenk.' + wer, target.obj, () => { geschenkNehmen(V, game.hero, wer); log('geschenk', { wer }); persist(); weiter?.(); }); }
  if (frageOffen(V, key)) { const weiter = then; then = () => frage(key, target.obj, weiter); }
  say(key, target.obj, then);
  const gr = !FRAGEN[key] && !['talk.kaja_wahl', 'talk.kaja_finale'].includes(key) && gruss(V, wer);
  if (gr) game.dialog.lines.unshift(t(gr));
}
/** Antworten im Gespräch: 2 oder 3 Knöpfe, danach die Antwort der Person. */
function frage(key, who, weiter) {
  const k = key.replace('talk.', ''), z = t(key), zuletzt = Array.isArray(z) ? z[z.length - 1] : z;
  choose(FRAGEN[key].antworten.map((a) => ({ label: t(`antwort.${k}.${a.id}`), fn: () => {
    antworten(game.world, key, a.id);
    log('vertrauen', { frage: k, antwort: a.id, wer: FRAGEN[key].wer, wert: vertrauen(game.world, FRAGEN[key].wer) });
    persist();
    say(`antwort.${k}.${a.id}_r`, who, weiter);
  } })), zuletzt);
}
/** Story-Wesen gebannt? Flagge oder ein Kernkristall dieses Wesens beim Charakter (Spielstände vor M6). */
const storyGebannt = (st) => game.flags['gebannt_' + st] || [...game.hero.crystals, ...(game.hero.kasten || [])].some((a) => a?.story === st);
/** Verborgenes Ende „Die Sammlerin spricht“: kein Story-Wesen zerschlagen, Grauhirsch und Fährmann gebannt. */
const sammlerinSpricht = () => !game.flags.storyZerschlagen && storyGebannt('tamas') && storyGebannt('faehrmann');
/** Verborgenes Ende „Rian kehrt zurück“: Kaja vertraut dir ganz, Rians Fetzen gefunden und Kaja davon erzählt. */
const rianKehrtZurueck = () => vertrauen(game.world, 'kaja') >= 3 && game.flags.rianFetzen && game.flags.rian && !game.flags.allein;
/** Wahl am Schluss (M6): Heimkehren lassen, Versiegeln, Hüten, verborgen: Ihr verzeihen. Ohne run: nachträgliche Wahl bei Kaja. */
function endeWaehlen(run) {
  const spricht = sammlerinSpricht();
  if (spricht && !game.flags.sammlerinGehoert) { game.flags.sammlerinGehoert = true; log('verborgen', { ende: 'sammlerin' }); return say('story.sammlerin_spricht', null, () => endeWaehlen(run)); }
  const enden = ['heim', 'siegel', 'hueten', ...(spricht ? ['vergeben'] : [])];
  const wahlText = t(!run ? 'talk.kaja_wahl' : game.flags.allein ? 'story.wahl_allein' : 'story.wahl');
  choose(enden.map((ende) => ({ label: t('ui.ende_' + ende), fn: () => {
    game.flags.ende = ende;
    const E = (game.world.enden ||= []); if (!E.includes(ende)) E.push(ende);
    if (game.flags.allein) game.flags.endeAllein = true;
    if (ende === 'hueten') game.hero.titel = 'hueter';
    const rian = (ende === 'heim' || ende === 'vergeben') && rianKehrtZurueck();
    if (rian) { game.flags.rianZurueck = true; zeigeRian(); log('verborgen', { ende: 'rian' }); }
    log('kapitel', { n: 4, stand: 'ende', ende, allein: !!game.flags.allein });
    persist();
    const weiter = () => {
      if (run) beenden('geschafft');
      else { game.flags.abspann = true; say(abspannKey(), null); }
    };
    say(ende === 'heim' ? 'story.finale' : 'story.finale_' + ende, null, rian ? () => say('story.rian_zurueck', null, weiter) : weiter);
  } })), wahlText[wahlText.length - 1]);
}
/** Rian steht nach dem verborgenen Ende neben Kaja auf dem Markt. */
function zeigeRian() {
  const o = getMap('hollerfurt').objects;
  if (o.some((x) => x.name === 'rian')) return;
  const r = { type: 'person', name: 'rian', x: kaja.x + 26, y: kaja.y + 2, aussehen: 'rian', text: 'rian' };
  o.push(r); addGeometry(getMap('hollerfurt'), r);
  delete scenes.hollerfurt; // Szene neu aufbauen, damit Rian gezeichnet wird
}
const abspannKey = () => (game.flags.ende && game.flags.ende !== 'heim' ? 'story.abspann_' + game.flags.ende : 'story.abspann') ;

// Prolog: Ein Riss bricht auf dem Marktplatz auf. Kaja rettet die Person und gibt ihr den ersten Bannkristall.
rissObj.hidden = true;
game.fade = { t: 0.25, done: true, to: 'hollerfurt', dir: 0 };
const prolog = () => setTimeout(() => say('story.prolog', null, () => { rissObj.hidden = false; game.shake = 0.6; say('story.prolog2', kaja, () => { game.flags.prolog = false; game.hint = { key: 'hint.riss', t: 6 }; persist(); }); }), 400);
// Titelbild: Es steht bei jedem Start davor. Der erste Druck weckt auch den Ton.
game.titel = true;
restore().then((had) => {
  const h = game.hero, lebt = had && !game.gefallen;
  $('btn-start').textContent = t(lebt ? 'ui.weiterspielen' : 'ui.spielen');
  $('titel-stand').textContent = lebt ? `${h.name} · ${t('klasse.' + h.klasse)} · ${t('ui.level')} ${h.level}` : '';
  $('titel').hidden = false;
  $('btn-start').addEventListener('click', () => { game.titel = false; $('titel').hidden = true; losgehen(had); }, { once: true });
});
$('btn-titel-einst').addEventListener('click', () => { syncSettings(); $('settings').hidden = false; });
function losgehen(had) {
  if (had && game.flags.rianZurueck) zeigeRian();
  if (had && !game.flags.prolog) rissObj.hidden = false;
  if (game.gefallen) return newCharacterScreen('ui.neu_tod', game.flags.prolog ? prolog : null);
  if (had && fortsetzen()) return;
  if (had && !game.flags.prolog) return;
  if (!had) { game.hero.name = '…'; newCharacterScreen('ui.neu_start', prolog); } else prolog();
}

// ---------- Auswahl ----------
const choiceEl = $('choice');
/** Auswahl mit Knöpfen. frage: optionale Zeile darüber, zum Beispiel die letzte Zeile der Person. */
function choose(options, frage = null) {
  log('auswahl', { optionen: options.map((o) => o.label) });
  game.choice = options;
  const kopf = [];
  if (frage) { const p = document.createElement('p'); p.className = 'frage'; p.textContent = frage; kopf.push(p); }
  choiceEl.replaceChildren(...kopf, ...options.map((o) => {
    const b = document.createElement('button'); b.textContent = o.label;
    b.addEventListener('click', () => { log('gewaehlt', { label: o.label }); game.choice = null; choiceEl.hidden = true; o.fn(); });
    return b;
  }));
  choiceEl.hidden = false;
}

// ---------- Riss ----------
/** Bannchance als Text, z. B. 24 oder 4,3. */
const prozent = (p) => (p == null ? '100' : p < 0.1 ? (Math.floor(p * 1000) / 10).toString().replace('.', ',') : String(Math.round(p * 100)));
const heroInfo = () => { const h = game.hero; return { lv: h.level, xp: h.xp, sk: h.seelenkraft, heller: h.heller, splitter: h.splitter, hp: h.hp, hpMax: h.hpMax, roh: h.roh, bann: [1, 2, 3, 4, 5].map((g) => bannVorrat(h, g)), kristalle: h.crystals.map((c) => c && `${c.art}/${c.element}`), fass: (h.fassungen || []).map((c) => c && `${c.art}/${c.element}`), kasten: (h.kasten || []).length, anker: h.seelenanker }; };
const runStats = () => ({ schlaege: 0, treffer: 0, ausweichen: 0, kristall: {}, schaden: 0, seele: 0, gebannt: 0, zerschlagen: 0, erschoepft: 0, bannAbbruch: 0, erholt: 0, heilen: 0, seelenkristall: 0, kraftkristall: 0, raub: 0, zone: 0, start: performance.now() });

/** Risse mit Ebenen: Gildenriss, Waldriss und Moorriss. */
const TIEF = {
  gilde: { cfg: W.gildenriss, rast: 'rast', tief: 'tiefste', ort: 'gilde' },
  wald: { cfg: W.waldriss, rast: 'rastWald', tief: 'tiefsteWald', ort: 'wald' },
  moor: { cfg: W.moorriss, rast: 'rastMoor', tief: 'tiefsteMoor', ort: 'moor' },
  grund: { cfg: W.grund, rast: 'rastGrund', tief: 'tiefsteGrund', ort: 'grund' },
  tief: { cfg: W.tiefergrund, rast: 'rastTief', tief: 'tiefsteTief', ort: 'grund' },
};
/** fort: Stand aus world.lauf, wenn ein unterbrochener Abstieg weitergeht. */
function enterRift(art = null, ebene = 1, fort = null) {
  wuchtAus(); game.boss = null; btn.zielt = null;
  const tut = !game.flags.tutorial;
  art ||= tut ? 'tutorial' : 'uebung';
  const T = game.tages;
  const seed = fort ? fort.seed : art === 'tutorial' ? 1337 : art === 'grund' ? 7000 + ebene : T ? ebenenSeed(T.info, ebene) : (Date.now() & 0x7fffffff);
  const story = fort ? fort.story : T ? null : art === 'wald' && ebene === 5 && !game.flags.tamas ? 'tamas' : art === 'moor' && ebene === 15 && !game.flags.faehrmann ? 'faehrmann' : null;
  const stufe = fort ? fort.stufe : game.hero.level >= 3 ? 2 : 1;
  game.bau = { seed, story, stufe };
  const { map, spawns } = createRift(seed, art, stufe, ebene, { story });
  const regel = T ? REGEL_WERTE[T.info.regel] : null;
  if (regel?.mobLeben) for (const sp of spawns) sp.c.hp = Math.round(sp.c.hp * regel.mobLeben);
  refreshHero();
  game.run = createRun(seed, map, game.hero, spawns, TIEF[art] ? ebene : 1, TIEF[art]?.ort || 'gilde');
  game.run.regel = regel; game.run.sicher = !!T || art === 'tutorial'; // Hier kostet eine Niederlage nichts
  if (art === 'grund' && !game.flags.allein) game.run.begleiter = { x: game.run.p.x - 16, y: game.run.p.y + 4, dir: 0, moving: false, cd: 90 };
  if (T) T.ebene = ebene;
  if (fort) laufLaden(game.run, fort.run); // Passt der Stand nicht zur Karte, beginnt die Ebene von vorn.
  game.riftScene = prepareScene(map);
  game.mode = 'riss'; game.seen.clear(); game.art = art; game.ebene = ebene; spiele('riss');
  game.stats = runStats();
  log('riss_rein', { art, ebene, seed, kammern: map.dungeon.rooms.length, wesen: spawns.map((sp) => `${sp.c.form}/${sp.c.element}/S${sp.c.stufe}${sp.c.boss ? '/Boss' : ''}/hp${sp.c.hp}`), held: heroInfo() });
  persist();
  if (fort) return;
  if (art === 'grund') setTimeout(() => { if (game.mode === 'riss' && game.art === 'grund' && !game.dialog) say('story.grund_' + ebene, game.flags.allein ? null : kaja); }, 600);
  game.hint = art === 'tutorial' ? { key: 'tut.start', t: 6 } : art === 'grund' ? null : T ? { key: 'hint.tages_ebene', t: 4, vars: { n: ebene, regel: t('regel.' + T.info.regel) } } : TIEF[art] ? { key: isBossLevel(ebene) ? 'hint.ebene_boss' : 'hint.ebene', t: 3, vars: { n: ebene, riss: t('biom.' + art) } } : null;
}
/** Setzt einen unterbrochenen Abstieg fort und hält ihn an. */
function fortsetzen() {
  const L = game.world.lauf;
  if (!L || L.held !== game.hero.id) return false;
  try {
    if (L.tages) {
      const { hero, ms, ...T } = L.tages;
      game.tages = { ...T, start: performance.now() - ms };
      game.hero = migrate(hero);
    }
    enterRift(L.art, L.ebene, L);
  } catch (e) { // Nie an einem kaputten Stand hängen bleiben
    log('fehler', { fortsetzen: String(e?.message || e) });
    if (L.tages) { game.hero = migrate(L.tages.snap); game.tages = null; refreshHero(); }
    game.run = null; game.mode = 'welt'; game.world.lauf = null; persist();
    return false;
  }
  game.fade = null; pausieren();
  log('fortsetzen', { art: L.art, ebene: L.ebene, tick: game.run.tick });
  return true;
}
function nextLevel() {
  const h = game.hero, R = TIEF[game.art];
  if (R && !game.tages) h[R.tief] = Math.max(h[R.tief] || 0, game.ebene);
  bankLoot(game.run);
  // Die Gilde zahlt Seelensplitter für jede Ebene, die der Charakter zum ersten Mal schafft.
  const bez = R && R.tief + 'Bezahlt';
  if (R && !game.tages && game.ebene > (h[bez] ?? h[R.tief] ?? 0)) { h[bez] = game.ebene; h.splitter = (h.splitter || 0) + W.waehrung.ebene; log('splitter', { grund: 'ebene', n: W.waehrung.ebene }); }
  game.fade = { t: 0, then: () => enterRift(game.art, game.ebene + 1) };
}
function askGilde(art = 'gilde') {
  const h = game.hero, R = TIEF[art], ebene = art === 'tief' ? 'ui.tief_ebene' : 'ui.ebene', opts = [{ label: t(ebene).replace('{n}', 1), fn: () => { game.fade = { t: 0, then: () => enterRift(art, 1) }; } }];
  for (let r = 5; r <= Math.min(h[R.rast] || 0, R.cfg.ebenen - 5); r += 5) opts.push({ label: t(art === 'tief' ? 'ui.tief_rast' : 'ui.rast').replace('{n}', r + 1), fn: () => { game.fade = { t: 0, then: () => enterRift(art, r + 1) }; } });
  if (art === 'gilde' && game.flags.kapitel1) opts.push({ label: t('ui.tagesriss'), fn: tagesrissFrage });
  opts.push({ label: t('ui.abbrechen'), fn: () => {} });
  const stand = standText(h), warn = art === 'gilde' ? niederlageEndgueltig(h) : h.level < R.cfg.stufeVon && h.seelenanker === 0;
  if (art === 'tief' && game.flags.ende) opts.splice(opts.length - 1, 0, { label: t('ui.grund_erneut'), fn: () => { // Finale wiederholen (Wunsch des Inhabers)
    game.flags.allein = vertrauen(game.world, 'kaja') <= -2; game.flags.abspann = false;
    log('kapitel', { n: 4, stand: 'wiederholung', allein: game.flags.allein });
    game.fade = { t: 0, then: () => enterRift('grund', 1) };
  } });
  if (art === 'tief') { choose(opts, stand); return; }
  const pre = art === 'gilde' ? 'talk.keller' : art === 'moor' ? 'talk.moorriss' : 'talk.waldriss';
  say(warn ? pre + '_warnung' : pre, null, () => choose(opts, stand));
}
/** Vor dem Riss: Übersteht man eine Niederlage, oder ist die nächste endgültig? */
const standText = (h) => { const s = seelenStand(h); return fill(t(s.key), s.vars); };
/** Tagesriss: Info zum Tag, dann Start. Der Charakter geht als Kopie hinein und kommt unverändert zurück. */
function tagesrissFrage() {
  const tag = tagHeute(), info = tagesInfo(tag, !!game.flags.kapitel2), s = tagesStand(game.world, tag);
  const vars = { riss: t('biom.' + info.art), regel: t('regel.' + info.regel), serie: s.serie };
  const text = s.gewertet ? t('tages.uebung').replace('{n}', s.ebene) : t('tages.info');
  game.hint = { key: 'hint.tages_info', t: 8, vars: { ...vars, text: text.replace('{riss}', vars.riss).replace('{regel}', vars.regel) } };
  choose([
    { label: t(s.gewertet ? 'ui.tages_ueben' : 'ui.tages_start'), fn: () => {
      game.tages = { info, snap: JSON.parse(JSON.stringify(game.hero)), start: performance.now(), ebene: 1 };
      log('tagesriss', { stand: 'start', tag, art: info.art, regel: info.regel, gewertet: !s.gewertet });
      game.fade = { t: 0, then: () => enterRift(info.art, 1) };
    } },
    { label: t('ui.abbrechen'), fn: () => {} },
  ]);
}
function leaveTages(how) {
  const T = game.tages, run = game.run, h = game.hero;
  const sek = Math.round((performance.now() - T.start) / 1000);
  log('riss_raus', { art: game.art, ebene: game.ebene, wie: how, tagesriss: true, sekunden: sek });
  const r = versuchEnde(game.world, T.info.tag, T.ebene, sek);
  // Zurück zum Stand vor dem Abstieg: Eine Niederlage kostet nichts, keine Beute aus dem Riss.
  for (const k of Object.keys(h)) delete h[k];
  Object.assign(h, T.snap);
  if (r.belohnung) { h.splitter = (h.splitter || 0) + r.belohnung.splitter; h.material = (h.material || 0) + r.belohnung.material; }
  refreshHero();
  game.tages = null; void run;
  const s = game.world.tagesriss;
  const text = r.gewertet ? t('tages.ende').replace('{n}', T.ebene).replace('{s}', sek).replace('{sp}', r.belohnung.splitter).replace('{m}', r.belohnung.material).replace('{serie}', s.serie)
    : t('tages.ende_uebung').replace('{n}', T.ebene);
  log('tagesriss', { stand: 'ende', wie: how, ebene: T.ebene, sekunden: sek, gewertet: r.gewertet, serie: s.serie });
  persist(); flushDiag(true);
  return () => {
    game.mode = 'welt'; game.run = null; game.map = 'gildenhaus';
    const st = getMap('gildenhaus').objects.find((o) => o.type === 'kellertreppe');
    player.x = st.x - 26; player.y = st.y + 8; player.dir = 0;
    game.hint = { key: 'hint.tages_ende', t: 9, vars: { text } };
  };
}
/** Beute des Abstiegs in den Besitz des Charakters. Gegenstände entstehen erst jetzt aus ihrem Startwert. */
function bankLoot(run) {
  const h = game.hero, b = run.beute;
  const items = b.items.map((x) => erzeuge(x.seed, { level: x.level, seltenheit: x.seltenheit || undefined }));
  h.roh += b.roh; h.material += b.material; h.inventar.push(...items);
  log('beute', { roh: b.roh, material: b.material, items: items.map((g) => `${g.platz}/${g.seltenheit}`) });
  b.roh = 0; b.material = 0; b.items = [];
  return { items };
}
/**
 * Beendet den Abstieg. Das Ergebnis (auch Niederlage und Tod) steht im Speicher, bevor das Bild dunkel wird.
 * Neu laden ändert daran nichts mehr.
 */
function beenden(how) {
  const run = game.run;
  if (!run || run.zu) return;
  run.ende = how; run.zu = true;
  run.anzeige = { ...game.hero }; // Die Leisten zeigen bis zum Schwarzbild den letzten Stand
  game.fade = { t: 0, then: leaveRift(how) };
}
/** Rechnet den Abstieg ab und speichert. Gibt die Funktion zurück, die danach die Welt und den Text zeigt. */
function leaveRift(how) {
  if (game.tages) return leaveTages(how);
  const run = game.run, h = game.hero;
  const st = game.stats || runStats();
  log('riss_raus', { art: game.art, ebene: game.ebene, wie: how, sekunden: Math.round((performance.now() - st.start) / 1000), ticks: run.tick, beute: run.beute.roh, uebrig: run.mobs.filter((m) => m.state !== 'weg').length, stat: { ...st, start: undefined }, held: heroInfo() });
  const loot = bankLoot(run);
  if (how !== 'niederlage') h.hp = h.hpMax;
  const R = TIEF[game.art];
  if (R) h[R.tief] = Math.max(h[R.tief] || 0, game.ebene);
  const wasTut = !game.flags.tutorial;
  if (how === 'geschafft' && wasTut) game.flags.tutorial = true;
  let vars = null;
  let key = how === 'geschafft' ? (wasTut ? 'story.tutorial_ende' : 'story.uebung_ende') : how === 'anker' ? 'story.anker' : 'story.raus';
  let who = kaja, dead = false;
  if (how === 'niederlage') {
    vars = { n: niederlageKosten(h), rest: h.seelenkraft };
    const res = niederlage(h, game.art === 'tutorial'); // Tutorial: Kaja zieht den Charakter heraus
    key = 'story.niederlage_' + (res === 'tod' && h.modus === 'hardcore' ? 'hardcore' : res);
    if (res === 'seelenkraft') vars.rest = h.seelenkraft;
    if (res !== 'geschont') who = null;
    if (res === 'tod') {
      game.world.gedenktafel.push(memorial(h, R ? `${game.art}riss:${game.ebene}` : 'riss'));
      dead = true;
    }
  }
  if (game.art === 'grund' && game.flags.finale && !game.flags.abspann) { game.flags.abspann = true; key = abspannKey(); who = null; }
  persist();
  return () => {
  if (loot.items.length) game.hint = { key: 'hint.beute', t: 4, vars: { name: loot.items.map((g) => t('platz.' + g.platz)).join(', ') } };
  game.mode = 'welt'; game.run = null;
  if (game.art === 'gilde') {
    game.map = 'gildenhaus';
    const st = getMap('gildenhaus').objects.find((o) => o.type === 'kellertreppe');
    player.x = st.x - 26; player.y = st.y + 8; player.dir = 0;
    if (how !== 'niederlage') who = getMap('gildenhaus').objects.find((o) => o.name === 'ysolde');
    if (key === 'story.uebung_ende' || key === 'story.raus') key = 'story.gilde_raus';
  } else if (game.art === 'wald') {
    game.map = 'hollerfelder';
    const rs = getMap('hollerfelder').objects.find((o) => o.name === 'waldriss');
    player.x = rs.x; player.y = rs.y + 26; player.dir = 0;
    who = null;
    if (key === 'story.uebung_ende' || key === 'story.raus' || key === 'story.anker') key = 'story.wald_raus';
  } else if (game.art === 'grund' || game.art === 'tief') {
    game.map = 'hollerfurt';
    player.x = kaja.x + 8; player.y = kaja.y + 26; player.dir = 3;
    if (!key.startsWith('story.abspann')) who = game.flags.allein && !game.flags.finale ? null : kaja;
    if (key === 'story.uebung_ende' || key === 'story.raus' || key === 'story.anker') key = game.art === 'grund' ? 'story.grund_raus' : 'story.tief_raus';
  } else if (game.art === 'moor') {
    game.map = 'graufenn';
    const rs = getMap('graufenn').objects.find((o) => o.name === 'moorriss');
    player.x = rs.x; player.y = rs.y + 26; player.dir = 0;
    who = null;
    if (key === 'story.uebung_ende' || key === 'story.raus' || key === 'story.anker') key = 'story.moor_raus';
  } else {
    game.map = 'hollerfurt';
    player.x = rissObj.x; player.y = rissObj.y + 26; player.dir = 0;
  }
  say(key, who, dead ? () => newCharacterScreen('ui.neu_tod') : null, vars);
  log('riss_ende', { text: key, held: heroInfo() });
  flushDiag(true);
  };
}

// Tutorial-Hinweise nach Ereignissen
const TUT = { gesehen: 'tut.waffe', anlauf: 'tut.ausweichen', erschoepft: 'tut.bannen', gebannt: 'tut.kristall', zerschlagen: 'tut.zerschlagen', schaden: 'tut.schaden' };
/** Erster Kontakt mit einer Regel des Seelensystems: einmal erklären. */
function erklaere(e) {
  const id = e.type === 'zone' ? 'zone_' + e.art : e.type === 'raub' ? (e.kraft ? 'raub_kraft' : 'raub_seele') : e.type === 'schaden' && e.soul ? 'seelenangriff' : null;
  if (!id) return false;
  const gelernt = (game.world.gelernt ||= []);
  if (gelernt.includes(id)) return false;
  gelernt.push(id); game.hint = { key: 'hint.' + id, t: 6 };
  return true;
}
/** Der Boss tritt mit Namen auf, einmal je Ebene. Er kann auch durch sein Gefolge wach werden. */
function bossAnsage(m, run) {
  const b = m?.c.boss ? m : run.mobs.find((o) => o.c.boss && o.wach && o.state !== 'weg');
  if (!b || run.angesagt) return;
  run.angesagt = true; game.boss = { t: 2.6, name: b.c.name, stufe: b.c.stufe, col: ELEMENT_FARBE[b.c.element][3] };
  spiele('boss'); wucht('zerschlagen', settings);
}
function onEvents(run) {
  const st = game.stats;
  for (const e of run.events) {
    if (st) {
      if (e.type === 'schlag') { st.schlaege++; if (e.treffer) st.treffer++; spiele(e.treffer ? 'treffer' : 'schlag'); }
      else if (e.type === 'ausweichen') { st.ausweichen++; spiele('ausweichen'); }
      else if (e.type === 'kristall') { st.kristall[e.art] = (st.kristall[e.art] || 0) + 1; spiele('kristall'); }
      else if (e.type === 'schaden') { st.schaden += e.dmg; st.seele += e.soul || 0; spiele('schaden'); }
      else if (e.type === 'zone_schaden') { st.zone += e.dmg; spiele('schaden'); }
      else if (e.type === 'bann_abbruch') st.bannAbbruch++;
      else if (e.type === 'erholt') st.erholt++;
      else if (e.type === 'trank') { st.traenke = (st.traenke || 0) + 1; spiele('kraut'); }
      else if (st[e.type] !== undefined) st[e.type]++;
    }
    if (!['schlag', 'ausweichen', 'kristall', 'anlauf', 'bann_start', 'zone_schaden'].includes(e.type)) {
      const m = e.id != null ? run.mobs[e.id] : null;
      log('kampf', { e: e.type, tick: e.tick, ...(e.dmg ? { dmg: e.dmg, hp: e.hp, seele: e.soul || 0 } : {}), ...(m ? { wesen: `${m.c.form}/${m.c.element}/S${m.c.stufe}` } : {}), ...(e.level ? { level: e.level } : {}), ...(e.chance != null ? { chance: +e.chance.toFixed(3), grad: e.grad } : {}) });
    }
    if (!game.flags.tutorial && TUT[e.type] && !game.seen.has(e.type)) {
      game.seen.add(e.type);
      game.hint = { key: TUT[e.type], t: 6 };
    }
    erklaere(e);
    wucht(e.type === 'schlag' ? (e.treffer ? 'treffer' : '') : e.type, settings);
    if (e.type === 'erschoepft') spiele('erschoepft');
    if (e.type === 'niederlage') spiele('niederlage');
    if (e.type === 'gesehen' || e.type === 'auftauchen') bossAnsage(run.mobs[e.id], run);
    if (e.type === 'zu_wenig') { spiele('fehl'); game.hint = { key: 'hint.zu_wenig', t: 1.5 }; }
    if (e.type === 'heilen' || e.type === 'seelenkristall' || e.type === 'kraftkristall') spiele('gebannt');
    if (e.type === 'gebannt') spiele('gebannt');
    if (e.type === 'gebannt' && e.chance <= 0.05) game.flags.bannWagnis = true;
    if (e.type === 'level') spiele('level');
    if (e.type === 'gebannt') game.hint = { key: 'hint.gebannt', t: 4, vars: { art: t('art.' + e.art), el: t('el.' + e.element), p: prozent(e.chance) } };
    if (e.type === 'bann_fehl') { spiele('fehl'); game.hint = { key: 'hint.bann_fehl', t: 3, vars: { p: prozent(e.chance) } }; }
    if (e.type === 'level') game.hint = { key: 'hint.level', t: 3, vars: { level: e.level } };
    if (e.type === 'level' && game.flags.tutorial) game.talentHint = true;
    if (e.type === 'gebannt' || e.type === 'zerschlagen') {
      const c = run.mobs[e.id].c, B = game.world.bestiar;
      const count = (kat, x) => { const o = ((B[kat] ||= {})[x] ||= { besiegt: 0, gebannt: 0 }); o.besiegt++; if (e.type === 'gebannt') o.gebannt++; };
      count('form', c.form); count('element', c.element); count('huelle', c.huelle); for (const x of c.eigenschaften) count('eigenschaft', x);
    }
    if (e.type === 'gesehen' && run.mobs[e.id]?.c.story === 'tamas' && !game.flags.fetzen) { game.flags.fetzen = true; say('story.fetzen'); }
    if (e.type === 'boss' && e.story === 'tamas') { game.flags.tamas = true; log('kapitel', { n: 2, stand: 'boss' }); }
    if (e.type === 'echo') say(e.name === 'Fährmann' ? 'story.echo_faehrmann' : 'story.echo_hirsch', game.flags.allein ? null : kaja);
    if (e.type === 'aufgeloest') { if (!game.flags.lohnGrund && !game.flags.finale) { game.flags.lohnGrund = true; game.hero.splitter = (game.hero.splitter || 0) + W.grund.lohnSplitter; } else game.flags.wiederholt = true; game.flags.finale = true; log('kapitel', { n: 4, stand: 'ende' }); say('story.wahl', null, () => endeWaehlen(run)); }
    if (e.type === 'boss' && e.story === 'faehrmann') { game.flags.faehrmannBesiegt = true; log('kapitel', { n: 3, stand: 'boss' }); }
    if (e.type === 'gesehen' && game.art === 'moor' && !game.tages) {
      const m = run.mobs[e.id];
      if (!game.flags.altfennFetzen) { game.flags.altfennFetzen = true; say('story.altfenn_fetzen'); }
      else if (game.ebene === 10 && m?.c.boss && !game.flags.rianFetzen) { game.flags.rianFetzen = true; say('story.rian_fetzen'); }
      else if (m?.c.story === 'faehrmann' && !game.flags.faehrmannGesehen) { game.flags.faehrmannGesehen = true; say('story.faehrmann'); }
    }
    if (e.type === 'gebannt' && run.mobs[e.id]?.c.story) game.hint = { key: 'hint.kern', t: 6 };
    { const m = run.mobs[e.id], st = m?.c.story; // Verborgenes Ende „Die Sammlerin spricht“
      if (st && !m.echo && st !== 'sammlerin' && e.type === 'gebannt') game.flags['gebannt_' + st] = true;
      if (st && !m.echo && st !== 'sammlerin' && e.type === 'zerschlagen') game.flags.storyZerschlagen = true; }
    if (e.type === 'boss') { game.hero.fassungFrei = 2; game.hero.bossBesiegt = true; game.hint = { key: 'hint.boss_splitter', t: 4, vars: { n: e.splitter } }; if (run.r.chance((TIEF[game.art] || TIEF.gilde).cfg.ankerChance) && game.hero.seelenanker < 1) { game.hero.seelenanker = 1; game.hint = { key: 'hint.anker', t: 5 }; } }
  }
  run.events.length = 0;
}

// ---------- Eingabe im Riss ----------
const btn = { hitT: 0, hitHeld: false, taste: false, dodge: false, cast: -1, bann: false, ziel: null, zielt: null };
/** Vorrat im Riss: Eingabe, Knopf und Taste. */
const VORRAT_KNOEPFE = [['heilen', 'btn-heilen', 'KeyR'], ['trank', 'btn-trank', 'KeyH'], ['seelenkristall', 'btn-seelenkristall', 'Digit4'], ['kraftkristall', 'btn-kraftkristall', 'Digit5']];
const PUFFER = 6; // Ticks, die ein neuer Druck auf den nächsten Schlag wartet
function riftInput() {
  const k = input.keys;
  const { dx, dy } = input.poll();
  const cast = btn.cast >= 0 ? btn.cast : k.has('Digit1') || k.has('KeyU') ? 0 : k.has('Digit2') || k.has('KeyI') ? 1 : k.has('Digit3') || k.has('KeyO') ? 2 : -1;
  const taste = k.has('Space') || k.has('KeyJ');
  if (taste && !btn.taste) btn.hitT = PUFFER;
  btn.taste = taste;
  const neu = btn.hitT > 0;
  if (neu) btn.hitT = game.run.p.cdHit <= 1 ? 0 : btn.hitT - 1;
  const r = {
    mx: dx, my: dy, hit: neu || taste || btn.hitHeld, halten: !neu, dodge: btn.dodge || k.has('ShiftLeft') || k.has('KeyK'),
    cast, bann: btn.bannHeld || k.has('KeyF') || k.has('KeyE'),
  };
  for (const [n, , taste] of VORRAT_KNOEPFE) { r[n] = !!btn[n] || k.has(taste); btn[n] = false; }
  if (btn.cast >= 0 && btn.ziel) r.ziel = btn.ziel;
  btn.dodge = false; btn.cast = -1; btn.ziel = null;
  return r;
}

// ---------- Umland: Kräuter sammeln ----------
const NACHWACHSEN = 5 * 60 * 1000; // ms
function kraeuterZeigen(map) {
  const k = game.world.kraut ||= {}, now = Date.now();
  (map.herbs || []).forEach((o, i) => { o.hidden = now - (k[map.name + i] || 0) < NACHWACHSEN; });
  for (const r of map.rifts) if (r.obj.kapitel) r.obj.hidden = !game.flags['kapitel' + r.obj.kapitel];
  for (const o of map.objects) if (o.flag) o.hidden = !game.flags[o.flag];
  for (const o of map.objects) if (o.ohne) o.hidden = !!game.flags[o.ohne];
  if (map.nebel && game.flags.kapitel2 && !game.flags.nebelGesehen && game.map === map.name) { game.flags.nebelGesehen = true; game.hint = { key: 'hint.seelennebel', t: 7 }; log('kapitel', { n: 2, stand: 'seelennebel' }); }
}
function sammeln(map) {
  if (!map.zeit || Date.now() - map.zeit > 2000) { map.zeit = Date.now(); kraeuterZeigen(map); }
  (map.herbs || []).forEach((o, i) => {
    if (o.hidden || Math.abs(player.x - o.x) > 9 || Math.abs(player.y - o.y) > 7) return;
    o.hidden = true; game.world.kraut[map.name + i] = Date.now();
    const beere = o.art === 'moosbeere', feld = beere ? 'moosbeeren' : 'kraeuter';
    game.hero[feld] = (game.hero[feld] || 0) + 1; spiele('kraut');
    game.hint = { key: beere ? 'hint.moosbeere' : 'hint.kraut', t: 2.5, vars: { n: game.hero[feld] } };
    log('kraut', { karte: map.name, n: game.hero.kraeuter });
  });
}

// ---------- Update ----------
function updateWorld(dt) {
  if (game.fade) {
    game.fade.t += dt;
    if (!game.fade.done && game.fade.t >= 0.25) {
      game.fade.done = true;
      const from = game.map;
      if (game.fade.rift) enterRift();
      else if (game.fade.then) game.fade.then();
      else {
        game.map = game.fade.to;
        log('karte', { karte: game.map });
        const m = getMap(game.map);
        kraeuterZeigen(m);
        const pos = game.fade.pos || doorExit(m, from);
        player.x = pos.x; player.y = pos.y; player.dir = game.fade.dir;
      }
    }
    if (game.fade.t >= 0.5) game.fade = null;
    input.take(); player.moving = false;
    return;
  }
  if (game.choice || game.service) { input.take(); player.moving = false; return; }
  const act = input.take();
  if (game.dialog) {
    player.moving = false;
    if (act) {
      game.dialog.i++;
      if (game.dialog.i >= game.dialog.lines.length) { const then = game.dialog.then; game.dialog = null; then?.(); }
    }
    return;
  }
  const { dx, dy } = input.poll();
  const map = getMap(game.map);
  player.moving = Math.hypot(dx, dy) > 0.15;
  if (player.moving) {
    if (Math.abs(dx) > Math.abs(dy) * 1.1) player.dir = dx < 0 ? 1 : 2; else player.dir = dy < 0 ? 3 : 0;
    move(map, player, dx * SPEED * dt, dy * SPEED * dt);
    let door = doorAt(map, player, dy, dx);
    if (door?.flag && !game.flags[door.flag]) {
      // Gesperrter Weg (umgestürzter Baum vor dem Graufenn): zurück und Hinweis
      player.y += door.dir === 'nord' ? 6 : door.dir === 'sued' ? -6 : 0;
      if (game.hint?.key !== 'hint.gesperrt') game.hint = { key: 'hint.gesperrt', t: 4 };
      door = null;
    }
    if (door) {
      const target = getMap(door.ziel);
      const seite = ['ost', 'west', 'nord', 'sued'].includes(door.dir);
      game.fade = { t: 0, to: door.ziel, dir: door.dir === 'up' || door.dir === 'nord' ? 3 : door.dir === 'ost' ? 2 : door.dir === 'west' ? 1 : 0, pos: seite ? { x: door.zx, y: door.zy } : door.dir === 'up' ? { ...target.start } : null };
    }
    sammeln(map);
    const rift = riftAt(map, player);
    if (rift && rift.obj.type === 'kellertreppe' && !game.choice && !game.dialog) { player.y = rift.y + rift.h + 8; player.dir = 0; askGilde(); }
    else if (rift && rift.obj.name === 'waldriss' && !rift.obj.hidden && !game.choice && !game.dialog) { player.y = rift.y + rift.h + 10; player.dir = 0; askGilde('wald'); }
    else if (rift && rift.obj.name === 'moorriss' && !rift.obj.hidden && !game.choice && !game.dialog) { player.y = rift.y + rift.h + 10; player.dir = 0; askGilde('moor'); }
    else if (rift && !rift.obj.hidden && !game.flags.prolog) {
      if (!game.flags.tutorial) game.fade = { t: 0, rift: true };
      else if (!game.choice && !game.dialog) {
        player.y = rift.y + rift.h + 10; player.dir = 0;
        choose([{ label: t('ui.betreten'), fn: () => { game.fade = { t: 0, rift: true }; } }, { label: t('ui.abbrechen'), fn: () => {} }], `${t('ui.frage_uebung')} ${standText(game.hero)}`);
      }
    }
  }
  game.near = talkAt(map, player);
  if (act && game.near) openDialog(game.near);
}

/** Ereignisse, nach denen der Stand bald gesichert wird. */
const WICHTIG = new Set(['schaden', 'zerschlagen', 'gebannt', 'bann_fehl', 'trank', 'heilen', 'seelenkristall', 'kraftkristall', 'zone_schaden', 'raub', 'boss', 'aufgeloest']);
function updateRift(dt) {
  const run = game.run;
  if (game.fade) {
    game.fade.t += dt;
    if (!game.fade.done && game.fade.t >= 0.25) { game.fade.done = true; if (game.fade.then) game.fade.then(); }
    if (game.fade.t >= 0.5) game.fade = null;
    return;
  }
  if (game.choice || game.dialog) {
    const act = input.take();
    if (game.dialog && act) { game.dialog.i++; if (game.dialog.i >= game.dialog.lines.length) { const then = game.dialog.then; game.dialog = null; then?.(); } }
    return;
  }
  input.take();
  if (game.boss && (game.boss.t -= dt) <= 0) game.boss = null;
  game.acc += pausiert(dt);
  while (game.acc >= 1 / TICK) {
    game.acc -= 1 / TICK;
    merken(run); step(run, riftInput());
    if (run.events.some((e) => WICHTIG.has(e.type))) run.wichtig = true;
    onEvents(run);
    if (run.ende) break;
  }
  if (run.ende) { beenden(run.ende); return; }
  // Laufend sichern: nach Treffern und Siegen höchstens einmal pro Sekunde, sonst alle 5 s
  run.seitStand = (run.seitStand || 0) + dt;
  if (run.seitStand > (run.wichtig ? 1 : 5)) { run.seitStand = 0; run.wichtig = false; persist(); }
  const p = run.p;
  // Ausgang am Start
  const ex = run.map.rifts[0];
  if (ex && p.x > ex.x && p.x < ex.x + ex.w && p.y - 6 < ex.y + ex.h && p.y > ex.y && p.moving) return beenden('raus');
  // Rissherz
  const herz = run.map.objects.find((o) => o.type === 'herz');
  if (Math.hypot(herz.x - p.x, herz.y + 4 - p.y) < 22) {
    const core = run.map.dungeon.core.index;
    if (roomClear(run, core) && TIEF[game.art]) { heartChoice(); } else if (roomClear(run, core)) beenden('geschafft'); else if (!game.hint || game.hint.key !== 'hint.herz') game.hint = { key: 'hint.herz', t: 2 };
  }
}

function heartChoice() {
  const h = game.hero, p = game.run.p;
  p.y += 14;
  const R = TIEF[game.art];
  if (isBossLevel(game.ebene) && (h[R.rast] || 0) < game.ebene) { h[R.rast] = game.ebene; h.hp = Math.min(h.hpMax, h.hp + Math.round(h.hpMax * W.seele.rast)); game.hint = { key: 'hint.rast', t: 4 }; }
  const opts = [];
  if (game.art === 'wald' && game.ebene === 5 && game.flags.tamas && !game.flags.tamasGesehen && !game.tages) {
    game.flags.tamasGesehen = true;
    say('story.tamas_fund', null, () => heartChoice());
    return;
  }
  if (game.art === 'moor' && game.ebene === 15 && game.flags.faehrmannBesiegt && !game.flags.faehrmann && !game.tages) {
    game.flags.faehrmann = true; tat(game.world, 'faehrmann');
    say('story.grund_spalt', null, () => heartChoice());
    return;
  }
  if (game.ebene < R.cfg.ebenen) opts.push({ label: t('ui.tiefer').replace('{n}', game.ebene + 1), fn: nextLevel });
  opts.push({ label: t('ui.heimweg'), fn: () => beenden('anker') });
  const run = game.run, beere = Math.round(W.seele.beere * 20 * h.level);
  if ((h.moosbeeren || 0) > 0 && !run.gegessen) opts.push({ label: t('ui.beere_essen').replace('{n}', beere), fn: () => { h.moosbeeren--; h.seelenkraft += beere; run.gegessen = true; spiele('kraut'); log('beere', { sk: beere }); persist(); heartChoice(); } });
  const b = run.bilanz;
  choose(opts, fill(t('ui.bilanz'), { e: game.ebene, g: b.gesammelt, i: b.eingesetzt, v: Math.max(0, b.verloren), u: h.seelenkraft }));
}

// ---------- Pause ----------
const hochkant = matchMedia('(orientation: portrait)');
/** Hält den Abstieg an und zeigt das Pausenfenster. In der Stadt gibt es nichts anzuhalten. */
function pausieren() {
  if (game.mode !== 'riss' || !game.run || game.run.zu || game.pause) return;
  game.pause = true; $('pause').hidden = false;
  $('pause-stand').textContent = game.tages || game.art === 'tutorial' ? '' : standText(game.hero);
  btn.hitHeld = btn.bannHeld = btn.dodge = false; for (const [n] of VORRAT_KNOEPFE) btn[n] = false; btn.hitT = 0; btn.cast = -1; btn.zielt = null; input.keys.clear();
  if (game.run.p.bann) game.run.p.bann = null; // Der Finger ist weg: kein Wurf nach der Pause
  persist();
}
function weiter() { game.pause = false; $('pause').hidden = true; input.take(); game.acc = 0; }
const angehalten = () => game.pause || !$('settings').hidden;
hochkant.addEventListener('change', () => { if (hochkant.matches) pausieren(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pausieren(); if (!game.run) persist(); } });
addEventListener('pagehide', () => { if (game.run) persist(); });
addEventListener('keydown', (e) => {
  if (e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP') || e.target?.tagName === 'INPUT') return;
  if (!$('settings').hidden) $('settings').hidden = true; else if (game.pause) weiter(); else pausieren();
});

function update(dt) {
  if (game.titel) { input.take(); game.time += dt; wechsle('stadt'); return; }
  if (angehalten()) { input.take(); return; }
  game.time += dt; game.dt = dt;
  wechsle(game.mode === 'riss' ? (game.art === 'grund' || game.art === 'tief' ? 'grund' : game.art === 'moor' ? 'moor' : game.art === 'wald' ? 'wald' : 'gilde') : game.map === 'graufenn' ? 'fenn' : game.map === 'hollerfelder' ? 'umland' : 'stadt');
  if (game.hint && (game.hint.t -= dt) <= 0) game.hint = null;
  if (game.erfolge?.length && !game.hint && !game.dialog && !game.boss && (game.erfolge[0].t -= dt) <= 0) game.erfolge.shift();
  if (game.shake) game.shake = Math.max(0, game.shake - dt);
  if (game.mode === 'riss') updateRift(dt); else updateWorld(dt);
}

// ---------- Zeichnen ----------
const FRAME = '#c9b48a';
function panel(x0, y0, W, H) {
  lx.fillStyle = 'rgba(18,14,30,0.92)'; lx.fillRect(x0, y0, W, H);
  lx.fillStyle = FRAME; lx.fillRect(x0, y0, W, 1); lx.fillRect(x0, y0 + H - 1, W, 1); lx.fillRect(x0, y0, 1, H); lx.fillRect(x0 + W - 1, y0, 1, H);
  lx.fillStyle = '#5a4a3a'; lx.fillRect(x0 + 2, y0 + 2, W - 4, 1);
}
function fill(s, vars) { return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k]) : s; }

function drawUi() {
  const d = game.dialog;
  if (game.mode === 'riss' && game.run) hud(lx, game.run, { level: t('ui.level'), kraft: t('ui.seelenkraft'), ebene: TIEF[game.art] ? t('ui.ebene').replace(' {n}', '') : '' }, rand);
  if (!d && game.near && game.mode === 'welt') {
    const o = game.near.obj, cam = game.cam, bx = Math.round(o.x + (o.type === 'person' ? 8 : 0) - cam.x), by = Math.round(o.y - (o.type === 'person' ? 34 : 30) - cam.y + Math.sin(game.time * 4) * 1.5);
    lx.fillStyle = '#1e1622'; lx.fillRect(bx - 6, by - 5, 13, 10); lx.fillStyle = '#efe6d4'; lx.fillRect(bx - 5, by - 4, 11, 8);
    lx.fillStyle = '#1e1622'; lx.fillRect(bx - 3, by, 2, 2); lx.fillRect(bx, by, 2, 2); lx.fillRect(bx + 3, by, 2, 2); lx.fillRect(bx - 1, by + 5, 3, 2);
  }
  if (game.erfolge?.length && !game.boss && !game.hint && !d) { // wartet auf Hinweise und Gespräche. Neuer Erfolg: Band oben in der Mitte
    const s = t('erfolg.' + game.erfolge[0].id), kopf = t('ui.erfolg_neu'), w = Math.max(measure(s), measure(kopf)) + 18, x0 = Math.round((LW - w) / 2), y0 = 6 + rand.y;
    panel(x0, y0, w, 29); text(lx, kopf, x0 + 9, y0 + 5, '#7cf0d8'); text(lx, s, x0 + 9, y0 + 16, '#f0d8a0');
  }
  if (game.hint && !d) {
    const s = fill(t(game.hint.key), game.hint.vars), lines = wrap(s, Math.min(LW - 60, 300));
    const w = Math.max(...lines.map(measure)) + 16, h = lines.length * 10 + 8, x0 = Math.round((LW - w) / 2), y0 = game.mode === 'riss' ? 8 : 12;
    panel(x0, y0, w, h);
    lines.forEach((l, i) => text(lx, l, x0 + 8, y0 + 5 + i * 10, '#efe6d4'));
  }
  if (!d) return;
  const W = Math.min(LW - 24, 420), H = 50, x0 = Math.round((LW - W) / 2), y0 = LH - H - 8;
  panel(x0, y0, W, H);
  let tx = x0 + 10;
  if (d.who?.frames) {
    const fr = d.who.frames[0][0];
    lx.fillStyle = '#2a2238'; lx.fillRect(x0 + 6, y0 + 6, 36, 38);
    lx.imageSmoothingEnabled = false;
    lx.drawImage(fr.cv, fr.ox - 8, fr.oy - 30, 16, 18, x0 + 8, y0 + 7, 32, 36);
    tx = x0 + 50;
  }
  wrap(d.lines[d.i], W - (tx - x0) - 12).slice(0, 4).forEach((l, i) => text(lx, l, tx, y0 + 6 + i * 10, '#efe6d4'));
  if (Math.floor(game.time * 2) % 2) { lx.fillStyle = '#7cf0d8'; lx.fillRect(x0 + W - 12, y0 + H - 9, 5, 2); lx.fillRect(x0 + W - 11, y0 + H - 7, 3, 1); }
}

/** Band in der Bildmitte: Name und Stufe des Bosses. */
function bossBanner(b) {
  const k = Math.min(1, (2.6 - b.t) / 0.25, b.t / 0.4), s = b.name, w = measure(s) * 2, y0 = 50, h = Math.round(34 * k); if (h < 2) return;
  lx.globalAlpha = 0.82 * k; lx.fillStyle = '#0b0812'; lx.fillRect(0, y0 + 17 - (h >> 1), LW, h); lx.globalAlpha = 1;
  lx.fillStyle = b.col; lx.fillRect(0, y0 + 17 - (h >> 1), LW, 1); lx.fillRect(0, y0 + 16 + (h >> 1), LW, 1);
  if (k < 0.9) return;
  const c = canvas(measure(s) + 2, 12); text(c.getContext('2d'), s, 0, 1, '#fff6e0', '#120c1c');
  lx.imageSmoothingEnabled = false; lx.drawImage(c, Math.round((LW - w) / 2), y0 + 2, c.width * 2, 24);
  const u = fill(t('ui.boss_stufe'), { n: b.stufe }); text(lx, u, Math.round((LW - measure(u)) / 2), y0 + 24, b.col);
}

function draw() {
  if (game.titel) return drawTitel(lx, game.time, LW, LH, player.frames);
  if (game.mode === 'riss' && game.run) {
    const run = game.run;
    dazwischen(run, Math.min(1, game.acc * TICK), () => { game.cam = drawScene(lx, game.riftScene, run.p, game.time, LW, LH, {
      beben: beben(game.dt || 0, game.time),
      debug, actors: actors(run, game.time, run.begleiter ? (kaja.frames ||= charFrames(kaja.aussehen)) : null), floor: floorFx(run, game.time, btn.zielt?.weit ? btn.zielt : null), drawPlayer: heroDrawer(run, heroFrames),
      fx: topFx(run, game.time), glows: glows(run),
    }); });
    if (game.boss) bossBanner(game.boss);
  } else {
    let sp = player;
    if (game.shake) sp = { ...player, x: player.x + Math.sin(game.time * 60) * 3 * game.shake };
    game.cam = drawScene(lx, getScene(game.map), player, game.time, LW, LH, { debug, camFor: sp, nebel: game.flags.kapitel2 ? 1 : 0 });
  }
  drawUi();
  if (game.fade) { lx.fillStyle = `rgba(0,0,0,${1 - Math.abs(game.fade.t - 0.25) / 0.25})`; lx.fillRect(0, 0, LW, LH); }
}

// ---------- Bedienelemente ----------
const actBtn = $('btn-act'), combat = $('combat'), charBtn = $('btn-char');
actBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); input.st.action = true; });
$('btn-hit').addEventListener('pointerdown', (e) => { e.preventDefault(); btn.hitT = PUFFER; btn.hitHeld = true; });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('btn-hit').addEventListener(ev, () => { btn.hitHeld = false; });
$('btn-dodge').addEventListener('pointerdown', (e) => { e.preventDefault(); btn.dodge = true; });
for (const [n, id] of VORRAT_KNOEPFE) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); btn[n] = true; });
const bannBtn = $('btn-bann');
bannBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.bannHeld = true; });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) bannBtn.addEventListener(ev, () => { btn.bannHeld = false; });
// Kristall-Knopf: kurz tippen zielt automatisch. Ziehen zeigt die Richtung, Loslassen löst aus, zurück auf den Knopf bricht ab.
const kBtns = [0, 1, 2].map((i) => {
  const b = $('btn-k' + i);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!game.hero.crystals[i]) return; try { b.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } btn.zielt = { i, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, weit: false, war: false }; });
  b.addEventListener('pointermove', (e) => { const z = btn.zielt; if (!z || z.id !== e.pointerId) return; z.x = e.clientX - z.x0; z.y = e.clientY - z.y0; z.weit = Math.hypot(z.x, z.y) > 26; z.war ||= z.weit; });
  b.addEventListener('pointerup', (e) => { const z = btn.zielt; if (!z || z.id !== e.pointerId) return; btn.zielt = null; if (z.war && !z.weit) return; btn.cast = z.i; btn.ziel = z.weit ? { x: z.x, y: z.y } : null; });
  b.addEventListener('pointercancel', () => { btn.zielt = null; });
  return b;
});
for (const b of combat.querySelectorAll('button')) {
  b.addEventListener('pointerdown', () => b.classList.add('druck'));
  for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, () => b.classList.remove('druck'));
}
$('btn-gear').addEventListener('click', () => { $('settings').hidden = false; syncSettings(); });
$('btn-pause').addEventListener('click', pausieren);
$('btn-weiter').addEventListener('click', weiter);
$('btn-pause-einst').addEventListener('click', () => { $('settings').hidden = false; syncSettings(); });
$('btn-close').addEventListener('click', () => { $('settings').hidden = true; });

// Zurück-Taste (truegames-core, docs/architektur.md, Kapitel 8.12): schließt zuerst Fenster. In einem Riss öffnet sie die
// Pause und sichert den Lauf; das nächste „Zurück“ verlässt das Spiel. In der Welt ist der Stapel leer, der Stand ist dort gesichert.
const nav = createNavigation({ home: '', links: null });
const pruefeZurueck = nav.watch($('pause'), { isOpen: () => game.mode === 'riss' && !!game.run && !game.run.zu && !game.pause, onBack: pausieren });
nav.watch($('service'), { isOpen: () => !$('service').hidden && !$('service-close').hidden, onBack: closeService });
nav.watch($('settings'), { isOpen: () => !$('settings').hidden, onBack: () => $('btn-close').click() });
for (const b of document.querySelectorAll('[data-crt]')) b.addEventListener('click', () => { settings.crt = b.dataset.crt; saveSettings(); syncSettings(); });
for (const k of ['musik', 'ton']) for (const b of document.querySelectorAll(`[data-${k}]`)) b.addEventListener('click', () => { settings[k] = b.dataset[k]; setzePegel(settings.musik, settings.ton); saveSettings(); syncSettings(); if (k === 'ton') spiele('kraut'); });
initKlang(); setzePegel(settings.musik, settings.ton);
for (const b of document.querySelectorAll('[data-sprache]')) b.addEventListener('click', async () => {
  if (b.dataset.sprache === lang) return;
  settings.sprache = b.dataset.sprache; saveSettings(); await persist(); location.reload(); // Der Stand im Riss bleibt erhalten
});
$('opt-fps').addEventListener('change', (e) => { settings.fps = e.target.checked; saveSettings(); });
for (const k of ['vibration', 'wackeln']) $('opt-' + k).addEventListener('change', (e) => { settings[k] = e.target.checked; saveSettings(); if (settings[k]) wucht(k === 'vibration' ? 'zerschlagen' : '', settings); });
$('opt-vibration').closest('label').hidden = !navigator.vibrate;
$('opt-diag').addEventListener('change', (e) => { setDiag(e.target.checked); if (e.target.checked) startInfo(); syncSettings(); });
$('btn-diag-copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(diagText()); $('diag-info').textContent = t('ui.diag_kopiert'); } catch { $('diag-info').textContent = t('ui.diag_fehler'); } });
for (const id of ['btn-diag-save', 'btn-band-save']) $(id).addEventListener('click', () => { diagExport(); });
// Nur in der Testfassung: Abkürzung zum Moorriss. Setzt Level 45, Kapitel 3 und Bannkristalle V.
$('test-row').hidden = !testfassung;
function testStand(k3) {
  if (!testfassung || game.mode !== 'welt') return false;
  const h = game.hero;
  Object.assign(game.flags, { prolog: false, tutorial: true, kapitel1: true, kapitel2: true, tamas: true, kapitel2_ende: true }, k3 ? { altfenn: true, kapitel3: true } : {});
  h.xp = Math.max(h.xp, W.xp[44]); h.seelenkraft = Math.max(h.seelenkraft || 0, W.xp[44]); h.level = Math.max(h.level, 45); h.bannkristalle5 = Math.max(bannVorrat(h, 5), 10);
  refreshHero(); h.hp = h.hpMax;
  game.dialog = null; $('settings').hidden = true;
  return true;
}
$('btn-test-moor').addEventListener('click', () => {
  if (!testStand(true)) return;
  game.map = 'graufenn';
  const r = getMap('graufenn').objects.find((o) => o.name === 'moorriss');
  player.x = r.x; player.y = r.y + 40; player.dir = 3;
  log('test', { was: 'moor' }); persist();
});
// Kapitel 3 ist fertig, das Finale beginnt bei Kaja auf dem Markt.
$('btn-test-finale').addEventListener('click', () => {
  if (!testStand(true)) return;
  Object.assign(game.flags, { rian: true, faehrmann: true, kapitel3_ende: true });
  game.hero.level = Math.max(game.hero.level, 55); game.hero.xp = Math.max(game.hero.xp, W.xp[54]); refreshHero(); game.hero.hp = game.hero.hpMax;
  game.map = 'hollerfurt'; player.x = kaja.x + 8; player.y = kaja.y + 30; player.dir = 3;
  log('test', { was: 'finale' }); persist();
});
// Kapitel 2 ist fertig, Kapitel 3 beginnt bei Ysolde im Gildenhaus.
$('btn-test-k3').addEventListener('click', () => {
  if (!testStand(false)) return;
  game.map = 'gildenhaus';
  const y = getMap('gildenhaus').objects.find((o) => o.name === 'ysolde');
  player.x = y.x + 8; player.y = y.y + 30; player.dir = 3;
  log('test', { was: 'kapitel3' }); persist();
});
for (const id of ['btn-diag-clear', 'btn-band-stop']) $(id).addEventListener('click', () => { setDiag(false); syncSettings(); });
/** Band oben, solange die Diagnose läuft (docs/diagnose.md 5.2). */
function syncDiagBand() {
  const on = diagOn();
  $('diag-band').hidden = !on;
  if (on) $('diag-band-text').textContent = t('ui.diag_band').replace('{run}', diagRun());
}
syncDiagBand();
// ?diag=1 in der Adresse: einmal nachfragen
if (/[?&]diag=1\b/.test(location.search)) {
  if (!diagOn()) { $('settings').hidden = false; $('diag-frage').hidden = false; }
  history.replaceState(null, '', location.pathname + location.hash); // sonst fragt jedes Neuladen wieder
}
$('btn-diag-ja').addEventListener('click', () => { $('diag-frage').hidden = true; setDiag(true); startInfo(); syncSettings(); });
$('btn-diag-nein').addEventListener('click', () => { $('diag-frage').hidden = true; });
$('btn-char').addEventListener('click', () => { if (game.mode === 'welt' && !game.dialog && !game.choice && !game.service && !game.fade) { game.talentHint = false; openService('charakter', game, api); } });
// Sicherung als Datei. Speichern und Öffnen über truegames-core/files (v0.8.0): im Browser als Download,
// in der TrueGames-App über window.TrueGames (Android-WebView lädt keine Blob-Links).
// Aus dem Fenster „Neuer Charakter“ sind die Einstellungen verdeckt: Meldungen dann als alert.
const sicherungInfo = (k) => { $('sicherung-info').textContent = t('sicherung.' + k); if ($('settings').hidden && k !== 'ok') alert(t('sicherung.' + k)); };
$('btn-sicherung-speichern').addEventListener('click', async () => {
  await persist();
  const s = sicherungErstellen(await load('world', 'stand'), await all('characters'));
  const r = await saveFile({ name: `seelenriss-sicherung-${s.datum.slice(0, 10)}.json`, mime: 'application/json', data: JSON.stringify(s) });
  log('sicherung', { aktion: 'speichern', ergebnis: r, charaktere: s.characters.length });
  if (r !== 'cancelled') sicherungInfo(({ saved: 'gespeichert', download: 'gespeichert', sent: 'uebergeben', too_large: 'gross' })[r] || 'fehler');
});
$('btn-sicherung-laden').addEventListener('click', async () => {
  const f = await openFile({ accept: 'application/json,.json', as: 'text' });
  if (!f) return;
  if (f.size > MAX_BYTES) return sicherungInfo('gross');
  let o = null;
  try { o = JSON.parse(f.data); } catch { return sicherungInfo('kaputt'); }
  const err = sicherungPruefen(o);
  if (err) return sicherungInfo(err);
  if (!confirm(t('ui.sicherung_frage'))) return;
  if (!await ersetzen([['world', 'stand', o.world], ...o.characters.map((h) => ['characters', h.id, h])])) return sicherungInfo('fehler_laden');
  log('sicherung', { aktion: 'laden', charaktere: o.characters.length });
  sicherungInfo('ok'); location.reload();
});
$('btn-wipe').addEventListener('click', async () => { if (confirm(t('ui.wipe_frage'))) { await wipe(); try { localStorage.removeItem('truegames.progress'); } catch { /* ohne Speicher */ } location.reload(); } });
function syncSettings() {
  for (const b of document.querySelectorAll('[data-sprache]')) b.setAttribute('aria-pressed', String(b.dataset.sprache === lang));
  for (const b of document.querySelectorAll('[data-crt]')) b.setAttribute('aria-pressed', String(b.dataset.crt === settings.crt));
  for (const k of ['musik', 'ton']) for (const b of document.querySelectorAll(`[data-${k}]`)) b.setAttribute('aria-pressed', String(b.dataset[k] === settings[k]));
  $('opt-vibration').checked = settings.vibration; $('opt-wackeln').checked = settings.wackeln;
  $('opt-fps').checked = settings.fps; $('opt-diag').checked = diagOn();
  $('diag-row').hidden = !diagOn();
  $('btn-diag-save').hidden = testfassung; $('sicherung-row').hidden = testfassung; $('btn-band-save').hidden = testfassung; // im Artifact gibt es keine Downloads
  $('diag-info').textContent = diagOn() ? t('ui.diag_info').replace('{n}', diagCount()).replace('{run}', diagRun()) + (diagState.sink ? ' ' + t('ui.diag_claude') : '') : '';
}
for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n).replace('{v}', VERSION);
initPixelFenster();
initServices();

const VORRAT_BILD = { 'btn-heilen': ['heilen', 'rot'], 'btn-trank': ['tee', 'gruen'], 'btn-seelenkristall': ['seelenkristall', 'rot'], 'btn-kraftkristall': ['kraftkristall', 'violett'] };
/** Zahl unten am Knopf: Kosten oder Vorrat. */
function knopfZahl(b, n) { const z = b.querySelector('.zahl'), s = n == null ? '' : String(n); if (z.textContent !== s) z.textContent = s; }
function syncButtons() {
  if (game.titel) { for (const b of [$('btn-gear'), charBtn, actBtn, combat]) if (!b.hidden) b.hidden = true; return; }
  const zuGear = game.mode === 'riss' && !!game.run || game.service === 'neu';
  const inRift = game.mode === 'riss' && game.run && !game.dialog && !game.choice;
  if (combat.hidden === !!inRift) combat.hidden = !inRift;
  const imRiss = game.mode === 'riss' && !!game.run;
  if ($('btn-gear').hidden !== zuGear) $('btn-gear').hidden = zuGear;
  if ($('btn-pause').hidden === imRiss) $('btn-pause').hidden = !imRiss;
  const showAct = !inRift && !game.choice && !game.service && !!(game.dialog || game.near);
  if (actBtn.hidden === showAct) actBtn.hidden = !showAct;
  const showChar = game.mode === 'welt' && !game.dialog && !game.choice && !game.service && !game.flags.prolog;
  if (charBtn.hidden === showChar) charBtn.hidden = !showChar;
  const dot = game.hero.level - 1 > game.hero.talente.length;
  if (charBtn.classList.contains('neu') !== dot) charBtn.classList.toggle('neu', dot);
  actBtn.textContent = game.dialog ? t('ui.next') : t('ui.talk');
  if (!inRift) return;
  const run = game.run, p = run.p;
  const canBann = run.mobs.some((m) => m.state === 'erschoepft' && Math.hypot(m.x - p.x, m.y - p.y) < 48 && kannBannen(game.hero, m));
  if (bannBtn.hidden === canBann) bannBtn.hidden = !canBann;
  const h = game.hero;
  const vorrat = (id, zahl, cd, arm = false) => {
    const b = $(id), weg = zahl == null;
    if (b.hidden !== weg) b.hidden = weg;
    if (weg) return;
    knopfZahl(b, zahl); b.classList.toggle('arm', arm);
    const [name, P] = VORRAT_BILD[id]; maleKnopf(b, { name, P: PALETTE[P], cd, zahl, kosten: id === 'btn-heilen', arm });
  };
  const hk = heilenKosten(run.w, h), S = W.seele;
  vorrat('btn-heilen', hk, p.cdHeilen / S.heilenTicks, h.seelenkraft < hk);
  vorrat('btn-trank', h.traenke || null, p.cdTrank / (TRANK.abklingen * TICK));
  vorrat('btn-seelenkristall', h.seelenkristalle || null, p.cdKristall / S.kristallTicks);
  vorrat('btn-kraftkristall', h.kraftkristalle || null, p.cdKristall / S.kristallTicks);
  maleKnopf($('btn-hit'), { name: klasse(h).waffe.art, P: PALETTE.gold, cd: 0, gross: true });
  maleKnopf($('btn-dodge'), { name: 'ausweichen', P: PALETTE.grau, cd: p.cdDodge / run.w.ausweichen });
  if (!bannBtn.hidden) maleKnopf(bannBtn, { name: 'bannen', P: PALETTE.tuerkis, cd: 0, gross: true });
  kBtns.forEach((b, i) => {
    const a = game.hero.crystals[i];
    const cd = a ? p.cds[i] / a.abklingen : 1;
    const k = a ? faehigkeitKosten(run.w, a) : null;
    knopfZahl(b, k); b.classList.toggle('arm', !!a && h.seelenkraft < k);
    maleKnopf(b, { name: a?.art || null, P: a ? ELEMENT_FARBE[a.element] : PALETTE.grau, cd: a ? cd : 0, zahl: k, kosten: true, arm: !!a && h.seelenkraft < k });
    const name = a ? `${t('art.' + a.art)} · ${t('el.' + a.element)}` : t('ui.kristall_leer');
    if (b.title !== name) { b.title = name; b.setAttribute('aria-label', name); }
  });
}

// ---------- Schleife ----------
let last = performance.now(), frames = 0, fpsT = 0, fps = 0, drawMs = 0;
/** Ein Fehler in einem Bild hält das Spiel nicht an. Jede Meldung steht einmal im Protokoll. */
const gemeldet = new Set();
function bildFehler(e) {
  const k = String(e?.message || e);
  if (gemeldet.has(k)) return;
  gemeldet.add(k); console.error(e); log('fehler', { bild: k, ort: String(e?.stack || '').split('\n')[1]?.trim() });
}
function frame(now) {
  requestAnimationFrame(frame);
  const raw = now - last;
  const dt = Math.min(0.05, raw / 1000); last = now;
  const t0 = performance.now();
  try {
    update(dt);
    draw();
    out.draw(low, settings.crt);
    syncButtons();
    pruefeZurueck();
  } catch (e) { bildFehler(e); }
  drawMs = drawMs * 0.95 + (performance.now() - t0) * 0.05;
  const fms = performance.now() - t0;
  perf.frames++; perf.ms += fms; if (raw >= 50) perf.slow++; perf.worst = Math.max(perf.worst, raw); perf.t += raw / 1000; // echte Zeit, nicht das begrenzte dt
  if (perf.t >= 10) {
    metric('perf.fps', Math.round(perf.frames / perf.t), '1/s');
    log('leistung', { fps: Math.round(perf.frames / perf.t), zeichnenMs: +(perf.ms / perf.frames).toFixed(1), langsam: perf.slow, schlimmsteMs: Math.round(perf.worst), modus: game.mode, karte: game.mode === 'riss' ? `${game.art}:${game.ebene}` : game.map, ...(game.mode === 'riss' && game.run ? { wesen: game.run.mobs.filter((m) => m.state !== 'weg').length, hp: game.hero.hp, seele: game.hero.soul } : {}) });
    Object.assign(perf, { frames: 0, slow: 0, worst: 0, t: 0, ms: 0 });
  }
  flushDiag();
  frames++; fpsT += raw / 1000;
  if (fpsT >= 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; $('fps').textContent = settings.fps ? `${fps} fps · ${out.kind} · ${LW}×${LH} → ${view.width}×${view.height}` : ''; }
}
requestAnimationFrame(frame);

// Nach dem Hintergrund zählt die verpasste Zeit nicht
document.addEventListener('visibilitychange', () => { last = performance.now(); game.acc = 0; });

// Für Tests im Browser
if (__TEST__) window.__sr = { creatureFrames, charFrames, heldLook, diagText, askGilde, beenden, pausieren, weiter, api, openDialog, tagesriss: () => tagesrissFrage(), openService: (n, o) => openService(n, game, api, o), game, player, settings, wuchtStand, getMap, btn, enterRift, persist, choose, get fps() { return fps; }, get drawMs() { return drawMs; } };

// Start ohne Netz
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  // Der Browser fragt sonst nur selten nach einer neuen Fassung. Sie gilt sofort, solange das Titelbild steht, sonst ab dem nächsten Start.
  const hatte = !!navigator.serviceWorker.controller; let geprueft = 0;
  navigator.serviceWorker.register('sw.js').then((r) => {
    const pruefe = () => { if (!document.hidden && Date.now() - geprueft > 60000) { geprueft = Date.now(); r.update().catch(() => {}); } };
    pruefe(); document.addEventListener('visibilitychange', pruefe);
  }).catch(() => { /* ohne Service Worker */ });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatte && game.titel && $('settings').hidden) location.reload(); });
}
