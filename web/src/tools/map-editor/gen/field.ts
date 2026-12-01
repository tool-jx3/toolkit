/**
 * 產生器用的格子資料：一格一個數字的 Layer（距離、地形代碼…）與一格一個開關的 Mask（佔用、在城裡…）。
 * 座標是格子 (x, y)；超出地圖的讀法由呼叫端指定。
 */

export interface Cellwise {
  readonly width: number;
  readonly height: number;
}

export function withinGrid(g: Cellwise, col: number, row: number): boolean {
  return col >= 0 && row >= 0 && col < g.width && row < g.height;
}

/** 每一格一個數字（Float32） */
export class Layer implements Cellwise {
  readonly values: Float32Array;

  constructor(
    readonly width: number,
    readonly height: number,
    initial = 0,
  ) {
    this.values = new Float32Array(width * height).fill(initial);
  }

  read(col: number, row: number, outside = Number.POSITIVE_INFINITY): number {
    return withinGrid(this, col, row) ? (this.values[row * this.width + col] as number) : outside;
  }

  write(col: number, row: number, value: number): void {
    if (withinGrid(this, col, row)) this.values[row * this.width + col] = value;
  }

  /** 寫入比較小的值 */
  lower(col: number, row: number, value: number): void {
    if (!withinGrid(this, col, row)) return;
    const k = row * this.width + col;
    if (value < (this.values[k] as number)) this.values[k] = value;
  }

  /** 和另一張取每格的較小值 */
  merge(other: Layer, shift = 0): void {
    other.values.forEach((v, k) => {
      if (v + shift < (this.values[k] as number)) this.values[k] = v + shift;
    });
  }
}

/** 每一格一個開關 */
export class Mask implements Cellwise {
  readonly bits: Uint8Array;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.bits = new Uint8Array(width * height);
  }

  /** 地圖外一律當作「開」（擋住） */
  test(col: number, row: number): boolean {
    return !withinGrid(this, col, row) || this.bits[row * this.width + col] === 1;
  }

  flag(col: number, row: number, on = true): void {
    if (withinGrid(this, col, row)) this.bits[row * this.width + col] = on ? 1 : 0;
  }

  /** 一個矩形範圍全部打開 */
  cover(left: number, top: number, cols: number, rows: number): void {
    for (let gy = top; gy < top + rows; gy++)
      for (let gx = left; gx < left + cols; gx++) this.flag(gx, gy);
  }

  /** 矩形範圍裡有沒有任何一格是開的（地圖外算開） */
  anyIn(left: number, top: number, cols: number, rows: number): boolean {
    for (let gy = top; gy < top + rows; gy++)
      for (let gx = left; gx < left + cols; gx++) if (this.test(gx, gy)) return true;
    return false;
  }
}

/** 走訪每一格 */
export function eachCell(g: Cellwise, visit: (x: number, y: number) => void): void {
  for (let gy = 0; gy < g.height; gy++) for (let gx = 0; gx < g.width; gx++) visit(gx, gy);
}
