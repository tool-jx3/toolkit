/** 把太長的邊切開：布的面太大塊時，讓不開胸部、膝蓋這種圓的地方。 */
import type { RawPart } from './raw';

/** 邊長超過 long（公分）的從中間切。只看長度，所以相鄰的兩片（與接縫兩邊）會切在同一個地方，不會裂開 */
export function refine(part: RawPart, long: number, rounds = 4): RawPart {
  let index = part.index;
  const position = [...part.position];
  const normal = [...part.normal];
  const uv = [...part.uv];
  const joint = [...part.joint];
  const weight = [...part.weight];
  const loose = [...part.loose];
  const hole = [...part.hole];
  const far = (a: number, b: number) =>
    Math.hypot(
      (position[a * 3] as number) - (position[b * 3] as number),
      (position[a * 3 + 1] as number) - (position[b * 3 + 1] as number),
      (position[a * 3 + 2] as number) - (position[b * 3 + 2] as number),
    ) > long;
  const half = (list: number[], a: number, b: number, size: number) => {
    for (let k = 0; k < size; k++)
      list.push(((list[a * size + k] as number) + (list[b * size + k] as number)) / 2);
  };
  const split = (a: number, b: number): number => {
    const v = position.length / 3;
    half(position, a, b, 3);
    half(normal, a, b, 3);
    const l = Math.hypot(...normal.slice(-3)) || 1;
    for (let k = 1; k <= 3; k++)
      normal[normal.length - k] = (normal[normal.length - k] as number) / l;
    half(uv, a, b, 2);
    half(loose, a, b, 1);
    hole.push(hole[a] && hole[b] ? 1 : 0);
    const sum = new Map<number, number>();
    for (const i of [a, b])
      for (let k = i * 4; k < i * 4 + 4; k++)
        sum.set(joint[k] as number, (sum.get(joint[k] as number) ?? 0) + (weight[k] as number));
    const top = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const all = top.reduce((s, t) => s + t[1], 0) || 1;
    for (let k = 0; k < 4; k++) {
      joint.push(top[k]?.[0] ?? 0);
      weight.push((top[k]?.[1] ?? 0) / all);
    }
    return v;
  };
  for (let round = 0; round < rounds; round++) {
    const cuts = new Map<number, number>();
    const size = position.length / 3;
    const middle = (a: number, b: number): number => {
      if (!far(a, b)) return -1;
      const key = Math.min(a, b) * size + Math.max(a, b);
      const v = cuts.get(key) ?? split(a, b);
      cuts.set(key, v);
      return v;
    };
    const next: number[] = [];
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i], index[i + 1], index[i + 2]] as [number, number, number];
      const [x, y, z] = [middle(a, b), middle(b, c), middle(c, a)];
      const cut = [x, y, z].filter((v) => v >= 0).length;
      if (!cut) next.push(a, b, c);
      else if (cut === 3) next.push(a, x, z, x, b, y, z, y, c, x, y, z);
      else {
        /* 轉到第一條要切、最後一條不用切的位置 */
        const [p, q, r, m, n] =
          x >= 0 && z < 0 ? [a, b, c, x, y] : y >= 0 && x < 0 ? [b, c, a, y, z] : [c, a, b, z, x];
        if (cut === 1) next.push(p, m, r, m, q, r);
        else next.push(p, m, r, m, n, r, m, q, n);
      }
    }
    if (!cuts.size) break;
    index = Uint32Array.from(next);
  }
  return {
    ...part,
    position: Float32Array.from(position),
    normal: Float32Array.from(normal),
    uv: Float32Array.from(uv),
    index,
    joint: Uint8Array.from(joint),
    weight: Float32Array.from(weight),
    loose: Float32Array.from(loose),
    hole: Uint8Array.from(hole),
  };
}
