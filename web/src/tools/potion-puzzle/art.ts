import { PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import { type EmblemId, emblem } from '@/core/vector/emblems';
import { circle, fitSize, line, linear, mix, path, rect, text } from '@/core/vector/kit';
import { paperSheet } from '@/core/vector/paper';
import type { PotionDoc, Theme } from './model';
import type { Potion } from './rules';
import { resultText, S } from './strings';

/** 每一樣材料的顏色與圖案 */
export const LIQUID = [
  '#c4473a',
  '#4c9a5b',
  '#4a5fb5',
  '#d9b233',
  '#8a55a8',
  '#d9772e',
  '#3b9aa5',
  '#b9bec8',
];
const MARKS: Record<Theme, EmblemId[]> = {
  potion: ['tree', 'crescent', 'feather', 'flame', 'snake', 'drop', 'eye', 'star6'],
  lab: ['lozenge', 'roundel', 'annulet', 'star5', 'star8', 'billet', 'drop', 'crossPattee'],
  bar: ['wheat', 'fleur', 'sun', 'heart', 'tree', 'anchor', 'roundel', 'drop'],
};
export const LOOK: Record<
  Theme,
  { paper: string; ink: string; soft: string; bg: string; wear: number }
> = {
  potion: { paper: '#ecdcb6', ink: '#38260f', soft: '#7a5f36', bg: '#2b2230', wear: 55 },
  lab: { paper: '#f7f9f8', ink: '#20303a', soft: '#5d7480', bg: '#1f2a31', wear: 6 },
  bar: { paper: '#f3e6d0', ink: '#3b1f1a', soft: '#8c5f4d', bg: '#2d1c1a', wear: 22 },
};
export const nameOf = (d: PotionDoc, i: number): string => d.names[i]?.trim() || S.noName(i);
/** 一瓶材料，120 × 150，左上角是 (0, 0) */
export function bottleShapes(theme: Theme, i: number): Shape[] {
  const c = LIQUID[i % LIQUID.length]!;
  const deep = mix(c, '#000000', 0.35);
  const glass = '#dfe9ea';
  const body =
    theme === 'lab'
      ? 'M44 14H76V56L104 122Q110 140 92 140H28Q10 140 16 122L44 56Z'
      : theme === 'bar'
        ? 'M46 10H74V44Q92 54 92 72V132Q92 140 84 140H36Q28 140 28 132V72Q28 54 46 44Z'
        : 'M46 16H74V46A48 48 0 1 1 46 46Z';
  const level = theme === 'lab' ? 74 : theme === 'bar' ? 58 : 66;
  return [
    path(body, { fill: glass, opacity: 0.5 }),
    {
      type: 'group',
      clip: body,
      items: [
        rect(0, level, 120, 90, {
          fill: linear(0, level, 0, 140, [0, mix(c, '#ffffff', 0.2)], [1, deep]),
        }),
        rect(0, level, 120, 5, { fill: mix(c, '#ffffff', 0.55), opacity: 0.8 }),
        rect(theme === 'lab' ? 32 : 30, 40, 9, 90, { fill: '#ffffff', opacity: 0.28 }),
      ],
    },
    path(body, { stroke: '#2c2a2a', width: 4, join: 'round' }),
    ...(theme === 'lab'
      ? [rect(38, 8, 44, 9, { fill: '#2c2a2a', radius: 4 })]
      : [rect(47, 0, 26, 18, { fill: '#9b6b3c', stroke: '#2c2a2a', width: 3, radius: 3 })]),
    circle(60, theme === 'lab' ? 106 : 96, 23, { fill: '#fbf5e4', stroke: '#2c2a2a', width: 2 }),
    emblem(MARKS[theme][i % 8]!, 60, theme === 'lab' ? 106 : 96, 32, { fill: '#2c2a2a' }),
  ];
}
const W = 1180;
export function notesPicture(d: PotionDoc, p: Potion, answer: boolean): Picture {
  const L = LOOK[d.theme];
  const x0 = 84;
  const gap = Math.min(150, (W - 84 * 2 - 330) / p.slots);
  const top = 210;
  const rowH = 158;
  const rows = p.trials.length;
  const legend = top + rows * rowH + 40;
  const H = legend + 250 + (answer ? 210 : 0);
  const title = d.title.trim() || S.name;
  const row = (list: readonly number[], y: number): Shape[] =>
    list.flatMap((g, i): Shape[] => [
      {
        type: 'group',
        x: x0 + i * gap + (gap - 100) / 2,
        y,
        scale: 0.83,
        items: bottleShapes(d.theme, g),
      },
      ...(i < list.length - 1
        ? [text('→', x0 + (i + 1) * gap, y + 66, 26, { anchor: 'middle', fill: L.soft })]
        : []),
    ]);
  const each = (W - x0 * 2) / p.kinds;
  return {
    width: W,
    height: H,
    items: paperSheet(W, H, { color: L.paper, wear: L.wear, seed: `potion-${d.theme}` }, [
      text(title, x0, 92, fitSize(title, 50, W - x0 * 2), {
        weight: 700,
        fill: L.ink,
        family: PICTURE_SERIF,
      }),
      text(
        answer
          ? '主持人看的解答'
          : `每次照順序放 ${p.slots} 樣。${d.repeat ? '同一樣可以放好幾次。' : '同一樣不會放兩次。'}`,
        x0,
        152,
        25,
        {
          fill: answer ? '#a5362d' : L.soft,
          family: PICTURE_SERIF,
        },
      ),
      line(x0, 186, W - x0, 186, { stroke: L.soft, width: 2 }),
      ...p.trials.flatMap((t, k): Shape[] => {
        const y = top + k * rowH;
        const x = x0 + p.slots * gap + 34;
        return [
          ...row(t.guess, y),
          ...(t.hit || t.near
            ? [
                ...(t.hit
                  ? [
                      text(`${t.hit} 樣完全對`, x, y + (t.near ? 46 : 68), 29, {
                        weight: 700,
                        fill: '#2d7044',
                        family: PICTURE_SERIF,
                      }),
                    ]
                  : []),
                ...(t.near
                  ? [
                      text(`${t.near} 樣順序不對`, x, y + (t.hit ? 90 : 68), 29, {
                        weight: 700,
                        fill: '#a0601a',
                        family: PICTURE_SERIF,
                      }),
                    ]
                  : []),
              ]
            : [
                text(resultText(0, 0), x, y + 68, 29, {
                  weight: 700,
                  fill: '#a5362d',
                  family: PICTURE_SERIF,
                }),
              ]),
          ...(k < rows - 1
            ? [
                line(x0, y + rowH - 14, W - x0, y + rowH - 14, {
                  stroke: L.soft,
                  width: 1,
                  opacity: 0.5,
                }),
              ]
            : []),
        ];
      }),
      ...(answer
        ? [
            rect(x0 - 16, legend - 12, W - x0 * 2 + 32, 190, {
              stroke: '#a5362d',
              width: 4,
              radius: 10,
            }),
            ...row(p.recipe, legend + 20),
            text('正確的配方', x0 + p.slots * gap + 34, legend + 88, 31, {
              weight: 700,
              fill: '#a5362d',
              family: PICTURE_SERIF,
            }),
          ]
        : []),
      ...Array.from({ length: p.kinds }, (_, i): Shape[] => {
        const x = x0 + (i + 0.5) * each;
        const y = legend + (answer ? 210 : 0);
        const n = nameOf(d, i);
        return [
          { type: 'group', x: x - 48, y, scale: 0.8, items: bottleShapes(d.theme, i) },
          text(n, x, y + 146, fitSize(n, 25, each - 12), {
            anchor: 'middle',
            fill: L.ink,
            family: PICTURE_SERIF,
          }),
        ];
      }).flat(),
    ]),
  };
}
