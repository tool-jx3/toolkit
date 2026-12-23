import {
  estimateTextWidth,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  type Bitmap,
  circle,
  coverImage,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  path,
  polygon,
  rect,
  shadow,
  text,
  vertical,
} from '@/core/vector/kit';
import { HAND_FONT, paperSheet } from '@/core/vector/paper';
import { postmarkShapes, stampShapes, waxShapes } from '@/core/vector/post';
import { scenery } from '@/core/vector/scenery';
import type { MailDoc } from './model';

const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;
const PAD = 44;
const lines = (t: string): string[] => t.split('\n').map((l) => l.trimEnd());

/** 一張紙放在影子上 */
const onPaper = (d: MailDoc, w: number, h: number, items: Shape[], folds = false): Picture => ({
  width: w + PAD * 2,
  height: h + PAD * 2,
  items: [
    ...shadow(PAD + 4, PAD + 6, w - 8, h - 10),
    {
      type: 'group',
      x: PAD,
      y: PAD,
      items: paperSheet(
        w,
        h,
        { color: d.paper, wear: d.wear, seed: `mail${d.seed}`, folds },
        items,
      ),
    },
  ],
});
/** 手寫的字，一行一行放；太長的行換行，全部放不下就縮小 */
function handwriting(
  t: string,
  x: number,
  y: number,
  w: number,
  h: number,
  size: number,
  color: string,
  seed: number,
  lead = 1.5,
): Shape[] {
  if (!t.trim()) return [];
  let s = size;
  let rows = wrapEstimated(t, s, w);
  while (rows.length * s * lead > h && s > 12) {
    s *= 0.94;
    rows = wrapEstimated(t, s, w);
  }
  const r = createRandom(`hand-${seed}`);
  return rows.map((l, i) =>
    text(l, x + r.range(0, 5), y + (i + 0.6) * s * lead + r.signed() * 1.6, s, {
      family: HAND,
      fill: color,
      rotate: r.signed() * 0.6 - 0.3,
    }),
  );
}
/** 貼好的郵票與蓋在上面的郵戳；(x, y) 是右上角 */
function postage(d: MailDoc, x: number, y: number, w: number): Shape[] {
  const r = createRandom(`postage-${d.seed}`);
  const out: Shape[] = [];
  for (let i = d.stamps - 1; i >= 0; i--)
    out.push({
      type: 'group',
      x: x - w - i * w * 1.05,
      y: y + r.signed() * 5,
      rotate: r.signed() * 3,
      items: stampShapes(w, {
        emblem: d.stampEmblem,
        land: d.stampLand,
        price: d.stampPrice,
        color: d.accent,
      }),
    });
  const mr = w * 0.62;
  out.push(
    ...postmarkShapes(x - w * 1.05 * Math.max(1, d.stamps) - mr * 0.9, y + w * 0.7, mr, {
      place: d.markPlace,
      date: d.markDate,
      color: '#2b2b33',
      seed: d.seed,
    }),
  );
  return out;
}
/** 橡皮章：方框裡一行大字 */
function rubber(
  t: string,
  x: number,
  y: number,
  size: number,
  color: string,
  turn: number,
): Shape[] {
  const s = t.trim();
  if (!s) return [];
  const w = estimateTextWidth(s, size) * 1.04 + size * 0.9;
  return [
    {
      type: 'group',
      x,
      y,
      rotate: turn,
      opacity: 0.78,
      items: [
        rect(-w / 2, -size * 0.86, w, size * 1.72, {
          stroke: color,
          width: size * 0.11,
          radius: 7,
        }),
        text(s, 0, 1, size, { anchor: 'middle', weight: 700, fill: color }),
      ],
    },
  ];
}

