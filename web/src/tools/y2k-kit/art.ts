/**
 * Y2K 裝飾素材的成品：把形狀套上質感放到圖上、字的外框、底、會動的方式。
 * 用到鉻金屬、果凍、發光、像素（要一點一點算）時，整張在 `finish` 裡照輸出的倍率重畫，放大匯出不會糊；
 * 其他質感是純向量，可以存 SVG。
 */
import type { GlyphOutline } from '@/core/fonts/outline';
import { cut, type Frame, frameOf, joined, type Loops, loopsPath, offset } from '@/core/path/clip';
import { drawPicture, type Picture, type PictureFinish, type Shape } from '@/core/vector';
import { type Bitmap, createRandom, mix, num, path, rect } from '@/core/vector/kit';
import {
  arranged,
  buildShape,
  finished,
  isVector,
  type Look,
  lookFrom,
  pieceShape,
  spread,
} from '@/core/y2k';
import { LAYOUTS, type MotionId, type Y2kDoc } from './model';

export type Glyphs = ReadonlyMap<string, GlyphOutline>;
/** 畫圖時的環境 */
export interface Env {
  d: Y2kDoc;
  /** 1 單位是輸出的幾 px */
  k: number;
  /** 動畫走到哪裡（0～1）；停住的圖沒有 */
  t?: number;
  image?: Bitmap;
  /** 標題的字、小字 */
  big: Glyphs;
  small: Glyphs;
}
export type Assets = Pick<Env, 'image' | 'big' | 'small'>;

/* ---------- 形狀 ---------- */

/** 同樣的東西只算一次，而且回傳同一份（質感的快取認得出來） */
const kept = new Map<string, Loops>();
export function keep(key: string, make: () => Loops): Loops {
  let hit = kept.get(key);
  if (hit) kept.delete(key);
  else {
    hit = make();
    if (kept.size >= 160) kept.delete(kept.keys().next().value!);
  }
  kept.set(key, hit);
  return hit;
}
type Which = Pick<Y2kDoc, 'piece' | 'family' | 'knobs' | 'seed'>;
const customShape = (d: Which): Loops =>
  keep(JSON.stringify(['shape', d.family, d.knobs[d.family], d.seed]), () =>
    buildShape(d.family, d.knobs[d.family], d.seed),
  );
/** 圖案、自己調的那一個（加上變形與排列） */
export function singleShape(d: Y2kDoc): Loops {
  const own = d.mode === 'shape';
  const id = own ? [d.family, d.knobs[d.family], d.seed] : d.piece;
  return keep(JSON.stringify(['single', id, d.arrange]), () =>
    arranged(own ? customShape(d) : pieceShape(d.piece), d.arrange),
  );
}
/** 版面的主角 */
export const artShape = (d: Y2kDoc): Loops =>
  d.art === 'shape' ? customShape(d) : pieceShape(d.piece);

export const decoLook = (d: Y2kDoc): Look =>
  d.decoFinish === 'same' || d.decoFinish === d.look.finish
    ? d.look
    : {
        ...lookFrom(d.decoFinish, d.look.sub, d.look.accent, d.look.main),
        tone: d.look.tone,
        corner: d.look.corner,
      };

/* ---------- 會動的 ---------- */

