/** 誕生石登場的文件：有哪些寶石、怎麼進來、紙、光、文字。 */
import type { AssetImageRef } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import { cutOf } from './cuts';
import { lightOf } from './lights';
import type { PaperId } from './papers';
import { type EntryDef, entryOf } from './roll';
import { type StoneLook, stoneOf } from './stones';

export const ASPECTS = ['9:16', '3:4', '1:1', '4:3', '16:9'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const aspectOf = (a: Aspect): number => {
  const [w = 1, h = 1] = a.split(':').map(Number);
  return w / h;
};
/** 登場之後怎麼轉 */
export const SPINS = ['flip', 'flat', 'skew', 'sway', 'still'] as const;
export type SpinId = (typeof SPINS)[number];
export const PLACES = ['top', 'bottom', 'left', 'right', 'center'] as const;
export type Place = (typeof PLACES)[number];
export const MAX_GEMS = 12;

export interface GemDoc {
  id: string;
  name: string;
  stone: string;
  cut: string;
  look: StoneLook;
  /** % */
  size: number;
  /** 在畫面上停在哪裡：中心是 0，邊緣是 ±50（%） */
  x: number;
  y: number;
  /** 停好之後在畫面上轉幾度 */
  turn: number;
  entry: EntryDef['id'];
  /** 從哪個方向進來（度，0＝右、90＝上） */
  from: number;
  delay: number;
  seed: number;
}
export interface RollDoc {
  title: string;
  gems: GemDoc[];
  /** 滾進來幾秒、停好之後轉幾秒 */
  enter: number;
  after: number;
  spin: SpinId;
  /** 離紙多高 0～100 */
  lift: number;
  /** 一起往前後看多斜 0～50 度 */
  tilt: number;
  zoom: number;
  paper: {
    kind: PaperId;
    color: string;
    ink: string;
    /** 圖案多濃、紙的紋理多明顯 */
    strength: number;
    grain: number;
    seed: number;
    image: AssetImageRef | null;
  };
  light: {
    kind: string;
    from: number;
    alt: number;
    power: number;
    size: number;
    color: string;
    /** 紙上的光斑、影子 */
    caustic: number;
    shadow: number;
  };
  look: { sparkle: number; bloom: number; contrast: number; vivid: number; vignette: number };
  text: {
    on: boolean;
    main: string;
    sub: string;
    font: FontValue;
    color: string;
    size: number;
    place: Place;
    line: boolean;
  };
  aspect: Aspect;
}
export const FONT: FontValue = { source: 'google', family: 'Noto Serif TC', weight: 600 };

export const newSeed = (): number => 1 + Math.floor(Math.random() * 99999);
/** 給最少的資料，其他用這種寶石建議的 */
export function gemFrom(v: Partial<GemDoc> & { id: string; stone: string }): GemDoc {
  const s = stoneOf(v.stone);
  return {
    name: s.name,
    cut: s.cut,
    look: { ...s.look },
    size: 100,
    x: 0,
    y: 0,
    turn: 32,
    entry: 'fluster',
    from: 160,
    delay: 0,
    seed: 7,
    ...v,
  };
}
export function lightFrom(kind: string): RollDoc['light'] {
  const l = lightOf(kind);
  return {
    kind: l.id,
    from: l.from,
    alt: l.alt,
    power: l.power,
    size: l.size,
    color: l.color,
    caustic: 100,
    shadow: 56,
  };
}
export const setLight = (d: RollDoc, kind: string): void => {
  d.light = { ...lightFrom(kind), caustic: d.light.caustic, shadow: d.light.shadow };
};
/** 換寶石：名字和切工沒有自己改過才跟著換 */
export function setStone(g: GemDoc, id: string): void {
  const [old, next] = [stoneOf(g.stone), stoneOf(id)];
  if (!g.name || g.name === old.name) g.name = next.name;
  if (g.cut === old.cut) g.cut = next.cut;
  g.stone = next.id;
  g.look = { ...next.look };
}
export const setEntry = (d: RollDoc, g: GemDoc, id: string): void => {
  g.entry = entryOf(id).id;
  if (d.gems.length === 1) d.enter = entryOf(id).seconds;
};
export const cutName = (g: GemDoc): string => cutOf(g.cut).name;

/** 幾顆排開：每一顆在畫面上的位置（%）與大小 */
export function arrange(n: number, aspect: Aspect): { x: number; y: number; size: number }[] {
  const a = aspectOf(aspect);
  if (n <= 1) return [{ x: 0, y: 0, size: 100 }];
  let best = { cols: 1, rows: n, cell: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cell = Math.min(a / cols, 1 / rows);
    if (cell > best.cell) best = { cols, rows, cell };
  }
  const { cols, rows, cell } = best;
  /* 一格的邊長佔短邊多少，換成寶石多大 */
  const short = Math.min(a, 1);
  const size = Math.max(30, Math.min(100, Math.round((cell / short) * 172)));
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols);
    const many = row === rows - 1 ? n - cols * (rows - 1) : cols;
    const col = i % cols;
    return {
      x: Math.round(((col + 0.5) / many - 0.5) * 100 * Math.min(1, many / cols + 0.06) * 10) / 10,
      y: Math.round((0.5 - (row + 0.5) / rows) * 1000 * 0.94) / 10,
      size,
    };
  });
}
