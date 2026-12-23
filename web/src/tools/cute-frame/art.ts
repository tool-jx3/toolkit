/** 可愛相框的圖：短邊當成 1080 來畫，換尺寸時裝飾一樣大、只有邊線變長變短。 */
import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth } from '@/core/vector';
import { charmPath, twinklePath } from '@/core/vector/charms';
import {
  type Bitmap,
  createRandom,
  fitSize,
  lightness,
  line,
  mix,
  num,
  type Pt,
  path,
  polygon,
  rect,
  smooth,
  text,
} from '@/core/vector/kit';
import { type Colors, deep, motif, pale } from '@/core/vector/motifs';
import { CORNERS, cornerShapes } from './corners';
import { lineShapes, spotsMid } from './lines';
import { FONTS, type FrameDoc, SIZES } from './model';
import {
  type Box,
  disc,
  hole,
  inward,
  parts,
  perimeter,
  points,
  spotAt,
  type Track,
} from './track';

const FALLBACK = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
export const sizeOf = (
  d: Pick<FrameDoc, 'size' | 'width' | 'height'>,
): readonly [number, number] =>
  d.size === 'custom' ? [d.width, d.height] : [SIZES[d.size][1], SIZES[d.size][2]];

/** 描邊：同樣的形狀先用 color 畫粗一圈（淡淡的反光、陰影不描） */
export function outlined(items: readonly Shape[], by: number, color: string, scale = 1): Shape[] {
  return items.flatMap((s): Shape[] => {
    if (s.type === 'image' || (s.type !== 'group' && s.opacity !== undefined)) return [];
    if (s.type === 'group')
      return [{ ...s, items: outlined(s.items, by, color, scale * (s.scale ?? 1)) }];
    const more = (2 * by) / scale;
    const drawn = {
      stroke: color,
      width: (s.stroke ? (s.width ?? 1) : 0) + more,
      join: 'round',
    } as const;
    if (s.type === 'text') return [{ ...s, ...drawn, fill: color }];
    /* 縫線的描邊連成一條 */
    const { dash: _, ...rest } = s;
    return [{ ...rest, ...drawn, cap: 'round', ...(s.fill ? { fill: color } : {}) } as Shape];
  });
}

/* ---------- 底紙 ---------- */
function matShapes(d: FrameDoc, W: number, H: number): Shape[] {
  if (d.mat === 'none') return [];
  const m = Math.min(d.matWidth, W * 0.3, H * 0.3);
  const k = d.scale / 100;
  const box: Box = {
    x0: m,
    y0: m,
    x1: W - m,
    y1: H - m,
    r: Math.min(Math.max(d.radius, d.matEdge === 'straight' ? 0 : 40), W / 2 - m, H / 2 - m),
  };
  const all: Track = { box, from: 0, length: perimeter(box), closed: true };
  const n = parts(all, (d.matEdge === 'lace' ? 58 : 46) * k);
  const deepness = (d.matEdge === 'straight' ? 0 : d.matEdge === 'lace' ? 26 : 19) * k;
  const base = d.matEdge === 'lace' ? 20 * k : 0;
  const rim = points(all, (u) => base + Math.abs(Math.sin(u * n * Math.PI)) * deepness, 3);
  const outer = `M0 0L${num(W)} 0L${num(W)} ${num(H)}L0 ${num(H)}Z`;
  let clip = outer + polygon([...rim].reverse());
  if (d.matEdge === 'lace')
    for (const s of spotsMid(all, n)) {
      clip += hole(...inward(s, 24 * k), 8.5 * k);
      const a = (s.angle * Math.PI) / 180;
      const [x, y] = inward(s, 6 * k);
      for (const q of [-1, 1])
        clip += hole(x + Math.cos(a) * 14.5 * k * q, y + Math.sin(a) * 14.5 * k * q, 3.6 * k);
    }
  const { main, sub } = d;
  const inside: Shape[] = [];
  if (d.mat === 'gingham') {
    const g = 27;
    for (let x = -g / 2; x < W; x += g * 2)
      inside.push(rect(x, 0, g, H, { fill: main, opacity: 0.45 }));
    for (let y = -g / 2; y < H; y += g * 2)
      inside.push(rect(0, y, W, g, { fill: main, opacity: 0.45 }));
  } else if (d.mat === 'stripes') {
    let s = '';
    for (let x = -H; x < W; x += 36)
      s += polygon([
        [x, 0],
        [x + 18, 0],
        [x + 18 + H, H],
        [x + H, H],
      ]);
    inside.push(path(s, { fill: main, opacity: 0.5 }));
  } else if (d.mat === 'dots' || d.mat === 'hearts') {
    const g = d.mat === 'dots' ? 34 : 44;
    let s = '';
    const at: Pt[] = [];
    for (let j = 0; j * g * 0.5 < H + g; j++)
      for (let i = 0; i * g < W + g; i++) at.push([i * g + (j % 2 ? g / 2 : 0), j * g * 0.5]);
    if (d.mat === 'dots') {
      for (const [x, y] of at) if (nearEdge(x, y, W, H, m + 60 * k)) s += disc(x, y, 5.5);
      inside.push(path(s, { fill: main, opacity: 0.8 }));
    } else
      for (const [x, y] of at)
        if (nearEdge(x, y, W, H, m + 60 * k))
          inside.push({
            type: 'group',
            x,
            y,
            scale: 0.15,
            items: [path(charmPath('heart'), { fill: main, opacity: 0.8 })],
          });
  }
  return [
    {
      type: 'group',
      clip,
      items: [rect(0, 0, W, H, { fill: d.mat === 'plain' ? main : sub }), ...inside],
    },
    path(polygon(rim), { stroke: d.mat === 'plain' ? sub : main, width: 3, join: 'round' }),
  ];
}
const nearEdge = (x: number, y: number, W: number, H: number, by: number): boolean =>
  x < by || y < by || x > W - by || y > H - by;