/* ── 明信片 ── */
const [CW, CH] = [1480, 1000];
export function cardPicture(d: MailDoc, img: Bitmap | null): Picture {
  const m = 44;
  const [w, h] = [CW - m * 2, CH - m * 2];
  const caption = d.caption.trim();
  return onPaper(d, CW, CH, [
    {
      type: 'group',
      x: m,
      y: m,
      clip: `M0 0H${w}V${h}H0Z`,
      items: [
        ...(img
          ? [coverImage(img, 0, 0, w, h)]
          : scenery(w, h, {
              scene: d.scene,
              time: d.time,
              seed: d.seed,
              mist: 38,
              layers: 4,
              light: { x: 0.68, y: 0.3 },
              clouds: 36,
              front: d.scene !== 'city',
              details: true,
            })),
        /* 印刷褪色 */
        rect(0, 0, w, h, { fill: d.paper, opacity: 0.06 + (d.wear / 100) * 0.2 }),
        ...(caption
          ? [
              text(caption, 46, h - 66, fitSize(caption, 68, w - 92), {
                weight: 700,
                fill: '#fdf6e3',
                stroke: '#1c1712',
                width: 9,
                family: PICTURE_SERIF,
              }),
            ]
          : []),
      ],
    },
  ]);
}
export function cardBackPicture(d: MailDoc): Picture {
  const mid = CW * 0.54;
  const rule = mix(d.paper, d.ink, 0.45);
  const to = lines(d.to);
  const each = Math.min(76, 400 / Math.max(4, to.length));
  const count = Math.max(4, to.length);
  return onPaper(d, CW, CH, [
    text('POST CARD', CW / 2, 62, 34, {
      anchor: 'middle',
      weight: 700,
      fill: rule,
      family: PICTURE_SERIF,
    }),
    line(mid, 110, mid, CH - 70, { stroke: rule, width: 2.4 }),
    ...handwriting(d.message, 74, 110, mid - 132, CH - 190, 42, d.ink, d.seed),
    ...Array.from({ length: count }, (_, i) =>
      line(mid + 56, 520 + (i + 1) * each, CW - 70, 520 + (i + 1) * each, {
        stroke: rule,
        width: 1.8,
      }),
    ),
    ...to.map((l, i) =>
      text(
        l,
        mid + 66,
        520 + (i + 1) * each - each * 0.36,
        fitSize(l, Math.min(42, each * 0.62), CW - mid - 146),
        { family: HAND, fill: d.ink },
      ),
    ),
    ...(d.stamps ? [] : [rect(CW - 70 - 190, 80, 190, 236, { stroke: rule, width: 2.4 })]),
    ...postage(d, CW - 66, 76, d.stamps > 1 ? 168 : 200),
    ...rubber(d.rubber, mid + 250, 440, 44, d.accent, -6),
  ]);
}

/* ── 西式信封 ── */
const [EW, EH] = [1520, 860];
/** 航空信的斜紋邊 */
const airmail = (d: MailDoc): Shape[] => {
  if (!/航空|AIR/i.test(d.rubber)) return [];
  const [b, s] = [26, 46];
  const strip = (w: number, h: number, flat: boolean): Shape[] =>
    Array.from({ length: Math.ceil((flat ? w : h) / s) + 1 }, (_, i) =>
      path(
        flat
          ? polygon([
              [i * s, 0],
              [i * s + s * 0.55, 0],
              [i * s + s * 0.35, h],
              [i * s - s * 0.2, h],
            ])
          : polygon([
              [0, i * s],
              [w, i * s - s * 0.2],
              [w, i * s + s * 0.35],
              [0, i * s + s * 0.55],
            ]),
        { fill: i % 2 ? '#2d5a94' : '#b8362e' },
      ),
    );
  return [
    ...strip(EW, b, true),
    { type: 'group', y: EH - b, items: strip(EW, b, true) },
    ...strip(b, EH, false),
    { type: 'group', x: EW - b, items: strip(b, EH, false) },
  ];
};
export function envelopePicture(d: MailDoc): Picture {
  const to = lines(d.to);
  const s = Math.min(58, 330 / Math.max(4, to.length));
  const wide = Math.max(...to.map((l) => estimateTextWidth(l, s)), 200);
  const x = Math.max(320, Math.min(EW * 0.42, EW - 130 - wide));
  const r = createRandom(`to-${d.seed}`);
  return onPaper(d, EW, EH, [
    ...airmail(d),
    ...lines(d.from).map((l, i) =>
      text(l, 74, 84 + i * 42, fitSize(l, 32, 560), {
        family: HAND,
        fill: mix(d.ink, d.paper, 0.15),
      }),
    ),
    ...to.map((l, i) =>
      text(l, x + i * 14, 400 + i * s * 1.42, fitSize(l, s, EW - x - 90 - i * 14), {
        family: HAND,
        fill: d.ink,
        rotate: r.signed() * 0.8 - 0.4,
      }),
    ),
    ...postage(d, EW - 62, 62, 178),
    ...rubber(
      d.rubber,
      Math.max(300, estimateTextWidth(d.rubber.trim(), 54) * 0.52 + 120),
      EH - 170,
      54,
      d.accent,
      -9,
    ),
  ]);
}
export function envelopeBackPicture(d: MailDoc): Picture {
  const dark = mix(d.paper, '#5a4022', 0.35);
  const edge = mix(d.paper, '#3a2510', 0.5);
  const flap = `M0 0H${EW}L${EW * 0.54} ${EH * 0.6}Q${EW / 2} ${EH * 0.65} ${EW * 0.46} ${EH * 0.6}Z`;
  return onPaper(d, EW, EH, [
    path(`M0 0L${EW * 0.47} ${EH * 0.5}L0 ${EH}Z`, {
      fill: linear(0, 0, EW * 0.5, 0, [0, `${dark}10`], [1, `${dark}66`]),
      stroke: edge,
      width: 2,
      opacity: 0.8,
    }),
    path(`M${EW} 0L${EW * 0.53} ${EH * 0.5}L${EW} ${EH}Z`, {
      fill: linear(EW, 0, EW * 0.5, 0, [0, `${dark}10`], [1, `${dark}66`]),
      stroke: edge,
      width: 2,
      opacity: 0.8,
    }),
    path(
      `M0 ${EH}L${EW * 0.46} ${EH * 0.48}Q${EW / 2} ${EH * 0.44} ${EW * 0.54} ${EH * 0.48}L${EW} ${EH}Z`,
      {
        fill: mix(d.paper, '#ffffff', 0.08),
        stroke: edge,
        width: 2,
      },
    ),
    { type: 'group', y: 9, items: [path(flap, { fill: '#000000', opacity: 0.16 })] },
    path(flap, {
      fill: linear(
        0,
        0,
        0,
        EH * 0.62,
        [0, mix(d.paper, '#ffffff', 0.12)],
        [1, mix(d.paper, '#8a6a3a', 0.2)],
      ),
      stroke: edge,
      width: 2,
    }),
    ...(d.wax ? waxShapes(EW / 2, EH * 0.57, 84, d.accent, d.wax) : []),
    ...handwriting(d.message, 90, EH - 200, EW - 180, 160, 44, d.ink, d.seed + 3),
  ]);
}

