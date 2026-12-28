/**
 * 少面數版本：把三角形減到指定的數量以內。
 *
 * 用 meshoptimizer 的減面：只挑掉多的點，留下的點位置不動，所以貼圖位置、骨架份量、表情都還能用。
 * 每一塊用同一個「最多可以差多少」來減，先定差多少、再看剩幾個，找到剛好在數量以內的那個值；
 * 這樣平的地方減得多、臉和手指這種細的地方留得多。臉再放大來看，五官才不會糊掉。
 */
import type { MeshoptSimplifier } from 'meshoptimizer/simplifier';

/** 一塊要存的形狀（公尺） */
export interface Mesh {
  index: Uint32Array;
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array | null;
  /** 跟著哪些骨頭：每點四個編號與份量 */
  bones?: Uint16Array;
  weights?: Float32Array;
  /** 每一點照份量平均的骨頭位置：關節附近才會留夠點，彎起來不會折成一片 */
  pull?: Float32Array;
  /** 每種表情每一點移多少 */
  shifts?: Float32Array[];
  /** 要看得多仔細：1＝平常；臉、頭髮、飾品要留多一點 */
  zoom?: number;
}
/** 可以選的數量；0＝照原本 */
export const FACES = [0, 70_000, 30_000, 15_000] as const;

const GROUPS = 8;
/** 位置以外也要顧的：面的方向、貼圖位置、骨頭、表情 */
function guards(m: Mesh): { data: Float32Array; size: number; weights: number[] } {
  const n = m.position.length / 3;
  const groups = m.shifts ? GROUPS : 0;
  const size = 3 + (m.uv ? 2 : 0) + (m.pull ? 3 : 0) + groups * 3;
  const data = new Float32Array(n * size);
  const weights: number[] = [0.02, 0.02, 0.02];
  const put = (from: Float32Array, k: number, at: number, sign = 1) => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++) {
        const to = i * size + at + j;
        data[to] = (data[to] as number) + sign * (from[i * k + j] as number);
      }
  };
  put(m.normal, 3, 0);
  let at = 3;
  if (m.uv) {
    put(m.uv, 2, at);
    weights.push(0.1, 0.1);
    at += 2;
  }
  if (m.pull) {
    put(m.pull, 3, at);
    weights.push(0.15, 0.15, 0.15);
    at += 3;
  }
  /* 表情很多，併成幾組一起看 */
  m.shifts?.forEach((s, i) => {
    put(s, 3, at + (i % GROUPS) * 3, Math.floor(i / GROUPS) % 2 ? -1 : 1);
  });
  for (let i = 0; i < groups * 3; i++) weights.push(1);
  return { data, size, weights };
}
/** 只留用得到的點 */
function keep(m: Mesh, index: Uint32Array): Mesh {
  const to = new Int32Array(m.position.length / 3).fill(-1);
  const list: number[] = [];
  const next = index.map((i) => {
    if ((to[i] as number) < 0) {
      to[i] = list.length;
      list.push(i);
    }
    return to[i] as number;
  });
  const pick = <T extends Float32Array | Uint16Array>(from: T, k: number): T => {
    const out = from.slice(0, list.length * k) as T;
    list.forEach((i, at) => {
      for (let j = 0; j < k; j++) out[at * k + j] = from[i * k + j] as number;
    });
    return out;
  };
  return {
    ...m,
    index: next,
    position: pick(m.position, 3),
    normal: pick(m.normal, 3),
    uv: m.uv && pick(m.uv, 2),
    ...(m.bones ? { bones: pick(m.bones, 4) } : {}),
    ...(m.weights ? { weights: pick(m.weights, 4) } : {}),
    ...(m.pull ? { pull: pick(m.pull, 3) } : {}),
    ...(m.shifts ? { shifts: m.shifts.map((s) => pick(s, 3)) } : {}),
  };
}
/** 臉放大來看，五官才不會糊掉、眼白才不會穿出來；頭髮一層疊一層，太粗會破；飾品都很細，不放大整條會不見 */
export const ZOOM = { Face: 9, Hair: 2, Body: 1, Accessory: 9 } as const;
/** 平常縮成一點、做表情才出現的（嘴巴裡面、眼淚）：照出現最大的那個樣子來減 */
function shown(m: Mesh): Float32Array {
  const reach = (p: Float32Array) => {
    let most = 0;
    for (let i = 3; i < p.length; i++)
      most = Math.max(most, Math.abs((p[i] as number) - (p[i % 3] as number)));
    return most;
  };
  let best = m.position;
  let size = reach(best);
  if (size > 0.004) return best;
  for (const s of m.shifts ?? []) {
    const p = m.position.map((v, i) => v + (s[i] as number));
    const now = reach(p);
    if (now > size * 1.5 + 1e-6) [best, size] = [p, now];
  }
  return best;
}
const total = (list: readonly { length: number }[]) => list.reduce((s, v) => s + v.length, 0) / 3;

/** 減到 most 個三角形以內；整塊都不見的拿掉（回傳 null），順序和原本一樣 */
export function thinWith(
  tool: typeof MeshoptSimplifier,
  meshes: readonly Mesh[],
  most: number,
): (Mesh | null)[] {
  if (!most || total(meshes.map((m) => m.index)) <= most) return [...meshes];
  const list = meshes.map((m) => {
    const zoom = m.zoom ?? 1;
    const g = guards(m);
    return {
      m,
      data: g.data,
      size: g.size,
      weights: g.weights.map((w) => w * zoom),
      position: zoom === 1 ? m.position : shown(m).map((v) => v * zoom),
    };
  });
  const at = (error: number) =>
    list.map(
      ({ m, data, size, weights, position }) =>
        tool.simplifyWithAttributes(m.index, position, 3, data, size, weights, null, 0, error, [
          'ErrorAbsolute',
          'Prune',
        ])[0],
    );
  /* 差的距離從 0.1 公釐到 20 公分，用倍數來找 */
  let [low, high] = [Math.log(1e-4), Math.log(0.2)];
  let best = at(Math.exp(high));
  for (let i = 0; i < 9; i++) {
    const middle = (low + high) / 2;
    const now = at(Math.exp(middle));
    if (total(now) > most) low = middle;
    else {
      high = middle;
      best = now;
    }
  }
  return meshes.map((m, i) => {
    const index = best[i] as Uint32Array;
    return index.length ? keep(m, index) : null;
  });
}
export async function thin(meshes: readonly Mesh[], most: number): Promise<(Mesh | null)[]> {
  if (!most) return [...meshes];
  const { MeshoptSimplifier: tool } = await import('meshoptimizer/simplifier');
  await tool.ready;
  return thinWith(tool, meshes, most);
}
