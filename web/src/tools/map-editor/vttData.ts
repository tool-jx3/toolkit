/**
 * VTT 的牆與光源（規格 1.20、3.1 的 `vtt`）：跟著地圖儲存，世界座標 px。
 * 沒有任何牆與光源時不存這個欄位（既有的地圖資料逐位元組不變）。純資料，不 import Fabric。
 */
import { BARRIER_KINDS, type Barrier, type Lamp } from '@/core/vtt';

export interface VttData {
  /** 牆、門、窗（門有 open） */
  walls: Barrier[];
  /** 光源（半徑以格計） */
  lights: Lamp[];
}

/** 光源半徑的範圍（格） */
export const LAMP_RANGE = { min: 0.5, max: 60 } as const;

const fin = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const r2 = (v: number) => Math.round(v * 100) / 100;

/** 讀進來的 `vtt` 整理（型別不對的項目拿掉，種類不是牆、門、窗的也拿掉）；沒有內容時 undefined */
export function sanitizeVtt(raw: unknown): VttData | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const walls: Barrier[] = [];
  if (Array.isArray(o.walls))
    for (const w of o.walls) {
      if (!w || typeof w !== 'object') continue;
      const b = w as Record<string, unknown>;
      if (!fin(b.x1) || !fin(b.y1) || !fin(b.x2) || !fin(b.y2)) continue;
      /* 不認得的種類（不是牆、門、窗）也是型別不對：拿掉 */
      if (!(BARRIER_KINDS as readonly unknown[]).includes(b.kind)) continue;
      const kind = b.kind as Barrier['kind'];
      const out: Barrier = { x1: r2(b.x1), y1: r2(b.y1), x2: r2(b.x2), y2: r2(b.y2), kind };
      if (kind === 'door' && b.open === true) out.open = true;
      if (out.x1 === out.x2 && out.y1 === out.y2) continue;
      walls.push(out);
    }
  const lights: Lamp[] = [];
  if (Array.isArray(o.lights))
    for (const l of o.lights) {
      if (!l || typeof l !== 'object') continue;
      const v = l as Record<string, unknown>;
      if (!fin(v.x) || !fin(v.y)) continue;
      const range = fin(v.range) ? Math.min(LAMP_RANGE.max, Math.max(LAMP_RANGE.min, v.range)) : 4;
      const color =
        typeof v.color === 'string' && /^#[0-9a-f]{6}$/i.test(v.color)
          ? v.color.toLowerCase()
          : '#ffc87a';
      lights.push({ x: r2(v.x), y: r2(v.y), range, color });
    }
  return walls.length || lights.length ? { walls, lights } : undefined;
}

/** 統計（面板用） */
export function vttCounts(walls: readonly Barrier[], lights: readonly Lamp[]) {
  let wall = 0;
  let door = 0;
  let window = 0;
  for (const b of walls) {
    if (b.kind === 'door') door++;
    else if (b.kind === 'window') window++;
    else wall++;
  }
  return { walls: wall, doors: door, windows: window, lights: lights.length };
}
