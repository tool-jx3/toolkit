/**
 * 讀 anime-body 的資料檔（body_gen.bin）：一張一張有名字的數字表。
 *
 * 檔案由使用者自己從作者的頁面下載，只留在這台裝置的瀏覽器裡。格式與後面的算法改寫自
 * anime-body 的 body_gen（Apache-2.0，全文在 UPSTREAM_LICENSE）。
 */
const MAGIC = 'BODYGEN1';
const HEAD = 16;
const ENTRY = 64;
const SIZES = [1, 4, 4, 8] as const;

interface Entry {
  kind: number;
  columns: number;
  rows: number;
  at: number;
}
/** 檔案不對時給使用者看的話 */
export class ModelFileError extends Error {}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();
export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = (CRC[(c ^ (b[i] as number)) & 255] as number) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** 開頭像不像 anime-body 的資料檔 */
export const looksLikeBody = (b: Uint8Array): boolean =>
  b.length >= HEAD && new TextDecoder('latin1').decode(b.subarray(0, 8)) === MAGIC;

export class Tables {
  private readonly entries = new Map<string, Entry>();
  constructor(
    private readonly bytes: Uint8Array,
    /** 已經檢查過的（自己存起來的那一份）不用再算一次 */
    trusted = false,
  ) {
    if (!looksLikeBody(bytes)) throw new ModelFileError('這不是 anime-body 的 body_gen.bin。');
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (!trusted && crc32(bytes.subarray(12)) !== v.getUint32(8, true))
      throw new ModelFileError('檔案不完整，請重新下載一次。');
    const count = v.getUint32(12, true);
    if (HEAD + count * ENTRY > bytes.length)
      throw new ModelFileError('檔案不完整，請重新下載一次。');
    for (let i = 0; i < count; i++) {
      const at = HEAD + i * ENTRY;
      const name = new TextDecoder().decode(bytes.subarray(at, at + 32)).split('\0')[0] as string;
      const e: Entry = {
        kind: v.getUint32(at + 32, true),
        columns: v.getUint32(at + 36, true),
        rows: Number(v.getBigUint64(at + 40, true)),
        at: Number(v.getBigUint64(at + 48, true)),
      };
      const size = e.rows * e.columns * (SIZES[e.kind] ?? Number.NaN);
      if (!(e.at + size <= bytes.length)) throw new ModelFileError('檔案不完整，請重新下載一次。');
      this.entries.set(name, e);
    }
  }
  private raw(name: string, kind: number, columns: number): Uint8Array {
    const e = this.entries.get(name);
    if (!e || e.kind !== kind || e.columns !== columns)
      throw new ModelFileError('這個版本的 body_gen.bin 還不能用，請下載頁面上寫的那一版。');
    return this.bytes.slice(e.at, e.at + e.rows * e.columns * (SIZES[kind] as number));
  }
  u8 = (name: string, columns = 1): Uint8Array => this.raw(name, 0, columns);
  u32 = (name: string, columns = 1): Uint32Array =>
    new Uint32Array(this.raw(name, 1, columns).buffer);
  f32 = (name: string, columns = 1): Float32Array =>
    new Float32Array(this.raw(name, 2, columns).buffer);
  f64 = (name: string, columns = 1): Float64Array =>
    new Float64Array(this.raw(name, 3, columns).buffer);
  names = (name: string): string[] => new TextDecoder().decode(this.u8(name)).split('\n');
}

type Column = Uint8Array | Uint32Array | Float32Array | Float64Array;
/** 寫成同一種格式（只留用得到的表，存在瀏覽器裡；測試也用它做假的檔案） */
export function writeTables(
  list: readonly { name: string; columns: number; data: Column }[],
): Uint8Array<ArrayBuffer> {
  let size = HEAD + list.length * ENTRY;
  const places = list.map(({ data }) => {
    const at = size;
    size += Math.ceil(data.byteLength / 8) * 8;
    return at;
  });
  const out = new Uint8Array(size);
  const v = new DataView(out.buffer);
  out.set(new TextEncoder().encode(MAGIC));
  v.setUint32(12, list.length, true);
  list.forEach(({ name, columns, data }, i) => {
    const at = HEAD + i * ENTRY;
    const kind =
      data instanceof Uint8Array
        ? 0
        : data instanceof Uint32Array
          ? 1
          : data instanceof Float32Array
            ? 2
            : 3;
    out.set(new TextEncoder().encode(name).subarray(0, 31), at);
    v.setUint32(at + 32, kind, true);
    v.setUint32(at + 36, columns, true);
    v.setBigUint64(at + 40, BigInt(data.length / columns), true);
    v.setBigUint64(at + 48, BigInt(places[i] as number), true);
    out.set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), places[i]);
  });
  v.setUint32(8, crc32(out.subarray(12)), true);
  return out;
}

