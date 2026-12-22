/**
 * 成品的外框（規格 3.12）：STL、GLB 與介面寫的尺寸都用這一份，照**實際的表面**量（含底座；圓滑之後的）。
 * 圖案沒有佔滿格子時，格子的大小不是成品的大小。
 */
import type { Surface } from './surface';

export interface SolidBox {
  /** 最小的角、三邊的長（格） */
  min: [number, number, number];
  size: [number, number, number];
}

export function solidBox({ position, unit }: Surface): SolidBox {
  const min: SolidBox['min'] = [Infinity, Infinity, Infinity];
  const max: SolidBox['min'] = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < position.length; i++) {
    const k = i % 3;
    if (position[i] < min[k]) min[k] = position[i];
    if (position[i] > max[k]) max[k] = position[i];
  }
  if (!position.length) return { min: [0, 0, 0], size: [0, 0, 0] };
  return {
    min: [min[0] / unit, min[1] / unit, min[2] / unit],
    size: [(max[0] - min[0]) / unit, (max[1] - min[1]) / unit, (max[2] - min[2]) / unit],
  };
}

/** 比這個薄的地方常常印不出來（mm）：0.4 mm 的噴頭走兩圈 */
export const THIN = 0.8;

/** 最薄的地方是一格：不到 THIN 時回傳多薄、最長邊要加大到幾 mm（整數）；夠厚時 null */
export function thinSpot(
  surface: Surface,
  longestMm: number,
): { mm: number; longest: number } | null {
  const cells = Math.max(...solidBox(surface).size);
  const mm = longestMm / Math.max(cells, 1e-9);
  return mm < THIN - 1e-9 ? { mm, longest: Math.ceil(THIN * cells - 1e-6) } : null;
}

/** 成品的大小（mm；x、y、z）：最長的一邊是 longestMm */
export function solidSize(surface: Surface, longestMm: number): [number, number, number] {
  const { size } = solidBox(surface);
  const k = longestMm / Math.max(...size, 1e-9);
  return [size[0] * k, size[1] * k, size[2] * k];
}
