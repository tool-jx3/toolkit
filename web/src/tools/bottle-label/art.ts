import { PICTURE_SERIF, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  arcText,
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  type Pt,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  text,
  vertical,
} from '@/core/vector/kit';
import type { Bottle, LabelDoc, Style } from './model';

export const HAND_FONT = 'LXGW WenKai TC';
const HAND = `"${HAND_FONT}", "Noto Serif TC", "Noto Serif CJK TC", serif`;
/** 標籤的大小（只看標籤時的原始尺寸） */
export const LABEL_SIZE: Record<Style, readonly [number, number]> = {
  pharmacy: [640, 700],
  potion: [640, 720],
  wine: [640, 820],
  poison: [640, 640],
  tin: [900, 620],
};
const S = PICTURE_SERIF;
const mid = 'middle' as const;
const rows = (d: LabelDoc, size: number, width: number): string[] =>
  d.body
    .split('\n')
    .filter((t) => t.trim())
    .flatMap((t) => wrapEstimated(t.trim(), size, width));

function pharmacy(d: LabelDoc, w: number, h: number): Shape[] {
  const { ink, accent } = d;
  const list = rows(d, 27, w - 130);
  return [
    rect(18, 18, w - 36, h - 36, { stroke: ink, width: 5 }),
    rect(29, 29, w - 58, h - 58, { stroke: ink, width: 1.5 }),
    text(d.maker.trim(), w / 2, 66, fitSize(d.maker.trim(), 27, w - 100), {
      anchor: mid,
      family: S,
      weight: 700,
      fill: ink,
    }),
    line(29, 98, w - 29, 98, { stroke: ink, width: 2 }),
    path(`M${w / 2 - 12} 118h24v24h24v24h-24v24h-24v-24h-24v-24h24Z`, { fill: accent }),
    text('內服', 66, 154, 32, { family: S, weight: 900, fill: accent }),
    text(d.number.trim(), w - 58, 154, fitSize(d.number.trim(), 28, 170), {
      anchor: 'end',
      family: S,
      weight: 600,
      fill: ink,
    }),
    text(d.name.trim(), w / 2, 248, fitSize(d.name.trim(), 82, w - 110), {
      anchor: mid,
      family: S,
      weight: 900,
      fill: ink,
    }),
    text(d.sub.trim(), w / 2, 326, fitSize(d.sub.trim(), 34, w - 150), {
      anchor: mid,
      family: S,
      weight: 600,
      fill: ink,
    }),
    line(110, 354, w - 110, 354, { stroke: ink, width: 1.6, dash: [3, 5] }),
    ...list
      .slice(0, 6)
      .map((t, i) => text(t, w / 2, 396 + i * 43, 27, { anchor: mid, family: S, fill: ink })),
    line(29, h - 84, w - 29, h - 84, { stroke: ink, width: 2 }),
    text(d.footer.trim(), w / 2, h - 56, fitSize(d.footer.trim(), 23, w - 110), {
      anchor: mid,
      family: S,
      fill: ink,
    }),
  ];
}
function potion(d: LabelDoc, w: number, h: number): Shape[] {
  const { ink, accent } = d;
  const list = rows(d, 26, w - 170);
  const swirl = (x: number, y: number, sx: number, sy: number): Shape => ({
    type: 'group',
    x,
    y,
    mirror: sx < 0,
    stretch: sy,
    items: [
      path(
        'M0 86C-4 30 30 -4 88 0M0 60C22 58 26 32 10 28C-4 26 -6 46 8 46M60 0C58 22 32 26 28 10C26 -4 46 -6 46 8',
        { stroke: ink, width: 3.4, cap: 'round' },
      ),
    ],
  });
  return [
    rect(26, 26, w - 52, h - 52, { stroke: ink, width: 2, dash: [2, 7], cap: 'round' }),
    swirl(40, 40, 1, 1),
    swirl(w - 40, 40, -1, 1),
    swirl(40, h - 40, 1, -1),
    swirl(w - 40, h - 40, -1, -1),
    text(d.maker.trim(), w / 2, 76, fitSize(d.maker.trim(), 27, w - 260), {
      anchor: mid,
      family: HAND,
      weight: 700,
      fill: ink,
    }),
    ...(d.emblem
      ? [
          path(
            Array.from({ length: 28 }, (_, i) => {
              const a = (i * Math.PI) / 14;
              const r = i % 2 ? 96 : 108;
              return `M${(w / 2 + Math.cos(a) * 80).toFixed(1)} ${(196 + Math.sin(a) * 80).toFixed(1)}L${(w / 2 + Math.cos(a) * r).toFixed(1)} ${(196 + Math.sin(a) * r).toFixed(1)}`;
            }).join(''),
            { stroke: accent, width: 3, cap: 'round' as const },
          ),
          circle(w / 2, 196, 71, { stroke: ink, width: 3 }),
          emblem(d.emblem, w / 2, 196, 104, { fill: accent, line: d.paper }),
        ]
      : []),
    text(d.name.trim(), w / 2, 366, fitSize(d.name.trim(), 86, w - 120), {
      anchor: mid,
      family: HAND,
      weight: 700,
      fill: ink,
    }),
    path(`M${w / 2 - 130} 428q32 -13 65 0t65 0t65 0t65 0`, {
      stroke: accent,
      width: 4,
      cap: 'round',
    }),
    text(d.sub.trim(), w / 2, 466, fitSize(d.sub.trim(), 33, w - 170), {
      anchor: mid,
      family: HAND,
      weight: 700,
      fill: accent,
    }),
    ...list
      .slice(0, 4)
      .map((t, i) => text(t, w / 2, 514 + i * 37, 26, { anchor: mid, family: HAND, fill: ink })),
    text(
      [d.number.trim(), d.footer.trim()].filter(Boolean).join('・'),
      w / 2,
      h - 52,
      fitSize(`${d.number}・${d.footer}`, 21, w - 260),
      { anchor: mid, family: HAND, fill: ink },
    ),
  ];
}
function wine(d: LabelDoc, w: number, h: number): Shape[] {
  const { ink, accent } = d;
  const list = rows(d, 25, w - 150);
  return [
    rect(20, 20, w - 40, h - 40, { stroke: accent, width: 3 }),
    rect(28, 28, w - 56, h - 56, { stroke: accent, width: 1 }),
    ...(d.emblem ? [emblem(d.emblem, w / 2, 160, 190, { fill: ink, line: d.paper })] : []),
    text(d.maker.trim(), w / 2, 298, fitSize(d.maker.trim(), 36, w - 120), {
      anchor: mid,
      family: S,
      weight: 600,
      fill: accent,
    }),
    line(w / 2 - 170, 330, w / 2 - 22, 330, { stroke: accent, width: 1.6 }),
    line(w / 2 + 22, 330, w / 2 + 170, 330, { stroke: accent, width: 1.6 }),
    path(`M${w / 2} 320L${w / 2 + 10} 330L${w / 2} 340L${w / 2 - 10} 330Z`, { fill: accent }),
    text(d.name.trim(), w / 2, 410, fitSize(d.name.trim(), 84, w - 110), {
      anchor: mid,
      family: S,
      weight: 900,
      fill: ink,
    }),
    text(d.sub.trim(), w / 2, 522, fitSize(d.sub.trim(), 72, w - 200), {
      anchor: mid,
      family: S,
      weight: 400,
      fill: accent,
    }),
    ...list
      .slice(0, 3)
      .map((t, i) => text(t, w / 2, 610 + i * 38, 25, { anchor: mid, family: S, fill: ink })),
    line(60, h - 104, w - 60, h - 104, { stroke: ink, width: 1.4 }),
    text(d.number.trim(), 60, h - 72, fitSize(d.number.trim(), 23, 230), { family: S, fill: ink }),
    text(d.footer.trim(), w - 60, h - 72, fitSize(d.footer.trim(), 23, 270), {
      anchor: 'end',
      family: S,
      fill: ink,
    }),
  ];
}
function poison(d: LabelDoc, w: number, h: number): Shape[] {
  const { ink, accent } = d;
  const list = rows(d, 25, w - 120);
  const stripe = (y: number): Shape => ({
    type: 'group',
    clip: `M0 ${y}H${w}V${y + 34}H0Z`,
    items: [
      rect(0, y, w, 34, { fill: d.paper }),
      path(
        Array.from({ length: 17 }, (_, i) => `M${i * 48 - 60} ${y + 34}l34 -34h24l-34 34Z`).join(
          '',
        ),
        { fill: ink },
      ),
    ],
  });
  const side = d.emblem ? 236 : 70;
  const span = w - side - 50;
  return [
    stripe(0),
    stripe(h - 34),
    rect(0, 52, w, 88, { fill: accent }),
    text(d.maker.trim(), w / 2, 98, fitSize(d.maker.trim(), 64, w - 90), {
      anchor: mid,
      weight: 900,
      fill: d.paper,
    }),
    ...(d.emblem ? [emblem(d.emblem, 140, 284, 200, { fill: ink, line: d.paper })] : []),
    text(d.name.trim(), side + span / 2, 250, fitSize(d.name.trim(), 116, span), {
      anchor: mid,
      family: S,
      weight: 900,
      fill: ink,
    }),
    text(d.sub.trim(), side + span / 2, 350, fitSize(d.sub.trim(), 42, span), {
      anchor: mid,
      weight: 700,
      fill: accent,
    }),
    line(40, 412, w - 40, 412, { stroke: ink, width: 3 }),
    ...list.slice(0, 3).map((t, i) => text(t, w / 2, 446 + i * 37, 25, { anchor: mid, fill: ink })),
    text(
      [d.number.trim(), d.footer.trim()].filter(Boolean).join('　'),
      w / 2,
      h - 62,
      fitSize(`${d.number}　${d.footer}`, 21, w - 90),
      { anchor: mid, fill: ink },
    ),
  ];
}
function tin(d: LabelDoc, w: number, h: number): Shape[] {
  const { ink, accent } = d;
  const list = rows(d, 24, 200);
  const cx = w / 2;
  return [
    path(
      Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI) / 12;
        const at = (q: number) =>
          `${(cx + Math.cos(q) * 700).toFixed(1)} ${(h / 2 + Math.sin(q) * 700).toFixed(1)}`;
        return `M${cx} ${h / 2}L${at(a)}L${at(a + Math.PI / 24)}Z`;
      }).join(''),
      { fill: accent, opacity: 0.25 },
    ),
    rect(0, 0, w, 46, { fill: accent }),
    rect(0, h - 46, w, 46, { fill: accent }),
    line(0, 54, w, 54, { stroke: ink, width: 3 }),
    line(0, h - 54, w, h - 54, { stroke: ink, width: 3 }),
    circle(cx, h / 2 - 34, 176, { fill: d.paper, stroke: ink, width: 6 }),
    circle(cx, h / 2 - 34, 162, { stroke: accent, width: 3 }),
    ...arcText(d.maker.trim(), cx, h / 2 - 34, 134, 25, { fill: ink, weight: 700, family: S }),
    ...(d.emblem ? [emblem(d.emblem, cx, h / 2 - 32, 178, { fill: accent, line: d.paper })] : []),
    path(
      `M150 ${h - 214}H${w - 150}L${w - 108} ${h - 160}L${w - 150} ${h - 106}H150L108 ${h - 160}Z`,
      { fill: ink, stroke: d.paper, width: 5 },
    ),
    text(d.name.trim(), cx, h - 160, fitSize(d.name.trim(), 78, w - 350), {
      anchor: mid,
      family: S,
      weight: 900,
      fill: d.paper,
    }),
    ...vertical(d.sub.trim(), 108, 92, fitSize(d.sub.trim(), 42, 280), {
      fill: ink,
      weight: 900,
      family: S,
    }),
    ...list
      .slice(0, 5)
      .map((t, i) =>
        text(t, w - 40, 104 + i * 36, 24, { anchor: 'end', family: S, weight: 600, fill: ink }),
      ),
    text(d.number.trim(), w - 40, 318, fitSize(d.number.trim(), 27, 170), {
      anchor: 'end',
      family: S,
      weight: 900,
      fill: accent,
    }),
    text(d.footer.trim(), cx, h - 22, fitSize(d.footer.trim(), 22, w - 80), {
      anchor: mid,
      family: S,
      weight: 600,
      fill: d.paper,
    }),
  ];
}
const DRAW = { pharmacy, potion, wine, poison, tin } as const;

