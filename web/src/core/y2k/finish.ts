/**
 * Y2K 的質感：同一個形狀換成實心、空心、立體、鉻金屬……。前十種是向量（存得成 SVG），
 * 鉻金屬、果凍、發光、像素要算每一點的顏色，照輸出的倍率算，放大也不會糊。
 */
import {
  cut,
  type Frame,
  frameOf,
  joined,
  type Loops,
  loopsPath,
  moved,
  offset,
  type Spot,
  shared,
  sharpened,
} from '@/core/path/clip';
import type { Gradient, Shape } from '@/core/vector';
import { mix, num } from '@/core/vector/kit';
import { rasterFinish } from './raster';

export const FINISHES = {
  solid: '實心',
  gradient: '漸層',
  outline: '空心',
  double: '多一圈線',
  echo: '一圈一圈',
  extrude: '立體',
  slats: '橫條',
  dots: '網點',
  grid: '網格',
  glitch: '錯位',
  chrome: '鉻金屬',
  jelly: '果凍',
  glow: '發光',
  pixel: '像素',
} as const;
export type FinishId = keyof typeof FINISHES;
export const FINISH_IDS = Object.keys(FINISHES) as FinishId[];
const RASTER = new Set<FinishId>(['chrome', 'jelly', 'glow', 'pixel']);
/** 存得成 SVG 的 */
export const isVector = (f: FinishId): boolean => !RASTER.has(f);

export const TONES = {
  silver: '銀',
  ice: '冰藍',
  pink: '粉紅',
  gold: '金',
  dark: '黑鉻',
  holo: '雷射彩虹',
} as const;
export type ToneId = keyof typeof TONES;

export const CORNERS = { round: '圓的', sharp: '尖的' } as const;
export type CornerId = keyof typeof CORNERS;

export interface Look {
  finish: FinishId;
  /** 主色、第二色、第三色 */
  main: string;
  sub: string;
  accent: string;
  /** 線的粗細（形狀長邊 200 時的單位） */
  line: number;
  /** 多深、多密、多大：每種質感的意思不同 */
  amount: number;
  /** 方向（度）：漸層、立體、橫條、光從哪裡來 */
  angle: number;
  tone: ToneId;
  /** 往外推的線、邊的轉角 */
  corner: CornerId;
  /** 外圍的邊 */
  border: number;
  borderColor: string;
}
export const PLAIN_LOOK: Look = {
  finish: 'chrome',
  main: '#111114',
  sub: '#5b7cfa',
  accent: '#ff5fb0',
  line: 5,
  amount: 50,
  angle: 90,
  tone: 'silver',
  corner: 'round',
  border: 0,
  borderColor: '#ffffff',
};
export interface Render {
  /** 形狀的 1 單位是多少線寬單位（放大過的文字大於 1） */
  unit?: number;
  /** 1 單位是輸出的幾 px（鉻金屬等要算點的才用到） */
  scale: number;
  /** 光轉到哪裡（0～1，會動的才給） */
  shine?: number;
}

const RAD = Math.PI / 180;
const path = (a: Loops, fill: string | Gradient): Shape => ({
  type: 'path',
  d: loopsPath(a),
  fill,
});
/** 沿著角度的漸層，剛好從一頭到另一頭 */
function flow(b: Frame, angle: number, ...colors: string[]): Gradient {
  const [dx, dy] = [Math.cos(angle * RAD), Math.sin(angle * RAD)];
  const half = (Math.abs(dx) * b.w + Math.abs(dy) * b.h) / 2;
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  return {
    kind: 'linear',
    x1: cx - dx * half,
    y1: cy - dy * half,
    x2: cx + dx * half,
    y2: cy + dy * half,
    stops: colors.map((c, i) => [i / (colors.length - 1), c] as const),
  };
}
/** 往一個方向拉出厚度：原本的、搬過去的、中間掃過的 */
function swept(a: Loops, dx: number, dy: number): Loops {
  const sides: Spot[][] = [];
  for (const r of a)
    for (const [i, p] of r.entries()) {
      const q = r[(i + 1) % r.length]!;
      const quad: Spot[] = [p, q, [q[0] + dx, q[1] + dy], [p[0] + dx, p[1] + dy]];
      const s = (q[0] - p[0]) * dy - (q[1] - p[1]) * dx;
      if (Math.abs(s) > 1e-6) sides.push(s < 0 ? quad.reverse() : quad);
    }
  /* 先各自整理成同一個方向再合起來，才不會互相抵銷 */
  return joined(joined(a), joined(moved(a, (x, y) => [x + dx, y + dy])), sides);
}
/** 和方向垂直的一條一條，越後面空隙越大 */
function slats(b: Frame, angle: number, n: number, gapFrom: number, gapTo: number): Loops {
  const [dx, dy] = [Math.cos(angle * RAD), Math.sin(angle * RAD)];
  const half = (Math.abs(dx) * b.w + Math.abs(dy) * b.h) / 2;
  const far = b.w + b.h;
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const step = (half * 2) / n;
  const bars: Spot[][] = [];
  for (let i = 0; i < n; i++) {
    const from = -half + i * step;
    const to = from + step * (1 - (gapFrom + ((gapTo - gapFrom) * i) / Math.max(1, n - 1)));
    const at = (u: number, v: number): Spot => [cx + dx * u - dy * v, cy + dy * u + dx * v];
    bars.push([at(from - 0.01, -far), at(to, -far), at(to, far), at(from - 0.01, far)]);
  }
  return bars;
}

