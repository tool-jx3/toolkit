/** 手繪的格子（規格 F16、3.3）：每格一個位元，存成十六進位文字（一列一列、每列湊滿 4 格）。 */

export const DRAW_SIZES = [16, 24, 32] as const;
export type DrawSize = (typeof DRAW_SIZES)[number];

export interface Drawing {
  size: DrawSize;
  bits: string;
}

export const digitsFor = (size: number): number => (size * size) / 4;

export function readBits({ size, bits }: Drawing): Uint8Array {
  const cells = new Uint8Array(size * size);
  for (let i = 0; i < bits.length && i * 4 < cells.length; i++) {
    const v = Number.parseInt(bits[i], 16) || 0;
    for (let k = 0; k < 4; k++) cells[i * 4 + k] = (v >> (3 - k)) & 1;
  }
  return cells;
}

export function writeBits(cells: ArrayLike<number>, size: DrawSize): Drawing {
  let bits = '';
  for (let i = 0; i < size * size; i += 4)
    bits += (
      (cells[i] ? 8 : 0) +
      (cells[i + 1] ? 4 : 0) +
      (cells[i + 2] ? 2 : 0) +
      (cells[i + 3] ? 1 : 0)
    ).toString(16);
  return { size, bits };
}

export const emptyDrawing = (size: DrawSize): Drawing => ({
  size,
  bits: '0'.repeat(digitsFor(size)),
});

/** 換格子的大小：照中心取樣 */
export function resizeDrawing(d: Drawing, size: DrawSize): Drawing {
  const from = readBits(d);
  const out = new Uint8Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = Math.floor(((x + 0.5) * d.size) / size);
      const v = Math.floor(((y + 0.5) * d.size) / size);
      out[y * size + x] = from[v * d.size + u];
    }
  return writeBits(out, size);
}

/** 一筆：從 (x0, y0) 到 (x1, y1)，每一步塗 brush × brush 格；mirror 時左右對稱再塗一次 */
export function strokeCells(
  cells: Uint8Array,
  size: number,
  from: readonly [number, number],
  to: readonly [number, number],
  value: 0 | 1,
  brush: number,
  mirror: boolean,
): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) * 2));
  const lead = Math.floor((brush - 1) / 2);
  const dab = (cx: number, cy: number) => {
    for (let v = 0; v < brush; v++)
      for (let u = 0; u < brush; u++) {
        const x = cx - lead + u;
        const y = cy - lead + v;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        cells[y * size + x] = value;
        if (mirror) cells[y * size + size - 1 - x] = value;
      }
  };
  for (let i = 0; i <= steps; i++)
    dab(
      Math.round(from[0] + ((to[0] - from[0]) * i) / steps),
      Math.round(from[1] + ((to[1] - from[1]) * i) / steps),
    );
}
