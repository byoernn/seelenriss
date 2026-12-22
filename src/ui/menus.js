// Menüs über dem Spielfeld: Titel, Charaktere, Anlegen, Stadt, Einstellungen, Info.
// Die Stadt ist im ersten spielbaren Stand ein Menü mit Gebäuden (Vorschlag in docs/README.md).

import CL from '../content/klassen.json' with { type: 'json' };
import B from '../content/bausteine.json' with { type: 'json' };
import R from '../content/risse.json' with { type: 'json' };
import { TICK_HZ } from '../sim/index.js';
import { abilityOf } from '../gen/ability.js';
import { resonanceOf } from '../gen/resonance.js';
import { hpMaxOf, ACTIVE } from '../sim/state.js';
import { weaponShare } from '../sim/player.js';
import { MAX_CHARS, CLASSES, MODES, LOOKS, checkName, rollPaths, createCharacter, settingsUnlocked } from '../game/character.js';
import { PATHS, learn, points, progress, dormantCount, canLearn } from '../game/talents.js';
import { ITEM_SLOTS, itemStats, forge, forgeCost, upgrade, upgradeCost, wear, salvage, MAX_UP } from '../game/equipment.js';
import { refine, refineCost, setSlot, canFuse, fuse, polish, polishCost, dissolve, dissolveValue, MAX_POLISH } from '../game/crystals.js';
import { charStats, soulMax, rest, bestiaryPercent, toChest, fromChest, COLLAPSE_SOUL } from '../game/run.js';
import { pendingScenes, seeScene, riftOpen, riftStarts, chapterOf, beat, RIFT_IDS, SCENES } from '../game/story.js';
import { LOOK } from '../render/looks.js';
import { EL_CSS } from '../render/iso.js';
import { t, setLang, getLang } from '../i18n/index.js';
import { h, btn } from './dom.js';

const GRADES = ['I', 'II', 'III', 'IV'];

// ---- Texte zu Kristallen und Gegenständen ----

export function crystalName(ess) {
  if (ess.core) return t('crystal.core', { boss: t('boss.' + ess.core) });
  const ab = abilityOf(ess);
  return t('crystal.name', { el: t('elc.' + ess.el), kind: t('kind.' + ab.kind) });
}

/** Karte eines Essenzkristalls mit Knöpfen [[Text, Funktion, gesperrt?], …]. */
export function crystalCard(ess, buttons = [], title = null) {
  const ab = abilityOf(ess);
  const extra = [];
  if (ess.polish) extra.push(t('crystal.polish', { n: ess.polish }));
  if (ess.fused) extra.push(t('crystal.fused', { n: ess.fused }));
  return h('div', { class: 'card', vars: { '--c': EL_CSS[ess.el] } },
    h('b', { text: title || crystalName(ess) }),
    h('div', { class: 'mods', text: ess.traits.map((x) => t('trait.' + x)).join(', ') }),
    h('div', { text: t('crystal.stats', { dmg: ab.dmg, cd: (ab.cd / TICK_HZ).toFixed(1) }) }),
    h('div', { text: t('pas.' + ab.passive.type, { v: ab.passive.value }) }),
    h('div', { class: 'meta', text: t('crystal.from', { form: t('form.' + ess.form), husk: t('husk.' + ess.husk), rank: ess.rank, rarity: t('rarity.' + ess.rarity) }) }),
    h('div', { class: 'meta', text: [t('crystal.weight', { a: ab.weight.active, p: ab.weight.passive }), ...extra].join(' · ') }),
    h('div', { class: 'row' }, buttons.map(([label, fn, off]) => btn(label, fn, 'btn small', !!off))),
  );
}

export function statLine(k, v) {
  return t('stat.' + k, { v });
}

function itemName(it) {
  const base = t('slot.' + it.slot.replace(/\d$/, ''));
  return (it.up ? `${base} +${it.up}` : base) + ` (${t('town.level', { n: it.level })})`;
}

function itemCard(it, buttons = []) {
  const st = itemStats(it);
  return h('div', { class: 'card item r-' + it.rarity },
    h('b', { text: itemName(it) }),
    h('div', { class: 'meta', text: t('itemRarity.' + it.rarity) }),
    Object.entries(st).map(([k, v]) => h('div', { text: statLine(k, v) })),
    it.effect ? h('div', { class: 'mods', text: t('effect.' + it.effect) }) : null,
    h('div', { class: 'row' }, buttons.map(([label, fn, off]) => btn(label, fn, 'btn small', !!off))),
  );
}