/** 標籤紙的外形：撕掉一角、邊緣有點毛 */
export function labelOutline(d: LabelDoc): Pt[] {
  const [w, h] = LABEL_SIZE[d.style];
  const r = createRandom(`tear-${d.seed}`);
  const rough = d.wear / 26;
  const edge = (n: number, at: (t: number, o: number) => Pt): Pt[] =>
    Array.from({ length: n }, (_, i) => at(i / n, r.next() * rough));
  const out = [
    ...edge(24, (t, o) => [t * w, o]),
    ...edge(26, (t, o) => [w - o, t * h]),
    ...edge(24, (t, o) => [w - t * w, h - o]),
    ...edge(26, (t, o) => [o, h - t * h]),
  ];
  if (!d.torn) return out;
  /* 右下角撕掉一塊：把落在角落裡的點換成一條歪歪的線 */
  const [cx, cy] = [w - r.range(0.2, 0.3) * w, h - r.range(0.17, 0.25) * h];
  const cut = (p: Pt) => (p[0] - cx) / (w - cx) + (p[1] - cy) / (h - cy) > 1;
  const first = out.findIndex(cut);
  const kept = out.filter((p) => !cut(p));
  if (first < 0) return out;
  const n = 13;
  const rip = Array.from({ length: n }, (_, i): Pt => {
    const t = i / (n - 1);
    return [w + (cx - w) * t + r.signed() * 9, cy + (h - cy) * t + r.signed() * 9];
  });
  return [...kept.slice(0, first), ...rip, ...kept.slice(first)];
}
export function labelShapes(d: LabelDoc): Shape[] {
  const [w, h] = LABEL_SIZE[d.style];
  const r = createRandom(`wear-${d.seed}`);
  const old = d.wear / 100;
  const items: Shape[] = [
    rect(0, 0, w, h, { fill: mix(d.paper, '#b98d4d', old * 0.32) }),
    ...paperGrain(w, h, d.seed, { amount: old * 1.4 }),
    ...DRAW[d.style](d, w, h),
  ];
  for (let i = 0; i < Math.round(old * 9); i++) {
    const [x, y, k] = [r.range(0, w), r.range(0, h), r.range(40, 150)];
    items.push(
      circle(x, y, k, {
        fill: radial(
          x,
          y,
          k,
          [0, `rgba(120,78,24,${(old * 0.26).toFixed(3)})`],
          [1, 'rgba(120,78,24,0)'],
        ),
      }),
    );
  }
  /* 磨掉墨水的地方 */
  for (let i = 0; i < Math.round(old * 60); i++) {
    const [x, y] = [r.range(0, w), r.range(0, h)];
    items.push(
      line(x, y, x + r.signed() * 24, y + r.signed() * 5, {
        stroke: d.paper,
        width: r.range(0.6, 2.4),
        opacity: 0.55 * old + 0.1,
        cap: 'round',
      }),
    );
  }
  if (d.stain) {
    const [x, y, k] = [w * r.range(0.62, 0.8), h * r.range(0.58, 0.7), r.range(84, 116)];
    items.push(
      circle(x, y, k, { fill: '#6b3d12', opacity: 0.08 }),
      circle(x, y, k, { stroke: '#6b3d12', width: 7, opacity: 0.24 }),
      circle(x + 3, y - 2, k - 6, { stroke: '#6b3d12', width: 2, opacity: 0.3 }),
      circle(x - k * 0.9, y + k * 0.8, 11, { fill: '#6b3d12', opacity: 0.2 }),
    );
  }
  if (d.note.trim()) {
    const size = fitSize(d.note.trim(), 58, w - 90);
    const at = { pharmacy: 0.8, potion: 0.52, wine: 0.83, poison: 0.62, tin: 0.2 }[d.style] * h;
    items.push({
      type: 'group',
      x: w / 2,
      y: at,
      rotate: -7,
      items: [
        text(d.note.trim(), 0, 0, size, {
          anchor: mid,
          family: HAND,
          weight: 700,
          fill: d.noteColor,
          opacity: 0.92,
        }),
        path(
          `M${-w * 0.3} ${size * 0.66}C${-w * 0.1} ${size * 0.5} ${w * 0.12} ${size * 0.8} ${w * 0.3} ${size * 0.58}`,
          { stroke: d.noteColor, width: 4, cap: 'round', opacity: 0.85 },
        ),
      ],
    });
  }
  if (old > 0.05)
    for (const [k, o] of [
      [70, 0.05],
      [40, 0.08],
      [16, 0.14],
    ] as const)
      items.push(rect(0, 0, w, h, { stroke: '#7a4c1a', width: k, opacity: o * old * 1.6 }));
  return items;
}
export const labelPicture = (d: LabelDoc): Picture => {
  const [width, height] = LABEL_SIZE[d.style];
  return {
    width,
    height,
    items: [{ type: 'group', clip: polygon(labelOutline(d)), items: labelShapes(d) }],
  };
};

