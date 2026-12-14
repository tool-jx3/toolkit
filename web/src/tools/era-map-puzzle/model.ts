/**
 * 雙時代地圖謎題的資料（規格 docs/refactor/specs/era-map-puzzle.md 第 3 節）。
 *
 * - 一份題目＝答案、先開口的人、線索的種類、標題與兩個時代名、6 組地點（A、B 各一個房間名，時之痕跡時另有兩個詞）、
 *   路線（6 個地點的順序）、假的數字與假的「下一個」、地圖（內建平面圖或自己的圖）、地點牌的位置、紙的配色、故事。
 * - 地點牌的位置是地圖範圍裡的比例（0～1，牌的中心）；B 的位置 null＝和 A 連動。
 * - 圖片存在資產庫（core/assets），資料只記 id、檔名、尺寸。
 * - 存檔、專案檔讀回來的東西都是任何人都能改的輸入，一律經過 normalizeDoc 整理。
 * - 第二批（2026-12-13）：story 的 autoUnlock（玩家的 HTML 有號碼鎖）與 effect（開鎖的演出 6 種）有了介面（規格 F100～F102）。
 * - 第三批（2026-12-13）：paper.finish（每一邊的紙質、日曬、污漬、摺痕，規格 F110～F113）、marks（跨時代的記號與痕跡，F114）、
 *   uv（UV 隱形墨水，F115）。資料版本照樣是 1，舊的存檔補預設值（D24）。
 */

export const TOOL_ID = 'era-map-puzzle';
/** 專案檔與自動存檔的資料版本 */
export const DATA_VERSION = 1;

/** 0＝A、1＝B */
export type Side = 0 | 1;
export const SIDES: readonly Side[] = [0, 1];
export const sideLetter = (s: Side): 'A' | 'B' => (s === 0 ? 'A' : 'B');
export const otherSide = (s: Side): Side => (s === 0 ? 1 : 0);

/** 地點的組數（固定 6 組，同原作） */
export const PLACE_COUNT = 6;
export const PLACE_INDEXES: readonly number[] = [0, 1, 2, 3, 4, 5];

/** 答案的位數 */
export const ANSWER_MIN = 3;
export const ANSWER_MAX = 6;
/** 答案欄最多收幾個字（整理之前） */
export const ANSWER_INPUT_MAX = 128;

export type ClueKind = 'emblem' | 'trace' | 'position';
export const CLUE_KINDS: readonly ClueKind[] = ['emblem', 'trace', 'position'];

export type PlanKind = 'manor' | 'school' | 'station';

/** 開鎖的演出（規格 F101；動畫本站自己設計，reveal.ts） */
export type EffectKind = 'none' | 'envelope' | 'phone' | 'door' | 'fade' | 'letter';
export const EFFECT_KINDS: readonly EffectKind[] = [
  'none',
  'envelope',
  'phone',
  'door',
  'fade',
  'letter',
];
export const PLAN_KINDS: readonly PlanKind[] = ['manor', 'school', 'station'];

/** 紙的配色組數（themes.ts） */
export const THEME_COUNT = 3;

/** 紙質（規格 F110；畫法在 `@/core/paperTexture`）：原色＋5 種 */
export type SheetTexture = 'none' | 'parchment' | 'washi' | 'fine' | 'noise' | 'grid';
export const SHEET_TEXTURES: readonly SheetTexture[] = [
  'none',
  'parchment',
  'washi',
  'fine',
  'noise',
  'grid',
];

/** 摺痕（規格 F112）：無、對折、十字折、捲過 */
export type SheetFold = 'none' | 'half' | 'cross' | 'curl';
export const SHEET_FOLDS: readonly SheetFold[] = ['none', 'half', 'cross', 'curl'];

/** 一邊的紙（規格 F110～F113） */
export interface SheetFinish {
  texture: SheetTexture;
  /** 日曬傷損 0～100 */
  sun: number;
  /** 污漬 0～100 */
  stain: number;
  fold: SheetFold;
  /** 老化的亂數種子（「換一種」重抽） */
  seed: number;
}

