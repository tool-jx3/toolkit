/** 寫實的人 → 這個工具穿衣服、做表情要的東西（和載入的人體同一種格式）。在背景做。 */
import { Matrix4, Vector3 } from 'three';
import { type AnimeFace, type FaceMove, facing } from '../anime/face';
import type { PartName } from '../anime/grow';
import { crestOf, type Measurable, moldOf, studioBone } from '../anime/mold';
import { type AnimeBody, figureFrom, handsOf } from '../anime/person';
import type { Geo } from '../mesh';
import { type Binder, best, binder, boneOf, rigOf, type Skin, tMatrices } from '../rig';
import { carry, type Grown, grow } from './grow';
import { ancestry, type RealSizes } from './sizes';
import { RealTable } from './table';

export interface RealOrder {
  sizes: RealSizes;
  /** 睫毛、眉毛的樣式 */
  lash: string;
  brow: string;
}
let table: RealTable | null = null;
const made = new Map<string, AnimeBody>();
export function setRealFile(bytes: Uint8Array | null): void {
  table = bytes && new RealTable(bytes);
  made.clear();
}
type V3 = [number, number, number];

/* ---------- 骨頭 ---------- */
const FINGER = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];
const JOINT = ['Proximal', 'Intermediate', 'Distal'];
const PLAIN: Record<string, string> = {
  hips: 'hips',
  spine: 'spine',
  chest: 'chest',
  neck: 'neck',
  head: 'head',
};
const LIMB: Record<string, string> = {
  shoulder: 'Shoulder',
  cap: 'UpperArm',
  upperarm01: 'UpperArm',
  upperarm02: 'UpperArm',
  lowerarm01: 'LowerArm',
  lowerarm02: 'LowerArm',
  hand: 'Hand',
  upperleg01: 'UpperLeg',
  upperleg02: 'UpperLeg',
  lowerleg01: 'LowerLeg',
  lowerleg02: 'LowerLeg',
  foot: 'Foot',
  toes: 'Toes',
};
/** 資料檔的骨頭 → VRM 的名字 */
export function humanBone(name: string): string {
  const [n, s] = name.split('.') as [string, string | undefined];
  if (!s) return PLAIN[n] ?? 'head';
  const side = s === 'L' ? 'left' : 'right';
  const f = /^finger(\d)-(\d)$/.exec(n);
  if (!f) return side + (LIMB[n] ?? 'Hand');
  const [digit, part] = [Number(f[1]) - 1, Number(f[2]) - 1];
  return `${side}${FINGER[digit]}${(digit ? JOINT : ['Metacarpal', 'Proximal', 'Distal'])[part]}`;
}

/* ---------- 眼球 ---------- */
/** 眼球比眼睛大：虹膜在正面，半徑佔多少（角度） */
export const IRIS = 0.44;
interface Ball {
  position: number[];
  uv: number[];
  index: number[];
}
/** 正對 +z 的球面，從正中間到 most 這個角度 */
export function ball(c: Vector3, r: number, most: number, rings: number, spokes: number): Ball {
  const out: Ball = { position: [], uv: [], index: [] };
  for (let i = 0; i <= rings; i++) {
    const a = (most * i) / rings;
    for (let j = 0; j <= spokes; j++) {
      const b = (j / spokes) * Math.PI * 2;
      const [x, y] = [Math.cos(b), Math.sin(b)];
      out.position.push(
        c.x + Math.sin(a) * x * r,
        c.y + Math.sin(a) * y * r,
        c.z + Math.cos(a) * r,
      );
      out.uv.push(0.5 + (x * i) / rings / 2, 0.5 + (y * i) / rings / 2);
      if (i === rings || j === spokes) continue;
      const k = i * (spokes + 1) + j;
      const n = k + spokes + 1;
      if (i) out.index.push(k, n + 1, k + 1);
      out.index.push(k, n, n + 1);
    }
  }
  return out;
}

