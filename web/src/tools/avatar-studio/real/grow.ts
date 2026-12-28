/** 資料檔＋滑桿 → 一個人：T 字站姿的點、關節，以及怎麼從資料檔的站姿搬過去。單位公尺。 */
import { type Matrix4, Vector3 } from 'three';
import { type Posed, straighten } from './pose';
import { type Amounts, amountsOf, heightAmounts, type RealSizes } from './sizes';
import type { RealTable } from './table';

export interface Grown extends Posed {
  /** 資料檔的站姿：點，後面接著關節 */
  points: Float32Array;
}
const mix = (t: RealTable, to: Float32Array, amounts: Iterable<readonly [string, number]>) => {
  for (const [name, k] of amounts) {
    const m = t.get(name);
    if (!m || !k) continue;
    const { point, move } = m;
    for (let i = 0; i < point.length; i++) {
      const p = (point[i] as number) * 3;
      const q = i * 3;
      to[p] = (to[p] as number) + (move[q] as number) * k;
      to[p + 1] = (to[p + 1] as number) + (move[q + 1] as number) * k;
      to[p + 2] = (to[p + 2] as number) + (move[q + 2] as number) * k;
    }
  }
};
export function pointsOf(t: RealTable, amounts: Amounts): Float32Array {
  const out = t.points.slice();
  mix(t, out, amounts);
  return out;
}
/** 站直之後有多高：頭頂到脖子照原樣，腿照長度 */
function standing(t: RealTable, p: Float32Array): Posed & { tall: number } {
  const at = (name: string) => {
    const i = (t.count + t.joints.indexOf(name)) * 3;
    return new Vector3(p[i], p[i + 1], p[i + 2]);
  };
  const skin = t.parts[0] as RealTable['parts'][number];
  let [top, sole] = [-9, 9];
  for (let i = skin.from * 3; i < skin.to * 3; i++) {
    const y = p[(t.corner[t.triangles[i] as number] as number) * 3 + 1] as number;
    top = Math.max(top, y);
    sole = Math.min(sole, y);
  }
  const pose = straighten(at, sole - at('foot.L').y);
  const lift = (pose.joints.get('head') as Vector3).y - at('head').y;
  return { ...pose, tall: top + lift };
}
/** 高矮：先用本來就有的高、矮變形，超出去的再整個放大、縮小 */
export function grow(t: RealTable, s: RealSizes): Grown {
  const plain = pointsOf(t, amountsOf(s));
  const goal = s.height / 100;
  const start = standing(t, plain).tall;
  const far = heightAmounts(s, goal > start);
  const most = plain.slice();
  mix(t, most, far);
  const end = standing(t, most).tall;
  const k = Math.min(1, Math.max(0, (goal - start) / (end - start || 1)));
  const points = plain;
  mix(
    t,
    points,
    far.map(([n, v]) => [n, v * k] as const),
  );
  const rest = goal / standing(t, points).tall;
  for (let i = 0; i < points.length; i++) points[i] = (points[i] as number) * rest;
  const { moves, joints } = standing(t, points);
  return { points, moves, joints };
}
/** 每一點照骨頭的份量搬過去 */
export function carry(
  t: Pick<RealTable, 'boneIndex' | 'boneWeight'>,
  moves: readonly Matrix4[],
  points: Float32Array,
  count: number,
): Float32Array {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [points[i * 3], points[i * 3 + 1], points[i * 3 + 2]] as [
      number,
      number,
      number,
    ];
    for (let j = 0; j < 4; j++) {
      const w = (t.boneWeight[i * 4 + j] as number) / 255;
      if (!w) continue;
      const m = (moves[t.boneIndex[i * 4 + j] as number] as Matrix4).elements;
      for (let r = 0; r < 3; r++)
        out[i * 3 + r] =
          (out[i * 3 + r] as number) +
          w *
            ((m[r] as number) * x +
              (m[4 + r] as number) * y +
              (m[8 + r] as number) * z +
              (m[12 + r] as number));
    }
  }
  return out;
}
