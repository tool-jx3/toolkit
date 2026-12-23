/** 畫登記簿：每種只差版面的數字與字的樣子（印刷、手寫、打字、打卡鐘） */
import {
  estimateTextWidth,
  PICTURE_MONO,
  PICTURE_SERIF,
  type Picture,
  type Shape,
} from '@/core/vector';
import {
  circle,
  createRandom,
  fitSize,
  line,
  mix,
  type Pt,
  path,
  rect,
  shadow,
  smooth,
  text,
} from '@/core/vector/kit';
import { HAND_FONT, paperSheet, roundSeal } from '@/core/vector/paper';
import { type Kind, type LedgerDoc, MAX_ROWS } from './model';
import { parseColumns, parseRows, type Row, S } from './strings';

const HAND = `"${HAND_FONT}", ${PICTURE_SERIF}`;
type Pen = 'hand' | 'type' | 'clock';
interface Layout {
  w: number;
  /** 一列多高、至少幾列 */
  row: number;
  min: number;
  pen: Pen;
  /** 字多大 */
  size: number;
  title: number;
  /** 日期那一欄用蓋的 */
  dated?: boolean;
  /** 表格的直線 */
  rules: boolean;
}
const LAYOUT: Record<Kind, Layout> = {
  library: { w: 820, row: 62, min: 11, pen: 'hand', size: 38, title: 56, dated: true, rules: true },
  hotel: { w: 1400, row: 72, min: 11, pen: 'hand', size: 40, title: 62, rules: true },
  visitor: { w: 1320, row: 68, min: 10, pen: 'hand', size: 35, title: 54, rules: true },
  punch: { w: 640, row: 50, min: 16, pen: 'clock', size: 31, title: 50, rules: true },
  passenger: { w: 1240, row: 58, min: 11, pen: 'type', size: 29, title: 50, rules: false },
};
const PAD = 40;
const MX = 60;
/** 同一個名字是同一種筆跡：用整行裡最長的那一格當種子 */
const handOf = (r: Row): string =>
  r.cells.reduce((a, c) => (/\d/.test(c.text) || c.text.length <= a.length ? a : c.text), '');

