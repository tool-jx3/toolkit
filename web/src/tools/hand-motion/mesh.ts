/** 手的模型檔（規格 3.2）：點、方向、跟著哪幾根骨頭、哪一塊；存成差值再壓縮。 */

export interface HandMesh {
  /** mm，手張開、手指伸直時（右手） */
  position: Float32Array;
  normal: Float32Array;
  /** 每點四根骨頭與份量（加起來 255） */
  bone: Uint8Array;
  weight: Uint8Array;
  /** 哪一塊（顏色、線稿的分界） */
  tone: Uint8Array;
  /** 縫隙多暗：255＝沒有擋到 */
  shade: Uint8Array;
  index: Uint32Array;
}
const FINE = 80;

const split = (v: ArrayLike<number>, stride: number): Uint8Array => {
  const n = v.length / stride;
  const out = new Uint8Array(v.length * 2);
  let at = 0;
  for (let k = 0; k < stride; k++) {
    let last = 0;
    for (let i = 0; i < n; i++) {
      const x = v[i * stride + k]!;
      const d = (x - last) & 0xffff;
      last = x;
      out[at + i] = d & 255;
      out[at + n + i] = d >> 8;
    }
    at += n * 2;
  }
  return out;
};
const joinUp = (b: Uint8Array, at: number, n: number, stride: number, signed: boolean) => {
  const out = new Int32Array(n * stride);
  for (let k = 0; k < stride; k++) {
    let last = 0;
    for (let i = 0; i < n; i++) {
      last = (last + b[at + i]! + (b[at + n + i]! << 8)) & 0xffff;
      out[i * stride + k] = signed && last > 32767 ? last - 65536 : last;
    }
    at += n * 2;
  }
  return out;
};
export function packMesh(m: HandMesh): Uint8Array {
  const n = m.position.length / 3;
  if (n > 65535) throw new Error('點太多');
  const parts = [
    new Uint8Array(new Uint32Array([n, m.index.length]).buffer),
    split(
      Array.from(m.position, (v) => Math.round(v * FINE)),
      3,
    ),
    split(
      Array.from(m.normal, (v) => Math.round(v * 2000)),
      3,
    ),
    split(m.index, 3),
    m.bone,
    m.weight,
    m.tone,
    m.shade,
  ];
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
export function unpackMesh(b: Uint8Array): HandMesh {
  const view = new DataView(b.buffer, b.byteOffset);
  const n = view.getUint32(0, true);
  const m = view.getUint32(4, true);
  let at = 8;
  const position = Float32Array.from(joinUp(b, at, n, 3, true), (v) => v / FINE);
  at += n * 6;
  const normal = Float32Array.from(joinUp(b, at, n, 3, true), (v) => v / 2000);
  at += n * 6;
  const index = Uint32Array.from(joinUp(b, at, m / 3, 3, false));
  at += m * 2;
  const bytes = (len: number) => {
    const v = b.slice(at, at + len);
    at += len;
    return v;
  };
  return {
    position,
    normal,
    index,
    bone: bytes(n * 4),
    weight: bytes(n * 4),
    tone: bytes(n),
    shade: bytes(n),
  };
}