/** 光轉一圈分成幾步（鉻金屬每一步都要重算） */
const SHINE_STEPS = 24;
interface Moving {
  dx: number;
  dy: number;
  turn: number;
  scale: number;
  stretch: number;
  opacity: number;
}
const STILL: Moving = { dx: 0, dy: 0, turn: 0, scale: 1, stretch: 1, opacity: 1 };
/** 走到 t 時搬到哪裡、多大；phase 讓好幾個不會同時動，size 是東西的長邊 */
export function moving(motion: MotionId, t: number, phase: number, size: number): Moving {
  const a = (t + phase) * Math.PI * 2;
  switch (motion) {
    case 'twinkle': {
      const v = 0.5 + 0.5 * Math.cos(a);
      const k = v * v * (3 - 2 * v);
      return { ...STILL, scale: 0.35 + 0.65 * k, opacity: 0.25 + 0.75 * k };
    }
    case 'spin':
      return { ...STILL, turn: (t + phase) * 360 };
    case 'flip': {
      const c = Math.cos(a);
      const w = Math.max(0.05, Math.abs(c)) * (c < 0 ? -1 : 1);
      return { ...STILL, scale: w, stretch: 1 / w };
    }
    case 'float':
      return { ...STILL, dy: Math.sin(a) * size * 0.045, turn: Math.cos(a) * 3 };
    default:
      return STILL;
  }
}
/** 一道斜斜的光掃過去；鉻金屬、果凍、發光自己會動，不用 */
function sheen(a: Loops, look: Look, unit: number, t: number): Shape[] {
  if (!['solid', 'gradient', 'outline', 'double', 'echo', 'extrude'].includes(look.finish))
    return [];
  const w = look.line * unit;
  const lit = look.finish === 'outline' ? edgeOf(a, w) : a;
  const b = frameOf(a);
  const at = -0.3 + 1.6 * t;
  const stop = (v: number) => Math.min(1, Math.max(0, v));
  return [
    path(loopsPath(lit), {
      fill: {
        kind: 'linear',
        x1: b.x,
        y1: b.y,
        x2: b.x + b.w,
        y2: b.y + b.h * 0.4,
        stops: [
          [stop(at - 0.16), '#ffffff00'],
          [stop(at - 0.02), at < -0.02 || at > 1.02 ? '#ffffff00' : '#ffffffe0'],
          [stop(at + 0.02), at < -0.02 || at > 1.02 ? '#ffffff00' : '#ffffffe0'],
          [stop(at + 0.16), '#ffffff00'],
        ],
      },
    }),
  ];
}
const edges = new WeakMap<Loops, readonly [number, Loops]>();
function edgeOf(a: Loops, w: number): Loops {
  const hit = edges.get(a);
  if (hit?.[0] === w) return hit[1];
  const e = cut(a, offset(a, -w));
  edges.set(a, [w, e]);
  return e;
}
const shineOf = (env: Env): number | undefined =>
  env.t !== undefined && env.d.motion === 'shine'
    ? (Math.floor(env.t * SHINE_STEPS + 1e-6) % SHINE_STEPS) / SHINE_STEPS
    : undefined;

/* ---------- 放到圖上 ---------- */

export interface Put {
  x: number;
  y: number;
  /** 長邊多大 */
  size: number;
  turn?: number;
  look?: Look;
  opacity?: number;
  /** 動的時候慢多少（0～1） */
  phase?: number;
  still?: boolean;
}
/** 圖案（長邊 200）放在 (x, y) 正中間 */
export function put(env: Env, a: Loops, p: Put): Shape {
  const look = p.look ?? env.d.look;
  const c = p.size / 200;
  const moves = env.t !== undefined && !p.still;
  const m = moves ? moving(env.d.motion, env.t!, p.phase ?? 0, p.size) : STILL;
  const shine = p.still ? undefined : shineOf(env);
  return {
    type: 'group',
    x: p.x + m.dx,
    y: p.y + m.dy,
    rotate: (p.turn ?? 0) + m.turn,
    scale: c * m.scale,
    stretch: m.stretch,
    opacity: (p.opacity ?? 1) * m.opacity,
    items: [
      ...finished(a, look, { scale: env.k * c, shine }),
      ...(shine === undefined ? [] : sheen(a, look, 1, env.t!)),
    ],
  };
}
/** 已經是圖上座標的形狀（字、框）；unit：線的粗細照多大的東西算 */
export function wear(
  env: Env,
  a: Loops,
  unit: number,
  { look = env.d.look, still = false }: { look?: Look; still?: boolean } = {},
): Shape {
  const shine = still ? undefined : shineOf(env);
  const m =
    env.t !== undefined && !still && env.d.motion === 'float'
      ? moving('float', env.t, 0.4, 160 * unit)
      : STILL;
  return {
    type: 'group',
    y: m.dy,
    items: [
      ...finished(a, look, { unit, scale: env.k, shine }),
      ...(shine === undefined ? [] : sheen(a, look, unit, env.t!)),
    ],
  };
}

