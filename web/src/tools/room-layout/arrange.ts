/**
 * 多選的對齊與平均分布（規格 F69）：只算新的位置，不改資料（actions.ts 寫進版面）。
 */
import type { Item } from './model';

export type AlignMode = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom';
type Axis = 'x' | 'y';
type Box = Pick<Item, 'id' | 'x' | 'y' | 'width' | 'height'>;

/** 對齊：每一種對到選取範圍的哪個方向、哪個位置（0＝起點、0.5＝中央、1＝終點） */
const ALIGN_TO: Record<AlignMode, { axis: Axis; at: number }> = {
  left: { axis: 'x', at: 0 },
  centerX: { axis: 'x', at: 0.5 },
  right: { axis: 'x', at: 1 },
  top: { axis: 'y', at: 0 },
  centerY: { axis: 'y', at: 0.5 },
  bottom: { axis: 'y', at: 1 },
};

const lengthOf = (axis: Axis) => (axis === 'x' ? 'width' : 'height');

/** 對齊後每個部件在那個方向的位置（格，整數） */
export function alignedSpots(
  picked: readonly Box[],
  mode: AlignMode,
): { axis: Axis; spots: Map<string, number> } {
  const { axis, at } = ALIGN_TO[mode];
  const len = lengthOf(axis);
  const lo = Math.min(...picked.map((it) => it[axis]));
  const hi = Math.max(...picked.map((it) => it[axis] + it[len]));
  const anchor = lo + (hi - lo) * at;
  return {
    axis,
    spots: new Map(picked.map((it) => [it.id, Math.round(anchor - it[len] * at)])),
  };
}

/**
 * 平均分布後的位置：頭尾不動，部件之間空一樣寬。
 * 加起來比範圍長（空隙是負的）時改成中心點等距（第一個與最後一個的中心不動），不會擠成一團。
 */
export function spreadSpots(
  picked: readonly Box[],
  dir: 'h' | 'v',
): { axis: Axis; spots: Map<string, number> } {
  const axis: Axis = dir === 'h' ? 'x' : 'y';
  const len = lengthOf(axis);
  const spots = new Map<string, number>();
  const order = picked.slice().sort((a, b) => a[axis] - b[axis]);
  const head = order[0][axis];
  const tail = order[order.length - 1];
  const filled = order.reduce((sum, it) => sum + it[len], 0);
  const space = (tail[axis] + tail[len] - head - filled) / (order.length - 1);
  if (space >= 0) {
    order.reduce((at, it) => {
      spots.set(it.id, Math.round(at));
      return at + it[len] + space;
    }, head);
    return { axis, spots };
  }
  const mid = (it: Box) => it[axis] + it[len] / 2;
  const byMid = picked.slice().sort((a, b) => mid(a) - mid(b));
  const first = mid(byMid[0]);
  const step = (mid(byMid[byMid.length - 1]) - first) / (byMid.length - 1);
  byMid.forEach((it, i) => {
    spots.set(it.id, Math.round(first + step * i - it[len] / 2));
  });
  return { axis, spots };
}