/* ---------- 表情 ---------- */
type Unit = readonly [name: string, k: number];
/** 這個工具的表情 → 資料檔的動作單位；@ 是左右 */
const FACE: Record<string, readonly Unit[]> = {
  blink: [['eye-@-closure', 1]],
  joy: [
    ['eye-@-closure', 0.9],
    ['eye-@-slit', 0.5],
  ],
  wide: [['eye-@-opened-up', 0.9]],
  raise: [
    ['eyebrows-@-up', 0.9],
    ['eyebrows-@-extern-up', 0.25],
  ],
  worry: [['eyebrows-@-inner-up', 1]],
  frown: [['eyebrows-@-down', 1]],
};
const MOUTH: Record<string, readonly Unit[]> = {
  a: [
    ['mouth-open', 0.72],
    ['mouth-upward-retraction', 0.45],
  ],
  i: [
    ['mouth-retraction', 0.6],
    ['mouth-part-later', 0.7],
    ['mouth-open', 0.25],
  ],
  o: [
    ['mouth-open', 0.5],
    ['mouth-pursing', 0.6],
  ],
  u: [['mouth-pursing', 0.9]],
  smile: [['mouth-corner-puller', 0.9]],
  sulk: [
    ['mouth-depression', 0.8],
    ['mouth-elevation', 0.2],
  ],
};
/** 上排牙齒往下多少（公尺） */
const SHOW_TEETH: Partial<Record<string, number>> = { a: 0.008, i: 0.006, o: 0.004 };
const GAZE = [
  ['lookLeft', 0, 0.3],
  ['lookRight', 0, -0.3],
  ['lookUp', -0.24, 0],
  ['lookDown', 0.24, 0],
] as const;

const normalAt = (p: Float32Array, tri: ArrayLike<number>) => facing(p, tri, p.length / 3);

export function realBody(o: RealOrder): AnimeBody | null {
  const t = table;
  if (!t) return null;
  const id = `real:${JSON.stringify(o)}`;
  const hit = made.get(id);
  if (hit) return hit;
  const g = grow(t, o.sizes);
  const out = build(t, g, o, id);
  if (made.size > 2) made.clear();
  made.set(id, out);
  return out;
}

