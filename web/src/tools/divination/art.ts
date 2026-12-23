import { PICTURE_SERIF, type Picture, type Shape, wrapEstimated } from '@/core/vector';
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
  smooth,
  text,
} from '@/core/vector/kit';
import { HAND_FONT, paperSheet, squareSeal } from '@/core/vector/paper';
import type { DivinationDoc } from './model';
import {
  changed,
  type Drawn,
  hexagram,
  isMoving,
  isYang,
  type Line,
  RUNES,
  type Toss,
} from './rules';
import {
  hexName,
  hexSay,
  hexTitle,
  lineName,
  RUNE,
  runeSay,
  runLength,
  SPOTS,
  TOSS,
  TRIGRAM,
} from './strings';

const mid = { anchor: 'middle' } as const;
const serif = { family: PICTURE_SERIF } as const;

/** 影子：往下疊三層半透明的同一個形狀 */
const soft = (d: string, dy: number): Shape[] =>
  [0.5, 1, 1.5].map((k) => ({
    type: 'group',
    y: dy * k,
    items: [path(d, { fill: '#000000', opacity: 0.2 })],
  }));
/** 一個筊：新月形；flat＝平面朝上 */
function block(x: number, y: number, k: number, turn: number, flat: boolean, color: string): Shape {
  const d =
    'M-150 -8C-128 -88 -60 -124 0 -124C60 -124 128 -88 150 -8C156 16 134 26 116 10C84 -18 44 -30 0 -30C-44 -30 -84 -18 -116 10C-134 26 -156 16 -150 -8Z';
  const dark = mix(color, '#000000', 0.5);
  const light = mix(color, '#ffffff', 0.35);
  const wood = '#d9b384';
  return {
    type: 'group',
    x,
    y,
    scale: k,
    items: [
      {
        type: 'group',
        rotate: turn,
        items: [
          ...soft(d, 16),
          ...(flat
            ? [
                /* 平面：露出木頭色的切面 */
                path(d, { fill: color }),
                path(
                  'M-138 -10C-116 -80 -56 -112 0 -112C56 -112 116 -80 138 -10C142 6 132 10 120 0C88 -30 46 -42 0 -42C-46 -42 -88 -30 -120 0C-132 10 -142 6 -138 -10Z',
                  {
                    fill: linear(
                      0,
                      -112,
                      0,
                      6,
                      [0, mix(wood, '#ffffff', 0.2)],
                      [1, mix(wood, '#6b3f1a', 0.35)],
                    ),
                  },
                ),
                ...[0, 1, 2, 3].map((i) =>
                  path(
                    `M${-118 + i * 9} ${-24 + i * -2}C${-90 + i * 8} ${-76 + i * 9} -40 ${-98 + i * 13} 0 ${-98 + i * 13}C40 ${-98 + i * 13} ${90 - i * 8} ${-76 + i * 9} ${118 - i * 9} ${-24 + i * -2}`,
                    {
                      stroke: '#7a4a22',
                      width: 1.8,
                      opacity: 0.45,
                    },
                  ),
                ),
              ]
            : [
                path(d, { fill: linear(0, -124, 0, 14, [0, light], [0.35, color], [1, dark]) }),
                path('M-122 -30C-98 -80 -48 -102 0 -102C38 -102 74 -90 100 -62', {
                  stroke: '#ffffff',
                  width: 9,
                  opacity: 0.42,
                  cap: 'round',
                }),
              ]),
          path(d, { stroke: dark, width: 3 }),
        ],
      },
    ],
  };
}
export const [BW, BH] = [1200, 860];
const pairOf = (t: Toss, n: number): [boolean, boolean] =>
  t === 'laugh'
    ? [true, true]
    : t === 'no'
      ? [false, false]
      : n % 2
        ? [false, true]
        : [true, false];
