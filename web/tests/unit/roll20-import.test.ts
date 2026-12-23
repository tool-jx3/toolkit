import { describe, expect, it } from 'vitest';
import { toCharacterClipboard } from '@/ccfolia';
import { CHINESE_BLANKS, CHINESE_DEFAULTS } from '@/tools/roll20-import/chineseSheet';
import { CHINESE_NAMED, FIELDS, nameKey, SKILLS } from '@/tools/roll20-import/fields';
import {
  type Character,
  initialDoc,
  type Method,
  methodOf,
  newCharacter,
  newWeapon,
  normalize,
} from '@/tools/roll20-import/model';
import { MOD_SCRIPT } from '@/tools/roll20-import/modScript';
import {
  jsonText,
  modLine,
  type Plan,
  planOf,
  setattrLines,
  setattrValue,
  splitDamage,
} from '@/tools/roll20-import/plan';
import {
  fromNpcStore,
  looksOld,
  parseSkills,
  readAny,
  readTable,
  toSeventh,
  toTable,
  toTsv,
} from '@/tools/roll20-import/read';
import { noteLines, samples } from '@/tools/roll20-import/strings';
import attributes from './fixtures/roll20-coc7-attributes.json';

const english = { sheet: 'english', era: 'classic', pulp: false } as const;
const modern = { sheet: 'english', era: 'modern', pulp: false } as const;
const chinese = { sheet: 'chinese', era: 'classic', pulp: false } as const;
const other = { sheet: 'other', era: 'classic', pulp: false } as const;

const flat = (p: Plan) => [...p.main, ...p.rows.flat(), ...p.late];
const written = (p: Plan, attr: string) => flat(p).find((e) => e.attr === attr)?.value;
/** 重複列的屬性去掉「repeating_…_列號_」 */
const bare = (attr: string) => attr.replace(/^repeating_[a-z]+_-ROW-_/, '');

/** 每一種技能、武器、欄位都填滿的角色 */
const full = (): Character =>
  newCharacter({
    fields: Object.fromEntries(FIELDS.map((d) => [d.key, d.group === 'story' ? '字' : '50'])),
    skills: [
      ...SKILLS.map((s, i) => `${s.label} ${i + 1}`),
      '生存（沙漠） 31',
      '外語（拉丁文） 32',
      '駕駛（船） 33',
      ...'甲乙丙丁戊己庚辛'.split('').map((n) => `自訂${n} 20`),
    ].join('\n'),
    weapons: ['鬥毆', '手槍', '步槍', '投擲', '衝鋒槍', '自訂甲', ''].map((skill, i) =>
      newWeapon({
        name: `武器${i}`,
        skill,
        damage: '1D6+DB',
        range: '10',
        attacks: '1',
        ammo: '6',
        malf: '98',
      }),
    ),
  });

describe('屬性名稱', () => {
  /* 繁中卡的 name 沒有輸入欄，但卡上的 JSON 匯入會寫、擲骰會讀 */
  const sets = {
    english: new Set(attributes.english),
    chinese: new Set([...attributes.chinese, 'name']),
  };
  it.each([
    ['英文 1920', english, sets.english],
    ['英文現代', modern, sets.english],
    ['繁中', chinese, sets.chinese],
  ] as const)('%s：寫的每個屬性角色卡上都有', (_name, d, known) => {
    for (const pulp of [false, true]) {
      const c = full();
      c.weapons.push(
        newWeapon({ name: '霰彈槍', skill: '步槍', damage: '4D6/2D6/1D6', range: '10/20/50' }),
      );
      const p = planOf(c, { ...d, pulp }, 'mod');
      const missing = flat(p)
        .map((e) => bare(e.attr))
        .filter((a) => !known.has(a));
      expect(missing).toEqual([]);
      const names = flat(p).map((e) => e.attr);
      expect(new Set(names.filter((n) => !n.includes('-ROW-'))).size).toBe(
        names.filter((n) => !n.includes('-ROW-')).length,
      );
    }
  });
  it('技能的名稱沒有重複，繁中卡有名稱的格子都在卡上', () => {
    const keys = SKILLS.flatMap((s) => [...new Set(s.names.map(nameKey))]);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
    for (const n of CHINESE_NAMED) {
      expect(sets.chinese.has(n.attr)).toBe(true);
      expect(sets.chinese.has(n.name)).toBe(true);
    }
  });
});