/* ---------- 每邊的中間 ---------- */
const MID_GAP = { none: 0, one: 116, three: 236, swash: 300 } as const;
function midShapes(d: FrameDoc, box: Box, k: number, sides: readonly boolean[]): Shape[] {
  const at: Pt[] = [
    [(box.x0 + box.x1) / 2, box.y0],
    [box.x1, (box.y0 + box.y1) / 2],
    [(box.x0 + box.x1) / 2, box.y1],
    [box.x0, (box.y0 + box.y1) / 2],
  ];
  return at.flatMap(([x, y], i): Shape[] => {
    if (!sides[i]) return [];
    const tall = i % 2 === 1;
    const along = (t: number, by = 0): Pt => (tall ? [by, t] : [t, by]);
    const one = (t: number, size: number): Shape => motif(d.midMotif, d, ...along(t), size);
    const items: Shape[] = [];
    if (d.mid === 'three') items.push(one(-76, 38), one(76, 38));
    if (d.mid === 'swash') {
      const wave = (s: number): Pt[] =>
        Array.from({ length: 21 }, (_, j) => {
          const u = j / 20;
          return along(s * (50 + u * 84), Math.sin(u * Math.PI * 2) * 11 * s);
        });
      items.push(
        path([-1, 1].map((s) => smooth(wave(s))).join(''), {
          stroke: d.main,
          width: 4,
          cap: 'round',
        }),
        path(
          [-1, 1]
            .map((s) => disc(...along(s * 142), 5) + twinklePath(...along(s * 92, -20 * s), 9, 0.2))
            .join(''),
          { fill: d.accent },
        ),
      );
    }
    items.push(one(0, d.mid === 'one' ? 72 : 84));
    return [{ type: 'group', x, y, scale: k, items }];
  });
}

/* ---------- 散落 ---------- */
function scatterShapes(
  d: FrameDoc,
  box: Box,
  W: number,
  H: number,
  k: number,
  blocked: readonly (readonly [number, number, number, number])[],
): Shape[] {
  const r = createRandom(`scatter-${d.seed}-${d.size}`);
  const total = perimeter(box);
  const want = Math.round((total / 5000) * d.scatterAmount * 0.9);
  const put: [number, number, number][] = [];
  const items: Shape[] = [];
  let bits = '';
  for (let i = 0; i < want * 12 && put.length < want; i++) {
    const near = r.next() ** 1.7;
    /* 黃金比例跳著放，四邊才平均 */
    const s = total * ((i * 0.618034 + r.range(-0.02, 0.02)) % 1);
    const [x, y] = inward(spotAt(box, s), -d.margin * 0.4 + near * 190 * k + 24);
    const small = r.next() < 0.4;
    const size = (small ? r.range(8, 15) : r.range(30, 62) * (1 - near * 0.45)) * k;
    if (x < size / 2 || y < size / 2 || x > W - size / 2 || y > H - size / 2) continue;
    if (blocked.some(([a, b, c, e]) => x > a && x < c && y > b && y < e)) continue;
    if (put.some(([a, b, s]) => Math.hypot(a - x, b - y) < (s + size) * 0.72)) continue;
    put.push([x, y, size]);
    if (small) bits += r.next() < 0.5 ? disc(x, y, size * 0.3) : twinklePath(x, y, size * 0.8, 0.2);
    else items.push(motif(d.scatterMotif, d, x, y, size, r.range(-32, 32)));
  }
  return [path(bits, { fill: d.accent }), ...items];
}

