/**
 * 六角格（平的一邊朝上，第 2、4、6…欄低半格）：座標、距離、相鄰、從航線找最短的走法。純函式。
 */
export interface Cell {
  x: number;
  y: number;
}
/** 六角格的半徑（中心到頂點，px） */
export const R = 60;
const H = Math.sqrt(3) * R;

export const centre = (c: Cell): Cell => ({
  x: (1.5 * c.x + 1) * R,
  y: H * (c.y + 0.5 * (c.x & 1) + 0.5),
});
export const mapSize = (cols: number, rows: number): { width: number; height: number } => ({
  width: (1.5 * cols + 0.5) * R,
  height: H * (rows + (cols > 1 ? 0.5 : 0)),
});
/** 第 i 個頂點（右邊開始，順時針） */
export const corner = (c: Cell, i: number, r = R): Cell => {
  const p = centre(c);
  const a = (Math.PI / 3) * i;
  return { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
};

const cube = (c: Cell): [number, number] => [c.x, c.y - (c.x - (c.x & 1)) / 2];
/** 隔幾格 */
export function distance(a: Cell, b: Cell): number {
  const [aq, ar] = cube(a);
  const [bq, br] = cube(b);
  const q = aq - bq;
  const r = ar - br;
  return (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
}
/** 第 i 條邊（頂點 i 到 i+1）外面的那一格 */
export function neighbor(c: Cell, i: number): Cell {
  const odd = c.x & 1;
  const steps: readonly (readonly [number, number])[] = [
    [1, odd ? 1 : 0],
    [0, 1],
    [-1, odd ? 1 : 0],
    [-1, odd ? 0 : -1],
    [0, -1],
    [1, odd ? 0 : -1],
  ];
  const [dx, dy] = steps[i % 6] as readonly [number, number];
  return { x: c.x + dx, y: c.y + dy };
}
/** 座標的寫法：欄、列各兩位數，從 01 開始 */
export const coord = (c: Cell): string =>
  `${String(c.x + 1).padStart(2, '0')}${String(c.y + 1).padStart(2, '0')}`;

export interface Lane {
  a: string;
  b: string;
  days: number;
}
/** 天數最少的走法；走不到回傳 null */
export function shortest(
  lanes: readonly Lane[],
  from: string,
  to: string,
): { stops: string[]; days: number } | null {
  if (from === to) return { stops: [from], days: 0 };
  const best = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  for (;;) {
    let cur: string | undefined;
    for (const [id, v] of best)
      if (!done.has(id) && (cur === undefined || v < (best.get(cur) as number))) cur = id;
    if (cur === undefined) return null;
    if (cur === to) break;
    done.add(cur);
    for (const l of lanes) {
      const next = l.a === cur ? l.b : l.b === cur ? l.a : null;
      if (next === null || done.has(next)) continue;
      const v = (best.get(cur) as number) + l.days;
      if (v < (best.get(next) ?? Number.POSITIVE_INFINITY)) {
        best.set(next, v);
        prev.set(next, cur);
      }
    }
  }
  const stops = [to];
  while (stops[0] !== from) stops.unshift(prev.get(stops[0] as string) as string);
  return { stops, days: best.get(to) as number };
}