export const blankFinish = (seed: number): SheetFinish => ({
  texture: 'none',
  sun: 0,
  stain: 0,
  fold: 'none',
  seed,
});

/** 跨時代的記號（規格 F114）：在一個時代留下記號，另一個時代的同一個地方看得到它的痕跡 */
export type MarkKind = 'none' | 'circle' | 'note' | 'rain' | 'tape' | 'ink' | 'burn';
export const MARK_KINDS: readonly MarkKind[] = [
  'none',
  'circle',
  'note',
  'rain',
  'tape',
  'ink',
  'burn',
];

export interface PlaceMark {
  kind: MarkKind;
  /** 便利貼上的字（其他種類不用） */
  text: string;
}

export interface CrossMarks {
  /** 記號畫在哪一邊（痕跡在另一邊）；1＝B→A（過去留下、現在看到） */
  from: Side;
  /** 6 個地點各一個 */
  list: PlaceMark[];
}

/** 地點牌的中心（地圖範圍裡的比例 0～1） */
export type Pin = [number, number];

export interface MapImage {
  id: string;
  name: string;
  width: number;
  height: number;
}

/** 不在路線上的牌：假的數字（一位數）與假的「下一個」（別的地點，不會是自己） */
export interface Decoy {
  digit: string;
  next: number;
}

export interface StoryFields {
  /** 導入（GM 台本；第二批也放進 PL 用 HTML） */
  intro: string;
  /** 共用的結局 */
  ending: string;
  /** 各自的結局（A、B） */
  endings: [string, string];
  separateEndings: boolean;
  /** 最直接的提示（4 段提示的最後一段；空白＝起點在兩張圖上各是哪一間） */
  hint: string;
  /** GM 備忘（不放進給 PL 的檔案） */
  notes: string;
  /** 玩家的 HTML 有號碼鎖：輸入正確的號碼後顯示自己的結局（開著時結局不能空白；規格 F102） */
  autoUnlock: boolean;
  /** 開鎖的演出（規格 F101） */
  effect: EffectKind;
}

export interface Doc {
  title: string;
  /** 兩個時代名（A、B） */
  eras: [string, string];
  /** 答案（整理過的輸入；不是 3～6 位數時檢算報錯） */
  answer: string;
  /** 先開口的人 */
  first: Side;
  clue: ClueKind;
  /** 房間名：rooms[side][place] */
  rooms: [string[], string[]];
  /** 時之痕跡的詞：traces[side][place] */
  traces: [string[], string[]];
  /** 6 個地點的順序（0～5 各一次）；路線取前面答案位數個 */
  order: number[];
  /** 假的數字與「下一個」：decoys[side][place] */
  decoys: [Decoy[], Decoy[]];
  map: {
    plan: PlanKind;
    /** 自己的圖：A、B（同一張時兩邊共用；null＝那一邊用內建平面圖） */
    images: [MapImage | null, MapImage | null];
    /** 疊在圖上的紙色（%） */
    tint: number;
  };
  pins: {
    /** 牌的大小（%） */
    size: number;
    a: Pin[];
    /** null＝和 A 連動 */
    b: Pin[] | null;
    /** 原位（吸附與「回到原位」）：A、B */
    homes: [Pin[], Pin[]];
  };
  paper: {
    /** 配色組（0～THEME_COUNT−1） */
    theme: number;
    /** 對調 A、B 的紙 */
    swapped: boolean;
    /** 每一邊的紙質、日曬、污漬、摺痕（A、B；第三批） */
    finish: [SheetFinish, SheetFinish];
  };
  /** 跨時代的記號與痕跡（第三批） */
  marks: CrossMarks;
  /** UV 隱形墨水：每人一則（A、B；空白＝沒有；第三批） */
  uv: [string, string];
  story: StoryFields;
  /** 算 FILE 代碼用的亂數（新題目時產生；範例固定） */
  salt: string;
}

