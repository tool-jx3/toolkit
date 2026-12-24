/**
 * 動作、身體、器材的檔案（規格 3.1；`scripts/gym-motion/convert.mjs` 寫的）：
 * 開頭是 JSON，後面一欄一欄的整數，存和前一個差多少，低位元組與高位元組分開放。讀出來的長度都是公分。純計算。
 */
import { inflateSync } from 'fflate';

/** 位置：一格 0.25 mm；身體的點細一點 */
const POS = 1 / 40;
const REST = 1 / 160;
/** 旋轉：±8192 */
const ROT = 1 / 8192;
export const JOINT_COUNT = 19;

class Reader<Head> {
  readonly head: Head;
  private at: number;
  private readonly bytes: Uint8Array;
  constructor(packed: Uint8Array) {
    this.bytes = inflateSync(packed);
    const { buffer, byteOffset } = this.bytes;
    const n = new DataView(buffer, byteOffset).getUint32(0, true);
    this.at = 4 + n;
    this.head = JSON.parse(new TextDecoder().decode(this.bytes.subarray(4, this.at))) as Head;
  }
  octets(n: number): Uint8Array {
    this.at += n;
    return this.bytes.slice(this.at - n, this.at);
  }
  /** n 個點、每點 width 個數；smooth＝存的是「差值的差值」 */
  whole(n: number, width: number, smooth = false): Int32Array {
    const out = new Int32Array(n * width);
    for (let c = 0; c < width; c++) {
      let last = 0;
      let step = 0;
      for (let i = 0; i < n; i++) {
        const raw = this.bytes[this.at + i]! | (this.bytes[this.at + n + i]! << 8);
        const d = raw + (smooth ? step : 0);
        last = ((last + d) << 16) >> 16;
        step = i ? d : 0;
        out[i * width + c] = last;
      }
      this.at += n * 2;
    }
    return out;
  }
  numbers(n: number, width: number, scale: number, smooth = false): Float32Array {
    return Float32Array.from(this.whole(n, width, smooth), (v) => v * scale);
  }
  /** 大於 32767 的編號 */
  indices(n: number, width: number): Uint16Array {
    return Uint16Array.from(this.whole(n, width));
  }
}

/* ---------- 身體 ---------- */

export interface Body {
  /** 皮上的點（貼圖接縫的地方算同一個） */
  points: number;
  /** 畫的時候的點：接縫分成兩個 */
  drawn: number;
  weld: Uint16Array;
  uv: Float32Array;
  index: Uint16Array;
  /** 每塊肌肉、每個部位在每一點的比重（0～255） */
  muscles: Uint8Array[];
  regions: Uint8Array[];
}
interface BodyHead {
  points: number;
  drawn: number;
  index: number;
  muscles: string[];
  regions: string[];
}
export function readBody(packed: Uint8Array): Body {
  const r = new Reader<BodyHead>(packed);
  const { points, drawn, index, muscles, regions } = r.head;
  return {
    points,
    drawn,
    weld: r.indices(drawn, 1),
    uv: Float32Array.from(r.indices(drawn, 2), (v) => v / 65535),
    index: r.indices(index / 3, 3),
    muscles: muscles.map(() => r.octets(points)),
    regions: regions.map(() => r.octets(points)),
  };
}

/** 一點最多跟著幾根骨頭 */
export const PULLS = 5;
/** 皮怎麼跟著骨頭動：握著、撐著、撐平、舉過頭，手的樣子不一樣 */
export interface Skin {
  rest: Float32Array;
  /** 每點 5 根 */
  bone: Uint8Array;
  weight: Uint8Array;
  /** 手的關節有自己的一組軸：第幾個關節、四元數、位置 */
  grips: { joint: number; q: [number, number, number, number]; p: [number, number, number] }[];
}
export function readSkin(packed: Uint8Array): Skin {
  const r = new Reader<{ points: number; grips: number[][] }>(packed);
  const { points, grips } = r.head;
  const rest = r.numbers(points, 3, REST);
  const spread = (): Uint8Array => {
    const out = new Uint8Array(points * PULLS);
    for (let k = 0; k < PULLS; k++) {
      const col = r.octets(points);
      for (let i = 0; i < points; i++) out[i * PULLS + k] = col[i]!;
    }
    return out;
  };
  return {
    rest,
    bone: spread(),
    weight: spread(),
    grips: grips.map((g) => ({
      joint: g[0]!,
      q: [g[1]!, g[2]!, g[3]!, g[4]!],
      p: [g[5]! * 100, g[6]! * 100, g[7]! * 100],
    })),
  };
}

/* ---------- 器材 ---------- */

export interface Gear {
  position: Float32Array;
  /** 一種顏色一塊 */
  pieces: { color: number; index: Uint16Array }[];
}
interface GearHead {
  points: number;
  counts: number[];
  colors: number[];
}
function gearOf(r: Reader<unknown>, { points, counts, colors }: GearHead): Gear {
  const position = r.numbers(points, 3, POS);
  const index = r.indices(counts.reduce((a, b) => a + b, 0) / 3, 3);
  let at = 0;
  return {
    position,
    pieces: counts.map((n, i) => {
      at += n;
      return { color: colors[i]!, index: index.slice(at - n, at) };
    }),
  };
}
export function readGear(packed: Uint8Array): Gear {
  const r = new Reader<GearHead>(packed);
  return gearOf(r, r.head);
}

