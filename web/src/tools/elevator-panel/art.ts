import { PICTURE_MONO, PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  num,
  path,
  polygon,
  radial,
  rect,
  shadow,
  text,
} from '@/core/vector/kit';
import type { ElevatorDoc, Look } from './model';
import { type Floor, parseFloors, parseOrder } from './rules';
import { S } from './strings';

export const LOOK: Record<
  Look,
  { a: string; b: string; edge: string; btn: string; ink: string; bg: string; label: string }
> = {
  steel: {
    a: '#c9ced3',
    b: '#8f979e',
    edge: '#5b6268',
    btn: '#e6e9eb',
    ink: '#23272b',
    bg: '#22262b',
    label: '#23272b',
  },
  brass: {
    a: '#d8b465',
    b: '#94702c',
    edge: '#5b4216',
    btn: '#f1dfae',
    ink: '#3b2a0c',
    bg: '#2b2013',
    label: '#3b2a0c',
  },
  old: {
    a: '#b9b39c',
    b: '#8d866c',
    edge: '#565140',
    btn: '#efe7cf',
    ink: '#2b281e',
    bg: '#26251f',
    label: '#2b281e',
  },
};
/** 一顆按鈕，100 × 100，中心 (50, 50) */
export function buttonShapes(
  label: string,
  d: Pick<ElevatorDoc, 'look' | 'glow'>,
  lit: boolean,
): Shape[] {
  const c = LOOK[d.look];
  const face = lit ? mix(d.glow, '#ffffff', 0.72) : c.btn;
  const body = (r: number, p: Parameters<typeof circle>[3]): Shape =>
    d.look === 'steel'
      ? rect(50 - r, 50 - r, r * 2, r * 2, { ...p, radius: 14 })
      : circle(50, 50, r, p);
  return [
    ...(lit
      ? [
          circle(50, 50, 50, {
            fill: radial(50, 50, 50, [0.6, alpha(d.glow, 0.7)], [1, alpha(d.glow, 0)]),
          }),
        ]
      : []),
    body(40, { fill: c.edge }),
    body(37, { fill: linear(20, 14, 80, 88, [0, mix(c.a, '#ffffff', 0.5)], [1, c.b]) }),
    body(31, { fill: face, stroke: lit ? d.glow : mix(c.edge, c.btn, 0.4), width: 3 }),
    ...(label
      ? [
          text(label, 50, 51, fitSize(label, 32, 46), {
            anchor: 'middle',
            weight: 700,
            fill: lit ? mix(d.glow, '#000000', 0.45) : c.ink,
          }),
        ]
      : []),
  ];
}
/** 顯示器：樓層與箭頭 */
export function displayShapes(
  label: string,
  way: 0 | 1 | -1,
  glow: string,
  w: number,
  h: number,
): Shape[] {
  const tri = (up: boolean) =>
    polygon(
      up
        ? [
            [w * 0.2, h * 0.3],
            [w * 0.3, h * 0.62],
            [w * 0.1, h * 0.62],
          ]
        : [
            [w * 0.2, h * 0.7],
            [w * 0.1, h * 0.38],
            [w * 0.3, h * 0.38],
          ],
    );
  let dots = '';
  for (let y = 4; y < h; y += 6) dots += `M4 ${num(y)}H${num(w - 4)}`;
  return [
    rect(0, 0, w, h, { fill: '#0c0d0f', stroke: '#000000', width: 5, radius: 8 }),
    ...(way ? [path(tri(way > 0), { fill: glow })] : []),
    text(
      label,
      way ? w * 0.62 : w / 2,
      h * 0.52,
      fitSize(label, h * 0.66, w * (way ? 0.6 : 0.86)),
      {
        anchor: 'middle',
        weight: 700,
        fill: glow,
        family: PICTURE_MONO,
      },
    ),
    path(dots, { stroke: '#000000', width: 1.6, opacity: 0.35 }),
  ];
}
/** 開門、關門 */
const doorKey = (open: boolean, c: (typeof LOOK)[Look]): Shape[] => {
  const s = open ? 1 : -1;
  const tri = (x: number, k: number) =>
    polygon([
      [x + 11 * k, 50],
      [x - 7 * k, 36],
      [x - 7 * k, 64],
    ]);
  return [
    circle(50, 50, 40, { fill: c.edge }),
    circle(50, 50, 36, { fill: c.btn }),
    path(tri(33, -s) + tri(67, s), { fill: c.ink }),
    line(50, 34, 50, 66, { stroke: c.ink, width: 4 }),
  ];
};
const B = 108;
export function panelPicture(d: ElevatorDoc): Picture {
  const c = LOOK[d.look];
  const floors = parseFloors(d.floors);
  const lit = new Set(parseOrder(d.lit, floors).order);
  const cols = Math.min(d.columns, Math.max(1, floors.length));
  const list: (Floor | null)[] = [...floors, ...(d.blank ? [null] : [])];
  const rows = Math.max(1, Math.ceil(list.length / cols));
  const w = Math.max(330, cols * B + 110);
  const top = 260;
  const h = top + rows * B + 250;
  const M = 50;
  const r = createRandom('panel-wear');
  const k = d.wear / 100;
  let scratch = '';
  for (let i = 0; i < Math.round(k * 90); i++) {
    const x = r.range(10, w - 10);
    const y = r.range(10, h - 10);
    const a = r.range(-0.5, 0.5) + (r.next() < 0.7 ? 1.4 : 0);
    const len = r.range(8, 70);
    scratch += `M${num(x)} ${num(y)}l${num(Math.cos(a) * len)} ${num(Math.sin(a) * len)}`;
  }
  let brush = '';
  for (let y = 6; y < h; y += 5) brush += `M0 ${y}H${w}`;
  const x0 = (w - cols * B) / 2;
  const start = d.start.trim() || floors.at(-1)?.label || '1';
  const plate: Shape[] = [
    rect(0, 0, w, h, {
      fill: linear(0, 0, w, h, [0, c.a], [0.45, mix(c.a, '#ffffff', 0.25)], [1, c.b]),
      radius: 14,
    }),
    {
      type: 'group',
      clip: `M0 0H${w}V${h}H0Z`,
      items: [
        ...(d.look === 'old' ? [] : [path(brush, { stroke: '#ffffff', width: 1, opacity: 0.12 })]),
        ...(scratch ? [path(scratch, { stroke: c.edge, width: 1.6, opacity: 0.35 })] : []),
        ...Array.from({ length: Math.round(k * 7) }, () => {
          const x = r.range(0, w);
          const y = r.range(h * 0.3, h);
          const q = r.range(24, 90);
          return circle(x, y, q, {
            fill: radial(
              x,
              y,
              q,
              [0, `${d.look === 'steel' ? '#4a4238' : '#3c2a10'}44`],
              [1, '#3c2a1000'],
            ),
          });
        }),
      ],
    },
    rect(1.5, 1.5, w - 3, h - 3, { stroke: c.edge, width: 3, radius: 14 }),
    ...[
      [22, 22],
      [w - 22, 22],
      [22, h - 22],
      [w - 22, h - 22],
    ].flatMap(([x, y]) => [
      circle(x!, y!, 9, { fill: mix(c.b, '#000000', 0.15), stroke: c.edge, width: 2 }),
      line(x! - 5, y! - 4, x! + 5, y! + 4, { stroke: c.edge, width: 2.5 }),
    ]),
    { type: 'group', x: (w - 210) / 2, y: 50, items: displayShapes(start, 0, d.glow, 210, 110) },
    ...(d.brand.trim()
      ? [
          text(d.brand.trim(), w / 2, 196, fitSize(d.brand.trim(), 24, w - 80), {
            anchor: 'middle',
            weight: 700,
            fill: c.label,
            opacity: 0.8,
            family: PICTURE_SERIF,
          }),
        ]
      : []),
    ...list.map(
      (f, i): Shape => ({
        type: 'group',
        x: x0 + (i % cols) * B + (B - 100) / 2,
        y: top + Math.floor(i / cols) * B,
        items: buttonShapes(f?.label ?? '', d, !!f && lit.has(i)),
      }),
    ),
    line(46, h - 204, w - 46, h - 204, { stroke: c.edge, width: 2, opacity: 0.6 }),
    { type: 'group', x: w / 2 - 112, y: h - 178, items: doorKey(true, c) },
    { type: 'group', x: w / 2 + 12, y: h - 178, items: doorKey(false, c) },
    text('限載 8 人　550 公斤', w / 2, h - 44, 19, {
      anchor: 'middle',
      fill: c.label,
      opacity: 0.8,
    }),
  ];
  return {
    width: w + M * 2,
    height: h + M * 2,
    items: [
      ...shadow(M, M, w, h, { size: 26, dy: 10, radius: 16 }),
      { type: 'group', x: M, y: M, items: plate },
    ],
  };
}
/** 樓層介紹牌 */
export function guidePicture(d: ElevatorDoc): Picture {
  const c = LOOK[d.look];
  const floors = parseFloors(d.floors);
  const W = 860;
  const row = 74;
  const top = 160;
  const H = top + Math.max(2, floors.length) * row + 70;
  const dark = d.look === 'steel';
  const board = dark ? '#23292f' : d.look === 'brass' ? '#3a2a14' : '#e6e0ca';
  const ink = dark ? '#f2f4f5' : d.look === 'brass' ? '#f3dca0' : '#2b281e';
  return {
    width: W,
    height: H,
    items: [
      rect(0, 0, W, H, { fill: linear(0, 0, W, H, [0, c.a], [1, c.b]), radius: 12 }),
      rect(18, 18, W - 36, H - 36, { fill: board, stroke: c.edge, width: 3, radius: 6 }),
      text('樓層介紹', 62, 88, 46, { weight: 700, fill: ink, family: PICTURE_SERIF }),
      text('FLOOR GUIDE', W - 62, 92, 24, { anchor: 'end', fill: ink, opacity: 0.6 }),
      line(62, 132, W - 62, 132, { stroke: ink, width: 2, opacity: 0.5 }),
      ...floors.flatMap((f, i): Shape[] => {
        const y = top + (i + 0.5) * row;
        const name = f.name || S.name;
        return [
          rect(62, y - 27, 86, 54, { fill: ink, radius: 5 }),
          text(f.label, 105, y + 1, fitSize(f.label, 34, 74), {
            anchor: 'middle',
            weight: 700,
            fill: board,
          }),
          ...(f.name
            ? [
                text(name, 182, y + 1, fitSize(name, 32, W - 260), {
                  fill: ink,
                  family: PICTURE_SERIF,
                }),
              ]
            : []),
          ...(i < floors.length - 1
            ? [line(62, y + row / 2, W - 62, y + row / 2, { stroke: ink, width: 1, opacity: 0.22 })]
            : []),
        ];
      }),
    ],
  };
}