function build(t: RealTable, g: Grown, o: RealOrder, id: string): AnimeBody {
  const moves = t.bones.map((b) => g.moves.get(b) as Matrix4);
  const names = [...new Set(t.bones.map(humanBone))];
  const toHuman = t.bones.map((b) => names.indexOf(humanBone(b)));
  const headBone = names.indexOf('head');

  /* 每一點的權重：換成 VRM 的骨頭，同一根加在一起 */
  const boneIndex = new Uint8Array(t.count * 4);
  const boneWeight = new Float32Array(t.count * 4);
  for (let i = 0; i < t.count; i++) {
    let used = 0;
    for (let j = 0; j < 4; j++) {
      const w = (t.boneWeight[i * 4 + j] as number) / 255;
      if (!w) continue;
      const b = toHuman[t.boneIndex[i * 4 + j] as number] as number;
      let k = 0;
      while (k < used && boneIndex[i * 4 + k] !== b) k++;
      if (k === used) used++;
      boneIndex[i * 4 + k] = b;
      boneWeight[i * 4 + k] = (boneWeight[i * 4 + k] as number) + w;
    }
  }
  const inHead = Uint8Array.from({ length: t.count }, (_, i) => {
    let w = 0;
    for (let j = 0; j < 4; j++)
      if (boneIndex[i * 4 + j] === headBone) w += boneWeight[i * 4 + j] as number;
    return w > 0.5 ? 1 : 0;
  });

  /* 零件：皮膚分成頭與身體 */
  const lists: { name: PartName; index: number[] }[] = [];
  const at = (c: number) => t.corner[c] as number;
  const skin = { head: [] as number[], body: [] as number[] };
  for (const p of t.parts) {
    if (p.name === 'eyeL' || p.name === 'eyeR') continue;
    const index = [...t.triangles.subarray(p.from * 3, p.to * 3)];
    if (p.name !== 'skin') {
      lists.push({ name: p.name, index });
      continue;
    }
    for (let i = 0; i < index.length; i += 3) {
      const v = [index[i], index[i + 1], index[i + 2]] as V3;
      (v.every((c) => inHead[at(c)]) ? skin.head : skin.body).push(...v);
    }
  }
  lists.unshift({ name: 'body', index: skin.body }, { name: 'head', index: skin.head });

  /* 資料檔的點之後接著：眼球、睫毛、眉毛 */
  const corners = t.corner.length;
  const extra: number[] = [];
  const extraUv: number[] = [];
  const next = () => corners + extra.length / 3;
  const eyes: { from: number; to: number; center: Vector3 }[] = [];
  const white: number[] = [];
  const iris: number[] = [];
  for (const s of ['L', 'R'] as const) {
    const p = t.parts.find((v) => v.name === `eye${s}`) as RealTable['parts'][number];
    const j = (t.count + t.joints.indexOf(`eye.${s}`)) * 3;
    const c = new Vector3(g.points[j], g.points[j + 1], g.points[j + 2]);
    let r = 0;
    for (let i = p.from * 3; i < p.to * 3; i++) {
      const v = at(t.triangles[i] as number) * 3;
      r = Math.max(
        r,
        Math.hypot(
          (g.points[v] as number) - c.x,
          (g.points[v + 1] as number) - c.y,
          (g.points[v + 2] as number) - c.z,
        ),
      );
    }
    const from = next();
    for (const [list, b] of [
      [white, ball(c, r * 0.985, 1.75, 14, 28)],
      [iris, ball(c, r * 0.99, IRIS, 5, 28)],
    ] as const) {
      const base = next();
      extra.push(...b.position);
      extraUv.push(...b.uv);
      list.push(...b.index.map((i) => i + base));
    }
    eyes.push({ from, to: next(), center: c });
  }
  lists.push({ name: 'white', index: white }, { name: 'iris', index: iris });
  const cards: { base: number; list: number[] }[] = [];
  for (const [name, want] of [
    ['lash', o.lash],
    ['brow', o.brow],
  ] as const) {
    const card = t.cards.find((c) => c.name === want);
    if (!card) continue;
    const used = [...new Set(t.cardFace.subarray(card.from * 3, card.to * 3))];
    const base = next();
    const order = new Map(used.map((v, i) => [v, base + i]));
    for (const v of used) {
      for (let k = 0; k < 3; k++) {
        let sum = t.cardBy[v * 6 + 3 + k] as number;
        for (let q = 0; q < 3; q++)
          sum +=
            (t.cardBy[v * 6 + q] as number) *
            (g.points[(t.cardOn[v * 3 + q] as number) * 3 + k] as number);
        extra.push(sum);
      }
      extraUv.push(t.cardUv[v * 2] as number, t.cardUv[v * 2 + 1] as number);
    }
    lists.push({
      name,
      index: Array.from(
        t.cardFace.subarray(card.from * 3, card.to * 3),
        (v) => order.get(v) as number,
      ),
    });
    cards.push({ base, list: used });
  }
  const count = next();
  const allIndex = new Uint8Array(count * 4);
  const allWeight = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    if (i < corners) {
      allIndex.set(boneIndex.subarray(at(i) * 4, at(i) * 4 + 4), i * 4);
      allWeight.set(boneWeight.subarray(at(i) * 4, at(i) * 4 + 4), i * 4);
    } else {
      allIndex[i * 4] = headBone;
      allWeight[i * 4] = 1;
    }
  }

  /* T 字站姿：量身材 */
  const headMove = g.moves.get('head') as Matrix4;
  const spread = (base: Float32Array, head: Matrix4) => {
    const all = new Float32Array(count * 3);
    for (let i = 0; i < corners; i++) all.set(base.subarray(at(i) * 3, at(i) * 3 + 3), i * 3);
    const v = new Vector3();
    for (let i = 0; i < extra.length; i += 3) {
      v.set(extra[i] as number, extra[i + 1] as number, extra[i + 2] as number).applyMatrix4(head);
      all.set([v.x, v.y, v.z], corners * 3 + i);
    }
    return all;
  };
  const triangles: number[] = [];
  const parts = lists.map(({ name, index }) => {
    const from = triangles.length / 3;
    for (const i of index) triangles.push(i);
    return {
      name,
      picture: name === 'body' ? 0 : name === 'head' ? 1 : 2,
      from,
      to: triangles.length / 3,
    };
  });
  const bones = new Float64Array(names.length * 3);
  t.joints.forEach((j) => {
    const p = g.joints.get(j);
    const n = names.indexOf(humanBone(j));
    if (p && n >= 0 && !/^(finger\d-4|eye)/.test(j)) bones.set([p.x, p.y, p.z], n * 3);
  });
  const c: Measurable = {
    count,
    triangles: Uint32Array.from(triangles),
    parts,
    boneName: names,
    boneIndex: allIndex,
    boneWeight: allWeight,
  };
  const { mold, unit } = moldOf(
    c,
    { points: spread(carry(t, moves, g.points, t.count), headMove), bones },
    id,
  );

  /* 資料檔的站姿 → 做衣服的姿勢，一次搬到 */
  const figure = figureFrom(mold, 100);
  const flat = tMatrices(mold);
  const big = new Matrix4().makeScale(unit * 100, unit * 100, unit * 100);
  const toBuild = rigOf(figure).matrices.map((m, i) =>
    m
      .clone()
      .multiply((flat[i] as Matrix4).clone().invert())
      .multiply(big),
  );
  const studio = names.map((n) => Math.max(0, boneOf(studioBone(n) ?? 'hips')));
  const total = t.bones.map((_, b) =>
    (toBuild[studio[toHuman[b] as number] as number] as Matrix4)
      .clone()
      .multiply(moves[b] as Matrix4),
  );
  const headTotal = total[t.bones.indexOf('head')] as Matrix4;
  const base = carry(t, total, g.points, t.count);
  const position = spread(base, headTotal);
  const skinTri = t.triangles.subarray(0, (t.parts[0]?.to ?? 0) * 3).map(at);
  const normals = (p: Float32Array) => {
    const own = normalAt(p, skinTri);
    const all = new Float32Array(count * 3);
    for (let i = 0; i < corners; i++) all.set(own.subarray(at(i) * 3, at(i) * 3 + 3), i * 3);
    return all;
  };
  const normal = normals(base);
  /* 眼球、牙齒、眉毛自己的方向 */
  const others = lists
    .filter((l) => l.name !== 'body' && l.name !== 'head')
    .flatMap((l) => l.index);
  const own = facing(position, others, count);
  for (const i of new Set(others)) normal.set(own.subarray(i * 3, i * 3 + 3), i * 3);

  const uv = new Float32Array(count * 2);
  uv.set(t.uv);
  uv.set(extraUv, corners * 2);
  const weights: Skin = {
    bones: allIndex.map((b) => studio[b] as number),
    weights: allWeight,
  };
  blendBind(position, weights, binder(rigOf(figure)));
  const geo: Geo = { position, normal, uv, index: Uint32Array.from(skin.body) };
  mold.crest = crestOf(position, [...skin.body, ...skin.head], mold.metrics);

  /* 臉：只留用到的點 */
  const mine = lists.filter((l) => l.name !== 'body');
  const number = new Int32Array(count).fill(-1);
  const list: number[] = [];
  const faceParts = mine.map(({ name, index }) => ({
    name,
    index: Uint32Array.from(index, (i) => {
      if ((number[i] as number) < 0) {
        number[i] = list.length;
        list.push(i);
      }
      return number[i] as number;
    }),
  }));
  const pick = (a: Float32Array, w: number) => {
    const p = new Float32Array(list.length * w);
    list.forEach((v, i) => {
      p.set(a.subarray(v * w, v * w + w), i * w);
    });
    return p;
  };
  const face: AnimeFace = {
    id,
    geo: { position: pick(position, 3), normal: pick(normal, 3), uv: pick(uv, 2) },
    skin: {
      bones: Uint8Array.from(list.flatMap(() => [boneOf('head'), 0, 0, 0])),
      weights: pick(weights.weights, 4),
    },
    parts: faceParts,
    moves: [],
  };
  list.forEach((v, i) => {
    for (let j = 0; j < 4; j++) face.skin.bones[i * 4 + j] = weights.bones[v * 4 + j] as number;
  });

  /* 表情 */
  const deep = insideMouth(t);
  /* 上排牙齒（牙齒那一塊的前半）：嘴張開時往下露出來一點，不然會整排藏在上唇後面 */
  const teeth = t.parts.find((p) => p.name === 'teeth') as RealTable['parts'][number];
  const upper = new Set(
    [...t.triangles.subarray(teeth.from * 3, ((teeth.from + teeth.to) / 2) * 3)].map(at),
  );
  const race = Object.entries(ancestry(o.sizes));
  const turn = new Matrix4().extractRotation(headTotal);
  const k = unit * 100;
  /** 資料檔的點各移動多少 → 每個零件的點 */
  const put = (name: string, units: readonly Unit[]) => {
    const shift = new Float32Array(t.count * 3);
    for (const [u, amount] of units)
      for (const [r, share] of race) {
        const m = share && t.get(`expression/units/${r}/${u}`);
        if (!m) continue;
        m.point.forEach((i, q) => {
          if (i >= t.count) return;
          for (let c2 = 0; c2 < 3; c2++)
            shift[i * 3 + c2] =
              (shift[i * 3 + c2] as number) + (m.move[q * 3 + c2] as number) * amount * share;
        });
      }
    const show = SHOW_TEETH[name];
    if (show) for (const i of upper) shift[i * 3 + 1] = (shift[i * 3 + 1] as number) - show;
    const v = new Vector3();
    const moved = base.slice();
    for (let i = 0; i < t.count; i++) {
      v.set(shift[i * 3] as number, shift[i * 3 + 1] as number, shift[i * 3 + 2] as number);
      if (!v.lengthSq()) continue;
      v.applyMatrix4(turn).multiplyScalar(k);
      if (deep[i]) {
        /* 嘴巴裡面往內收，張大嘴時才不會從臉頰戳出來 */
        const l = v.length();
        v.x -= Math.sign(base[i * 3] as number) * l * 0.5;
        v.z -= l * 0.35;
      }
      shift.set([v.x, v.y, v.z], i * 3);
      for (let c2 = 0; c2 < 3; c2++)
        moved[i * 3 + c2] = (moved[i * 3 + c2] as number) + (shift[i * 3 + c2] as number);
    }
    const after = normals(moved);
    const all = new Float32Array(count * 3);
    for (let i = 0; i < corners; i++) all.set(shift.subarray(at(i) * 3, at(i) * 3 + 3), i * 3);
    for (const card of cards)
      card.list.forEach((w, i) => {
        for (let c2 = 0; c2 < 3; c2++) {
          let sum = 0;
          for (let q = 0; q < 3; q++)
            sum +=
              (t.cardBy[w * 6 + q] as number) *
              (shift[(t.cardOn[w * 3 + q] as number) * 3 + c2] as number);
          all[(card.base + i) * 3 + c2] = sum;
        }
      });
    face.moves.push(
      moveOf(name, list, all, (i) =>
        i < corners && i in after
          ? ([0, 1, 2].map(
              (c2) => (after[i * 3 + c2] as number) - (normal[i * 3 + c2] as number),
            ) as V3)
          : [0, 0, 0],
      ),
    );
  };
  for (const [name, units] of Object.entries(FACE))
    for (const [tail, side] of [
      ['L', 'left'],
      ['R', 'right'],
    ] as const)
      put(
        name + tail,
        units.map(([u, v]) => [u.replace('@', side), v] as const),
      );
  for (const [name, units] of Object.entries(MOUTH)) put(name, units);
  for (const [name, rx, ry] of GAZE) {
    const all = new Float32Array(count * 3);
    const spin = new Matrix4().makeRotationY(ry).multiply(new Matrix4().makeRotationX(rx));
    const v = new Vector3();
    for (const e of eyes) {
      const center = e.center.clone().applyMatrix4(headTotal);
      for (let i = e.from; i < e.to; i++) {
        v.fromArray(position, i * 3).sub(center);
        const was = v.clone();
        v.applyMatrix4(spin).sub(was);
        all.set([v.x, v.y, v.z], i * 3);
      }
    }
    face.moves.push(moveOf(name, list, all, () => [0, 0, 0]));
  }
  return { figure, body: { geo, skin: weights }, hands: handsOf(geo, weights), face };
}
/** 身體與手腳用和衣服同一套權重，擺姿勢時衣服才不會被身體戳破；頭頸、手掌、腳照資料檔的 */
export function blendBind(p: Float32Array, skin: Skin, bind: Binder): void {
  const keep = new Uint8Array(256);
  for (const n of ['neck', 'head']) keep[boneOf(n)] = 1;
  for (const s of ['L', 'R']) {
    for (const n of ['hand', 'foot', 'toe']) keep[boneOf(n + s)] = 1;
    for (let i = 0; i < 15; i++) keep[boneOf(`thumb0${s}`) + i] = 1;
  }
  const out = new Map<number, number>();
  for (let i = 0; i < p.length / 3; i++) {
    out.clear();
    let own = 0;
    for (let j = 0; j < 4; j++) {
      const w = skin.weights[i * 4 + j] as number;
      if (w && keep[skin.bones[i * 4 + j] as number]) own += w;
    }
    if (own > 0.98) continue;
    const q = own * own * (3 - 2 * own);
    for (let j = 0; j < 4; j++) {
      const w = (skin.weights[i * 4 + j] as number) * q;
      const b = skin.bones[i * 4 + j] as number;
      if (w) out.set(b, (out.get(b) ?? 0) + w);
    }
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] as V3;
    for (const [b, w] of bind.body(x, y, z)) out.set(b, (out.get(b) ?? 0) + w * (1 - q));
    const four = best([...out]);
    for (let j = 0; j < 4; j++) {
      const [b, w] = four[j] ?? [0, 0];
      skin.bones[i * 4 + j] = b;
      skin.weights[i * 4 + j] = w;
    }
  }
}
/** 嘴巴裡面的點：看它在皮膚圖的哪裡（嘴唇上的不算） */
export function insideMouth(t: RealTable): Uint8Array {
  const out = new Uint8Array(t.count).fill(1);
  const used = new Uint8Array(t.count);
  t.corner.forEach((p, i) => {
    const [u, v] = [t.uv[i * 2] as number, t.uv[i * 2 + 1] as number];
    used[p] = 1;
    if (u < 0.752 || u > 0.932 || v > 0.142) out[p] = 0;
  });
  return out.map((v, i) => v & (used[i] as number));
}
/** 有動的點才記 */
function moveOf(
  name: string,
  list: readonly number[],
  all: Float32Array,
  turnAt: (i: number) => V3,
): FaceMove {
  const point: number[] = [];
  const move: number[] = [];
  const turn: number[] = [];
  list.forEach((v, i) => {
    const d = [all[v * 3], all[v * 3 + 1], all[v * 3 + 2]] as V3;
    const n = turnAt(v);
    if (Math.hypot(...d) < 1e-4 && Math.hypot(...n) < 1e-3) return;
    point.push(i);
    move.push(...d);
    turn.push(...n);
  });
  return {
    name,
    point: Uint32Array.from(point),
    move: Float32Array.from(move),
    turn: Float32Array.from(turn),
  };
}
