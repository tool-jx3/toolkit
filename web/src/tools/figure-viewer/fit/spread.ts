/** 在格子裡一格一格往外走，算走多遠（規格 3.10）。身體裡面照距離，空的地方很難走。純計算 */
import { AROUND, type Grid } from './grid';

/** 距離分成一小段一小段排隊：比排序的佇列快很多 */
const FINE = 8;
class Line {
  private readonly rows: number[][] = [];
  private at = 0;
  put(far: number, item: number): void {
    const i = Math.max(this.at, Math.floor(far * FINE));
    const row = this.rows[i];
    if (row) row.push(item);
    else this.rows[i] = [item];
  }
  take(): number {
    while (this.at < this.rows.length) {
      const row = this.rows[this.at];
      if (row?.length) return row.pop()!;
      this.at++;
    }
    return -1;
  }
}

/** 每一格最近的幾根骨頭 */
export interface Nearest {
  /** 一格記幾根 */
  most: number;
  /** -1＝沒有 */
  bone: Int8Array;
  far: Float32Array;
}
/** 每根骨頭各自從自己的格子出發，一格只留最近的 most 根 */
export function nearest(
  g: Grid,
  seeds: readonly (readonly number[])[],
  empty: number,
  most: number,
  /** 每根骨頭走多遠之後就很難再走（格） */
  reach: readonly number[],
): Nearest {
  const [nx, ny, nz] = g.size;
  const cells = g.solid.length;
  const bone = new Int8Array(cells * most).fill(-1);
  const far = new Float32Array(cells * most).fill(Infinity);
  /* 排隊的東西：格子 × 骨頭，距離另外記 */
  const line = new Line();
  const kinds = seeds.length;
  const cost: number[] = [];
  const items: number[] = [];
  const put = (cell: number, b: number, d: number) => {
    line.put(d, items.length);
    items.push(cell * kinds + b);
    cost.push(d);
  };
  seeds.forEach((list, b) => {
    for (const s of list) put(s, b, 0);
  });
  for (let it = line.take(); it >= 0; it = line.take()) {
    const code = items[it]!;
    const b = code % kinds;
    const at = (code - b) / kinds;
    const here = cost[it]!;
    let slot = 0;
    const base = at * most;
    while (slot < most && bone[base + slot] !== -1 && bone[base + slot] !== b) slot++;
    if (slot === most || bone[base + slot] === b) continue;
    bone[base + slot] = b;
    far[base + slot] = here;
    /* 第一名差太多的骨頭不會有份量，不用再往外走 */
    if (slot && here > far[base]! * 3.2 + 8) continue;
    const x = at % nx;
    const y = Math.floor(at / nx) % ny;
    const z = Math.floor(at / (nx * ny));
    for (const [dx, dy, dz, d] of AROUND) {
      const [i, j, k] = [x + dx, y + dy, z + dz];
      if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) continue;
      const n = i + nx * (j + ny * k);
      const last = n * most + most - 1;
      if (bone[last] !== -1) continue;
      const into = g.solid[n] ? 1 : empty;
      /* 空的地方只鋪一層：掉在外面的點找得到最近的就好 */
      if (!g.solid[n] && !g.solid[at] && slot) continue;
      put(n, b, here + d * into * (here > reach[b]! ? 4 : 1));
    }
  }
  return { most, bone, far };
}
