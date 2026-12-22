/**
 * 地點關係圖的資料（規格第 2 節）：頁（樓層或區域）→ 地點、符號、塗鴉、背景圖；路線放在最外層，兩端可以在不同頁
 * （地點搬到別頁時路線跟著變成跨頁的連結）。編號不存：照頁與地點的順序數（`placeNumbers`）。
 */
import type { AssetImageRef } from '@/core/assets';
import type { FontSource, FontValue } from '@/core/fonts';

export const TOOL_ID = 'point-map';
export const DATA_VERSION = 1;
export const HISTORY_LIMIT = 80;

export interface Pt {
  x: number;
  y: number;
}

export const SHAPES = [
  'rect',
  'round',
  'ellipse',
  'hexagon',
  'octagon',
  'diamond',
  'poly',
] as const;
export type ShapeId = (typeof SHAPES)[number];

export const KINDS = ['walk', 'door', 'locked', 'secret', 'stairs', 'ride'] as const;
export type RouteKind = (typeof KINDS)[number];

/** both＝雙向；go＝只能從 a 到 b；back＝只能從 b 到 a */
export const WAYS = ['both', 'go', 'back'] as const;
export type RouteWay = (typeof WAYS)[number];

/** 跨頁的連結從 a 看過去的方向；auto＝照兩頁的名稱（2F、B1、地下室…）猜 */
export const HEADINGS = ['auto', 'up', 'down', 'side'] as const;
export type Heading = (typeof HEADINGS)[number];

export const STYLES = ['cutout', 'notebook', 'metro', 'chalk', 'line'] as const;
export type StyleId = (typeof STYLES)[number];

export const SYMBOLS = [
  'stairs',
  'ladder',
  'door',
  'key',
  'chest',
  'skull',
  'eye',
  'footprints',
  'fire',
  'water',
  'tree',
  'web',
  'phone',
  'book',
  'lamp',
  'car',
  'compass',
  'arrow',
  'cross',
  'star',
  'alert',
  'question',
] as const;
export type SymbolId = (typeof SYMBOLS)[number];

/** 塗鴉與符號的顏色：墨色、強調色、淡色 */
export const INKS = ['ink', 'accent', 'soft'] as const;
export type InkId = (typeof INKS)[number];

/** 地點的顏色有幾種（實際的顏色由配色決定） */
export const TONES = 6;

export interface Person {
  id: string;
  name: string;
  /** 一行數值 */
  stats: string;
}

export interface Place {
  id: string;
  name: string;
  shape: ShapeId;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 多邊形的角（0～1，相對於外框）；只有 shape＝'poly' 時用 */
  corners?: [number, number][];
  tone: number;
  /** 給玩家的描述 */
  text: string;
  /** GM 的備註 */
  memo: string;
  people: Person[];
  tags: string[];
  /** 未公開：玩家版沒有這個地點 */
  secret: boolean;
}

export interface Route {
  id: string;
  a: string;
  b: string;
  kind: RouteKind;
  label: string;
  way: RouteWay;
  heading: Heading;
  /** 彎折的點（同一頁才有意義） */
  bends: Pt[];
  memo: string;
  secret: boolean;
}

export interface Mark {
  id: string;
  symbol: SymbolId;
  /** 中心 */
  x: number;
  y: number;
  /** 邊長 */
  size: number;
  /** 角度（度） */
  turn: number;
  ink: InkId;
  secret: boolean;
}

export interface Doodle {
  id: string;
  /** x1, y1, x2, y2…（整數） */
  pts: number[];
  width: number;
  ink: InkId;
  secret: boolean;
}

export interface Backdrop {
  image: AssetImageRef;
  /** 左上角 */
  x: number;
  y: number;
  /** 1＝原尺寸 */
  scale: number;
  opacity: number;
  /** 只在 GM 版 */
  secret: boolean;
}

export interface Page {
  id: string;
  name: string;
  /** 給玩家的說明 */
  text: string;
  memo: string;
  secret: boolean;
  w: number;
  h: number;
  places: Place[];
  marks: Mark[];
  doodles: Doodle[];
  backdrop: Backdrop | null;
}

/** 自己改的顏色（沒有時照配色） */
export const COLOR_KEYS = ['ground', 'route', 'ink', 'accent'] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];

