/**
 * 讓整個空間平滑地變形：身體、臉、胸口各有一組格子，每個格點記著往哪裡移多少，中間用三次 B 雲形線接起來。
 * 只有左半邊的資料，右半邊是鏡射。改寫自 anime-body 的 body_gen（Apache-2.0）。
 */
import { ModelFileError, type Tables } from './table';

export type V3 = [number, number, number];
/** 一點周圍 4×4×4 個格點與各自的份量；slope＝往那個方向走的變化 */
interface Taps {
  first: V3;
  weight: Float64Array;
  slope: Float64Array;
}
export class Grid {
  readonly step: number;
  readonly origin: V3;
  readonly size: V3;
  readonly nodes: Uint32Array;
  constructor(t: Tables, name: string) {
    this.step = t.f64(`${name}_step`)[0] as number;
    this.origin = [...t.f64(`${name}_origin`, 3)] as V3;
    this.size = [...t.u32(`${name}_size`, 3)] as V3;
    this.nodes = t.u32(`${name}_node`);
    const cells = this.size.reduce((a, b) => a * b, 1);
    if (!(this.step > 0) || !(cells < 1 << 20) || this.nodes.some((i) => i >= cells))
      throw new ModelFileError('檔案的內容不對，請重新下載一次。');
  }
  /** 這一點的四周都有格點嗎 */
  holds(x: number, y: number, z: number): boolean {
    const p = [Math.abs(x), y, z];
    for (let a = 0; a < 3; a++) {
      const i = Math.floor(((p[a] as number) - (this.origin[a] as number)) / this.step);
      if (i < (a ? 1 : 0) || i + 2 >= (this.size[a] as number)) return false;
    }
    return true;
  }
  taps(x: number, y: number, z: number, out?: Taps): Taps {
    const o = out ?? {
      first: [0, 0, 0],
      weight: new Float64Array(12),
      slope: new Float64Array(12),
    };
    const p = [Math.abs(x), y, z];
    for (let a = 0; a < 3; a++) {
      const u = ((p[a] as number) - (this.origin[a] as number)) / this.step;
      const i = Math.floor(u);
      const t = u - i;
      const r = 1 - t;
      /* x 前面多放了一層鏡射 */
      o.first[a] = Math.max(0, i - (a ? 1 : 0));
      const k = a * 4;
      o.weight[k] = (r * r * r) / 6;
      o.weight[k + 1] = (3 * t * t * t - 6 * t * t + 4) / 6;
      o.weight[k + 2] = (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6;
      o.weight[k + 3] = (t * t * t) / 6;
      const s = this.step;
      o.slope[k] = (-r * r) / 2 / s;
      o.slope[k + 1] = (3 * t * t - 4 * t) / 2 / s;
      o.slope[k + 2] = (-3 * t * t + 2 * t + 1) / 2 / s;
      o.slope[k + 3] = (t * t) / 2 / s;
    }
    return o;
  }
  /** 每個格點的移動 → 一整塊（多一層鏡射） */
  spread(value: (node: number, axis: number) => number): Field {
    const [nx, ny, nz] = this.size;
    const layer = ny * nz;
    const all = new Float64Array((nx + 1) * layer * 3);
    this.nodes.forEach((i, k) => {
      const at = (i + layer) * 3;
      for (let c = 0; c < 3; c++) all[at + c] = value(k, c);
      if (Math.floor(i / layer) === 1) {
        const to = (i - layer) * 3;
        all[to] = -(all[at] as number);
        all[to + 1] = all[at + 1] as number;
        all[to + 2] = all[at + 2] as number;
      }
    });
    return new Field(this, all);
  }
}
/** 一種移動：哪一點往哪裡移多少 */
export class Field {
  constructor(
    readonly grid: Grid,
    private readonly value: Float64Array,
  ) {}
  /** 加到 out（從 at 開始三個數字）；x < 0 是右半邊 */
  add(t: Taps, mirror: boolean, out: Float64Array | number[], at = 0): void {
    const [, ny, nz] = this.grid.size;
    let [sx, sy, sz] = [0, 0, 0];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const row = (((t.first[0] + i) * ny + t.first[1] + j) * nz + t.first[2]) * 3;
        const w = (t.weight[i] as number) * (t.weight[4 + j] as number);
        for (let k = 0; k < 4; k++) {
          const v = w * (t.weight[8 + k] as number);
          sx += v * (this.value[row + k * 3] as number);
          sy += v * (this.value[row + k * 3 + 1] as number);
          sz += v * (this.value[row + k * 3 + 2] as number);
        }
      }
    out[at] = (out[at] as number) + (mirror ? -sx : sx);
    out[at + 1] = (out[at + 1] as number) + sy;
    out[at + 2] = (out[at + 2] as number) + sz;
  }
  /** 移動與變化：jac 是 3×3，第 a 列＝往 a 方向走時三個方向的移動差多少 */
  slopes(t: Taps, mirror: boolean, out: Float64Array, jac: Float64Array): void {
    const [, ny, nz] = this.grid.size;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const row = (((t.first[0] + i) * ny + t.first[1] + j) * nz + t.first[2]) * 3;
        const [wx, wy] = [t.weight[i] as number, t.weight[4 + j] as number];
        const [dx, dy] = [t.slope[i] as number, t.slope[4 + j] as number];
        for (let k = 0; k < 4; k++) {
          const [wz, dz] = [t.weight[8 + k] as number, t.slope[8 + k] as number];
          const w0 = wx * wy * wz;
          const w1 = dx * wy * wz;
          const w2 = wx * dy * wz;
          const w3 = wx * wy * dz;
          for (let c = 0; c < 3; c++) {
            const v = this.value[row + k * 3 + c] as number;
            /* 右半邊：只和 x 有關一次的項要變號 */
            const s = mirror && c === 0 ? -1 : 1;
            const m = mirror ? -1 : 1;
            out[c] = (out[c] as number) + s * w0 * v;
            jac[c] = (jac[c] as number) + s * m * w1 * v;
            jac[3 + c] = (jac[3 + c] as number) + s * w2 * v;
            jac[6 + c] = (jac[6 + c] as number) + s * w3 * v;
          }
        }
      }
  }
}
/** 一個人的變形：身體一定有，胸口與臉只在它們的範圍裡加上去 */
export class Change {
  private readonly taps: Taps[] = [];
  constructor(readonly fields: readonly Field[]) {}
  /** 這一點移多少 */
  at(x: number, y: number, z: number, out: Float64Array | number[]): void {
    out[0] = out[1] = out[2] = 0;
    this.fields.forEach((f, i) => {
      if (i && !f.grid.holds(x, y, z)) return;
      this.taps[i] = f.grid.taps(x, y, z, this.taps[i]);
      f.add(this.taps[i] as Taps, x < 0, out);
    });
  }
  /** 移多少，還有那裡的 x、y、z 方向變成往哪裡（jac 的三列） */
  turn(x: number, y: number, z: number, out: Float64Array, jac: Float64Array): void {
    out.fill(0);
    jac.fill(0);
    this.fields.forEach((f, i) => {
      if (i && !f.grid.holds(x, y, z)) return;
      this.taps[i] = f.grid.taps(x, y, z, this.taps[i]);
      f.slopes(this.taps[i] as Taps, x < 0, out, jac);
    });
    jac[0] = (jac[0] as number) + 1;
    jac[4] = (jac[4] as number) + 1;
    jac[8] = (jac[8] as number) + 1;
  }
}
