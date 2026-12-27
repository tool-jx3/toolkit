/**
 * 產生「鏡牢攻略查詢」的資料：把遊戲資料、使用者的繁中譯文與事件結果合成 `src/tools/limbus-mirror/data/*.json`。
 * 遊戲更新後重跑一次；缺譯名、翻不出來的句子、對不上的數字都會列在最後，補在 manual.mjs。
 *
 *   node scripts/limbus-mirror/build.mjs <放來源的資料夾>
 *
 * 資料夾裡要先 clone 好（--depth 1）：
 * - tw/、raw/：tool-jx3/limbus-translate 的 tw、raw 分支（譯文與韓文、英文原文）
 * - maalc-resource/：EnderWolf50/maalc-resource（飾品、合成、卡包樓層、事件失敗的結果）
 * - limbus_data/：monthofjune/limbus_data（價格、卡包的頭目與事件池）
 * - limbus-vault/：xmilex-git/limbus-vault（事件選項的結果）
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromClient, SIN_KO, translate } from './effects.mjs';
import { GRACE_LINES } from './graces.mjs';
import * as manual from './manual.mjs';

const from = process.argv[2];
if (!from) throw new Error('要給放來源的資料夾');
const OUT = fileURLToPath(new URL('../../src/tools/limbus-mirror/data/', import.meta.url));
const TW = join(from, 'tw/LimbusCompany_Data/Lang/zh-TW');
const notes = [];
const note = (text) => notes.push(text);

const text = (path) => readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
const json = (...path) => JSON.parse(text(join(from, ...path)));
const firstLine = (s) => (s ?? '').trim().split('\n')[0];
const norm = (s) => (s ?? '').replace(/<[^>]+>/g, '').replace(/[\s\p{P}\p{S}]/gu, '');

/** 一種遊戲文字的所有檔案，依 id 合起來。 */
function lang(dir, prefix, pattern) {
  const out = new Map();
  for (const file of readdirSync(dir).sort()) {
    if (!file.startsWith(prefix) || !pattern.test(file.slice(prefix.length))) continue;
    for (const row of JSON.parse(text(join(dir, file))).dataList ?? [])
      if (row.id !== undefined && !out.has(row.id)) out.set(row.id, row);
  }
  return out;
}
const tw = (pattern) => lang(TW, '', pattern);
const kr = (pattern) => lang(join(from, 'raw/kr'), 'KR_', pattern);
const en = (pattern) => lang(join(from, 'raw/en'), 'EN_', pattern);
const jp = (pattern) => lang(join(from, 'raw/jp'), 'JP_', pattern);

/* ---- 文字裡的標記 ---- */

const status = new Map([...tw(/^BattleKeywords/), ...tw(/^Bufs/)]);
const usedStatus = new Map();
const clean = (s) =>
  s.replace(/<\/?noparse>/g, '').replace(/<\/?(color|size|s|i|b|u)\b[^>]*>/g, '');

/** `[Combustion]` → `[燒傷]`（畫面上可以點開說明）；這一級變強的部分 → `«…»`。 */
function effectText(raw) {
  return clean(raw)
    .replace(/<style="upgradeHighlight">/g, '«')
    .replace(/<\/style>/g, '»')
    .replace(/\[([A-Za-z]\w*)\]/g, (whole, id) => {
      const row = status.get(id);
      if (!row?.name) {
        note(`沒有狀態譯名：${whole}`);
        return whole;
      }
      const name = clean(row.name).trim();
      if (row.desc) usedStatus.set(name, statusText(row.desc));
      return `[${name}]`;
    })
    .trim();
}
const statusText = (raw) =>
  clean(raw)
    .replace(/<\/?style[^>]*>/g, '')
    .replace(/\[([A-Za-z]\w*)\]/g, (whole, id) => clean(status.get(id)?.name ?? whole).trim())
    .replace(/\{\d\}/g, 'X')
    .trim();

/* ---- 飾品 ---- */

