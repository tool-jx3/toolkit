/** 把花、葉組成花束、花圈、角落、花串（2026-12-23）：同一個種子一定排出同樣的樣子 */
import { createRandom } from '@/core/vector/kit';
import { along, arc, brush, curve, hued, type Mark, place, polar } from '../marks';
import { FLOWERS, type Flower, type FlowerId, leaf } from './flowers';
import { type FillerId, GREENS } from './greens';
import { bowTie } from './things';

export const BLOOM_SHAPES = {
  bouquet: '花束',
  wreath: '花圈',
  crescent: '月牙花環',
  corner: '角落',
  garland: '橫的花串',
  arch: '拱門',
  pillar: '直的花柱',
  heart: '愛心花環',
  scatter: '散落的花',
} as const;
export type BloomShape = keyof typeof BLOOM_SHAPES;

export interface Bloom {
  shape: BloomShape;
  /** 一到三種花，照順序輪流 */
  flowers: readonly FlowerId[];
  filler: FillerId | 'none';
  /** 花的多少 20～100 */
  amount: number;
  /** 花的大小 60～150（%） */
  size: number;
  bow: boolean;
  seed: number;
}
type P = readonly [number, number];

/** 一朵：第 i 種花、大小與轉的角度 */
function bloomAt(
  b: Bloom,
  i: number,
  p: { x: number; y: number; scale: number; turn: number },
): Mark[] {
  const n = Math.max(1, b.flowers.length);
  const f: Flower = FLOWERS[b.flowers[i % n] ?? 'rose'];
  /* 往下垂、側面的花只微微轉 */
  const turn = f.upright ? Math.max(-34, Math.min(34, ((p.turn + 540) % 360) - 180)) * 0.7 : p.turn;
  return place(hued(f.head(), i % n), {
    ...p,
    turn,
    scale: p.scale * (f.size ?? 1) * (b.size / 100),
  });
}
const LEAN: Record<FillerId, number> = {
  olive: 1,
  eucalyptus: 1,
  fern: 0.9,
  berries: 0.9,
  willow: 0.9,
  wheat: 0.9,
};
/** 一枝配葉：根在 (x, y)，往 turn 的方向伸 */
function sprig(
  id: Bloom['filler'],
  x: number,
  y: number,
  turn: number,
  k: number,
  flip: boolean,
): Mark[] {
  if (id === 'none') return place(leaf(84, 28, flip ? 12 : -12), { x, y, turn, scale: k });
  const up = id === 'willow' ? 180 : 0;
  const marks = place(GREENS[id].marks(), { turn: up, y: -90 });
  return place(marks, { x, y, turn, scale: k * LEAN[id], flip });
}

