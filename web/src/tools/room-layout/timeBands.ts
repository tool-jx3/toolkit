/**
 * 時間帶（規格 F30～F32、3.7）：同一張前景即時換成黃昏、深夜、停電、驚悚、回想。
 * 用 core/image 既有的濾鏡（FILTER_PRESETS）；停電沒有現成的，用同一套濾鏡步驟組成（本站自己的數值）。
 */
import { FILTER_PRESETS, type FilterOp } from '@/core/image';
import type { BandChoice, TimeBand } from './model';

/** 停電：大幅壓暗並偏冷、亮處保留一點輪廓，上方中央一團很淡的天光，四周很重的暗角 */
const BLACKOUT: readonly FilterOp[] = [
  { op: 'saturate', amount: 0.5 },
  { op: 'curve', gamma: [1.5, 1.45, 1.35], lift: [3, 5, 9], gain: [88, 96, 112] },
  {
    op: 'radial',
    center: [0.5, 0.26],
    r0: 0,
    r1: 0.5,
    stops: [
      { at: 0, color: [176, 206, 228], alpha: 0.2 },
      { at: 1, color: [176, 206, 228], alpha: 0 },
    ],
    blend: 'screen',
  },
  { op: 'vignette', amount: 0.8, inner: 0.25, outer: 1, power: 1.6, color: [2, 3, 6] },
];

const OPS: Record<TimeBand, readonly FilterOp[]> = {
  dusk: FILTER_PRESETS.dusk,
  midnight: FILTER_PRESETS.midnight,
  blackout: BLACKOUT,
  eerie: FILTER_PRESETS.horror,
  flashback: FILTER_PRESETS.faded,
};

export function bandOps(band: BandChoice): readonly FilterOp[] {
  return band === 'none' ? [] : OPS[band];
}
