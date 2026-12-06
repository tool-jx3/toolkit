/**
 * 技能卡產生器的資料（規格 docs/refactor/specs/skill-card.md 第 3 節）。
 *
 * - 一份資料（自動儲存、專案檔）裡有好幾張卡（角色卡、奧義卡），共用一組屬性與關鍵字。
 * - 圖片的參照（IconRef）是字串：''（沒有）、`shape:<圖形>`（本站畫的）、`asset:<id>`（自己上傳的，放進專案檔）、
 *   `mine:<id>`（「我的圖示」，預設不放進專案檔）、`pack:<鍵>`（載入的素材包，一律不放進專案檔）。
 * - 欄位、上限與預設值本站自己定；功能參考 limbus-id-creator（未授權，只參考功能），用詞與範例都是本站的。
 */
import { type FramePlacement, normalizePlacement } from '@/core/image';

export const TOOL_ID = 'skill-card';
/** 自動存檔、專案檔的資料版本 */
export const DATA_VERSION = 1;

/* ---------- 上限 ---------- */

export const CARD_LIMIT = 30;
export const SKILL_LIMIT = 40;
export const TRAIT_LIMIT = 10;
export const KEYWORD_LIMIT = 100;
export const MINE_LIMIT = 300;

export const LEN = {
  cardName: 40,
  title: 60,
  trait: 20,
  stagger: 20,
  skillName: 40,
  label: 20,
  desc: 2000,
  keywordName: 30,
  keywordDesc: 500,
  reqLabel: 10,
  attrName: 10,
} as const;

/** 數值的範圍：[最小, 最大] */
export const RANGE = {
  hp: [0, 99999],
  speed: [0, 99],
  defense: [-99, 999],
  basePower: [-999, 999],
  coinPower: [-99, 99],
  coins: [0, 20],
  level: [-99, 999],
  weight: [0, 99],
  amount: [0, 99],
  resist: [0, 9.99],
  cost: [0, 99],
  mindCost: [0, 999],
  req: [0, 9],
} as const satisfies Record<string, readonly [number, number]>;

/** 硬幣畫幾枚：超過時只畫一枚加「× 數量」 */
export const COINS_DRAWN = 10;

/** 卡片尺寸：橫式改高度、直式改寬度（寬或高跟著內容長） */
export const SIZE = {
  height: { min: 700, max: 3000, step: 10, initial: 1000 },
  width: { min: 900, max: 3200, step: 10, initial: 1440 },
} as const;

/* ---------- 種類 ---------- */

export const CARD_KINDS = ['character', 'ultimate'] as const;
export type CardKind = (typeof CARD_KINDS)[number];

export const LAYOUTS = ['horizontal', 'vertical'] as const;
export type CardLayout = (typeof LAYOUTS)[number];

export const ATTACK_TYPES = ['slash', 'pierce', 'blunt'] as const;
export type AttackType = (typeof ATTACK_TYPES)[number];

/** 防禦技能的種類：擋下（防禦、可對抗的防禦）、躲開（閃避）、回擊（反擊、可對抗的反擊） */
export const GUARD_KINDS = ['guard', 'clash-guard', 'evade', 'counter', 'clash-counter'] as const;
export type GuardKind = (typeof GUARD_KINDS)[number];

export const SKILL_KINDS = ['attack', 'defense', 'passive', 'keyword', 'note'] as const;
export type SkillKind = (typeof SKILL_KINDS)[number];

/** 7 個屬性＋無屬性 */
export const ATTR_IDS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7'] as const;
export type AttrSlot = (typeof ATTR_IDS)[number];
export type AttrId = AttrSlot | 'none';
export const ATTR_COUNT = ATTR_IDS.length;

/** 素材包的屬性（檔名裡的名字，小寫） */
export const PACK_SINS = ['wrath', 'lust', 'sloth', 'gluttony', 'gloom', 'pride', 'envy'] as const;
export type PackSin = (typeof PACK_SINS)[number];