/* ---------- 字 ---------- */

interface Words {
  x: number;
  y: number;
  size: number;
  /** 最寬多少，放不下就縮小 */
  max: number;
  anchor?: 'start' | 'middle' | 'end';
  /** 字寬 %、字距 %、往右斜幾度 */
  wide?: number;
  gap?: number;
  skew?: number;
}
const laid = new WeakMap<Glyphs, Map<string, readonly [Loops, number]>>();
/** 一行字的外框（y 是字的中線）；回傳外框與最後的字級 */
export function words(
  glyphs: Glyphs,
  text: string,
  o: Words,
  solid = true,
): readonly [Loops, number] {
  const seen = laid.get(glyphs) ?? new Map<string, readonly [Loops, number]>();
  laid.set(glyphs, seen);
  const key = JSON.stringify([text, o, solid]);
  const hit = seen.get(key);
  if (hit) return hit;
  const wide = (o.wide ?? 100) / 100;
  const gap = (o.gap ?? 0) / 100;
  const slant = Math.tan(((o.skew ?? 0) * Math.PI) / 180);
  const chars = [...text].map((c) => glyphs.get(c) ?? { rings: [], advance: c.trim() ? 0 : 0.36 });
  let total = -gap;
  for (const g of chars) total += g.advance * wide + gap;
  const size = Math.min(o.size, o.max / Math.max(0.01, total + Math.abs(slant) * 0.7));
  let x = o.anchor === 'start' ? 0 : o.anchor === 'end' ? -total : -total / 2;
  const rings: (readonly [number, number])[][] = [];
  for (const g of chars) {
    for (const r of g.rings)
      rings.push(
        r.map(([px, py]) => [
          o.x + (x + px * wide - (py + 0.37) * slant) * size,
          o.y + (py + 0.37) * size,
        ]),
      );
    x += g.advance * wide + gap;
  }
  const made = [solid ? joined(rings) : rings, size] as const;
  if (seen.size >= 80) seen.delete(seen.keys().next().value!);
  seen.set(key, made);
  return made;
}
/** 標題：套質感；可以換行（回傳圖元與字級） */
export function title(
  env: Env,
  text: string,
  o: Omit<Words, 'wide' | 'gap' | 'skew'> & { look?: Look; still?: boolean },
): Shape[] {
  const { d } = env;
  const { look, still, ...at } = o;
  const lines = text
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 3);
  if (!lines.length) return [];
  const style = { wide: d.wide, gap: d.gap, skew: d.skew };
  const each = at.size / (1 + (lines.length - 1) * 0.62);
  const size = Math.min(...lines.map((v) => words(env.big, v, { ...at, ...style, size: each })[1]));
  return lines.map((v, i) => {
    const [a] = words(env.big, v, {
      ...at,
      ...style,
      size,
      y: at.y + (i - (lines.length - 1) / 2) * size * 1.08,
    });
    /* 像素：格子小一點，筆畫多的字才看得懂 */
    const fine = (look ?? d.look).finish === 'pixel' ? 0.5 : 1;
    return wear(env, a, (size / 170) * fine, { look, still });
  });
}
/** 小字：單色 */
export function note(
  env: Env,
  text: string,
  o: Omit<Words, 'wide' | 'skew'> & { fill?: string },
): Shape[] {
  if (!text.trim()) return [];
  const { fill = env.d.ink, ...at } = o;
  const [a] = words(env.small, text, at, false);
  return a.length ? [path(loopsPath(a), { fill })] : [];
}

/* ---------- 底 ---------- */

