/** 遊戲資料（`data/*.json`，由 `web/scripts/limbus-mirror/build.mjs` 產生）與它的型別 */
import eventRows from './data/events.json';
import fusionRows from './data/fusions.json';
import giftRows from './data/gifts.json';
import graceRows from './data/graces.json';
import packRows from './data/packs.json';
import statusRows from './data/statuses.json';
import trialRows from './data/trials.json';

export interface Gift {
  id: number;
  /** 名稱 */
  n: string;
  /** 關鍵字：`KEYWORDS` 的第幾個 */
  k: number;
  /** 等級 1～5 */
  t: number;
  /** 罪孽屬性：`SINS` 的第幾個 */
  s: number;
  /** 價格（經費） */
  c?: number;
  /** 只在困難以上 */
  h?: 1;
  /** 可以當起始飾品 */
  b?: 1;
  /** 可以花星芒觀測 */
  o?: 1;
  /** 商店會賣 */
  y?: 1;
  /** 合成．出售專用（殘影） */
  m?: 1;
  /** 由這個詛咒飾品變成：帶著打贏 6 場 */
  u?: number;
  /** 其他名稱（英、韓、日、另一套中文），用「｜」分開 */
  a: string;
  /** 效果：一般、＋、＋＋。`[狀態]`、`«這一級變強的部分»` */
  d: string[];
}

/** `r`：任一組配方都可以；`need`：每一組要幾個、從哪些裡面選 */
export type Fusion =
  | { g: number; r: number[][]; need?: undefined }
  | { g: number; need: number[][]; r?: undefined };

export interface Boss {
  n: string;
  /** 受到的傷害倍率：斬擊、突刺、打擊 */
  p?: number[];
  /** 受到的傷害倍率：七種罪孽 */
  s?: number[];
}

export interface Pack {
  id: number;
  n: string;
  a: string;
  /** 普通、困難的第幾層 */
  N: number[];
  H: number[];
  /** 平行疊加（6～10 層）、極限平行疊加（11～15 層） */
  I: number;
  X: number;
  /** 遊戲標成高難度 */
  dif: number;
  /** 專屬飾品 */
  g: number[];
  /** 打完一定會給的飾品 */
  r?: number[];
  b: Boss[];
  /** 會遇到的一般事件 */
  e: number[];
}

export interface EventOption {
  /** 選項文字 */
  m: string;
  /** 要有什麼才能選 */
  w?: string;
  /** 判定：[目標值（0＝不知道）, ...優勢罪孽] */
  c?: number[];
  /** 判定加成：[誰, 加多少] */
  b?: [string, number][];
  /** 結果；有判定時是成功的結果 */
  y?: string[];
  /** 失敗的結果 */
  f?: string[];
  /** 接著到哪一頁 */
  x?: number;
  /** 遊戲自己的提示 */
  h?: string;
}

export interface MirrorEvent {
  id: number;
  n?: string;
  /** 名稱是本站取的（遊戲沒有名稱） */
  u?: 1;
  /** 頭目戰裡的選擇 */
  z?: 1;
  /** 是哪個事件的後續 */
  r?: number;
  /** 開頭的一兩句 */
  d: string;
  /** 韓文名稱（搜尋用） */
  a?: string;
  /** 專屬於哪些卡包 */
  p?: number[];
  o: EventOption[];
}

export interface Grace {
  n: string;
  /** 第一級要幾個星芒；第二、三級是兩倍、三倍 */
  c: number;
  l: string[][];
}

export const KEYWORDS = [
  '燒傷',
  '流血',
  '震顫',
  '破裂',
  '沉淪',
  '呼吸法',
  '充能',
  '斬擊',
  '突刺',
  '打擊',
  '泛用',
] as const;
export const SINS = ['暴怒', '色慾', '怠惰', '暴食', '憂鬱', '傲慢', '嫉妒'] as const;
export const DAMAGE = ['斬擊', '突刺', '打擊'] as const;

