/** 載入的人體 → 這個工具穿衣服、做表情要的東西。在背景做（dress.worker.ts）。 */
import type { Matrix4 } from 'three';
import type { Side } from '@/core/doll/skeleton';
import type { Figure } from '../body';
import type { Geo } from '../mesh';
import { boneOf, rigOf, type Skin, tMatrices } from '../rig';
import { type AnimeFace, faceOfPerson } from './face';
import { type Common, Library } from './grow';
import { type Molded, moldOf, radiusAt, studioBone } from './mold';
import type { Sizes } from './sizes';
import { Tables } from './table';

export interface AnimeBody {
  figure: Figure;
  /** 脖子以下的皮膚（做衣服的姿勢）；手掌另外挑出來做手套 */
  body: { geo: Geo; skin: Skin };
  hands: Record<Side, Geo>;
  face: AnimeFace;
  /** 每一點原本有多少跟著手臂（點很少的模型，打底的衣服照它決定袖口） */
  arms?: Float32Array;
  /** 打底背心的肩帶往脖子加寬（每往外 1 公分，領口多高幾公分） */
  strap?: number;
}

let library: Library | null = null;
const made = new Map<string, AnimeBody>();
/** 讀進模型檔；null＝拿掉 */
export function setModelFile(bytes: Uint8Array | null): void {
  library = bytes && new Library(new Tables(bytes, true));
  made.clear();
}
export const hasModelFile = (): boolean => !!library;

