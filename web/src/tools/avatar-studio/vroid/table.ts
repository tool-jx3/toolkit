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
  shapes?: { name: string; size: number }[];
  sections: [string, number][];
}
/** 哪些點、移動多少（公尺） */
export interface Shift {
  name: string;
  point: Uint16Array;
  move: Float32Array;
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
  /** 表情 */
  readonly moves: Shift[];
  /** 體型的變形（Siroino 素體才有） */
  readonly shapes: Shift[];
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
    const shifts = (list: Head['moves'], points: string, move: string): Shift[] => {
      const point = new Uint16Array(s[points] as ArrayBuffer);
      const all = long(move);
      let k = 0;
      return list.map(({ name, size }) => {
        const one = {
          name,
          point: point.slice(k, k + size),
          move: all.slice(k * 3, (k + size) * 3),
        };
        k += size;
        return one;
      });
    };
    this.moves = shifts(h.moves, 'point', 'move');
    this.shapes = h.shapes ? shifts(h.shapes, 'shapePoint', 'shapeMove') : [];
  }
}
