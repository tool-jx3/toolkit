/** VRoid 素體 → 這個工具穿衣服、做表情要的東西（和載入的人體同一種格式）。在背景做。 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { AnimeFace, FaceMove } from '../anime/face';
import { crestOf, type Measurable, moldOf } from '../anime/mold';
import { type AnimeBody, figureFrom, handsOf, settle, weigh } from '../anime/person';
import type { Geo } from '../mesh';
import { blendBind } from '../real/person';
import { binder, rigOf, tMatrices } from '../rig';
import { fits, type Sex, SHAPE_OF, type VroidBody } from './sizes';
import { VroidTable } from './table';

const tables = new Map<Sex, VroidTable>();
const made = new Map<string, AnimeBody>();
export function setVroidFile(sex: Sex, bytes: Uint8Array): void {
  tables.set(sex, new VroidTable(bytes));
  made.clear();
}
type V3 = [number, number, number];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** 眼睛轉幾度：往左、往右、往上、往下 */
const GAZE = [
  ['lookLeft', 0, 0.2],
  ['lookRight', 0, -0.2],
  ['lookUp', -0.17, 0],
  ['lookDown', 0.17, 0],
] as const;

/** 哪一段的份量 */
interface Share {
  arm: number;
  hand: number;
  leg: number;
  foot: number;
  neck: number;
  head: number;
}
const GROUP: readonly [RegExp, keyof Share][] = [
  [/Hand$|Thumb|Index|Middle|Ring|Little/, 'hand'],
  [/Arm$/, 'arm'],
  [/Leg$/, 'leg'],
  [/Foot$|Toes$/, 'foot'],
  [/^neck$/, 'neck'],
  [/^head$/, 'head'],
];
const groupOf = (bone: string) => GROUP.find(([r]) => r.test(bone))?.[1] ?? null;

/** T 字站姿照身材拉長、變粗；關節和點用同一套算法，才會一直對得起來 */
export function shaper(t: VroidTable, s: VroidBody) {
  const joint = (n: string) => t.joints.find((j) => j.name === n)?.at as V3;
  const [arm, wrist, thigh, knee, ankle, neck, head, chest] = [
    'leftUpperArm',
    'leftHand',
    'leftUpperLeg',
    'leftLowerLeg',
    'leftFoot',
    'neck',
    'head',
    'chest',
  ].map(joint) as [V3, V3, V3, V3, V3, V3, V3, V3];
  const pct = (k: Exclude<keyof VroidBody, 'sex'>) => (fits(k, s.sex) ? s[k] / 100 : 1);
  const [leg, long, wide, thick, big] = [
    pct('leg'),
    pct('arm'),
    pct('shoulder'),
    pct('girth'),
    pct('head'),
  ];
  const busts = [1, -1].map((side): V3 => {
    const sum = [0, 0, 0, 0];
    for (let i = 0; i < t.count; i++) {
      const w = t.bust[i] as number;
      if (!w || (t.points[i * 3] as number) * side <= 0) continue;
      for (let k = 0; k < 3; k++) sum[k] = (sum[k] as number) + (t.points[i * 3 + k] as number) * w;
      sum[3] = (sum[3] as number) + w;
    }
    const n = sum[3] || 1;
    return [(sum[0] as number) / n, (sum[1] as number) / n, (sum[2] as number) / n - 0.05];
  }) as [V3, V3];
  const line = (a: V3, b: V3, y: number, k: 0 | 2) =>
    a[k] + (b[k] - a[k]) * clamp((a[1] - y) / (a[1] - b[1]), 0, 1);
  return (p: V3, w: Share, bust = 0): V3 => {
    let [x, y, z] = p;
    const side = Math.sign(x) || 1;
    if (bust) {
      const c = busts[side > 0 ? 0 : 1];
      const k = (pct('bust') - 1) * bust;
      x += (x - c[0]) * k;
      y += (y - c[1]) * k;
      z += (z - c[2]) * k;
    }
    /* 胖瘦：離骨頭的距離 */
    const more = thick - 1;
    const trunk = 1 - w.arm - w.hand - w.leg - w.foot - w.head - w.neck;
    let [dx, dy, dz] = [0, 0, 0];
    if (more) {
      dy += (y - arm[1]) * w.arm * more;
      dz += (z - arm[2]) * w.arm * more;
      const [ax, az] =
        y > knee[1]
          ? [line(thigh, knee, y, 0), line(thigh, knee, y, 2)]
          : [line(knee, ankle, y, 0), line(knee, ankle, y, 2)];
      dx += (x - side * ax) * w.leg * more;
      dz += (z - az) * w.leg * more;
      dx += x * trunk * more;
      dz += (z - chest[2]) * trunk * more;
      dx += x * w.neck * more * 0.5;
      dz += (z - neck[2]) * w.neck * more * 0.5;
    }
    /* 肩寬：手整條往外移，身體越靠近肩膀移越多 */
    const reach = Math.abs(x);
    const limb = w.arm + w.hand;
    const out = arm[0] * (wide - 1 + more);
    dx += side * out * limb;
    const high = clamp((y - chest[1]) / (arm[1] - chest[1]), 0, 1);
    dx += side * arm[0] * (wide - 1) * clamp(reach / arm[0], 0, 1.2) * high * trunk;
    /* 手長、腿長 */
    dx += side * clamp(reach - arm[0], 0, wrist[0] - arm[0]) * (long - 1) * limb;
    dy += (clamp(y, ankle[1], thigh[1]) - ankle[1]) * (leg - 1);
    /* 頭：從脖子上面開始放大 */
    if (w.head) {
      dx += x * w.head * (big - 1);
      dy += (y - head[1]) * w.head * (big - 1);
      dz += (z - head[2]) * w.head * (big - 1);
    }
    x += dx;
    y += dy;
    z += dz;
    return [x, y, z];
  };
}
const none = (): Share => ({ arm: 0, hand: 0, leg: 0, foot: 0, neck: 0, head: 0 });