describe('讀技能', () => {
  it('一行一個、連在一起、全形、百分號', () => {
    expect(parseSkills('偵查 60\n聆聽：45%').skills).toEqual([
      { name: '偵查', value: 60 },
      { name: '聆聽', value: 45 },
    ]);
    expect(parseSkills('偵查60、聆聽 ４５％ 射擊（步槍/霰彈槍） 25').skills).toEqual([
      { name: '偵查', value: 60 },
      { name: '聆聽', value: 45 },
      { name: '射擊（步槍/霰彈槍）', value: 25 },
    ]);
  });
  it('看不懂的列出來', () => {
    const got = parseSkills('偵查 60\n很會游泳\n閃避 1200');
    expect(got.skills).toEqual([{ name: '偵查', value: 60 }]);
    expect(got.bad).toEqual(['很會游泳', '閃避 1200']);
  });
});

describe('讀試算表', () => {
  const rows = [
    [
      '姓名',
      '職業',
      'STR',
      '體質',
      '偵查',
      '攝影',
      '武器1 名稱',
      '武器1 傷害',
      '武器1 技能',
      '亂寫的',
    ],
    ['小夜', '記者', '45', '55', '60', '50', '小刀', '1D4+DB', '鬥毆', '嗯'],
    ['老貓', '', '70', '', '', '', '', '', '', ''],
  ];
  const check = (text: string) => {
    const got = readTable(text)!;
    expect(got.ignored).toEqual(['亂寫的']);
    expect(got.characters).toHaveLength(2);
    const [a, b] = got.characters;
    expect(a!.fields).toEqual({ name: '小夜', occupation: '記者', str: '45', con: '55' });
    expect(a!.skills).toBe('偵查 60\n攝影 50');
    expect(a!.weapons[0]).toMatchObject({ name: '小刀', damage: '1D4+DB', skill: '鬥毆' });
    expect(b!.fields).toEqual({ name: '老貓', str: '70' });
    expect(b!.weapons).toEqual([]);
  };
  it('一列一個角色', () => check(rows.map((r) => r.join('\t')).join('\r\n')));
  it('CSV', () => check(rows.map((r) => r.join(',')).join('\n')));
  it('一欄一個角色', () =>
    check(rows[0]!.map((_, x) => rows.map((r) => r[x]).join('\t')).join('\n')));
  it('讀不出來是 null', () => {
    expect(readTable('')).toBeNull();
    expect(readTable('姓名\tSTR')).toBeNull();
    expect(readAny('{"a":1}')).toBeNull();
  });
  it('匯出的表讀回來一樣', () => {
    const list = samples();
    const back = readTable(toTsv(toTable(list)))!;
    expect(back.ignored).toEqual([]);
    back.characters.forEach((c, i) => {
      expect(c.fields).toEqual(list[i]!.fields);
      expect(c.weapons.map(({ id: _, ...w }) => w)).toEqual(
        list[i]!.weapons.map(({ id: _, ...w }) => w),
      );
      expect(new Set(c.skills.split('\n'))).toEqual(new Set(list[i]!.skills.split('\n')));
    });
  });
  it('其他角色卡：英文標題照原樣當屬性', () => {
    const c = readTable('name\thp\tStrength\nA\t10\t3', true)!.characters[0]!;
    expect(c.fields).toEqual({ name: 'A' });
    expect(c.extra).toBe('hp=10\nStrength=3');
    const p = planOf(c, other, 'mod');
    expect(flat(p).map((e) => [e.attr, e.value])).toEqual([
      ['name', 'A'],
      ['hp', '10'],
      ['Strength', '3'],
    ]);
  });
});