/* ---------- 版面（整張 1440 × 1656，數值照原作） ---------- */

export const SHEET_W = 1440;
export const SHEET_H = 1656;
/** 地圖的範圍 */
export const MAP_BOX = { x: 58, y: 308, w: 1324, h: 844 } as const;
/** 100% 時牌的大小；時之痕跡的牌高一點 */
export const CARD_W = 380;
export const CARD_H = 206;
export const CARD_H_TRACE = 220;
/** 判斷牌重疊時留的間隔（px） */
export const CARD_GAP = 3;
/** 牌的大小（%）：範圍、預設、放了自己的圖時 */
export const SIZE_MIN = 48;
export const SIZE_MAX = 110;
export const SIZE_DEFAULT = 100;
export const SIZE_WITH_IMAGE = 70;
/** 「配合圖片排列」時牌的大小上限（%） */
export const SIZE_ARRANGE_MAX = 70;
/** 小於這個大小（%）或房間名超過這個字數時提醒字太小 */
export const SIZE_SMALL = 65;
export const ROOM_NAME_LONG = 7;
/** 疊色（%） */
export const TINT_MAX = 90;
export const TINT_DEFAULT = 24;
/** 兩張圖的長寬比差多少以上時提醒 */
export const ASPECT_TOLERANCE = 0.03;
/** 自己的圖：長邊縮到這個大小以內 */
export const IMAGE_MAX_SIDE = 2400;
/** 方向鍵移動牌：一下幾 px（Shift 時） */
export const NUDGE = 2;
export const NUDGE_SHIFT = 12;
/** 吸附原位的距離（螢幕 px；觸控時大一點）；吸住之後拖開要多這麼多才脫離 */
export const SNAP_RADIUS = 10;
export const SNAP_RADIUS_TOUCH = 16;
export const SNAP_RELEASE = 5;
/** 復原步數（同原作） */
export const HISTORY_LIMIT = 48;

/** 欄位的字數上限 */
export const LIMITS = {
  title: 30,
  era: 20,
  room: 12,
  trace: 14,
  story: 2000,
  /** 便利貼的字（同原作） */
  note: 10,
  /** UV 隱形墨水（同原作） */
  uv: 80,
} as const;

/** 預設位置：3 欄 × 2 列 */
export function defaultPins(): Pin[] {
  return PLACE_INDEXES.map((i) => [0.17 + (i % 3) * 0.33, 0.243 + Math.floor(i / 3) * 0.514]);
}

export const copyPins = (list: readonly Pin[]): Pin[] => list.map(([u, v]) => [u, v]);

/** 這份題目用到的圖片 id（不重複） */
export function docImageIds(d: Doc): string[] {
  const out: string[] = [];
  for (const im of d.map.images) if (im && !out.includes(im.id)) out.push(im.id);
  return out;
}

/* ---------- 整理（存檔、專案檔、範例都經過這裡） ---------- */

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const text = (v: unknown, max: number, fallback = ''): string =>
  Array.from(typeof v === 'string' ? v : fallback)
    .slice(0, max)
    .join('');

const singleLine = (v: unknown, max: number, fallback = ''): string =>
  Array.from((typeof v === 'string' ? v : fallback).replace(/[\r\n\t]+/g, ' '))
    .slice(0, max)
    .join('');

const num = (v: unknown, lo: number, hi: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;

function textList(v: unknown, max: number, fallback: readonly string[]): string[] {
  if (!Array.isArray(v)) return PLACE_INDEXES.map((i) => singleLine(fallback[i], max));
  return PLACE_INDEXES.map((i) => singleLine(v[i], max));
}

function pinList(v: unknown): Pin[] | null {
  if (!Array.isArray(v) || v.length !== PLACE_COUNT) return null;
  const out: Pin[] = [];
  for (const p of v) {
    if (!Array.isArray(p) || p.length !== 2) return null;
    const [u, w] = p;
    if (typeof u !== 'number' || typeof w !== 'number') return null;
    if (!Number.isFinite(u) || !Number.isFinite(w)) return null;
    out.push([Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, w))]);
  }
  return out;
}