export function vroidBody(s: VroidBody): AnimeBody | null {
  const t = tables.get(s.sex);
  if (!t) return null;
  const id = `vroid:${JSON.stringify(s)}`;
  const hit = made.get(id);
  if (hit) return hit;
  const out = build(t, s, id);
  if (made.size > 2) made.clear();
  made.set(id, out);
  return out;
}

/** 加上體型的變形；動到的地方法線跟著轉 */
export function shaped(
  t: VroidTable,
  s: VroidBody,
): { points: Float32Array; normal: Float32Array } {
  const points = t.points.slice();
  const normal = t.normal.slice();
  const moved = new Set<number>();
  for (const [k, name] of Object.entries(SHAPE_OF) as [keyof typeof SHAPE_OF, string][]) {
    const v = fits(k, s.sex) ? s[k] / 100 : 0;
    const shape = v && t.shapes.find((m) => m.name === `${name}${v < 0 ? 'Less' : 'More'}`);
    if (!shape) continue;
    shape.point.forEach((i, q) => {
      moved.add(i);
      for (let j = 0; j < 3; j++)
        points[i * 3 + j] =
          (points[i * 3 + j] as number) + (shape.move[q * 3 + j] as number) * Math.abs(v);
    });
  }
  if (!moved.size) return { points, normal };
  const body = t.parts.find((p) => p.name === 'body')?.index ?? new Uint32Array();
  const was = smoothNormals(t.points, t.points, body);
  const now = smoothNormals(points, t.points, body);
  const turn = new Quaternion();
  const [a, b] = [new Vector3(), new Vector3()];
  for (const i of moved) {
    a.fromArray(was, i * 3);
    b.fromArray(now, i * 3);
    if (!a.lengthSq() || !b.lengthSq()) continue;
    turn.setFromUnitVectors(a, b);
    a.fromArray(normal, i * 3)
      .applyQuaternion(turn)
      .toArray(normal, i * 3);
  }
  return { points, normal };
}
/** 照三角形算的法線；same 裡位置一樣的點當成同一點，貼圖的接縫才不會有折線 */
function smoothNormals(at: Float32Array, same: Float32Array, index: Uint32Array): Float32Array {
  const first = new Map<string, number>();
  const one = new Map<number, number>();
  for (const i of index) {
    if (one.has(i)) continue;
    const id = same.subarray(i * 3, i * 3 + 3).join();
    if (!first.has(id)) first.set(id, i);
    one.set(i, first.get(id) as number);
  }
  const sum = new Float32Array(at.length);
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let t = 0; t < index.length; t += 3) {
    const tri = [index[t], index[t + 1], index[t + 2]] as [number, number, number];
    a.fromArray(at, tri[0] * 3);
    b.fromArray(at, tri[1] * 3).sub(a);
    c.fromArray(at, tri[2] * 3).sub(a);
    b.cross(c);
    for (const i of tri) {
      const k = (one.get(i) as number) * 3;
      sum[k] = (sum[k] as number) + b.x;
      sum[k + 1] = (sum[k + 1] as number) + b.y;
      sum[k + 2] = (sum[k + 2] as number) + b.z;
    }
  }
  const out = new Float32Array(at.length);
  for (const [i, k] of one)
    a.fromArray(sum, k * 3)
      .normalize()
      .toArray(out, i * 3);
  return out;
}

