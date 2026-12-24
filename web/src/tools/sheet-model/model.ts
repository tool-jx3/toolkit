/** 設定圖與 3D 模型的文件（規格 2）：設定圖切出來的視圖、草模的設定、放進來的模型、對齊與畫面 */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { wrap360 } from './space';

export const TOOL_ID = 'sheet-model';
export const assets = createAssetStore(TOOL_ID);
export const MAX_VIEWS = 16;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface SheetView {
  id: string;
  /** null＝範例設定圖 */
  image: AssetImageRef | null;
  yaw: number;
  /** 在原圖裡的範圍、中心軸、頭頂、鞋底（原圖的 px） */
  rect: Rect;
  cx: number;
  top: number;
  foot: number;
}
export const SOURCES = ['draft', 'sample', 'file'] as const;
export type Source = (typeof SOURCES)[number];
export const DETAILS = { low: 72, mid: 104, high: 144 } as const;
export type Detail = keyof typeof DETAILS;
export const OVERLAYS = ['none', 'line', 'blend', 'wipe', 'diff'] as const;
export type Overlay = (typeof OVERLAYS)[number];
export const STYLES = ['look', 'clay', 'holes', 'parts'] as const;
export type Style = (typeof STYLES)[number];
export const TURNS = ['eight', 'sixteen', 'below', 'above'] as const;
export type TurnKind = (typeof TURNS)[number];
export const SHAPES = ['16:9', '1:1', '9:16'] as const;
export type Shape = (typeof SHAPES)[number];

export interface SheetDoc {
  title: string;
  views: SheetView[];
  /** 去掉素色背景 */
  key: boolean;
  tolerance: number;
  source: Source;
  file: { id: string; name: string } | null;
  draft: { detail: Detail; smooth: number; round: number; thick: number; mirror: boolean };
  /** 放進來的模型轉幾度、放大多少（%）、抬高多少（%）、鏡頭多遠（身高的倍數；0＝沒有遠近） */
  fit: { turn: number; size: number; lift: number; dist: number };
  hidden: string[];
  overlay: Overlay;
  mix: number;
  line: string;
  style: Style;
  turn: TurnKind;
  shape: Shape;
  /** 展示動畫 */
  clip: { seconds: number; back: string; ink: string; words: boolean };
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);

export const initialDoc = (): SheetDoc => ({
  title: '',
  views: [],
  key: true,
  tolerance: 5,
  source: 'draft',
  file: null,
  draft: { detail: 'mid', smooth: 35, round: 80, thick: 80, mirror: false },
  fit: { turn: 0, size: 100, lift: 0, dist: 0 },
  hidden: [],
  overlay: 'line',
  mix: 50,
  line: '#ff2e88',
  style: 'look',
  turn: 'eight',
  shape: '16:9',
  clip: { seconds: 14, back: '#f4f1ea', ink: '#3a3a44', words: true },
});

