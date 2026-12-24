/**
 * 從影片抓下來、還沒整理過的動作（規格 3.1）：每一格的關節點、手、臉。
 * 整理的設定（平滑、鏡頭高度…）改了就從這裡重新算，不用再看一次影片。
 */
import type { Person, Spot } from '@/core/doll/photo';
import { FINGER_KEYS, type Fingers, type Side } from '@/core/doll/skeleton';

/** 臉的數字：0～1；eyeX、eyeY 是 −1～1（往自己的左邊、往上是正的） */
export const FACE_KEYS = [
  'blinkL',
  'blinkR',
  'jaw',
  'pucker',
  'smile',
  'frown',
  'browUp',
  'browDown',
  'eyeX',
  'eyeY',
] as const;
export type FaceKey = (typeof FACE_KEYS)[number];
export interface FaceShot {
  values: number[];
  /** 頭朝哪裡（鏡頭的座標：右、上、朝鏡頭） */
  turn: [number, number, number, number];
}
export interface TakeFrame extends Person {
  /** 照片的寬在這個人站的地方是幾公尺：人走近鏡頭時變小 */
  span: number;
  /** 每根手指彎多少：算起來慢，抓的時候就算好存著 */
  bend: Record<Side, Fingers | null>;
  face: FaceShot | null;
  /** 這一格換了鏡頭：位置不能和前一格比 */
  cut: boolean;
}
export interface Take {
  fps: number;
  /** 影片的寬高（px） */
  width: number;
  height: number;
  /** null＝這一格沒找到人 */
  frames: (TakeFrame | null)[];
}
export const MAX_FRAMES = 1800;

/* ---------- 存檔：全部換成 16 位元的整數 ---------- */

const MAGIC = 0x314d4b54; // TKM1
const BODY = 33;
const HAND = 21;
/** 一格最多幾個數字：旗標、身體、兩隻手的點與彎曲、臉 */
const SIZE = 2 + BODY * 4 + (HAND * 3 + FINGER_KEYS.length) * 2 + FACE_KEYS.length + 4;
/** 照片上的位置、公尺、0～1 各乘多少 */
const K = { image: 8000, metre: 8000, unit: 30000, span: 800, bend: 100 };
const short = (v: number, k: number) => Math.max(-32767, Math.min(32767, Math.round(v * k) || 0));

export function packTake(t: Take): Uint8Array {
  const head = new ArrayBuffer(20);
  const h = new DataView(head);
  h.setUint32(0, MAGIC, true);
  h.setFloat32(4, t.fps, true);
  h.setUint32(8, t.width, true);
  h.setUint32(12, t.height, true);
  h.setUint32(16, t.frames.length, true);
  const out = new Uint8Array(20 + t.frames.length * SIZE * 2);
  out.set(new Uint8Array(head));
  const data = new DataView(out.buffer, 20);
  t.frames.forEach((f, n) => {
    if (!f) return;
    let at = n * SIZE * 2;
    const put = (v: number, k: number) => {
      data.setInt16(at, short(v, k), true);
      at += 2;
    };
    put(1 + (f.hands.L ? 2 : 0) + (f.hands.R ? 4 : 0) + (f.face ? 8 : 0) + (f.cut ? 16 : 0), 1);
    put(f.span, K.span);
    for (let i = 0; i < BODY; i++) {
      put(f.image[i]!.x, K.image);
      put(f.image[i]!.y, K.image);
      put(f.world[i]!.z, K.metre);
      put(f.image[i]!.v, K.unit);
    }
    for (const s of ['L', 'R'] as const) {
      for (let i = 0; i < HAND; i++) {
        const p = f.hands[s]?.[i];
        const o = f.hands[s]?.[0];
        put(p && o ? p.x - o.x : 0, K.metre);
        put(p && o ? p.y - o.y : 0, K.metre);
        put(p && o ? p.z - o.z : 0, K.metre);
      }
      for (const key of FINGER_KEYS) put(f.bend[s]?.[key] ?? 0, K.bend);
    }
    for (let i = 0; i < FACE_KEYS.length; i++) put(f.face?.values[i] ?? 0, K.unit);
    for (let i = 0; i < 4; i++) put(f.face?.turn[i] ?? 0, K.unit);
  });
  return out;
}

/** 壞掉的檔案丟例外。world 的左右、上下從照片上的位置算回來（同 photo.ts 的 firm） */
export function unpackTake(bytes: Uint8Array): Take {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 20 || view.getUint32(0, true) !== MAGIC) throw new Error('不是動作的檔案');
  const fps = view.getFloat32(4, true);
  const width = view.getUint32(8, true);
  const height = view.getUint32(12, true);
  const count = view.getUint32(16, true);
  if (
    !(fps > 0 && fps <= 120) ||
    !width ||
    !height ||
    !count ||
    count > MAX_FRAMES * 2 ||
    bytes.length < 20 + count * SIZE * 2
  )
    throw new Error('動作的檔案壞掉了');
  const frames = Array.from({ length: count }, (_, n): TakeFrame | null => {
    let at = 20 + n * SIZE * 2;
    const get = (k: number) => {
      const v = view.getInt16(at, true) / k;
      at += 2;
      return v;
    };
    const flag = get(1);
    if (!(flag & 1)) return null;
    const span = get(K.span);
    const image: Spot[] = [];
    const world: Spot[] = [];
    for (let i = 0; i < BODY; i++) {
      const [x, y, z, v] = [get(K.image), get(K.image), get(K.metre), get(K.unit)];
      image.push({ x, y, z, v });
      world.push({ x: x * span, y: ((y * height) / width) * span, z, v });
    }
    const hands: Record<Side, Spot[] | null> = { L: null, R: null };
    const bend: Record<Side, Fingers | null> = { L: null, R: null };
    for (const [s, bit] of [
      ['L', 2],
      ['R', 4],
    ] as const) {
      const list = Array.from({ length: HAND }, () => ({
        x: get(K.metre),
        y: get(K.metre),
        z: get(K.metre),
        v: 1,
      }));
      const bent = Object.fromEntries(FINGER_KEYS.map((key) => [key, get(K.bend)]));
      if (flag & bit) {
        hands[s] = list;
        bend[s] = bent as unknown as Fingers;
      }
    }
    const values = FACE_KEYS.map(() => get(K.unit));
    const turn = [get(K.unit), get(K.unit), get(K.unit), get(K.unit)] as FaceShot['turn'];
    return {
      span,
      image,
      world,
      hands,
      bend,
      face: flag & 8 ? { values, turn } : null,
      cut: !!(flag & 16),
    };
  });
  return { fps, width, height, frames };
}

/* ---------- 放進資產庫、專案檔：資產庫認得 JSON，所以包成文字 ---------- */

export function takeToText(t: Take): string {
  const b = packTake(t);
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return JSON.stringify({ format: 'trpg-toolkit:motion', version: 1, data: btoa(s) });
}
export function takeFromText(text: string): Take {
  const r = JSON.parse(text) as { data?: unknown } | null;
  if (typeof r?.data !== 'string') throw new Error('不是動作的檔案');
  return unpackTake(Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0)));
}