/** 打底的背心在哪裡開袖口：T 字站姿時斜斜的一刀（超過 0.5 的地方不蓋） */
const sleeve = ([x, y]: V3, arm: V3): number => {
  const cut = arm[0] - 0.014 + Math.max(0, arm[1] - 0.05 - y) * 1.2;
  return clamp(0.5 + (Math.abs(x) - cut) / 0.05, 0, 1);
};

function build(t: VroidTable, s: VroidBody, id: string): AnimeBody {
  const n = t.count;
  const shape = shaper(t, s);
  const bare = shaped(t, s);
  const groups = t.bones.map(groupOf);
  const shares = Array.from({ length: n }, (_, i) => {
    const w = none();
    for (let j = 0; j < 4; j++) {
      const g = groups[t.boneIndex[i * 4 + j] as number];
      if (g) w[g] += t.boneWeight[i * 4 + j] as number;
    }
    return w;
  });
  const points = new Float32Array(n * 3);
  let top = 0;
  for (let i = 0; i < n; i++) {
    const p = shape(
      [...bare.points.subarray(i * 3, i * 3 + 3)] as V3,
      shares[i] as Share,
      t.bust[i] as number,
    );
    points.set(p, i * 3);
    top = Math.max(top, p[1]);
  }
  const jointAt = new Map(
    t.joints.map(({ name, at }) => {
      const w = none();
      const g = groupOf(name.endsWith('Eye') ? 'head' : name);
      if (g) w[g] = 1;
      return [name, shape(at, w)] as const;
    }),
  );
  /* 照選的身高 */
  const tall = s.height / 100 / top;
  for (let i = 0; i < points.length; i++) points[i] = (points[i] as number) * tall;
  const bones = new Float64Array(t.bones.length * 3);
  t.bones.forEach((b, i) => {
    bones.set(
      (jointAt.get(b) as V3).map((v) => v * tall),
      i * 3,
    );
  });

  /* 量身材；後腦勺和臉合起來才是整個頭 */
  const listOf = (...names: string[]) =>
    t.parts.filter((p) => names.includes(p.name)).flatMap((p) => [...p.index]);
  const triangles: number[] = [];
  const parts = (
    [
      ['body', 0, listOf('body')],
      ['head', 1, listOf('head', 'scalp')],
      ['white', 2, listOf('white')],
      ['iris', 2, listOf('iris')],
      ['teeth', 2, listOf('teeth')],
    ] as const
  ).map(([name, picture, index]) => {
    const from = triangles.length / 3;
    for (const i of index) triangles.push(i);
    return { name, picture, from, to: triangles.length / 3 };
  });
  const c: Measurable = {
    count: n,
    triangles: Uint32Array.from(triangles),
    parts,
    boneName: t.bones,
    boneIndex: t.boneIndex,
    boneWeight: t.boneWeight,
  };
  const { mold, position, unit } = moldOf(c, { points, bones }, id);

  /* T 字 → 做衣服的姿勢 */
  const skin = weigh(c);
  const figure = figureFrom(mold, 100);
  const flat = tMatrices(mold);
  const moves = rigOf(figure).matrices.map((m, i) =>
    m.clone().multiply((flat[i] as Matrix4).clone().invert()),
  );
  const { normal } = bare;
  const k = unit * 100 * tall;
  const rows = t.moves.map((m) => {
    const all = new Float32Array(n * 3);
    const by = s.head / 100;
    m.point.forEach((i, q) => {
      for (let j = 0; j < 3; j++) all[i * 3 + j] = (m.move[q * 3 + j] as number) * k * by;
    });
    return { name: m.name, all };
  });
  /* 看左看右：虹膜和亮點繞著眼睛的中心轉 */
  const inEye = new Set(listOf('iris', 'glint'));
  for (const [name, rx, ry] of GAZE) {
    const all = new Float32Array(n * 3);
    const spin = new Matrix4().makeRotationY(ry).multiply(new Matrix4().makeRotationX(rx));
    for (const i of inEye) {
      const left = (t.points[i * 3] as number) > 0;
      const at = jointAt.get(left ? 'leftEye' : 'rightEye') as V3;
      const center = new Vector3(...at).multiplyScalar(k);
      const was = new Vector3().fromArray(position, i * 3).sub(center);
      const d = was.clone().applyMatrix4(spin).sub(was);
      all.set([d.x, d.y, d.z], i * 3);
    }
    rows.push({ name, all });
  }
  settle(moves, skin, [
    { data: position, width: 3, point: true },
    { data: normal, width: 3, point: false },
    ...rows.map((r) => ({ data: r.all, width: 3 as const, point: false })),
  ]);
  blendBind(position, skin, binder(rigOf(figure)));
  const body = Uint32Array.from(listOf('body', 'scalp'));
  const geo: Geo = { position, normal, uv: t.uv, index: body };
  mold.crest = crestOf(position, [...body, ...listOf('head')], mold.metrics);
  const armpit = t.joints.find((j) => j.name === 'leftUpperArm')?.at as V3;
  const out: AnimeBody = {
    figure,
    body: { geo, skin },
    hands: handsOf(geo, skin),
    face: faceOf(t, id, geo, skin, rows),
    arms:
      s.sex === 'siroino'
        ? Float32Array.from({ length: n }, (_, i) =>
            sleeve([...t.points.subarray(i * 3, i * 3 + 3)] as V3, armpit),
          )
        : Float32Array.from(shares, (w) => w.arm + w.hand),
    ...(s.sex === 'siroino' && { strap: 0.9 }),
  };
  return out;
}