function orderOf(v: unknown): number[] {
  if (
    Array.isArray(v) &&
    v.length === PLACE_COUNT &&
    v.every((x) => Number.isInteger(x) && x >= 0 && x < PLACE_COUNT) &&
    new Set(v).size === PLACE_COUNT
  )
    return [...(v as number[])];
  return [...PLACE_INDEXES];
}

function decoyRow(v: unknown): Decoy[] {
  const src = Array.isArray(v) ? v : [];
  return PLACE_INDEXES.map((i) => {
    const x = isObj(src[i]) ? (src[i] as Record<string, unknown>) : {};
    const digit = typeof x.digit === 'string' && /^[0-9]$/.test(x.digit) ? x.digit : '0';
    const next =
      Number.isInteger(x.next) && (x.next as number) >= 0 && (x.next as number) < PLACE_COUNT
        ? (x.next as number)
        : (i + 1) % PLACE_COUNT;
    /* 「下一個」不可以指向自己 */
    return { digit, next: next === i ? (i + 1) % PLACE_COUNT : next };
  });
}

function imageRef(v: unknown): MapImage | null {
  if (!isObj(v)) return null;
  const id = typeof v.id === 'string' && /^[\w-]{1,128}$/.test(v.id) ? v.id : '';
  const width = num(v.width, 0, 1e6, 0);
  const height = num(v.height, 0, 1e6, 0);
  if (!id || width < 1 || height < 1) return null;
  return { id, name: text(v.name, 200), width: Math.round(width), height: Math.round(height) };
}

/** 新題目的 salt（FILE 代碼用；不是祕密，只讓不同題目的代碼不同） */
export function newSalt(): string {
  const a = new Uint32Array(2);
  globalThis.crypto.getRandomValues(a);
  return `${a[0].toString(36)}${a[1].toString(36)}`;
}

function finishOf(v: unknown, fallback: SheetFinish): SheetFinish {
  const o = isObj(v) ? v : {};
  return {
    texture: SHEET_TEXTURES.includes(o.texture as SheetTexture)
      ? (o.texture as SheetTexture)
      : 'none',
    sun: Math.round(num(o.sun, 0, 100, 0)),
    stain: Math.round(num(o.stain, 0, 100, 0)),
    fold: SHEET_FOLDS.includes(o.fold as SheetFold) ? (o.fold as SheetFold) : 'none',
    seed: Math.round(num(o.seed, 1, 999_999, fallback.seed)),
  };
}

function markOf(v: unknown): PlaceMark {
  const o = isObj(v) ? v : {};
  return {
    kind: MARK_KINDS.includes(o.kind as MarkKind) ? (o.kind as MarkKind) : 'none',
    text: singleLine(o.text, LIMITS.note),
  };
}

/**
 * 整理任意輸入成一份完整的題目；fallback 是缺欄位時用的值（通常是範例 1）。
 * 不認得的欄位丟掉；範圍外的數字夾到範圍內；房間名等文字去掉換行、截到上限。
 */