const KEYWORDS = [
  'Burn',
  'Bleed',
  'Tremor',
  'Rupture',
  'Sinking',
  'Poise',
  'Charge',
  'Slash',
  'Pierce',
  'Blunt',
  'Keywordless',
];
const SINS = ['CRIMSON', 'SCARLET', 'AMBER', 'SHAMROCK', 'AZURE', 'INDIGO', 'VIOLET'];
const gameGifts = json('maalc-resource/data/gift_text.json').gifts;
const giftSin = json('maalc-resource/data/gift_effects.json').effects;
const search = json('maalc-resource/data/gift_search.json');
const observable = new Set(search.gifts.map((g) => g.id));
const vault = new Map(json('limbus_data/gifts.json').map((g) => [g.id, g]));
const starting = new Set(json('limbus_data/start_gifts.json').flatMap((s) => s.gifts));
const recipes = json('maalc-resource/data/gift_recipes.json');
const materials = new Set(recipes.vestiges.map((g) => g.id));
const sold = new Set(recipes.shop.sells);
/** limbus-vault 的表：一行一筆，用 tab 分開。 */
const vaultRows = (name) =>
  text(join(from, `limbus-vault/overlay/data/${name}.tsv`))
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => line.split('\t'));
const giftText = tw(/^EGOgift_/);
const giftNames = { kr: kr(/^EGOgift_/), en: en(/^EGOgift_/), jp: jp(/^EGOgift_/) };
const giftByKo = new Map();
for (const [id, row] of giftNames.kr)
  if (id < 10000 && row.name && !giftByKo.has(norm(row.name))) giftByKo.set(norm(row.name), id);
const giftId = (name) => giftByKo.get(norm(name));
const giftMore = new Map(vaultRows('gifts').map((row) => [giftId(row[0]), row]));

const gifts = Object.entries(gameGifts)
  .map(([key, g]) => {
    const id = Number(key);
    const row = giftText.get(id);
    if (!row) note(`沒有飾品譯文：${id} ${g.en}`);
    const name = clean(row?.name ?? g.zh).trim();
    const alias = [g.en, giftNames.kr.get(id)?.name, giftNames.jp.get(id)?.name, g.zh]
      .map((s) => (s ?? '').trim())
      .filter((s, i, all) => s && s !== name && all.indexOf(s) === i);
    const extra = vault.get(id);
    return {
      id,
      n: name,
      k: KEYWORDS.indexOf(g.keyword),
      t: g.tier,
      s: SINS.indexOf(giftSin[key]?.sin),
      ...(extra?.cost ? { c: extra.cost } : {}),
      ...(extra?.hardOnly || giftMore.get(id)?.[5] === '하드' ? { h: 1 } : {}),
      ...(starting.has(id) ? { b: 1 } : {}),
      ...(observable.has(id) ? { o: 1 } : {}),
      ...(sold.has(id) ? { y: 1 } : {}),
      ...(materials.has(id) ? { m: 1 } : {}),
      ...(manual.TURNS_INTO[id] ? { u: manual.TURNS_INTO[id] } : {}),
      a: alias.join('｜'),
      d: [0, 10000, 20000]
        .map((up) => giftText.get(id + up)?.desc)
        .filter(Boolean)
        .map(effectText),
    };
  })
  .sort((a, b) => a.id - b.id);
const known = new Set(gifts.map((g) => g.id));
for (const g of gifts) {
  if (g.k < 0 || g.s < 0) note(`飾品沒有關鍵字或屬性：${g.id} ${g.n}`);
  if (!g.d.length) note(`飾品沒有效果文字：${g.id} ${g.n}`);
}

/* ---- 合成 ---- */

const fusions = recipes.gifts.map((g) =>
  g.groups ? { g: g.id, need: g.groups.map((x) => [x.need, ...x.ids]) } : { g: g.id, r: g.recipes },
);

/* ---- 卡包 ---- */

const yaml = text(join(from, 'maalc-resource/data/theme_packs.yaml'));
const floors = new Map();
const packId = new Map();
{
  const section = (name) =>
    yaml
      .split(`\n${name}:\n`)[1]
      .split(/\n(?=\S)/)[0]
      .split('\n');
  const key = (line) => line.match(/^ {2}(?:"(.+?)"|(.+?)): (.*)$/);
  for (const line of section('packs')) {
    const m = key(line);
    if (!m) continue;
    const list = (mode) => m[3].match(new RegExp(`\\b${mode}: \\[([^\\]]*)\\]`))?.[1];
    const numbers = (mode) => (list(mode) ? list(mode).split(',').map(Number) : []);
    floors.set(m[1] ?? m[2], {
      N: numbers('N'),
      H: numbers('H'),
      I: /\bI: true/.test(m[3]) ? 1 : 0,
      X: /\bX: true/.test(m[3]) ? 1 : 0,
      dif: /DIFFICULT/.test(line) ? 1 : 0,
    });
  }
  for (const line of section('pack_ids')) {
    const m = key(line);
    if (m) packId.set(Number(m[3]), m[1] ?? m[2]);
  }
}
const packText = tw(/^MirrorDungeonTheme/);
const packKo = kr(/^MirrorDungeonTheme/);
const packEn = en(/^MirrorDungeonTheme/);
const packZh = json('maalc-resource/data/theme_pack_names.json').packs;
const packInfo = new Map(json('limbus_data/packs.json').map((p) => [p.id, p]));
const packMore = json('limbus_data/packs_detail.json');