/* ---------- 文字 ---------- */
export const captionInk = (c: Colors): string =>
  lightness(c.main) > 0.9 ? c.main : deep(c.main, lightness(c.main) > 0.6 ? 0.42 : 0.12);
function captionShapes(
  d: FrameDoc,
  box: Box,
  reach: number,
  low: number,
): { items: Shape[]; gap: number } {
  const t = d.text.trim();
  if (d.caption === 'none' || !t) return { items: [], gap: 0 };
  const family = `"${FONTS[d.font][1]}", ${FALLBACK}`;
  const wide = box.x1 - box.x0;
  const cx = (box.x0 + box.x1) / 2;
  const write = (y: number, room: number, fill: string, max = d.textSize): [Shape, number] => {
    const size = fitSize(t, max, room, 14);
    return [
      text(t, cx, y, size, {
        anchor: 'middle',
        family,
        fill,
        weight: d.font === 'serif' ? 700 : 400,
      }),
      estimateTextWidth(t, size),
    ];
  };
  const room = Math.max(wide * 0.4, wide - 2 * reach);
  if (d.caption === 'banner') {
    /* 整條縮到兩個角的中間放得下，下緣不超出圖 */
    const full = estimateTextWidth(t, d.textSize) + d.textSize * 4.4;
    const size = Math.max(
      16,
      d.textSize * Math.min(1, Math.max(wide * 0.46, wide - 2 * reach) / full),
    );
    const h = size * 1.65;
    const y = Math.min(box.y1, low - 10 - h * 0.7);
    const ink = lightness(d.main) > 0.66 ? deep(d.main, 0.66) : '#ffffff';
    const [word, w] = write(y, wide, ink, size);
    const half = w / 2 + size * 0.8;
    const tail = h * 0.85;
    const dark = deep(d.main, 0.24);
    const side = (s: 1 | -1): Shape[] => [
      path(
        polygon([
          [cx + s * (half - tail * 0.35), y - h * 0.28],
          [cx + s * (half + tail), y - h * 0.28],
          [cx + s * (half + tail * 0.64), y + h * 0.2],
          [cx + s * (half + tail), y + h * 0.7],
          [cx + s * (half - tail * 0.35), y + h * 0.7],
        ]),
        { fill: mix(d.main, dark, 0.45), join: 'round' },
      ),
      path(
        polygon([
          [cx + s * half, y + h * 0.5],
          [cx + s * (half - tail * 0.35), y + h * 0.7],
          [cx + s * (half - tail * 0.35), y + h * 0.5],
        ]),
        { fill: dark },
      ),
    ];
    const stitch = { stroke: pale(d.main, 0.6), width: 2.4, dash: [9, 7], cap: 'round' } as const;
    return {
      gap: 2 * (half + tail) + 24,
      items: [
        ...side(1),
        ...side(-1),
        rect(cx - half, y - h / 2, half * 2, h, { fill: d.main, radius: 5 }),
        line(cx - half + 12, y - h / 2 + 9, cx + half - 12, y - h / 2 + 9, stitch),
        line(cx - half + 12, y + h / 2 - 9, cx + half - 12, y + h / 2 - 9, stitch),
        word,
      ],
    };
  }
  const y = box.y1 - 48 - d.textSize * 0.62;
  const [word] = write(y, room * 0.94, captionInk(d));
  if (d.caption === 'plain') return { items: [word], gap: 0 };
  const top = y - d.textSize * 0.62 - 26;
  const x0 = box.x0 + (reach ? Math.min(reach, wide * 0.3) : 26);
  const x1 = box.x1 - (x0 - box.x0);
  const cut = 34;
  return {
    gap: 0,
    items: [
      line(x0, top, cx - cut, top, { stroke: d.main, width: 3, cap: 'round' }),
      line(cx + cut, top, x1, top, { stroke: d.main, width: 3, cap: 'round' }),
      motif(d.midMotif, d, cx, top, 34),
      word,
    ],
  };
}

