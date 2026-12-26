/** 旋轉立繪的文件（規格 1）：素材從哪裡來、怎麼轉、表情、畫面 */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { asDisplay, type Display, initialDisplay, SHOTS, type Shot } from './display';
import { asShelf, initialShelf, type Shelf } from './shelfDoc';

export const TOOL_ID = 'spin-viewer';
export const assets = createAssetStore(TOOL_ID);
export const MAX_FRAMES = 180;
export const MAX_FACES = 12;
export const SOURCES = ['solid', 'frames'] as const;
export type Source = (typeof SOURCES)[number];
export const SIDES = ['front', 'side', 'back'] as const;
export type Side = (typeof SIDES)[number];
/** 內建的人物（角色提示詞的現成角色） */
export const CAST = [
  'lady-detective',
  'wizard',
  'miko',
  'knight',
  'plague-doctor',
  'maid',
  'vampire',
  'pirate',
  'taisho-girl',
  'detective',
  'elf-archer',
  'steam-engineer',
  'fox-shrine',
  'queen',
  'astronaut',
  'nun',
  'dragon-warrior',
  'qipao',
  'butler',
  'apprentice',
  'android',
  'scientist',
  'ronin',
  'idol',
] as const;
export type CastId = (typeof CAST)[number];
export const COUNTS = ['36', '72', '120'] as const;
export const HEIGHTS = ['480', '720', '960'] as const;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Face {
  id: string;
  name: string;
  image: AssetImageRef | null;
}
export interface SpinDoc {
  title: string;
  source: Source;
  who: CastId;
  solid: Record<Side, AssetImageRef | null> & {
    /** 側面的圖臉朝哪一邊 */
    faces: 'left' | 'right';
    thick: number;
    axis: number;
    rear: 'fill' | 'same';
    shade: number;
  };
  /** 去掉素色的背景（已經去背的圖不受影響） */
  key: boolean;
  tolerance: number;
  frames: {
    list: AssetImageRef[];
    /** 用到的範圍（每一張一樣） */
    crop: Rect | null;
    /** 沒有去背：整張放滿畫面 */
    solidBack: boolean;
    /** 全部一共轉了幾度 */
    turn: number;
    /** 第幾張是正面（從 0 開始） */
    first: number;
    flip: boolean;
  };
  faces: Face[];
  /** 做幾張、多高 */
  count: (typeof COUNTS)[number];
  height: (typeof HEIGHTS)[number];
  /** 轉整圈，或只在正面左右擺 */
  range: 'full' | 'swing';
  swing: number;
  auto: boolean;
  seconds: number;
  fade: boolean;
  shadow: boolean;
  backOn: boolean;
  back: string;
  /** 網頁的底色 */
  page: string;
  /** 動圖一圈幾秒 */
  clipSeconds: number;
  /** 展示盒、底座、佈景 */
  display: Display;
  /** 拍哪裡：全身、半身、臉 */
  shot: Shot;
  /** 好幾個角色排在一起 */
  shelf: Shelf;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const initialDoc = (): SpinDoc => ({
  title: '',
  source: 'solid',
  who: 'lady-detective',
  solid: {
    front: null,
    side: null,
    back: null,
    faces: 'left',
    thick: 80,
    axis: 0,
    rear: 'fill',
    shade: 35,
  },
  key: true,
  tolerance: 8,
  frames: { list: [], crop: null, solidBack: false, turn: 360, first: 0, flip: false },
  faces: [],
  count: '72',
  height: '720',
  range: 'full',
  swing: 45,
  auto: true,
  seconds: 12,
  fade: true,
  shadow: true,
  backOn: false,
  back: '#f4efe6',
  page: '#f4f1ea',
  clipSeconds: 4,
  display: initialDisplay(),
  shot: 'full',
  shelf: initialShelf(),
});

const asRect = (v: unknown): Rect | null => {
  const r = asRecord(v);
  const w = asNumber(r.w, 0, 0, 20000);
  const h = asNumber(r.h, 0, 0, 20000);
  return w >= 1 && h >= 1
    ? { x: asNumber(r.x, 0, 0, 20000), y: asNumber(r.y, 0, 0, 20000), w, h }
    : null;
};
export function normalize(raw: unknown): SpinDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const s = asRecord(d.solid);
  const m = asRecord(d.frames);
  const list = asArray(m.list)
    .slice(0, MAX_FRAMES)
    .flatMap((v) => asImageRef(v) ?? []);
  const seen = new Set<string>();
  return {
    title: asText(d.title, '', 40),
    source: asOneOf(d.source, SOURCES, f.source),
    who: asOneOf(d.who, CAST, f.who),
    solid: {
      front: asImageRef(s.front),
      side: asImageRef(s.side),
      back: asImageRef(s.back),
      faces: asOneOf(s.faces, ['left', 'right'], 'left'),
      thick: asNumber(s.thick, f.solid.thick, 10, 150),
      axis: asNumber(s.axis, 0, -30, 30),
      rear: asOneOf(s.rear, ['fill', 'same'], 'fill'),
      shade: asNumber(s.shade, f.solid.shade, 0, 100),
    },
    key: asBool(d.key, true),
    tolerance: asNumber(d.tolerance, f.tolerance, 0, 40),
    frames: {
      list,
      crop: asRect(m.crop),
      solidBack: asBool(m.solidBack, false),
      turn: asNumber(m.turn, 360, 30, 360),
      first: asInt(m.first, 0, 0, Math.max(0, list.length - 1)),
      flip: asBool(m.flip, false),
    },
    faces: asArray(d.faces)
      .slice(0, MAX_FACES)
      .map((v, i): Face => {
        const x = asRecord(v);
        let id = asText(x.id, '', 20) || uid();
        if (seen.has(id)) id = uid();
        seen.add(id);
        return { id, name: asText(x.name, `表情 ${i + 1}`, 12), image: asImageRef(x.image) };
      }),
    count: asOneOf(d.count, COUNTS, f.count),
    height: asOneOf(d.height, HEIGHTS, f.height),
    range: asOneOf(d.range, ['full', 'swing'], 'full'),
    swing: asNumber(d.swing, f.swing, 10, 90),
    auto: asBool(d.auto, true),
    seconds: asNumber(d.seconds, f.seconds, 2, 60),
    fade: asBool(d.fade, true),
    shadow: asBool(d.shadow, true),
    backOn: asBool(d.backOn, false),
    back: asHex(d.back, f.back),
    page: asHex(d.page, f.page),
    clipSeconds: asNumber(d.clipSeconds, f.clipSeconds, 1, 20),
    /* 舊檔案沒有這一欄：只有角色 */
    display: raw ? asDisplay(d.display) : f.display,
    shot: asOneOf(d.shot, SHOTS, 'full'),
    shelf: asShelf(d.shelf),
  };
}
export const tool = createDocTool<SpinDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export const imageIds = (d: SpinDoc): string[] =>
  [
    ...SIDES.map((k) => d.solid[k]),
    ...d.frames.list,
    ...d.faces.map((f) => f.image),
    d.display.cardImage,
    d.display.sceneImage,
    ...d.shelf.items.flatMap((x) => [x.image, x.display.cardImage]),
  ].flatMap((r) => r?.id ?? []);
