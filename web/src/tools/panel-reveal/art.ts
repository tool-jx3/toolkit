import { type Picture, type Shape, wrapEstimated } from '@/core/vector';
import {
  type Bitmap,
  circle,
  createRandom,
  fitSize,
  lightness,
  linear,
  mix,
  num,
  type Pt,
  paperGrain,
  path,
  polygon,
  rect,
  shuffled,
  text,
} from '@/core/vector/kit';
import { scenery } from '@/core/vector/scenery';
import type { Panel } from './cuts';
import { type Order, type PanelDoc, sizeOf } from './model';

/** 圖本身；沒有放圖時是一張夜裡的廢墟 */
export function frontShapes(d: PanelDoc, img: Bitmap | null): Shape[] {
  const { w, h } = sizeOf(d);
  if (img) return [{ type: 'image', source: img.source, x: 0, y: 0, w, h }];
  if (d.image) return [rect(0, 0, w, h, { fill: '#8a8f98' })];
  return scenery(w, h, {
    scene: 'ruins',
    time: 'night',
    seed: 12,
    mist: 30,
    layers: 5,
    light: { x: 0.68, y: 0.24 },
    clouds: 35,
    front: true,
    details: true,
  });
}
/** 蓋子的花樣（還沒照塊切開；暗影與馬賽克由 images.ts 拿圖來做） */
export function coverShapes(d: PanelDoc): Shape[] {
  const { w, h } = sizeOf(d);
  const c = d.color;
  const [dark, light] = [mix(c, '#000000', 0.22), mix(c, '#ffffff', 0.16)];
  const all = [rect(0, 0, w, h, { fill: linear(0, 0, w, h, [0, light], [1, dark]) })];
  if (d.cover === 'card') {
    /* 紙牌背面的菱格 */
    let p = '';
    const s = 44;
    for (let x = -h; x < w + h; x += s) p += `M${x} 0L${x + h} ${h}M${x} ${h}L${x + h} 0`;
    let dots = '';
    for (let y = 0; y <= h + s; y += s / 2)
      for (let x = (y / (s / 2)) % 2 ? s / 2 : 0; x <= w; x += s)
        dots += `M${num(x - 4)} ${num(y)}l4-4 4 4-4 4z`;
    all.push(
      path(p, { stroke: mix(c, '#ffffff', 0.3), width: 1.6, opacity: 0.5 }),
      path(dots, { fill: mix(c, '#ffffff', 0.45), opacity: 0.5 }),
    );
  } else if (d.cover === 'stripe') {
    let p = '';
    for (let x = -h; x < w; x += 80) p += `M${x} ${h}L${x + h} 0h40L${x + 40} ${h}Z`;
    all.push(path(p, { fill: mix(c, '#ffffff', 0.22), opacity: 0.8 }));
  } else if (d.cover === 'metal') {
    const r = createRandom('metal');
    let p = '';
    for (let i = 0; i < h / 3; i++) {
      const y = r.range(0, h);
      p += `M${num(r.range(-w * 0.2, w))} ${num(y)}h${num(r.range(w * 0.1, w * 0.6))}`;
    }
    all.push(
      rect(0, 0, w, h, {
        fill: linear(
          0,
          0,
          w,
          h * 0.6,
          [0, '#ffffff00'],
          [0.45, '#ffffff66'],
          [0.55, '#ffffff22'],
          [1, '#ffffff00'],
        ),
      }),
      path(p, { stroke: '#ffffff', width: 1.2, opacity: 0.18 }),
    );
  } else if (d.cover === 'paper')
    all.push(...paperGrain(w, h, 5, { color: mix(c, '#000000', 0.5), amount: 2 }));
  return all;
}

export const markSize = (d: PanelDoc, p: Panel, n: number): number => {
  const { w, h } = sizeOf(d);
  return Math.max(14, Math.min(120, Math.sqrt((w * h) / Math.max(1, n)) * 0.34, p.room * 1.15));
};
export const markText = (d: Pick<PanelDoc, 'mark'>, i: number): string =>
  d.mark === 'number' ? String(i + 1) : d.mark === 'question' ? '？' : '';