export function blocksPicture(d: DivinationDoc): Picture {
  const last = d.tosses.at(-1);
  const n = d.tosses.length;
  const r = createRandom(`blocks-${n}-${last}-${d.seed}`).next;
  const q = d.question.trim();
  const run = runLength(d.tosses);
  const items: Shape[] = [
    /* 桌面 */
    rect(0, 0, BW, BH, { fill: linear(0, 0, 0, BH, [0, '#4a2214'], [1, '#2c120b']) }),
    ...Array.from({ length: 5 }, (_, i): Shape => rect(0, i * 172, BW, 3, { fill: '#00000066' })),
    ...Array.from({ length: 60 }, (): Shape => {
      const [x, y, w] = [r() * BW, r() * BH, 90 + r() * 320];
      return path(`M${x} ${y}q${w / 2} ${r() * 8 - 4} ${w} 0`, {
        stroke: r() < 0.5 ? '#6b3520' : '#1e0b06',
        width: 1.6,
        opacity: 0.55,
      });
    }),
    rect(0, 0, BW, BH, { fill: radial(BW / 2, BH * 0.4, 760, [0, '#ffcf8038'], [1, '#00000099']) }),
    rect(24, 24, BW - 48, BH - 48, { stroke: '#d9a441', width: 4, radius: 10 }),
    rect(36, 36, BW - 72, BH - 72, { stroke: '#d9a441', width: 1.6, radius: 6 }),
    text(q, BW / 2, 92, fitSize(q, 40, BW - 180), {
      ...mid,
      ...serif,
      weight: 700,
      fill: '#ffe6b0',
    }),
  ];
  if (last) {
    const [a, b] = pairOf(last, n);
    items.push(
      block(400 + r() * 30, 372 + r() * 40, 1.24, -28 + r() * 40, a, d.blockColor),
      block(800 - r() * 30, 372 + r() * 40, 1.24, 168 + r() * 50, b, d.blockColor),
      ...(d.explain
        ? [
            text(TOSS[last].name, BW / 2, 612, 84, {
              ...mid,
              ...serif,
              weight: 700,
              fill: '#ffd36b',
            }),
            text(TOSS[last].say, BW / 2, 684, fitSize(TOSS[last].say, 32, BW - 160), {
              ...mid,
              fill: '#f6e3c4',
            }),
          ]
        : []),
    );
  } else
    items.push(
      text('還沒擲', BW / 2, 400, 60, { ...mid, ...serif, fill: '#f6e3c4', opacity: 0.5 }),
    );
  /* 前幾次 */
  if (d.explain && n > 1)
    d.tosses.forEach((t, i) => {
      const x = BW / 2 + (i - (n - 1) / 2) * 104;
      const good = t === 'yes';
      items.push(
        rect(x - 46, 730, 92, 44, {
          fill: good ? '#b3261e' : '#00000055',
          stroke: '#d9a441',
          width: i === n - 1 ? 4 : 1.5,
          radius: 22,
        }),
        text(TOSS[t].name, x, 752, 24, { ...mid, weight: 700, fill: good ? '#ffe6b0' : '#cbb390' }),
      );
    });
  if (d.explain && run >= 3)
    items.push(
      text(`連續 ${run} 次聖筊`, BW / 2, 798, 24, { ...mid, weight: 700, fill: '#ffd36b' }),
    );
  return { width: BW, height: BH, background: '#2c120b', items };
}

