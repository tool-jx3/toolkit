/**
 * 一串圖元畫出來佔多大（2026-12-24，角色提示詞的服裝拆解：把一件衣服裁下來放進格子）。
 * 文字與線寬不算。看不到的東西（沒有圖元）回傳 null。純計算。
 */
import type { Shape } from './index';
import { trace } from './trace';

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}
type Put = (x: number, y: number) => void;
const walk = (d: string, put: Put): void => {
  for (const t of trace(d)) for (const [x, y] of t.pts) put(x, y);
};

/** 左、上、右、下 */
function extent(run: (put: Put) => void): [number, number, number, number] {
  let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
  run((x, y) => {
    l = Math.min(l, x);
    r = Math.max(r, x);
    t = Math.min(t, y);
    b = Math.max(b, y);
  });
  return [l, t, r, b];
}

function visit(items: readonly Shape[], put: Put): void {
  for (const s of items) {
    if (s.type === 'path') walk(s.d, put);
    else if (s.type === 'circle') {
      put(s.x - s.r, s.y - s.r);
      put(s.x + s.r, s.y + s.r);
    } else if (s.type === 'rect' || s.type === 'image') {
      put(s.x, s.y);
      put(s.x + s.w, s.y + s.h);
    } else if (s.type === 'group') {
      const k = s.scale ?? 1;
      const sx = s.mirror ? -k : k;
      const sy = k * (s.stretch ?? 1);
      const slant = Math.tan(((s.skew ?? 0) * Math.PI) / 180);
      const r = ((s.rotate ?? 0) * Math.PI) / 180;
      const [c, n] = [Math.cos(r), Math.sin(r)];
      const inner: Put = (x, y) => {
        const a = x * sx;
        const b = y * sy + a * slant;
        put((s.x ?? 0) + a * c - b * n, (s.y ?? 0) + a * n + b * c);
      };
      if (!s.clip) {
        visit(s.items, inner);
        continue;
      }
      /* 裁過的：內容和裁切範圍重疊的那一塊 */
      const a = extent((q) => walk(s.clip!, q));
      const b = extent((q) => visit(s.items, q));
      const l = Math.max(a[0], b[0]);
      const t = Math.max(a[1], b[1]);
      const e = Math.min(a[2], b[2]);
      const f = Math.min(a[3], b[3]);
      if (l > e || t > f) continue;
      inner(l, t);
      inner(e, t);
      inner(l, f);
      inner(e, f);
    }
  }
}

export function shapeBounds(items: readonly Shape[]): Bounds | null {
  const [l, t, r, b] = extent((put) => visit(items, put));
  return Number.isFinite(l) ? { x: l, y: t, w: r - l, h: b - t } : null;
}
