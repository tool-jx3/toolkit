/** 讀 VRoid 素體的資料檔（data/*.bin，由 scripts/avatar-vroid/build.mjs 從 CC0 的 VRM 做出來）。公尺、T 字站姿、臉朝 +z。 */
import { gunzipSync, strFromU8 } from 'fflate';

export const VROID_PARTS = [
  'body',
  'scalp',
  'head',
  'mouth',
  'teeth',
  'white',
  'iris',
  'glint',
  'lash',
  'lower',
  'brow',
] as const;
export type VroidPart = (typeof VROID_PARTS)[number];
interface Head {
  step: number;
  count: number;
  parts: { name: VroidPart; size: number }[];
  bones: string[];
  joints: { name: string; at: [number, number, number] }[];
  moves: { name: string; size: number }[];
  sections: [string, number][];
}
export class VroidTable {
  readonly count: number;
  readonly points: Float32Array;
  readonly normal: Float32Array;
  readonly uv: Float32Array;
  readonly boneIndex: Uint8Array;
  readonly boneWeight: Float32Array;
  /** 胸部的份量 */
  readonly bust: Float32Array;
  readonly parts: { name: VroidPart; index: Uint32Array }[];
  readonly bones: string[];
  readonly joints: Head['joints'];
  /** 表情：哪些點、移動多少（公尺） */
  readonly moves: { name: string; point: Uint16Array; move: Float32Array }[];
  constructor(file: Uint8Array) {
    const b = gunzipSync(file);
    const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true);
    const h = JSON.parse(strFromU8(b.subarray(4, 4 + n))) as Head;
    let at = 4 + n;
    const s = Object.fromEntries(
      h.sections.map(([name, size]) => {
        const v = b.slice(at, at + size);
        at += size;
        return [name, v.buffer];
      }),
    ) as Record<string, ArrayBuffer>;
    const long = (name: string) =>
      Float32Array.from(new Int16Array(s[name] as ArrayBuffer), (v) => v * h.step);
    const byte = (name: string) => new Uint8Array(s[name] as ArrayBuffer);
    this.count = h.count;
    this.points = long('at');
    this.normal = Float32Array.from(new Int8Array(s.normal as ArrayBuffer), (v) => v / 127);
    this.uv = Float32Array.from(new Uint16Array(s.uv as ArrayBuffer), (v) => v / 65535);
    this.boneIndex = byte('bone');
    this.boneWeight = Float32Array.from(byte('weight'), (v) => v / 255);
    this.bust = Float32Array.from(byte('bust'), (v) => v / 255);
    this.bones = h.bones;
    this.joints = h.joints;
    const index = new Uint16Array(s.index as ArrayBuffer);
    let from = 0;
    this.parts = h.parts.map(({ name, size }) => {
      const list = Uint32Array.from(index.subarray(from, from + size));
      from += size;
      return { name, index: list };
    });
    const point = new Uint16Array(s.point as ArrayBuffer);
    const move = long('move');
    let k = 0;
    this.moves = h.moves.map(({ name, size }) => {
      const one = {
        name,
        point: point.slice(k, k + size),
        move: move.slice(k * 3, (k + size) * 3),
      };
      k += size;
      return one;
    });
  }
}