export function ledgerPicture(d: LedgerDoc): Picture {
  const L = LAYOUT[d.kind];
  const columns = parseColumns(d.columns);
  const rows = parseRows(d.rows, columns.length, MAX_ROWS);
  const count = Math.max(L.min, rows.length + 1);
  const subs = d.sub.split('\n').filter((l) => l.trim());
  const punch = d.kind === 'punch';
  /* 打孔的卡片，標題往下讓 */
  const down = punch ? 34 : d.kind === 'library' ? 18 : 0;
  const top = 74 + L.title + subs.length * 40 + down;
  const headH = 54;
  const tableH = headH + count * L.row;
  const note = d.note.trim();
  const H = Math.round(top + tableH + (note ? 116 : 62));
  const W = L.w;
  const inner = W - MX * 2;
  const print = mix(d.accent, '#000000', 0.12);
  const rule = mix(d.paper, d.accent, 0.42);
  const need = columns.map(
    (c, i) =>
      40 +
      Math.max(
        estimateTextWidth(c, 25),
        ...rows.map((r) => estimateTextWidth(r.cells[i]!.text, L.size)),
        L.size * 1.6,
      ),
  );
  const total = need.reduce((a, b) => a + b, 0);
  const widths = need.map((n) => (n / total) * inner);
  const xs = widths.map((_, i) => MX + widths.slice(0, i).reduce((a, b) => a + b, 0));
  const y0 = top + headH;
  const jitter = createRandom(`ledger-${d.seed}`);

  const cell = (r: Row, i: number, y: number): Shape[] => {
    const c = r.cells[i]!;
    if (!c.text) return [];
    const x = xs[i]!;
    const w = widths[i]!;
    const color = c.red ? '#b8322a' : d.ink;
    const stamped = L.dated && /^[\d\s./:-]+$/.test(c.text);
    if (L.pen === 'clock' || stamped) {
      const first = L.pen === 'clock' && i === 0;
      const size = fitSize(c.text, L.size * (stamped ? 0.86 : 1), w - 22);
      return [
        text(c.text, x + w / 2, y + jitter.signed() * (first ? 0 : 5), size, {
          anchor: 'middle',
          weight: 700,
          family: PICTURE_MONO,
          fill: first ? print : c.red ? '#b8322a' : stamped ? '#3d3a86' : d.ink,
          opacity: first ? 1 : jitter.range(0.62, 0.92),
          rotate: first ? 0 : jitter.signed() * (stamped ? 3.4 : 1.2),
        }),
      ];
    }
    if (L.pen === 'type')
      return [
        text(c.text, x + 12, y + jitter.signed() * 1.6, fitSize(c.text, L.size, w - 18), {
          family: PICTURE_MONO,
          fill: color,
          opacity: jitter.range(0.78, 0.98),
        }),
      ];
    const h = createRandom(`hand-${handOf(r)}`);
    const tone = c.red ? color : mix(d.ink, ['#101014', '#2c4a8c', '#5a3b22'][h.int(0, 2)]!, 0.45);
    return [
      text(
        c.text,
        x + 14 + h.range(0, 10),
        y + 4 + jitter.signed() * 2.5,
        fitSize(c.text, L.size * h.range(0.86, 1.06), w - 30),
        { family: HAND, fill: tone, rotate: h.signed() * 1.6 + jitter.signed() * 0.5 },
      ),
    ];
  };
  const ring = (y: number): Shape => {
    const last = rows.length;
    const r = createRandom(`ring-${d.seed}-${last}-${y}`);
    const pts: Pt[] = [];
    for (let i = 0; i <= 17; i++) {
      const a = -2.5 + (i / 15.5) * Math.PI * 2;
      const k = 1 + r.signed() * 0.02 + i * 0.003;
      pts.push([
        W / 2 + Math.cos(a) * (inner / 2 + 12) * k,
        y + Math.sin(a) * L.row * 0.5 * (k + 0.06),
      ]);
    }
    return path(smooth(pts), { stroke: '#c0332a', width: 4.6, cap: 'round', opacity: 0.88 });
  };
  const items: Shape[] = [
    ...(punch
      ? [
          rect(0, 0, W, 30, { fill: print }),
          circle(W / 2, 62, 15, { fill: mix(d.paper, '#000000', 0.55) }),
        ]
      : []),
    ...(d.kind === 'library'
      ? [circle(W / 2, 36, 13, { fill: mix(d.paper, '#000000', 0.5) })]
      : []),
    text(d.title, W / 2, 52 + down + L.title / 2, fitSize(d.title, L.title, inner), {
      anchor: 'middle',
      weight: 700,
      fill: L.pen === 'type' ? d.ink : print,
      family: PICTURE_SERIF,
    }),
    ...subs.map((s, i) =>
      text(
        s,
        punch || d.kind === 'library' ? MX : W / 2,
        down + 84 + L.title + i * 40,
        fitSize(s, 26, inner),
        {
          anchor: punch || d.kind === 'library' ? 'start' : 'middle',
          fill: mix(d.ink, d.paper, 0.2),
          family: PICTURE_SERIF,
        },
      ),
    ),
    ...(L.pen === 'type'
      ? []
      : [
          rect(MX, top, inner, headH, {
            fill: d.accent,
            opacity: d.kind === 'visitor' ? 0.9 : 0.14,
          }),
        ]),
    ...columns.map((c, i) =>
      text(
        c,
        L.pen === 'type' ? xs[i]! + 12 : xs[i]! + widths[i]! / 2,
        top + headH / 2 + 1,
        fitSize(c, 25, widths[i]! - 14),
        {
          anchor: L.pen === 'type' ? 'start' : 'middle',
          weight: 700,
          fill: L.pen === 'type' ? d.ink : d.kind === 'visitor' ? '#ffffff' : print,
          family: L.pen === 'type' ? PICTURE_MONO : PICTURE_SERIF,
        },
      ),
    ),
    ...(L.pen === 'type'
      ? [
          line(MX, top, W - MX, top, { stroke: d.ink, width: 3 }),
          line(MX, y0, W - MX, y0, { stroke: d.ink, width: 2 }),
          line(MX, y0 + count * L.row, W - MX, y0 + count * L.row, { stroke: d.ink, width: 3 }),
        ]
      : [
          ...Array.from({ length: count + 1 }, (_, i) =>
            line(MX, y0 + i * L.row, W - MX, y0 + i * L.row, { stroke: rule, width: 1.6 }),
          ),
          rect(MX, top, inner, tableH, { stroke: print, width: 3 }),
        ]),
    ...(L.rules
      ? xs.slice(1).map((x) =>
          line(x, top, x, top + tableH, {
            stroke: d.kind === 'hotel' ? '#c25a50' : rule,
            width: 1.8,
          }),
        )
      : []),
    ...rows.flatMap((r, n): Shape[] => {
      const y = y0 + (n + 0.5) * L.row;
      return [
        ...r.cells.flatMap((_, i) => cell(r, i, y)),
        ...(r.struck
          ? [
              path(
                `M${MX + 12} ${y + jitter.signed() * 5}Q${W / 2} ${y + jitter.signed() * 7} ${W - MX - 14} ${y + jitter.signed() * 6}`,
                { stroke: d.ink, width: 3.6, cap: 'round', opacity: 0.82 },
              ),
            ]
          : []),
        ...(r.ringed ? [ring(y)] : []),
      ];
    }),
    ...(note
      ? [
          text(note, MX + 10, H - 62, fitSize(note, 38, inner - 20), {
            family: HAND,
            fill: '#b8322a',
            rotate: -1.2,
          }),
        ]
      : []),
    ...(d.stamp.trim()
      ? roundSeal(
          sealLines(d.stamp.trim()),
          W - MX - 96,
          y0 + (count - 1.5) * L.row,
          84,
          mix(d.accent, '#5a2a7a', 0.25),
          -13,
        )
      : []),
  ];
  return {
    width: W + PAD * 2,
    height: H + PAD * 2,
    items: [
      ...shadow(PAD + 4, PAD + 6, W - 8, H - 10),
      {
        type: 'group',
        x: PAD,
        y: PAD,
        items: paperSheet(
          W,
          H,
          { color: d.paper, wear: d.wear, seed: `ledger${d.seed}`, folds: d.kind === 'passenger' },
          items,
        ),
      },
    ],
  };
}
/** 圓章分三行：太長時拆成兩行 */
const sealLines = (t: string): [string, string, string] => {
  const parts = t.split(/\s+/);
  if (parts.length > 1) return [parts[0]!, '★', parts.slice(1).join(' ')];
  const c = [...t];
  return c.length > 5 ? [c.slice(0, -3).join(''), '★', c.slice(-3).join('')] : ['', t, ''];
};
export const ledgerText = (d: LedgerDoc): string => {
  const columns = parseColumns(d.columns);
  return [
    d.title.trim() || S.name,
    d.sub.trim(),
    columns.join('　'),
    ...parseRows(d.rows, columns.length, MAX_ROWS).map(
      (r) => r.cells.map((c) => c.text || '—').join('　') + (r.struck ? '（劃掉）' : ''),
    ),
    d.note.trim(),
  ]
    .filter(Boolean)
    .join('\n');
};
