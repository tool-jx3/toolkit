import {
  asArray,
  asBool,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { CURVES, type Curve, type Grid, ORDERS, type Order } from './rules';

export const TOOL_ID = 'chart-maker';
export const KINDS = [
  'bar',
  'hbar',
  'race',
  'line',
  'area',
  'combo',
  'pie',
  'radar',
  'radial',
  'waffle',
  'treemap',
  'slope',
  'heatmap',
] as const;
export type Kind = (typeof KINDS)[number];
export const LOOKS = [
  'news',
  'paper',
  'parchment',
  'terminal',
  'neon',
  'slide',
  'blood',
  'occult',
  'chalk',
  'blueprint',
] as const;
export type LookId = (typeof LOOKS)[number];
export const SIZES = ['wide', 'classic', 'square', 'tall'] as const;
export type SizeId = (typeof SIZES)[number];
export const SIZE: Record<SizeId, readonly [number, number]> = {
  wide: [1280, 720],
  classic: [1200, 900],
  square: [1080, 1080],
  tall: [1080, 1350],
};
export const FILLS = ['solid', 'gradient', 'hatch', 'duotone', 'cap', 'dots'] as const;
export type Fill = (typeof FILLS)[number];
export const STACKS = ['group', 'stack', 'percent'] as const;
export type Stack = (typeof STACKS)[number];
export const DOTS = ['none', 'dot', 'ring'] as const;
export const GRIDS = ['lines', 'dots', 'none'] as const;
export const CELLS = ['square', 'dot', 'person'] as const;
export type Cell = (typeof CELLS)[number];

export interface Row {
  id: string;
  name: string;
  /** 空白＝用風格的顏色 */
  color: string;
}
export interface Col {
  id: string;
  name: string;
  color: string;
  /** 「直條＋折線」裡畫成折線 */
  line: boolean;
  /** 和 rows 一樣長；null 是沒有資料 */
  values: (number | null)[];
  /** 真正的數字；null 是和 values 一樣 */
  after: (number | null)[];
}
export interface ChartDoc {
  kind: Kind;
  look: LookId;
  size: SizeId;
  clear: boolean;
  title: string;
  sub: string;
  source: string;
  rows: Row[];
  cols: Col[];
  /** 只畫一欄的圖表（圓餅、環狀…）畫哪一欄；欄不見了就用第一欄 */
  col: string;
  prefix: string;
  unit: string;
  digits: number;
  stack: Stack;
  fill: Fill;
  curve: Curve;
  dash: boolean;
  dots: (typeof DOTS)[number];
  glow: boolean;
  grid: (typeof GRIDS)[number];
  labels: boolean;
  legend: boolean;
  sort: boolean;
  /** 折線用右邊另一組刻度 */
  rightAxis: boolean;
  hole: number;
  round: number;
  half: boolean;
  cell: Cell;
  auto: boolean;
  min: number;
  max: number;
  limit: { on: boolean; value: number; text: string };
  /** 特別標出來的一列（空白＝沒有） */
  mark: { row: string; text: string };
  /** 過幾秒換成真正的數字 */
  twist: { on: boolean; wait: number; title: string; note: string };
  intro: number;
  hold: number;
  order: Order;
}
export const MAX_ROWS = 24;
export const MAX_COLS = 12;
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newRow = (name: string): Row => ({ id: uid(), name, color: '' });
export const newCol = (name: string, rows: number): Col => ({
  id: uid(),
  name,
  color: '',
  line: false,
  values: Array(rows).fill(null),
  after: Array(rows).fill(null),
});

/* ---------- 改表格（在 edit 裡直接改） ---------- */
export function addRow(d: ChartDoc, name = `第 ${d.rows.length + 1} 筆`): void {
  if (d.rows.length >= MAX_ROWS) return;
  d.rows.push(newRow(name));
  for (const c of d.cols) {
    c.values.push(null);
    c.after.push(null);
  }
}
export function addCol(d: ChartDoc, name = `數列 ${d.cols.length + 1}`): void {
  if (d.cols.length < MAX_COLS) d.cols.push(newCol(name, d.rows.length));
}
export function removeRow(d: ChartDoc, i: number): void {
  if (d.rows.length < 2) return;
  if (d.mark.row === d.rows[i]?.id) d.mark.row = '';
  d.rows.splice(i, 1);
  for (const c of d.cols) {
    c.values.splice(i, 1);
    c.after.splice(i, 1);
  }
}
export function removeCol(d: ChartDoc, i: number): void {
  if (d.cols.length > 1) d.cols.splice(i, 1);
}
/** 換成整張表：同一個位置的顏色與「畫成折線」留著 */
export function setGrid(d: ChartDoc, g: Grid): void {
  const rows = g.rows.slice(0, MAX_ROWS);
  d.rows = rows.map((r, i) => ({
    id: uid(),
    name: r.name.slice(0, 24),
    color: d.rows[i]?.color ?? '',
  }));
  d.cols = g.cols.slice(0, MAX_COLS).map((name, k) => ({
    ...newCol(name.slice(0, 24), rows.length),
    color: d.cols[k]?.color ?? '',
    line: d.cols[k]?.line ?? false,
    values: rows.map((r) => r.values[k] ?? null),
  }));
  d.mark.row = '';
}
/** 列和欄對調（放不下的不動，回傳 false） */
export function transpose(d: ChartDoc): boolean {
  if (d.rows.length > MAX_COLS || d.cols.length > MAX_ROWS) return false;
  const { rows, cols } = d;
  d.rows = cols.map((c) => ({ id: c.id, name: c.name, color: c.color }));
  d.cols = rows.map((r, i) => ({
    id: r.id,
    name: r.name,
    color: r.color,
    line: false,
    values: cols.map((c) => c.values[i] ?? null),
    after: cols.map((c) => c.after[i] ?? null),
  }));
  d.mark.row = '';
  return true;
}
/** 從某一格開始貼一塊數字；超出的列與欄自動加（到上限為止） */
export function pasteBlock(
  d: ChartDoc,
  field: 'values' | 'after',
  row: number,
  col: number,
  block: readonly (readonly (number | null)[])[],
): void {
  while (field === 'values' && d.rows.length < Math.min(MAX_ROWS, row + block.length)) addRow(d);
  const width = Math.max(0, ...block.map((r) => r.length));
  while (field === 'values' && d.cols.length < Math.min(MAX_COLS, col + width)) addCol(d);
  block.forEach((r, i) => {
    r.forEach((v, k) => {
      const c = d.cols[col + k];
      if (c && row + i < d.rows.length) c[field][row + i] = v;
    });
  });
}

/* ---------- 哪一種圖表用哪些設定 ---------- */
/** 顏色跟著列走的（其他跟著欄走） */
export const byRow = (d: Pick<ChartDoc, 'kind'>): boolean =>
  ['race', 'pie', 'radial', 'waffle', 'treemap', 'slope'].includes(d.kind);
/** 只畫一欄的 */
export const oneCol = (k: Kind): boolean => ['pie', 'radial', 'waffle', 'treemap'].includes(k);
export const hasAxis = (k: Kind): boolean => ['bar', 'hbar', 'line', 'area', 'combo'].includes(k);
export const hasFill = (k: Kind): boolean => !['line', 'slope', 'heatmap', 'waffle'].includes(k);
export const hasCurve = (k: Kind): boolean => ['line', 'area', 'combo'].includes(k);
export const canStack = (k: Kind): boolean => ['bar', 'hbar', 'area'].includes(k);

export const initialDoc = (): ChartDoc => ({
  kind: 'combo',
  look: 'news',
  size: 'wide',
  clear: false,
  title: '霧港鎮今年的失蹤人口',
  sub: '每個月的通報人數，和大潮的天數',
  source: '資料來源：霧港鎮警察局',
  rows: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月'].map(
    (name, i) => ({ id: `r${i + 1}`, name, color: '' }),
  ),
  cols: [
    {
      id: 'c1',
      name: '失蹤人數',
      color: '',
      line: false,
      values: [2, 1, 3, 2, 4, 3, 5, 4, 6, 5],
      after: [2, 3, 5, 8, 9, 14, 18, 22, 31, 47],
    },
    {
      id: 'c2',
      name: '大潮天數',
      color: '',
      line: true,
      values: [2, 2, 3, 3, 4, 4, 5, 6, 7, 9],
      after: Array(10).fill(null),
    },
  ],
  col: 'c1',
  prefix: '',
  unit: '',
  digits: 0,
  stack: 'group',
  fill: 'gradient',
  curve: 'smooth',
  dash: false,
  dots: 'ring',
  glow: true,
  grid: 'lines',
  labels: true,
  legend: true,
  sort: false,
  rightAxis: false,
  hole: 55,
  round: 5,
  half: false,
  cell: 'square',
  auto: true,
  min: 0,
  max: 100,
  limit: { on: false, value: 10, text: '警戒線' },
  mark: { row: 'r10', text: '祭典那個月' },
  twist: {
    on: true,
    wait: 2,
    title: '警察局沒有公開的數字',
    note: '通報單被人抽走了，十月其實有 47 個人',
  },
  intro: 2.5,
  hold: 2.5,
  order: 'forward',
});