const push = (a: Loops, by: number, corner: CornerId): Loops =>
  corner === 'sharp' ? sharpened(a, by) : offset(a, by, 'round');
function vectorFinish(a: Loops, o: Look, unit: number): Shape[] {
  const wider = (by: number) => push(a, by, o.corner);
  const w = o.line * unit;
  const k = o.amount / 100;
  const b = frameOf(a);
  switch (o.finish) {
    case 'gradient':
      return [path(a, flow(b, o.angle, o.main, o.sub, o.accent))];
    case 'outline':
      return [path(cut(a, offset(a, -w)), o.main)];
    case 'double': {
      const gap = (1.5 + k * 12) * unit;
      return [path(cut(wider(gap + w), wider(gap)), o.sub), path(a, o.main)];
    }
    case 'echo': {
      const gap = (1.5 + k * 9) * unit;
      const out: Shape[] = [];
      for (let i = 3; i > 0; i--) {
        const thin = w * (1 - (i - 1) * 0.28);
        const from = gap * i + w * (i - 1) * 0.86;
        out.push(path(cut(wider(from + thin), wider(from)), i % 2 ? o.sub : o.accent));
      }
      return [...out, path(a, o.main)];
    }
    case 'extrude': {
      const deep = (4 + k * 44) * unit;
      const [dx, dy] = [Math.cos(o.angle * RAD) * deep, Math.sin(o.angle * RAD) * deep];
      const edge = wider(w * 0.5);
      return [path(swept(edge, dx, dy), o.sub), path(a, o.main)];
    }
    case 'slats': {
      const n = Math.round(6 + k * 18);
      const bars = slats(b, o.angle, n, 0.08, 0.72);
      return [path(shared(a, bars), flow(b, o.angle, o.main, o.sub))];
    }
    case 'dots': {
      const step = (4 + (1 - k) * 12) * unit;
      const [dx, dy] = [Math.cos(o.angle * RAD), Math.sin(o.angle * RAD)];
      const half = (Math.abs(dx) * b.w + Math.abs(dy) * b.h) / 2 || 1;
      const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
      let d = '';
      const cols = Math.ceil(b.w / step) + 2;
      const rows = Math.ceil(b.h / (step * 0.866)) + 2;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const x = b.x + (i + (j % 2) / 2 - 0.5) * step;
          const y = b.y + (j - 0.5) * step * 0.866;
          const t = ((x - cx) * dx + (y - cy) * dy) / half / 2 + 0.5;
          const r = step * (0.1 + 0.54 * (1 - Math.min(1, Math.max(0, t))));
          d += `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-r * 2)} 0Z`;
        }
      return [
        { type: 'group', clip: loopsPath(a), items: [{ type: 'path', d, fill: o.main }] },
        path(cut(a, offset(a, -w * 0.45)), o.main),
      ];
    }
    case 'grid': {
      const step = (7 + (1 - k) * 22) * unit;
      const thin = Math.max(0.6 * unit, w * 0.42);
      let d = '';
      for (let x = b.x + step / 2; x < b.x + b.w; x += step)
        d += `M${num(x - thin / 2)} ${num(b.y)}h${num(thin)}v${num(b.h)}h${num(-thin)}Z`;
      for (let y = b.y + step / 2; y < b.y + b.h; y += step)
        d += `M${num(b.x)} ${num(y - thin / 2)}h${num(b.w)}v${num(thin)}h${num(-b.w)}Z`;
      return [
        { type: 'group', clip: loopsPath(a), items: [{ type: 'path', d, fill: o.sub }] },
        path(cut(a, offset(a, -w * 0.7)), o.main),
      ];
    }
    case 'glitch': {
      const n = 9;
      const far = (3 + k * 22) * unit;
      const h = b.h / n;
      const strip = (by: number, wide: number) =>
        joined(
          ...Array.from({ length: n }, (_, i) => {
            const y = b.y + i * h;
            const s = shared(a, [
              [
                [b.x - 1, y - 0.01],
                [b.x + b.w + 1, y - 0.01],
                [b.x + b.w + 1, y + h + 0.01],
                [b.x - 1, y + h + 0.01],
              ],
            ]);
            const dx = [0, 0.9, -0.35, 0, -1, 0.5, 0, 0.7, -0.6][i]! * far * wide + by;
            return moved(s, (x, yy) => [x + dx, yy]);
          }),
        );
      const split = w * 0.9;
      return [
        path(strip(-split, 1), o.sub),
        path(strip(split, 1), o.accent),
        path(strip(0, 1), o.main),
      ];
    }
    default:
      return [path(a, o.main)];
  }
}