function bouquet(b: Bloom): Mark[] {
  const r = createRandom(`bloom-${b.seed}`);
  const n = Math.round(4 + b.amount * 0.12);
  const tie: P = [0, 66];
  const out: Mark[] = [];
  const stems: Mark[] = [];
  const heads: { x: number; y: number; scale: number; turn: number; i: number }[] = [];
  for (let i = 0; i < n; i++) {
    /* 由外往內排成半圓的一團 */
    const t = n > 1 ? i / (n - 1) : 0.5;
    const ringR = i % 3 === 2 ? 0.42 : i % 3 === 1 ? 0.76 : 1;
    const a = -90 + (t - 0.5) * 132 * (0.7 + ringR * 0.3) + r.signed() * 7;
    const d = 118 * ringR + r.signed() * 9;
    const [x, y] = polar(d, a, 0, 34);
    heads.push({
      x: x * 0.98,
      y,
      scale: (0.72 + r.next() * 0.22) * (1.14 - ringR * 0.22),
      turn: a + 90 + r.signed() * 26,
      i,
    });
  }
  for (const h of heads) {
    const end = -h.x * 0.2 + r.signed() * 4;
    stems.push(
      brush(
        [
          [h.x, h.y],
          [h.x * 0.42, (h.y + tie[1]) / 2 + 6],
          [h.x * 0.05, tie[1]],
          [end, tie[1] + 62 + r.signed() * 8],
        ],
        3.6,
        'leaf',
        [0.7, 0.9],
      ),
    );
  }
  const m = 5 + Math.round(b.amount / 25);
  for (let i = 0; i < m; i++) {
    const a = -78 + (156 * i) / (m - 1);
    out.push(
      ...sprig(
        b.filler,
        Math.sin((a * Math.PI) / 180) * 12,
        40,
        a + r.signed() * 6,
        0.86 - Math.abs(a) / 480 + r.next() * 0.1,
        i % 2 === 0,
      ),
    );
  }
  out.push(...stems);
  for (const s of [-1, 1])
    out.push(...place(leaf(66, 25, s * 8), { x: s * 6, y: 44, turn: s * 74 }));
  for (const h of heads.sort((p, q) => Math.hypot(q.x, q.y - 34) - Math.hypot(p.x, p.y - 34)))
    out.push(...bloomAt(b, h.i, h));
  if (b.bow)
    out.push(
      ...place(bowTie(), { x: 0, y: tie[1] + 2, scale: 0.62 }).map((k) => ({
        ...k,
        hue: Math.min(2, b.flowers.length - 1),
      })),
    );
  else
    out.push(
      ...[-5, 0, 5].map((d) =>
        brush(
          [
            [-9, tie[1] + d - 1],
            [0, tie[1] + d + 2],
            [9, tie[1] + d - 1],
          ],
          4,
          'accent',
          [1, 1],
        ),
      ),
    );
  return out;
}

/** 沿著一條線長葉子與花（closed：接成一圈） */
function strand(
  b: Bloom,
  mid: readonly P[],
  o: {
    from?: number;
    to?: number;
    closed?: boolean;
    swell?: (t: number) => number;
    both?: boolean;
    k?: number;
  },
): Mark[] {
  const r = createRandom(`strand-${b.seed}-${mid.length}`);
  const { from = 0, to = 1, closed = false, swell = () => 1, k = 1 } = o;
  let L = 0;
  for (let i = 1; i < mid.length; i++)
    L += Math.hypot(mid[i]![0] - mid[i - 1]![0], mid[i]![1] - mid[i - 1]![1]);
  const out: Mark[] = [
    brush(
      mid.filter((_, i) => i % 4 === 0 || i === mid.length - 1),
      3.4 * k,
      'leaf',
      [0.7, 0.7],
    ),
  ];
  const sprigs = Math.max(
    4,
    Math.round(((L * (to - from)) / (30 * k)) * (b.filler === 'none' ? 1.7 : 1)),
  );
  for (let i = 0; i < sprigs; i++) {
    const t = from + ((to - from) * (i + (closed ? 0 : 0.5))) / sprigs;
    const p = along(mid, t);
    const s = i % 2 ? 1 : -1;
    const w = swell(t);
    out.push(
      ...sprig(
        b.filler,
        p.x,
        p.y,
        p.turn + s * (30 + r.next() * 26),
        0.4 * k * (0.7 + w * 0.42),
        i % 3 === 0,
      ),
    );
  }
  const n = Math.max(3, Math.round((L / (58 * k)) * (0.5 + b.amount / 72)));
  const heads = Array.from({ length: n }, (_, i) => {
    const t = from + ((to - from) * (closed ? i : i + 0.5)) / n;
    const p = along(mid, t);
    const w = swell(t);
    const side = (i % 2 ? 1 : -1) * r.range(2, 13) * k * (b.amount / 60);
    const [dx, dy] = polar(side, p.turn);
    return {
      x: p.x + dx,
      y: p.y + dy,
      scale: k * (0.34 + w * 0.26) * r.range(0.82, 1.12),
      turn: r.range(0, 360),
      i,
    };
  });
  /* 小的在下面、大的在上面 */
  for (const h of heads.sort((p, q) => p.scale - q.scale)) out.push(...bloomAt(b, h.i, h));
  return out;
}
const tied = (b: Bloom, x: number, y: number, scale: number): Mark[] =>
  b.bow
    ? place(bowTie(), { x, y, scale }).map((m) => ({
        ...m,
        hue: Math.min(2, b.flowers.length - 1),
      }))
    : [];