/** 一卦的六條線（由下往上），寬 w、每條間隔 gap */
function hexShapes(
  yang: readonly boolean[],
  x: number,
  y: number,
  w: number,
  gap: number,
  ink: string,
  lines?: readonly Line[],
): Shape[] {
  const h = gap * 0.5;
  return yang.flatMap((v, i): Shape[] => {
    const cy = y - i * gap;
    const moving = !!lines && isMoving(lines[i]!);
    const paint = { fill: moving ? '#b3261e' : ink, radius: 3 };
    const out: Shape[] = v
      ? [rect(x - w / 2, cy - h / 2, w, h, paint)]
      : [
          rect(x - w / 2, cy - h / 2, w * 0.43, h, paint),
          rect(x + w * 0.07, cy - h / 2, w * 0.43, h, paint),
        ];
    if (lines) {
      out.push(
        text(lineName(lines[i]!, i), x - w / 2 - 54, cy, gap * 0.4, {
          ...mid,
          ...serif,
          fill: moving ? '#b3261e' : '#7a6a52',
          weight: moving ? 700 : 400,
        }),
      );
      if (moving)
        out.push(
          v
            ? circle(x + w / 2 + 36, cy, gap * 0.17, { stroke: '#b3261e', width: 4 })
            : path(`M${x + w / 2 + 24} ${cy - 12}l24 24m0 -24l-24 24`, {
                stroke: '#b3261e',
                width: 4,
              }),
        );
    }
    return out;
  });
}
export const [IW, IH] = [1000, 1300];
export function ichingPicture(d: DivinationDoc): Picture {
  const ink = '#2a211a';
  const a = hexagram(d.lines.map(isYang));
  const next = changed(d.lines);
  const b = next && hexagram(next);
  const q = d.question.trim();
  const items: Shape[] = [
    rect(46, 46, IW - 92, IH - 92, { stroke: '#8a6a3a', width: 4 }),
    rect(58, 58, IW - 116, IH - 116, { stroke: '#8a6a3a', width: 1.5 }),
    text(q, IW / 2, 118, fitSize(q, 36, IW - 200), { ...mid, family: HAND_FONT, fill: ink }),
    line(150, 164, IW - 150, 164, { stroke: '#8a6a3a', width: 1.5 }),
  ];
  const cx = b ? 360 : IW / 2;
  items.push(...hexShapes(d.lines.map(isYang), cx, 640, 330, 74, ink, d.lines));
  [a.upper, a.lower].forEach((t, i) => {
    if (d.explain && !b)
      items.push(
        text(TRIGRAM[t]!.join('・'), cx + 280, 344 + i * 222, 30, {
          ...mid,
          ...serif,
          fill: '#7a6a52',
        }),
      );
  });
  if (d.explain) {
    const name = hexTitle(a);
    items.push(
      text(`第 ${a.no} 卦`, cx, 212, 26, { ...mid, fill: '#7a6a52' }),
      text(name, cx, 752, 64, { ...mid, ...serif, weight: 700, fill: ink }),
    );
  }
  if (b && next) {
    items.push(
      path('M588 455h70m-22 -20l22 20l-22 20', {
        stroke: '#b3261e',
        width: 6,
        cap: 'round',
        join: 'round',
      }),
      ...hexShapes(next, 790, 540, 190, 43, '#5b4c3c'),
    );
    if (d.explain)
      items.push(
        text(`第 ${b.no} 卦`, 790, 276, 22, { ...mid, fill: '#7a6a52' }),
        text(hexTitle(b), 790, 610, 40, { ...mid, ...serif, weight: 700, fill: '#5b4c3c' }),
      );
  }
  if (d.explain) {
    const say = (title: string, t: string, y: number, size: number, color: string) => {
      const rows = wrapEstimated(t, size, IW - 260);
      items.push(
        text(title, 130, y, 26, { weight: 700, fill: '#b3261e' }),
        ...rows.map((l, i) =>
          text(l, 130, y + 50 + i * size * 1.5, size, { family: HAND_FONT, fill: color }),
        ),
      );
      return y + 50 + rows.length * size * 1.5;
    };
    items.push(line(130, 826, IW - 130, 826, { stroke: '#8a6a3a', width: 1.5 }));
    const y = say(b ? '現在' : '意思', hexSay(a.no), 872, 40, ink);
    if (b) say('之後', hexSay(b.no), y + 22, 40, '#5b4c3c');
  } else items.push(text('?', cx, 752, 56, { ...mid, ...serif, fill: '#7a6a52' }));
  items.push({
    type: 'group',
    x: IW - 170,
    y: IH - 170,
    rotate: -4,
    items: squareSeal(d.explain ? hexName(a.no) : '卦', 0, 0, 92, '#b3261e'),
  });
  return {
    width: IW,
    height: IH,
    items: paperSheet(IW, IH, { color: '#efe1bf', wear: 42, seed: `iching-${a.no}` }, items),
  };
}

