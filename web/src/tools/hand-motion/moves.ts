/** 動作檔的讀法（規格 3.3）：scripts/hand-motion/convert.mjs 存的每秒 30 格，中間用球面內插補。 */
import { inflateSync } from 'fflate';
import { Quaternion, Vector3 } from 'three';
import binUrl from './data/moves.bin?url';
import list from './data/moves.json';
import type { Side } from './rig';

export interface HandPose {
  side: Side;
  /** 手腕在場景的哪裡（mm）、朝哪邊；左手的座標是右手翻過去的 */
  p: Vector3;
  q: Quaternion;
  /** 前臂相對手掌的旋轉（右手的寫法） */
  fore: Quaternion;
  /** 十五個關節（右手的寫法），順序照 FINGERS × 三節 */
  joints: Quaternion[];
}
export interface PropPose {
  kind: string;
  p: Vector3;
  q: Quaternion;
}
export interface Frame {
  hands: HandPose[];
  props: PropPose[];
  /** 寫字：兩筆各寫了多少（0～1） */
  ink?: [number, number];
}
export interface Move {
  id: string;
  count: number;
  seconds: number;
  loop: boolean;
  /** 'r' 或 'rl'：第一隻是主角 */
  hands: string;
  props: string[];
  ink?: number;
  beats: number[];
}
export const MOVES = list as unknown as readonly Move[];
export const FPS = 30;

const JOINTS = 15;
const HAND = 3 + 4 + 4 + JOINTS * 3;
const PROP = 7;
const columnsOf = (m: Move) => m.hands.length * HAND + m.props.length * PROP + (m.ink ? 2 : 0);

let raw: Uint8Array | null = null;
const cache = new Map<string, Int16Array>();
export function setMoves(packed: Uint8Array): void {
  raw = inflateSync(packed);
  cache.clear();
}
let loading: Promise<void> | null = null;
/** 動作檔（約 190 kB）；放圖之前先等它 */
export function loadMoves(): Promise<void> {
  if (raw) return Promise.resolve();
  loading ??= fetch(binUrl)
    .then((r) => {
      if (!r.ok) throw new Error(`動作檔讀不到（${r.status}）`);
      return r.arrayBuffer();
    })
    .then((b) => setMoves(new Uint8Array(b)))
    .catch((e) => {
      loading = null;
      throw e;
    });
  return loading;
}
/** 一欄一欄排好：data[欄 × 格數 + 第幾格] */
function table(m: Move): Int16Array {
  const had = cache.get(m.id);
  if (had) return had;
  if (!raw) throw new Error('動作檔還沒讀');
  let at = 0;
  for (const v of MOVES) {
    if (v.id === m.id) break;
    at += columnsOf(v) * v.count * 2;
  }
  const cols = columnsOf(m);
  const n = m.count;
  const out = new Int16Array(cols * n);
  for (let c = 0; c < cols; c++) {
    let last = 0;
    for (let i = 0; i < n; i++) {
      last = (last + raw[at + i]! + (raw[at + n + i]! << 8)) & 0xffff;
      out[c * n + i] = last;
    }
    at += n * 2;
  }
  cache.set(m.id, out);
  return out;
}
export const moveOf = (id: string): Move | undefined => MOVES.find((m) => m.id === id);

/** 動作在第幾秒的樣子 */
export function moveAt(m: Move, seconds: number): Frame {
  const data = table(m);
  const n = m.count;
  const f = Math.max(0, Math.min(n - 1, (seconds / m.seconds) * (n - 1)));
  const i = Math.min(n - 2, Math.floor(f));
  const u = f - i;
  let c = 0;
  const num = (scale: number) => {
    const at = c++ * n + i;
    return (data[at]! + (data[at + 1]! - data[at]!) * u) / scale;
  };
  const place = () => new Vector3(num(50), num(50), num(50));
  const quat = () => new Quaternion(num(32767), num(32767), num(32767), num(32767)).normalize();
  const joint = () => {
    const read = (k: number) => {
      const [x, y, z] = [0, 1, 2].map((j) => data[(c + j) * n + k]! / 32767) as [
        number,
        number,
        number,
      ];
      return new Quaternion(x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)));
    };
    const q = read(i).slerp(read(i + 1), u);
    c += 3;
    return q;
  };
  const hands = [...m.hands].map((side): HandPose => {
    const p = place();
    const q = quat();
    /* 檔案裡存的是前臂在場景的方向 */
    const fore = q.clone().invert().multiply(quat());
    if (side === 'l') fore.set(-fore.x, -fore.y, fore.z, fore.w);
    return {
      side: side as Side,
      p,
      q,
      fore,
      joints: Array.from({ length: JOINTS }, joint),
    };
  });
  const props = m.props.map((kind) => ({ kind, p: place(), q: quat() }));
  return { hands, props, ...(m.ink ? { ink: [num(32767), num(32767)] as [number, number] } : {}) };
}