/** 一塊蓋子：花樣、邊線、編號（cover：做好的整張蓋子） */
export function lidShapes(
  d: PanelDoc,
  p: Panel,
  i: number,
  n: number,
  cover: Bitmap | null,
): Shape[] {
  const { w, h } = sizeOf(d);
  const flat = d.cover === 'shade' || d.cover === 'mosaic';
  const ink = flat || lightness(d.color) < 0.6 ? '#ffffff' : '#201d1a';
  const size = markSize(d, p, n);
  const t = markText(d, i);
  const edge = polygon(p.poly);
  return [
    {
      type: 'group',
      clip: edge,
      items: [
        ...(cover
          ? [{ type: 'image' as const, source: cover.source, x: 0, y: 0, w, h }]
          : [rect(0, 0, w, h, { fill: d.color })]),
        ...(d.alpha && cover
          ? []
          : [path(edge, { stroke: d.edge, width: d.edgeWidth * 2, join: 'miter' })]),
      ],
    },
    ...(t
      ? [
          circle(p.at[0], p.at[1], size * 0.78, { fill: ink, opacity: 0.14 }),
          text(t, p.at[0], p.at[1], size, { anchor: 'middle', weight: 900, fill: ink }),
        ]
      : []),
  ];
}

export function openOrder(n: number, order: Order, list: readonly Panel[], seed: number): number[] {
  const all = Array.from({ length: n }, (_, i) => i);
  if (order === 'back') return all.reverse();
  if (order === 'random') return shuffled(all, createRandom(`open-${seed}`));
  if (order === 'centre') {
    const mid: Pt = [
      list.reduce((s, p) => s + p.at[0], 0) / Math.max(1, n),
      list.reduce((s, p) => s + p.at[1], 0) / Math.max(1, n),
    ];
    const far = (i: number) => Math.hypot(list[i]!.at[0] - mid[0], list[i]!.at[1] - mid[1]);
    return all.sort((a, b) => far(b) - far(a));
  }
  return all;
}
const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
/** 正在打開的一塊（t：0 蓋著～1 打開） */
function moving(d: PanelDoc, lid: Shape[], at: Pt, t: number, seed: number): Shape[] {
  if (t <= 0) return lid;
  if (t >= 1) return [];
  const e = ease(t);
  const { h } = sizeOf(d);
  const r = createRandom(`fall-${seed}`);
  const spin = r.signed();
  const inner: Shape = { type: 'group', x: -at[0], y: -at[1], items: lid };
  const put = (o: Partial<Extract<Shape, { type: 'group' }>>): Shape[] => [
    { type: 'group', x: at[0], y: at[1], ...o, items: [inner] },
  ];
  if (d.fx === 'fade') return put({ opacity: 1 - e });
  if (d.fx === 'flip') return put({ stretch: Math.max(0.02, 1 - e), opacity: t > 0.9 ? 0.5 : 1 });
  if (d.fx === 'fall')
    return put({ y: at[1] + t * t * h * 1.1, rotate: spin * 70 * t, opacity: 1 - t ** 4 });
  if (d.fx === 'fly') return put({ scale: 1 + e * 1.6, rotate: spin * 20 * e, opacity: 1 - e });
  const { w } = sizeOf(d);
  const [dx, dy] = [at[0] - w / 2, at[1] - h / 2];
  return put({
    x: at[0] + dx * e * 1.6,
    y: at[1] + dy * e * 1.6,
    rotate: spin * 160 * e,
    scale: 1 - e * 0.5,
    opacity: 1 - e ** 3,
  });
}

export interface Art {
  list: readonly Panel[];
  image: Bitmap | null;
  cover: Bitmap | null;
}
/** done(i)：第 i 塊打開到哪裡，0～1 */
export function stagePicture(d: PanelDoc, a: Art, done: (i: number) => number): Picture {
  const { w, h } = sizeOf(d);
  const still: Shape[] = [];
  const fly: Shape[] = [];
  a.list.forEach((p, i) => {
    const t = done(i);
    if (t >= 1) return;
    const lid = lidShapes(d, p, i, a.list.length, a.cover);
    (t > 0 ? fly : still).push(...moving(d, lid, p.at, t, i));
  });
  return { width: w, height: h, items: [...frontShapes(d, a.image), ...still, ...fly] };
}
export function revealClip(d: PanelDoc, a: Art) {
  const { w, h } = sizeOf(d);
  const n = a.list.length;
  const rank = new Map(openOrder(n, d.order, a.list, d.seed).map((v, i) => [v, i]));
  const each = Math.max(0.45, d.pace * 1.6);
  const duration = d.hold * 0.5 + Math.max(0, n - 1) * d.pace + each + d.hold;
  return {
    width: w,
    height: h,
    duration,
    loop: false,
    frame: (t: number) =>
      stagePicture(d, a, (i) => (t - d.hold * 0.5 - rank.get(i)! * d.pace) / each),
  };
}