export const GIFTS = giftRows as Gift[];
export const FUSIONS = fusionRows as Fusion[];
export const PACKS = packRows as Pack[];
export const EVENTS = eventRows as unknown as MirrorEvent[];
export const GRACES = graceRows as Grace[];
/** 苦難：[打完第幾層的頭目之後, 名稱, 效果] */
export const TRIALS = trialRows as [number, string, string][];
export const STATUSES = new Map(statusRows as [string, string][]);

export const giftById = new Map(GIFTS.map((g) => [g.id, g]));
export const packById = new Map(PACKS.map((p) => [p.id, p]));
export const eventById = new Map(EVENTS.map((e) => [e.id, e]));
export const fusionOf = new Map(FUSIONS.map((f) => [f.g, f]));

/** 一次配方要的所有飾品（好幾種配方時全部合起來） */
export const materialsOf = (f: Fusion): number[] => [
  ...new Set(f.need ? f.need.flatMap((x) => x.slice(1)) : f.r.flat()),
];

/** 被別頁接著的那些頁：跟著原本的事件一起看，不單獨列出來 */
const followUps = new Set(
  EVENTS.flatMap((e) => e.o.flatMap((o) => (o.x && o.x !== e.id ? [o.x] : []))),
);
export const mainEvents = EVENTS.filter((e) => !e.r && !followUps.has(e.id));

/** 一個事件與它後面每一頁 */
export function eventPages(root: MirrorEvent): MirrorEvent[] {
  const out: MirrorEvent[] = [];
  const add = (e: MirrorEvent | undefined) => {
    if (!e || out.includes(e)) return;
    out.push(e);
    for (const o of e.o) if (o.x) add(eventById.get(o.x));
  };
  add(root);
  for (const e of EVENTS) if (e.r === root.id) add(e);
  return out;
}

const GIFT_TOKEN = /\{g:(\d+)\}/g;
export const giftsIn = (lines: readonly string[] | undefined): number[] =>
  (lines ?? []).flatMap((line) => [...line.matchAll(GIFT_TOKEN)].map((m) => Number(m[1])));

const eventGifts = new Map<number, number[]>(
  mainEvents.map((e) => [
    e.id,
    [
      ...new Set(
        eventPages(e).flatMap((p) => p.o.flatMap((o) => [...giftsIn(o.y), ...giftsIn(o.f)])),
      ),
    ],
  ]),
);
export const giftsOfEvent = (id: number): number[] => eventGifts.get(id) ?? [];

/** 反過來查：飾品從哪裡來 */
export interface Sources {
  /** 專屬於這些卡包 */
  packs: Pack[];
  /** 打完這些卡包一定會給 */
  rewards: Pack[];
  events: MirrorEvent[];
  fusion?: Fusion;
  /** 可以拿來合成這些 */
  usedIn: Fusion[];
}
const sourceCache = new Map<number, Sources>();
export function sourcesOf(id: number): Sources {
  let found = sourceCache.get(id);
  if (!found) {
    found = {
      packs: PACKS.filter((p) => p.g.includes(id)),
      rewards: PACKS.filter((p) => p.r?.includes(id)),
      events: mainEvents.filter((e) => giftsOfEvent(e.id).includes(id)),
      fusion: fusionOf.get(id),
      usedIn: FUSIONS.filter((f) => materialsOf(f).includes(id)),
    };
    sourceCache.set(id, found);
  }
  return found;
}

/** 卡包裡會遇到的事件：專屬的在前 */
export const eventsOfPack = (p: Pack): { own: MirrorEvent[]; common: MirrorEvent[] } => ({
  own: mainEvents.filter((e) => e.p?.includes(p.id)),
  common: mainEvents.filter((e) => p.e.includes(e.id) && !e.p?.includes(p.id)),
});
/** 一般事件會在哪些卡包遇到 */
export const packsOfEvent = (e: MirrorEvent): Pack[] =>
  e.p ? e.p.flatMap((id) => packById.get(id) ?? []) : PACKS.filter((p) => p.e.includes(e.id));