describe('讀 CCFOLIA 角色', () => {
  const clip = (name: string) =>
    toCharacterClipboard({
      name,
      memo: '職業：醫師\n年齡：40\n話很少。',
      status: [
        { label: 'HP', value: 11, max: 12 },
        { label: 'SAN', value: 55, max: 60 },
      ],
      params: [
        { label: 'STR', value: '50' },
        { label: 'POW', value: '60' },
        { label: '急救', value: '70' },
        { label: 'MOV', value: '7' },
      ],
      commands:
        'CC<={SAN} 理智檢定\nCC<=50 STR\nCC<=45 幸運\nCC<=60 【目星】\nCC<={急救} 急救\nCC<=40 鬥毆\n1D3+{DB} 鬥毆（傷害）\n//HP=11',
    });
  it('一個或接連好幾個', () => {
    const got = readAny(`${clip('甲')}\n${clip('乙')}`)!;
    expect(got.characters.map((c) => c.fields.name)).toEqual(['甲', '乙']);
    const c = got.characters[0]!;
    expect(c.fields).toMatchObject({
      hp: '11',
      san: '55',
      str: '50',
      pow: '60',
      mov: '7',
      occupation: '醫師',
      age: '40',
      memo: '話很少。',
    });
    expect(c.skills).toBe('目星 60\n急救 70\n鬥毆 40');
    expect(c.weapons).toHaveLength(1);
    expect(c.weapons[0]).toMatchObject({ name: '鬥毆', skill: '鬥毆', damage: '1D3+DB' });
    const p = planOf(c, english, 'mod');
    expect(written(p, 'spot_hidden')).toBe('60');
    expect(written(p, 'hth_weapon1_skill')).toBe('@{fighting_brawl}');
    expect(written(p, 'hth_weapon1_damage')).toBe('1D3');
    expect(written(p, 'hth_weapon1_db')).toBe('+@{damage_bonus}');
  });
});

it('讀 CoC NPC 產生器的存檔；6 版乘以 5', () => {
  const npc = (edition: number, value: number) => ({
    edition,
    name: `v${edition}`,
    abilities: { STR: { dice: '', value }, POW: { dice: '', value } },
    hp: 12,
    mp: 10,
    san: 50,
    sanEnabled: true,
    mov: '8',
    skills: [
      { id: 's', name: '偵查', value: 50 },
      { id: 't', name: '', value: 0 },
    ],
    commands: [{ id: 'c', name: '拳擊', expr: '1D3+DB' }],
    memo: '',
  });
  const raw = JSON.stringify({ state: { data: { npcs: [npc(7, 50), npc(6, 10)] } }, version: 1 });
  const [a, b] = fromNpcStore(raw);
  expect(a!.fields).toMatchObject({ str: '50', hp: '12', san: '50', mov: '8' });
  expect(a!.skills).toBe('偵查 50');
  expect(a!.weapons[0]).toMatchObject({ name: '拳擊', skill: '鬥毆' });
  expect(b!.fields).toMatchObject({ str: '50', pow: '50' });
  expect(b!.fields.hp).toBeUndefined();
  expect(fromNpcStore(null)).toEqual([]);
  expect(fromNpcStore('壞掉')).toEqual([]);
});

it('像 6 版的能力值可以換成 7 版', () => {
  const c = newCharacter({ fields: { str: '12', con: '11', pow: '14', hp: '13' } });
  expect(looksOld(c)).toBe(true);
  toSeventh(c);
  expect(c.fields).toEqual({ str: '60', con: '55', pow: '70' });
  expect(looksOld(c)).toBe(false);
});

