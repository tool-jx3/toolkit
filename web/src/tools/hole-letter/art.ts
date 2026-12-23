import { PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import { circle, createRandom, line, linear, mix, num, path, rect, text } from '@/core/vector/kit';
import { paperSheet } from '@/core/vector/paper';
import type { HoleDoc, Mask, Paper } from './model';
import type { Plan } from './rules';

export const CELL = 52;
const PAD = 84;
const PAPER: Record<Paper, { color: string; ink: string; rule: string | null }> = {
  old: { color: '#f0e4c6', ink: '#35281a', rule: null },
  white: { color: '#fbfaf6', ink: '#23262c', rule: null },
  blue: { color: '#f6f8f8', ink: '#223350', rule: '#a9c0d6' },
};
const MASK: Record<Mask, { a: string; b: string; line: string; ink: string }> = {
  black: { a: '#2b2c31', b: '#1b1c20', line: '#0c0c0e', ink: '#d8d8dc' },
  wood: { a: '#b98a58', b: '#96693c', line: '#5f3f20', ink: '#3a240f' },
  card: { a: '#cdab7c', b: '#b9945f', line: '#80603a', ink: '#402c14' },
};
/** 一列（直書時是一行）與下一列的距離 */
const LINE = CELL * 1.36;
export interface Frame {
  width: number;
  height: number;
  /** 第 i 格的中心 */
  at: (i: number) => [number, number];
}
export function frameOf(d: Pick<HoleDoc, 'vertical'>, p: Plan): Frame {
  const { cols, rows } = p.grid;
  const long = cols * CELL + PAD * 2;
  const deep = Math.max(4, rows) * LINE + PAD * 2 - (LINE - CELL);
  const width = d.vertical ? deep : long;
  const height = d.vertical ? long : deep;
  return {
    width,
    height,
    at: (i) => {
      const a = PAD + ((i % cols) + 0.5) * CELL;
      const b = PAD + Math.floor(i / cols) * LINE + CELL / 2;
      return d.vertical ? [width - b, a] : [a, b];
    },
  };
}
const VERTICAL: Record<string, string> = { '「': '﹁', '」': '﹂', '（': '︵', '）': '︶' };
export function letterShapes(d: HoleDoc, p: Plan, f: Frame): Shape[] {
  const c = PAPER[d.paper];
  const { cols, rows } = p.grid;
  const rules: Shape[] = c.rule
    ? Array.from({ length: Math.max(4, rows) }, (_, i) => {
        const b = PAD + i * LINE + CELL * 1.12;
        return d.vertical
          ? line(f.width - b, PAD * 0.7, f.width - b, f.height - PAD * 0.7, {
              stroke: c.rule!,
              width: 2,
            })
          : line(PAD * 0.7, b, f.width - PAD * 0.7, b, { stroke: c.rule!, width: 2 });
      })
    : [];
  return paperSheet(
    f.width,
    f.height,
    { color: c.color, wear: d.wear, seed: `hole-${cols}`, folds: true },
    [
      ...rules,
      ...p.grid.cells.flatMap((ch, i): Shape[] => {
        if (!ch.trim()) return [];
        const [x, y] = f.at(i);
        const dot = d.vertical && '，。、'.includes(ch);
        return [
          text(
            d.vertical ? (VERTICAL[ch] ?? ch) : ch,
            x + (dot ? CELL * 0.5 : 0),
            y - (dot ? CELL * 0.4 : 0),
            CELL * 0.76,
            {
              anchor: 'middle',
              fill: c.ink,
              family: PICTURE_SERIF,
              ...(d.vertical && '—…～'.includes(ch) ? { rotate: 90 } : {}),
            },
          ),
        ];
      }),
    ],
  );
}
/** 紙板：外框是順時針、洞是逆時針，中間就空出來 */
export function maskShapes(d: HoleDoc, p: Plan, f: Frame): Shape[] {
  const c = MASK[d.mask];
  const { width: w, height: h } = f;
  const r = CELL * 0.52;
  const hole = (x: number, y: number) =>
    d.shape === 'round'
      ? `M${num(x - r)} ${num(y)}A${num(r)} ${num(r)} 0 1 0 ${num(x + r)} ${num(y)}A${num(r)} ${num(r)} 0 1 0 ${num(x - r)} ${num(y)}Z`
      : `M${num(x - r)} ${num(y - r)}V${num(y + r)}H${num(x + r)}V${num(y - r)}Z`;
  const holes = p.holes.map((q) => f.at(q.at));
  const edge = holes.map(([x, y]) => hole(x, y)).join('');
  const rnd = createRandom('mask-grain');
  const grain =
    d.mask === 'wood'
      ? Array.from({ length: 34 }, () => {
          const y = rnd.range(0, h);
          return `M0 ${num(y)}Q${num(w * 0.3)} ${num(y + rnd.signed() * 14)} ${num(w * 0.6)} ${num(y)}T${num(w)} ${num(y + rnd.signed() * 8)}`;
        }).join('')
      : '';
  return [
    {
      type: 'group',
      clip: `M0 0H${num(w)}V${num(h)}H0Z${edge}`,
      items: [
        rect(0, 0, w, h, { fill: linear(0, 0, w, h, [0, c.a], [1, c.b]) }),
        ...(grain ? [path(grain, { stroke: c.line, width: 2, opacity: 0.28 })] : []),
        rect(3, 3, w - 6, h - 6, { stroke: mix(c.a, '#ffffff', 0.25), width: 3, opacity: 0.5 }),
        ...(p.inOrder
          ? []
          : holes.map(([x, y], i) =>
              text(String(i + 1), x - r - 3, y - r - 9, 19, {
                anchor: 'middle',
                weight: 700,
                fill: c.ink,
              }),
            )),
      ],
    },
    ...holes.map(([x, y]) => path(hole(x, y), { stroke: c.line, width: 3 })),
    /* 上面的角剪掉一塊：看得出哪邊朝上 */
    circle(26, 26, 9, { fill: c.ink, opacity: 0.75 }),
  ];
}
export function letterPicture(d: HoleDoc, p: Plan): Picture {
  const f = frameOf(d, p);
  return { width: f.width, height: f.height, items: letterShapes(d, p, f) };
}
export function maskPicture(d: HoleDoc, p: Plan): Picture {
  const f = frameOf(d, p);
  return { width: f.width, height: f.height, items: maskShapes(d, p, f) };
}
export function answerPicture(d: HoleDoc, p: Plan): Picture {
  const f = frameOf(d, p);
  return {
    width: f.width,
    height: f.height,
    items: [...letterShapes(d, p, f), ...maskShapes(d, p, f)],
  };
}
/** 印在紙上：兩張一樣大、放在一樣的位置，紙板的洞是要剪掉的線 */
export const A4 = { width: 210, height: 297 };
export function printPages(d: HoleDoc, p: Plan): { size: typeof A4; pictures: Picture[] } {
  const f = frameOf(d, p);
  const size = f.width > f.height ? { width: 297, height: 210 } : A4;
  const W = size.width * 8;
  const H = size.height * 8;
  const k = Math.min((W - 160) / f.width, (H - 160) / f.height);
  const page = (items: Shape[]): Picture => ({
    width: W,
    height: H,
    background: '#ffffff',
    items: [
      {
        type: 'group',
        x: (W - f.width * k) / 2,
        y: (H - f.height * k) / 2,
        scale: k,
        items: [
          ...items,
          rect(0, 0, f.width, f.height, { stroke: '#999999', width: 2, dash: [14, 10] }),
        ],
      },
    ],
  });
  return {
    size,
    pictures: [page(letterShapes(d, p, f)), page(maskShapes({ ...d, mask: 'card' }, p, f))],
  };
}
