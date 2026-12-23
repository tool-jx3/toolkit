import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, PICTURE_SERIF, wrapEstimated } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  type Pt,
  path,
  polygon,
  radial,
  rect,
  smooth,
  star,
  text,
  vertical,
} from '@/core/vector/kit';
import {
  fingerprint,
  handprint,
  paperSheet,
  signature,
  squareSeal,
  verticalBlock,
} from '@/core/vector/paper';
import type { CertDoc } from './model';
import { signList } from './strings';

const LATIN = '"IM Fell English SC", "Times New Roman", Georgia, serif';
const PAD = 40;
const mid = { anchor: 'middle' } as const;
const serif = { family: PICTURE_SERIF } as const;

/** 花邊的一段：繞著長方形走一圈的波浪（扭索紋） */
function guilloche(
  x: number,
  y: number,
  w: number,
  h: number,
  amp: number,
  waves: number,
  phase: number,
): string {
  const pts: Pt[] = [];
  const len = (w + h) * 2;
  const n = Math.round(len / 9);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * len;
    const s = Math.sin((i / n) * Math.PI * 2 * waves + phase) * amp;
    if (t < w) pts.push([x + t, y + s]);
    else if (t < w + h) pts.push([x + w - s, y + t - w]);
    else if (t < w * 2 + h) pts.push([x + w - (t - w - h), y + h - s]);
    else pts.push([x + s, y + h - (t - w * 2 - h)]);
  }
  return smooth(pts, true);
}
/** 角花 */
function corners(w: number, h: number, m: number, s: number, color: string): Shape[] {
  const one: Shape[] = [
    path('M0 0V62C6 34 34 6 62 0Z', { fill: color, opacity: 0.9 }),
    path('M12 74C12 40 40 12 74 12M24 60C26 40 40 26 60 24', {
      stroke: color,
      width: 4,
      cap: 'round',
    }),
    circle(80, 12, 5, { fill: color }),
    circle(12, 80, 5, { fill: color }),
    circle(33, 33, 6, { fill: color }),
  ];
  return [0, 90, 180, 270].map(
    (rotate): Shape => ({
      type: 'group',
      x: rotate === 0 || rotate === 270 ? m : w - m,
      y: rotate < 180 ? m : h - m,
      rotate,
      scale: s,
      items: one,
    }),
  );
}
function rosette(x: number, y: number, r: number, color: string, d: CertDoc): Shape[] {
  const dark = mix(color, '#000000', 0.35);
  const lite = mix(color, '#ffffff', 0.45);
  return [
    path(
      `M${x - r * 0.5} ${y + r * 0.5}L${x - r * 0.95} ${y + r * 2.1}L${x - r * 0.5} ${y + r * 1.8}L${x - r * 0.15} ${y + r * 2.1}L${x} ${y + r * 0.7}Z`,
      { fill: '#7a1f24' },
    ),
    path(
      `M${x + r * 0.5} ${y + r * 0.5}L${x + r * 0.95} ${y + r * 2.1}L${x + r * 0.5} ${y + r * 1.8}L${x + r * 0.15} ${y + r * 2.1}L${x} ${y + r * 0.7}Z`,
      { fill: '#8f262c' },
    ),
    path(polygon(star(x, y, r * 1.12, 28, 0.88)), {
      fill: radial(x - r * 0.3, y - r * 0.3, r * 1.5, [0, lite], [0.6, color], [1, dark]),
    }),
    circle(x, y, r * 0.78, { stroke: dark, width: 3 }),
    circle(x, y, r * 0.7, { fill: radial(x - r * 0.2, y - r * 0.2, r, [0, lite], [1, color]) }),
    emblem(d.emblem ?? 'star5', x, y - (d.seal.trim() ? r * 0.12 : 0), r * 0.82, { fill: dark }),
    ...(d.seal.trim()
      ? [
          text(d.seal.trim(), x, y + r * 0.47, fitSize(d.seal.trim(), r * 0.2, r * 1.05), {
            ...mid,
            weight: 700,
            fill: dark,
            ...serif,
          }),
        ]
      : []),
  ];
}
/** 字太多時縮到放得下：回傳字級與每一行 */
function fitLines(
  body: string,
  width: number,
  height: number,
  max: number,
  lead = 1.7,
): { size: number; lines: string[] } {
  for (let size = max; ; size -= 1) {
    const lines = wrapEstimated(body.trim(), size, width);
    if (lines.length * size * lead <= height || size <= 14) return { size, lines };
  }
}
function award(d: CertDoc, w: number, h: number): Shape[] {
  const c = d.accent;
  const gold = '#b98a2e';
  const { size, lines } = fitLines(d.body, w - 360, h * 0.34, 42);
  const top = h * 0.42;
  const signs = signList(d.signs);
  return [
    rect(44, 44, w - 88, h - 88, { stroke: gold, width: 12 }),
    rect(62, 62, w - 124, h - 124, { stroke: c, width: 3 }),
    path(guilloche(84, 84, w - 168, h - 168, 9, 62, 0), { stroke: gold, width: 2 }),
    path(guilloche(84, 84, w - 168, h - 168, 9, 62, Math.PI), { stroke: gold, width: 2 }),
    rect(106, 106, w - 212, h - 212, { stroke: gold, width: 2 }),
    ...corners(w, h, 74, 1.15, gold),
    ...(d.emblem
      ? [
          emblem(d.emblem, w / 2, h * 0.56, h * 0.42, { fill: mix(d.paper, gold, 0.22) }),
          emblem(d.emblem, w / 2, 156, 74, { fill: gold }),
        ]
      : []),
    text(
      [...d.title.trim()].join('　'),
      w / 2,
      256,
      fitSize([...d.title.trim()].join('　'), 104, w - 420),
      { ...mid, ...serif, weight: 700, fill: c },
    ),
    text(d.number.trim(), w - 150, 176, 22, { anchor: 'end', ...serif, fill: d.ink }),
    text(d.to.trim(), 190, top, fitSize(d.to.trim(), 58, w - 420), {
      ...serif,
      weight: 700,
      fill: d.ink,
    }),
    ...lines.map((l, i) =>
      text(l, 250, top + 74 + (i + 0.5) * size * 1.7, size, { ...serif, fill: d.ink }),
    ),
    ...(d.seal.trim() ? squareSeal(d.seal, w * 0.72, h * 0.73, 170, c, -2) : []),
    text(d.issuer.trim(), w * 0.5, h - 246, fitSize(d.issuer.trim(), 38, w * 0.4), {
      ...serif,
      weight: 700,
      fill: d.ink,
    }),
    ...signs.flatMap((s, i): Shape[] => [
      text(s.role, w * 0.5, h - 196 + i * 40, 30, { ...serif, fill: d.ink }),
      ...signature(s.name, w * 0.5 + 190, h - 198 + i * 40, 46, d.ink),
    ]),
    text(
      [...d.date.trim()].join(' '),
      w / 2,
      h - 134,
      fitSize([...d.date.trim()].join(' '), 32, w - 420),
      { ...mid, ...serif, fill: d.ink },
    ),
  ];
}
function diploma(d: CertDoc, w: number, h: number): Shape[] {
  const c = d.accent;
  const line2 = mix(d.ink, d.paper, 0.25);
  const top = 250;
  const room = h - top - 170;
  const titleSize = Math.min(118, (room * 0.86) / Math.max(1, [...d.title.trim()].length) / 1.2);
  const signs = signList(d.signs);
  const least = 128 + signs.length * 92 + 150;
  const right = w - 150 - titleSize - 116;
  let size = 60;
  let block = verticalBlock(d.body.trim(), right, top + 60, room - 60, size, { fill: d.ink });
  while (block.width > right - least && size > 16) {
    size -= 2;
    block = verticalBlock(d.body.trim(), right, top + 60, room - 60, size, { fill: d.ink });
  }
  const left = Math.max(least, right - block.width - 20);
  const cell = (t: string, x: number, y: number, s: number, weight = 400, bottom = h - 170) => {
    const n = [...t.trim()].length || 1;
    const k = Math.min(s, (bottom - y) / n / 1.14);
    return vertical(t.trim(), x, y + k / 2, k, { ...serif, weight, fill: d.ink });
  };
  return [
    rect(46, 46, w - 92, h - 92, { stroke: line2, width: 7 }),
    rect(62, 62, w - 124, h - 124, { stroke: line2, width: 2 }),
    ...corners(w, h, 74, 0.9, line2),
    ...(d.emblem
      ? [
          emblem(d.emblem, w / 2, 158, 120, { fill: c }),
          emblem(d.emblem, w / 2, h * 0.56, h * 0.4, { fill: mix(d.paper, d.ink, 0.06) }),
        ]
      : []),
    ...cell(d.title, w - 130 - titleSize / 2, top, titleSize, 700),
    ...cell(d.to, w - 150 - titleSize - 60, top, 56, 700),
    ...block.items,
    ...cell(d.date, left - 60, top + 60, 34),
    ...cell(d.issuer, left - 130, top + 60, 44, 700, h - 420),
    ...signs.flatMap((s, i): Shape[] => {
      const x = left - 212 - i * 88;
      const n = [...s.name].length || 1;
      return [
        ...cell(s.role, x, top + 200, 34),
        ...vertical(s.name, x, h - 200 - (n - 1) * 60, 54, {
          family: `"LXGW WenKai TC", ${PICTURE_SERIF}`,
          fill: d.ink,
          pitch: 60,
        }),
      ];
    }),
    ...(d.seal.trim() ? squareSeal(d.seal, left - 118, h - 330, 170, c, 1.5) : []),
    ...(d.number.trim()
      ? vertical(d.number.trim(), 96, top - 110, 21, { ...serif, fill: d.ink })
      : []),
  ];
}
function western(d: CertDoc, w: number, h: number): Shape[] {
  const c = d.accent;
  const pale = mix(d.paper, c, 0.42);
  const signs = signList(d.signs);
  const { size, lines } = fitLines(
    signs.length === 1 ? d.body : `${d.body.trim()}\n${d.date.trim()}`,
    w - 420,
    h * 0.165,
    34,
    1.55,
  );
  const by = h - 190;
  const spots = signs.length === 1 ? [w * 0.27] : [w * 0.24, w * 0.76, w * 0.24, w * 0.76];
  return [
    ...[0, 1, 2, 3, 4, 5].map((i) =>
      path(guilloche(74, 74, w - 148, h - 148, 24, 44, (i * Math.PI) / 3), {
        stroke: i % 2 ? pale : c,
        width: 1.6,
        opacity: 0.8,
      }),
    ),
    rect(42, 42, w - 84, h - 84, { stroke: c, width: 5 }),
    rect(108, 108, w - 216, h - 216, { stroke: c, width: 3 }),
    ...corners(w, h, 112, 0.85, c),
    ...(d.emblem
      ? [emblem(d.emblem, w / 2, h * 0.54, h * 0.46, { fill: mix(d.paper, c, 0.1) })]
      : []),
    text(d.issuer.trim(), w / 2, 170, fitSize(d.issuer.trim(), 34, w - 460), {
      ...mid,
      family: LATIN,
      fill: d.ink,
    }),
    text(d.title.trim(), w / 2, 262, fitSize(d.title.trim(), 78, w - 360), {
      ...mid,
      family: LATIN,
      weight: 700,
      fill: c,
    }),
    path(`M${w / 2 - 220} 328H${w / 2 - 26}M${w / 2 + 26} 328H${w / 2 + 220}`, {
      stroke: c,
      width: 2,
    }),
    emblem('lozenge', w / 2, 328, 22, { fill: c }),
    text('This is to certify that', w / 2, 376, 27, { ...mid, family: LATIN, fill: d.ink }),
    text(d.to.trim(), w / 2, 452, fitSize(d.to.trim(), 74, w - 460), {
      ...mid,
      family: `"LXGW WenKai TC", ${LATIN}`,
      fill: d.ink,
    }),
    line(w * 0.25, 500, w * 0.75, 500, { stroke: d.ink, width: 1.5 }),
    ...lines.map((l, i) =>
      text(l, w / 2, 546 + (i + 0.5) * size * 1.55, size, { ...mid, family: LATIN, fill: d.ink }),
    ),
    ...signs.slice(0, 2).flatMap((s, i): Shape[] => {
      const x = spots[i]!;
      return [
        ...signature(s.name, x, by - 34, 48, d.ink),
        line(x - 160, by, x + 160, by, { stroke: d.ink, width: 1.6 }),
        text(s.role, x, by + 26, 23, { ...mid, family: LATIN, fill: d.ink }),
      ];
    }),
    ...rosette(w / 2, by - 40, 78, c, d),
    ...(signs.length === 1
      ? [text(d.date.trim(), w * 0.74, by - 18, 27, { ...mid, family: LATIN, fill: d.ink })]
      : []),
    text(d.number.trim(), w - 214, 136, 19, { anchor: 'end', family: LATIN, fill: d.ink }),
  ];
}
function contract(d: CertDoc, w: number, h: number): Shape[] {
  const signs = signList(d.signs);
  const title = d.title.trim();
  const ts = Math.min(80, (h * 0.5) / Math.max(1, [...title].length) / 1.2);
  const right = w - 110 - ts - 60;
  const low = h - 470;
  let size = 48;
  const text1 = [d.to.trim(), d.body.trim()].filter(Boolean).join('\n');
  const make = () =>
    verticalBlock(text1, right, 120, h - 240, size, {
      fill: d.ink,
      gap: size * 1.62,
      family: `"LXGW WenKai TC", ${PICTURE_SERIF}`,
    });
  const least = 110 + (signs.length + 1) * 92 + 40;
  let block = make();
  while (block.width > right - least && size > 15) {
    size -= 1;
    block = make();
  }
  const left = Math.max(least, right - block.width - 40);
  const lines = Math.floor((right - left + 30) / (size * 1.62)) + 1;
  return [
    ...Array.from({ length: lines }, (_, i) =>
      line(
        right + size * 0.32 - i * size * 1.62,
        104,
        right + size * 0.32 - i * size * 1.62,
        h - 104,
        { stroke: d.accent, width: 1.4, opacity: 0.35 },
      ),
    ),
    rect(74, 96, w - 148, h - 192, { stroke: d.accent, width: 3, opacity: 0.5 }),
    ...vertical(title, w - 104 - ts / 2, 130 + ts / 2, ts, { ...serif, weight: 700, fill: d.ink }),
    ...(d.number.trim()
      ? vertical(d.number.trim(), w - 104 - ts / 2, h * 0.68, 24, { ...serif, fill: d.ink })
      : []),
    ...block.items,
    ...vertical(
      d.date.trim(),
      left - 44,
      150,
      Math.min(36, (h - 300) / Math.max(1, [...d.date.trim()].length) / 1.15),
      { ...serif, fill: d.ink },
    ),
    ...(d.issuer.trim()
      ? vertical(d.issuer.trim(), left - 44, h - 130 - [...d.issuer.trim()].length * 25, 22, {
          ...serif,
          fill: d.ink,
        })
      : []),
    ...signs.flatMap((s, i): Shape[] => {
      const x = left - 136 - i * 92;
      const n = [...s.name].length || 1;
      return [
        ...vertical(s.role, x, h * 0.4, 30, { ...serif, fill: d.ink }),
        ...vertical(s.name, x, low + 24, Math.min(52, 230 / n), {
          family: `"LXGW WenKai TC", ${PICTURE_SERIF}`,
          fill: d.ink,
          pitch: Math.min(58, 250 / n),
        }),
        ...(d.print ? fingerprint(x + 6, h - 170, 92, d.accent, `${d.seed}-${i}`) : []),
      ];
    }),
    ...(d.seal.trim() ? squareSeal(d.seal, left - 60, h * 0.62, 104, d.accent, -4) : []),
  ];
}
function demon(d: CertDoc, w: number, h: number): Shape[] {
  const r = createRandom(`demon-${d.seed}`);
  const c = d.accent;
  const { size, lines } = fitLines(d.body, w - 270, h * 0.37, 44, 1.75);
  const [cx, cy, cr] = [w / 2, h * 0.5, w * 0.4];
  const faint = mix(d.paper, c, 0.3);
  const signs = signList(d.signs);
  const tip = star(cx, cy, cr * 0.93, 5, undefined, 90);
  const by = h - 270;
  return [
    circle(cx, cy, cr, { stroke: faint, width: 5 }),
    circle(cx, cy, cr * 0.93, { stroke: faint, width: 2.4 }),
    path(polygon([0, 2, 4, 1, 3].map((i) => tip[i]!)), { stroke: faint, width: 4 }),
    ...tip.map(([x, y]) =>
      circle(x, y, 26, { fill: mix(d.paper, c, 0.12), stroke: faint, width: 3 }),
    ),
    ...(d.emblem ? [emblem(d.emblem, w / 2, 140, 118, { fill: c })] : []),
    text(d.title.trim(), w / 2, 256, fitSize(d.title.trim(), 76, w - 220), {
      ...mid,
      ...serif,
      weight: 700,
      fill: d.ink,
    }),
    text(d.number.trim(), w / 2, 324, 26, { ...mid, ...serif, fill: c }),
    path(`M${w * 0.2} 356Q${w * 0.35} 344 ${w / 2} 356T${w * 0.8} 356`, { stroke: c, width: 2.4 }),
    text(d.to.trim(), w / 2, 404, fitSize(d.to.trim(), 48, w - 300), {
      ...mid,
      family: `"LXGW WenKai TC", ${PICTURE_SERIF}`,
      fill: d.ink,
    }),
    ...lines.map((l, i) =>
      text(l, 135, 456 + (i + 0.5) * size * 1.75, size, { ...serif, fill: d.ink }),
    ),
    text(d.date.trim(), 135, by - 60, 28, { ...serif, fill: d.ink }),
    text(d.issuer.trim(), 135, by - 18, fitSize(d.issuer.trim(), 25, w * 0.55), {
      ...serif,
      fill: d.ink,
    }),
    ...signs.slice(0, 2).flatMap((s, i): Shape[] => {
      const x = 330 + i * 300;
      const y = h - 160;
      const ww = estimateTextWidth(s.name, 74);
      return [
        text(s.role, x - 195, y + 6, 24, { ...serif, fill: d.ink }),
        line(x - 130, y + 42, x + 150, y + 42, { stroke: d.ink, width: 1.8 }),
        ...signature(s.name, x + 8, y - 4, 74, c, `${d.seed}${i}`),
        /* 還沒乾的血 */
        ...Array.from({ length: 5 }, (_, k): Shape => {
          const dx = x - ww / 2 + ww * r.next();
          const len = r.range(18, 74);
          return path(
            `M${dx - 2.6} ${y + 14}L${dx + 2.6} ${y + 14}L${dx + 2} ${y + 14 + len}A${3.6 + (k % 2)} ${4.6} 0 1 1 ${dx - 2} ${y + 14 + len}Z`,
            { fill: c, opacity: 0.9 },
          );
        }),
      ];
    }),
    ...(d.print ? handprint(w - 230, h - 250, 178, c, d.seed, { rotate: 14 }) : []),
    ...(d.seal.trim() ? squareSeal(d.seal, w - 210, 170, 104, c, 6) : []),
  ];
}
export const LAND = {
  award: true,
  western: true,
  diploma: false,
  contract: false,
  demon: false,
} as const;
export function certPicture(d: CertDoc): Picture {
  const [w, h] = LAND[d.style] ? [1480, 1040] : [1040, 1480];
  const draw = { award, diploma, western, contract, demon }[d.style];
  const c = draw(d, w, h);
  return {
    width: w + PAD * 2,
    height: h + PAD * 2,
    items: [
      ...[5, 4, 3, 2, 1].map((i) =>
        rect(PAD - i * 2, PAD + 6 - i, w + i * 4, h + i * 4, {
          fill: '#000000',
          opacity: 0.035,
          radius: 8,
        }),
      ),
      {
        type: 'group',
        x: PAD,
        y: PAD,
        items: paperSheet(
          w,
          h,
          {
            color: d.paper,
            wear: d.wear,
            seed: d.seed,
            folds: d.folds,
            burnt: d.style === 'demon',
          },
          [
            ...(d.style === 'western'
              ? [rect(0, 0, w, h, { fill: linear(0, 0, w, h, [0, '#ffffff50'], [1, '#ffffff00']) })]
              : []),
            ...c,
          ],
        ),
      },
    ],
  };
}
