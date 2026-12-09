/**
 * Universal VTT（`.dd2vtt`，Dungeondraft 的匯出格式 0.3）：Foundry VTT 的 Universal Battlemap Importer、
 * Arkenforge、Owlbear Rodeo 的外掛等都讀得懂的 JSON。欄位（照格式的公開說明）：
 *
 * - `format`: 0.3
 * - `resolution`: `{ map_origin: { x, y }, map_size: { x, y }, pixels_per_grid }`——地圖的大小以「格」計，
 *   每格幾 px；座標原點是圖片的左上角（map_origin 0, 0）。
 * - `line_of_sight`: 牆，折線的陣列（每條是 `{ x, y }` 的陣列，單位是格）。
 * - `objects_line_of_sight`: 物件的影子（本站沒有，空陣列）。
 * - `portals`: 門與窗：`{ position（中點）, bounds: [兩端], rotation（弧度）, closed, freestanding }`。
 *   關著的門 closed: true；窗與開著的門 closed: false（匯入 Foundry 時變成不擋視線、擋移動的線）。
 * - `environment`: `{ baked_lighting: false（圖上沒有畫光影）, ambient_light: 'ffffffff' }`。
 * - `lights`: `{ position, range（格）, intensity, color（AARRGGBB，不加 #）, shadows }`。
 * - `image`: 地圖圖片的 base64（不含 `data:` 的開頭）。
 *
 * 這裡的輸入是「圖片的 px」（圖片左上角是 0, 0）；輸出的座標＝px ÷ 每格 px，取到小數 4 位。
 */

import { chainSegments } from './network';
import type { Barrier, Box, Lamp, Vec } from './types';

export interface UvttScene {
  /** 圖片的寬高（px） */
  width: number;
  height: number;
  /** 每格 px */
  pixelsPerGrid: number;
  /** 牆、門、窗（圖片的 px） */
  barriers: readonly Barrier[];
  /** 光源（位置是圖片的 px，半徑是格） */
  lamps: readonly Lamp[];
  /** 圖片：data URL 或 base64 */
  image: string;
}

export interface UvttPoint {
  x: number;
  y: number;
}

export interface UvttPortal {
  position: UvttPoint;
  bounds: [UvttPoint, UvttPoint];
  rotation: number;
  closed: boolean;
  freestanding: boolean;
}

export interface UvttLight {
  position: UvttPoint;
  range: number;
  intensity: number;
  color: string;
  shadows: boolean;
}

export interface UvttFile {
  format: number;
  resolution: { map_origin: UvttPoint; map_size: UvttPoint; pixels_per_grid: number };
  line_of_sight: UvttPoint[][];
  objects_line_of_sight: UvttPoint[][];
  portals: UvttPortal[];
  environment: { baked_lighting: boolean; ambient_light: string };
  lights: UvttLight[];
  image: string;
}

export const UVTT_FORMAT = 0.3;

const r4 = (v: number) => Math.round(v * 10000) / 10000 + 0;

/** data URL → 只有 base64 的部分（已經是 base64 時照舊） */
export function base64Of(image: string): string {
  const comma = image.indexOf(',');
  if (image.startsWith('data:') && comma >= 0) return image.slice(comma + 1);
  return image;
}

/** `#rrggbb` → `ffrrggbb`（AARRGGBB 小寫，不加 #）；格式不對時暖白 */
export function argbOf(color: string): string {
  const m = /^#?([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(color.trim());
  if (!m) return 'ffffd8a0';
  return `${(m[2] ?? 'ff').toLowerCase()}${m[1].toLowerCase()}`;
}

export function buildUvtt(scene: UvttScene): UvttFile {
  const ppg = Math.max(1, Math.round(scene.pixelsPerGrid));
  const g = (x: number, y: number): UvttPoint => ({ x: r4(x / ppg), y: r4(y / ppg) });
  const walls = scene.barriers.filter((b) => b.kind === 'wall');
  const lines = chainSegments(walls).map((line) => line.map((p) => g(p.x, p.y)));
  const portals: UvttPortal[] = scene.barriers
    .filter((b) => b.kind !== 'wall')
    .map((b) => {
      const a = g(b.x1, b.y1);
      const c = g(b.x2, b.y2);
      return {
        position: g((b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2),
        bounds: [a, c],
        rotation: Math.round(Math.atan2(b.y2 - b.y1, b.x2 - b.x1) * 1e6) / 1e6 + 0,
        closed: b.kind === 'door' && !b.open,
        freestanding: false,
      };
    });
  const lights: UvttLight[] = scene.lamps.map((l) => ({
    position: g(l.x, l.y),
    range: r4(l.range),
    intensity: 1,
    color: argbOf(l.color),
    shadows: true,
  }));
  return {
    format: UVTT_FORMAT,
    resolution: {
      map_origin: { x: 0, y: 0 },
      map_size: { x: r4(scene.width / ppg), y: r4(scene.height / ppg) },
      pixels_per_grid: ppg,
    },
    line_of_sight: lines,
    objects_line_of_sight: [],
    portals,
    environment: { baked_lighting: false, ambient_light: 'ffffffff' },
    lights,
    image: base64Of(scene.image),
  };
}

/**
 * 牆與光源搬到一個範圍裡（匯出範圍）：座標減掉範圍的左上角、乘上倍率；牆只留範圍裡的部分（Liang–Barsky 裁切），
 * 光源只留範圍裡的。
 */
export function cropScene(
  barriers: readonly Barrier[],
  lamps: readonly Lamp[],
  rect: Box,
  scale: number,
): { barriers: Barrier[]; lamps: Lamp[] } {
  const out: Barrier[] = [];
  for (const b of barriers) {
    const c = clipSegment({ x: b.x1, y: b.y1 }, { x: b.x2, y: b.y2 }, rect);
    if (!c) continue;
    const nb: Barrier = {
      x1: (c[0].x - rect.x) * scale,
      y1: (c[0].y - rect.y) * scale,
      x2: (c[1].x - rect.x) * scale,
      y2: (c[1].y - rect.y) * scale,
      kind: b.kind,
    };
    if (Math.hypot(nb.x2 - nb.x1, nb.y2 - nb.y1) < 1e-6) continue;
    if (b.kind === 'door' && b.open) nb.open = true;
    out.push(nb);
  }
  const ls = lamps
    .filter(
      (l) => l.x >= rect.x && l.x <= rect.x + rect.w && l.y >= rect.y && l.y <= rect.y + rect.h,
    )
    .map((l) => ({ ...l, x: (l.x - rect.x) * scale, y: (l.y - rect.y) * scale }));
  return { barriers: out, lamps: ls };
}

/** 線段裁切到矩形裡；整段在外面時 null */
export function clipSegment(a: Vec, b: Vec, r: Box): [Vec, Vec] | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  const edges: [number, number][] = [
    [-dx, a.x - r.x],
    [dx, r.x + r.w - a.x],
    [-dy, a.y - r.y],
    [dy, r.y + r.h - a.y],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) {
      if (t > t1) return null;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return null;
      if (t < t1) t1 = t;
    }
  }
  return [
    { x: a.x + t0 * dx, y: a.y + t0 * dy },
    { x: a.x + t1 * dx, y: a.y + t1 * dy },
  ];
}