export interface Look {
  style: StyleId;
  /** 每種風格記住自己選的配色 */
  palette: Partial<Record<StyleId, string>>;
  colors: Partial<Record<ColorKey, string>>;
  /** null＝照風格 */
  nameFont: FontValue | null;
  textFont: FontValue | null;
  nameSize: number;
  /** 路線的粗細（倍） */
  weight: number;
  /** 印地圖標題與頁名 */
  heading: boolean;
}

export interface Doc {
  title: string;
  pages: Page[];
  routes: Route[];
  look: Look;
  /** 玩家版的編號：重新編號或不顯示 */
  playerNo: 'renumber' | 'none';
}

/* ---------- 範圍 ---------- */

export const LIMITS = {
  title: 60,
  name: 40,
  label: 30,
  text: 3000,
  stats: 160,
  tag: 12,
  tags: 6,
  people: 12,
  pages: 12,
  places: 80,
  routes: 400,
  marks: 200,
  doodles: 200,
  doodlePts: 600,
  bends: 12,
  corners: 24,
} as const;

export const SHEET_MIN = 400;
export const SHEET_MAX = 4000;
export const PLACE_MIN = 40;
export const PLACE_MAX = 1600;
export const GRID_STEP = 20;
export const MARK_MIN = 20;
export const MARK_MAX = 400;
export const IMAGE_MAX_SIDE = 3000;
export const DEFAULT_SHEET = { w: 1400, h: 900 };
export const DEFAULT_PLACE = { w: 180, h: 100 };
export const NAME_SIZE = { min: 12, max: 48, def: 24 };

let uidSalt = 0;
/** 新的 id（同一份文件裡不重複；只給程式用，任何輸出都不寫） */
export function uid(prefix: string): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  const n = c?.getRandomValues ? c.getRandomValues(new Uint32Array(2)) : [Date.now(), ++uidSalt];
  return `${prefix}${n[0].toString(36)}${(n[1] % 46656).toString(36)}`;
}

/* ---------- 建立 ---------- */

export function newPlace(patch: Partial<Place> = {}): Place {
  return {
    id: uid('p'),
    name: '',
    shape: 'rect',
    x: 0,
    y: 0,
    ...DEFAULT_PLACE,
    tone: 0,
    text: '',
    memo: '',
    people: [],
    tags: [],
    secret: false,
    ...patch,
  };
}

/** 新的路線：祕道預設未公開 */
export function newRoute(a: string, b: string, patch: Partial<Route> = {}): Route {
  const kind = patch.kind ?? 'walk';
  return {
    id: uid('r'),
    a,
    b,
    kind,
    label: '',
    way: 'both',
    heading: 'auto',
    bends: [],
    memo: '',
    secret: kind === 'secret',
    ...patch,
  };
}

export function newPage(name: string, patch: Partial<Page> = {}): Page {
  return {
    id: uid('g'),
    name,
    text: '',
    memo: '',
    secret: false,
    ...DEFAULT_SHEET,
    places: [],
    marks: [],
    doodles: [],
    backdrop: null,
    ...patch,
  };
}

export const defaultLook = (): Look => ({
  style: 'cutout',
  palette: {},
  colors: {},
  nameFont: null,
  textFont: null,
  nameSize: NAME_SIZE.def,
  weight: 1,
  heading: true,
});

export const blankDoc = (pageName: string): Doc => ({
  title: '',
  pages: [newPage(pageName, { id: 'g1' })],
  routes: [],
  look: defaultLook(),
  playerNo: 'renumber',
});

/* ---------- 查找 ---------- */

export interface PlaceAt {
  page: Page;
  pageIndex: number;
  place: Place;
}

/** 地點 id → 在哪一頁 */
export function placeIndex(pages: readonly Page[]): Map<string, PlaceAt> {
  const out = new Map<string, PlaceAt>();
  pages.forEach((page, pageIndex) => {
    for (const place of page.places) out.set(place.id, { page, pageIndex, place });
  });
  return out;
}

/** 編號：照頁的順序、頁裡的順序從 1 數起，跨頁連續 */
export function placeNumbers(pages: readonly Page[]): Map<string, number> {
  const out = new Map<string, number>();
  let n = 0;
  for (const p of pages) for (const it of p.places) out.set(it.id, ++n);
  return out;
}

export const docImageIds = (d: Doc): string[] => [
  ...new Set(d.pages.flatMap((p) => (p.backdrop ? [p.backdrop.image.id] : []))),
];

