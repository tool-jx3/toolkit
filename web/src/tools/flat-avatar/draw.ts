/** 畫扁平風零件的小工具：整個剪影（貼紙白邊用）、網點、彎彎的髮束、左右一對 */
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { mix, type Pt, path, rect } from '@/core/vector/kit';

/** 填色的路徑；邊緣加一點同色的線，尖角才不會太利 */
export const fill = (d: string, color: string, soft = 0): Shape =>
  soft
    ? path(d, { fill: color, stroke: color, width: soft, join: 'round', cap: 'round' })
    : path(d, { fill: color });
/** 圓頭的粗線 */
export const bar = (d: string, color: string, width: number): Shape =>
  path(d, { stroke: color, width, cap: 'round', join: 'round' });
export const group = (
  items: readonly Shape[],
  at: Omit<GroupShape, 'type' | 'items'> = {},
): Shape => ({
  type: 'group',
  items,
  ...at,
});
type GroupShape = Extract<Shape, { type: 'group' }>;
export const mirrored = (items: readonly Shape[]): Shape => group(items, { mirror: true });
/** 右邊一份、左邊相反的一份 */
export const pair = (items: readonly Shape[]): Shape[] => [group(items), mirrored(items)];

/** 整個圖形往外長一圈的單色剪影；裁切的群組（網點）不算 */
export function silhouette(items: readonly Shape[], color: string, grow: number): Shape[] {
  const out: Shape[] = [];
  for (const s of items) {
    if (s.type === 'group') {
      if (s.clip) continue;
      const inner = silhouette(s.items, color, grow / (s.scale ?? 1));
      if (inner.length) out.push({ ...s, opacity: undefined, items: inner });
    } else if (s.type === 'text') {
      out.push({
        ...s,
        fill: color,
        stroke: color,
        width: (s.stroke ? (s.width ?? 1) : 0) + grow * 2,
      });
    } else if (s.type !== 'image') {
      out.push({
        ...s,
        fill: s.fill ? color : undefined,
        stroke: color,
        width: (s.stroke ? (s.width ?? 1) : 0) + grow * 2,
        join: 'round',
        cap: 'round',
        dash: undefined,
        opacity: undefined,
      });
    }
  }
  return out;
}

/**
 * 網點：斜的格子，從 from 到 to 越來越大（from 那邊沒有）。只算 box 裡面的，再用 clip 裁成零件的形狀。
 */
export function dots(
  clip: string,
  box: readonly [x: number, y: number, w: number, h: number],
  from: Pt,
  to: Pt,
  color: string,
  size = 19,
): Shape {
  const [bx, by, w, h] = box;
  const [vx, vy] = [to[0] - from[0], to[1] - from[1]];
  const len = vx * vx + vy * vy || 1;
  let d = '';
  const row = size / 2;
  for (let j = 0; j * row < h; j++)
    for (let x = bx + (j % 2 ? size / 2 : 0); x < bx + w; x += size) {
      const y = by + j * row;
      const t = ((x - from[0]) * vx + (y - from[1]) * vy) / len;
      const r = Math.min(1, t) * size * 0.3;
      if (r < size * 0.045) continue;
      const [a, b] = [num(r), num(r * 2)];
      d += `M${num(x - r)} ${num(y)}a${a} ${a} 0 1 0 ${b} 0a${a} ${a} 0 1 0 -${b} 0z`;
    }
  return group([path(d, { fill: color })], { clip });
}

/** 從髮根到髮尾的一束（葉子的形狀）；w 是最寬的地方、bend 往右彎多少 */
export function strand(from: Pt, to: Pt, w: number, bend = 0): string {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const len = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / len, dx / len];
  const at = (t: number, off: number): string =>
    `${num(from[0] + dx * t + nx * off)} ${num(from[1] + dy * t + ny * off)}`;
  return `M${num(from[0])} ${num(from[1])}C${at(0.25, -bend - w / 2)} ${at(0.7, -bend - w / 2)} ${num(
    to[0],
  )} ${num(to[1])}C${at(0.6, -bend + w / 2)} ${at(0.25, -bend + w / 2)} ${num(from[0])} ${num(
    from[1],
  )}Z`;
}

/**
 * 一排髮尾：從目前的點開始，照 pts（尖、谷、尖、谷…）連過去。髮束中間鼓、尾巴尖；
 * lean 往哪邊梳（正數往右）。
 */
export function fringe(start: Pt, pts: readonly Pt[], lean = 0): string {
  let [x, y] = start;
  let d = '';
  for (const [tx, ty] of pts) {
    const down = ty > y;
    /* 往下（谷→尖）：先直直往下再收尖；往上（尖→谷）：反過來 */
    const k = down ? 0.18 : 0.82;
    d += `Q${num(x + (tx - x) * k + lean)} ${num(down ? y + (ty - y) * 0.62 : ty + (y - ty) * 0.62)} ${num(tx)} ${num(ty)}`;
    [x, y] = [tx, ty];
  }
  return d;
}

export const WHITE = '#fffdfb';
export const dark = (c: string, t = 0.24): string => mix(c, '#1c1a2e', t);
export const light = (c: string, t = 0.4): string => mix(c, '#ffffff', t);

/** 蝴蝶結（中心 (0, 0)、寬約 230） */
export const bowShape = (color: string, knot: string): Shape[] => [
  fill(
    'M0 0C-34 -54 -96 -62 -108 -40C-118 -10 -116 24 -104 40C-84 54 -34 40 0 0ZM0 0C34 -54 96 -62 108 -40C118 -10 116 24 104 40C84 54 34 40 0 0Z',
    color,
    8,
  ),
  bar('M-30 -6L-74 -14M-28 10L-66 18M30 -6L74 -14M28 10L66 18', dark(color), 7),
  rect(-20, -23, 40, 46, { fill: knot, radius: 13 }),
];