const enemyTw = tw(/^Enem/);
const enemyName = new Map();
for (const source of [kr(/^Enem/), en(/^Enem/)])
  for (const [id, row] of source) {
    const name = enemyTw.get(id)?.name;
    if (name && row.name && !enemyName.has(norm(row.name).toLowerCase()))
      enemyName.set(norm(row.name).toLowerCase(), clean(name).replace(/\s*\n\s*/g, ' '));
  }
const enemy = (...names) => {
  for (const name of names) {
    const found = enemyName.get(norm(name).toLowerCase()) ?? manual.BOSS_NAMES[name];
    if (found) return found;
  }
  if (!names.includes('???')) note(`頭目沒有譯名：${names.join(' / ')}`);
  return '？？？';
};
const PHYS = ['slash', 'pierce', 'blunt'];
const SIN_EN = ['wrath', 'lust', 'sloth', 'gluttony', 'gloom', 'pride', 'envy'];

function bosses(id) {
  const list = packMore[id]?.bosses;
  if (!list?.length) return (manual.PACK_BOSSES[id] ?? []).map((name) => ({ n: enemy(name) }));
  const out = [];
  for (const b of list) {
    const n = enemy(...[b.nameKo, b.name].filter(Boolean));
    if (out.some((x) => x.n === n)) continue;
    const part = b.parts?.[0];
    out.push({
      n,
      ...(part?.atk ? { p: PHYS.map((x) => part.atk[x] ?? 1) } : {}),
      ...(part?.sin ? { s: SIN_EN.map((x) => part.sin[x] ?? 1) } : {}),
    });
  }
  return out;
}

/** 飾品只在哪些卡包（合成出來的不算）、打完哪個卡包一定會給 */
const packKoId = new Map([...packKo.values()].map((p) => [norm(p.name), p.id]));
const only = new Map();
const reward = new Map();
const push = (map, name, gift) => {
  const id = packKoId.get(norm(name));
  if (id) map.set(id, [...(map.get(id) ?? []), gift]);
};
for (const [name, kind, , , , list] of vaultRows('packs'))
  if (kind === '익스트림')
    for (const ko of (list ?? '').split(';').filter(Boolean)) {
      if (giftId(ko)) push(reward, name, giftId(ko));
      else note(`卡包的飾品沒有譯名：${name} ${ko}`);
    }
const made = new Set(fusions.map((f) => f.g));
for (const [id, row] of giftMore)
  if (id && !made.has(id) && row[5] !== '익스트림')
    for (const name of (row[6] ?? '').split(';').filter(Boolean)) push(only, name, id);

const packs = [...packText.values()]
  .map(({ id, name }) => {
    const floor = floors.get(packId.get(id));
    const extreme = manual.EXTREME_ONLY.includes(id);
    if (!floor && !extreme && !manual.NOWHERE.includes(id))
      note(`不知道出現在哪幾層：${id} ${name}`);
    const gives = reward.get(id) ?? [];
    const own = [
      ...new Set([
        ...(packInfo.get(id)?.uniqueGifts ?? manual.PACK_GIFTS[id] ?? []),
        ...(only.get(id) ?? []),
      ]),
    ]
      .filter((g) => !gives.includes(g))
      .sort((a, b) => a - b);
    for (const g of own) if (!known.has(g)) note(`卡包 ${id} 的飾品 ${g} 沒有資料`);
    return {
      id,
      n: clean(name).trim(),
      a: [packEn.get(id)?.name, packKo.get(id)?.name, packZh[id]?.zh]
        .map((s) => clean(s ?? '').trim())
        .filter((s) => s && s !== clean(name).trim())
        .join('｜'),
      ...(floor ?? { N: [], H: [], I: 0, X: extreme ? 1 : 0, dif: 0 }),
      g: own.filter((g) => known.has(g)),
      ...(gives.length ? { r: gives } : {}),
      b: bosses(id),
    };
  })
  .sort((a, b) => a.id - b.id);

/* ---- 事件 ---- */