/** 奧義的等級：1～5、0＝未定 */
export const GRADES = [1, 2, 3, 4, 5, 0] as const;
export type Grade = (typeof GRADES)[number];

export const FRAMES = [1, 2, 3] as const;
export type FrameLevel = (typeof FRAMES)[number];

/* ---------- 資料 ---------- */

export type IconRef = string;

export interface Attribute {
  id: AttrSlot;
  name: string;
  color: string;
  /** 載入素材包時用哪一組屬性的圖（''＝不用素材包的圖） */
  pack: PackSin | '';
}

export interface Keyword {
  id: string;
  name: string;
  color: string;
  icon: IconRef;
  desc: string;
}

export interface Trait {
  text: string;
  /** 畫刪除線 */
  crossed: boolean;
}

export interface Requirement {
  label: string;
  /** 7 個屬性各要幾個 */
  counts: number[];
}

/** 卡上的一格（技能、被動、關鍵字說明、說明）。欄位攤平：換種類時其他欄位留著 */
export interface Skill {
  id: string;
  kind: SkillKind;
  /** 上方的小標（技能 1、被動…） */
  label: string;
  name: string;
  attr: AttrId;
  attack: AttackType;
  defense: GuardKind;
  /** 防禦技能：圖示區畫防禦類型的圖示 */
  defenseIcon: boolean;
  frame: FrameLevel;
  basePower: number;
  coinPower: number;
  coins: number;
  level: number;
  weight: number;
  amount: number;
  image: IconRef;
  desc: string;
  /** 被動的條件（兩列） */
  reqs: Requirement[];
  /** 關鍵字說明：哪一個關鍵字 */
  keywordId: string;
}

export interface Portrait {
  /** 資產庫的 id（自己上傳的立繪） */
  id: string | null;
  /** 在立繪框裡的位置（null＝蓋滿置中） */
  place: FramePlacement | null;
}

export interface Card {
  id: string;
  kind: CardKind;
  layout: CardLayout;
  /** 橫式的高度 */
  height: number;
  /** 直式的寬度 */
  width: number;
  name: string;
  title: string;
  /** 代表色（名字的底色等） */
  color: string;
  /** 角色圖示（淡淡地印在名字後面） */
  icon: IconRef;
  portrait: Portrait;
  /* 角色卡 */
  rarity: 1 | 2 | 3;
  traits: Trait[];
  hp: number;
  speedMin: number;
  speedMax: number;
  defense: number;
  stagger: string;
  /** 斬擊、突刺、打擊的倍率 */
  resist: number[];
  /* 奧義卡 */
  grade: Grade;
  mindCost: number;
  /** 7 個屬性的消耗 */
  costs: number[];
  /** 7 個屬性的倍率 */
  attrResist: number[];
  skills: Skill[];
}

export interface SkillCardDoc {
  cards: Card[];
  currentId: string;
  attrs: Attribute[];
  keywords: Keyword[];
}

/* ---------- 小工具 ---------- */

