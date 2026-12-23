import type { Picture, Shape } from '@/core/vector';
import { PICTURE_SERIF, wrapEstimated } from '@/core/vector';
import {
  circle,
  createRandom,
  fitSize,
  line,
  path,
  polygon,
  rect,
  smooth,
  star,
  text,
} from '@/core/vector/kit';
import { HAND_FONT, paperSheet, signature, squareSeal } from '@/core/vector/paper';
import { BODY, type BodyMark, type MedicalDoc, type Wound } from './model';
import { flagOf, pairs, WOUND_LABEL } from './strings';

const PAD = 36;
const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;
const serif = { family: PICTURE_SERIF } as const;
const mid = { anchor: 'middle' } as const;

/** 人體的外框（一半，x 是離中線的距離；500 × 900 裡中線在 250） */
const HALF: readonly (readonly [number, number])[] = [
  [0, 38],
  [30, 42],
  [45, 66],
  [46, 98],
  [36, 130],
  [24, 150],
  [24, 172],
  [44, 186],
  [84, 196],
  [108, 218],
  [116, 262],
  [122, 330],
  [134, 396],
  [142, 440],
  [156, 476],
  [154, 500],
  [140, 506],
  [128, 486],
  [118, 446],
  [104, 394],
  [92, 334],
  [84, 284],
  [80, 340],
  [76, 392],
  [84, 440],
  [88, 520],
  [82, 600],
  [74, 660],
  [72, 720],
  [62, 792],
  [58, 832],
  [74, 856],
  [66, 868],
  [36, 866],
  [30, 836],
  [30, 790],
  [26, 720],
  [26, 660],
  [20, 590],
  [12, 500],
  [0, 474],
];
function figure(cx: number, back: boolean, ink: string): Shape[] {
  const right = HALF.map(([x, y]) => [cx + x, y] as const);
  const left = [...HALF]
    .reverse()
    .slice(1, -1)
    .map(([x, y]) => [cx - x, y] as const);
  const thin = { stroke: ink, width: 1.8, opacity: 0.45, cap: 'round' } as const;
  return [
    path(smooth([...right, ...left], true), {
      fill: '#ffffff',
      stroke: ink,
      width: 3,
      join: 'round',
      opacity: 0.9,
    }),
    ...(back
      ? [
          path(`M${cx} 190V430`, { ...thin, dash: [7, 7] }),
          path(
            `M${cx - 58} 232Q${cx - 30} 262 ${cx - 36} 300M${cx + 58} 232Q${cx + 30} 262 ${cx + 36} 300`,
            thin,
          ),
          path(`M${cx - 62} 470Q${cx - 34} 496 ${cx} 470Q${cx + 34} 496 ${cx + 62} 470`, thin),
        ]
      : [
          path(`M${cx - 15} 84h10M${cx + 5} 84h10M${cx} 92v16M${cx - 11} 122q11 6 22 0`, thin),
          path(`M${cx - 62} 212Q${cx - 28} 206 ${cx} 220Q${cx + 28} 206 ${cx + 62} 212`, thin),
          path(
            `M${cx - 66} 292Q${cx - 36} 312 ${cx - 6} 292M${cx + 66} 292Q${cx + 36} 312 ${cx + 6} 292`,
            thin,
          ),
          circle(cx, 392, 3, { fill: ink, opacity: 0.5 }),
          path(`M${cx - 56} 446Q${cx - 24} 478 ${cx} 484Q${cx + 24} 478 ${cx + 56} 446`, thin),
        ]),
    path(`M${cx - 66} 650q18 10 34 0M${cx + 32} 650q18 10 34 0`, thin),
  ];
}
function wound(kind: Wound, x: number, y: number, seed: string, color: string): Shape[] {
  const r = createRandom(`wound-${seed}`);
  const p = { stroke: color, width: 3.2, cap: 'round' } as const;
  if (kind === 'cut')
    return [
      path(
        `M${x - 3} ${y - 30}Q${x + 6} ${y} ${x - 2} ${y + 30}M${x - 9} ${y - 16}l17 -3M${x - 7} ${y}l17 -2M${x - 9} ${y + 16}l16 -2`,
        p,
      ),
    ];
  if (kind === 'bruise')
    return [
      path(
        smooth(
          Array.from({ length: 9 }, (_, i) => {
            const a = (i / 9) * Math.PI * 2;
            const q = r.range(17, 27);
            return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8] as const;
          }),
          true,
        ),
        { fill: '#5b4a86', opacity: 0.35 },
      ),
      path(Array.from({ length: 6 }, (_, i) => `M${x - 18 + i * 6} ${y + 12}l8 -24`).join(''), {
        ...p,
        width: 2,
      }),
    ];
  if (kind === 'burn')
    return [
      path(polygon(star(x, y, 27, 11, 0.7)), { fill: color, opacity: 0.22 }),
      path(polygon(star(x, y, 27, 11, 0.7)), { ...p, width: 2 }),
      ...Array.from({ length: 7 }, () =>
        circle(x + r.range(-13, 13), y + r.range(-13, 13), 2, { fill: color }),
      ),
    ];
  if (kind === 'bite')
    return [-1, 1].flatMap((s) =>
      Array.from({ length: 7 }, (_, i): Shape => {
        const a = ((i - 3) / 3) * 1.05;
        return path(
          `M${x + Math.sin(a) * 23 - 2} ${y + s * (5 + Math.cos(a) * 15)}l4 0l-2 ${s * 7}Z`,
          { fill: color },
        );
      }),
    );
  if (kind === 'mark')
    return [
      circle(x, y, 22, { ...p, width: 2.4 }),
      path(polygon(star(x, y, 22, 3)), { ...p, width: 2.4 }),
      circle(x, y, 5, { fill: color }),
    ];
  return [
    circle(x, y, 23, { ...p, dash: [7, 6] }),
    text('?', x, y + 1, 27, { ...mid, weight: 700, fill: color }),
  ];
}
/** 人體圖（1000 × 900） */
export function bodyShapes(d: Pick<MedicalDoc, 'marks' | 'ink' | 'accent'>): Shape[] {
  return [
    ...figure(250, false, d.ink),
    ...figure(750, true, d.ink),
    text('正面', 250, 890, 22, { ...mid, fill: d.ink }),
    text('背面', 750, 890, 22, { ...mid, fill: d.ink }),
    ...['右', '左', '左', '右'].map((t, i) =>
      text(t, [88, 412, 588, 912][i]!, 130, 20, { ...mid, fill: d.ink, opacity: 0.6 }),
    ),
    ...d.marks.flatMap((m, i): Shape[] => {
      const side = m.x % 500 < 250 ? -1 : 1;
      const [nx, ny] = [
        Math.min(BODY.w - 24, Math.max(24, m.x + side * 96)),
        Math.max(20, m.y - 26),
      ];
      return [
        ...wound(m.kind, m.x, m.y, m.id, d.accent),
        line(m.x + side * 26, m.y - 6, nx - side * 17, ny, { stroke: d.accent, width: 1.8 }),
        circle(nx, ny, 17, { fill: '#ffffff', stroke: d.accent, width: 2.4 }),
        text(String(i + 1), nx, ny + 1, 21, { ...mid, weight: 700, fill: d.accent }),
      ];
    }),
  ];
}
/** 表格：一列 cols 格，每格「欄位｜內容」；回傳高度 */
function fieldTable(
  d: MedicalDoc,
  x: number,
  y: number,
  w: number,
  cols: number,
): { items: Shape[]; h: number } {
  const list = pairs(d.fields);
  const row = 58;
  const rows = Math.ceil(list.length / cols);
  const cw = w / cols;
  const pen = { stroke: d.ink, width: 1.6 } as const;
  const items: Shape[] = [];
  for (const [i, [k = '', v = '']] of list.entries()) {
    const cx = x + (i % cols) * cw;
    const cy = y + Math.floor(i / cols) * row;
    const kw = Math.min(cw * 0.42, 22 * [...k].length + 28);
    items.push(
      rect(cx, cy, cw, row, pen),
      rect(cx, cy, kw, row, { fill: d.ink, opacity: 0.07 }),
      line(cx + kw, cy, cx + kw, cy + row, pen),
      text(k, cx + kw / 2, cy + row / 2 + 1, fitSize(k, 21, kw - 12), {
        ...mid,
        weight: 700,
        fill: d.ink,
      }),
      text(v, cx + kw + 14, cy + row / 2 + 1, fitSize(v, 29, cw - kw - 22), {
        family: HAND,
        fill: d.ink,
      }),
    );
  }
  return { items, h: rows * row };
}
/** 段落：【標題】與手寫的內容 */
function paragraphs(
  t: string,
  x: number,
  y: number,
  w: number,
  bottom: number,
  d: MedicalDoc,
  max = 28,
): { items: Shape[]; y: number } {
  const lay = (size: number) => {
    const items: Shape[] = [];
    let at = y;
    for (const raw of t.trim().split('\n')) {
      const head = /^\s*【(.+?)】\s*$/.exec(raw);
      if (head) {
        at += size * 0.5;
        items.push(
          rect(x, at - 1, 7, size + 2, { fill: d.accent }),
          text(head[1]!, x + 18, at + size / 2, size * 0.92, { weight: 700, fill: d.ink }),
        );
        at += size * 1.55;
      } else
        for (const l of wrapEstimated(raw, size, w - 24)) {
          items.push(
            text(l, x + 18, at + size / 2, size, { family: HAND, fill: d.ink }),
            line(x + 14, at + size * 1.2, x + w, at + size * 1.2, {
              stroke: d.ink,
              width: 0.8,
              opacity: 0.22,
            }),
          );
          at += size * 1.5;
        }
    }
    return { items, y: at };
  };
  for (let size = max; ; size--) {
    const out = lay(size);
    if (out.y <= bottom || size <= 13) return out;
  }
}
const letterhead = (d: MedicalDoc, w: number): Shape[] => [
  path(`M80 82h20v-20h22v20h20v22h-20v20h-22v-20h-20Z`, { fill: d.accent }),
  text(d.hospital.trim(), 162, 94, fitSize(d.hospital.trim(), 36, w - 560), {
    ...serif,
    weight: 700,
    fill: d.ink,
  }),
  text(d.number.trim(), w - 70, 94, fitSize(d.number.trim(), 23, 330), {
    anchor: 'end',
    fill: d.ink,
  }),
  line(70, 138, w - 70, 138, { stroke: d.ink, width: 4 }),
  line(70, 145, w - 70, 145, { stroke: d.ink, width: 1.4 }),
  text(
    [...d.title.trim()].join('　'),
    w / 2,
    196,
    fitSize([...d.title.trim()].join('　'), 46, w - 200),
    { ...mid, ...serif, weight: 700, fill: d.ink },
  ),
];
const stampShapes = (d: MedicalDoc, x: number, y: number): Shape[] => {
  const t = d.stamp.trim();
  if (!t) return [];
  const w = 40 + [...t].length * 62;
  return [
    {
      type: 'group',
      x,
      y,
      rotate: -11,
      opacity: 0.8,
      items: [
        rect(-w / 2, -44, w, 88, { stroke: d.accent, width: 7, radius: 8 }),
        text(t, 0, 2, 56, { ...mid, weight: 700, fill: d.accent, ...serif }),
      ],
    },
  ];
};
const footer = (d: MedicalDoc, w: number, y: number, role: string): Shape[] => [
  text(role, w - 440, y, 23, { fill: d.ink, weight: 700 }),
  line(w - 350, y + 24, w - 74, y + 24, { stroke: d.ink, width: 1.4 }),
  ...signature(d.doctor, w - 212, y - 6, fitSize(d.doctor, 44, 250), d.ink, d.seed),
  text(d.date.trim(), 80, y, 24, { fill: d.ink, family: HAND }),
];
const [W, H] = [1080, 1520];
/** 結論的框 */
const resultBox = (d: MedicalDoc, y: number, label: string): Shape[] => {
  const t = d.result.trim();
  if (!t) return [];
  const lines = wrapEstimated(t, 27, W - 330).slice(0, 2);
  return [
    rect(70, y, W - 140, 96, { stroke: d.ink, width: 2.4 }),
    text(label, 92, y + 48, 25, { weight: 700, fill: d.ink }),
    ...lines.map((l, i) =>
      text(l, 200, y + 48 + (i - (lines.length - 1) / 2) * 38, 27, {
        family: HAND,
        fill: d.accent,
      }),
    ),
  ];
};
/** 人體圖在紙上的位置與倍率 */
export const BODY_AT = { x: 70, y: 0, k: 0.62 };
export const bodyTop = (d: MedicalDoc): number =>
  236 + Math.ceil(pairs(d.fields).length / 2) * 58 + 24;