const table = json('maalc-resource/data/event_table.json');
const eventTw = new Map([...tw(/^ActionEvents/)].filter(([, e]) => e.options?.length));
for (const [id, e] of tw(/^AbEvents/))
  if (e.options?.length && !eventTw.has(id)) eventTw.set(id, e);
const eventKo = new Map([...kr(/^ActionEvents/)].filter(([, e]) => e.options?.length));
for (const [id, e] of kr(/^AbEvents/))
  if (e.options?.length && !eventKo.has(id)) eventKo.set(id, e);
const client = new Map([...table.events, ...table.pages].map((e) => [e.id, e]));

/** limbus-vault 的事件表。 */
const facts = [];
for (const line of text(join(from, 'limbus-vault/overlay/data/events.tsv')).split('\n')) {
  if (!line || line.startsWith('#')) continue;
  const cell = line.split('\t');
  if (line.startsWith('@'))
    facts.push({ name: cell[0].slice(1), packs: cell[1] ? cell[1].split(';') : [], rows: [] });
  else {
    const [, option, check, , yes, , no, , bonus] = cell;
    facts.at(-1).rows.push({ option: norm(option), check, yes, no, bonus });
  }
}
/** 一個事件 id 對到表裡哪一個：相同的選項文字最多的。 */
function factOf(id) {
  const options = eventKo.get(id)?.options.map((o) => norm(firstLine(o.message))) ?? [];
  let best = null;
  let most = 0;
  for (const fact of facts) {
    const hit = options.filter((o) => fact.rows.some((r) => r.option === o)).length;
    const score = hit / options.length + hit / (100 * fact.rows.length);
    if (hit && score > most) {
      most = score;
      best = fact;
    }
  }
  return best;
}

const persona = { kr: kr(/^Personalities/), tw: tw(/^Personalities/) };
/** 判定加成的人格、罪人、組織（韓文）換成譯文。 */
function bonusName(ko) {
  const t = ko.trim();
  if (manual.BONUS_NAMES[t]) return manual.BONUS_NAMES[t];
  for (const [id, row] of persona.kr) {
    const full = norm(`${row.title ?? ''}${row.name ?? ''}`);
    if (full === norm(t)) {
      const found = persona.tw.get(id);
      return clean(`${found.title} ${found.name}`).replace(/\s+/g, ' ');
    }
  }
  note(`加成的人格沒有譯名：${t}`);
  return t;
}

const digits = (list) =>
  list
    .join('')
    .match(/\d+(?:\.\d+)?/g)
    ?.sort()
    .join() ?? '';
const withoutGift = (list) => list.map((s) => s.replace(/\{g:\d+\}/g, ''));
const cell = (s, where) => {
  if (!s) return null;
  return s.split(' / ').map((part) => {
    const line = translate(part, giftId);
    if (line === null) note(`${where} 翻不出來：${part}`);
    return line ?? part;
  });
};
const IF = {
  MpAverage_Under0: '全隊平均理智值低於 0',
  MpAverage_NotLessThan0: '全隊平均理智值 0 以上',
  MpAverage_Under25: '全隊平均理智值低於 25',
  MpAverage_NotLessThan25: '全隊平均理智值 25 以上',
};
/** 看機率或看理智值的結果：一個分支一行。 */
function branches(list) {
  return list.map((x) => {
    const when = x.p !== undefined ? `${+(x.p * 100).toFixed(1)}%` : IF[x.if];
    if (!when) throw new Error(`不認得的條件 ${JSON.stringify(x)}`);
    return `${when}：${fromClient(x.gets).join('，')}`;
  });
}

