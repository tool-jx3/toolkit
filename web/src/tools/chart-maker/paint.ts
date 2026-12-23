/** 圖表共用的畫法：填色的花樣、發光、字、長條與扇形的外形 */
import { estimateTextWidth, num, type Shape } from '@/core/vector';
import {
  alpha,
  circle,
  fitSize,
  lightness,
  linear,
  mix,
  type Pt,
  path,
  text,
} from '@/core/vector/kit';
import { LOOK, type Look } from './looks';
import { byRow, type ChartDoc, type Col, type Fill, SIZE } from './model';
import { type Box, formatNumber, lerp } from './rules';

export interface Scene {
  d: ChartDoc;
  look: Look;
  W: number;
  H: number;
  /** 短邊的 1/720：字與線的粗細都乘它 */
  u: number;
  /** 進場 0～1 */
  p: number;
  /** 換成真正的數字：沒有緩和的 0～1，和有緩和的 */
  q: number;
  m: number;
  /** 標記出現 0～1 */
  h: number;
  /** 圖表可以用的範圍 */
  box: Box;
}
/** 某一格在第 m 步的數字 */
export function valueAt(d: ChartDoc, c: Col | undefined, r: number, m: number): number | null {
  const a = c?.values[r] ?? null;
  if (!d.twist.on || m <= 0) return a;
  const b = c?.after[r] ?? a;
  if (m >= 1) return b;
  return a === null && b === null ? null : lerp(a ?? 0, b ?? 0, m);
}
export const pickCol = (d: ChartDoc): Col => d.cols.find((c) => c.id === d.col) ?? d.cols[0]!;
export const show = (d: ChartDoc, v: number): string =>
  `${d.prefix}${formatNumber(v, d.digits)}${d.unit}`;
export function colorOf(s: Pick<Scene, 'd' | 'look'>, i: number): string {
  const own = (byRow(s.d) ? s.d.rows : s.d.cols)[i]?.color;
  if (own) return own;
  const { palette, base } = s.look;
  const c = palette[i % palette.length]!;
  const lap = Math.floor(i / palette.length);
  return lap ? mix(c, base, lap === 1 ? 0.38 : 0.6) : c;
}
/** 有標記時，其他列變淡 */
export const fade = (s: Scene, r: number): number => {
  const i = s.d.rows.findIndex((x) => x.id === s.d.mark.row);
  return i < 0 || i === r ? 1 : lerp(1, 0.45, s.h);
};
/** 名稱與數字淡得少一點，還讀得到 */
export const fadeText = (s: Scene, r: number): number => fade(s, r) ** 0.4;
export const onColor = (c: string): string => (lightness(c) > 0.58 ? '#15120f' : '#ffffff');

type TextOptions = Parameters<typeof text>[4] & { halo?: boolean; max?: number };
/** 圖上的字；halo：描一圈底色，壓在線上也看得清楚 */
export function tag(
  s: Pick<Scene, 'look' | 'u'>,
  t: string,
  x: number,
  y: number,
  size: number,
  { halo, max, ...p }: TextOptions = {},
): Shape {
  const px = size * s.u;
  return text(t, x, y, max ? fitSize(t, px, max, px * 0.55) : px, {
    family: s.look.family,
    fill: s.look.ink,
    ...(halo ? { stroke: s.look.base, width: px * 0.26 } : {}),
    ...p,
  });
}
/** 放不下時從後面截掉，加上「…」 */
export function clip(t: string, size: number, max: number): string {
  if (estimateTextWidth(t, size) <= max) return t;
  const c = [...t];
  while (c.length > 1 && estimateTextWidth(`${c.join('')}…`, size) > max) c.pop();
  return `${c.join('')}…`;
}