/* ---------- 讀回時的整理 ---------- */

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const cutText = (v: unknown, max: number): string =>
  typeof v === 'string' ? Array.from(v).slice(0, max).join('') : '';
const num = (v: unknown, lo: number, hi: number, def: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def;
const pick = <T extends string>(v: unknown, list: readonly T[], def: T): T =>
  list.includes(v as T) ? (v as T) : def;
const HEX = /^#[0-9a-f]{6}$/i;

function readFont(v: unknown): FontValue | null {
  if (!isObj(v) || typeof v.family !== 'string' || !v.family.trim()) return null;
  return {
    source: pick<FontSource>(v.source, ['google', 'local', 'upload'], 'google'),
    family: v.family.slice(0, 120),
    weight: num(v.weight, 100, 900, 400),
  };
}

function readLook(v: unknown): Look {
  const o = isObj(v) ? v : {};
  const palette: Look['palette'] = {};
  const colors: Look['colors'] = {};
  if (isObj(o.palette))
    for (const s of STYLES)
      if (typeof o.palette[s] === 'string') palette[s] = (o.palette[s] as string).slice(0, 40);
  if (isObj(o.colors))
    for (const k of COLOR_KEYS)
      if (typeof o.colors[k] === 'string' && HEX.test(o.colors[k] as string))
        colors[k] = (o.colors[k] as string).toLowerCase();
  return {
    style: pick(o.style, STYLES, 'cutout'),
    palette,
    colors,
    nameFont: readFont(o.nameFont),
    textFont: readFont(o.textFont),
    nameSize: num(o.nameSize, NAME_SIZE.min, NAME_SIZE.max, NAME_SIZE.def),
    weight: num(o.weight, 0.5, 2, 1),
    heading: o.heading !== false,
  };
}

/** 讀回的資料整理成合理的值：缺的欄位補預設、超出範圍的夾回來、id 重複的換新、接不上的路線拿掉 */
export function normalizeDoc(raw: unknown, pageName: string): Doc {
  const o = isObj(raw) ? raw : {};
  const used = new Set<string>();
  const idOf = (v: unknown, prefix: string): string => {
    let id = typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : uid(prefix);
    while (used.has(id)) id = uid(prefix);
    used.add(id);
    return id;
  };

  const readPlace = (v: unknown, w: number, h: number): Place[] => {
    if (!isObj(v)) return [];
    const pw = num(v.w, PLACE_MIN, PLACE_MAX, DEFAULT_PLACE.w);
    const ph = num(v.h, PLACE_MIN, PLACE_MAX, DEFAULT_PLACE.h);
    let shape = pick(v.shape, SHAPES, 'rect');
    const corners = arr(v.corners)
      .slice(0, LIMITS.corners)
      .flatMap((c): [number, number][] =>
        Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1])
          ? [[num(c[0], 0, 1, 0), num(c[1], 0, 1, 0)]]
          : [],
      );
    if (shape === 'poly' && corners.length < 3) shape = 'rect';
    return [
      {
        id: idOf(v.id, 'p'),
        name: cutText(v.name, LIMITS.name),
        shape,
        x: num(v.x, 0, Math.max(0, w - PLACE_MIN), 0),
        y: num(v.y, 0, Math.max(0, h - PLACE_MIN), 0),
        w: pw,
        h: ph,
        ...(shape === 'poly' ? { corners } : {}),
        tone: Math.round(num(v.tone, 0, TONES - 1, 0)),
        text: cutText(v.text, LIMITS.text),
        memo: cutText(v.memo, LIMITS.text),
        people: arr(v.people)
          .slice(0, LIMITS.people)
          .flatMap((p) =>
            isObj(p)
              ? [
                  {
                    id: idOf(p.id, 'n'),
                    name: cutText(p.name, LIMITS.name),
                    stats: cutText(p.stats, LIMITS.stats),
                  },
                ]
              : [],
          ),
        tags: [
          ...new Set(
            arr(v.tags)
              .map((t) => cutText(t, LIMITS.tag).trim())
              .filter(Boolean),
          ),
        ].slice(0, LIMITS.tags),
        secret: v.secret === true,
      },
    ];
  };

  const readPage = (v: unknown): Page[] => {
    if (!isObj(v)) return [];
    const w = Math.round(num(v.w, SHEET_MIN, SHEET_MAX, DEFAULT_SHEET.w));
    const h = Math.round(num(v.h, SHEET_MIN, SHEET_MAX, DEFAULT_SHEET.h));
    const b = isObj(v.backdrop) ? v.backdrop : null;
    const img = b && isObj(b.image) ? b.image : null;
    return [
      {
        id: idOf(v.id, 'g'),
        name: cutText(v.name, LIMITS.name),
        text: cutText(v.text, LIMITS.text),
        memo: cutText(v.memo, LIMITS.text),
        secret: v.secret === true,
        w,
        h,
        places: arr(v.places)
          .slice(0, LIMITS.places)
          .flatMap((p) => readPlace(p, w, h)),
        marks: arr(v.marks)
          .slice(0, LIMITS.marks)
          .flatMap((m) =>
            isObj(m) && SYMBOLS.includes(m.symbol as SymbolId)
              ? [
                  {
                    id: idOf(m.id, 'm'),
                    symbol: m.symbol as SymbolId,
                    x: num(m.x, 0, w, w / 2),
                    y: num(m.y, 0, h, h / 2),
                    size: num(m.size, MARK_MIN, MARK_MAX, 60),
                    turn: num(m.turn, -360, 360, 0),
                    ink: pick(m.ink, INKS, 'ink'),
                    secret: m.secret === true,
                  },
                ]
              : [],
          ),
        doodles: arr(v.doodles)
          .slice(0, LIMITS.doodles)
          .flatMap((s) => {
            if (!isObj(s)) return [];
            const pts = arr(s.pts)
              .slice(0, LIMITS.doodlePts * 2)
              .map((n) => Math.round(num(n, -SHEET_MAX, SHEET_MAX * 2, 0)));
            if (pts.length % 2) pts.pop();
            if (pts.length < 2) return [];
            return [
              {
                id: idOf(s.id, 's'),
                pts,
                width: num(s.width, 1, 40, 4),
                ink: pick(s.ink, INKS, 'ink'),
                secret: s.secret === true,
              },
            ];
          }),
        backdrop:
          b && img && typeof img.id === 'string' && img.id
            ? {
                image: {
                  id: img.id,
                  name: cutText(img.name, 200),
                  width: num(img.width, 1, 20000, 1000),
                  height: num(img.height, 1, 20000, 1000),
                },
                x: num(b.x, -SHEET_MAX, SHEET_MAX, 0),
                y: num(b.y, -SHEET_MAX, SHEET_MAX, 0),
                scale: num(b.scale, 0.05, 8, 1),
                opacity: num(b.opacity, 0, 1, 1),
                secret: b.secret === true,
              }
            : null,
      },
    ];
  };

  const pages = arr(o.pages).slice(0, LIMITS.pages).flatMap(readPage);
  if (!pages.length) pages.push(newPage(pageName, { id: 'g1' }));
  const places = placeIndex(pages);
  const routes = arr(o.routes)
    .slice(0, LIMITS.routes)
    .flatMap((v): Route[] => {
      if (!isObj(v) || typeof v.a !== 'string' || typeof v.b !== 'string') return [];
      const a = places.get(v.a);
      const b = places.get(v.b);
      if (!a || !b || v.a === v.b) return [];
      const kind = pick(v.kind, KINDS, 'walk');
      const same = a.pageIndex === b.pageIndex;
      return [
        {
          id: idOf(v.id, 'r'),
          a: v.a,
          b: v.b,
          kind,
          label: cutText(v.label, LIMITS.label),
          way: pick(v.way, WAYS, 'both'),
          heading: pick(v.heading, HEADINGS, 'auto'),
          bends: same
            ? arr(v.bends)
                .slice(0, LIMITS.bends)
                .flatMap((p) =>
                  isObj(p) ? [{ x: num(p.x, 0, a.page.w, 0), y: num(p.y, 0, a.page.h, 0) }] : [],
                )
            : [],
          memo: cutText(v.memo, LIMITS.text),
          /* 沒有寫的（改壞的檔）：祕道當成未公開，寧可少給 */
          secret: typeof v.secret === 'boolean' ? v.secret : kind === 'secret',
        },
      ];
    });
  return {
    title: cutText(o.title, LIMITS.title),
    pages,
    routes,
    look: readLook(o.look),
    playerNo: o.playerNo === 'none' ? 'none' : 'renumber',
  };
}
