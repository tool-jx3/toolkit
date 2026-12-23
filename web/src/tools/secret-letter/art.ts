import type { Picture, Shape } from '@/core/vector';
import { PICTURE_MONO, PICTURE_SERIF } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  path,
  radial,
  rect,
  shadow,
  smooth,
  text,
} from '@/core/vector/kit';
import type { Letter, LettersDoc, Paper } from './model';
import { S } from './strings';

export const PAPER: Record<
  Paper,
  { face: string; edge: string; ink: string; page: string; bg: string }
> = {
  cream: { face: '#ead9b5', edge: '#b99e6b', ink: '#3b2a17', page: '#f7efdc', bg: '#2b2019' },
  white: { face: '#f3f1ec', edge: '#bdb8ac', ink: '#25262b', page: '#ffffff', bg: '#2a2d33' },
  black: { face: '#26252b', edge: '#54525e', ink: '#e4d9bd', page: '#2e2d34', bg: '#131217' },
  kraft: { face: '#c39a68', edge: '#8a673b', ink: '#33220f', page: '#f1e2c8', bg: '#2a2019' },
};
/** 封蠟，中心在 (x, y) */
export function waxShapes(
  x: number,
  y: number,
  r: number,
  color: string,
  id: LettersDoc['emblem'],
): Shape[] {
  const rnd = createRandom(`wax-${id}`);
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const k = r * rnd.range(0.98, 1.16);
    return [x + Math.cos(a) * k, y + Math.sin(a) * k] as const;
  });
  const dark = mix(color, '#000000', 0.42);
  return [
    path(
      smooth(
        pts.map(([a, b]) => [a + 2, b + 5] as const),
        true,
      ),
      { fill: '#000000', opacity: 0.28 },
    ),
    path(smooth(pts, true), {
      fill: radial(
        x - r * 0.35,
        y - r * 0.4,
        r * 1.7,
        [0, mix(color, '#ffffff', 0.28)],
        [0.5, color],
        [1, dark],
      ),
    }),
    circle(x, y, r * 0.78, {
      fill: mix(color, '#000000', 0.16),
      stroke: mix(color, '#ffffff', 0.25),
      width: r * 0.05,
    }),
    emblem(id, x + 1.5, y + 2.5, r * 1.14, { fill: mix(color, '#ffffff', 0.34) }),
    emblem(id, x, y, r * 1.14, { fill: dark }),
  ];
}
const W = 900;
const H = 560;
/** 信封背面（蓋口與封蠟），上面寫名字 */
export function envelopeShapes(
  d: Pick<LettersDoc, 'paper' | 'wax' | 'emblem' | 'mark'>,
  name: string,
): Shape[] {
  const P = PAPER[d.paper];
  const deep = mix(P.face, '#000000', 0.1);
  return [
    rect(0, 0, W, H, { fill: P.face, radius: 10 }),
    path(`M0 ${H}L${W * 0.44} ${H * 0.5}Q${W / 2} ${H * 0.43} ${W * 0.56} ${H * 0.5}L${W} ${H}Z`, {
      fill: linear(0, H * 0.45, 0, H, [0, mix(P.face, '#ffffff', 0.16)], [1, P.face]),
      stroke: P.edge,
      width: 2,
    }),
    path(`M8 4L${W * 0.45} ${H * 0.55}Q${W / 2} ${H * 0.62} ${W * 0.55} ${H * 0.55}L${W - 8} 4Z`, {
      fill: '#000000',
      opacity: 0.16,
    }),
    path(`M4 0H${W - 4}L${W * 0.55} ${H * 0.52}Q${W / 2} ${H * 0.59} ${W * 0.45} ${H * 0.52}Z`, {
      fill: linear(0, 0, 0, H * 0.56, [0, deep], [1, mix(P.face, '#ffffff', 0.1)]),
      stroke: P.edge,
      width: 2,
      join: 'round',
    }),
    rect(1.5, 1.5, W - 3, H - 3, { stroke: P.edge, width: 3, radius: 10 }),
    ...waxShapes(W / 2, H * 0.53, 66, d.wax, d.emblem),
    ...(name.trim()
      ? [
          text(name.trim(), W / 2, H - 78, fitSize(name.trim(), 58, W - 160), {
            anchor: 'middle',
            weight: 700,
            fill: P.ink,
            family: PICTURE_SERIF,
          }),
        ]
      : []),
    ...(d.mark.trim()
      ? [
          text(d.mark.trim(), W - 34, H - 34, 24, {
            anchor: 'end',
            fill: P.ink,
            opacity: 0.75,
            family: PICTURE_SERIF,
          }),
        ]
      : []),
  ];
}
export function envelopePicture(d: LettersDoc, l: Letter): Picture {
  return {
    width: W + 80,
    height: H + 80,
    items: [
      ...shadow(40, 40, W, H, { size: 20, dy: 10, radius: 12 }),
      { type: 'group', x: 40, y: 40, items: envelopeShapes(d, l.name) },
    ],
  };
}
/** 主持人的密碼表 */
export function tablePicture(d: LettersDoc): Picture {
  const row = 64;
  const width = 900;
  const top = 128;
  const height = top + d.letters.length * row + 50;
  return {
    width,
    height,
    background: '#fbf8f0',
    items: [
      text(`${d.title.trim() || S.name}　密碼表`, 44, 58, 36, { weight: 700, fill: '#2b2620' }),
      text('主持人用，不要給玩家看', width - 44, 60, 21, { anchor: 'end', fill: '#a8322a' }),
      line(44, 98, width - 44, 98, { stroke: '#2b2620', width: 3 }),
      ...d.letters.flatMap((l, i): Shape[] => {
        const y = top + (i + 0.5) * row;
        const first = l.text.split('\n').find((v) => v.trim()) ?? '';
        const name = l.name.trim() || S.noName;
        const code = l.code.trim() || '（沒有）';
        return [
          ...(i % 2 ? [] : [rect(44, y - row / 2, width - 88, row, { fill: '#efe8d8' })]),
          text(name, 64, y, fitSize(name, 27, 200), { weight: 700, fill: '#2b2620' }),
          text(code, 280, y, fitSize(code, 29, 210), {
            weight: 700,
            fill: '#8a2f2a',
            family: PICTURE_MONO,
          }),
          text(first.length > 15 ? `${first.slice(0, 15)}…` : first, 508, y, 21, {
            fill: '#6a6257',
          }),
        ];
      }),
      line(44, height - 50, width - 44, height - 50, { stroke: '#2b2620', width: 1.5 }),
    ],
  };
}
