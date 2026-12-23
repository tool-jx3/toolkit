import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, wrapEstimated } from '@/core/vector';
import { charm, charmName } from '@/core/vector/charms';
import { HAIR_LABEL } from '@/core/vector/heroine';
import {
  circle,
  createRandom,
  fitSize,
  lightness,
  line,
  linear,
  mix,
  polygon,
  rect,
  text,
} from '@/core/vector/kit';
import { figure } from './figure';
import { type OutfitDoc, PALETTES } from './model';
import {
  BACK_LABEL,
  BOTTOM_LABEL,
  COLLAR_LABEL,
  COLOR_LABEL,
  GLOVE_LABEL,
  HEAD_LABEL,
  LEG_LABEL,
  SLEEVE_LABEL,
  TOP_LABEL,
} from './strings';

export const ROUND_FONT = 'Huninn';
const ROUND = `"${ROUND_FONT}", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;

/** 透明的一面 */
export function sidePicture(d: OutfitDoc, rear: boolean): Picture {
  return {
    width: 700,
    height: 1160,
    items: [{ type: 'group', x: 350, y: 630, items: figure(d, rear) }],
  };
}
/** 款式的清單（設定圖與文字用） */
export const parts = (d: OutfitDoc): [string, string][] => [
  ['髮型', HAIR_LABEL[d.hair]],
  ['頭飾', HEAD_LABEL[d.head]],
  ['領子', COLLAR_LABEL[d.collar]],
  ['袖子', SLEEVE_LABEL[d.sleeve]],
  ['上身', TOP_LABEL[d.top]],
  ['下身', BOTTOM_LABEL[d.bottom]],
  ['腿', LEG_LABEL[d.legs]],
  ['手套', GLOVE_LABEL[d.gloves]],
  ['背後', BACK_LABEL[d.back]],
  ['象徵', charmName(d.charm)],
];

export function sheetPicture(d: OutfitDoc): Picture {
  const [W, H] = [1800, 1240];
  const ink = '#3b2c48';
  const soft = '#8b7b9a';
  const tint = mix(d.main, '#30103c', lightness(d.main) > 0.6 ? 0.42 : 0.12);
  const X = 1230;
  const wide = W - X - 60;
  const r = createRandom('outfit-sheet');
  const grid: Shape[] = [];
  for (let x = 40; x < X; x += 40)
    grid.push(line(x, 0, x, H, { stroke: d.main, width: 1, opacity: 0.09 }));
  for (let y = 40; y < H; y += 40)
    grid.push(line(0, y, X - 40, y, { stroke: d.main, width: 1, opacity: 0.09 }));
  const list = parts(d);
  const notes = d.notes.filter((n) => n.trim());
  const colors = (['main', 'sub', 'base', 'trim', 'hairColor'] as const).map(
    (k) => [COLOR_LABEL[k], d[k]] as const,
  );
  const head = (t: string, y: number): Shape[] => [
    charm(d.charm, X + 13, y, 26, { fill: d.sub }),
    text(t, X + 38, y, 28, { fill: tint, weight: 700, family: ROUND }),
    line(X + 50 + estimateTextWidth(t, 28), y, W - 60, y, {
      stroke: d.main,
      width: 3,
      dash: [2, 10],
      cap: 'round',
      opacity: 0.6,
    }),
  ];
  let y = 610 + (d.codes ? 34 : 0);
  const written: Shape[] = [];
  notes.forEach((n, i) => {
    const lines = wrapEstimated(n.trim(), 25, wide - 44).slice(0, 3);
    if (y + lines.length * 34 > H - 40) return;
    written.push(
      circle(X + 13, y, 13, { fill: d.sub }),
      text(String(i + 1), X + 13, y + 1, 17, {
        anchor: 'middle',
        weight: 700,
        fill: lightness(d.sub) > 0.66 ? ink : '#ffffff',
      }),
      ...lines.map((l, j) => text(l, X + 40, y + j * 34, 25, { fill: ink })),
    );
    y += lines.length * 34 + 16;
  });
  return {
    width: W,
    height: H,
    background: '#fffcfd',
    items: [
      ...grid,
      ...Array.from({ length: 9 }, () =>
        charm(
          d.charm,
          r.range(20, X - 60),
          r.range(20, H - 20),
          r.range(40, 120),
          { fill: d.main, opacity: 0.08 },
          r.range(-30, 30),
        ),
      ),
      ...[310, 890].map((x) =>
        circle(x, 560, 268, { fill: x < 500 ? d.main : d.sub, opacity: 0.12 }),
      ),
      { type: 'group', x: 310, y: 676, scale: 1.04, items: figure(d, false) },
      { type: 'group', x: 890, y: 676, scale: 1.04, items: figure(d, true) },
      ...(
        [
          ['正面', 36],
          ['背面', 616],
        ] as const
      ).flatMap(([t, x]) => [
        rect(x, 34, 96, 44, { fill: d.main, radius: 22 }),
        text(t, x + 48, 57, 24, {
          anchor: 'middle',
          weight: 700,
          family: ROUND,
          fill: lightness(d.main) > 0.7 ? ink : '#ffffff',
        }),
      ]),
      rect(X - 40, 0, 10, H, { fill: d.main }),
      charm(d.charm, W - 170, H - 170, 380, { fill: d.main, opacity: 0.09 }, 12),
      text(d.title.trim() || '？？？', X, 88, fitSize(d.title.trim(), 56, wide), {
        fill: tint,
        weight: 700,
        family: ROUND,
      }),
      text(d.name.trim(), X + 2, 144, 27, { fill: soft }),
      ...head('款式', 206),
      ...list.flatMap(([k, v], i): Shape[] => {
        const x = X + (i % 2) * (wide / 2);
        const yy = 254 + Math.floor(i / 2) * 40;
        return [
          text(k, x, yy, 22, { fill: soft }),
          text(v, x + 58, yy, fitSize(v, 24, wide / 2 - 66), { fill: ink, weight: 600 }),
        ];
      }),
      ...head('色票', 474),
      ...colors.flatMap(([k, c], i): Shape[] => {
        const cw = (wide + 14) / colors.length;
        const x = X + i * cw;
        return [
          rect(x, 504, cw - 14, 44, { fill: c, stroke: '#00000022', width: 2, radius: 12 }),
          text(k, x + (cw - 14) / 2, 568, 20, { anchor: 'middle', fill: soft }),
          ...(d.codes
            ? [
                text(c.toUpperCase(), x + (cw - 14) / 2, 592, 17, {
                  anchor: 'middle',
                  fill: soft,
                  family: 'Consolas, Menlo, monospace',
                }),
              ]
            : []),
        ];
      }),
      ...(notes.length ? head('備註', 590 + (d.codes ? 44 : 20)) : []),
      ...written.map((s): Shape => ({ type: 'group', y: d.codes ? 40 : 46, items: [s] })),
    ],
  };
}

/** 同一套衣服、五種配色 */
export function teamPicture(d: OutfitDoc): Picture {
  const team = PALETTES.slice(0, 5);
  const cell = 400;
  const [W, H] = [cell * team.length, 1000];
  const items: Shape[] = [];
  team.forEach(([, c], i) => {
    const x = i * cell;
    const slant = 40;
    const left = i ? slant : 0;
    const right = i === team.length - 1 ? 0 : slant;
    const clip = polygon([
      [x + left, 0],
      [x + cell + right, 0],
      [x + cell - right, H],
      [x - left, H],
    ]);
    items.push(
      {
        type: 'group',
        clip,
        items: [
          rect(x - 60, 0, cell + 120, H, {
            fill: linear(
              0,
              0,
              0,
              H,
              [0, mix(c.main, '#ffffff', 0.78)],
              [1, mix(c.main, '#ffffff', 0.4)],
            ),
          }),
          charm(d.charm, x + cell / 2, 430, 420, { fill: '#ffffff', opacity: 0.55 }),
        ],
      },
      ...(i ? [line(x + slant, 0, x - slant, H, { stroke: '#ffffff', width: 10 })] : []),
    );
  });
  team.forEach(([, c], i) => {
    items.push({
      type: 'group',
      x: i * cell + cell / 2,
      y: 545,
      scale: 0.82,
      items: figure({ ...d, ...c }, false),
    });
  });
  return { width: W, height: H, background: '#ffffff', items };
}