/* ---------- 組起來 ---------- */
export function frameShapes(d: FrameDoc, W: number, H: number): Shape[] {
  const short = Math.min(W, H);
  const m = Math.min(d.margin, short * 0.2);
  const box: Box = {
    x0: m,
    y0: m,
    x1: W - m,
    y1: H - m,
    r: Math.min(d.radius, short / 2 - m),
  };
  const side = short - 2 * m;
  const reach = CORNERS[d.corner][1];
  /* 兩個角加起來不超過短邊的八成 */
  const k = Math.min(d.scale / 100, (side * 0.4) / Math.max(110, reach));
  const caption = captionShapes(d, box, (reach || (d.corner === 'none' ? 0 : 110)) * k, H);
  const on = (i: number) =>
    d.mid !== 'none' &&
    (d.midSides === 'all' ||
      (d.midSides === 'tb' && i % 2 === 0) ||
      (d.midSides === 'lr' && i % 2 === 1) ||
      (d.midSides === 'top' && i === 0)) &&
    !(i === 2 && caption.gap);
  const sides = [0, 1, 2, 3].map(on);
  /* 每邊中間放得下才放 */
  const midK = Math.min(
    d.scale / 100,
    Math.max(0.3, (side - 2 * reach * k - 12) / Math.max(1, MID_GAP[d.mid])),
  );
  const mid = sides.map((v) => (v ? MID_GAP[d.mid] * midK : 0)) as [number, number, number, number];
  if (caption.gap) mid[2] = Math.min(caption.gap, box.x1 - box.x0 - 2 * reach * k - 8);
  const weight = d.weight / 100;
  const corners = ([1, -1] as const).flatMap((sy) =>
    ([1, -1] as const).map(
      (sx): Shape => ({
        type: 'group',
        x: sx > 0 ? box.x0 : box.x1,
        y: sy > 0 ? box.y0 : box.y1,
        scale: k,
        items: cornerShapes(d.corner, d.cornerMotif, d, sx, sy),
      }),
    ),
  );
  const far = Math.max(reach, d.corner === 'none' ? 0 : 200) * k;
  const blocked: [number, number, number, number][] = [
    [0, 0, box.x0 + far, box.y0 + far],
    [box.x1 - far, 0, W, box.y0 + far],
    [0, box.y1 - far, box.x0 + far, H],
    [box.x1 - far, box.y1 - far, W, H],
    ...(caption.items.length
      ? [[0, box.y1 - 130 - d.textSize, W, H] as [number, number, number, number]]
      : []),
  ];
  const [cx, cy] = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2];
  for (const [i, [x, y]] of (
    [
      [cx, box.y0],
      [box.x1, cy],
      [cx, box.y1],
      [box.x0, cy],
    ] as const
  ).entries())
    if (sides[i]) {
      const [a, b] = [mid[i]! / 2 + 20, 70 * midK + 14];
      blocked.push(i % 2 ? [x - b, y - a, x + b, y + a] : [x - a, y - b, x + a, y + b]);
    }
  const drawn: Shape[] = [
    ...lineShapes(
      box,
      { corner: reach * k, mid },
      { line: d.line, motif: d.lineMotif, weight, colors: d },
    ),
    ...(d.scatter ? scatterShapes(d, box, W, H, d.scale / 100, blocked) : []),
    ...corners,
    ...midShapes(d, box, midK, sides),
    ...caption.items,
  ];
  return [...matShapes(d, W, H), ...(d.edge ? outlined(drawn, d.edge, d.edgeColor) : []), ...drawn];
}
const cap = (d: FrameDoc) => {
  const [width, height] = sizeOf(d);
  const u = Math.min(width, height) / 1080;
  return {
    width,
    height,
    frame: { type: 'group', scale: u, items: frameShapes(d, width / u, height / u) } as Shape,
  };
};
/** 只有相框（透明） */
export function framePicture(d: FrameDoc): Picture {
  const { width, height, frame } = cap(d);
  return { width, height, items: [frame] };
}
/** 照片填滿整張，再照放大與位置移動 */
export function photoRect(
  d: FrameDoc,
  img: Pick<Bitmap, 'width' | 'height'>,
  W: number,
  H: number,
) {
  const k = Math.max(W / img.width, H / img.height) * (d.photoZoom / 100);
  const [w, h] = [img.width * k, img.height * k];
  return { x: (W - w) / 2 + (d.photoX / 100) * W, y: (H - h) / 2 + (d.photoY / 100) * H, w, h };
}
/** 照片套上相框 */
export function photoPicture(d: FrameDoc, img: Bitmap): Picture {
  const { width, height, frame } = cap(d);
  return {
    width,
    height,
    background: d.back,
    items: [{ type: 'image', source: img.source, ...photoRect(d, img, width, height) }, frame],
  };
}