describe('對到格子', () => {
  it('HP、MP、SAN 沒填照能力值算；低俗克蘇魯 HP 兩倍', () => {
    const c = newCharacter({ fields: { con: '55', siz: '50', pow: '60' } });
    const p = planOf(c, english, 'mod');
    expect(['hp', 'mp', 'san', 'san_start'].map((k) => written(p, k))).toEqual([
      '10',
      '12',
      '60',
      '60',
    ]);
    expect(written(planOf(c, { ...english, pulp: true }, 'mod'), 'hp')).toBe('21');
    expect(written(planOf(newCharacter(), english, 'mod'), 'hp')).toBeUndefined();
  });
  it('技能：對得到的、自訂 6 格、之後加列；武器用得到自訂的技能', () => {
    const p = planOf(full(), english, 'mod');
    expect(written(p, 'spot_hidden')).toBe('1');
    expect(p.rows.length).toBeGreaterThan(0);
    const c = newCharacter({
      skills: '攝影 50\n弓術 40',
      weapons: [newWeapon({ name: '長弓', skill: '弓術', damage: '1D6+1/2DB' })],
    });
    const q = planOf(c, chinese, 'mod');
    expect(written(q, 'otherskill2_name')).toBe('弓術');
    expect(written(q, 'weapon1_skill')).toBe('@{otherskill2}');
    expect(written(q, 'weapon1_db')).toBe('+round((@{damage_bonus})/2)');
  });
  it('繁中卡：生存、外語放進有名稱的格子', () => {
    const p = planOf(
      newCharacter({ skills: '生存（沙漠） 30\n外語（拉丁文） 20' }),
      chinese,
      'json',
    );
    expect(written(p, 'survival_name')).toBe('生存（沙漠）');
    expect(written(p, 'survival01')).toBe('30');
    expect(written(p, 'language_other01')).toBe('20');
  });
  it('英文卡的武器照技能分頁；霰彈槍分三段', () => {
    const w = (skill: string, over = {}) =>
      newWeapon({ name: skill, skill, damage: '1D6', ...over });
    const c = newCharacter({
      skills: '衝鋒槍 30',
      weapons: [
        w('手槍', { ammo: '6' }),
        w('步槍', { damage: '4D6/2D6/1D6', range: '10/20/50 碼' }),
        w('步槍'),
        w('衝鋒槍'),
        w('投擲'),
        w('鬥毆'),
      ],
    });
    const p = planOf(c, english, 'mod');
    for (const [attr, value] of [
      ['hgun_weapon1_ammo_max', '6'],
      ['shotgun_weapon1_damage_mid', '2D6'],
      ['shotgun_weapon1_ra_Max', '50'],
      ['rifle_weapon1_name', '步槍'],
      ['automatic_weapon1_skill', '@{otherskill1}'],
      ['misc_weapon1_skill', '@{throw}'],
      ['hth_weapon1_name', '鬥毆'],
      ['type_wp', 'hgun'],
    ])
      expect(written(p, attr!)).toBe(value);
  });
  it('放不下、看不懂的都有提醒', () => {
    const c = full();
    c.fields.str = '很壯';
    c.extra = '亂寫';
    c.skills += '\n偵察 5\n沒有數字';
    const codes = (m: Method, d: Parameters<typeof planOf>[1]) =>
      new Set(planOf(c, d, m).notes.map((n) => n.code));
    const got = codes('json', chinese);
    for (const code of [
      'not-number',
      'bad-extra',
      'skill-twice',
      'bad-skill',
      'skill-full',
      'weapon-full',
      'json-skips',
    ])
      expect(got.has(code as never)).toBe(true);
    expect(codes('setattr', english).has('no-memo')).toBe(true);
    expect(codes('mod', other).has('skill-other')).toBe(true);
    expect(noteLines(planOf(c, chinese, 'json').notes).length).toBe(got.size);
  });
  it('傷害裡的 DB', () => {
    expect(splitDamage('1D8 + DB')).toEqual({ damage: '1D8', db: '+@{damage_bonus}' });
    expect(splitDamage('１Ｄ６＋半DB').db).toBe('+round((@{damage_bonus})/2)');
    expect(splitDamage('2D6+4')).toEqual({ damage: '2D6+4', db: '+0' });
  });
});

it('繁中卡的 JSON：每一格都有，沒填的是預設值', () => {
  const [a] = samples();
  const [got] = JSON.parse(jsonText(planOf(a!, chinese, 'json')));
  expect(Object.keys(got).sort()).toEqual(
    [...new Set([...CHINESE_BLANKS, ...Object.keys(CHINESE_DEFAULTS)])].sort(),
  );
  expect(got).toMatchObject({
    name: '沈雨青',
    character_name: '沈雨青',
    str: '45',
    hp: '10',
    spot_hidden: '60',
    listen: '20',
    otherskill1_name: '攝影',
    otherskill1: '50',
    investigators_notes: '知道倉庫的事，但要先贏得她的信任。',
  });
  expect(Object.values(got).every((v) => typeof v === 'string')).toBe(true);
});