function stone(r: Drawn, x: number, y: number, s: number, color: string, i: number): Shape {
  const rand = createRandom(`stone-${r.id}-${i}`).next;
  const outline = smooth(
    Array.from({ length: 11 }, (_, k): [number, number] => {
      const a = (k / 11) * Math.PI * 2;
      const j = 0.93 + rand() * 0.12;
      return [Math.cos(a) * 88 * j, Math.sin(a) * 112 * j];
    }),
    true,
  );
  const strokes = RUNES.find((v) => v.id === r.id)?.strokes ?? '';
  const k = 7.6;
  const d = strokes.replace(/(-?[\d.]+)/g, (v) => String(Number(v) * k));
  /* H 只有直線字母用到 V：先整串放大，再把中心移到石頭中央 */
  const mark = (dx: number, dy: number, stroke: string, width: number, opacity = 1): Shape => ({
    type: 'group',
    x: -5 * k + dx,
    y: -8 * k + dy,
    items: [path(d, { stroke, width, cap: 'round', join: 'round', opacity })],
  });
  return {
    type: 'group',
    x,
    y,
    scale: s,
    items: [
      {
        type: 'group',
        rotate: (rand() - 0.5) * 12,
        items: [
          ...soft(outline, 14),
          path(outline, {
            fill: radial(
              -30,
              -46,
              180,
              [0, mix(color, '#ffffff', 0.4)],
              [0.55, color],
              [1, mix(color, '#000000', 0.5)],
            ),
          }),
          {
            type: 'group',
            clip: outline,
            items: Array.from(
              { length: 46 },
              (): Shape =>
                circle(rand() * 190 - 95, rand() * 230 - 115, 0.8 + rand() * 2.4, {
                  fill: rand() < 0.5 ? '#000000' : '#ffffff',
                  opacity: 0.16,
                }),
            ),
          },
          {
            type: 'group',
            rotate: r.turned ? 180 : 0,
            items: [
              mark(2, 3, '#ffffff', 11, 0.35),
              mark(0, 0, '#2a0d0a', 11),
              mark(0, 0, '#a3261c', 6),
            ],
          },
          path(outline, { stroke: '#00000055', width: 2 }),
        ],
      },
    ],
  };
}
export const [RW, RH] = [1200, 860];
export function runesPicture(d: DivinationDoc): Picture {
  const c = d.clothColor;
  const q = d.question.trim();
  const n = d.runes.length;
  const spots = SPOTS[n as 1 | 3 | 5] ?? [];
  const w = Math.min(340, (RW - 100) / n);
  const y = d.explain ? 340 : 440;
  const threads = Array.from({ length: 48 }, (_, i) => `M0 ${i * 18}H${RW}M${i * 26} 0V${RH}`).join(
    '',
  );
  return {
    width: RW,
    height: RH,
    background: c,
    items: [
      rect(0, 0, RW, RH, { fill: c }),
      path(threads, { stroke: mix(c, '#ffffff', 0.25), width: 1, opacity: 0.22 }),
      rect(0, 0, RW, RH, { fill: radial(RW / 2, y, 720, [0, '#ffffff24'], [1, '#00000099']) }),
      rect(28, 28, RW - 56, RH - 56, { stroke: '#d8c48e', width: 3, dash: [16, 9] }),
      text(q, RW / 2, 92, fitSize(q, 38, RW - 160), { ...mid, family: HAND_FONT, fill: '#f0e6cc' }),
      ...d.runes.flatMap((r, i): Shape[] => {
        const x = RW / 2 + (i - (n - 1) / 2) * w;
        const v = RUNE[r.id]!;
        const s = n === 5 ? 0.98 : 1.24;
        const size = n === 5 ? 21 : 26;
        const out = [stone(r, x, y, s, d.stoneColor, i)];
        if (!d.explain) return out;
        const label = `${v.name}${r.turned ? '（倒著）' : ''}`;
        return [
          ...out,
          text(spots[i] ?? '', x, 172, 26, { ...mid, weight: 700, fill: '#d8c48e' }),
          text(label, x, 540, fitSize(label, n === 5 ? 28 : 38, w - 20), {
            ...mid,
            ...serif,
            weight: 700,
            fill: '#fff6dd',
          }),
          text(v.sense, x, 588, fitSize(v.sense, 23, w - 20), { ...mid, fill: '#d8c48e' }),
          ...wrapEstimated(runeSay(r), size, w - 36).map((l, k) =>
            text(l, x, 644 + k * size * 1.5, size, { ...mid, fill: '#f0e6cc' }),
          ),
        ];
      }),
    ],
  };
}
export const picture = (d: DivinationDoc): Picture =>
  d.kind === 'blocks' ? blocksPicture(d) : d.kind === 'iching' ? ichingPicture(d) : runesPicture(d);