/* ── 直式紅框信封 ── */
const [VW, VH] = [760, 1500];
export function chinesePicture(d: MailDoc): Picture {
  const code = d.caption.replace(/[^\dA-Za-z]/g, '').slice(0, 6);
  const to = d.to.replace(/\n/g, '　').trim();
  const from = lines(d.from).filter((l) => l.trim());
  const red = d.accent;
  const boxW = 236;
  const [bx, by, bh] = [VW / 2 - boxW / 2, 300, VH - 440];
  const size = Math.min(108, (bh - 80) / Math.max(1, [...to].length) / 1.12);
  const fs = Math.min(42, (bh - 260) / Math.max(1, ...from.map((l) => [...l].length)) / 1.12);
  return onPaper(d, VW, VH, [
    ...Array.from({ length: Math.max(3, code.length) }, (_, i): Shape[] => {
      const x = VW - 70 - (Math.max(3, code.length) - i) * 58 - (i < 3 && code.length > 3 ? 12 : 0);
      return [
        rect(x, 66, 50, 66, { stroke: red, width: i < 3 ? 4 : 2.4 }),
        text(code[i] ?? '', x + 25, 100, 44, { anchor: 'middle', family: HAND, fill: d.ink }),
      ];
    }).flat(),
    rect(bx, by, boxW, bh, { stroke: red, width: 6 }),
    ...vertical(to, VW / 2, by + 50 + size * 0.5, size, {
      pitch: Math.min(size * 1.24, (bh - 90) / Math.max(1, [...to].length)),
      fill: d.ink,
      family: HAND,
    }),
    ...from.flatMap((l, i) =>
      vertical(l, 104 + i * 54, VH - 110 - [...l].length * fs * 1.12, fs, {
        pitch: fs * 1.12,
        fill: d.ink,
        family: HAND,
      }),
    ),
    ...Array.from(
      { length: d.stamps },
      (_, i): Shape => ({
        type: 'group',
        x: 58,
        y: 58 + i * 236,
        rotate: -1.4 + i * 1.7,
        items: stampShapes(172, {
          emblem: d.stampEmblem,
          land: d.stampLand,
          price: d.stampPrice,
          color: mix(red, '#3a5a8a', 0.55),
        }),
      }),
    ),
    ...postmarkShapes(228, 250, 92, {
      place: d.markPlace,
      date: d.markDate,
      color: '#23233a',
      seed: d.seed,
      waves: 0,
    }),
    ...(d.rubber.trim()
      ? [
          {
            type: 'group',
            x: VW - 104,
            y: 420,
            rotate: 3,
            opacity: 0.85,
            items: [
              rect(-38, -44, 76, [...d.rubber.trim()].length * 62 + 34, {
                stroke: red,
                width: 5,
                radius: 5,
              }),
              ...vertical(d.rubber.trim(), 0, 0, 54, { pitch: 62, weight: 700, fill: red }),
            ],
          } as Shape,
        ]
      : []),
  ]);
}
export function chineseBackPicture(d: MailDoc): Picture {
  const edge = mix(d.paper, '#6a5030', 0.45);
  return onPaper(d, VW, VH, [
    rect(VW * 0.47, 0, 2.4, VH, { fill: edge, opacity: 0.7 }),
    rect(0, 0, VW, 150, { fill: mix(d.paper, '#ffffff', 0.25) }),
    line(0, 150, VW, 150, { stroke: edge, width: 2.4 }),
    rect(0, 152, VW, 12, { fill: linear(0, 152, 0, 164, [0, '#00000030'], [1, '#00000000']) }),
    ...(d.wax ? waxShapes(VW / 2, 150, 62, d.accent, d.wax) : []),
    ...postmarkShapes(VW * 0.7, VH - 240, 92, {
      place: d.markPlace,
      date: d.markDate,
      color: '#23233a',
      seed: d.seed + 5,
      waves: 0,
    }),
    ...handwriting(d.message, 70, 260, VW - 140, VH - 620, 46, d.ink, d.seed),
  ]);
}