/* ---------- 模擬 Roll20 的 Mod 沙箱 ---------- */

type Obj = { id: string; type: string; data: Record<string, unknown> };
function roll20() {
  const objs: Obj[] = [];
  const handlers: Record<string, ((m: unknown) => void)[]> = {};
  const chat: string[] = [];
  const order: string[] = [];
  let done: (() => void)[] = [];
  let seq = 0;
  const wrap = (o: Obj) => ({
    id: o.id,
    get: (k: string) => o.data[k.replace(/^_/, '')],
    set: (k: string, v: unknown) => {
      o.data[k] = v;
    },
    setWithWorker: (v: Record<string, unknown>) => {
      order.push(String(o.data.name));
      for (const x of Object.values(v))
        if (typeof x !== 'string') throw new Error('屬性的值要是字串');
      Object.assign(o.data, v);
    },
    remove: () => objs.splice(objs.indexOf(o), 1),
  });
  const world = {
    on: (e: string, fn: (m: unknown) => void) => {
      handlers[e] ??= [];
      handlers[e].push(fn);
    },
    log: () => {},
    sendChat: (_who: string, text: string) => chat.push(text),
    playerIsGM: (id: string) => id === 'gm',
    findObjs: (q: Record<string, unknown>) =>
      objs
        .filter((o) =>
          Object.entries(q).every(([k, v]) =>
            k === '_type' ? o.type === v : o.data[k.replace(/^_/, '')] === v,
          ),
        )
        .map(wrap),
    getObj: (type: string, id: string) => {
      const o = objs.find((x) => x.type === type && x.id === id);
      return o && wrap(o);
    },
    createObj: (type: string, data: Record<string, unknown>) => {
      seq += 1;
      const o = { id: `-${seq}`, type, data: { ...data } };
      objs.push(o);
      return wrap(o);
    },
    onSheetWorkerCompleted: (fn: () => void) => done.push(fn),
    setTimeout: () => 0,
  };
  new Function(...Object.keys(world), MOD_SCRIPT)(...Object.values(world));
  for (const fn of handlers.ready ?? []) fn(undefined);
  return {
    objs,
    chat,
    order,
    world,
    send(content: string, over: Record<string, unknown> = {}) {
      for (const fn of handlers['chat:message'] ?? [])
        fn({ type: 'api', content, playerid: 'gm', ...over });
      while (done.length) {
        const run = done;
        done = [];
        for (const fn of run) fn();
      }
    },
    attrs(name: string): Record<string, unknown> {
      const c = objs.find((o) => o.type === 'character' && o.data.name === name);
      return Object.fromEntries(
        objs
          .filter((o) => o.type === 'attribute' && o.data.characterid === c?.id)
          .flatMap((o) => [
            [o.data.name as string, o.data.current],
            ...('max' in o.data ? [[`${o.data.name}_max`, o.data.max]] : []),
          ]),
      );
    },
  };
}