/* ---------- 動作 ---------- */

/** 一種做法（正確的，或某個錯誤）：一格一格的骨架，最後一格和第一格一樣 */
export interface Form {
  count: number;
  /** 每格 19 個關節：相對父關節的旋轉 */
  turn: Float32Array;
  /** 骨盆在哪裡、肩膀聳了多少、手離手腕多遠；其他關節是 0 */
  move: Float32Array;
  /** 槓鈴這類不跟著某一隻手的東西在哪裡 */
  bar: Float32Array | null;
  /** 繩子、彈力帶：每條的兩端 */
  parts: Float32Array | null;
  /** 機器會動的部分：每件的位置與旋轉 */
  rigid: Float32Array | null;
}
/** 看哪裡、從哪個方向、要裝得下多高多寬（公分） */
export interface Aim {
  at: [number, number, number];
  from: [number, number, number];
  h: number;
  w: number;
}
export const RIGS = ['grip', 'palm', 'palm-flat', 'overhead'] as const;
export type RigId = (typeof RIGS)[number];
/** 圓柱、方塊、球：樣子、寬、深（公分）、顏色 */
export type Stick = [shape: number, width: number, depth: number, color: number];
export interface Take {
  rig: RigId;
  forms: Record<string, Form>;
  aim: Aim;
  guides: Record<string, Aim>;
  /** 整段動作的範圍 */
  box: [[number, number, number], [number, number, number]];
  prop: string | null;
  /** 哪隻手拿著：關節的編號；空的＝跟著 bar */
  hands: number[];
  parts: Stick[];
  /** 不會動的圓柱與方塊：兩端 */
  fixed: { stick: Stick; ends: number[] }[];
  rigid: string[];
  pieces: { name: string; p: [number, number, number]; q: [number, number, number, number] }[];
  /** 水面多高 */
  water: number | null;
  still: Gear | null;
}
type Three = [number, number, number];
interface RawAim {
  at: Three;
  from: Three;
  h: number;
  w: number;
}
interface TakeHead {
  rig: RigId;
  forms: Record<string, number>;
  view: RawAim;
  guides: Record<string, RawAim>;
  box: [Three, Three];
  prop?: string;
  hands?: string[];
  parts?: number[][];
  fixed?: number[][];
  rigid?: string[];
  pieces?: [string, number, number, number, number, number, number, number][];
  water?: number;
  still?: GearHead;
}
const cm = (v: readonly number[]): Three => [v[0]! * 100, v[1]! * 100, v[2]! * 100];
const aimOf = (a: RawAim): Aim => ({ at: cm(a.at), from: a.from, h: a.h * 100, w: a.w * 100 });
const stickOf = (p: number[]): Stick => [p[0]!, p[1]! * 100, p[2]! * 100, p[3]!];
/** 哪些關節另外存位置 */
const MOVES = /^(pelvis|upper|grip)/;

export function readTake(packed: Uint8Array, joints: readonly string[]): Take {
  const r = new Reader<TakeHead>(packed);
  const h = r.head;
  const parts = h.parts ?? [];
  const rigid = h.rigid ?? [];
  const forms: Record<string, Form> = {};
  for (const [key, n] of Object.entries(h.forms)) {
    const turn = new Float32Array(n * JOINT_COUNT * 4);
    const move = new Float32Array(n * JOINT_COUNT * 3);
    const lay = (to: Float32Array, from: Float32Array, joint: number, width: number) => {
      for (let k = 0; k < n; k++)
        for (let c = 0; c < width; c++)
          to[(k * JOINT_COUNT + joint) * width + c] = from[k * width + c]!;
    };
    joints.forEach((name, j) => {
      lay(turn, r.numbers(n, 4, ROT, true), j, 4);
      if (MOVES.test(name)) lay(move, r.numbers(n, 3, POS, true), j, 3);
    });
    const bar = h.prop && !h.hands ? r.numbers(n, 3, POS, true) : null;
    const ends = parts.length ? r.numbers(n, parts.length * 6, POS, true) : null;
    let places: Float32Array | null = null;
    if (rigid.length) {
      const raw = r.whole(n, rigid.length * 7, true);
      places = Float32Array.from(raw, (v, i) => v * (i % 7 < 3 ? POS : ROT));
    }
    forms[key] = { count: n, turn, move, bar, parts: ends, rigid: places };
  }
  return {
    rig: h.rig,
    forms,
    aim: aimOf(h.view),
    guides: Object.fromEntries(Object.entries(h.guides).map(([k, v]) => [k, aimOf(v)])),
    box: [cm(h.box[0]), cm(h.box[1])],
    prop: h.prop ?? null,
    hands: (h.hands ?? []).map((name) => joints.indexOf(name)),
    parts: parts.map(stickOf),
    fixed: (h.fixed ?? []).map((p) => ({
      stick: stickOf(p),
      ends: p.slice(4).map((v) => v * 100),
    })),
    rigid,
    pieces: (h.pieces ?? []).map(([name, x, y, z, ...q]) => ({ name, p: cm([x, y, z]), q })),
    water: h.water ? h.water * 100 : null,
    still: h.still ? gearOf(r, h.still) : null,
  };
}