function costText(c) {
  const parts = [];
  if (c.raw) parts.push(t('cost.raw', { n: c.raw }));
  if (c.material) parts.push(t('cost.material', { n: c.material }));
  if (c.gold) parts.push(t('cost.gold', { n: c.gold }));
  return parts.join(', ');
}

/**
 * Kristall-Satz: 3 aktive Plätze und 2 Fassungen.
 * @param {number} open Anzahl nutzbarer Plätze (3 + freie Fassungen)
 * @param onSet (slot, id|null)
 */
export function crystalSet(slots, box, open, onSet, biome = 'gilde') {
  const set = h('div', { class: 'cards' });
  slots.forEach((ess, i) => {
    const label = i < ACTIVE ? t('slot.active', { n: i + 1 }) : t('slot.setting', { n: i - ACTIVE + 1 });
    if (i >= open) set.append(h('div', { class: 'card emptyslot locked', text: `${label}: ${t(i === 3 ? 'slot.lock1' : 'slot.lock2')}` }));
    else if (!ess) set.append(h('div', { class: 'card emptyslot', text: `${label}: ${t('town.empty')}` }));
    else set.append(crystalCard(ess, [[t('town.remove'), () => onSet(i, null)]], `${label}: ${crystalName(ess)}`));
  });
  const res = resonanceOf(slots, biome);
  const resList = res.list.length
    ? res.list.map((r) => h('span', { class: 'chip', text: t('res.' + r.id, { el: r.el ? t('el.' + r.el) : '', form: r.form ? t('form.' + r.form) : '' }) }))
    : [h('span', { class: 'hint', text: t('res.none') })];
  const head = [
    h('h2', { text: t('town.set') }), h('p', { class: 'hint', text: t('town.setHint') }), set,
    h('div', { class: 'chips' }, h('b', { text: t('res.title') + ': ' }), resList),
  ];
  if (box === null) return head;
  const list = h('div', { class: 'cards' });
  if (!box.length) list.append(h('p', { class: 'hint', text: t('town.noBox') }));
  for (const ess of box) {
    const b = [];
    for (let i = 0; i < open; i++) b.push([t('town.putIn', { n: i < ACTIVE ? i + 1 : 'F' + (i - ACTIVE + 1) }), () => onSet(i, ess.id)]);
    list.append(crystalCard(ess, b));
  }
  return [...head, h('h2', { text: t('town.box') }), list];
}

// ---- Bildschirme ----

/**
 * @param ctx { world, chars, current(), select(ch), save(ch?), deleteChar(ch), startRun(rift, layer), storageOk,
 *              exportBackup(), importBackup(text), startStress(), hasRun(id) }
 */