export function ground(env: Env, w: number, h: number): Shape[] {
  const { d } = env;
  if (d.bg === 'none') return [];
  const full = (fill: Parameters<typeof rect>[4]['fill']) => rect(0, 0, w, h, { fill });
  const down = {
    kind: 'linear',
    x1: 0,
    y1: 0,
    x2: 0,
    y2: h,
    stops: [
      [0, d.back],
      [1, d.back2],
    ],
  } as const;
  const soft = mix(d.back, d.back2, 0.55);
  const u = Math.min(w, h) / 1000;
  switch (d.bg) {
    case 'plain':
      return [full(d.back)];
    case 'fade':
      return [full(down)];
    case 'grid': {
      const s = Math.min(w, h) / 16;
      const thin = 2 * u;
      let p = '';
      for (let x = (w % s) / 2; x <= w; x += s)
        p += `M${num(x - thin / 2)} 0h${num(thin)}V${num(h)}h${num(-thin)}Z`;
      for (let y = (h % s) / 2; y <= h; y += s)
        p += `M0 ${num(y - thin / 2)}H${num(w)}v${num(thin)}H0Z`;
      return [full(d.back), path(p, { fill: soft })];
    }
    case 'dots': {
      const s = Math.min(w, h) / 34;
      let p = '';
      for (let j = 0; j * s * 0.87 <= h + s; j++)
        for (let i = 0; i * s <= w + s; i++) {
          const x = (i + (j % 2) / 2) * s;
          const y = j * s * 0.87;
          const r = s * 0.62 * Math.max(0, (y / h) * 0.75 + (x / w) * 0.25 - 0.12) ** 1.2;
          if (r > 0.4 * u)
            p += `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-r * 2)} 0Z`;
        }
      return [full(d.back), path(p, { fill: d.back2 })];
    }
    case 'rays': {
      const n = 32;
      const far = Math.hypot(w, h);
      let p = '';
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * Math.PI * 2, ((i + 0.5) / n) * Math.PI * 2];
        p += `M${num(w / 2)} ${num(h / 2)}L${num(w / 2 + Math.cos(a) * far)} ${num(h / 2 + Math.sin(a) * far)}L${num(w / 2 + Math.cos(b) * far)} ${num(h / 2 + Math.sin(b) * far)}Z`;
      }
      return [
        full(d.back),
        { type: 'group', clip: `M0 0H${w}V${h}H0Z`, items: [path(p, { fill: soft })] },
      ];
    }
    case 'floor': {
      const y0 = h * 0.6;
      const tall = h - y0;
      const line = mix(d.back2, d.look.accent, 0.45);
      const thin = 2.4 * u;
      let p = '';
      for (let i = 0; i < 12; i++) {
        const y = y0 + tall * (i / 11) ** 2.1;
        const t = thin * (0.5 + (y - y0) / tall);
        p += `M0 ${num(y - t / 2)}H${num(w)}v${num(t)}H0Z`;
      }
      const n = 26;
      for (let i = -n; i <= n; i++) {
        const [top, low] = [w / 2 + (i * w) / 22, w / 2 + (i * w) / 4.4];
        p += `M${num(top - thin * 0.25)} ${num(y0)}h${num(thin * 0.5)}L${num(low + thin)} ${num(h)}h${num(-thin * 2)}Z`;
      }
      return [
        rect(0, 0, w, y0 + 1, {
          fill: { ...down, y2: y0 },
        }),
        rect(0, y0, w, tall, { fill: mix(d.back, d.back2, 0.12) }),
        { type: 'group', clip: `M0 0H${w}V${h}H0Z`, items: [path(p, { fill: line })] },
      ];
    }
    case 'scan': {
      const s = 8 * u;
      let p = '';
      for (let y = 0; y < h; y += s) p += `M0 ${num(y)}H${num(w)}v${num(s * 0.42)}H0Z`;
      return [full(down), path(p, { fill: d.back, opacity: 0.4 })];
    }
    default: {
      const r = createRandom(`y2k-stars-${d.seed}`);
      const star = pieceShape('spark-thin');
      return [
        full(down),
        ...Array.from({ length: 34 }, (_, i): Shape => {
          const size = (14 + 60 * r.next() ** 3) * u;
          return put(env, star, {
            x: r.next() * w,
            y: r.next() * h,
            size,
            look: { ...lookFrom('solid', mix(d.back2, d.ink, 0.7), d.ink, d.ink) },
            opacity: 0.35 + 0.6 * r.next(),
            phase: i * 0.29,
            still: d.motion !== 'twinkle',
          });
        }),
      ];
    }
  }
}

/* ---------- 圖片 ---------- */