/* ── 電報 ── */
export function telegramPicture(d: MailDoc): Picture {
  const W = 1300;
  const M = 70;
  const red = mix(d.accent, '#000000', 0.08);
  const r = createRandom(`wire-${d.seed}`);
  const size = 46;
  /* 電報紙條：打在白紙條上貼上去 */
  const strips = wrapEstimated(d.message.trim(), size, W - M * 2 - 150);
  const top = 396;
  const lead = 86;
  const H = top + Math.max(4, strips.length) * lead + 150;
  const cell = (label: string, value: string, x: number, y: number, w: number): Shape[] => [
    rect(x, y, w, 74, { stroke: red, width: 2.4 }),
    text(label, x + 12, y + 17, 19, { fill: red, weight: 700 }),
    text(value, x + 16, y + 49, fitSize(value, 31, w - 30), { fill: d.ink, family: HAND }),
  ];
  const inner = W - M * 2;
  return onPaper(
    d,
    W,
    H,
    [
      text(d.caption.trim() || '電報', M, 78, fitSize(d.caption.trim() || '電報', 34, 420), {
        weight: 700,
        fill: red,
        family: PICTURE_SERIF,
      }),
      text('電　報', W / 2, 82, 72, {
        anchor: 'middle',
        weight: 700,
        fill: red,
        family: PICTURE_SERIF,
      }),
      text('TELEGRAM', W - M, 78, 34, {
        anchor: 'end',
        weight: 700,
        fill: red,
        family: PICTURE_SERIF,
      }),
      line(M, 138, W - M, 138, { stroke: red, width: 5 }),
      ...cell('致', d.to.replace(/\n/g, '　'), M, 162, inner * 0.62),
      ...cell('收到的時間', d.markDate, M + inner * 0.62, 162, inner * 0.38),
      ...cell('發報人', d.from.replace(/\n/g, '　'), M, 236, inner * 0.62),
      ...cell(
        '字數',
        `${[...d.message.replace(/[\s，。、！？]/g, '')].length}`,
        M + inner * 0.62,
        236,
        inner * 0.38,
      ),
      ...Array.from({ length: Math.max(4, strips.length) + 1 }, (_, i) =>
        line(M, top - 22 + i * lead, W - M, top - 22 + i * lead, {
          stroke: mix(d.paper, red, 0.4),
          width: 1.6,
        }),
      ),
      ...strips.map((l, i): Shape => {
        const w = estimateTextWidth(l, size) * 1.04 + 56;
        return {
          type: 'group',
          x: M + 34 + r.range(0, 26),
          y: top + i * lead + 20,
          rotate: r.signed() * 0.9,
          items: [
            rect(3, -28, w, 62, { fill: '#000000', opacity: 0.16 }),
            rect(0, -31, w, 62, { fill: mix(d.paper, '#ffffff', 0.62) }),
            text(l, 26, 1, size, { family: PICTURE_MONO, fill: d.ink, opacity: 0.93 }),
          ],
        };
      }),
      ...postmarkShapes(W - M - 110, H - 130, 88, {
        place: d.markPlace,
        date: d.markDate,
        color: '#2c3560',
        seed: d.seed,
        waves: 0,
      }),
      ...rubber(d.rubber, W - M - 170, top + 8, 50, d.accent, 8),
      circle(M - 34, H / 2, 11, { fill: '#000000', opacity: 0.35 }),
    ],
    true,
  );
}
