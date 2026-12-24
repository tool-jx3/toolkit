/** 寫 GLB：把點、面、圖片、節點放進同一個檔案。只管格式，不管內容是什麼。 */
export type Json = Record<string, unknown>;
const FLOAT = 5126;
const U16 = 5123;
const U32 = 5125;
const ARRAY = 34962;
const ELEMENT = 34963;

const pad = (n: number) => (4 - (n % 4)) % 4;

export class GltfWriter {
  readonly json: Record<string, Json[]> = {};
  private readonly chunks: Uint8Array[] = [];
  private size = 0;
  /** 內容一樣大的「全部是 0」共用一個 */
  private readonly zeros = new Map<number, number>();

  /** 放進一張表，回傳編號 */
  add(table: string, item: Json): number {
    const list = this.json[table] ?? [];
    this.json[table] = list;
    list.push(item);
    return list.length - 1;
  }
  bytes(data: Uint8Array, target?: number): number {
    const view = this.add('bufferViews', {
      buffer: 0,
      byteOffset: this.size,
      byteLength: data.byteLength,
      ...(target ? { target } : {}),
    });
    this.chunks.push(data);
    this.size += data.byteLength;
    const more = pad(this.size);
    if (more) {
      this.chunks.push(new Uint8Array(more));
      this.size += more;
    }
    return view;
  }
  private put(data: Float32Array | Uint16Array | Uint32Array, target?: number): number {
    return this.bytes(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), target);
  }
  floats(data: Float32Array, type: 'VEC2' | 'VEC3' | 'VEC4' | 'MAT4', bounds = false): number {
    const n = { VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type];
    const more: Json = {};
    if (bounds) {
      const min = new Array<number>(n).fill(Number.POSITIVE_INFINITY);
      const max = new Array<number>(n).fill(Number.NEGATIVE_INFINITY);
      data.forEach((v, i) => {
        const k = i % n;
        if (v < (min[k] as number)) min[k] = v;
        if (v > (max[k] as number)) max[k] = v;
      });
      Object.assign(more, { min, max });
    }
    return this.add('accessors', {
      bufferView: this.put(data, type === 'MAT4' ? undefined : ARRAY),
      componentType: FLOAT,
      count: data.length / n,
      type,
      ...more,
    });
  }
  joints(data: Uint16Array): number {
    return this.add('accessors', {
      bufferView: this.put(data, ARRAY),
      componentType: U16,
      count: data.length / 4,
      type: 'VEC4',
    });
  }
  indices(data: Uint32Array, points: number): number {
    const small = points < 65535;
    return this.add('accessors', {
      bufferView: this.put(small ? Uint16Array.from(data) : data, ELEMENT),
      componentType: small ? U16 : U32,
      count: data.length,
      type: 'SCALAR',
    });
  }
  /** 表情的位移：沒動的不佔空間 */
  shift(data: Float32Array): number {
    const count = data.length / 3;
    const moved: number[] = [];
    for (let i = 0; i < count; i++)
      if (data[i * 3] || data[i * 3 + 1] || data[i * 3 + 2]) moved.push(i);
    if (!moved.length) {
      const hit = this.zeros.get(count);
      if (hit !== undefined) return hit;
      const made = this.add('accessors', {
        componentType: FLOAT,
        count,
        type: 'VEC3',
        min: [0, 0, 0],
        max: [0, 0, 0],
      });
      this.zeros.set(count, made);
      return made;
    }
    return this.floats(data, 'VEC3', true);
  }
  image(png: Uint8Array, name: string): number {
    return this.add('images', { bufferView: this.bytes(png), mimeType: 'image/png', name });
  }
  /** 組成一個檔案 */
  finish(root: Json): Uint8Array<ArrayBuffer> {
    const json = { ...root, ...this.json, buffers: [{ byteLength: this.size }] };
    const text = new TextEncoder().encode(JSON.stringify(json));
    const jsonSize = text.length + pad(text.length);
    const out = new Uint8Array(12 + 8 + jsonSize + 8 + this.size);
    const v = new DataView(out.buffer);
    v.setUint32(0, 0x46546c67, true);
    v.setUint32(4, 2, true);
    v.setUint32(8, out.length, true);
    v.setUint32(12, jsonSize, true);
    v.setUint32(16, 0x4e4f534a, true);
    out.fill(32, 20, 20 + jsonSize);
    out.set(text, 20);
    let at = 20 + jsonSize;
    v.setUint32(at, this.size, true);
    v.setUint32(at + 4, 0x004e4942, true);
    at += 8;
    for (const c of this.chunks) {
      out.set(c, at);
      at += c.length;
    }
    return out;
  }
}