/** 臉：只留用到的點 */
function faceOf(
  t: VroidTable,
  id: string,
  geo: Geo,
  skin: AnimeBody['body']['skin'],
  rows: readonly { name: string; all: Float32Array }[],
): AnimeFace {
  const number = new Int32Array(t.count).fill(-1);
  const list: number[] = [];
  const parts = t.parts.flatMap(({ name, index }) =>
    name === 'body' || name === 'scalp'
      ? []
      : [
          {
            name,
            index: index.map((i) => {
              if ((number[i] as number) < 0) {
                number[i] = list.length;
                list.push(i);
              }
              return number[i] as number;
            }),
          },
        ],
  );
  const pick = (a: ArrayLike<number>, w: number) =>
    Float32Array.from({ length: list.length * w }, (_, i) =>
      Number(a[(list[Math.floor(i / w)] as number) * w + (i % w)]),
    );
  const moves = rows.map(({ name, all }): FaceMove => {
    const point: number[] = [];
    const move: number[] = [];
    list.forEach((v, i) => {
      const d = [...all.subarray(v * 3, v * 3 + 3)] as V3;
      if (Math.hypot(...d) < 1e-4) return;
      point.push(i);
      move.push(...d);
    });
    return {
      name,
      point: Uint32Array.from(point),
      move: Float32Array.from(move),
      turn: new Float32Array(move.length),
    };
  });
  return {
    id,
    geo: { position: pick(geo.position, 3), normal: pick(geo.normal, 3), uv: pick(geo.uv, 2) },
    skin: { bones: Uint8Array.from(pick(skin.bones, 4)), weights: pick(skin.weights, 4) },
    parts,
    moves,
  };
}