export function bloomMarks(b: Bloom): Mark[] {
  switch (b.shape) {
    case 'bouquet':
      return bouquet(b);
    case 'wreath':
      return [
        ...strand(b, arc(0, 0, 100, 100, 90, 450), { closed: true }),
        ...tied(b, 0, 102, 0.62),
      ];
    case 'crescent':
      return [
        ...strand(b, arc(0, 0, 100, 100, -20, 220), {
          swell: (t) => 0.35 + Math.sin(Math.PI * t) * 1.15,
        }),
        ...tied(b, 0, 108, 0.56),
      ];
    case 'corner':
      return [
        ...strand(
          b,
          curve([
            [118, -96],
            [40, -92],
            [-40, -90],
            [-88, -84],
          ]),
          { swell: (t) => 0.25 + t * 1.35 },
        ),
        ...strand(
          { ...b, seed: b.seed + 7 },
          curve([
            [-94, 118],
            [-92, 40],
            [-90, -40],
            [-84, -88],
          ]),
          { swell: (t) => 0.25 + t * 1.35 },
        ),
        ...tied(b, -78, -76, 0.6),
      ];
    case 'garland':
      return [
        ...strand(b, arc(0, -150, 178, 190, 148, 32), {
          swell: (t) => 0.5 + Math.sin(Math.PI * t) * 0.9,
        }),
        ...tied(b, -152, -46, 0.42),
        ...tied(b, 152, -46, 0.42),
      ];
    case 'arch':
      return strand(
        b,
        [
          [-104, 150],
          [-104, 100],
          [-104, 50],
          ...arc(0, 0, 104, 112, 180, 360),
          [104, 50],
          [104, 100],
          [104, 150],
        ],
        { swell: (t) => 0.7 + Math.sin(Math.PI * t) * 0.5 },
      );
    case 'pillar':
      return [
        ...strand(
          b,
          curve([
            [-8, 170],
            [12, 90],
            [-12, 0],
            [10, -90],
            [-4, -170],
          ]),
          { swell: (t) => 1.35 - t },
        ),
        ...tied(b, -6, 168, 0.5),
      ];
    case 'heart': {
      const pts = curve(
        [
          [0, -44],
          [34, -88],
          [84, -82],
          [100, -36],
          [72, 22],
          [0, 92],
          [-72, 22],
          [-100, -36],
          [-84, -82],
          [-34, -88],
        ],
        true,
        8,
      );
      return [...strand(b, [...pts, pts[0]!], { closed: true, k: 0.86 }), ...tied(b, 0, -44, 0.5)];
    }
    case 'scatter': {
      const r = createRandom(`scatter-${b.seed}`);
      const out: Mark[] = [];
      const side = Math.round(3 + b.amount / 34);
      const gap = 260 / side;
      let i = 0;
      for (let y = 0; y < side; y++)
        for (let x = 0; x < side; x++, i++) {
          const at = {
            x: (x + 0.5 + (y % 2 ? 0.22 : -0.22) + r.signed() * 0.16) * gap - 130,
            y: (y + 0.5 + r.signed() * 0.2) * gap - 130,
          };
          if (i % 3 === 2)
            out.push(
              ...place(sprig(b.filler, 0, 44, 0, 0.5, r.next() < 0.5), {
                ...at,
                turn: r.range(0, 360),
                scale: (gap / 100) * (b.size / 100),
              }),
            );
          else
            out.push(
              ...bloomAt(b, i, {
                ...at,
                scale: (gap / 160) * r.range(0.7, 1.15),
                turn: r.range(0, 360),
              }),
            );
        }
      return out;
    }
  }
}