const optionOf = (id, index, fact) => {
  const where = `${id}/${index}`;
  const row = eventTw.get(id).options[index];
  const game = client.get(id).options[index];
  const [label, ...under] = clean(row.message).trim().split('\n');
  const data = fact?.rows.find(
    (r) => r.option === norm(firstLine(eventKo.get(id).options[index].message)),
  );
  const hint = clean(row.messageDesc ?? '')
    .replace(/\s*\n\s*/g, ' ')
    .trim();
  const out = { m: label.trim() };
  if (under.length) out.w = under.join(' ').trim();

  if (data?.check) {
    const [, sins, target] = data.check.match(/^(\S+) (\d+)/);
    out.c = [Number(target), ...sins.split('/').map((s) => SIN_KO[s])];
  } else {
    const sins = hint.match(/([暴怒色慾怠惰食憂鬱傲慢嫉妒、]+)優勢/)?.[1];
    if (sins) out.c = [0, ...sins.split('、').map((s) => manual.SIN_NAMES.indexOf(s))];
  }
  if (data?.bonus) {
    out.b = data.bonus.split(';').map((s) => {
      const [, name, value] = s.match(/^(.*):(-?\d+)$/);
      return [bonusName(name), Number(value)];
    });
  }

  const fixed = manual.RESULTS[where] ?? {};
  const byChance = game.odds && !game.odds.some((x) => x.p_per_pick);
  let yes = fixed.yes ?? (byChance ? branches(game.odds) : cell(data?.yes, where));
  if (!yes) {
    // 事件表沒有寫結果：用遊戲資料裡確定會給的飾品
    const sure = (game.gift_ids ?? []).filter(
      ([, how]) => how === 'direct' || how === 'check_pass',
    );
    if (sure.length) yes = [...new Set(sure.map(([g]) => `獲得{g:${g}}`))];
  }
  let no = fixed.no ?? (byChance ? null : cell(data?.no, where));
  if (!fixed.no && game.fail) {
    const real = game.fail.length === 1 ? fromClient(game.fail[0].gets) : branches(game.fail);
    // 事件表會寫清楚是哪些人格受影響；數字對得上就用它，對不上以遊戲資料為準
    if (!no || digits(withoutGift(no)) !== digits(withoutGift(real))) {
      if (no) note(`${where} 失敗的結果不同：事件表「${no.join('；')}」遊戲「${real.join('；')}」`);
      no = real;
    }
  }
  const next = manual.NEXT[where] ?? game.next?.[0];
  if (next) out.x = next;
  // 頭目戰裡的選擇，事件表只記「沒有給飾品」；遊戲有寫效果時用遊戲寫的
  if (manual.isBossChoice(id) && hint && yes?.join('') === '沒有任何事發生') yes = null;
  if (yes) out.y = yes;
  if (no && out.c) out.f = no;
  else if (no) note(`${where} 有失敗的結果但沒有判定`);

  // 遊戲資料說會給的飾品，結果裡都要寫到（下一頁才給的除外）
  const said = [...(yes ?? []), ...(no ?? [])].join('');
  const missing = (game.gift_ids ?? []).filter(
    ([g, how]) => !how.startsWith('later') && !next && !said.includes(`{g:${g}}`),
  );
  if (missing.length)
    note(`${where} 結果沒寫到飾品：${missing.map(([g, how]) => `${g} ${how}`).join('、')}`);
  if (hint && !/^(沒有效果|無事發生。?|什麼都沒有發生。?|…+)$/.test(hint)) out.h = hint;
  if (!yes && !next && !manual.isBossChoice(id)) {
    if (!hint || /沒有效果/.test(hint)) out.y = ['沒有任何事發生'];
    else note(`${where} 沒有結果：${out.m}（${hint}）`);
  }
  return out;
};

/** 看得出是哪個事件的開頭，不放整段劇情。 */
function opening(desc) {
  const flat = clean(desc ?? '')
    .replace(/\s*\n\s*/g, ' ')
    .trim();
  if (flat.length <= 60) return flat;
  const cut = flat.slice(0, 60);
  const stop = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('？'), cut.lastIndexOf('」'));
  return stop > 20 ? cut.slice(0, stop + 1) : `${cut}…`;
}

const abnormal = new Map(
  [...kr(/^AbnormalityGuides/), ...kr(/^Enem/)].map(([id, row]) => [
    norm(row.name),
    (tw(/^AbnormalityGuides/).get(id) ?? enemyTw.get(id))?.name,
  ]),
);
function eventName(id, fact) {
  if (manual.EVENT_NAMES[id]) return [manual.EVENT_NAMES[id], id < 971000 || !eventTw.get(id).name];
  const own = clean(eventTw.get(id).name ?? eventTw.get(id).title ?? '')
    .replace(/\s*選項\d*$/, '')
    .trim();
  if (own) return [own, false];
  const ab = abnormal.get(norm(fact?.name));
  if (ab) return [clean(ab).trim(), false];
  return [null, true];
}

/** 飾品是哪些卡包專屬的。 */
const ownPacks = (id) => packs.filter((p) => p.g.includes(id)).map((p) => p.id);
const special = new Map();
for (const [id, more] of Object.entries(packMore))
  for (const e of more.mapGen?.specialEventPool ?? [])
    if (e >= 970000) special.set(e, [...(special.get(e) ?? []), Number(id)]);