export function createMenus(ctx) {
  const root = document.getElementById('menu');
  const body = document.getElementById('menu-body');
  let tab = 'gilde';
  let fuseFrom = null;
  let createState = null;

  function show(...kids) {
    body.replaceChildren(...kids.flat(Infinity).filter(Boolean));
    root.hidden = false;
  }
  function hide() { root.hidden = true; }

  function header(title, sub, back) {
    return h('header', {},
      h('div', {}, h('h1', { text: title }), sub ? h('p', { class: 'sub', text: sub }) : null),
      back ? btn(t('menu.back'), back) : null);
  }

  // Titel
  function title() {
    tab = 'gilde';
    const last = ctx.chars.find((c) => c.id === ctx.lastId());
    show(
      h('div', { class: 'title' },
        h('h1', { class: 'logo', text: 'Seelenriss' }),
        h('p', { class: 'sub', text: t('title.tagline') }),
        h('div', { class: 'col' },
          last ? btn(t('title.continue', { name: last.name }), () => ctx.select(last), 'primary') : null,
          btn(t('title.characters'), characters, last ? 'btn' : 'primary'),
          btn(t('title.settings'), settings),
          btn(t('title.info'), info),
          // Nur in der Testfassung: Charakter direkt vor dem Waldriss.
          __TEST__ && ctx.chars.length < MAX_CHARS ? btn(t('test.forestChar'), async () => {
            const { createTestChar } = await import('../game/testchar.js');
            const ch = createTestChar(ctx.world);
            await ctx.addChar(ch);
            ctx.select(ch);
          }) : null),
        ctx.storageOk ? null : h('p', { class: 'warn', text: t('save.unavailable') }),
        h('p', { class: 'hint', text: t('info.ageShort') }),
        h('footer', {}, h('a', { href: '#stress', text: t('probe.stress') }), h('span', { class: 'hint', text: __TEST__ ? 'M4 · Test' : 'v1' }))));
  }

  // Charaktere
  function characters() {
    const list = h('div', { class: 'cards' });
    for (const c of ctx.chars) {
      list.append(h('div', { class: 'card char' + (c.mode === 'hardcore' ? ' hc' : '') },
        h('b', { text: c.name + (c.mode === 'hardcore' ? ' ✦' : '') }),
        h('div', { text: `${t('class.' + c.cls)} · ${t('town.level', { n: c.level })}` }),
        h('div', { class: 'meta', text: `${t('mode.' + c.mode)} · ${t('chapter.' + chapterOf(c))}${ctx.hasRun(c.id) ? ' · ' + t('chars.inRun') : ''}` }),
        h('div', { class: 'row' },
          btn(t('chars.play'), () => ctx.select(c), 'btn small primary'),
          btn(t('chars.delete'), () => confirmDelete(c), 'btn small'))));
    }
    if (!ctx.chars.length) list.append(h('p', { class: 'hint', text: t('chars.none') }));
    const mem = ctx.world.memorial;
    show(
      header(t('title.characters'), t('chars.count', { n: ctx.chars.length, max: MAX_CHARS }), title),
      h('div', { class: 'actions' }, btn(t('chars.new'), () => create(), 'primary', ctx.chars.length >= MAX_CHARS)),
      list,
      h('h2', { text: t('memorial.title') }),
      mem.length
        ? h('div', { class: 'cards' }, mem.slice().reverse().map((m) => h('div', { class: 'card memorial' },
          h('b', { text: m.name + (m.mode === 'hardcore' ? ' ✦' : '') }),
          h('div', { text: `${t('class.' + m.cls)} · ${t('town.level', { n: m.level })}` }),
          h('div', { class: 'meta', text: t('memorial.line', { n: m.deepest, cause: t('cause.' + m.cause) }) }))))
        : h('p', { class: 'hint', text: t('memorial.none') }));
  }

  function confirmDelete(c) {
    show(
      header(t('chars.deleteTitle', { name: c.name }), null, characters),
      h('p', { text: t('chars.deleteText') }),
      h('div', { class: 'actions' },
        btn(t('chars.deleteYes'), async () => { await ctx.deleteChar(c); characters(); }, 'btn danger'),
        btn(t('menu.back'), characters)));
  }

  // Charakter anlegen
  function create() {
    if (!createState) {
      const seed = (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0;
      createState = { cls: 'klingenwacht', mode: 'normal', look: { body: 0, skin: 1, hair: 0, cloak: 0 }, name: '', seed, rerolled: false };
      createState.paths = rollPaths(createState.cls, seed);
    }
    const S = createState;
    const err = S.name ? checkName(S.name) : null;
    const pick = (items, cur, fn) => h('div', { class: 'seg' }, items.map(([v, label]) => btn(label, () => { fn(v); create(); }, 'btn small' + (v === cur ? ' on' : ''))));
    const swatches = (key, colors) => h('div', { class: 'swatches' }, colors.map((c, i) =>
      h('button', { class: 'sw' + (S.look[key] === i ? ' on' : ''), vars: { '--c': c }, 'aria-label': t('look.' + key) + ' ' + (i + 1), onclick: () => { S.look[key] = i; create(); } })));
    const name = h('input', { type: 'text', maxlength: '16', value: S.name, placeholder: t('create.namePh'), autocomplete: 'off', spellcheck: 'false' });
    name.addEventListener('input', () => {
      S.name = name.value;
      const e = S.name ? checkName(S.name) : 'length';
      nameErr.textContent = S.name && e ? t('name.' + e) : '';
      okBtn.disabled = !!e;
    });
    const nameErr = h('div', { class: 'err', text: err ? t('name.' + err) : '' });
    const okBtn = btn(t('create.ok'), async () => {
      if (checkName(S.name)) return;
      const ch = createCharacter(ctx.world, { name: S.name, cls: S.cls, mode: S.mode, look: { ...S.look }, paths: S.paths, seed: S.seed });
      createState = null;
      await ctx.addChar(ch);
      ctx.select(ch);
    }, 'primary', !S.name || !!err);
    show(
      header(t('create.title'), null, () => { createState = null; characters(); }),
      h('h2', { text: t('create.class') }),
      pick(CLASSES.map((c) => [c, t('class.' + c)]), S.cls, (v) => { S.cls = v; S.paths = rollPaths(v, S.seed); S.rerolled = false; }),
      h('p', { class: 'hint', text: t('classInfo.' + S.cls) }),
      h('h2', { text: t('create.mode') }),
      pick(MODES.map((m) => [m, t('mode.' + m)]), S.mode, (v) => { S.mode = v; }),
      h('p', { class: 'hint', text: t('modeInfo.' + S.mode) }),
      h('h2', { text: t('create.look') }),
      h('div', { class: 'looks' },
        h('label', { text: t('look.body') }), pick([...Array(LOOKS.body).keys()].map((i) => [i, String(i + 1)]), S.look.body, (v) => { S.look.body = v; }),
        h('label', { text: t('look.skin') }), swatches('skin', LOOK.skin),
        h('label', { text: t('look.hair') }), swatches('hair', LOOK.hair),
        h('label', { text: t('look.cloak') }), swatches('cloak', LOOK.cloak)),
      h('h2', { text: t('create.name') }), name, nameErr,
      h('h2', { text: t('create.paths') }),
      h('div', { class: 'chips' }, S.paths.map((p) => h('span', { class: 'chip', text: t('path.' + p) }))),
      h('p', { class: 'hint', text: t('create.pathsHint') }),
      h('div', { class: 'actions' },
        btn(t('create.reroll'), () => { S.paths = rollPaths(S.cls, (S.seed ^ 0x9e3779b9) >>> 0); S.rerolled = true; create(); }, 'btn', S.rerolled),
        okBtn));
  }

  // Stadt
  const TABS = ['gilde', 'charakter', 'schleiferei', 'schmiede', 'herberge', 'archiv'];
  function town() {
    const ch = ctx.current();
    if (!ch) return title();
    const pend = pendingScenes(ch);
    if (pend.length) return scene(ch, pend[0]);
    const sm = soulMax(ch);
    const head = h('header', {},
      h('div', {}, h('h1', { text: t('town.title') }),
        h('p', { class: 'sub', text: `${ch.name}${ch.mode === 'hardcore' ? ' ✦' : ''} · ${t('class.' + ch.cls)} · ${t('town.level', { n: ch.level })}` })),
      h('div', { class: 'stats' },
        h('div', { text: t('town.xp', { xp: ch.xp, need: CL.xp[ch.level] }) }),
        h('div', { text: t('town.soul', { v: ch.soul, max: sm }) }),
        h('div', { text: t('town.gold', { n: ch.gold }) }),
        h('div', { text: t('town.raw', { n: ch.raw }) }),
        h('div', { text: t('town.material', { n: ch.material }) }),
        h('div', { text: t('town.bind', { n: bindText(ch.bindCrystals) }) })));
    const tabs = h('nav', { class: 'tabs' }, TABS.map((x) => btn(t('tab.' + x), () => { tab = x; fuseFrom = null; town(); }, 'tab' + (x === tab ? ' on' : ''))));
    const warn = ch.soul <= COLLAPSE_SOUL ? h('div', { class: 'warn', text: t('town.soulLow') }) : null;
    const content = ({ gilde, charakter, schleiferei, schmiede, herberge, archiv })[tab](ch);
    show(head, tabs, warn, content,
      h('footer', {}, btn(t('town.switch'), characters, 'link'), btn(t('title.settings'), settings, 'link')));
  }

  const changed = (ch) => { ctx.save(ch); town(); };

  /** Story-Szene: Sprecher und Text, Zeile für Zeile. Weiter markiert sie als gesehen. */
  function scene(ch, sc, line = 0) {
    const shown = sc.lines.slice(0, line + 1).map((who, i) => h('div', { class: 'card say' + (i === line ? ' now' : '') },
      h('b', { text: t('npc.name.' + who) }),
      h('p', { text: t(`scene.${sc.id}.${i + 1}`, { name: ch.name }) })));
    const last = line >= sc.lines.length - 1;
    const next = btn(last ? t('scene.done') : t('scene.next'), async () => {
      if (!last) return scene(ch, sc, line + 1);
      const got = seeScene(ch, ctx.world, sc.id);
      await ctx.save(ch);
      if (got.anchor || got.memory) {
        const msg = [got.anchor ? t('scene.anchor.' + got.anchor) : null, got.memory ? t('scene.memory') : null].filter(Boolean).join(' ');
        return show(header(t(`scene.${sc.id}.title`), t('chapter.' + chapterOf(ch))), h('p', { class: 'reward', text: msg }),
          h('div', { class: 'actions' }, btn(t('scene.done'), town, 'primary')));
      }
      town();
    }, 'primary');
    show(header(t(`scene.${sc.id}.title`), t('chapter.' + chapterOf(ch))), h('div', { class: 'scene' }, shown),
      h('div', { class: 'actions' }, next));
  }

  function gilde(ch) {
    const out = [h('p', { class: 'hint', text: t('npc.guild') }), h('p', { class: 'sub', text: t('chapter.' + chapterOf(ch)) })];
    if (!ch.story.tutorial) {
      out.push(h('p', { text: t('story.prolog') }), h('div', { class: 'actions' }, btn(t('town.enterTutorial'), () => ctx.startRun('tutorial', 1), 'primary')));
      return out;
    }
    for (const rift of RIFT_IDS) {
      const D = R[rift];
      out.push(h('h2', { text: t('rift.' + rift) }), h('p', { class: 'hint', text: t('rift.' + rift + 'Info') }));
      if (!riftOpen(ch, rift)) {
        out.push(h('p', { class: 'warn', text: t('rift.' + rift + 'Locked') }));
        continue;
      }
      out.push(h('div', { class: 'actions' }, riftStarts(ch, rift).map((l) =>
        btn(l === 1 ? t('town.enter.' + rift) : t('town.enterFrom', { n: l }), () => ctx.startRun(rift, l), 'primary'))));
      out.push(h('p', { class: 'hint', text: t('town.deepest', { n: ch.deepest[rift] || 0, max: D.layers }) }));
      const bosses = D.bossLayers.map((l) => h('span', { class: 'chip' + (beat(ch, rift, l) ? ' on' : ''), text: `${l}: ${beat(ch, rift, l) ? t('boss.' + D.bosses[l].id) : '???'}` }));
      out.push(h('div', { class: 'chips' }, h('b', { text: t('town.bosses') + ': ' }), bosses));
    }
    const seen = SCENES.filter((x) => ch.story.scenes.includes(x.id) && x.id !== 'prolog');
    out.push(h('div', { class: 'actions' }, btn(t('town.replayTutorial'), () => ctx.startRun('tutorial', 1)),
      seen.length ? btn(t('town.story'), () => storyLog(ch)) : null));
    return out;
  }

  /** Bisherige Szenen zum Nachlesen. */
  function storyLog(ch) {
    const list = SCENES.filter((x) => ch.story.scenes.includes(x.id));
    show(header(t('town.story'), t('chapter.' + chapterOf(ch)), town),
      list.map((sc) => [h('h2', { text: t(`scene.${sc.id}.title`) }),
        sc.lines.map((who, i) => h('div', { class: 'card say' }, h('b', { text: t('npc.name.' + who) }), h('p', { text: t(`scene.${sc.id}.${i + 1}`, { name: ch.name }) })))]));
  }

  function charakter(ch) {
    const st = charStats(ch);
    const W = CL.weapons[CL[ch.cls].weapon];
    const wdmg = Math.trunc(((W.dmg + W.dmgPerLevel * (ch.level - 1) + (st.wpn || 0)) * (100 + (st.power || 0))) / 100);
    const free = points(ch) - Math.min(points(ch), ch.talents.length);
    const dorm = dormantCount(ch);
    const pathCols = ch.paths.map((p) => {
      const n = progress(ch, p);
      const steps = PATHS[p].map((opts, i) => {
        const learned = ch.talents.find((x) => x.path === p && x.step === i);
        const active = learned && ch.talents.indexOf(learned) < points(ch);
        const txt = opts.map((o) => Object.entries(o).map(([k, v]) => statLine(k, v)).join(', '));
        let label;
        if (learned) label = txt[learned.choice] + (active ? '' : ' · ' + t('talent.dormant'));
        else label = txt.join(` ${t('talent.or')} `);
        return h('li', { class: learned ? (active ? 'on' : 'dorm') : '' }, h('span', { text: label }));
      });
      const next = PATHS[p][n];
      const buttons = canLearn(ch, p) && next
        ? next.map((o, ci) => btn(next.length > 1 ? t('talent.learnOpt', { n: ci + 1 }) : t('talent.learn'), () => { learn(ch, p, ci); changed(ch); }, 'btn small'))
        : [];
      return h('div', { class: 'card path' }, h('b', { text: `${t('path.' + p)} ${n}/10` }), h('p', { class: 'hint', text: t('pathInfo.' + p) }), h('ol', {}, steps), h('div', { class: 'row' }, buttons));
    });
    return [
      h('h2', { text: t('char.values') }),
      h('div', { class: 'stats wide' },
        h('div', { text: t('char.hp', { v: hpMaxOf(ch.cls, ch.level, st) }) }),
        h('div', { text: t('char.weapon', { w: t('weapon.' + CL[ch.cls].weapon), v: wdmg }) }),
        h('div', { text: t('char.speed', { v: CL[ch.cls].speed + Math.trunc((CL[ch.cls].speed * (st.speed || 0)) / 100) }) }),
        h('div', { text: t('char.share', { a: weaponShare(ch.level, ch.level), b: weaponShare(ch.level, ch.level - 8) }) }),
        Object.entries(st).filter(([k]) => k !== 'hp' && k !== 'wpn').map(([k, v]) => h('div', { text: statLine(k, v) }))),
      h('h2', { text: t('char.talents') }),
      h('p', { class: 'hint', text: t('talent.points', { n: free }) + (dorm ? ' ' + t('talent.dormantInfo', { n: dorm }) : '') }),
      h('div', { class: 'cards' }, pathCols),
      h('h2', { text: t('char.anchor') }),
      h('p', { text: ch.anchor ? t('anchor.have') : t('anchor.none') }),
    ];
  }

  function schleiferei(ch) {
    const open = ACTIVE + settingsUnlocked(ch);
    const refineRow = GRADES.map((g, i) => {
      const c = refineCost(i + 1);
      return btn(t('refine.btn', { g, cost: costText(c) }), () => { refine(ch, i + 1); changed(ch); }, 'btn', ch.raw < c.raw || ch.gold < c.gold);
    });
    const set = crystalSet(ch.slots, null, open, (slot, id) => { setSlot(ch, slot, id); changed(ch); });
    // Kasten mit Schleifen, Verschmelzen, Auflösen
    const list = h('div', { class: 'cards' });
    if (!ch.box.length) list.append(h('p', { class: 'hint', text: t('town.noBox') }));
    const from = fuseFrom ? ch.box.find((e) => e.id === fuseFrom) : null;
    for (const ess of ch.box) {
      const b = [];
      for (let i = 0; i < open; i++) b.push([t('town.putIn', { n: i < ACTIVE ? i + 1 : 'F' + (i - ACTIVE + 1) }), () => { setSlot(ch, i, ess.id); changed(ch); }]);
      const pc = polishCost(ess);
      if ((ess.polish || 0) < MAX_POLISH) b.push([t('polish.btn', { cost: costText(pc) }), () => { polish(ch, ess.id); changed(ch); }, ch.raw < pc.raw || ch.gold < pc.gold]);
      if (!ess.core) b.push([t('dissolve.btn', { n: dissolveValue(ess) }), () => { dissolve(ch, ess.id); changed(ch); }]);
      if (!from && !ess.core) b.push([t('fuse.pick'), () => { fuseFrom = ess.id; town(); }]);
      if (from && from.id === ess.id) b.push([t('fuse.cancel'), () => { fuseFrom = null; town(); }]);
      if (from && canFuse(from, ess)) {
        for (const tr of [...new Set([...from.traits, ...ess.traits])]) {
          b.push([t('fuse.with', { trait: t('trait.' + tr) }), () => { fuse(ch, from.id, ess.id, tr); fuseFrom = null; changed(ch); }]);
        }
      }
      const card = crystalCard(ess, b);
      if (from && from.id === ess.id) card.classList.add('sel');
      list.append(card);
    }
    return [
      h('p', { class: 'hint', text: t('npc.grinder') }),
      h('h2', { text: t('refine.title') }),
      h('p', { class: 'hint', text: t('refine.help', { a: R.bindGrades[0], b: R.bindGrades[1], c: R.bindGrades[2], d: R.bindGrades[3] }) }),
      h('div', { class: 'actions' }, refineRow),
      set,
      h('h2', { text: t('town.box') }),
      from ? h('p', { class: 'warn', text: t('fuse.hint', { name: crystalName(from) }) }) : h('p', { class: 'hint', text: t('box.help') }),
      list,
    ];
  }

  function schmiede(ch) {
    const fc = forgeCost(ch);
    const can = ch.material >= fc.material && ch.gold >= fc.gold;
    const forgeRow = ['weapon', 'head', 'body', 'hands', 'feet', 'amulet', 'ring'].map((s) =>
      btn(t('slot.' + s), () => { forge(ch, s === 'ring' ? 'ring1' : s); changed(ch); }, 'btn small', !can));
    const worn = h('div', { class: 'cards' }, ITEM_SLOTS.map((slot) => {
      const it = ch.equip[slot];
      if (!it) return h('div', { class: 'card emptyslot', text: `${t('slot.' + slot.replace(/\d$/, ''))}: ${t('town.empty')}` });
      const uc = upgradeCost(ch, it);
      return itemCard(it, [
        [t('smith.unequip'), () => { wear(ch, slot, null); changed(ch); }],
        it.up < MAX_UP ? [t('smith.upgrade', { cost: costText(uc) }), () => { upgrade(ch, it); changed(ch); }, ch.material < uc.material || ch.gold < uc.gold] : null,
      ].filter(Boolean));
    }));
    const bag = h('div', { class: 'cards' });
    if (!ch.items.length) bag.append(h('p', { class: 'hint', text: t('smith.noItems') }));
    for (const it of ch.items) {
      const slot = it.slot.startsWith('ring') ? (ch.equip.ring1 ? 'ring2' : 'ring1') : it.slot;
      bag.append(itemCard(it, [
        [t('smith.equip'), () => { wear(ch, slot, it.id); changed(ch); }, it.slot === 'weapon' && it.weapon !== CL[ch.cls].weapon],
        [t('smith.salvage'), () => { salvage(ch, it.id); changed(ch); }],
      ]));
    }
    return [
      h('p', { class: 'hint', text: t('npc.smith') }),
      h('h2', { text: t('smith.forge') }),
      h('p', { class: 'hint', text: t('smith.forgeHelp', { cost: costText(fc) }) }),
      h('div', { class: 'actions' }, forgeRow),
      h('h2', { text: t('smith.worn') }), worn,
      h('h2', { text: t('smith.bag') }), bag,
    ];
  }

  function herberge(ch) {
    const sm = soulMax(ch);
    const chest = ctx.world.chests[ch.mode];
    const cl = h('div', { class: 'cards' });
    chest.items.forEach((it, i) => cl.append(itemCard(it, [[t('chest.take'), () => { fromChest(ch, ctx.world, 'item', i); changed(ch); }]])));
    chest.crystals.forEach((c, i) => cl.append(crystalCard(c, [[t('chest.take'), () => { fromChest(ch, ctx.world, 'crystal', i); changed(ch); }]])));
    if (!chest.items.length && !chest.crystals.length) cl.append(h('p', { class: 'hint', text: t('chest.empty') }));
    const own = h('div', { class: 'cards' });
    ch.items.forEach((it) => own.append(itemCard(it, [[t('chest.put'), () => { toChest(ch, ctx.world, 'item', it.id); changed(ch); }]])));
    ch.box.forEach((c) => own.append(crystalCard(c, [[t('chest.put'), () => { toChest(ch, ctx.world, 'crystal', c.id); changed(ch); }]])));
    if (!ch.items.length && !ch.box.length) own.append(h('p', { class: 'hint', text: t('chest.nothing') }));
    return [
      h('p', { class: 'hint', text: t('npc.inn') }),
      h('div', { class: 'actions' }, btn(t('town.rest'), () => { rest(ch); changed(ch); }, 'primary', ch.soul >= sm)),
      h('p', { class: 'hint', text: t('inn.restHelp') }),
      h('h2', { text: t('chest.title', { mode: t('mode.' + ch.mode) }) }),
      h('p', { class: 'hint', text: t('chest.help') }),
      h('p', {}, t('chest.anchors', { n: chest.anchors }), ' ',
        chest.anchors > 0 && !ch.anchor ? btn(t('chest.takeAnchor'), () => { fromChest(ch, ctx.world, 'anchor'); changed(ch); }, 'btn small') : null),
      cl,
      h('h2', { text: t('chest.own') }), own,
      h('div', { class: 'actions' }, btn(t('town.switch'), characters)),
    ];
  }

  function archiv(ch) {
    const W = ctx.world.bestiary;
    const mem = ch.story.memories.map((m) => h('div', { class: 'card say' }, h('b', { text: t('memory.' + m + '.title') }), h('p', { text: t('memory.' + m + '.text') })));
    const groups = [
      ['form', Object.keys(B.forms)], ['el', Object.keys(B.elements)], ['trait', B.traits], ['husk', Object.keys(B.husks)],
    ];
    return [
      h('p', { class: 'hint', text: t('npc.archive') }),
      h('h2', { text: t('memory.title') }),
      mem.length ? mem : h('p', { class: 'hint', text: t('memory.none') }),
      h('h2', { text: t('bestiary.title', { p: bestiaryPercent(ctx.world) }) }),
      h('p', { class: 'hint', text: t('bestiary.help') }),
      groups.map(([k, list]) => [
        h('h2', { class: 'small', text: t('bestiary.' + k) }),
        h('div', { class: 'cards tight' }, list.map((x) => {
          const seen = W.seen[k][x];
          const known = W.known[k][x];
          return h('div', { class: 'card best' + (known ? ' known' : seen ? ' seen' : '') },
            h('b', { text: seen ? t(k + '.' + x) : '???' }),
            h('div', { class: 'meta', text: known ? t('lore.' + k + '.' + x) : seen ? t('bestiary.notBound') : t('bestiary.unknown') }));
        })),
      ]),
    ];
  }

  function bindText(bc) {
    const parts = bc.map((n, i) => (n ? `${GRADES[i]}×${n}` : null)).filter(Boolean);
    return parts.length ? parts.join(' ') : '0';
  }

  // Einstellungen
  function settings() {
    const back = ctx.current() ? town : title;
    show(
      header(t('title.settings'), null, back),
      h('h2', { text: t('settings.lang') }),
      h('div', { class: 'seg' }, [['de', 'Deutsch'], ['en', 'English']].map(([l, label]) =>
        btn(label, () => { setLang(l); settings(); }, 'btn' + (getLang() === l ? ' on' : '')))),
      h('h2', { text: t('settings.vibrate') }),
      h('div', { class: 'seg' }, [[true, t('settings.on')], [false, t('settings.off')]].map(([v, label]) =>
        btn(label, () => { ctx.settings.vibrate = v; ctx.saveSettings(); settings(); }, 'btn' + (ctx.settings.vibrate === v ? ' on' : '')))),
      h('p', { class: 'hint', text: t('settings.more') }));
  }

  // Info
  function info() {
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
    const msg = h('p', { class: 'hint' });
    file.addEventListener('change', async () => {
      const f = file.files[0];
      if (!f) return;
      try {
        await ctx.importBackup(await f.text());
        msg.textContent = t('backup.imported');
      } catch (e) {
        msg.textContent = t('backup.error', { e: t('backup.err.' + (e.message === 'checksum' ? 'checksum' : 'format')) });
      }
    });
    show(
      header(t('title.info'), null, ctx.current() ? town : title),
      h('h2', { text: t('info.ageTitle') }), h('p', { text: t('info.age') }),
      h('h2', { text: t('info.privacyTitle') }), h('p', { text: t('info.privacy') }),
      h('h2', { text: t('info.backupTitle') }), h('p', { class: 'hint', text: t('info.backup') }),
      h('div', { class: 'actions' },
        btn(t('backup.export'), async () => {
          try {
            const text = await ctx.exportBackup();
            const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
            const a = h('a', { href: url, download: 'seelenriss-sicherung.json' });
            document.body.append(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
            msg.textContent = t('backup.exported');
          } catch { msg.textContent = t('backup.error', { e: '' }); }
        }, 'btn', !ctx.storageOk),
        btn(t('backup.import'), () => file.click(), 'btn', !ctx.storageOk), file),
      msg,
      h('h2', { text: t('info.licenseTitle') }), h('p', { class: 'hint', text: t('info.license') }));
  }

  return { title, characters, create, town, settings, info, hide, crystalSet };
}
