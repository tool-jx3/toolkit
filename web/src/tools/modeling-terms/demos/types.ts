import type { Kit, Tick } from '../kit';
import type { Tag, V3 } from '../poly';

export interface Demo {
  /** 每一步的名字（時間軸上的階段） */
  steps: readonly string[];
  /** 每一步幾秒，預設 2 */
  secs?: readonly number[];
  /** 鏡頭：左右幾度、上下幾度、多遠 */
  look?: readonly [number, number, number];
  aim?: V3;
  /** false：照 look 的距離，不自動放滿畫面 */
  fit?: boolean;
  /** 一開始有沒有線框（預設有） */
  wire?: boolean;
  /** 最看得懂的那一刻是第幾秒：清單的小圖、拉數值時停在這裡（預設是最後做完的樣子） */
  shot?: number;
  /** 顏色代表什麼 */
  legend?: readonly (readonly [Tag, string])[];
  build: (k: Kit) => Tick;
}
export type Demos = Record<string, Demo>;
