/**
 * 範例風景（F50；2026-12-25 改用共用的剪影風景）：只畫在預覽與差分縮圖後面，不會進匯出。依目前差分換成對應的時段或天氣
 * （晨、晝、昏、夜、陰天、雪景；沒開差分或對應不到時用白天）。
 */
import { drawShape, type Shape } from '@/core/vector';
import { rect } from '@/core/vector/kit';
import { type SceneOptions, scenery } from '@/core/vector/scenery';

export type SceneryId = 'morning' | 'day' | 'evening' | 'night' | 'overcast' | 'snowy';

/** 同一座村莊（同一個種子），只換時段與天氣，切換差分時看得出是同一個地方 */
const base = { scene: 'village', seed: 4, layers: 5, front: false, details: true } as const;
const LOOKS: Record<SceneryId, { scene: SceneOptions; veil?: string }> = {
  morning: { scene: { ...base, time: 'dawn', mist: 45, light: { x: 0.2, y: 0.4 }, clouds: 35 } },
  day: { scene: { ...base, time: 'day', mist: 55, light: { x: 0.68, y: 0.2 }, clouds: 40 } },
  evening: { scene: { ...base, time: 'dusk', mist: 35, light: { x: 0.8, y: 0.5 }, clouds: 35 } },
  night: { scene: { ...base, time: 'night', mist: 30, light: { x: 0.74, y: 0.22 }, clouds: 25 } },
  /* 陰天、雨、霧：蓋一層灰白，不要像暴風雨那麼暗 */
  overcast: {
    scene: { ...base, time: 'storm', mist: 70, light: null, clouds: 90 },
    veil: 'rgba(214,222,228,.34)',
  },
  snowy: {
    scene: { ...base, scene: 'snow', time: 'day', mist: 40, light: null, clouds: 70 },
    veil: 'rgba(232,238,244,.3)',
  },
};

/** 差分 id → 範例風景 */
const SCENE_OF: Record<string, SceneryId> = {
  morning: 'morning',
  day: 'day',
  evening: 'evening',
  night: 'night',
  sunny: 'day',
  cloudy: 'overcast',
  rain: 'overcast',
  fog: 'overcast',
  storm: 'overcast',
  snow: 'snowy',
  winter: 'snowy',
  autumn: 'evening',
  madness: 'night',
};

export function sceneryFor(variantsEnabled: boolean, id: string | null | undefined): SceneryId {
  return variantsEnabled && id ? (SCENE_OF[id] ?? 'day') : 'day';
}

/** 風景固定用 900 高來畫，再放大縮小到畫面 */
const H = 900;
const cache = new Map<string, readonly Shape[]>();
function shapesOf(key: SceneryId, w: number): readonly Shape[] {
  const id = `${key}|${w}`;
  let items = cache.get(id);
  if (!items) {
    const look = LOOKS[key] ?? LOOKS.day;
    items = [
      ...scenery(w, H, look.scene),
      ...(look.veil ? [rect(0, 0, w, H, { fill: look.veil })] : []),
    ];
    if (cache.size > 24) cache.clear();
    cache.set(id, items);
  }
  return items;
}

export function drawScenery(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  key: SceneryId,
): void {
  const k = h / H;
  c.save();
  c.setTransform(k, 0, 0, k, 0, 0);
  for (const s of shapesOf(key, Math.max(1, Math.round(w / k)))) drawShape(c, s);
  c.restore();
}