/** 有選項會接過去的頁 */
const followed = new Set([
  ...Object.values(manual.NEXT),
  ...[...client.values()].flatMap((e) => (e.options ?? []).flatMap((o) => o.next ?? [])),
]);
const events = [];
for (const id of [...client.keys()].sort((a, b) => a - b)) {
  if (!eventTw.has(id) || !eventKo.has(id)) {
    note(`沒有事件譯文：${id}`);
    continue;
  }
  const root = id > 9999999 ? Math.floor(id / 100) : 0;
  // 條件不同時的同一頁（選項都在原本那頁裡），不用再列一次
  const labels = (e) => eventTw.get(e)?.options.map((o) => clean(o.message).trim()) ?? [];
  if (root && !followed.has(id) && labels(id).every((label) => labels(root).includes(label)))
    continue;
  const fact = factOf(id) ?? (root ? factOf(root) : null);
  const [name, mine] = eventName(id, fact);
  if (!name && !root) note(`事件沒有名稱：${id} ${fact?.name ?? ''}`);
  const given = (client.get(id).options ?? []).flatMap((o) => (o.gift_ids ?? []).map(([g]) => g));
  const where = new Set([
    ...(special.get(id) ?? []),
    ...(id >= 970000 ? (fact?.packs ?? []).map((p) => packKoId.get(norm(p))) : []),
  ]);
  if (id >= 970000 && !where.size) for (const g of given) for (const p of ownPacks(g)) where.add(p);
  events.push({
    id,
    ...(name ? { n: name } : {}),
    ...(name && mine ? { u: 1 } : {}),
    ...(manual.isBossChoice(id) ? { z: 1 } : {}),
    ...(root ? { r: root } : {}),
    d: opening(eventTw.get(id).desc ?? eventTw.get(id).eventDesc),
    ...(fact && !manual.isBossChoice(id) ? { a: fact.name } : {}),
    ...(where.size ? { p: [...where].sort((a, b) => a - b) } : {}),
    o: eventTw.get(id).options.map((_, i) => optionOf(id, i, fact)),
  });
}
// 一般事件：記下每個卡包會遇到哪些
const eventIds = new Set(events.map((e) => e.id));
for (const p of packs) {
  const pool = packMore[p.id]?.mapGen?.eventPool ?? manual.PACK_EVENTS[p.id] ?? [];
  const more = (packMore[p.id]?.mapGen?.specialEventPool ?? []).filter((e) => e < 970000);
  p.e = [...new Set([...pool, ...more])].filter((e) => eventIds.has(e)).sort((a, b) => a - b);
}

for (const e of events)
  if (e.id >= 970000 && !e.r && !e.p && !packs.some((p) => p.e.includes(e.id)))
    note(`事件不知道屬於哪個卡包：${e.id} ${e.n}`);

/* ---- 星之恩惠與苦難 ---- */

const ui = tw(/^MirrorDungeonUI/);
const graces = GRACE_LINES.map((levels, i) => ({
  n: manual.GRACE_NAMES[i],
  c: manual.GRACE_COST[i],
  l: levels,
}));
const allUi = new Set([...ui.values()].map((x) => x.content));
for (const g of graces) if (!allUi.has(g.n)) note(`遊戲文字裡沒有這個星之恩惠：${g.n}`);
const trials = [];
for (const line of text(join(from, 'maalc-resource/data/trials.yaml')).split('\n')) {
  const m = line.match(/^ {2}.+: \{id: (MD\w+), pool: (\d+)/);
  if (!m) continue;
  const row = status.get(m[1]);
  if (!row) note(`沒有苦難譯文：${m[1]}`);
  trials.push([Number(m[2]), row.name, clean(row.desc).replace(/，/g, '、').replace(/。$/, '')]);
}

/* ---- 存檔 ---- */

mkdirSync(OUT, { recursive: true });
/** 一筆一行，更新時看得出改了哪些。 */
const save = (name, rows) => {
  const body = `[\n${rows.map((row) => JSON.stringify(row)).join(',\n')}\n]\n`;
  writeFileSync(join(OUT, `${name}.json`), body);
  console.log(`${name}.json ${rows.length} 筆 ${(Buffer.byteLength(body) / 1024).toFixed(0)} kB`);
};
save('gifts', gifts);
save('fusions', fusions);
save('packs', packs);
save('events', events);
save('graces', graces);
save('trials', trials);
save(
  'statuses',
  [...usedStatus].sort(([a], [b]) => (a < b ? -1 : 1)),
);
console.log(
  notes.length ? `\n要看一下（${notes.length}）：\n${[...new Set(notes)].join('\n')}` : '沒有缺漏',
);
