/**
 * 插圖調整與消除的文件（規格第 1 節）。調整與簽名是所有圖共用的一份；消除（塗的地方、補好的塊）一張一份。
 * 原圖不改：補好的塊另外存，畫面與匯出時疊在原圖上。
 */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import type { LightStats } from '@/core/image/develop';
import {
  AUTO_KINDS,
  type AutoKind,
  LOOK_KEYS,
  type Look,
  lookOf,
  PLAIN_LOOK,
  scaleLook,
} from '@/core/image/develop';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
  createPreviewStore,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import type { LookPlan } from './pixelApi';

export const TOOL_ID = 'illust-touchup';
export const MAX_IMAGES = 200;
/** 一張圖最多 4,000 萬像素（調整要整張放進記憶體） */
export const MAX_PIXELS = 40_000_000;
export const MAX_STROKES = 200;
export const MAX_PATCHES = 400;
export const MAX_FAVORITES = 40;

export interface Stroke {
  /** a＝塗、r＝擦掉塗的 */
  m: 'a' | 'r';
  /** 直徑（圖的像素） */
  s: number;
  /** x0, y0, x1, y1…（圖的像素，小數一位） */
  p: number[];
}
/** 補好的一塊：疊在原圖上 */
export interface Patch {
  asset: string;
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Item {
  id: string;
  name: string;
  asset: string;
  width: number;
  height: number;
  marks: Stroke[];
  patches: Patch[];
}
export const STRENGTHS = ['light', 'normal', 'strong'] as const;
export type Strength = (typeof STRENGTHS)[number];
export const STRENGTH_SCALE: Record<Strength, number> = { light: 0.5, normal: 1, strong: 1.5 };
export type Auto = 'off' | AutoKind;
export const SIGN_KINDS = ['text', 'image'] as const;
export const SIGN_EDGES = ['none', 'outline', 'shadow'] as const;
export interface Sign {
  on: boolean;
  kind: (typeof SIGN_KINDS)[number];
  text: string;
  font: FontValue;
  image: AssetImageRef | null;
  /** 圖片簽名：白底當成透明、整個染成選的顏色 */
  dropWhite: boolean;
  tint: boolean;
  /** 高度，圖的短邊的百分之幾 */
  size: number;
  color: string;
  opacity: number;
  edge: (typeof SIGN_EDGES)[number];
  edgeColor: string;
  turn: number;
  /** 中心的位置（圖的寬、高的 0～1） */
  x: number;
  y: number;
}
export interface TouchDoc {
  images: Item[];
  look: Look;
  strength: Strength;
  auto: Auto;
  /** 自動補正的強度，兩種各記一個 */
  amount: Record<AutoKind, number>;
  sign: Sign;
}

export const AUTO_AMOUNT = 50;
export const SIGN_FONT: FontValue = { source: 'google', family: 'Caveat', weight: 700 };
export const firstSign = (): Sign => ({
  on: false,
  kind: 'text',
  text: 'my sign',
  font: { ...SIGN_FONT },
  image: null,
  dropWhite: true,
  tint: false,
  size: 7,
  color: '#ffffff',
  opacity: 90,
  edge: 'shadow',
  edgeColor: '#1f2430',
  turn: 0,
  x: 0.86,
  y: 0.94,
});
/** 一開始就有一點點改變，放進來馬上看得到差別 */
export const FIRST_LOOK: Look = lookOf({
  brightness: 4,
  contrast: 12,
  clarity: 14,
  sharpness: 20,
  vibrance: 14,
});
export const initialDoc = (): TouchDoc => ({
  images: [],
  look: { ...FIRST_LOOK },
  strength: 'normal',
  auto: 'off',
  amount: { crisp: AUTO_AMOUNT, soft: AUTO_AMOUNT },
  sign: firstSign(),
});

/* ---------- 讀回時整理 ---------- */

export function normalizeLook(raw: unknown, fallback: Look = PLAIN_LOOK): Look {
  const r = asRecord(raw);
  return Object.fromEntries(
    LOOK_KEYS.map((k) => [k, asInt(r[k], fallback[k], k === 'glow' ? 0 : -100, 100)]),
  ) as Look;
}
const id = (v: unknown) => asText(v, '', 80);
function normalizeStroke(raw: unknown): Stroke | null {
  const r = asRecord(raw);
  const p = asArray(r.p).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (p.length < 2) return null;
  return {
    m: r.m === 'r' ? 'r' : 'a',
    s: asNumber(r.s, 40, 1, 4000),
    p: p.slice(0, p.length - (p.length % 2)),
  };
}
function normalizeItem(raw: unknown): Item | null {
  const r = asRecord(raw);
  const width = asInt(r.width, 0, 0, 30000);
  const height = asInt(r.height, 0, 0, 30000);
  if (!id(r.id) || !id(r.asset) || !width || !height) return null;
  return {
    id: id(r.id),
    name: asText(r.name, '圖片.png', 200) || '圖片.png',
    asset: id(r.asset),
    width,
    height,
    marks: asArray(r.marks)
      .map(normalizeStroke)
      .filter((s): s is Stroke => !!s)
      .slice(0, MAX_STROKES),
    patches: asArray(r.patches)
      .map((v): Patch => {
        const q = asRecord(v);
        return {
          asset: id(q.asset),
          x: asInt(q.x, 0, 0, width),
          y: asInt(q.y, 0, 0, height),
          width: asInt(q.width, 0, 0, width),
          height: asInt(q.height, 0, 0, height),
        };
      })
      .filter((q) => q.asset && q.width && q.height)
      .slice(0, MAX_PATCHES),
  };
}
function normalizeSign(raw: unknown): Sign {
  const r = asRecord(raw);
  const d = firstSign();
  const font = asRecord(r.font);
  return {
    on: asBool(r.on, d.on),
    kind: asOneOf(r.kind, SIGN_KINDS, d.kind),
    text: asText(r.text, d.text, 60),
    font:
      typeof font.family === 'string' && typeof font.source === 'string'
        ? ({ ...SIGN_FONT, ...font } as FontValue)
        : d.font,
    image: asImageRef(r.image),
    dropWhite: asBool(r.dropWhite, d.dropWhite),
    tint: asBool(r.tint, d.tint),
    size: asNumber(r.size, d.size, 1, 100),
    color: asHex(r.color, d.color),
    opacity: asInt(r.opacity, d.opacity, 5, 100),
    edge: asOneOf(r.edge, SIGN_EDGES, d.edge),
    edgeColor: asHex(r.edgeColor, d.edgeColor),
    turn: asInt(r.turn, d.turn, -180, 180),
    x: asNumber(r.x, d.x, 0, 1),
    y: asNumber(r.y, d.y, 0, 1),
  };
}
export function normalize(raw: unknown): TouchDoc {
  const r = asRecord(raw);
  const amount = asRecord(r.amount);
  const seen = new Set<string>();
  return {
    images: asArray(r.images)
      .map(normalizeItem)
      .filter((v): v is Item => !!v && !seen.has(v.id) && !!seen.add(v.id))
      .slice(0, MAX_IMAGES),
    look: normalizeLook(r.look, FIRST_LOOK),
    strength: asOneOf(r.strength, STRENGTHS, 'normal'),
    auto: asOneOf(r.auto, ['off', ...AUTO_KINDS] as const, 'off'),
    amount: {
      crisp: asInt(amount.crisp, AUTO_AMOUNT, 0, 100),
      soft: asInt(amount.soft, AUTO_AMOUNT, 0, 100),
    },
    sign: normalizeSign(r.sign),
  };
}

export const tool = createDocTool<TouchDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
/** 一次完成的動作（按鈕、一筆、消除）：自己算一步復原 */
export function step(recipe: (d: TouchDoc) => void): void {
  tool.store.endGesture();
  tool.store.beginGesture();
  try {
    tool.edit(recipe);
  } finally {
    tool.store.endGesture();
  }
}
export const assets = createAssetStore(TOOL_ID);
/** 文件用到的檔案：原圖、補好的塊、簽名 */
export const fileIds = (d: TouchDoc): string[] => [
  ...d.images.flatMap((v) => [v.asset, ...v.patches.map((q) => q.asset)]),
  ...(d.sign.image ? [d.sign.image.id] : []),
];

/** 現在的設定要怎麼調這張圖 */
export const planOf = (
  d: Pick<TouchDoc, 'look' | 'strength' | 'auto' | 'amount'>,
  stats: LightStats,
): LookPlan =>
  d.auto === 'off'
    ? { look: scaleLook(d.look, STRENGTH_SCALE[d.strength]) }
    : { auto: d.auto, amount: d.amount[d.auto], stats };

/** 疊好補丁的底圖是哪一個樣子（換圖、消除、復原時會變） */
export const baseKey = (v: Item): string => [v.asset, ...v.patches.map((q) => q.asset)].join('|');

let counter = 0;
export const newId = (): string =>
  `i${Date.now().toString(36)}${(++counter).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/* ---------- 不列入復原的 ---------- */

export interface Favorite {
  id: string;
  name: string;
  look: Look;
}
export type Method = 'ai' | 'quick';
export type PaintTool = 'paint' | 'unpaint' | 'move';
export interface SideDoc {
  current: string | null;
  tool: PaintTool;
  /** 筆刷直徑（圖的長邊的千分之幾） */
  brush: number;
  /** null＝模型下載好了就用 AI，還沒下載用快速補圖 */
  method: Method | null;
  /** 補好的地方把顏色融進旁邊 */
  match: boolean;
  /** 我的組合：全部重來也留著 */
  favorites: Favorite[];
  /** 前後對照的分隔線（0～1） */
  split: number;
}
export const useSide = createPreviewStore<SideDoc>(TOOL_ID, {
  current: null,
  tool: 'paint',
  brush: 30,
  method: null,
  match: true,
  favorites: [],
  split: 0.5,
});
export const sideNow = (): SideDoc => useSide.getState().data;
export const setSide = (patch: Partial<SideDoc>): void => useSide.getState().patch(patch);

/** 目前這張（沒選或選的不見了時是第一張） */
export const currentOf = (images: readonly Item[], current: string | null): Item | null =>
  images.find((v) => v.id === current) ?? images[0] ?? null;
export const currentItem = (): Item | null => currentOf(tool.now().images, sideNow().current);