const hexOrNone = (v: unknown): string =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : '';
const cells = (v: unknown, n: number): (number | null)[] => {
  const list = Array.isArray(v) ? v : [];
  return Array.from({ length: n }, (_, i) => {
    const x: unknown = list[i];
    return typeof x === 'number' && Number.isFinite(x) ? Math.min(1e12, Math.max(-1e12, x)) : null;
  });
};
function withIds<T extends { id: string }>(list: T[]): T[] {
  const seen = new Set<string>();
  for (const x of list) {
    if (!x.id || seen.has(x.id)) x.id = uid();
    seen.add(x.id);
  }
  return list;
}
export function normalize(raw: unknown): ChartDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  const limit = asRecord(d.limit);
  const mark = asRecord(d.mark);
  const twist = asRecord(d.twist);
  const table = asArray(d.rows).length > 0 && asArray(d.cols).length > 0;
  const rows = table
    ? withIds(
        asArray(d.rows)
          .slice(0, MAX_ROWS)
          .map((v) => {
            const r = asRecord(v);
            return {
              id: asText(r.id, '', 40),
              name: asText(r.name, '', 24),
              color: hexOrNone(r.color),
            };
          }),
      )
    : b.rows;
  const cols = table
    ? withIds(
        asArray(d.cols)
          .slice(0, MAX_COLS)
          .map((v) => {
            const c = asRecord(v);
            return {
              id: asText(c.id, '', 40),
              name: asText(c.name, '', 24),
              color: hexOrNone(c.color),
              line: asBool(c.line, false),
              values: cells(c.values, rows.length),
              after: cells(c.after, rows.length),
            };
          }),
      )
    : b.cols;
  const row = asText(mark.row, '', 40);
  return {
    kind: asOneOf(d.kind, KINDS, b.kind),
    look: asOneOf(d.look, LOOKS, b.look),
    size: asOneOf(d.size, SIZES, b.size),
    clear: asBool(d.clear, false),
    title: asText(d.title, b.title, 40),
    sub: asText(d.sub, b.sub, 80),
    source: asText(d.source, b.source, 60),
    rows,
    cols,
    col: asText(d.col, '', 40),
    prefix: asText(d.prefix, '', 6),
    unit: asText(d.unit, '', 6),
    digits: asInt(d.digits, 0, 0, 3),
    stack: asOneOf(d.stack, STACKS, 'group'),
    fill: asOneOf(d.fill, FILLS, b.fill),
    curve: asOneOf(d.curve, CURVES, b.curve),
    dash: asBool(d.dash, false),
    dots: asOneOf(d.dots, DOTS, b.dots),
    glow: asBool(d.glow, b.glow),
    grid: asOneOf(d.grid, GRIDS, b.grid),
    labels: asBool(d.labels, true),
    legend: asBool(d.legend, true),
    sort: asBool(d.sort, false),
    rightAxis: asBool(d.rightAxis, false),
    hole: asInt(d.hole, b.hole, 0, 80),
    round: asInt(d.round, b.round, 0, 30),
    half: asBool(d.half, false),
    cell: asOneOf(d.cell, CELLS, 'square'),
    auto: asBool(d.auto, true),
    min: asNumber(d.min, 0, -1e12, 1e12),
    max: asNumber(d.max, 100, -1e12, 1e12),
    limit: {
      on: asBool(limit.on, false),
      value: asNumber(limit.value, b.limit.value, -1e12, 1e12),
      text: asText(limit.text, b.limit.text, 16),
    },
    mark: { row: rows.some((r) => r.id === row) ? row : '', text: asText(mark.text, '', 30) },
    twist: {
      on: asBool(twist.on, false),
      wait: asNumber(twist.wait, b.twist.wait, 0, 10),
      title: asText(twist.title, '', 40),
      note: asText(twist.note, '', 80),
    },
    intro: asNumber(d.intro, b.intro, 0.5, 20),
    hold: asNumber(d.hold, b.hold, 0.5, 10),
    order: asOneOf(d.order, ORDERS, 'forward'),
  };
}
export const tool = createDocTool<ChartDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