/** 瓶子（畫面 760 × 1100，瓶底在 1040）：外形、液體的範圍、標籤貼在哪裡 */
interface Shell {
  body: string;
  /** 瓶身內側（液體） */
  inner: string;
  top: number;
  bottom: number;
  label: readonly [cx: number, cy: number, w: number, maxH: number];
  cap: (d: LabelDoc) => Shape[];
  /** 瓶身的左右 */
  side: readonly [number, number];
}
const cork = (x: number, y: number, w: number, h: number): Shape[] => [
  path(`M${x - w / 2} ${y}h${w}l-7 ${h}h${14 - w}Z`, {
    fill: linear(x - w / 2, 0, x + w / 2, 0, [0, '#8f6233'], [0.45, '#d3a66b'], [1, '#7c5128']),
    stroke: '#4a2e14',
    width: 3,
  }),
  ...[0.25, 0.5, 0.7].map((t, i) =>
    circle(x - w * 0.24 + i * w * 0.24, y + h * t, 3.4, { fill: '#6b4522', opacity: 0.7 }),
  ),
];
export const SHELL: Record<Bottle, Shell> = {
  apothecary: {
    body: 'M300 150H460V178C460 186 446 188 446 200V262C446 292 590 300 590 372V986C590 1020 570 1040 536 1040H224C190 1040 170 1020 170 986V372C170 300 314 292 314 262V200C314 188 300 186 300 178Z',
    inner:
      'M330 210H430V268C430 306 572 316 572 380V980C572 1008 558 1022 530 1022H230C202 1022 188 1008 188 980V380C188 316 330 306 330 268Z',
    top: 330,
    bottom: 1022,
    label: [380, 690, 372, 500],
    side: [170, 590],
    cap: () => cork(380, 88, 118, 86),
  },
  flask: {
    body: 'M316 150H444V176C444 184 432 186 432 198V398C566 424 660 540 660 690C660 880 540 1040 380 1040S100 880 100 690C100 540 194 424 328 398V198C328 186 316 184 316 176Z',
    inner:
      'M346 210H414V412C546 432 642 546 642 690C642 868 530 1022 380 1022S118 868 118 690C118 546 214 432 346 412Z',
    top: 420,
    bottom: 1022,
    label: [380, 712, 330, 400],
    side: [100, 660],
    cap: () => cork(380, 90, 96, 84),
  },
  wine: {
    body: 'M334 90H426V310C426 400 548 410 548 520V990C548 1024 530 1040 498 1040H262C230 1040 212 1024 212 990V520C212 410 334 400 334 310Z',
    inner:
      'M350 150H410V318C410 414 532 428 532 526V984C532 1010 520 1022 494 1022H266C240 1022 228 1010 228 984V526C228 428 350 414 350 318Z',
    top: 180,
    bottom: 1022,
    label: [380, 760, 318, 420],
    side: [212, 548],
    cap: (d) => [
      path('M330 60H430V286C430 296 330 296 330 286Z', {
        fill: linear(
          330,
          0,
          430,
          0,
          [0, mix(d.accent, '#000000', 0.45)],
          [0.35, mix(d.accent, '#ffffff', 0.25)],
          [1, mix(d.accent, '#000000', 0.55)],
        ),
        stroke: '#1a0c0c',
        width: 3,
      }),
      line(330, 92, 430, 92, { stroke: '#000000', width: 2, opacity: 0.4 }),
    ],
  },
  vial: {
    body: 'M306 230H454V262C454 270 442 272 442 284V330C442 356 540 362 540 420V990C540 1024 524 1040 492 1040H268C236 1040 220 1024 220 990V420C220 362 318 356 318 330V284C318 272 306 270 306 262Z',
    inner:
      'M334 296H426V336C426 372 524 376 524 428V984C524 1010 512 1022 488 1022H272C248 1022 236 1010 236 984V428C236 376 334 372 334 336Z',
    top: 390,
    bottom: 1022,
    label: [380, 730, 304, 380],
    side: [220, 540],
    cap: () => [
      rect(300, 140, 160, 96, {
        fill: linear(300, 0, 460, 0, [0, '#16181b'], [0.35, '#565c63'], [1, '#101214']),
        stroke: '#08090a',
        width: 3,
        radius: 8,
      }),
      path(Array.from({ length: 11 }, (_, i) => `M${314 + i * 13.4} 154V224`).join(''), {
        stroke: '#000000',
        width: 3,
        opacity: 0.45,
      }),
    ],
  },
  jar: {
    body: 'M206 250H554V292C606 312 630 344 630 396V972C630 1016 606 1040 562 1040H198C154 1040 130 1016 130 972V396C130 344 154 312 206 292Z',
    inner:
      'M224 304H536C590 322 612 350 612 400V968C612 1006 594 1022 560 1022H200C166 1022 148 1006 148 968V400C148 350 170 322 224 304Z',
    top: 330,
    bottom: 1022,
    label: [380, 706, 400, 420],
    side: [130, 630],
    cap: () => [
      rect(190, 176, 380, 88, {
        fill: linear(
          190,
          0,
          570,
          0,
          [0, '#6d6657'],
          [0.3, '#d9d2bf'],
          [0.65, '#9c9482'],
          [1, '#57503f'],
        ),
        stroke: '#3a3528',
        width: 3,
        radius: 12,
      }),
      line(192, 206, 568, 206, { stroke: '#3a3528', width: 2, opacity: 0.5 }),
      line(192, 238, 568, 238, { stroke: '#3a3528', width: 2, opacity: 0.5 }),
    ],
  },
  can: {
    body: 'M130 330C130 296 630 296 630 330V996C630 1034 130 1034 130 996Z',
    inner: '',
    top: 330,
    bottom: 1000,
    label: [380, 664, 500, 560],
    side: [130, 630],
    cap: () => [],
  },
};
export const BW = 760;
export const BH = 1100;