const MOST = 20000;
export function normalize(raw: unknown): SheetDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const views = asArray(d.views)
    .slice(0, MAX_VIEWS)
    .flatMap((v): SheetView[] => {
      const r = asRecord(v);
      const b = asRecord(r.rect);
      const rect = {
        x: asNumber(b.x, 0, 0, MOST),
        y: asNumber(b.y, 0, 0, MOST),
        w: asNumber(b.w, 0, 0, MOST),
        h: asNumber(b.h, 0, 0, MOST),
      };
      if (rect.w < 8 || rect.h < 8) return [];
      let id = asText(r.id, '', 20) || uid();
      if (seen.has(id)) id = uid();
      seen.add(id);
      const top = asNumber(r.top, rect.y, 0, MOST);
      return [
        {
          id,
          image: asImageRef(r.image),
          yaw: wrap360(asNumber(r.yaw, 0, -360, 720)),
          rect,
          cx: asNumber(r.cx, rect.x + rect.w / 2, -MOST, MOST),
          top,
          foot: asNumber(r.foot, rect.y + rect.h, top + 8, MOST * 2),
        },
      ];
    });
  const file = asRecord(d.file);
  const hasFile = typeof file.id === 'string' && !!file.id;
  const q = asRecord(d.draft);
  const t = asRecord(d.fit);
  const c = asRecord(d.clip);
  const source = asOneOf(d.source, SOURCES, f.source);
  return {
    title: asText(d.title, '', 40),
    views,
    key: asBool(d.key, true),
    tolerance: asNumber(d.tolerance, f.tolerance, 0, 40),
    source: source === 'file' && !hasFile ? 'draft' : source,
    file: hasFile
      ? { id: String(file.id).slice(0, 80), name: asText(file.name, '模型', 80) }
      : null,
    draft: {
      detail: asOneOf(q.detail, ['low', 'mid', 'high'] as const, f.draft.detail),
      smooth: asNumber(q.smooth, f.draft.smooth, 0, 100),
      round: asNumber(q.round, f.draft.round, 0, 100),
      thick: asNumber(q.thick, f.draft.thick, 20, 160),
      mirror: asBool(q.mirror, false),
    },
    fit: {
      turn: wrap360(asNumber(t.turn, 0, -360, 720)),
      size: asNumber(t.size, 100, 50, 160),
      lift: asNumber(t.lift, 0, -30, 30),
      dist: asNumber(t.dist, 0, 0, 12),
    },
    hidden: asArray(d.hidden)
      .slice(0, 400)
      .map((v) => asText(v, '', 160))
      .filter(Boolean),
    overlay: asOneOf(d.overlay, OVERLAYS, f.overlay),
    mix: asNumber(d.mix, 50, 0, 100),
    line: asHex(d.line, f.line),
    style: asOneOf(d.style, STYLES, f.style),
    turn: asOneOf(d.turn, TURNS, f.turn),
    shape: asOneOf(d.shape, SHAPES, f.shape),
    clip: {
      seconds: asNumber(c.seconds, f.clip.seconds, 6, 30),
      back: asHex(c.back, f.clip.back),
      ink: asHex(c.ink, f.clip.ink),
      words: asBool(c.words, true),
    },
  };
}
export const tool = createDocTool<SheetDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const fileIds = (d: SheetDoc): (string | undefined)[] => [
  ...d.views.map((v) => v.image?.id),
  d.file?.id,
];

/* ---------- 範例 ---------- */
/** 沒有放設定圖時用的八面圖（samples/sheet.webp）：兩排各四個，一格 720 × 780 */
export const SAMPLE_VIEWS: readonly SheetView[] = Array.from({ length: 8 }, (_, i) => {
  const cx = 360 + (i % 4) * 720;
  const y = Math.floor(i / 4) * 780;
  const half = [308, 228, 120, 228][i % 4]!;
  return {
    id: `sample${i}`,
    image: null,
    yaw: i * 45,
    rect: { x: cx - half, y: y + 44, w: half * 2, h: 692 },
    cx,
    top: y + 53,
    foot: y + 727,
  };
});
export const viewsOf = (d: Pick<SheetDoc, 'views'>): readonly SheetView[] =>
  d.views.length ? d.views : SAMPLE_VIEWS;

/** 放了自己的設定圖（不是範例） */
export const ownSheet = (d: Pick<SheetDoc, 'views'>): boolean => d.views.some((v) => v.image);

/** 幾個人的時候，由左到右（上到下）通常是哪些角度 */
export function guessYaws(n: number): number[] {
  const known: Record<number, number[]> = {
    1: [0],
    2: [0, 180],
    3: [0, 90, 180],
    4: [0, 45, 90, 180],
    5: [0, 45, 90, 135, 180],
    6: [0, 45, 90, 180, 270, 315],
  };
  return known[n] ?? Array.from({ length: n }, (_, i) => Math.round((i * 360) / n));
}