/* ---------- 填色 ---------- */
/** 斜線（angle：45、-45、0、90），蓋滿整塊；間隔對齊整張圖，相鄰的長條接得起來 */
function stripes({ x, y, w, h }: Box, step: number, angle: number): string {
  let d = '';
  if (angle === 0)
    for (let k = Math.ceil(y / step) * step; k < y + h; k += step)
      d += `M${num(x)} ${num(k)}h${num(w)}`;
  else if (angle === 90)
    for (let k = Math.ceil(x / step) * step; k < x + w; k += step)
      d += `M${num(k)} ${num(y)}v${num(h)}`;
  else {
    const g = step * Math.SQRT2;
    const s = angle > 0 ? 1 : -1;
    /* x + s·y ＝ k 的直線 */
    const [a, b] = s > 0 ? [x + y, x + w + y + h] : [x - y - h, x + w - y];
    for (let k = Math.ceil(a / g) * g; k < b; k += g)
      d += `M${num(k - s * y)} ${num(y)}L${num(k - s * (y + h))} ${num(y + h)}`;
  }
  return d;
}
function speckles({ x, y, w, h }: Box, step: number): string {
  let d = '';
  const r = step * 0.24;
  for (let j = Math.ceil((y - r) / step); j * step < y + h + r; j++)
    for (let i = Math.ceil((x - step) / step); i * step < x + w + r; i++) {
      const cx = (i + (j % 2 ? 0.5 : 0)) * step;
      d += `M${num(cx - r)} ${num(j * step)}a${num(r)} ${num(r)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-r * 2)} 0`;
    }
  return d;
}
/**
 * 一塊填好花樣的形狀。i：第幾個（斜線的方向輪流換，黑白印出來也分得出來）；
 * soft：淡淡的（面積、雷達會互相疊到）；side：橫的長條（漸層與雙色轉 90 度）。
 */
export function filled(
  s: Pick<Scene, 'look' | 'u'>,
  d: string,
  box: Box,
  color: string,
  fill: Fill,
  { i = 0, soft = false, side = false }: { i?: number; soft?: boolean; side?: boolean } = {},
): Shape[] {
  const { u } = s;
  const { x, y, w, h } = box;
  if (!(w > 0) || !(h > 0)) return [];
  const across = (...stops: [number, string][]) =>
    side ? linear(x + w, y, x, y, ...stops) : linear(x, y, x, y + h, ...stops);
  const clipped = (item: Shape): Shape => ({ type: 'group', clip: d, items: [item] });
  const deep = mix(color, s.look.base, 0.58);
  switch (fill) {
    case 'solid':
      return [path(d, { fill: soft ? alpha(color, 0.34) : color })];
    case 'gradient':
      return [
        path(d, {
          fill: soft
            ? across([0, alpha(color, 0.55)], [1, alpha(color, 0.03)])
            : across([0, color], [1, deep]),
        }),
      ];
    case 'hatch':
      return [
        path(d, { fill: alpha(color, soft ? 0.1 : 0.2) }),
        clipped(
          path(stripes(box, 9 * u, [45, -45, 90, 0][i % 4]!), {
            stroke: color,
            width: (soft ? 2 : 3) * u,
            opacity: soft ? 0.65 : 1,
          }),
        ),
        path(d, { stroke: color, width: 1.6 * u }),
      ];
    case 'dots':
      return [
        path(d, { fill: alpha(color, soft ? 0.08 : 0.16) }),
        clipped(path(speckles(box, 10 * u), { fill: color, opacity: soft ? 0.7 : 1 })),
        path(d, { stroke: color, width: 1.6 * u }),
      ];
    case 'duotone':
      return [
        path(d, { fill: soft ? alpha(color, 0.2) : mix(color, s.look.base, 0.42) }),
        clipped(
          side
            ? { type: 'rect', x, y, w, h: h / 2, fill: soft ? alpha(color, 0.35) : color }
            : { type: 'rect', x, y, w: w / 2, h, fill: soft ? alpha(color, 0.35) : color },
        ),
      ];
    case 'cap':
      return [
        path(d, { fill: alpha(color, soft ? 0.16 : 0.32) }),
        clipped(
          side
            ? { type: 'rect', x: x + w - 6 * u, y, w: 6 * u, h, fill: color }
            : { type: 'rect', x, y, w, h: 6 * u, fill: color },
        ),
      ];
  }
}
/** 發光：同一條線疊幾層粗而淡的（SVG 也有） */
export const glowing = (d: string, color: string, width: number, on: boolean): Shape[] =>
  on
    ? [5, 3.2, 2].map((k) =>
        path(d, { stroke: color, width: width * k, opacity: 0.1, cap: 'round', join: 'round' }),
      )
    : [];