function chart(d: MedicalDoc): Shape[] {
  const f = fieldTable(d, 70, 240, W - 140, 3);
  return [
    ...letterhead(d, W),
    ...f.items,
    ...paragraphs(d.body, 70, 240 + f.h + 34, W - 140, H - 280, d, 40).items,
    ...resultBox(d, H - 254, '備註'),
    ...stampShapes(d, W - 210, 250 + f.h + 60),
    ...footer(d, W, H - 96, '主治醫師'),
  ];
}
function autopsy(d: MedicalDoc): Shape[] {
  const f = fieldTable(d, 70, 236, W - 140, 2);
  const y = bodyTop(d);
  const bw = BODY.w * BODY_AT.k;
  const bh = BODY.h * BODY_AT.k;
  const nx = 70 + bw + 22;
  const nw = W - 70 - nx;
  const items: Shape[] = [];
  let at = y + 58;
  for (const [i, m] of d.marks.entries()) {
    const lines = wrapEstimated(m.note.trim() || WOUND_LABEL[m.kind], 21, nw - 62);
    if (at + lines.length * 28 > y + bh) break;
    items.push(
      circle(nx + 25, at + 12, 14, { stroke: d.accent, width: 2 }),
      text(String(i + 1), nx + 25, at + 13, 17, { ...mid, weight: 700, fill: d.accent }),
    );
    for (const l of lines) {
      items.push(text(l, nx + 50, at + 13, 21, { family: HAND, fill: d.ink }));
      at += 28;
    }
    at += 12;
  }
  return [
    ...letterhead(d, W),
    ...f.items,
    rect(70, y, W - 140, bh + 14, { stroke: d.ink, width: 1.6 }),
    line(nx, y, nx, y + bh + 14, { stroke: d.ink, width: 1.6 }),
    { type: 'group', x: BODY_AT.x, y: y + 4, scale: BODY_AT.k, items: bodyShapes(d) },
    text('傷痕與記號', nx + 16, y + 30, 23, { weight: 700, fill: d.ink }),
    ...items,
    ...paragraphs(d.body, 70, y + bh + 34, W - 140, H - 262, d, 26).items,
    ...resultBox(d, H - 244, '結論'),
    ...stampShapes(d, W - 230, y + bh + 100),
    ...footer(d, W, H - 92, '簽章'),
  ];
}
function lab(d: MedicalDoc): Shape[] {
  const f = fieldTable(d, 70, 236, W - 140, 3);
  const top = 236 + f.h + 36;
  const rows = pairs(d.body, 20);
  const row = Math.min(80, (H - 300 - top - 54) / Math.max(1, rows.length));
  const xs = [92, 470, 690, 850];
  const items: Shape[] = [
    rect(70, top, W - 140, 50, { fill: d.accent }),
    ...['檢驗項目', '結果', '單位', '參考值'].map((t, i) =>
      text(t, xs[i]!, top + 26, 24, { weight: 700, fill: '#ffffff' }),
    ),
  ];
  for (const [i, r] of rows.entries()) {
    const y = top + 50 + i * row;
    const flag = flagOf(r[1] ?? '', r[3] ?? '');
    const odd = flag !== 0 || (!/\d/.test(r[1] ?? '') && !!r[1]);
    const color = odd ? '#c0271f' : d.ink;
    if (i % 2) items.push(rect(70, y, W - 140, row, { fill: d.accent, opacity: 0.07 }));
    for (const [k, v] of r.slice(0, 4).entries())
      items.push(
        text(v, xs[k]!, y + row / 2, fitSize(v, 26, [360, 180, 150, 150][k]!), {
          fill: k === 1 ? color : d.ink,
          weight: k === 1 ? 700 : 400,
        }),
      );
    if (flag)
      items.push(
        path(
          flag > 0
            ? `M642 ${y + row / 2 + 9}V${y + row / 2 - 9}m-7 7l7 -8l7 8`
            : `M642 ${y + row / 2 - 9}V${y + row / 2 + 9}m-7 -7l7 8l7 -8`,
          { stroke: color, width: 3.4, cap: 'round', join: 'round' },
        ),
      );
    items.push(line(70, y + row, W - 70, y + row, { stroke: d.ink, width: 0.8, opacity: 0.35 }));
  }
  return [
    ...letterhead(d, W),
    ...f.items,
    ...items,
    ...resultBox(d, H - 250, '備註'),
    ...stampShapes(d, W - 190, 180),
    ...footer(d, W, H - 94, '報告者'),
  ];
}
const [BW, BH] = [820, 1180];
function bag(d: MedicalDoc): Shape[] {
  const list = pairs(d.fields, 6);
  const rows = pairs(d.body, 6);
  const items: Shape[] = [
    rect(40, 40, BW - 80, BH - 80, { stroke: d.ink, width: 5, radius: 18 }),
    text(
      [...d.title.trim()].join('　'),
      BW / 2,
      128,
      fitSize([...d.title.trim()].join('　'), 84, BW - 200),
      { ...mid, weight: 700, fill: d.ink, ...serif },
    ),
    line(40, 200, BW - 40, 200, { stroke: d.ink, width: 3 }),
    text(d.number.trim(), BW - 66, 228, 20, { anchor: 'end', fill: d.ink }),
  ];
  let y = 262;
  for (const [k = '', v = ''] of list) {
    items.push(
      text(k, 80, y + 20, 27, { weight: 700, fill: d.ink }),
      text(v, 250, y + 18, fitSize(v, 38, BW - 330), { family: HAND, fill: '#23262b' }),
      line(240, y + 46, BW - 80, y + 46, { stroke: d.ink, width: 1.4 }),
    );
    y += 72;
  }
  y += 16;
  const rh = Math.min(76, (BH - 300 - y) / Math.max(1, rows.length));
  rows.forEach(([k = '', v = ''], i) => {
    const cy = y + (i + 0.5) * rh;
    items.push(
      rect(80, cy - rh / 2 + 5, BW - 160, rh - 10, { stroke: d.ink, width: 1.4, radius: 8 }),
      text(k, 100, cy, fitSize(k, 27, 210), { weight: 700, fill: d.ink }),
      text(v, 322, cy, fitSize(v, 27, BW - 430), { family: HAND, fill: '#23262b' }),
    );
  });
  const note = wrapEstimated(d.result.trim(), 24, BW - 180).slice(0, 2);
  items.push(
    ...note.map((l, i) =>
      text(l, BW / 2, BH - 252 + i * 34, 24, { ...mid, weight: 700, fill: d.accent }),
    ),
    line(40, BH - 188, BW - 40, BH - 188, { stroke: d.ink, width: 3 }),
    path(`M74 ${BH - 128}h15v-15h17v15h15v17h-15v15h-17v-15h-15Z`, { fill: d.accent }),
    text(d.hospital.trim(), 140, BH - 130, fitSize(d.hospital.trim(), 36, 420), {
      weight: 700,
      fill: d.ink,
      ...serif,
    }),
    text(d.date.trim(), 140, BH - 82, 22, { fill: d.ink, family: HAND }),
    ...squareSeal(
      d.doctor
        .replace(/^.*[　]/, '')
        .replace(/\s/g, '')
        .slice(0, 4),
      BW - 128,
      BH - 116,
      82,
      d.accent,
      -4,
    ),
    ...stampShapes(d, BW - 200, 330),
  );
  return items;
}
export function medicalPicture(d: MedicalDoc): Picture {
  const [w, h] = d.kind === 'bag' ? [BW, BH] : [W, H];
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
          { color: d.paper, wear: d.wear, seed: `${d.kind}${d.seed}`, folds: d.kind !== 'bag' },
          { chart, autopsy, lab, bag }[d.kind](d),
        ),
      },
    ],
  };
}
/** 人體圖的座標 → 整張圖的座標 */
export const markAt = (d: MedicalDoc, m: Pick<BodyMark, 'x' | 'y'>): [number, number] => [
  PAD + BODY_AT.x + m.x * BODY_AT.k,
  PAD + bodyTop(d) + 4 + m.y * BODY_AT.k,
];
export const toBody = (d: MedicalDoc, x: number, y: number): [number, number] => [
  Math.round(Math.min(BODY.w, Math.max(0, (x - PAD - BODY_AT.x) / BODY_AT.k))),
  Math.round(Math.min(BODY.h, Math.max(0, (y - PAD - bodyTop(d) - 4) / BODY_AT.k))),
];