/** 填滿 clip 圍起來的地方；直的圖靠上，臉才不會被切掉 */
export function photo(env: Env, clip: string, b: Frame): Shape[] {
  const img = env.image;
  if (!img) return [];
  const k = Math.max(b.w / img.width, b.h / img.height);
  const [w, h] = [img.width * k, img.height * k];
  return [
    {
      type: 'group',
      clip,
      items: [
        {
          type: 'image',
          source: img.source,
          x: b.x + (b.w - w) / 2,
          y: b.y + (b.h - h) * 0.12,
          w,
          h,
        },
      ],
    },
  ];
}
/** 整張放進方框，靠下 */
export function standing(env: Env, b: Frame): Shape[] {
  const img = env.image;
  if (!img) return [];
  const k = Math.min(b.w / img.width, b.h / img.height);
  const [w, h] = [img.width * k, img.height * k];
  return [{ type: 'image', source: img.source, x: b.x + (b.w - w) / 2, y: b.y + b.h - h, w, h }];
}

/* ---------- 對外 ---------- */

export type LayoutDraw = (env: Env) => readonly Shape[];
export type LayoutTable = Record<Y2kDoc['layout'], LayoutDraw>;

/** 圖案、自己調的：留多少邊（形狀的單位） */
function singleFrame(d: Y2kDoc, moves: boolean): Frame {
  const b = frameOf(singleShape(d));
  const [l, t, r, u] = spread(d.look);
  const pad = d.backed ? 26 : 2;
  const out = {
    x: b.x - l - pad,
    y: b.y - t - pad,
    w: b.w + l + r + pad * 2,
    h: b.h + t + u + pad * 2,
  };
  if (!moves) return out;
  if (d.motion === 'spin') {
    /* 轉一圈不會切到：以形狀中心為圓心 */
    const far = Math.max(-out.x, -out.y, out.x + out.w, out.y + out.h);
    const reach = Math.min(
      far * Math.SQRT2,
      Math.hypot(b.w, b.h) / 2 + Math.max(l, t, r, u) * 1.5 + pad,
    );
    return { x: -reach, y: -reach, w: reach * 2, h: reach * 2 };
  }
  if (d.motion === 'float') return { x: out.x - 8, y: out.y - 16, w: out.w + 16, h: out.h + 32 };
  if (d.motion === 'flip') {
    const half = Math.max(-out.x, out.x + out.w);
    return { ...out, x: -half, w: half * 2 };
  }
  return out;
}
export function sizeOf(d: Y2kDoc, moves = false): { width: number; height: number } {
  if (d.mode === 'layout') return { width: LAYOUTS[d.layout][1], height: LAYOUTS[d.layout][2] };
  const f = singleFrame(d, moves);
  const k = d.side / Math.max(f.w, f.h);
  return { width: Math.max(1, Math.round(f.w * k)), height: Math.max(1, Math.round(f.h * k)) };
}
export function docItems(env: Env, table: LayoutTable): readonly Shape[] {
  const { d } = env;
  if (d.mode === 'layout') return table[d.layout](env);
  const moves = env.t !== undefined;
  const { width, height } = sizeOf(d, moves);
  const f = singleFrame(d, moves);
  const k = d.side / Math.max(f.w, f.h);
  return [
    ...(d.backed ? ground(env, width, height) : []),
    put(env, singleShape(d), { x: -f.x * k, y: -f.y * k, size: 200 * k }),
  ];
}
/** 整張都是向量（可以存 SVG） */
export const allVector = (d: Y2kDoc): boolean =>
  isVector(d.look.finish) && (d.mode !== 'layout' || isVector(decoLook(d).finish));

/** 預覽與匯出用的一張 */
export function docPicture(
  d: Y2kDoc,
  table: LayoutTable,
  more: Assets,
): { picture: Picture; finish?: PictureFinish } {
  const size = sizeOf(d);
  if (allVector(d)) return { picture: { ...size, items: docItems({ d, k: 1, ...more }, table) } };
  return {
    picture: { ...size, items: [] },
    finish: (ctx) => {
      const k = ctx.canvas.width / size.width;
      drawPicture(ctx, { ...size, items: docItems({ d, k, ...more }, table) }, k);
    },
  };
}