let seq = 0;
export function uid(prefix = 'x'): string {
  seq = (seq + 1) % 1679616;
  return `${prefix}${Date.now().toString(36)}${seq.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export const clampNum = (v: unknown, [min, max]: readonly [number, number], fallback: number) => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.min(max, Math.max(min, n));
};
const clampInt = (v: unknown, range: readonly [number, number], fallback: number) =>
  Math.round(clampNum(v, range, fallback));
/** 倍率：夾在 0～9.99、兩位小數 */
const clampRatio = (v: unknown, fallback: number) =>
  Math.round(clampNum(v, RANGE.resist, fallback) * 100) / 100;
export const cleanRatio = (v: number): number => clampRatio(v, 1);

/** 一行文字（去掉換行、限制長度） */
export const oneLine = (v: unknown, max: number, fallback = ''): string =>
  typeof v === 'string' ? v.replace(/[\r\n]+/g, ' ').slice(0, max) : fallback;
/** 多行文字（統一換行、限制長度） */
export const multiLine = (v: unknown, max: number, fallback = ''): string =>
  typeof v === 'string' ? v.replace(/\r\n?/g, '\n').slice(0, max) : fallback;

/** 關鍵字的名字：一行、不含方括號（說明裡用 [名字] 插入） */
export const cleanKeywordName = (v: unknown): string =>
  oneLine(v, LEN.keywordName).replace(/[[\]［］]/g, '');

const HEX = /^#[0-9a-f]{6}$/i;
export const cleanColor = (v: unknown, fallback: string): string =>
  typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : fallback;

const ICON_REF =
  /^(shape:[a-z0-9-]{1,30}|asset:[0-9a-z]{6,64}|mine:[0-9a-z]{6,64}|pack:[^\n]{1,200})$/;
export const cleanIcon = (v: unknown): IconRef =>
  typeof v === 'string' && ICON_REF.test(v) ? v : '';

const pick = <T extends string | number>(v: unknown, list: readonly T[], fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

const cleanId = (v: unknown, prefix: string): string =>
  typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : uid(prefix);

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** n 個數字（不足補 fallback、多的丟掉） */
function numList(v: unknown, n: number, clean: (x: unknown) => number, fallback: number): number[] {
  const src = arr(v);
  return Array.from({ length: n }, (_, i) => (i < src.length ? clean(src[i]) : fallback));
}

/* ---------- 預設 ---------- */

/** 本站的 7 個屬性（名稱與顏色可以改；素材包依順序對應） */
export function defaultAttrs(): Attribute[] {
  const base: [string, string][] = [
    ['火', '#b5432c'],
    ['土', '#b8692e'],
    ['雷', '#c99a12'],
    ['風', '#5d8a2e'],
    ['水', '#2f7486'],
    ['冰', '#2f5f9c'],
    ['闇', '#7a4a93'],
  ];
  return ATTR_IDS.map((id, i) => ({ id, name: base[i][0], color: base[i][1], pack: PACK_SINS[i] }));
}

/** 無屬性的顏色 */
export const NONE_COLOR = '#8a6a4a';

export const newRequirement = (label: string): Requirement => ({
  label,
  counts: Array(ATTR_COUNT).fill(0),
});

export function newSkill(kind: SkillKind, over: Partial<Skill> = {}): Skill {
  return {
    id: uid('s'),
    kind,
    label: '',
    name: '',
    attr: kind === 'attack' || kind === 'defense' ? 'a1' : 'none',
    attack: 'slash',
    defense: 'guard',
    defenseIcon: true,
    frame: 1,
    basePower: 3,
    coinPower: 2,
    coins: kind === 'defense' ? 1 : 2,
    level: 0,
    weight: 1,
    amount: 1,
    image: '',
    desc: '',
    reqs: [newRequirement('持有'), newRequirement('共鳴')],
    keywordId: '',
    ...over,
  };
}

export function newCard(kind: CardKind = 'character', over: Partial<Card> = {}): Card {
  const skills: Skill[] =
    kind === 'character'
      ? [
          newSkill('attack', { label: '技能 1', name: '第一招', amount: 3, coins: 1 }),
          newSkill('attack', { label: '技能 2', name: '第二招', attr: 'a5', amount: 2, coins: 2 }),
          newSkill('attack', {
            label: '技能 3',
            name: '第三招',
            attr: 'a3',
            amount: 1,
            coins: 3,
            frame: 2,
          }),
          newSkill('defense', { label: '防禦', name: '架式', attr: 'a6', coins: 1 }),
          newSkill('passive', { label: '被動', name: '被動' }),
          newSkill('passive', { label: '支援被動', name: '支援被動' }),
        ]
      : [
          newSkill('attack', { label: '奧義', name: '奧義', coins: 3, frame: 3 }),
          newSkill('attack', { label: '侵蝕', name: '侵蝕', coins: 3, frame: 3 }),
          newSkill('passive', { label: '被動', name: '被動' }),
        ];
  return {
    id: uid('c'),
    kind,
    layout: 'horizontal',
    height: SIZE.height.initial,
    width: SIZE.width.initial,
    name: '',
    title: '',
    color: '#d9c7a8',
    icon: '',
    portrait: { id: null, place: null },
    rarity: 1,
    traits: [],
    hp: 100,
    speedMin: 3,
    speedMax: 6,
    defense: 30,
    stagger: '60%',
    resist: [1, 1, 1],
    grade: 1,
    mindCost: 10,
    costs: kind === 'ultimate' ? [3, 0, 0, 0, 0, 0, 0] : Array(ATTR_COUNT).fill(0),
    attrResist: Array(ATTR_COUNT).fill(1),
    skills,
    ...over,
  };
}

/** 本站的範例關鍵字（名字、說明都是本站寫的） */
export function defaultKeywords(): Keyword[] {
  const k = (name: string, color: string, icon: string, desc: string): Keyword => ({
    id: uid('k'),
    name,
    color,
    icon,
    desc,
  });
  return [
    k('使用時', '#4fb3e0', '', ''),
    k('命中時', '#8cc152', '', ''),
    k('擲出正面時', '#8cc152', '', ''),
    k('燃燒', '#e8743b', 'shape:flame', '回合結束時受到等於層數的傷害，之後層數減半。'),
    k('流血', '#d64545', 'shape:drop', '每次行動之後受到等於層數的傷害，層數減 1。'),
    k('護盾', '#9aa9b5', 'shape:shield', '受到傷害時先扣護盾。回合結束時消失。'),
    k('力量提升', '#e0b83a', 'shape:up', '這一回合技能的威力加上層數。'),
    k('力量下降', '#9b6bc4', 'shape:down', '這一回合技能的威力減去層數。'),
    k('麻痺', '#d8c53a', 'shape:bolt', '下一回合的速度減少層數。'),
  ];
}

/** 開頁時的範例卡（名字、技能、說明都是本站寫的） */
export function exampleCard(keywords: readonly Keyword[]): Card {
  const kw = (name: string) => keywords.find((k) => k.name === name)?.id ?? '';
  const withReq = (label: string, attr: number, n: number): Requirement => {
    const r = newRequirement(label);
    r.counts[attr] = n;
    return r;
  };
  return newCard('character', {
    name: '莉絲',
    title: '拂曉的見習騎士',
    color: '#e3c99a',
    traits: [
      { text: '騎士團', crossed: false },
      { text: '見習', crossed: false },
    ],
    hp: 132,
    speedMin: 4,
    speedMax: 7,
    defense: 35,
    stagger: '65%',
    resist: [0.5, 1, 1.5],
    skills: [
      newSkill('attack', {
        label: '技能 1',
        name: '破曉斬',
        attr: 'a1',
        attack: 'slash',
        amount: 3,
        coins: 1,
        basePower: 4,
        coinPower: 4,
        desc: '[使用時] 給予目標 1 層[流血]。\n[硬幣1] [命中時] 再給予 1 層[流血]。',
      }),
      newSkill('attack', {
        label: '技能 2',
        name: '連環突刺',
        attr: 'a5',
        attack: 'pierce',
        amount: 2,
        coins: 2,
        basePower: 3,
        coinPower: 3,
        desc: '[擲出正面時] 給予目標 1 層[麻痺]。',
      }),
      newSkill('attack', {
        label: '技能 3',
        name: '燎原一擊',
        attr: 'a3',
        attack: 'blunt',
        amount: 1,
        coins: 3,
        basePower: 5,
        coinPower: 2,
        frame: 2,
        level: 2,
        desc: '[使用時] 自己得到 2 層[力量提升]。\n[硬幣3] [命中時] 給予目標 3 層[燃燒]。',
      }),
      newSkill('defense', {
        label: '防禦',
        name: '盾牆',
        attr: 'a6',
        defense: 'guard',
        coins: 1,
        basePower: 6,
        coinPower: 3,
        desc: '[使用時] 自己得到 3 層[護盾]。',
      }),
      newSkill('passive', {
        label: '被動',
        name: '越戰越勇',
        reqs: [withReq('持有', 0, 3), newRequirement('共鳴')],
        desc: '回合開始時，如果自己有[力量提升]，速度 +1。',
      }),
      newSkill('passive', {
        label: '支援被動',
        name: '後援',
        reqs: [newRequirement('持有'), withReq('共鳴', 4, 2)],
        desc: '速度最慢的同伴得到 1 層[護盾]。',
      }),
      newSkill('keyword', { keywordId: kw('流血') }),
    ],
  });
}

export function initialDoc(): SkillCardDoc {
  const keywords = defaultKeywords();
  const card = exampleCard(keywords);
  return {
    cards: [card],
    currentId: card.id,
    attrs: defaultAttrs(),
    keywords,
  };
}

/* ---------- 整理（讀檔、讀自動存檔） ---------- */

function normalizeSkill(raw: unknown, keywordIds: Set<string>): Skill {
  const o = obj(raw);
  const kind = pick(o.kind, SKILL_KINDS, 'attack');
  const base = newSkill(kind);
  const reqsRaw = arr(o.reqs);
  return {
    id: cleanId(o.id, 's'),
    kind,
    label: oneLine(o.label, LEN.label),
    name: oneLine(o.name, LEN.skillName),
    attr: pick(o.attr, [...ATTR_IDS, 'none'] as AttrId[], base.attr),
    attack: pick(o.attack, ATTACK_TYPES, 'slash'),
    defense: pick(o.defense, GUARD_KINDS, 'guard'),
    defenseIcon: typeof o.defenseIcon === 'boolean' ? o.defenseIcon : true,
    frame: pick(o.frame, FRAMES, 1),
    basePower: clampInt(o.basePower, RANGE.basePower, base.basePower),
    coinPower: clampInt(o.coinPower, RANGE.coinPower, base.coinPower),
    coins: clampInt(o.coins, RANGE.coins, base.coins),
    level: clampInt(o.level, RANGE.level, 0),
    weight: clampInt(o.weight, RANGE.weight, 1),
    amount: clampInt(o.amount, RANGE.amount, 1),
    image: cleanIcon(o.image),
    desc: multiLine(o.desc, LEN.desc),
    reqs: [0, 1].map((i) => {
      const r = obj(reqsRaw[i]);
      return {
        label: oneLine(r.label, LEN.reqLabel, base.reqs[i].label),
        counts: numList(r.counts, ATTR_COUNT, (x) => clampInt(x, RANGE.req, 0), 0),
      };
    }),
    keywordId: typeof o.keywordId === 'string' && keywordIds.has(o.keywordId) ? o.keywordId : '',
  };
}

/** 特徵：去頭尾空白，空的與重複的拿掉，最多 TRAIT_LIMIT 個 */
function cleanTraits(list: readonly unknown[]): Trait[] {
  const out: Trait[] = [];
  for (const t of list) {
    const x = obj(t);
    const text = oneLine(x.text, LEN.trait).trim();
    if (!text || out.some((o) => o.text === text)) continue;
    out.push({ text, crossed: x.crossed === true });
    if (out.length >= TRAIT_LIMIT) break;
  }
  return out;
}

function normalizeCard(raw: unknown, keywordIds: Set<string>): Card {
  const o = obj(raw);
  const kind = pick(o.kind, CARD_KINDS, 'character');
  const base = newCard(kind);
  const portrait = obj(o.portrait);
  const pid =
    typeof portrait.id === 'string' && /^[0-9a-z]{6,64}$/.test(portrait.id) ? portrait.id : null;
  const seen = new Set<string>();
  const skills = arr(o.skills)
    .slice(0, SKILL_LIMIT)
    .map((s) => normalizeSkill(s, keywordIds))
    .map((s) => {
      if (seen.has(s.id)) s.id = uid('s');
      seen.add(s.id);
      return s;
    });
  return {
    id: cleanId(o.id, 'c'),
    kind,
    layout: pick(o.layout, LAYOUTS, 'horizontal'),
    height: clampInt(o.height, [SIZE.height.min, SIZE.height.max], SIZE.height.initial),
    width: clampInt(o.width, [SIZE.width.min, SIZE.width.max], SIZE.width.initial),
    name: oneLine(o.name, LEN.cardName),
    title: oneLine(o.title, LEN.title),
    color: cleanColor(o.color, base.color),
    icon: cleanIcon(o.icon),
    portrait: {
      id: pid,
      place: pid && portrait.place ? normalizePlacement(portrait.place) : null,
    },
    rarity: pick(o.rarity, [1, 2, 3] as const, 1),
    traits: cleanTraits(arr(o.traits)),
    hp: clampInt(o.hp, RANGE.hp, base.hp),
    speedMin: clampInt(o.speedMin, RANGE.speed, base.speedMin),
    speedMax: clampInt(o.speedMax, RANGE.speed, base.speedMax),
    defense: clampInt(o.defense, RANGE.defense, base.defense),
    stagger: oneLine(o.stagger, LEN.stagger),
    resist: numList(o.resist, ATTACK_TYPES.length, (x) => clampRatio(x, 1), 1),
    grade: pick(o.grade, GRADES, 1),
    mindCost: clampInt(o.mindCost, RANGE.mindCost, base.mindCost),
    costs: numList(o.costs, ATTR_COUNT, (x) => clampInt(x, RANGE.cost, 0), 0),
    attrResist: numList(o.attrResist, ATTR_COUNT, (x) => clampRatio(x, 1), 1),
    skills,
  };
}

function normalizeAttrs(raw: unknown): Attribute[] {
  const src = arr(raw);
  const def = defaultAttrs();
  return def.map((d, i) => {
    const o = obj(src.find((x) => obj(x).id === d.id) ?? src[i]);
    return {
      id: d.id,
      name: oneLine(o.name, LEN.attrName, d.name).trim() || d.name,
      color: cleanColor(o.color, d.color),
      pack: o.pack === '' ? '' : pick(o.pack, PACK_SINS, d.pack),
    };
  });
}

function normalizeKeyword(raw: unknown): Keyword {
  const o = obj(raw);
  return {
    id: cleanId(o.id, 'k'),
    name: cleanKeywordName(o.name),
    color: cleanColor(o.color, '#e0d6c2'),
    icon: cleanIcon(o.icon),
    desc: multiLine(o.desc, LEN.keywordDesc),
  };
}

/**
 * 讀進來的資料（自動存檔、專案檔）整理成完整、合法的資料：缺的欄位補預設、超出範圍的夾回、看不懂的丟掉。
 * 沒有任何卡時放一張新的角色卡。
 */
export function normalizeDoc(raw: unknown): SkillCardDoc {
  const o = obj(raw);
  const kwSeen = new Set<string>();
  const keywords = (Array.isArray(o.keywords) ? o.keywords : defaultKeywords())
    .slice(0, KEYWORD_LIMIT)
    .map(normalizeKeyword)
    .map((k) => {
      if (kwSeen.has(k.id)) k.id = uid('k');
      kwSeen.add(k.id);
      return k;
    });
  const seen = new Set<string>();
  const cards = arr(o.cards)
    .slice(0, CARD_LIMIT)
    .map((c) => normalizeCard(c, kwSeen))
    .map((c) => {
      if (seen.has(c.id)) c.id = uid('c');
      seen.add(c.id);
      return c;
    });
  if (!cards.length) cards.push(newCard('character'));
  const currentId =
    typeof o.currentId === 'string' && cards.some((c) => c.id === o.currentId)
      ? o.currentId
      : cards[0].id;
  return { cards, currentId, attrs: normalizeAttrs(o.attrs), keywords };
}

/* ---------- 查詢與計算 ---------- */

export const currentCard = (d: SkillCardDoc): Card =>
  d.cards.find((c) => c.id === d.currentId) ?? d.cards[0];

export const isActive = (s: Pick<Skill, 'kind'>) => s.kind === 'attack' || s.kind === 'defense';
/** 回擊型的防禦（會造成傷害，要選攻擊類型） */
const STRIKING_GUARDS: ReadonlySet<GuardKind> = new Set<GuardKind>(['counter', 'clash-counter']);
export const guardStrikes = (g: GuardKind): boolean => STRIKING_GUARDS.has(g);
/** 這一格的威力旁畫攻擊類型（攻擊技能、回擊型的防禦技能）；其他防禦技能畫防禦類型 */
export const usesAttackType = (s: Pick<Skill, 'kind' | 'defense'>): boolean =>
  s.kind === 'attack' || (s.kind === 'defense' && guardStrikes(s.defense));

export type ResistGrade = 'immune' | 'endure' | 'normal' | 'weak' | 'fatal';

/**
 * 倍率的五個等級，由小到大查表、取第一個符合的：[上限, 含不含上限, 等級]。
 * 0.5 以下無效；0.5 到 1 之間耐受；剛好 1 普通；1 到 1.5 之間弱點；1.5 以上致命。
 */
const RESIST_SCALE: readonly (readonly [number, boolean, ResistGrade])[] = [
  [0.5, true, 'immune'],
  [1, false, 'endure'],
  [1, true, 'normal'],
  [1.5, false, 'weak'],
  [Number.POSITIVE_INFINITY, true, 'fatal'],
];

export function resistGrade(ratio: number): ResistGrade {
  const hit = RESIST_SCALE.find(([limit, closed]) => ratio < limit || (closed && ratio === limit));
  return hit ? hit[2] : 'fatal';
}

/** 卡上（固定深色底）的等級顏色：DESIGN 深色主題的語意色（success、accent、text-muted、warning、danger） */
export const GRADE_CARD_COLORS: Record<ResistGrade, string> = {
  immune: '#7fcf9a',
  endure: '#b79ce0',
  normal: '#aba59d',
  weak: '#f0c36d',
  fatal: '#f2877e',
};

/** 介面上（跟著深淺主題）的等級顏色：同一組語意色的 token 類別 */
export const GRADE_UI_CLASSES: Record<ResistGrade, string> = {
  immune: 'text-success',
  endure: 'text-accent',
  normal: 'text-muted',
  weak: 'text-warning',
  fatal: 'text-danger',
};

/** 有正負號的數字：+3、-2、+0 */
export const signed = (n: number): string => (n < 0 ? `${n}` : `+${n}`);

/** 倍率的顯示：×1、×1.5、×0.25 */
export const ratioText = (n: number): string => `×${Number(n.toFixed(2))}`;

/** 屬性的資料（無屬性另外給） */
export function attrOf(
  attrs: readonly Attribute[],
  id: AttrId,
): { name: string; color: string; pack: PackSin | '' | 'none' } {
  if (id === 'none') return { name: '無屬性', color: NONE_COLOR, pack: 'none' };
  const a = attrs.find((x) => x.id === id);
  return a ?? { name: '', color: NONE_COLOR, pack: '' };
}

/** 卡片用到的所有圖（立繪＋各種 IconRef；給讀圖、專案檔用） */
export function cardRefs(card: Card): IconRef[] {
  const out: IconRef[] = [];
  if (card.icon) out.push(card.icon);
  if (card.portrait.id) out.push(`asset:${card.portrait.id}`);
  for (const s of card.skills) if (s.image) out.push(s.image);
  return out;
}

/** 資料裡用到的所有 IconRef */
export function docRefs(d: SkillCardDoc): IconRef[] {
  const out = d.cards.flatMap(cardRefs);
  for (const k of d.keywords) if (k.icon) out.push(k.icon);
  return out;
}

/** 某種前綴的 id（asset:、mine:） */
export function refIds(refs: Iterable<IconRef>, prefix: 'asset' | 'mine'): string[] {
  const p = `${prefix}:`;
  const out = new Set<string>();
  for (const r of refs) if (r.startsWith(p)) out.add(r.slice(p.length));
  return [...out];
}

/** 卡片的檔名主體 */
export function cardFileStem(card: Card, index: number): string {
  const name = card.name.trim();
  return name || `技能卡${index + 1}`;
}