/** 有沒有放自己的立繪（只有側面或背面不算） */
export const ownFront = (d: SpinDoc): boolean => !!d.solid.front;

/* ---------- 每一張的角度 ---------- */
export interface Plan {
  lo: number;
  hi: number;
  loop: boolean;
  /** 立體：每一張的角度；影片與圖：清單裡的第幾張 */
  picks: number[];
}
/** 立體要轉哪些角度：左右擺時中間一定有正面 */
export function solidPlan(d: Pick<SpinDoc, 'count' | 'range' | 'swing'>): Plan {
  const n = Number(d.count);
  if (d.range === 'full')
    return {
      lo: 0,
      hi: 360,
      loop: true,
      picks: Array.from({ length: n }, (_, i) => (i * 360) / n),
    };
  const each = Math.max(4, Math.round((n * d.swing) / 360));
  return {
    lo: -d.swing,
    hi: d.swing,
    loop: false,
    picks: Array.from({ length: each * 2 + 1 }, (_, i) => ((i - each) * d.swing) / each),
  };
}
/** 影片與圖：從正面排起，臉往畫面右邊轉的方向 */
export function framePlan(d: Pick<SpinDoc, 'frames' | 'range' | 'swing'>): Plan {
  const { list, turn, flip } = d.frames;
  const n = list.length;
  const first = Math.min(d.frames.first, Math.max(0, n - 1));
  if (n < 2) return { lo: 0, hi: 360, loop: true, picks: n ? [0] : [] };
  const loop = turn >= 360;
  const step = loop ? 360 / n : turn / (n - 1);
  const pick = (k: number) => (((flip ? first - k : first + k) % n) + n) % n;
  if (loop && d.range === 'full')
    return { lo: 0, hi: 360, loop: true, picks: Array.from({ length: n }, (_, k) => pick(k)) };
  /* 往左、往右各有幾張 */
  let left = loop ? n >> 1 : flip ? n - 1 - first : first;
  let right = loop ? n >> 1 : n - 1 - left;
  if (d.range === 'swing') {
    const most = Math.max(1, Math.round(d.swing / step));
    left = Math.min(left, most);
    right = Math.min(right, most);
  }
  return {
    lo: -left * step,
    hi: right * step,
    loop: false,
    picks: Array.from({ length: left + right + 1 }, (_, i) => pick(i - left)),
  };
}
