/** 讀寫實人體的資料檔（data/body.bin，由 scripts/avatar-real/build.mjs 從 MakeHuman 的 CC0 資料做出來）。 */
import { gunzipSync, strFromU8 } from 'fflate';

export interface RealPart {
  name: 'skin' | 'eyeL' | 'eyeR' | 'teeth' | 'tongue';
  from: number;
  to: number;
}
/** 貼在臉上的睫毛、眉毛 */
export interface RealCard {
  name: string;
  from: number;
  to: number;
}
interface Head {
  step: number;
  points: number;
  parts: RealPart[];
  cards: RealCard[];
  bones: string[];
  joints: string[];
  targets: { name: string; count: number }[];
  sections: [string, number][];
}
/** 一種變形：哪些點、移動多少（公尺） */
export interface Move {
  point: Uint32Array;
  move: Float32Array;
}
export class RealTable {
  readonly parts: RealPart[];
  readonly cards: RealCard[];
  /** 每一點貼在哪三個點 */
  readonly cardOn: Uint16Array;
  /** 三個點的份量、往外多少（公尺） */
  readonly cardBy: Float32Array;
  readonly cardUv: Float32Array;
  readonly cardFace: Uint16Array;
  readonly bones: string[];
  readonly joints: string[];
  readonly names: readonly string[];
  /** 有幾個點；後面接著關節 */
  readonly count: number;
  /** 點與關節（公尺，手往旁邊垂的站姿） */
  readonly points: Float32Array;
  /** 畫的時候的點 → 上面的第幾個（貼圖接縫的地方分成兩個） */
  readonly corner: Uint16Array;
  readonly uv: Float32Array;
  readonly triangles: Uint16Array;
  readonly boneIndex: Uint8Array;
  readonly boneWeight: Uint8Array;
  private readonly where = new Map<string, { from: number; count: number }>();
  private readonly steps: Uint16Array;
  private readonly values: Uint16Array;
  private readonly step: number;
  private readonly opened = new Map<string, Move>();
  constructor(file: Uint8Array) {
    const b = gunzipSync(file);
    const view = new DataView(b.buffer, b.byteOffset);
    const n = view.getUint32(0, true);
    const h = JSON.parse(strFromU8(b.subarray(4, 4 + n))) as Head;
    let at = 4 + n;
    const s = Object.fromEntries(
      h.sections.map(([name, size]) => {
        const v = b.slice(at, at + size);
        at += size;
        return [name, v];
      }),
    ) as Record<string, Uint8Array>;
    /* 低位元組在前半、高位元組在後半 */
    const wide = (name: string): Uint16Array => {
      const v = s[name] as Uint8Array;
      const half = v.length / 2;
      return Uint16Array.from(
        { length: half },
        (_, i) => (v[i] as number) | ((v[half + i] as number) << 8),
      );
    };
    this.count = h.points;
    this.parts = h.parts;
    this.cards = h.cards;
    this.cardOn = wide('cardOn');
    this.cardBy = new Float32Array((s.cardBy as Uint8Array).buffer);
    this.cardUv = Float32Array.from(wide('cardUv'), (v) => v / 65535);
    this.cardFace = wide('cardFace');
    this.bones = h.bones;
    this.joints = h.joints;
    this.step = h.step;
    this.points = new Float32Array((s.points as Uint8Array).buffer);
    this.corner = wide('corner');
    this.uv = Float32Array.from(wide('uv'), (v) => v / 65535);
    this.triangles = wide('triangles');
    this.boneIndex = s.boneIndex as Uint8Array;
    this.boneWeight = s.boneWeight as Uint8Array;
    this.steps = wide('steps');
    this.values = wide('values');
    let from = 0;
    for (const t of h.targets) {
      this.where.set(t.name, { from, count: t.count });
      from += t.count;
    }
    this.names = h.targets.map((t) => t.name);
  }
  /** 沒有這種變形時是 null（標準的樣子本身就沒有變形） */
  get(name: string): Move | null {
    const hit = this.opened.get(name);
    if (hit) return hit;
    const w = this.where.get(name);
    if (!w) return null;
    const point = new Uint32Array(w.count);
    let i = 0;
    for (let k = 0; k < w.count; k++) {
      i += this.steps[w.from + k] as number;
      point[k] = i;
    }
    const move = new Float32Array(w.count * 3);
    for (let c = 0; c < 3; c++) {
      let v = 0;
      for (let k = 0; k < w.count; k++) {
        const z = this.values[w.from * 3 + c * w.count + k] as number;
        v += (z >>> 1) ^ -(z & 1);
        move[k * 3 + c] = v * this.step;
      }
    }
    const out = { point, move };
    this.opened.set(name, out);
    return out;
  }
}
