/**
 * 看桌子的鏡頭：平面（正上方）與立體（斜著看、可以轉）用同一組算式，畫面用 CSS 3D 轉換。
 *
 * 盤面座標的單位是格；`cx、cy` 是畫面正中央對到的那一點，`zoom` 是一格幾 px，`tilt` 是往後倒幾度，`yaw` 是轉幾度。
 */
export interface Camera {
  cx: number;
  cy: number;
  zoom: number;
  tilt: number;
  yaw: number;
}
export interface View {
  w: number;
  h: number;
}
export interface Pt {
  x: number;
  y: number;
}
/** 盤面的內部解析度：一格 48 px，再用 scale 放大縮小 */
export const CELL = 48;
export const DEPTH = 1500;
const RAD = Math.PI / 180;

export const clampCamera = (c: Camera, cols: number, rows: number): Camera => ({
  cx: Math.min(cols + 4, Math.max(-4, c.cx)),
  cy: Math.min(rows + 4, Math.max(-4, c.cy)),
  zoom: Math.min(180, Math.max(8, c.zoom)),
  tilt: Math.min(72, Math.max(0, c.tilt)),
  yaw: ((c.yaw % 360) + 360) % 360,
});

/** 盤面那一層的 CSS transform（原點放在畫面正中央，透視的中心也在那裡） */
export function worldTransform(c: Camera): string {
  const s = c.zoom / CELL;
  return (
    `scale3d(${s},${s},${s}) rotateX(${c.tilt}deg) rotateZ(${c.yaw}deg) ` +
    `translate3d(${-c.cx * CELL}px,${-c.cy * CELL}px,0)`
  );
}

/** 盤面上的一點（高度 z 格）在畫面上的位置（畫面左上角是 0） */
export function toScreen(c: Camera, v: View, p: Pt, z = 0): Pt {
  const dx = (p.x - c.cx) * c.zoom;
  const dy = (p.y - c.cy) * c.zoom;
  const dz = z * c.zoom;
  const cos = Math.cos(c.yaw * RAD);
  const sin = Math.sin(c.yaw * RAD);
  const x = dx * cos - dy * sin;
  const y = dx * sin + dy * cos;
  const ct = Math.cos(c.tilt * RAD);
  const st = Math.sin(c.tilt * RAD);
  const k = DEPTH / (DEPTH - (y * st + dz * ct));
  return { x: v.w / 2 + x * k, y: v.h / 2 + (y * ct - dz * st) * k };
}

/** 畫面上的一點對到盤面的哪裡（`toScreen` 的反算，高度 0）；在地平線以上時夾在很遠的地方 */
export function toBoard(c: Camera, v: View, s: Pt): Pt {
  const o = offset(c, v, s);
  return { x: c.cx + o.x, y: c.cy + o.y };
}
function offset(c: Camera, v: View, s: Pt): Pt {
  const sx = s.x - v.w / 2;
  const sy = s.y - v.h / 2;
  const ct = Math.cos(c.tilt * RAD);
  const st = Math.sin(c.tilt * RAD);
  const under = Math.max(DEPTH * 0.05, ct * DEPTH + sy * st);
  const y = (sy * DEPTH) / under;
  const x = (sx * (DEPTH - y * st)) / DEPTH;
  const cos = Math.cos(c.yaw * RAD);
  const sin = Math.sin(c.yaw * RAD);
  return { x: (x * cos + y * sin) / c.zoom, y: (-x * sin + y * cos) / c.zoom };
}
/** 換了縮放、角度之後，讓盤面上的 `at` 還在畫面的 `s` 這個位置 */
export function pin(c: Camera, v: View, s: Pt, at: Pt): Camera {
  const o = offset(c, v, s);
  return { ...c, cx: at.x - o.x, cy: at.y - o.y };
}

/** 整張地圖剛好放進畫面：立體時看四個角（加一點高度給站著的棋子）有沒有超出去，慢慢縮小、對正 */
export function fitCamera(v: View, cols: number, rows: number, tilt = 0, yaw = 0): Camera {
  let c: Camera = {
    cx: cols / 2,
    cy: rows / 2,
    zoom: Math.min(v.w / (cols + 1), v.h / (rows + 1)),
    tilt,
    yaw,
  };
  if (!tilt) return clampCamera(c, cols, rows);
  c.zoom *= 1.6;
  const corners = [0, cols].flatMap((x) => [0, rows].map((y) => ({ x, y })));
  for (let i = 0; i < 40; i++) {
    const at = [
      ...corners.map((p) => toScreen(c, v, p)),
      ...corners.map((p) => toScreen(c, v, p, 1)),
    ];
    const xs = at.map((p) => p.x);
    const ys = at.map((p) => p.y);
    const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const mid = toBoard(c, v, { x: (l + r) / 2, y: (t + b) / 2 });
    c = { ...c, cx: c.cx + (mid.x - c.cx) * 0.6, cy: c.cy + (mid.y - c.cy) * 0.6 };
    const k = Math.min((v.w - 24) / (r - l), (v.h - 24) / (b - t));
    if (k < 1) c.zoom *= Math.max(0.8, k);
  }
  return clampCamera(c, cols, rows);
}

/** 量距離：斜走照直線算、四捨五入到 0.1 */
export const distance = (a: Pt, b: Pt): number =>
  Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 10) / 10;

/** 放開時對齊格子（大小不是整數的對齊半格） */
export function snapTo(p: Pt, size: number): Pt {
  const step = size >= 1 && Number.isInteger(size) ? 1 : 0.5;
  return { x: Math.round(p.x / step) * step, y: Math.round(p.y / step) * step };
}