/** 貼在圓柱上的標籤：切成直條，越靠邊越窄、越往上彎 */
function wrapped(d: LabelDoc, shell: Shell): Shape[] {
  const [cx, cy, wantW, maxH] = shell.label;
  const [lw, lh] = LABEL_SIZE[d.style];
  const full = d.bottle === 'can';
  const k = full ? maxH / lh : Math.min(wantW / lw, maxH / lh);
  const [w, h] = [full ? wantW : lw * k, lh * k];
  const half = (shell.side[1] - shell.side[0]) / 2;
  const mask = polygon(labelOutline(d));
  const art: Shape = { type: 'group', clip: mask, items: labelShapes(d) };
  const inks: Shape[] = [];
  const n = 26;
  const bend = (full ? 26 : 12) * (w / (half * 2));
  for (let i = 0; i < n; i++) {
    /* 瓶子上的 x → 展開的標籤上的 x（圓柱投影） */
    const x1 = -w / 2 + (w * i) / n;
    const x2 = -w / 2 + (w * (i + 1)) / n;
    const flat = (x: number) => Math.asin(Math.max(-1, Math.min(1, x / half)));
    const span = flat(w / 2);
    const u = (x: number) => (flat(x) / span + 1) / 2;
    const [u1, u2] = [u(x1) * lw, u(x2) * lw];
    const sx = (x2 - x1) / (u2 - u1);
    const dy = Math.sqrt(Math.max(0, 1 - (((x1 + x2) / 2 / half) * 0.98) ** 2)) * bend;
    inks.push({
      type: 'group',
      x: cx + x1 - u1 * sx,
      y: cy - h / 2 + dy - bend / 2,
      scale: sx,
      stretch: k / sx,
      clip: `M${(u1 - 0.6 / sx).toFixed(2)} -4H${(u2 + 0.6 / sx).toFixed(2)}V${lh + 4}H${(u1 - 0.6 / sx).toFixed(2)}Z`,
      items: [art],
    });
  }
  return inks;
}
export function bottlePicture(d: LabelDoc): Picture {
  const s = SHELL[d.bottle];
  const [l, r] = s.side;
  const items: Shape[] = [
    path(
      `M${l - 6} 1040C${l + 60} 1012 ${r - 60} 1012 ${r + 6} 1040C${r - 40} 1072 ${l + 40} 1072 ${l - 6} 1040Z`,
      { fill: '#000000', opacity: 0.22 },
    ),
  ];
  if (d.bottle === 'can') {
    items.push(
      path(s.body, {
        fill: linear(
          l,
          0,
          r,
          0,
          [0, '#6b7378'],
          [0.25, '#eef2f4'],
          [0.6, '#aab3b9'],
          [1, '#596167'],
        ),
        stroke: '#363c40',
        width: 4,
      }),
      ...wrapped(d, s),
      path('M130 330C130 296 630 296 630 330C630 364 130 364 130 330Z', {
        fill: linear(l, 0, r, 0, [0, '#8b949a'], [0.4, '#f4f7f8'], [1, '#7c858b']),
        stroke: '#363c40',
        width: 4,
      }),
      path('M156 330C156 306 604 306 604 330C604 354 156 354 156 330Z', {
        stroke: '#59626a',
        width: 2.5,
      }),
      path('M186 330C186 312 574 312 574 330C574 348 186 348 186 330Z', {
        stroke: '#59626a',
        width: 1.6,
      }),
      path(s.body, {
        fill: linear(
          l,
          0,
          r,
          0,
          [0, 'rgba(0,0,0,0.5)'],
          [0.16, 'rgba(0,0,0,0.08)'],
          [0.28, 'rgba(255,255,255,0.3)'],
          [0.42, 'rgba(255,255,255,0)'],
          [0.8, 'rgba(0,0,0,0.12)'],
          [1, 'rgba(0,0,0,0.55)'],
        ),
      }),
    );
    return { width: BW, height: BH, items };
  }
  const y = s.bottom - ((s.bottom - s.top) * d.level) / 100;
  const deep = mix(d.liquid, '#000000', 0.45);
  const rng = createRandom(`bubble-${d.seed}`);
  if (d.glow && d.level) {
    const gy = (y + s.bottom) / 2;
    items.push(
      circle(380, gy, 380, {
        fill: radial(
          380,
          gy,
          380,
          [0, alpha(d.liquid, 0.75)],
          [0.55, alpha(d.liquid, 0.3)],
          [1, alpha(d.liquid, 0)],
        ),
      }),
    );
  }
  items.push(path(s.body, { fill: d.glass, opacity: 0.42 }));
  if (d.level)
    items.push({
      type: 'group',
      clip: s.inner,
      items: [
        rect(0, y, BW, 1100, {
          fill: linear(
            l,
            0,
            r,
            0,
            [0, deep],
            [0.3, mix(d.liquid, '#ffffff', d.glow ? 0.35 : 0.12)],
            [0.7, d.liquid],
            [1, deep],
          ),
          opacity: 0.92,
        }),
        path(
          `M${l} ${y}C${l + 80} ${y - 15} ${r - 80} ${y - 15} ${r} ${y}C${r - 80} ${y + 15} ${l + 80} ${y + 15} ${l} ${y}Z`,
          { fill: mix(d.liquid, '#ffffff', 0.4) },
        ),
        ...Array.from({ length: 16 }, () => {
          const bx = rng.range(l + 30, r - 30);
          return circle(bx, rng.range(y + 24, s.bottom - 10), rng.range(2, 8), {
            stroke: '#ffffff',
            width: 1.8,
            opacity: 0.5,
          });
        }),
      ],
    });
  items.push(
    path(s.body, { fill: d.glass, opacity: 0.16 }),
    ...wrapped(d, s),
    /* 玻璃的亮暗與反光 */
    {
      type: 'group',
      clip: s.body,
      items: [
        rect(l, 0, r - l, BH, {
          fill: linear(
            l,
            0,
            r,
            0,
            [0, 'rgba(0,0,0,0.42)'],
            [0.13, 'rgba(0,0,0,0.05)'],
            [0.8, 'rgba(0,0,0,0.03)'],
            [1, 'rgba(0,0,0,0.45)'],
          ),
        }),
        path(`M${l + 34} ${s.top + 90}V${s.bottom - 60}`, {
          stroke: '#ffffff',
          width: 15,
          cap: 'round',
          opacity: 0.38,
        }),
        path(`M${l + 58} ${s.top + 110}V${s.bottom - 190}`, {
          stroke: '#ffffff',
          width: 5,
          cap: 'round',
          opacity: 0.32,
        }),
        path(`M${r - 26} ${s.top + 130}V${s.bottom - 90}`, {
          stroke: '#ffffff',
          width: 6,
          cap: 'round',
          opacity: 0.2,
        }),
      ],
    },
    path(s.body, { stroke: mix(d.glass, '#000000', 0.6), width: 5, join: 'round' }),
    ...s.cap(d),
  );
  return { width: BW, height: BH, items };
}