describe('本站的指令碼', () => {
  it('整批建立；每個值都寫進去，移動力最後寫', () => {
    const list = samples();
    list[1]!.fields.mov = '9';
    list[1]!.fields.memo = '<b>[[1d6]]</b>\n第二行';
    const game = roll20();
    const plans = list.map((c) => planOf(c, english, 'mod'));
    game.send(plans.map((p) => modLine(p, 'name')).join('<br/>\n'));
    for (const p of plans) {
      const got = game.attrs(p.name);
      for (const e of flat(p)) expect(got[e.attr]).toBe(e.value);
    }
    expect(game.chat).toEqual(list.map((c) => `/w gm 已建立：${c.fields.name}`));
    const who = game.objs.find((o) => o.data.name === '羅巡佐')!;
    expect(who.data.gmnotes).toBe('&#60;b&#62;&#91;&#91;1d6&#93;&#93;&#60;/b&#62;<br>第二行');
    expect(game.order.indexOf('mov')).toBeGreaterThan(game.order.indexOf('hgun_weapon1_malf'));
  });
  it('重貼同一個角色是更新，加的列不會變多', () => {
    const game = roll20();
    const c = full();
    c.fields.name = '滿的';
    const line = modLine(planOf(c, english, 'mod'), 'name');
    game.send(line);
    const first = game.attrs('滿的');
    game.send(line);
    expect(game.attrs('滿的')).toEqual(first);
    expect(game.chat.at(-1)).toBe('/w gm 已更新：滿的');
    expect(
      Object.keys(first).some((k) => /^repeating_skills_-TRPGTOOLKIT\d{8}_skill$/.test(k)),
    ).toBe(true);
    expect(game.objs.filter((o) => o.type === 'character')).toHaveLength(1);
  });
  it('寫進選取的棋子；沒選、不是 GM、沒複製完整都不會寫', () => {
    const game = roll20();
    const line = modLine(planOf(samples()[0]!, english, 'mod'), 'token');
    game.send(line);
    expect(game.chat[0]).toContain('請先選取');
    game.send(line, { playerid: 'someone' });
    game.send(line.slice(0, -9));
    expect(game.chat[1]).toContain('讀不出來');
    expect(game.objs).toHaveLength(0);
    const c = game.world.createObj('character', { name: '空白的卡' });
    const t = game.world.createObj('graphic', { represents: c.id });
    game.send(line, { selected: [{ _id: t.id }] });
    expect(game.attrs('空白的卡').spot_hidden).toBe('60');
  });
  it('一行裡沒有聊天欄會先換掉的字', () => {
    const c = newCharacter({ fields: { name: '怪[[1d6]]@{x}?{y}%{z}', memo: '𠮷 "\'\n--|#' } });
    expect(modLine(planOf(c, english, 'mod'), 'name')).toMatch(/^!coc-import [\w-]+$/);
  });
});

describe('ChatSetAttr', () => {
  it('同名的角色與選取的棋子；加的列、最後寫的分開一行', () => {
    const c = full();
    c.fields.name = '小夜';
    const p = planOf(c, english, 'setattr');
    const lines = setattrLines(p, 'name');
    expect(lines).toHaveLength(2 + p.rows.length);
    expect(lines[0]).toMatch(/^!setattr --name 小夜 --silent --replace --showskills\|2 /);
    expect(lines[0]).toContain('--hgun_weapon1_ammo||6');
    expect(lines[0]).toContain(
      '--hth_weapon1_skill|\\at{fighting_brawl}'
        .replace('hth', 'hgun')
        .replace('fighting_brawl', 'firearms_handgun'),
    );
    expect(lines[1]).toContain('--repeating_skills_-CREATE_skillname|');
    expect(lines.at(-1)).toContain('--mov|50');
    expect(setattrLines(p, 'token')[0]).toMatch(/^!setattr --sel /);
    c.fields.name = 'A, B';
    expect(setattrLines(planOf(c, english, 'setattr'), 'name')[0]).toMatch(/^!setattr --sel /);
  });
  it('會被先處理掉的字都換掉', () => {
    const got = setattrValue('a|b#c\n[[1d6]] @{x} ?{y} 50% <b>; --hp|1');
    expect(got).not.toMatch(/\[|\]|@|\?|%|<|>|;|\n|\s--/);
    expect(got).toContain('a\\|b\\#c\\n\\lbrak\\lbrak1d6\\rbrak\\rbrak \\at{x}');
  });
});

it('存檔整理：壞的資料、編號重複、方法不合', () => {
  const d = normalize({
    characters: [
      { id: 'a', fields: { str: 50, name: '甲', junk: 'x' }, weapons: [{ name: 1 }], skills: 3 },
      { id: 'a', fields: null },
      null,
    ],
    sheet: 'nope',
    method: 'json',
  });
  expect(new Set(d.characters.map((c) => c.id)).size).toBe(3);
  expect(d.characters[0]!.fields).toEqual({ name: '甲' });
  expect(d.sheet).toBe('chinese');
  expect(methodOf({ sheet: 'english', method: 'json' })).toBe('mod');
  expect(normalize(initialDoc())).toEqual(initialDoc());
});
