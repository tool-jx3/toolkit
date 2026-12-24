/** 一塊模型裡沒有連在一起的部分分開（椅子的每一根腳各自一塊） */
import { BufferAttribute, BufferGeometry } from 'three';

export function splitParts(g: BufferGeometry): BufferGeometry[] {
  const p = g.getAttribute('position');
  const ix = g.getIndex();
  const n = ix ? ix.count : p.count;
  const ids = new Map<string, number>();
  const link: number[] = [];
  const root = (i: number): number => {
    let k = i;
    while (link[k] !== k) k = link[k] = link[link[k]!]!;
    return k;
  };
  const idOf = (i: number) => {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 200)).join();
    let id = ids.get(key);
    if (id === undefined) {
      id = link.length;
      ids.set(key, id);
      link.push(id);
    }
    return id;
  };
  const corner: number[] = [];
  const point: number[] = [];
  for (let k = 0; k < n; k++) {
    const i = ix ? ix.getX(k) : k;
    point.push(i);
    corner.push(idOf(i));
  }
  for (let t = 0; t < n; t += 3)
    for (const k of [1, 2]) {
      const [a, b] = [root(corner[t]!), root(corner[t + k]!)];
      if (a !== b) link[a] = b;
    }
  const groups = new Map<number, number[]>();
  for (let t = 0; t < n; t += 3) {
    const r = root(corner[t]!);
    const list = groups.get(r) ?? [];
    for (let k = 0; k < 3; k++) {
      const i = point[t + k]!;
      list.push(p.getX(i), p.getY(i), p.getZ(i));
    }
    groups.set(r, list);
  }
  return [...groups.values()].map((v) => {
    const out = new BufferGeometry();
    out.setAttribute('position', new BufferAttribute(new Float32Array(v), 3));
    return out;
  });
}