/** T 字 → 做衣服的姿勢：照骨頭的份量帶過去 */
export function settle(
  moves: readonly Matrix4[],
  skin: Skin,
  list: readonly { data: Float32Array; width: 3 | 4; point: boolean }[],
) {
  const e = new Float64Array(12);
  for (let i = 0; i < skin.weights.length / 4; i++) {
    e.fill(0);
    for (let j = 0; j < 4; j++) {
      const w = skin.weights[i * 4 + j] as number;
      if (!w) continue;
      const m = (moves[skin.bones[i * 4 + j] as number] as Matrix4).elements;
      for (let c = 0; c < 4; c++)
        for (let r = 0; r < 3; r++)
          e[c * 3 + r] = (e[c * 3 + r] as number) + (m[c * 4 + r] as number) * w;
    }
    for (const { data, width, point } of list) {
      const k = i * width;
      const [x, y, z] = [data[k], data[k + 1], data[k + 2]] as [number, number, number];
      const v = [0, 1, 2].map(
        (r) =>
          (e[r] as number) * x +
          (e[3 + r] as number) * y +
          (e[6 + r] as number) * z +
          (point ? (e[9 + r] as number) : 0),
      ) as [number, number, number];
      const l = point ? 1 : Math.hypot(x, y, z) / (Math.hypot(...v) || 1);
      for (let r = 0; r < 3; r++) data[k + r] = (v[r] as number) * l;
    }
  }
}
/** 換成 rig.ts 的骨頭編號，同一根的加在一起 */
export function weigh(c: Pick<Common, 'count' | 'boneName' | 'boneIndex' | 'boneWeight'>): Skin {
  const to = c.boneName.map((n) => {
    const b = studioBone(n);
    return Math.max(0, b ? boneOf(b) : 0);
  });
  const bones = new Uint8Array(c.count * 4);
  const weights = new Float32Array(c.count * 4);
  for (let i = 0; i < c.count; i++) {
    let used = 0;
    let sum = 0;
    for (let j = 0; j < 4; j++) {
      const w = c.boneWeight[i * 4 + j] as number;
      if (!w) continue;
      const from = c.boneIndex[i * 4 + j] as number;
      const b = to[from] as number;
      let k = 0;
      while (k < used && bones[i * 4 + k] !== b) k++;
      if (k === used) used++;
      bones[i * 4 + k] = b;
      weights[i * 4 + k] = (weights[i * 4 + k] as number) + w;
      sum += w;
    }
    for (let j = 0; j < 4; j++) weights[i * 4 + j] = (weights[i * 4 + j] as number) / (sum || 1);
  }
  return { bones, weights };
}
/** 手掌另外挑出來：手套照它做 */
export function handsOf(geo: Geo, skin: Skin): Record<Side, Geo> {
  const { position, normal, uv, index } = geo;
  const count = position.length / 3;
  const inHand = (side: Side) => {
    const base = boneOf(`hand${side}`);
    const first = boneOf(`thumb0${side}`);
    return Uint8Array.from({ length: count }, (_, i) => {
      let w = 0;
      for (let j = 0; j < 4; j++) {
        const b = skin.bones[i * 4 + j] as number;
        if (b === base || (b >= first && b < first + 15)) w += skin.weights[i * 4 + j] as number;
      }
      return w > 0.35 ? 1 : 0;
    });
  };
  const handOf = (side: Side): Geo => {
    const yes = inHand(side);
    const list: number[] = [];
    for (let t = 0; t < index.length; t += 3)
      if (yes[index[t] as number] && yes[index[t + 1] as number] && yes[index[t + 2] as number])
        list.push(index[t] as number, index[t + 1] as number, index[t + 2] as number);
    /* 只留手上的點：手套照它做 */
    const used = [...new Set(list)];
    const at = new Map(used.map((v, i) => [v, i]));
    const pick = (a: Float32Array, w: number) =>
      Float32Array.from(used.flatMap((v) => [...a.subarray(v * w, v * w + w)]));
    return {
      position: pick(position, 3),
      normal: pick(normal, 3),
      uv: pick(uv, 2),
      index: Uint32Array.from(list, (v) => at.get(v) as number),
    };
  };
  return { L: handOf('L'), R: handOf('R') };
}
/** 別的地方直接讀的身材數字（配件、口袋、領子的大小）換成差不多的 */
export function figureFrom(m: Molded['mold'], hand: number): Figure {
  const { trunk, arm, metrics } = m;
  const { hips, chest } = metrics.rest;
  const pct = (v: number, plain: number) => (v / plain) * 100;
  return {
    height: metrics.scale * 100,
    head: m.head.k * 100,
    shoulder: pct(metrics.rest.armL.x, 18.2),
    chest: pct(radiusAt(trunk, chest.y + 12), 11.6),
    waist: pct(radiusAt(trunk, hips.y + 14), 9.6),
    hip: pct(radiusAt(trunk, hips.y - 4), 13.2),
    arm: pct(metrics.upper + metrics.fore, 54),
    leg: pct(metrics.thigh + metrics.shin, 83),
    limb: pct(radiusAt(arm, -metrics.upper * 0.45), 4.4),
    hand,
    bust: 0,
    frame: 0,
    mold: m,
  };
}
export function animeBody(sizes: Sizes): AnimeBody | null {
  if (!library) return null;
  const id = JSON.stringify(sizes);
  const hit = made.get(id);
  if (hit) return hit;
  const c = library.common;
  const person = library.build(sizes);
  const { mold, position, unit } = moldOf(c, person, id);
  const skin = weigh(c);
  const normal = person.normals.slice();
  const tangent = person.tangents.slice();
  const shade = c.shade.slice();
  const figure = figureFrom(mold, 100);
  const flat = tMatrices(mold);
  const moves = rigOf(figure).matrices.map((m, i) =>
    m.clone().multiply((flat[i] as Matrix4).clone().invert()),
  );
  settle(moves, skin, [
    { data: position, width: 3, point: true },
    { data: normal, width: 3, point: false },
    { data: tangent, width: 4, point: false },
    { data: shade, width: 4, point: false },
  ]);
  const part = c.parts.find((p) => p.name === 'body') as Common['parts'][number];
  const index = c.triangles.slice(part.from * 3, part.to * 3);
  const geo: Geo = { position, normal, uv: c.uv, index, tangent, shade };
  const out: AnimeBody = {
    figure,
    body: { geo, skin },
    hands: handsOf(geo, skin),
    face: faceOfPerson(c, person, { position, normal, tangent, shade, skin, unit, id }),
  };
  if (made.size > 2) made.clear();
  made.set(id, out);
  return out;
}
