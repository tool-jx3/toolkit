/** 展示架：把收進來的每一杯拍成透明的圖，照同樣的比例尺排在架子上。 */
import { fontFamilyCss } from '@/core/fonts';
import { PICTURE_FONT, type Picture, type Shape } from '@/core/vector';
import { alpha, fitSize, line, linear, mix, radial, rect, text } from '@/core/vector/kit';
import type { Cupful, ParfaitDoc, ShelfStyle } from './model';

/** 一張透明的照片：杯底在哪裡、一公分幾 px */
export interface Portrait {
  image: HTMLCanvasElement;
  footX: number;
  footY: number;
  cm: number;
}
const COL = 420;
const CM = 26;
const SIDE = 70;
const LOOK: Record<
  ShelfStyle,
  {
    wall: readonly [string, string];
    plank: string;
    edge: string;
    ink: string;
    tag: string;
    thick: number;
  }
> = {
  glass: {
    wall: ['#2b3444', '#10141d'],
    plank: 'rgba(190,220,255,.2)',
    edge: 'rgba(225,240,255,.85)',
    ink: '#f2f5fb',
    tag: 'rgba(12,16,26,.6)',
    thick: 16,
  },
  wood: {
    wall: ['#f0e2cb', '#cdb08a'],
    plank: '#8a5a34',
    edge: '#b98255',
    ink: '#3b2718',
    tag: '#fff9ec',
    thick: 34,
  },
  white: {
    wall: ['#ffffff', '#e9ecee'],
    plank: '#ffffff',
    edge: '#d5dade',
    ink: '#33383d',
    tag: '#ffffff',
    thick: 28,
  },
};
export function shelfPicture(
  d: Pick<
    ParfaitDoc,
    'shelf' | 'shelfStyle' | 'shelfColumns' | 'shelfTitle' | 'shelfNames' | 'hand'
  >,
  portrait: (c: Cupful) => Portrait | null,
): Picture {
  const k = LOOK[d.shelfStyle];
  const cols = Math.max(1, Math.min(d.shelfColumns, Math.max(1, d.shelf.length)));
  const rows = Math.max(1, Math.ceil(d.shelf.length / cols));
  const written = `${fontFamilyCss(d.hand.family)}, ${PICTURE_FONT}`;
  const title = d.shelfTitle.trim();
  /* 每一排照最高的那一杯決定高度 */
  const tall = Array.from({ length: rows }, (_, i) => {
    const list = d.shelf.slice(i * cols, i * cols + cols).map((c) => portrait(c));
    const high = Math.max(300, ...list.map((p) => (p ? (p.footY / p.cm) * CM : 0)));
    return high + 40 + k.thick + (d.shelfNames ? 62 : 24);
  });
  const W = cols * COL + SIDE * 2;
  const head = title ? 150 : 60;
  const H = head + tall.reduce((a, b) => a + b, 0) + 50;
  const items: Shape[] = [
    rect(0, 0, W, H, { fill: linear(0, 0, 0, H, [0, k.wall[0]], [1, k.wall[1]]) }),
  ];
  if (title)
    items.push(
      text(title, W / 2, 86, fitSize(title, 58, W - 160), {
        fill: k.ink,
        anchor: 'middle',
        family: written,
        weight: d.hand.weight,
      }),
    );
  let y = head;
  for (let i = 0; i < rows; i++) {
    const row = d.shelf.slice(i * cols, i * cols + cols);
    const base = y + (tall[i] as number) - k.thick - (d.shelfNames ? 62 : 24);
    if (d.shelfStyle === 'glass')
      for (let c = 0; c < cols; c++) {
        const x = SIDE + (c + 0.5) * COL;
        items.push(
          rect(x - COL / 2, y, COL, base - y, {
            fill: radial(
              x,
              y + 10,
              COL * 0.95,
              [0, 'rgba(255,244,220,.2)'],
              [1, 'rgba(255,244,220,0)'],
            ),
          }),
        );
      }
    /* 層板：上面一條亮邊，下面的影子 */
    const [x0, w] = [SIDE * 0.45, W - SIDE * 0.9];
    items.push(
      rect(x0, base + k.thick, w, 34, {
        fill: linear(
          0,
          base + k.thick,
          0,
          base + k.thick + 34,
          [0, d.shelfStyle === 'glass' ? 'rgba(0,0,0,.28)' : 'rgba(60,40,20,.22)'],
          [1, 'rgba(0,0,0,0)'],
        ),
      }),
    );
    items.push(
      rect(x0, base - 9, w, k.thick + 9, {
        fill: k.plank,
        radius: d.shelfStyle === 'glass' ? 2 : 4,
      }),
    );
    if (d.shelfStyle === 'wood')
      for (const [t, o] of [
        [0.3, 0.16],
        [0.62, 0.12],
        [0.84, 0.16],
      ] as const)
        items.push(
          line(x0 + 6, base + k.thick * t, x0 + w - 6, base + k.thick * t, {
            stroke: alpha('#3a2010', o),
            width: 2,
          }),
        );
    items.push(
      line(
        x0,
        base + (d.shelfStyle === 'glass' ? k.thick : -8),
        x0 + w,
        base + (d.shelfStyle === 'glass' ? k.thick : -8),
        { stroke: k.edge, width: d.shelfStyle === 'glass' ? 2.5 : 3 },
      ),
    );
    /* 最後一排沒放滿時置中 */
    const shift = ((cols - row.length) * COL) / 2;
    row.forEach((cup, c) => {
      const p = portrait(cup);
      const x = SIDE + shift + (c + 0.5) * COL;
      if (p) {
        const s = CM / p.cm;
        const [pw, ph] = [p.image.width * s, p.image.height * s];
        items.push({
          type: 'image',
          source: p.image,
          x: x - p.footX * s,
          y: base - 2 - p.footY * s,
          w: pw,
          h: ph,
        });
      }
      if (d.shelfNames) {
        const name = cup.name.trim() || '還沒有名字';
        const size = fitSize(name, 27, COL - 90, 14);
        const wide = Math.min(COL - 40, [...name].length * size + 34);
        const ty = base + k.thick + 34;
        items.push(
          rect(x - wide / 2, ty - 21, wide, 42, {
            fill: k.tag,
            radius: 6,
            stroke: alpha(mix(k.ink.slice(0, 7), '#888888', 0.4), 0.35),
            width: 1,
          }),
        );
        items.push(
          text(name, x, ty + 1, size, {
            fill: k.ink,
            anchor: 'middle',
            family: written,
            weight: d.hand.weight,
          }),
        );
      }
    });
    y += tall[i] as number;
  }
  return { width: W, height: Math.round(H), items };
}
