/**
 * duf、dsf 的格式（DSON）：讀檔、網址、各種資料換成好算的樣子（規格 3.2）。純計算。
 *
 * 依據 DAZ 公開的格式說明（docs.daz3d.com/public/dson_spec）寫成；說明裡沒有的（Iray 的材質欄位、
 * 姿勢檔的網址寫法）對照過 Thomas Larsson 的 import-daz（BSD-2-Clause）怎麼讀。
 */
import { gunzipSync } from 'fflate';
import { type Formula, formulasOf } from './formula';
import { safeDecode } from './library';

export type Json = Record<string, unknown>;
export type Vec3 = [number, number, number];
const isObject = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v);
export const obj = (v: unknown): Json => (isObject(v) ? v : {});
export const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const objs = (v: unknown): Json[] => list(v).filter(isObject);
export const str = (v: unknown, or = ''): string => (typeof v === 'string' ? v : or);
export const num = (v: unknown, or = 0): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : or;
/** { count, values } 或直接是陣列 */
const values = (v: unknown): unknown[] => (Array.isArray(v) ? v : list(obj(v).values));

/** 解壓縮、讀 JSON；DAZ 偶爾會寫出 nan、1.#IND 這種不合規定的數字 */
export function readDson(bytes: Uint8Array): Json {
  const raw = bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes;
  const text = new TextDecoder().decode(raw);
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    v = JSON.parse(
      text.replace(/([[,:]\s*)-?(?:nan(?:\(ind\))?|inf(?:inity)?|1\.#\w+)(?=\s*[,\]}])/gi, '$10'),
    );
  }
  if (!isObject(v)) throw new Error('not DSON');
  return v;
}

/* ---------- 網址 ---------- */

export interface Ref {
  /** 場景裡的哪個節點 */
  node: string;
  /** 檔案（沒寫是空的，指同一個檔） */
  file: string;
  /** 檔案裡的哪一個 */
  id: string;
  /** 哪個數字，例如 rotation/x */
  prop: string;
}
/** `節點:/檔案#名字?數字`；姿勢檔是 `name://@selection/節點#名字:?數字` */
export function parseRef(url: string): Ref {
  let rest = url;
  let prop = '';
  const q = rest.indexOf('?');
  if (q >= 0) {
    prop = safeDecode(rest.slice(q + 1));
    rest = rest.slice(0, q);
  }
  let node = '';
  const scheme = /^(?:name|id):\/(?=[/@])/.exec(rest);
  if (scheme) {
    rest = rest.slice(scheme[0].length).replace(/^\//, '');
    const colon = rest.lastIndexOf(':');
    const where = colon >= 0 ? rest.slice(0, colon) : rest;
    rest = colon >= 0 ? rest.slice(colon + 1) : '';
    const hash = where.indexOf('#');
    node = hash >= 0 ? where.slice(0, hash) : where;
    if (hash >= 0 && !rest.includes('#')) rest += where.slice(hash);
  } else {
    const hash = rest.indexOf('#');
    const colon = rest.lastIndexOf(':', hash >= 0 ? hash : rest.length);
    if (colon >= 0) {
      node = rest.slice(0, colon);
      rest = rest.slice(colon + 1);
    }
  }
  const hash = rest.indexOf('#');
  return {
    node: safeDecode(node.slice(node.lastIndexOf('/') + 1)),
    file: safeDecode(hash >= 0 ? rest.slice(0, hash) : rest),
    id: hash >= 0 ? safeDecode(rest.slice(hash + 1)) : '',
    prop,
  };
}
/** 數字的名字統一成一種寫法：value/value → value、general_scale → scale/general */
export function propOf(raw: string): string {
  let p = raw.replace(/\/(?:value|current_value)$/, '');
  if (p === '' || p === 'current_value') p = 'value';
  return p === 'general_scale' ? 'scale/general' : p;
}
/** 算式、滑桿用的名字 */
export const keyFor = (id: string, prop: string): string => `${id}?${prop}`;

/* ---------- 數字 ---------- */

export const channelValue = (raw: unknown, or: number): number => {
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'boolean') return raw ? 1 : 0;
  const c = obj(raw);
  const v = c.current_value ?? c.value;
  return typeof v === 'boolean' ? (v ? 1 : 0) : num(v, or);
};
/** [{ id: 'x', value }, …]，或直接是三個數字 */
export function vec3(raw: unknown, or: Vec3): Vec3 {
  const out: Vec3 = [...or];
  list(raw).forEach((c, i) => {
    if (typeof c === 'number') {
      if (i < 3) out[i] = c;
      return;
    }
    const at = 'xyz'.indexOf(str(obj(c).id));
    if (at >= 0 && str(obj(c).id).length === 1) out[at] = channelValue(c, out[at]!);
  });
  return out;
}

/* ---------- 骨架 ---------- */

export const ORDERS = ['XYZ', 'YZX', 'ZYX', 'ZXY', 'XZY', 'YXZ'] as const;
export type Order = (typeof ORDERS)[number];
export interface DazNode {
  id: string;
  name: string;
  label: string;
  bone: boolean;
  parent: string | null;
  /** 公分 */
  center: Vec3;
  end: Vec3;
  /** 骨頭自己的座標軸（度） */
  orient: Vec3;
  order: Order;
  /** null＝檔案沒寫，看父節點是不是骨頭 */
  inheritsScale: boolean | null;
  rotation: Vec3;
  translation: Vec3;
  /** x、y、z、整體 */
  scale: [number, number, number, number];
  formulas: Formula[];
}
export function nodeOf(raw: Json): DazNode {
  const order = str(raw.rotation_order) as Order;
  const parent = str(raw.parent);
  const bone = str(raw.type) === 'bone';
  return {
    id: str(raw.id),
    name: str(raw.name) || str(raw.id),
    label: str(raw.label) || str(raw.name) || str(raw.id),
    bone,
    parent: parent ? parseRef(parent).id || null : null,
    center: vec3(raw.center_point, [0, 0, 0]),
    end: vec3(raw.end_point, [0, 0, 0]),
    orient: vec3(raw.orientation, [0, 0, 0]),
    order: ORDERS.includes(order) ? order : 'XYZ',
    inheritsScale: typeof raw.inherits_scale === 'boolean' ? raw.inherits_scale : null,
    rotation: vec3(raw.rotation, [0, 0, 0]),
    translation: vec3(raw.translation, [0, 0, 0]),
    scale: [...vec3(raw.scale, [1, 1, 1]), channelValue(raw.general_scale, 1)],
    formulas: formulasOf(raw.formulas),
  };
}

/* ---------- 形狀 ---------- */

export interface DazMesh {
  id: string;
  /** 公分，每點 3 個 */
  points: Float32Array;
  /** 每面 4 個點；三角形的第 4 個是 −1 */
  faces: Int32Array;
  /** 每面用哪一種材質 */
  matOf: Uint16Array;
  mats: string[];
  uv: string;
  graft: { hidden: Uint32Array; pairs: [number, number][]; points: number } | null;
  /** 只有線、沒有面（髮絲） */
  strands: boolean;
}
export function meshOf(raw: Json): DazMesh {
  const rows = values(raw.vertices);
  const points = new Float32Array(rows.length * 3);
  rows.forEach((r, i) => {
    const v = r as number[];
    for (let k = 0; k < 3; k++) points[i * 3 + k] = num(v[k]);
  });
  const polys = values(raw.polylist) as number[][];
  const faces = new Int32Array(polys.length * 4);
  const matOf = new Uint16Array(polys.length);
  let n = 0;
  for (const p of polys) {
    const ok = p.length >= 5 && p.slice(2, 6).every((v) => v >= 0 && v < rows.length);
    /* 壞掉的面留著位置（貼圖座標照面的編號），畫成一個點 */
    for (let k = 0; k < 4; k++) faces[n * 4 + k] = ok ? (p[2 + k] ?? -1) : k < 3 ? 0 : -1;
    matOf[n++] = num(p[1]);
  }
  const g = isObject(raw.graft) ? raw.graft : null;
  const hidden = g ? (values(g.hidden_polys) as number[]) : [];
  const pairs = g ? (values(g.vertex_pairs) as [number, number][]) : [];
  return {
    id: str(raw.id),
    points,
    faces,
    matOf,
    mats: values(raw.polygon_material_groups).map((v) => str(v)),
    uv: str(raw.default_uv_set),
    graft:
      hidden.length || pairs.length
        ? { hidden: Uint32Array.from(hidden), pairs, points: num(g?.vertex_count) }
        : null,
    strands: !polys.length && values(raw.polyline_list).length > 0,
  };
}
export interface DazUv {
  id: string;
  uvs: Float32Array;
  /** 接縫：第幾面的哪個點改用第幾個座標（三個一組） */
  seams: Uint32Array;
}
export function uvOf(raw: Json): DazUv {
  const rows = values(raw.uvs) as number[][];
  const uvs = new Float32Array(rows.length * 2);
  rows.forEach((r, i) => {
    uvs[i * 2] = num(r[0]);
    uvs[i * 2 + 1] = num(r[1]);
  });
  return {
    id: str(raw.id),
    uvs,
    seams: Uint32Array.from((values(raw.polygon_vertex_indices) as number[][]).flat()),
  };
}

/* ---------- 骨架帶著皮膚走 ---------- */

export interface DazJoint {
  bone: string;
  at: Uint32Array;
  weight: Float32Array;
}
export interface DazSkin {
  joints: DazJoint[];
  /** 'dual'＝扭轉不會縮水的算法（Genesis 3 以後） */
  mode: 'dual' | 'linear';
}
const pairsOf = (raw: unknown): [number, number][] => values(raw) as [number, number][];
/** 三個軸各有份量的舊格式（Genesis 1、2）：骨頭長的那個方向是扭轉，其餘的平均 */
function blendAxes(raw: Json, node: DazNode | undefined): [number, number][] {
  const axes = (['x', 'y', 'z'] as const).filter((a) => pairsOf(raw[a]).length);
  if (!axes.length) return [];
  const long = node
    ? (['x', 'y', 'z'] as const)[
        [0, 1, 2].reduce((a, b) =>
          Math.abs(node.end[b]! - node.center[b]!) > Math.abs(node.end[a]! - node.center[a]!)
            ? b
            : a,
        )
      ]
    : null;
  const use = axes.length > 1 ? axes.filter((a) => a !== long) : axes;
  const sum = new Map<number, number>();
  for (const a of use)
    for (const [v, w] of pairsOf(raw[a])) sum.set(v, (sum.get(v) ?? 0) + w / use.length);
  return [...sum];
}
export function skinOf(raw: Json, nodes: ReadonlyMap<string, DazNode>): DazSkin | null {
  const skin = obj(raw.skin);
  const joints: DazJoint[] = [];
  for (const j of objs(skin.joints)) {
    const bone = parseRef(str(j.node)).id || str(j.id);
    const rows = pairsOf(j.node_weights).length
      ? pairsOf(j.node_weights)
      : isObject(j.local_weights)
        ? blendAxes(j.local_weights, nodes.get(bone))
        : pairsOf(j.scale_weights);
    if (!rows.length) continue;
    joints.push({
      bone,
      at: Uint32Array.from(rows, (r) => r[0]),
      weight: Float32Array.from(rows, (r) => num(r[1])),
    });
  }
  if (!joints.length) return null;
  const mode = objs(raw.extra)
    .concat(objs(skin.extra))
    .map((e) => str(e.general_map_mode))
    .find(Boolean);
  return { joints, mode: /linear/i.test(mode ?? '') ? 'linear' : 'dual' };
}

/* ---------- 變形與滑桿 ---------- */

export interface Offsets {
  at: Uint32Array;
  /** 每點 3 個（公分） */
  by: Float32Array;
}
export interface DazMorph {
  id: string;
  label: string;
  /** 分類的路徑，例如 /Actor/Head */
  group: string;
  visible: boolean;
  min: number;
  max: number;
  clamped: boolean;
  value: number;
  /** 有沒有改形狀 */
  shape: boolean;
  /** 給幾個點的模型用 */
  points: number;
  formulas: Formula[];
  /** 哪個檔案 */
  file: string;
}
export function offsetsOf(raw: Json): Offsets | null {
  const rows = values(obj(obj(raw.morph).deltas)) as number[][];
  if (!rows.length) return null;
  const by = new Float32Array(rows.length * 3);
  rows.forEach((r, i) => {
    for (let k = 0; k < 3; k++) by[i * 3 + k] = num(r[k + 1]);
  });
  return { at: Uint32Array.from(rows, (r) => r[0]!), by };
}
export function morphOf(raw: Json, file: string): DazMorph {
  const c = obj(raw.channel);
  return {
    id: str(raw.id),
    label: str(c.label) || str(raw.label) || str(raw.name) || str(raw.id),
    group: str(raw.group, '/'),
    visible: c.visible !== false && str(c.type, 'float') !== 'alias',
    min: num(c.min, 0),
    max: num(c.max, 1),
    clamped: c.clamped === true,
    value: channelValue(c, 0),
    shape: values(obj(obj(raw.morph).deltas)).length > 0,
    points: num(obj(raw.morph).vertex_count, -1),
    formulas: formulasOf(raw.formulas),
    file,
  };
}