/** 主持人的對照：縮小的圖＋每一塊的條件與內容 */
export function keyPicture(d: PanelDoc, a: Art): Picture {
  const { w, h } = sizeOf(d);
  const W = 1600;
  const k = Math.min(1100 / w, 900 / h);
  const items: Shape[] = [];
  const title = `${d.title.trim() || '格子揭圖'}（主持人）`;
  items.push(text(title, 60, 70, fitSize(title, 46, W - 120), { weight: 900, fill: '#211f1c' }));
  const [ox, oy] = [(W - w * k) / 2, 130];
  items.push({
    type: 'group',
    x: ox,
    y: oy,
    scale: k,
    items: [
      rect(0, 0, w, h, { fill: '#c9c4b8' }),
      { type: 'group', clip: `M0 0H${w}V${h}H0Z`, items: frontShapes(d, a.image) },
      ...a.list.map((p) =>
        path(polygon(p.poly), { stroke: '#ffffff', width: 6, opacity: 0.9, join: 'round' }),
      ),
      ...a.list.flatMap((p, i): Shape[] => {
        const size = Math.max(24, markSize(d, p, a.list.length));
        return [
          path(polygon(p.poly), { stroke: '#d8433b', width: 2.5, join: 'round' }),
          circle(p.at[0], p.at[1], size * 0.7, { fill: '#211f1c', opacity: 0.75 }),
          text(String(i + 1), p.at[0], p.at[1], size * 0.8, {
            anchor: 'middle',
            weight: 900,
            fill: '#ffffff',
          }),
        ];
      }),
    ],
  });
  let y = oy + h * k + 60;
  const rows = a.list
    .map((_, i) => ({ i, s: d.slips[i] }))
    .filter((r) => r.s && (r.s.cond.trim() || r.s.note.trim()));
  for (const { i, s } of rows) {
    const cond = s!.cond.trim();
    const lines = [
      ...(cond ? wrapEstimated(`條件：${cond}`, 28, 1360) : []),
      ...(s!.note.trim() ? wrapEstimated(s!.note.trim(), 28, 1360) : []),
    ];
    const high = lines.length * 42 + 28;
    items.push(
      rect(60, y, W - 120, high, { fill: '#ffffff', radius: 10 }),
      text(String(i + 1), 110, y + high / 2, 38, {
        anchor: 'middle',
        weight: 900,
        fill: '#b3392c',
      }),
      ...lines.map((l, j) => text(l, 170, y + 35 + j * 42, 28, { fill: '#211f1c' })),
    );
    y += high + 14;
  }
  return { width: W, height: Math.round(y + 40), background: '#efe9dc', items };
}
/** 調切線時看的圖 */
export function linesPicture(d: PanelDoc, a: Art): Picture {
  const { w, h } = sizeOf(d);
  return {
    width: w,
    height: h,
    items: [
      ...frontShapes(d, a.image),
      ...a.list.map((p) => path(polygon(p.poly), { stroke: '#ffffff', width: 4, opacity: 0.8 })),
      ...d.lines.flatMap((l): Shape[] => {
        const [x1, y1, x2, y2] = [l.x1 * w, l.y1 * h, l.x2 * w, l.y2 * h].map((v) => v / 1000);
        return [
          path(`M${num(x1!)} ${num(y1!)}L${num(x2!)} ${num(y2!)}`, { stroke: '#d8433b', width: 5 }),
          ...[
            [x1!, y1!],
            [x2!, y2!],
          ].map(([x, y]) => circle(x!, y!, 20, { fill: '#d8433b', stroke: '#ffffff', width: 5 })),
        ];
      }),
    ],
  };
}