/** 這個工具用的精細度（四萬六千點）與共用的表 */
const KEEP: readonly [name: string, kind: 'u8' | 'u32' | 'f32' | 'f64', columns: number][] = [
  ['points', 'f32', 3],
  ['points_70k', 'u32', 1],
  ['triangles_70k', 'u32', 3],
  ['parts_70k', 'u32', 1],
  ['tangents_70k', 'f32', 4],
  ['normal_body_70k', 'u8', 1],
  ['normal_head_70k', 'u8', 1],
  ['normal_parts_70k', 'u8', 1],
  ['bone_name', 'u8', 1],
  ['bone_parent', 'u32', 1],
  ['bone_place', 'f64', 3],
  ['part_name', 'u8', 1],
  ['part_picture', 'u8', 1],
  ['expression_name', 'u8', 1],
  ['grid_step', 'f64', 1],
  ['grid_origin', 'f64', 3],
  ['grid_size', 'u32', 3],
  ['grid_node', 'u32', 1],
  ['movement', 'f64', 63],
  ['face_grid_step', 'f64', 1],
  ['face_grid_origin', 'f64', 3],
  ['face_grid_size', 'u32', 3],
  ['face_grid_node', 'u32', 1],
  ['face_movement', 'f64', 39],
  ['breast_grid_step', 'f64', 1],
  ['breast_grid_origin', 'f64', 3],
  ['breast_grid_size', 'u32', 3],
  ['breast_grid_node', 'u32', 1],
  ['breast_movement', 'f64', 9],
  ['colour_body', 'u8', 1],
  ['colour_head', 'u8', 1],
  ['colour_parts', 'u8', 1],
  ['light', 'u8', 1],
  ['matcap', 'u8', 1],
  ['skin_colour', 'f32', 3],
  ['skin_number', 'f32', 1],
  ['face_turn', 'f64', 1],
  ['marks', 'f64', 3],
  ['tape_triangle', 'u32', 3],
  ['tape_triangle_start', 'u32', 1],
  ['tape_level', 'f64', 3],
  ['tape_level_start', 'u32', 1],
  ['tape_longest', 'u8', 1],
];
/** 五十幾 MB 的原檔 → 只留用得到的部分 */
export function trimBody(t: Tables): Uint8Array<ArrayBuffer> {
  const count = t.u32('points_70k')[0] as number;
  const head = (name: string, w: number) => ({
    name,
    columns: w,
    data: t.f32(name, w).slice(0, count * w),
  });
  const list: { name: string; columns: number; data: Column }[] = KEEP.map(([name, kind, w]) => ({
    name,
    columns: w,
    data: t[kind](name, w),
  }));
  list.push(head('normals', 3), head('shade', 4), head('uv', 2), head('bone_weight', 4));
  list.push({
    name: 'bone_index',
    columns: 4,
    data: t.u8('bone_index', 4).slice(0, count * 4),
  });
  /* 表情：每一種的點由小到大，前面那一段就是用得到的 */
  const start = t.u32('expression_start');
  const at = t.u32('expression_point');
  const move = t.f32('expression_move', 3);
  const starts = [0];
  const points: number[] = [];
  const moves: number[] = [];
  for (let e = 0; e + 1 < start.length; e++) {
    for (let i = start[e] as number; i < (start[e + 1] as number); i++) {
      if ((at[i] as number) >= count) break;
      points.push(at[i] as number);
      moves.push(move[i * 3] as number, move[i * 3 + 1] as number, move[i * 3 + 2] as number);
    }
    starts.push(points.length);
  }
  list.push(
    { name: 'expression_start', columns: 1, data: Uint32Array.from(starts) },
    { name: 'expression_point', columns: 1, data: Uint32Array.from(points) },
    { name: 'expression_move', columns: 3, data: Float32Array.from(moves) },
  );
  return writeTables(list);
}
