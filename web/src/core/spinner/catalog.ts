/** 載入圖示的總表、分組與畫圖入口（說明見 index.ts） */
import type { Ctx2D } from '@/core/timeline';
import { BARS } from './bars';
import { DOTS } from './dots';
import { OBJECTS, TRACES } from './objects';
import { Pen, type SpinnerColors, type SpinnerDef, wrap } from './pen';
import { RINGS } from './rings';
import { SKELETONS } from './skeleton';
import { TRPG } from './trpg';

const ALL = { ...TRPG, ...RINGS, ...DOTS, ...BARS, ...TRACES, ...OBJECTS, ...SKELETONS };

export type SpinnerId = keyof typeof ALL;

export const SPINNERS: Readonly<Record<SpinnerId, SpinnerDef>> = ALL;
export const SPINNER_IDS = Object.keys(ALL) as SpinnerId[];

export type SpinnerGroupId =
  | 'trpg'
  | 'ring'
  | 'wave'
  | 'dots'
  | 'bars'
  | 'blocks'
  | 'trace'
  | 'thing'
  | 'skeleton';

const GROUP_LABELS: readonly [SpinnerGroupId, string][] = [
  ['trpg', '跑團'],
  ['ring', '圓環'],
  ['wave', '漣漪'],
  ['dots', '圓點'],
  ['bars', '長條'],
  ['blocks', '方塊'],
  ['trace', '軌跡'],
  ['thing', '小物件'],
  ['skeleton', '骨架畫面'],
];

/** 圖示的分組（id 的開頭就是分組） */
export function spinnerGroup(id: SpinnerId): SpinnerGroupId {
  const head = id.split('-')[0];
  if (head === 'bar') return 'bars';
  if (head === 'block') return 'blocks';
  return head as SpinnerGroupId;
}

export const SPINNER_GROUPS = GROUP_LABELS.map(([id, label]) => ({
  id,
  label,
  items: SPINNER_IDS.filter((s) => spinnerGroup(s) === id),
}));

export interface SpinnerOptions extends SpinnerColors {
  /** 標準的高（px）：圖示座標的 100 單位 */
  size: number;
  /** 粗細倍率（預設 1；面積型的圖示沒有作用） */
  weight?: number;
  /** 反方向播放 */
  reverse?: boolean;
}

/** 以 (0, 0) 為中心畫載入圖示的一格；phase＝第幾輪（可以是小數） */
export function drawSpinner(ctx: Ctx2D, id: SpinnerId, phase: number, o: SpinnerOptions): void {
  const def = SPINNERS[id];
  const p = wrap(o.reverse ? -phase : phase);
  ctx.save();
  ctx.scale(o.size / 100, o.size / 100);
  def.draw(new Pen(ctx, p, o, o.weight ?? 1));
  ctx.restore();
}

/** 外框（px）：標準的高是 size */
export function spinnerBox(id: SpinnerId, size: number): { width: number; height: number } {
  const [w, h] = SPINNERS[id].box ?? [100, 100];
  return { width: (w * size) / 100, height: (h * size) / 100 };
}
