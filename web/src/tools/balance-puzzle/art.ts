import type { Picture, Shape } from '@/core/vector';
import { PICTURE_SERIF, wrapEstimated } from '@/core/vector';
import {
  circle,
  line,
  linear,
  mix,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import type { BalanceDoc, Thing } from './model';
import { leastWeighs, treeLines, weighTree } from './rules';
import { fakeText, THING_LABEL, UNIT } from './strings';

/** 一枚（100 × 100），上面有編號 */
export function thingShapes(thing: Thing, n: number): Shape[] {
  const num = (y: number, size: number, fill: string) =>
    text(String(n), 50, y, size, { anchor: 'middle', weight: 700, fill, family: PICTURE_SERIF });
  if (thing === 'coin')
    return [
      circle(51, 55, 41, { fill: '#5f420d' }),
      circle(50, 50, 41, {
        fill: radial(36, 32, 66, [0, '#ffeeb0'], [0.45, '#e9b93e'], [1, '#a87416']),
      }),
      circle(50, 50, 32, { stroke: '#8a5d0e', width: 2.5 }),
      num(51, 34, '#6b470a'),
    ];
  if (thing === 'gem') {
    const c = '#3fa7a0';
    const out = star(50, 50, 43, 8, undefined, -67.5);
    const top = star(50, 48, 26, 8, undefined, -67.5);
    return [
      ...out.map((p, i) => {
        const j = (i + 1) % 8;
        return path(polygon([p, out[j]!, top[j]!, top[i]!]), {
          fill: mix(c, i > 3 ? '#ffffff' : '#04302d', 0.12 + 0.11 * (i % 4)),
        });
      }),
      path(polygon(top), { fill: linear(30, 28, 70, 70, [0, '#c8fff6'], [1, c]) }),
      path(polygon(out), { stroke: '#0c4a46', width: 2, join: 'round' }),
      num(49, 30, '#0c4a46'),
    ];
  }
  if (thing === 'egg')
    return [
      path('M50 12C68 12 83 42 83 60C83 80 68 91 50 91C32 91 17 80 17 60C17 42 32 12 50 12Z', {
        fill: radial(38, 40, 60, [0, '#f6ead0'], [0.6, '#d9bf93'], [1, '#9b7a4b']),
        stroke: '#6d5330',
        width: 2,
      }),
      ...[
        [33, 34, 5],
        [66, 40, 6],
        [28, 64, 6],
        [72, 68, 5],
        [52, 25, 4],
        [46, 82, 5],
      ].map(([x, y, r]) => circle(x!, y!, r!, { fill: '#a5784a', opacity: 0.6 })),
      circle(50, 56, 19, { fill: '#f6ead0', opacity: 0.85 }),
      num(57, 30, '#5c4320'),
    ];
  return [
    rect(41, 6, 18, 14, { fill: '#8c5b33', radius: 3 }),
    path('M42 18H58V32C72 36 80 48 80 62C80 80 68 92 50 92C32 92 20 80 20 62C20 48 28 36 42 32Z', {
      fill: '#dcebf0',
      stroke: '#48606b',
      width: 2.5,
      join: 'round',
    }),
    path('M23 56H77C81 76 68 89 50 89C32 89 19 76 23 56Z', {
      fill: linear(20, 56, 80, 90, [0, '#b58be8'], [1, '#6c3fb0']),
    }),
    rect(33, 49, 34, 28, { fill: '#fbf6e8', stroke: '#48606b', width: 1.5, radius: 3 }),
    num(64, 24, '#3a2a5a'),
  ];
}
/** 天平的架子與橫桿（600 × 150）；tilt 正的是右邊重（度） */
export function standShapes(): Shape[] {
  const wood = '#6b4a26';
  return [
    rect(288, 24, 24, 316, { fill: linear(288, 0, 312, 0, [0, '#8d6636'], [1, wood]), radius: 6 }),
    path('M200 340H400L372 312H228Z', { fill: wood }),
    circle(300, 24, 12, { fill: '#d6a940', stroke: '#6b4a10', width: 2 }),
  ];
}
export function beamShapes(): Shape[] {
  return [
    path('M70 46Q300 14 530 46L530 54Q300 38 70 54Z', {
      fill: '#d6a940',
      stroke: '#6b4a10',
      width: 2,
      join: 'round',
    }),
    circle(300, 40, 9, { fill: '#6b4a10' }),
    circle(76, 50, 7, { fill: '#8a6416' }),
    circle(524, 50, 7, { fill: '#8a6416' }),
  ];
}
const LOOK = { bg: '#2b241c', ink: '#f1e7d2', soft: '#bfae8d' };
const W = 1000;
export const timesOf = (d: BalanceDoc): number => leastWeighs(d.count, d.fake) + d.spare;
export function puzzlePicture(d: BalanceDoc): Picture {
  const title = d.title.trim();
  const top = title ? 116 : 50;
  const per = d.count > 7 ? Math.ceil(d.count / 2) : d.count;
  const rows = Math.ceil(d.count / per);
  const size = Math.min(112, (W - 160) / per);
  const y0 = top + 400;
  const note = [`一${UNIT[d.thing]}是假的，${fakeText(d.fake)}。`, `天平只能用 ${timesOf(d)} 次。`];
  const pan = (x: number): Shape[] => [
    path(`M${x} 50L${x - 88} 200M${x} 50L${x + 88} 200`, { stroke: '#c9b27a', width: 3 }),
    path(`M${x - 104} 200H${x + 104}Q${x + 70} 246 ${x} 246Q${x - 70} 246 ${x - 104} 200Z`, {
      fill: linear(0, 200, 0, 246, [0, '#e3bb57'], [1, '#8f6717']),
      stroke: '#6b4a10',
      width: 2,
    }),
  ];
  return {
    width: W,
    height: y0 + rows * (size + 14) + 120,
    background: LOOK.bg,
    items: [
      ...(title
        ? [
            text(title, W / 2, 62, 42, {
              anchor: 'middle',
              weight: 700,
              fill: LOOK.ink,
              family: PICTURE_SERIF,
            }),
          ]
        : []),
      {
        type: 'group',
        x: 200,
        y: top,
        items: [...standShapes(), ...beamShapes(), ...pan(76), ...pan(524)],
      },
      ...Array.from({ length: d.count }, (_, i): Shape => {
        const row = Math.floor(i / per);
        const n = Math.min(per, d.count - row * per);
        return {
          type: 'group',
          x: W / 2 + ((i % per) - n / 2) * size,
          y: y0 + row * (size + 14),
          scale: size / 108,
          items: thingShapes(d.thing, i + 1),
        };
      }),
      ...note.map((t, i) =>
        text(t, W / 2, y0 + rows * (size + 14) + 34 + i * 40, 27, {
          anchor: 'middle',
          fill: i ? LOOK.ink : LOOK.soft,
          family: PICTURE_SERIF,
        }),
      ),
    ],
  };
}
export function answerPicture(d: BalanceDoc): Picture {
  const lines = treeLines(weighTree(d.count, d.fake), '。');
  const row = 34;
  const top = 150;
  const items: Shape[] = [
    text(`${d.title.trim() || '天平謎題'}　秤法`, 50, 56, 36, { weight: 700, fill: '#2b241c' }),
    text(
      `${d.count} ${UNIT[d.thing]}${THING_LABEL[d.thing]}，最少秤 ${leastWeighs(d.count, d.fake)} 次。${d.count === 3 ? '' : '真的可以拿來湊數。'}`,
      50,
      102,
      22,
      { fill: '#6a5c46' },
    ),
  ];
  let y = top;
  for (const l of lines) {
    const x = 60 + l.depth * 56;
    const found = l.text.includes('假的是');
    for (let i = 1; i <= l.depth; i++)
      items.push(
        line(60 + i * 56 - 28, y - row / 2, 60 + i * 56 - 28, y + row / 2, {
          stroke: '#d2c6ac',
          width: 2,
        }),
      );
    for (const [k, part] of wrapEstimated(l.text, 23, W - x - 50).entries()) {
      items.push(
        text(part, x, y, 23, { weight: l.depth ? 400 : 700, fill: found ? '#a5312a' : '#2b241c' }),
      );
      if (k >= 0) y += row;
    }
  }
  return { width: W, height: y + 30, background: '#faf5e9', items };
}