/** 這種質感會比形狀大多少（單位同形狀）：左、上、右、下 */
export function spread(o: Look, unit = 1): [number, number, number, number] {
  const k = o.amount / 100;
  const w = o.line * unit;
  const even = (v: number): [number, number, number, number] => [v, v, v, v];
  const add = o.border * unit * (o.corner === 'sharp' ? 3.4 : 1);
  let s = even(0);
  /* 尖的轉角會伸得比較遠 */
  const reach = o.corner === 'sharp' ? 3.4 : 1;
  if (o.finish === 'double') s = even(((1.5 + k * 12) * unit + w) * reach);
  else if (o.finish === 'echo') s = even(((1.5 + k * 9) * 3 * unit + w * 2.4) * reach);
  else if (o.finish === 'glow') s = even((14 + k * 46) * unit);
  else if (o.finish === 'pixel') s = even(6 * unit);
  else if (o.finish === 'glitch') {
    const x = (3 + k * 22) * unit + w;
    s = [x, 0, x, 0];
  } else if (o.finish === 'extrude') {
    const deep = (4 + k * 44) * unit;
    const [dx, dy] = [Math.cos(o.angle * RAD) * deep, Math.sin(o.angle * RAD) * deep];
    s = [
      Math.max(0, -dx) + w * 2,
      Math.max(0, -dy) + w * 2,
      Math.max(0, dx) + w * 2,
      Math.max(0, dy) + w * 2,
    ];
  }
  return [s[0] + add, s[1] + add, s[2] + add, s[3] + add];
}

const memo = new WeakMap<Loops, Map<string, Shape[]>>();
/** 套上質感 */
export function finished(a: Loops, o: Look, r: Render): Shape[] {
  if (!a.length) return [];
  const vector = isVector(o.finish);
  const unit = r.unit ?? 1;
  const key = JSON.stringify(vector ? [o, unit] : [o, unit, r.scale, r.shine ?? null]);
  const seen = memo.get(a) ?? new Map<string, Shape[]>();
  memo.set(a, seen);
  const hit = seen.get(key);
  if (hit) return hit;
  const out: Shape[] = [];
  if (o.border) {
    const w = o.border * unit;
    const base = o.finish === 'extrude' ? extruded(a, o, unit) : a;
    out.push(path(push(joined(base), w, o.corner), o.borderColor));
  }
  out.push(...(vector ? vectorFinish(a, o, unit) : rasterFinish(a, o, { ...r, unit })));
  /* 光在轉的：小圖把一整圈都留著，重播才順 */
  const b = frameOf(a);
  const looping = r.shine !== undefined && b.w * b.h * r.scale ** 2 < 1.1e6;
  if (seen.size >= (vector ? 12 : looping ? 30 : 3)) seen.delete(seen.keys().next().value!);
  seen.set(key, out);
  return out;
}
function extruded(a: Loops, o: Look, unit: number): Loops {
  const deep = (4 + (o.amount / 100) * 44) * unit;
  return swept(a, Math.cos(o.angle * RAD) * deep, Math.sin(o.angle * RAD) * deep);
}
/** 縮圖、素材庫用的顏色：從主色配出另外兩色 */
export const lookFrom = (finish: FinishId, main: string, sub: string, accent: string): Look => ({
  ...PLAIN_LOOK,
  finish,
  main,
  sub: finish === 'extrude' ? mix(main, '#000000', 0.55) : sub,
  accent,
  angle: finish === 'extrude' ? 60 : 90,
});