export function normalizeDoc(raw: unknown, fallback: Doc): Doc {
  const r = isObj(raw) ? raw : {};
  const map = isObj(r.map) ? r.map : {};
  const rawPins = isObj(r.pins) ? r.pins : {};
  const rawPaper = isObj(r.paper) ? r.paper : {};
  const rawFinish = Array.isArray(rawPaper.finish) ? rawPaper.finish : [];
  const rawMarks = isObj(r.marks) ? r.marks : {};
  const rawMarkList = Array.isArray(rawMarks.list) ? rawMarks.list : [];
  const rawUv = Array.isArray(r.uv) ? r.uv : [];
  const rawStory = isObj(r.story) ? r.story : {};
  const eras = Array.isArray(r.eras) ? r.eras : [];
  const rooms = Array.isArray(r.rooms) ? r.rooms : [];
  const traces = Array.isArray(r.traces) ? r.traces : [];
  const rawDecoys = Array.isArray(r.decoys) ? r.decoys : [];
  const images = Array.isArray(map.images) ? map.images : [];
  const homes = Array.isArray(rawPins.homes) ? rawPins.homes : [];
  const endings = Array.isArray(rawStory.endings) ? rawStory.endings : [];
  const clue = CLUE_KINDS.includes(r.clue as ClueKind) ? (r.clue as ClueKind) : fallback.clue;
  const a = pinList(rawPins.a) ?? copyPins(fallback.pins.a);
  /* 「只看位置」一定連動（兩邊的位置要相同才說得出位置） */
  const b = clue === 'position' ? null : pinList(rawPins.b);
  const answer = (typeof r.answer === 'string' ? r.answer : fallback.answer).slice(
    0,
    ANSWER_INPUT_MAX,
  );
  return {
    title: singleLine(r.title, LIMITS.title, fallback.title),
    eras: [
      singleLine(eras[0], LIMITS.era, fallback.eras[0]),
      singleLine(eras[1], LIMITS.era, fallback.eras[1]),
    ],
    answer: answer.replace(/[\r\n]/g, ''),
    first: r.first === 1 ? 1 : 0,
    clue,
    rooms: [
      textList(rooms[0], LIMITS.room, fallback.rooms[0]),
      textList(rooms[1], LIMITS.room, fallback.rooms[1]),
    ],
    traces: [
      textList(traces[0], LIMITS.trace, fallback.traces[0]),
      textList(traces[1], LIMITS.trace, fallback.traces[1]),
    ],
    order: orderOf(r.order),
    decoys: [decoyRow(rawDecoys[0]), decoyRow(rawDecoys[1])],
    map: {
      plan: PLAN_KINDS.includes(map.plan as PlanKind) ? (map.plan as PlanKind) : 'manor',
      images: [imageRef(images[0]), imageRef(images[1])],
      tint: Math.round(num(map.tint, 0, TINT_MAX, TINT_DEFAULT)),
    },
    pins: {
      size: Math.round(num(rawPins.size, SIZE_MIN, SIZE_MAX, SIZE_DEFAULT)),
      a,
      b,
      homes: [pinList(homes[0]) ?? copyPins(a), pinList(homes[1]) ?? copyPins(b ?? a)],
    },
    paper: {
      theme: Math.round(num(rawPaper.theme, 0, THEME_COUNT - 1, 0)),
      swapped: rawPaper.swapped === true,
      finish: [
        finishOf(rawFinish[0], fallback.paper.finish[0]),
        finishOf(rawFinish[1], fallback.paper.finish[1]),
      ],
    },
    marks: {
      from: rawMarks.from === 0 ? 0 : 1,
      list: PLACE_INDEXES.map((i) => markOf(rawMarkList[i])),
    },
    uv: [text(rawUv[0], LIMITS.uv), text(rawUv[1], LIMITS.uv)],
    story: {
      intro: text(rawStory.intro, LIMITS.story),
      ending: text(rawStory.ending, LIMITS.story),
      endings: [text(endings[0], LIMITS.story), text(endings[1], LIMITS.story)],
      separateEndings: rawStory.separateEndings === true,
      hint: text(rawStory.hint, LIMITS.story),
      notes: text(rawStory.notes, LIMITS.story),
      autoUnlock: rawStory.autoUnlock !== false,
      effect: EFFECT_KINDS.includes(rawStory.effect as EffectKind)
        ? (rawStory.effect as EffectKind)
        : 'none',
    },
    salt:
      typeof r.salt === 'string' && /^[\w-]{1,40}$/.test(r.salt) ? r.salt : fallback.salt || 'x',
  };
}
