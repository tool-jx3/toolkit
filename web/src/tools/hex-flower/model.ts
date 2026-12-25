import { type RollTable, weightsOf } from '@/core/rolltable';
import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { cellsOf, PRESETS } from './presets';

export const TOOL_ID = 'hex-flower';
export const EDGES = ['wrap', 'stay'] as const;
export type Edge = (typeof EDGES)[number];
export interface Cell {
  text: string;
  color: string;
}
export interface Step {
  id: string;
  a: number;
  b: number;
  from: number;
  to: number;
}
export interface FlowerDoc {
  title: string;
  cells: Cell[];
  at: number;
  edge: Edge;
  log: Step[];
  /** 每走一步算什麼 */
  unit: string;
}
export const MAX_LOG = 200;

/** 把一張隨機表放進十九格：至少各一格（最多十九項），剩下的格子照機會大小分 */
export function fillFrom(d: FlowerDoc, t: RollTable): void {
  const w = weightsOf(t).slice(0, HEXES.length);
  const share = w.map(() => 1);
  for (let left = HEXES.length - w.length; left > 0; left--) {
    let best = 0;
    for (let i = 1; i < w.length; i++) if (w[i]! / share[i]! > w[best]! / share[best]!) best = i;
    share[best]!++;
  }
  /* 輪流放，同一項才不會擠在一起 */
  const order: number[] = [];
  while (order.length < HEXES.length && w.length)
    for (let i = 0; i < w.length; i++) if (share[i]!-- > 0) order.push(i);
  order.forEach((k, i) => {
    d.cells[i]!.text = Array.from(t.lines[k]!.text.replace(/\s+/g, ' ')).slice(0, 24).join('');
  });
  d.title = t.name.slice(0, 40) || d.title;
  d.log = [];
}

/** 十九格的位置：由上往下、由左往右（軸座標；六角形的平邊朝上） */
export const HEXES: readonly (readonly [q: number, r: number])[] = Array.from(
  { length: 5 },
  (_, i) => i - 2,
)
  .flatMap((q) =>
    Array.from({ length: 5 }, (_, i) => i - 2).flatMap((r) =>
      Math.abs(q + r) <= 2 ? [[q, r] as const] : [],
    ),
  )
  .sort((a, b) => a[1] * 2 + a[0] - (b[1] * 2 + b[0]) || a[0] - b[0]);
export const indexOf = (q: number, r: number): number =>
  HEXES.findIndex((h) => h[0] === q && h[1] === r);
/** 六個方向與 2d6 的點數（順時針，從正上方開始） */
export const DIRS = [
  { name: '上', q: 0, r: -1, rolls: [12] },
  { name: '右上', q: 1, r: -1, rolls: [2, 3] },
  { name: '右下', q: 1, r: 0, rolls: [4, 5] },
  { name: '下', q: 0, r: 1, rolls: [6, 7] },
  { name: '左下', q: -1, r: 1, rolls: [8, 9] },
  { name: '左上', q: -1, r: 0, rolls: [10, 11] },
] as const;
export const dirOf = (sum: number): number =>
  DIRS.findIndex((d) => (d.rolls as readonly number[]).includes(sum));
/** 往那個方向走一格；走出去時從對面回來（wrap），或留在原地（stay） */
export function move(at: number, dir: number, edge: Edge): number {
  const [q, r] = HEXES[at]!;
  const d = DIRS[dir]!;
  const next = indexOf(q + d.q, r + d.r);
  if (next >= 0) return next;
  if (edge === 'stay') return at;
  /* 反方向一路走到底 */
  let [x, y] = [q, r];
  while (indexOf(x - d.q, y - d.r) >= 0) {
    x -= d.q;
    y -= d.r;
  }
  return indexOf(x, y);
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export function roll(d: Pick<FlowerDoc, 'at' | 'edge'>, rng: () => number = Math.random): Step {
  const [a, b] = [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)];
  return { id: uid(), a, b, from: d.at, to: move(d.at, dirOf(a + b), d.edge) };
}
export const initialDoc = (): FlowerDoc => ({
  title: '北谷的天氣',
  cells: cellsOf(PRESETS.weather.cells),
  at: 9,
  edge: 'wrap',
  log: [],
  unit: '天',
});
export function normalize(raw: unknown): FlowerDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const cells = Array.isArray(d.cells) ? asArray(d.cells) : null;
  const seen = new Set<string>();
  return {
    title: asText(d.title, f.title, 40),
    cells: f.cells.map((c, i) => {
      if (!cells) return c;
      const r = asRecord(cells[i]);
      return { text: asText(r.text, '', 24), color: asHex(r.color, '#d9d4c7') };
    }),
    at: asInt(d.at, f.at, 0, 18),
    edge: asOneOf(d.edge, EDGES, 'wrap'),
    log: asArray(d.log)
      .slice(-MAX_LOG)
      .map((v) => {
        const r = asRecord(v);
        let id = asText(r.id, '', 40) || uid();
        if (seen.has(id)) id = uid();
        seen.add(id);
        return {
          id,
          a: asInt(r.a, 1, 1, 6),
          b: asInt(r.b, 1, 1, 6),
          from: asInt(r.from, 0, 0, 18),
          to: asInt(r.to, 0, 0, 18),
        };
      }),
    unit: asText(d.unit, f.unit, 6),
  };
}
export const tool = createDocTool<FlowerDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const logText = (d: FlowerDoc): string =>
  d.log
    .map(
      (s, i) =>
        `第 ${i + 1} ${d.unit.trim() || '步'}：${d.cells[s.to]?.text.trim() || `第 ${s.to + 1} 格`}（${s.a}＋${s.b}＝${s.a + s.b}，${DIRS[dirOf(s.a + s.b)]!.name}）`,
    )
    .join('\n');