/* ---------- 外形 ---------- */
/** 只有外側兩個角是圓的長條；to：長出去的方向 */
export function barPath(
  { x, y, w, h }: Box,
  radius: number,
  to: 'up' | 'down' | 'right' | 'left',
): string {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2, to === 'up' || to === 'down' ? h : w));
  const n = num;
  const [tl, tr, br, bl] = {
    up: [r, r, 0, 0],
    down: [0, 0, r, r],
    right: [0, r, r, 0],
    left: [r, 0, 0, r],
  }[to] as [number, number, number, number];
  return `M${n(x + tl)} ${n(y)}H${n(x + w - tr)}Q${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + tr)}V${n(y + h - br)}Q${n(x + w)} ${n(y + h)} ${n(x + w - br)} ${n(y + h)}H${n(x + bl)}Q${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - bl)}V${n(y + tl)}Q${n(x)} ${n(y)} ${n(x + tl)} ${n(y)}Z`;
}
export const polar = (cx: number, cy: number, r: number, a: number): Pt => [
  cx + Math.cos(a) * r,
  cy + Math.sin(a) * r,
];
/** 環的一段（inner＝0 是扇形）；角度是弧度 */
export function sector(
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  a: number,
  b: number,
): string {
  const mid = (a + b) / 2;
  const at = (r: number, t: number) => polar(cx, cy, r, t).map(num).join(' ');
  const arc = (r: number, t: number, sweep: 0 | 1) =>
    `A${num(r)} ${num(r)} 0 0 ${sweep} ${at(r, t)}`;
  return `M${at(outer, a)}${arc(outer, mid, 1)}${arc(outer, b, 1)}${
    inner > 0
      ? `L${at(inner, b)}${arc(inner, mid, 0)}${arc(inner, a, 0)}`
      : `L${num(cx)} ${num(cy)}`
  }Z`;
}
/** 折線上的點 */
export function marker(s: Scene, [x, y]: Pt, color: string, grow: number, size = 6): Shape[] {
  const r = size * s.u * grow;
  if (s.d.dots === 'none' || grow <= 0) return [];
  return s.d.dots === 'ring'
    ? [circle(x, y, r, { fill: s.look.base, stroke: color, width: 3 * s.u })]
    : [circle(x, y, r, { fill: color })];
}
/** 標記的說明：一塊牌子指著 (x, y)；上面放不下就放旁邊 */
export function callout(s: Scene, x: number, y: number, clear = 0): Shape[] {
  const t = s.d.mark.text.trim();
  const { u, box, look, h } = s;
  if (!t || !s.d.mark.row || h <= 0) return [];
  const size = fitSize(t, 18 * u, s.W * 0.4, 11 * u);
  const w = estimateTextWidth(t, size) + 26 * u;
  const tall = 34 * u;
  const above = y - clear - tall - 12 * u >= box.y - 26 * u;
  const cx = above
    ? Math.min(s.W - w / 2 - 14 * u, Math.max(w / 2 + 14 * u, x))
    : x > s.W / 2
      ? x - w / 2 - 46 * u
      : x + w / 2 + 46 * u;
  const cy = above ? y - clear - 12 * u - tall / 2 : Math.max(box.y + tall / 2 - 20 * u, y);
  const tip: Pt[] = above
    ? [
        [x - 8 * u, cy + tall / 2 - 1],
        [x + 8 * u, cy + tall / 2 - 1],
        [x, cy + tall / 2 + 9 * u],
      ]
    : x > s.W / 2
      ? [
          [cx + w / 2 - 1, cy - 8 * u],
          [cx + w / 2 - 1, cy + 8 * u],
          [cx + w / 2 + 9 * u, cy],
        ]
      : [
          [cx - w / 2 + 1, cy - 8 * u],
          [cx - w / 2 + 1, cy + 8 * u],
          [cx - w / 2 - 9 * u, cy],
        ];
  return [
    {
      type: 'group',
      opacity: h,
      items: [
        {
          type: 'rect',
          x: cx - w / 2,
          y: cy - tall / 2,
          w,
          h: tall,
          radius: 7 * u,
          fill: look.alert,
        },
        path(`M${tip.map((q) => q.map(num).join(' ')).join('L')}Z`, { fill: look.alert }),
        text(t, cx, cy, size, {
          anchor: 'middle',
          weight: 700,
          family: look.family,
          fill: onColor(look.alert),
        }),
      ],
    },
  ];
}
export const sceneSize = (d: Pick<ChartDoc, 'size'>) => {
  const [W, H] = SIZE[d.size];
  return { W, H, u: Math.min(W, H) / 720 };
};
export { LOOK };
