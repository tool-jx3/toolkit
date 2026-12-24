/**
 * 一串圖元畫出來佔多大（2026-12-24，角色提示詞的服裝拆解：把一件衣服裁下來放進格子）。
 * 曲線取 8 個點、圓弧用半徑估；文字與線寬不算。看不到的東西（沒有圖元）回傳 null。純計算。
 */
import type { Shape } from './index';

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}
type Put = (x: number, y: number) => void;
const TOKEN = /([a-zA-Z])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/gi;
const COUNT: Record<string, number> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  Q: 4,
  T: 2,
  C: 6,
  S: 4,
  A: 7,
  Z: 0,
};

function walk(d: string, put: Put): void {
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  /* 上一段的控制點（T、S 用） */
  let cx = 0;
  let cy = 0;
  const tokens: (string | number)[] = [...d.matchAll(TOKEN)].map((m) => m[1] ?? Number(m[2]));
  let i = 0;
  let cmd = 'M';
  const curve = (p: readonly number[]) => {
    const n = p.length / 2;
    for (let k = 1; k <= 8; k++) {
      const t = k / 8;
      const pts = [...p];
      for (let m = n - 1; m > 0; m--)
        for (let j = 0; j < m; j++) {
          pts[j * 2] = pts[j * 2]! + (pts[j * 2 + 2]! - pts[j * 2]!) * t;
          pts[j * 2 + 1] = pts[j * 2 + 1]! + (pts[j * 2 + 3]! - pts[j * 2 + 1]!) * t;
        }
      put(pts[0]!, pts[1]!);
    }
  };
  while (i < tokens.length) {
    const t = tokens[i];
    if (typeof t === 'string') {
      cmd = t;
      i++;
    } else if (cmd === 'M') cmd = 'L';
    else if (cmd === 'm') cmd = 'l';
    const up = cmd.toUpperCase();
    const n = COUNT[up];
    if (n === undefined) return;
    if (up === 'Z') {
      x = sx;
      y = sy;
      if (typeof tokens[i] === 'number') return;
      continue;
    }
    const a = tokens.slice(i, i + n).map(Number);
    if (a.length < n || a.some((v) => Number.isNaN(v))) return;
    i += n;
    const rel = cmd !== up;
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    if (up === 'H') x = ox + a[0]!;
    else if (up === 'V') y = oy + a[0]!;
    else if (up === 'A') {
      const nx = ox + a[5]!;
      const ny = oy + a[6]!;
      const mx = (x + nx) / 2;
      const my = (y + ny) / 2;
      const far = Math.max(1, Math.hypot(nx - x, ny - y) / 2);
      const rx = Math.min(Math.abs(a[0]!), far);
      const ry = Math.min(Math.abs(a[1]!), far);
      put(mx - rx, my - ry);
      put(mx + rx, my + ry);
      x = nx;
      y = ny;
    } else {
      const p = a.map((v, k) => v + (k % 2 ? oy : ox));
      const smooth = up === 'S' || up === 'T';
      if (smooth) p.unshift(2 * x - cx, 2 * y - cy);
      if (p.length > 2) {
        curve([x, y, ...p]);
        cx = p.at(-4)!;
        cy = p.at(-3)!;
      }
      x = p.at(-2)!;
      y = p.at(-1)!;
      if (up === 'M') {
        sx = x;
        sy = y;
      }
      if (p.length > 2) {
        put(x, y);
        continue;
      }
    }
    cx = x;
    cy = y;
    put(x, y);
  }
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
      if (s.clip) walk(s.clip, inner);
      else visit(s.items, inner);
    }
  }
}

export function shapeBounds(items: readonly Shape[]): Bounds | null {
  let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
  visit(items, (x, y) => {
    l = Math.min(l, x);
    r = Math.max(r, x);
    t = Math.min(t, y);
    b = Math.max(b, y);
  });
  return Number.isFinite(l) ? { x: l, y: t, w: r - l, h: b - t } : null;
}
