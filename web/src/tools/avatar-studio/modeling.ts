/**
 * 角色 → 3D 檔。
 *
 * - GLB：照現在的姿勢固定下來的模型，給 Blender、CCFOLIA 以外的 3D 場景。
 * - VRM 1.0：T 字的站姿、完整的骨架（含手指）、表情、會搖的頭髮與裙子，給 VTuber 與動作軟體。
 *   單位公尺、臉朝 +z、鞋底在 y＝0。
 */
import { type Matrix4, Vector3 } from 'three';
import { hand } from '@/core/doll/hands';
import { zeroJoints } from '@/core/doll/skeleton';
import { canvasToBlob } from '@/core/image';
import { type Print, Prints } from './anime/print';
import { lookNow } from './anime/skin';
import { ANIME_BODY } from './anime/terms';
import type { Avatar } from './avatar';
import { bendAmounts, bentMatrix, lapOf } from './bend';
import type { Order } from './client';
import { lineOf, rgb } from './color';
import type { Wardrobe } from './dress';
import { type Expression, eyePlace, NEUTRAL } from './face';
import { GltfWriter, type Json } from './gltf';
import { headFor } from './head';
import { gearParts, hairParts, headParts, isAnime, seatOf, wearParts } from './look';
import { type Scene, stanceOf } from './model';
import { MOODS } from './moods';
import { matricesOf, standFor } from './posing';
import { B, BONES, type Digit, type Rig, rigOf, type Weights } from './rig';
import {
  CHAIN,
  type Chain,
  chainJoint,
  hairSprings,
  looseSprings,
  onChain,
  skirtSprings,
  tailSpring,
} from './springs';
import type { Part } from './stage';
import { type Mesh, thin, ZOOM } from './thin';
import { darkOf, type Paint } from './toon';

const CM = 0.01;
const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lin = (c: readonly number[]): number[] =>
  c.map((v) => +linear(Math.min(1, Math.max(0, v))).toFixed(5));
export interface ModelStats {
  bytes: Uint8Array<ArrayBuffer>;
  faces: number;
  points: number;
}

/* ---------- 形狀 ---------- */
interface Baked {
  part: Part;
  position: Float32Array;
  normal: Float32Array;
}
/** 載入的人體的五官共用同一組點：各自只留用得到的 */
const slim = new WeakMap<Part, Part>();
function lean(part: Part): Part {
  const { anime, soft, shared } = part.paint;
  if (!soft && !shared && (!anime || anime.part === 'body')) return part;
  const hit = slim.get(part);
  if (hit) return hit;
  const { geo, skin } = part;
  const to = new Map<number, number>();
  const index = geo.index.map((i) => {
    const at = to.get(i) ?? to.size;
    to.set(i, at);
    return at;
  });
  const keep = [...to.keys()];
  const pick = <T extends Float32Array | Uint8Array | Uint16Array>(from: T, n: number): T => {
    const out = from.slice(0, keep.length * n) as T;
    keep.forEach((i, at) => {
      for (let k = 0; k < n; k++) out[at * n + k] = from[i * n + k] as number;
    });
    return out;
  };
  const { shade } = geo;
  const position = pick(geo.position, 3);
  const normal = pick(geo.normal, 3);
  /* 臉的面轉向算影子的方向，影子才不會東一塊西一塊 */
  if (shade && anime && anime.part !== 'eye')
    keep.forEach((i, at) => {
      const w = shade[i * 4 + 3] as number;
      for (let k = 0; k < 3; k++) {
        const v = normal[at * 3 + k] as number;
        normal[at * 3 + k] = v + ((shade[i * 4 + k] as number) - v) * w;
      }
    });
  const out: Part = {
    ...part,
    geo: { position, normal, uv: pick(geo.uv, 2), index },
    skin: { bones: pick(skin.bones, 4), weights: pick(skin.weights, 4) },
  };
  slim.set(part, out);
  return out;
}
/** 骨頭帶到姿勢上，換成公尺；bent＝彎關節的地方補形狀（和畫面上一樣） */
function bake(full: Part, m: readonly Matrix4[], up = 0, bent = false): Baked {
  const part = lean(full);
  const { position: p, normal: n } = part.geo;
  const { bones, weights } = part.skin;
  const position = new Float32Array(p.length);
  const normal = new Float32Array(p.length);
  const amounts = bent ? bendAmounts(part.skin, n) : null;
  const lap = bent && part.drape ? lapOf(m) : null;
  const e = new Float64Array(16);
  const list: [ArrayLike<number>, number][] = [];
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z0, a, b, c] = [p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2]] as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const z = z0 - (lap ? lap(x) * (part.drape?.[i / 3] ?? 0) : 0);
    const v = (i / 3) * 4;
    list.length = 0;
    for (let j = 0; j < 4; j++) {
      const w = weights[v + j] as number;
      if (w) list.push([(m[bones[v + j] as number] as Matrix4).elements, w]);
    }
    bentMatrix(list, amounts?.[i / 3] ?? 0, e);
    const o = [0, 1, 2, 3, 4, 5].map((k) => {
      const r = k % 3;
      const [r0, r1, r2, t] = [e[r], e[4 + r], e[8 + r], e[12 + r]] as [
        number,
        number,
        number,
        number,
      ];
      return k < 3 ? r0 * x + r1 * y + r2 * z + t : r0 * a + r1 * b + r2 * c;
    });
    const l = Math.hypot(o[3] as number, o[4] as number, o[5] as number) || 1;
    position.set([(o[0] as number) * CM, ((o[1] as number) + up) * CM, (o[2] as number) * CM], i);
    normal.set(
      l > 1e-9 ? [(o[3] as number) / l, (o[4] as number) / l, (o[5] as number) / l] : [0, 1, 0],
      i,
    );
  }
  return { part, position, normal };
}
const skinned = (rig: Rig, now: readonly Matrix4[]): Matrix4[] =>
  now.map((m, i) => m.clone().multiply(rig.inverse[i] as Matrix4));

/* ---------- 材質 ---------- */
class Materials {
  private readonly made = new Map<Paint, number>();
  private readonly pictures = new Map<unknown, number>();
  private readonly prints: Prints | null;
  constructor(
    private readonly g: GltfWriter,
    private readonly toon: Scene | null,
    parts: readonly Part[],
  ) {
    const look = lookNow();
    this.prints = look && new Prints(look, parts);
  }
  private async texture(p: Paint): Promise<number | null> {
    const map = p.baked ?? p.map;
    return map ? this.picture(map, map.image as HTMLCanvasElement, map.wrapS) : null;
  }
  private async picture(id: unknown, image: HTMLCanvasElement, wrapS = 1001): Promise<number> {
    const hit = this.pictures.get(id);
    if (hit !== undefined) return hit;
    const png = new Uint8Array(await (await canvasToBlob(image, 'image/png')).arrayBuffer());
    const source = this.g.image(png, `tex${this.pictures.size + 1}`);
    /* 1000＝重複、1001＝到邊為止（three.js 的編號） */
    const wrap = wrapS === 1000 ? 10497 : 33071;
    const sampler = this.g.add('samplers', {
      magFilter: 9729,
      minFilter: 9987,
      wrapS: wrap,
      wrapT: wrap,
    });
    const made = this.g.add('textures', { source, sampler });
    this.pictures.set(id, made);
    return made;
  }
  async of(p: Paint, name: string): Promise<number> {
    const hit = this.made.get(p);
    if (hit !== undefined) return hit;
    const print = (p.anime && this.prints?.of(p.anime)) ?? null;
    const index = print ? await this.picture(print.key, print.picture) : await this.texture(p);
    const bumps = print?.bumps ? await this.picture('bumps', print.bumps) : null;
    const base = print ? [1, 1, 1] : rgb(p.color);
    const factor = print?.base ?? lin(base);
    const alpha = p.alpha ?? 1;
    const clear = alpha < 1 || !!p.see || !!p.map?.userData.clear;
    const extensions: Json = {};
    if (this.toon) extensions.VRMC_materials_mtoon = this.mtoon(p, base, clear, index, print);
    if (p.flat || this.toon) extensions.KHR_materials_unlit = {};
    const made = this.g.add('materials', {
      name,
      pbrMetallicRoughness: {
        baseColorFactor: [...factor, alpha],
        ...(index === null ? {} : { baseColorTexture: { index } }),
        metallicFactor: 0,
        roughnessFactor: p.stuff === 'metal' ? 0.45 : 0.9,
      },
      ...(bumps === null ? {} : { normalTexture: { index: bumps } }),
      ...(p.cut && !clear
        ? { alphaMode: 'MASK', alphaCutoff: 0.5 }
        : { alphaMode: clear ? 'BLEND' : 'OPAQUE' }),
      doubleSided: !!p.double,
      ...(p.glow ? { emissiveFactor: lin(base) } : {}),
      ...(Object.keys(extensions).length ? { extensions } : {}),
    });
    this.made.set(p, made);
    return made;
  }
  private mtoon(
    p: Paint,
    base: number[],
    clear: boolean,
    index: number | null,
    print: Print | null,
  ): Json {
    const s = this.toon as Scene;
    const dark = print
      ? print.shade.map((v, i) => v * (print.base[i] as number) ** (1 / 2.4))
      : darkOf(p);
    const line = (p.line ?? 1) * (s.lineWidth / 100);
    const drawn = s.lines && line > 0 && !p.flat && !clear;
    const more = s.shade * 0.0028;
    const edge = (print?.border ?? 0.5) + more;
    const soft = p.soft ? 0.28 : (0.012 + s.soft * 0.0016) * (print ? print.blur / 0.036 : 1);
    return {
      specVersion: '1.0',
      transparentWithZWrite: false,
      renderQueueOffsetNumber: clear ? Math.min(9, p.order ?? 0) : 0,
      shadeColorFactor: p.flat || p.glow ? lin(base) : lin(dark),
      ...(index === null ? {} : { shadeMultiplyTexture: { index } }),
      shadingShiftFactor: +(1 - 2 * edge).toFixed(4),
      shadingToonyFactor: +Math.max(0, 1 - 2 * soft).toFixed(4),
      giEqualizationFactor: 0.9,
      parametricRimColorFactor: p.flat
        ? [0, 0, 0]
        : [1, 1, 1].map(() => +(s.rim * 0.0009).toFixed(4)),
      parametricRimFresnelPowerFactor: 3.2,
      parametricRimLiftFactor: 0,
      rimLightingMixFactor: 1,
      outlineWidthMode: drawn ? 'worldCoordinates' : 'none',
      outlineWidthFactor: drawn ? +(0.0009 * line).toFixed(6) : 0,
      outlineColorFactor: lin(lineOf(p.ink ?? p.color, p.stuff)),
      outlineLightingMixFactor: 0,
    };
  }
}

/** 同一種材質的合成一塊 */
interface Lump {
  paint: Paint;
  name: string;
  items: Baked[];
}
function lumps(list: readonly Baked[]): Lump[] {
  const out = new Map<Paint, Lump>();
  for (const b of list) {
    const hit = out.get(b.part.paint);
    if (hit) hit.items.push(b);
    else out.set(b.part.paint, { paint: b.part.paint, name: b.part.id, items: [b] });
  }
  /* 透明的後面畫，薄片照疊的順序 */
  return [...out.values()].sort((a, b) => (a.paint.order ?? 0) - (b.paint.order ?? 0));
}
const joined = (list: readonly Float32Array[]): Float32Array => {
  const out = new Float32Array(list.reduce((s, v) => s + v.length, 0));
  let at = 0;
  for (const v of list) {
    out.set(v, at);
    at += v.length;
  }
  return out;
};
const count = (b: Baked) => b.position.length / 3;
/** 一塊合起來的形狀 */
function gather(l: Lump): Mesh {
  const index = new Uint32Array(l.items.reduce((s, b) => s + b.part.geo.index.length, 0));
  let [at, from] = [0, 0];
  for (const b of l.items) {
    for (const v of b.part.geo.index) index[at++] = v + from;
    from += count(b);
  }
  return {
    index,
    position: joined(l.items.map((b) => b.position)),
    normal: joined(l.items.map((b) => b.normal)),
    uv: l.paint.map || l.paint.anime ? joined(l.items.map((b) => b.part.geo.uv)) : null,
  };
}
function store(
  g: GltfWriter,
  m: Mesh,
): { attributes: Json; indices: number; points: number; faces: number } {
  const points = m.position.length / 3;
  const attributes: Json = {
    POSITION: g.floats(m.position, 'VEC3', true),
    NORMAL: g.floats(m.normal, 'VEC3'),
  };
  /* glTF 的圖片從上面算起 */
  if (m.uv)
    attributes.TEXCOORD_0 = g.floats(
      m.uv.map((v, i) => (i % 2 ? 1 - v : v)),
      'VEC2',
    );
  if (m.bones) attributes.JOINTS_0 = g.joints(m.bones);
  if (m.weights) attributes.WEIGHTS_0 = g.floats(m.weights, 'VEC4');
  return { attributes, indices: g.indices(m.index, points), points, faces: m.index.length / 3 };
}
/** 載入的髮型、服裝檔自己寫的出處與條件 */
export interface Source {
  name: string;
  authors: readonly string[];
  notes: readonly string[];
  url: string;
}
const creditsOf = (anime: boolean, sources: readonly Source[]): string[] => [
  ...(anime ? [ANIME_BODY.credit.replaceAll('\n', ' ')] : []),
  ...sources.map((s) =>
    [s.name, s.authors.join('、'), s.notes.join('；'), s.url].filter(Boolean).join('，'),
  ),
];
/** 用了載入的人體、髮型、服裝：出處和利用條件跟著檔案走（作者的條款要求） */
const ROOT = (credits: readonly string[], extra: Json = {}): Json => ({
  asset: {
    version: '2.0',
    generator: 'TRPG Toolkit',
    ...(credits.length ? { copyright: credits.join(' / ') } : {}),
  },
  scene: 0,
  ...extra,
});

type Kind = keyof typeof ZOOM;
/** 照現在的姿勢固定下來的形狀（公尺）：畫建模過程用。透明、貼在表面上的不要 */
export function frozen(
  kinds: Readonly<Record<Kind, readonly Part[]>>,
  m: readonly Matrix4[],
  zoom: Readonly<Record<Kind, number>>,
): Mesh[] {
  return (Object.entries(kinds) as [Kind, readonly Part[]][]).flatMap(([kind, parts]) =>
    lumps(
      parts
        .filter((p) => (p.paint.alpha ?? 1) === 1 && !p.paint.see && !p.paint.glow)
        .map((p) => bake(p, m, 0, true)),
    ).map((l) => {
      const { index, position, normal } = gather(l);
      return {
        index,
        position,
        normal,
        uv: null,
        zoom: zoom[kind],
      };
    }),
  );
}

/* ---------- GLB ---------- */
export async function makeGlb(
  parts: readonly Part[],
  rig: Rig,
  now: readonly Matrix4[],
  name: string,
  sources: readonly Source[] = [],
  /** 最多幾個三角形，0＝照原本；kinds＝哪幾塊是臉、頭髮、飾品，減面時留多一點 */
  most = 0,
  kinds: Partial<Record<Kind, readonly Part[]>> = {},
): Promise<ModelStats> {
  const g = new GltfWriter();
  const mats = new Materials(g, null, parts);
  const m = skinned(rig, now);
  const primitives: Json[] = [];
  let [points, faces] = [0, 0];
  const list = lumps(parts.map((p) => bake(p, m, 0, true)));
  const zoom = new Map<Paint, number>();
  for (const [kind, of] of Object.entries(kinds))
    for (const p of of) zoom.set(p.paint, ZOOM[kind as Kind]);
  const meshes = await thin(
    list.map((l) => ({ ...gather(l), zoom: zoom.get(l.paint) ?? 1 })),
    most,
  );
  for (const [i, l] of list.entries()) {
    const made = meshes[i];
    if (!made) continue;
    const s = store(g, made);
    primitives.push({
      attributes: s.attributes,
      indices: s.indices,
      material: await mats.of(l.paint, l.name),
    });
    points += s.points;
    faces += s.faces;
  }
  g.add('meshes', { name, primitives });
  g.add('nodes', { name, mesh: 0 });
  g.add('scenes', { nodes: [0] });
  const own = parts.some((p) => p.paint.anime);
  return {
    bytes: g.finish(ROOT(creditsOf(own, sources), { extensionsUsed: ['KHR_materials_unlit'] })),
    points,
    faces,
  };
}

/* ---------- VRM ---------- */
const HUMAN: Partial<Record<string, string>> = {
  hips: 'hips',
  waist: 'spine',
  chest: 'chest',
  neck: 'neck',
  head: 'head',
};
for (const [s, side] of [
  ['L', 'left'],
  ['R', 'right'],
] as const) {
  Object.assign(HUMAN, {
    [`clav${s}`]: `${side}Shoulder`,
    [`arm${s}`]: `${side}UpperArm`,
    [`fore${s}`]: `${side}LowerArm`,
    [`hand${s}`]: `${side}Hand`,
    [`thigh${s}`]: `${side}UpperLeg`,
    [`shin${s}`]: `${side}LowerLeg`,
    [`foot${s}`]: `${side}Foot`,
    [`toe${s}`]: `${side}Toes`,
  });
  const finger: Record<Digit, string> = {
    thumb: 'Thumb',
    index: 'Index',
    middle: 'Middle',
    ring: 'Ring',
    pinky: 'Little',
  };
  for (const [d, title] of Object.entries(finger)) {
    const parts =
      d === 'thumb' ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Intermediate', 'Distal'];
    parts.forEach((p, i) => {
      HUMAN[`${d}${i}${s}`] = `${side}${title}${p}`;
    });
  }
}
export const HUMAN_BONES: Readonly<Partial<Record<string, string>>> = HUMAN;

const MOUTH: Record<string, Partial<Expression>> = {
  aa: { open: 0.85, width: 1.05, tongue: 0.25 },
  ih: { open: 0.3, width: 1.35, teeth: 0.5 },
  ou: { open: 0.35, width: 0.6, round: 1 },
  ee: { open: 0.42, width: 1.2, teeth: 0.3 },
  oh: { open: 0.65, width: 0.78, round: 0.9 },
};
const LOOKS: Record<string, Partial<Expression>> = {
  blink: { openL: 0, openR: 0 },
  blinkLeft: { openL: 0 },
  blinkRight: { openR: 0 },
  lookUp: { gazeY: 1 },
  lookDown: { gazeY: -1 },
  lookLeft: { gazeX: 1 },
  lookRight: { gazeX: -1 },
};
const FEEL: Record<string, string> = {
  happy: 'happy',
  angry: 'angry',
  sad: 'sad',
  relaxed: 'gentle',
  surprised: 'surprise',
};
interface Face {
  key: string;
  preset: boolean;
  x: Expression;
}
const faces = (): Face[] => [
  ...[...Object.entries(MOUTH), ...Object.entries(LOOKS)].map(([key, x]) => ({
    key,
    preset: true,
    x: { ...NEUTRAL, ...x },
  })),
  ...Object.entries(FEEL).map(([key, id]) => ({
    key,
    preset: true,
    x: { ...NEUTRAL, ...MOODS.find((m) => m.id === id)?.x },
  })),
  ...MOODS.filter((m) => m.id !== 'calm' && !Object.values(FEEL).includes(m.id)).map((m) => ({
    key: m.name,
    preset: false,
    x: { ...NEUTRAL, ...m.x },
  })),
];

const SKIRTS: readonly string[] = ['pleated', 'flare', 'circle', 'tiered', 'bubble', 'long'];
const TPOSE = 90;
/** 每一點的權重（骨頭與會搖的節點） */
type Bind = (i: number) => Weights;
const original = (p: Part): Bind => {
  const { bones, weights } = p.skin;
  return (i) =>
    [0, 1, 2, 3].flatMap((j) =>
      (weights[i * 4 + j] as number) > 0
        ? [[bones[i * 4 + j] as number, weights[i * 4 + j] as number] as [number, number]]
        : [],
    );
};
interface VrmInfo {
  name: string;
  author: string;
  /** 封面（正方形的 PNG） */
  cover: Uint8Array | null;
  /** 用了哪些載入的髮型、服裝 */
  sources?: readonly Source[];
  /** 最多幾個三角形；0＝照原本 */
  most?: number;
}
export async function makeVrm(
  a0: Avatar,
  order: Order,
  wardrobe: Wardrobe,
  scene: Scene,
  info: VrmInfo,
): Promise<ModelStats & { chains: number }> {
  const a: Avatar = { ...a0, body: order.body, outfit: order.outfit };
  const rig = rigOf(a.body);
  const g = new GltfWriter();

  /* 站成 T 字 */
  const pose = {
    ...stanceOf('natural'),
    joints: { ...zeroJoints(), armL: [0, 0, TPOSE], armR: [0, 0, TPOSE] },
    hands: { L: hand('flat'), R: hand('flat') },
    hip: [0, 0],
    lift: 0,
  } as ReturnType<typeof stanceOf>;
  const stand = standFor(pose, a.body, a.outfit.shoes, 0, false, wardrobe.sole);
  const now = matricesOf(stand, pose, a.body);
  const m = skinned(rig, now);

  const own = wardrobe.face;
  const head = headParts(a, rig, NEUTRAL, own);
  const mats = new Materials(g, scene, head);
  const hair = hairParts(a, rig);
  const gear = gearParts(a, rig);
  const wear = wearParts(a, wardrobe);
  /* 鞋底貼齊地面 */
  let low = Number.POSITIVE_INFINITY;
  for (const p of wear) {
    const { position } = bake(p, m);
    for (let i = 1; i < position.length; i += 3) low = Math.min(low, (position[i] as number) / CM);
  }
  const up = Number.isFinite(low) ? -low : 0;

  /* 會搖的 */
  const chains: Chain[] = [];
  const bind = new Map<Part, Bind>();
  const hs = hairSprings(hair, 0);
  chains.push(...hs.chains);
  hair.meshes.forEach((mesh) => {
    const part = hair.parts.find((p) => p.id === mesh.id);
    if (!part) return;
    const was = original(part);
    const owner = new Array<string>(part.geo.position.length / 3).fill('');
    for (const r of mesh.ranges)
      for (let t = r.from * 3; t < r.to * 3; t++) owner[part.geo.index[t] as number] = r.id;
    bind.set(part, (i) => {
      const spring = hs.of.get(owner[i] as string);
      if (!spring) return was(i);
      const t = part.geo.uv[i * 2 + 1] as number;
      const s = (t - spring.from) / (1 - spring.from || 1);
      if (s <= 0) return [[B.head, 1]];
      return onChain(
        spring.chain,
        (hs.chains[spring.chain] as Chain).joints.length,
        s * spring.reach,
      );
    });
  });
  /* 別在頭髮上的髮飾：跟著那一縷的那一節 */
  for (const { part, lock, t } of hair.pinned) {
    const spring = hs.of.get(lock);
    if (!spring) continue;
    const s = (t - spring.from) / (1 - spring.from || 1);
    if (s <= 0) continue;
    const count = (hs.chains[spring.chain] as Chain).joints.length;
    bind.set(part, () => onChain(spring.chain, count, s * spring.reach));
  }
  if (hair.loose.length) {
    const { seat, head } = hair;
    const middle = head.center.map((v, i) => v * seat.k + (seat.at[i] as number)) as [
      number,
      number,
      number,
    ];
    const s = looseSprings(joined(hair.loose.map((p) => p.geo.position)), middle, chains.length);
    if (s) {
      chains.push(...s.chains);
      for (const p of hair.loose) {
        const was = original(p);
        const v = p.geo.position;
        bind.set(p, (i) =>
          s.bind(v[i * 3] as number, v[i * 3 + 1] as number, v[i * 3 + 2] as number, was(i)),
        );
      }
    }
  }
  /* 載入的裙子：只有會飄的那幾點跟著搖 */
  const flows = wear.filter((p) => p.id.startsWith('own:') && p.sway?.some((v) => v > 0.05));
  if (flows.length) {
    const points: number[] = [];
    for (const p of flows)
      p.sway?.forEach((v, i) => {
        if (v > 0.05) points.push(...p.geo.position.subarray(i * 3, i * 3 + 3));
      });
    const s = skirtSprings(Float32Array.from(points), rig.place.hips.p.y, chains.length);
    if (s) {
      chains.push(...s.chains);
      for (const p of flows) {
        const was = original(p);
        const v = p.geo.position;
        bind.set(p, (i) => {
          /* 從腰往下慢慢換成會搖的，接起來的地方才不會裂開；大腿那一段多半跟著腿，抬腿時才不會戳出來 */
          const down = rig.place.thighL.p.y - (v[i * 3 + 1] as number);
          const k = Math.min(1, (p.sway?.[i] ?? 0) / 0.25) * Math.min(1, Math.max(0.3, down / 55));
          if (k <= 0) return was(i);
          const flow = s.bind(
            v[i * 3] as number,
            v[i * 3 + 1] as number,
            v[i * 3 + 2] as number,
            was(i),
          );
          return [
            ...flow.map(([b, w]) => [b, w * k] as [number, number]),
            ...was(i).map(([b, w]) => [b, w * (1 - k)] as [number, number]),
          ];
        });
      }
    }
  }
  if (SKIRTS.includes(a.outfit.bottom.kind)) {
    const ids = new Set(
      wardrobe.clothes.filter((c) => c.slot === 'bottom').flatMap((c) => c.parts.map((p) => p.id)),
    );
    /* 蓋在裙子外面的（圍裙、大衣、長袍）跟著同一組搖，抬腿時才不會分開、露出裡面剪掉的地方 */
    const over = new Set(
      wardrobe.clothes
        .filter((c) => c.slot === 'waist' || c.slot === 'outer')
        .flatMap((c) => c.parts.map((p) => p.id)),
    );
    const top = rig.place.hips.p.y;
    const points = joined(wear.filter((p) => ids.has(p.id)).map((p) => p.geo.position));
    const s = skirtSprings(points, top, chains.length);
    if (s) {
      chains.push(...s.chains);
      for (const p of wear.filter((v) => ids.has(v.id) || over.has(v.id))) {
        const was = original(p);
        const v = p.geo.position;
        bind.set(p, (i) =>
          s.bind(v[i * 3] as number, v[i * 3 + 1] as number, v[i * 3 + 2] as number, was(i)),
        );
      }
    }
  }
  for (const p of gear) {
    if (!p.id.startsWith('tail:') || !p.sway) continue;
    const s = tailSpring(p.geo.position, p.sway, `Tail${chains.length}`, chains.length);
    if (!s) continue;
    chains.push(...s.chains);
    bind.set(p, s.at);
  }

  /* 節點 */
  const world: Vector3[] = [];
  const node = (name: string, at: Vector3, parent: number | null): number => {
    const o = parent === null ? at : at.clone().sub(world[parent] as Vector3);
    const id = g.add('nodes', { name, translation: [o.x, o.y, o.z] });
    world[id] = at;
    if (parent !== null) {
      const up = (g.json.nodes as Json[])[parent] as Json;
      up.children = [...((up.children as number[]) ?? []), id];
    }
    return id;
  };
  const armature = node('Root', new Vector3(), null);
  const place = now.map((v) => {
    const p = new Vector3().setFromMatrixPosition(v);
    p.y += up;
    return p.multiplyScalar(CM);
  });
  const boneNode: number[] = [];
  BONES.forEach((b, i) => {
    boneNode[i] = node(
      HUMAN[b.name] ?? b.name,
      place[i] as Vector3,
      b.parent < 0 ? armature : (boneNode[b.parent] as number),
    );
  });
  const jointNode = new Map<number, number>(boneNode.map((n, i) => [i, n]));
  chains.forEach((c, ci) => {
    let parent = boneNode[c.bone] as number;
    const move = m[c.bone] as Matrix4;
    c.joints.forEach((p, j) => {
      const at = new Vector3(...p).applyMatrix4(move);
      at.y += up;
      parent = node(`${c.name}_${j + 1}`, at.multiplyScalar(CM), parent);
      jointNode.set(chainJoint(ci, j), parent);
    });
  });
  const joints = [...jointNode.keys()].filter(
    (k) =>
      k < CHAIN ||
      (k - CHAIN) % 16 < (chains[Math.floor((k - CHAIN) / 16)] as Chain).joints.length - 1,
  );
  const slot = new Map(joints.map((k, i) => [k, i]));
  const inverse = new Float32Array(joints.length * 16);
  joints.forEach((k, i) => {
    const p = world[jointNode.get(k) as number] as Vector3;
    inverse.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p.x, -p.y, -p.z, 1], i * 16);
  });
  const skin = g.add('skins', {
    joints: joints.map((k) => jointNode.get(k) as number),
    skeleton: boneNode[B.hips],
    inverseBindMatrices: g.floats(inverse, 'MAT4'),
  });

  /* 模型 */
  let [points, tris] = [0, 0];
  const roots = [armature];
  const list = faces();
  const moods = list.map((f) => new Map(headParts(a, rig, f.x, own).map((p) => [p.id, p])));
  let faceNode = -1;
  let blushMat = -1;
  let blushBase: number[] = [];
  const joint = joints.map((k) => world[jointNode.get(k) as number] as Vector3);
  /** 形狀、跟著哪些骨頭、每種表情怎麼動 */
  const whole = (l: Lump, name: Kind): Mesh => {
    const made = gather(l);
    const n = made.position.length / 3;
    const bones = new Uint16Array(n * 4);
    const weights = new Float32Array(n * 4);
    const pull = new Float32Array(n * 3);
    let at = 0;
    for (const b of l.items) {
      const f = bind.get(b.part) ?? original(b.part);
      for (let i = 0; i < count(b); i++, at++) {
        const w = f(i)
          .sort((p, q) => q[1] - p[1])
          .slice(0, 4);
        const all = w.reduce((t, v) => t + v[1], 0) || 1;
        w.forEach(([k, v], j) => {
          const s = slot.get(k) as number;
          bones[at * 4 + j] = s;
          weights[at * 4 + j] = v / all;
          (joint[s] as Vector3).toArray().forEach((c, x) => {
            pull[at * 3 + x] = (pull[at * 3 + x] as number) + (c * v) / all;
          });
        });
      }
    }
    if (name !== 'Face') return { ...made, bones, weights, pull, zoom: ZOOM[name] };
    const shifts = moods.map((other) =>
      joined(
        l.items.map((b) => {
          const found = other.get(b.part.id);
          const p = found && lean(found);
          if (!p || p.geo === b.part.geo || p.geo.position.length !== b.position.length)
            return new Float32Array(b.position.length);
          return bake(p, m, up).position.map((v, i) => {
            const d = v - (b.position[i] as number);
            return Math.abs(d) < 1e-6 ? 0 : d;
          });
        }),
      ),
    );
    return { ...made, bones, weights, pull, shifts, zoom: ZOOM.Face };
  };
  /* 先把每一塊都做好，再一起減到要的數量 */
  const kinds = (
    [
      ['Face', head],
      ['Hair', hair.parts],
      ['Body', wear],
      ['Accessory', gear],
    ] as const
  ).map(([name, parts]) => ({
    name,
    lumps: lumps(parts.map((p) => bake(p, m, up))).map((l) => ({
      l,
      made: whole(l, name),
    })),
  }));
  const thinned = await thin(
    kinds.flatMap((v) => v.lumps.map((x) => x.made)),
    info.most ?? 0,
  );
  let turn = 0;
  for (const { name, lumps: parts } of kinds) {
    const morph = name === 'Face';
    const primitives: Json[] = [];
    for (const { l } of parts) {
      const made = thinned[turn++];
      if (!made) continue;
      const s = store(g, made);
      points += s.points;
      tris += s.faces;
      const material = await mats.of(l.paint, l.name);
      if (l.items.some((b) => b.part.id.startsWith('blush'))) {
        blushMat = material;
        blushBase = lin(rgb(l.paint.color));
      }
      primitives.push({
        attributes: s.attributes,
        indices: s.indices,
        material,
        ...(made.shifts ? { targets: made.shifts.map((v) => ({ POSITION: g.shift(v) })) } : {}),
      });
    }
    if (!primitives.length) continue;
    const id = g.add('nodes', {
      name,
      mesh: g.add('meshes', {
        name,
        primitives,
        ...(morph ? { extras: { targetNames: list.map((f) => f.key) } } : {}),
      }),
      skin,
    });
    roots.push(id);
    if (morph) faceNode = id;
  }
  g.add('scenes', { nodes: roots });

  /* 表情 */
  const expressions = { preset: {} as Json, custom: {} as Json };
  list.forEach((f, index) => {
    const shut = Math.min(f.x.openL, f.x.openR) < 0.5;
    const feel = !(f.key in MOUTH) && !(f.key in LOOKS);
    (f.preset ? expressions.preset : expressions.custom)[f.key] = {
      isBinary: false,
      overrideBlink: feel && shut ? 'block' : 'none',
      overrideLookAt: feel && shut ? 'block' : 'none',
      overrideMouth: feel && f.x.open > 0.25 ? 'block' : 'none',
      morphTargetBinds: [{ node: faceNode, index, weight: 1 }],
      ...(f.x.blush > 0.3 && blushMat >= 0
        ? {
            materialColorBinds: [
              {
                material: blushMat,
                type: 'color',
                targetValue: [
                  ...blushBase,
                  Math.min(1, (own ? 0 : a.face.blush / 100) + f.x.blush) * 0.8,
                ],
              },
            ],
          }
        : {}),
    };
  });
  expressions.preset.neutral = {
    isBinary: false,
    overrideBlink: 'none',
    overrideLookAt: 'none',
    overrideMouth: 'none',
    morphTargetBinds: [],
  };

  /* 碰撞：先估一個大小，再縮到不會碰到原本垂著的頭髮 */
  const k = rig.m.scale;
  const seat = seatOf(rig);
  /* 載入的人體不看原本的體型設定 */
  const limb = own ? 1 : a.body.limb / 100;
  const chest = own ? 1 : a.body.chest / 100;
  interface Ball {
    bone: number;
    from: Vector3;
    to: Vector3 | null;
    r: number;
    group: 'head' | 'legs';
  }
  const boneAt = (i: number) => (place[i] as Vector3).clone();
  const rise = (y: number, z = 0) => new Vector3(0, y * k * CM, z * k * CM);
  const beside = (x: number, y: number, z: number) =>
    new Vector3(x * k * CM, y * k * CM, z * k * CM);
  const balls: Ball[] = [
    {
      bone: B.head,
      from: boneAt(B.head).add(rise(11.5 * seat.k, -0.4)),
      to: null,
      r: 8.4 * seat.k,
      group: 'head',
    },
    { bone: B.neck, from: boneAt(B.neck), to: boneAt(B.head), r: 4.4, group: 'head' },
    {
      bone: B.chest,
      from: boneAt(B.chest).add(beside(-5, 1, 2)),
      to: boneAt(B.chest).add(beside(5, 1, 2)),
      r: 14 * chest,
      group: 'head',
    },
    {
      bone: B.chest,
      from: boneAt(B.chest).add(beside(-9, 9, 2)),
      to: boneAt(B.chest).add(beside(9, 9, 2)),
      r: 11 * chest,
      group: 'head',
    },
    {
      bone: B.chest,
      from: boneAt(B.chest).add(beside(-8, 14, 1)),
      to: boneAt(B.chest).add(beside(8, 14, 1)),
      r: 9 * chest,
      group: 'head',
    },
    { bone: B.armL, from: boneAt(B.armL), to: boneAt(B.foreL), r: 4.4 * limb, group: 'head' },
    { bone: B.armR, from: boneAt(B.armR), to: boneAt(B.foreR), r: 4.4 * limb, group: 'head' },
    { bone: B.thighL, from: boneAt(B.thighL), to: boneAt(B.shinL), r: 7.4 * limb, group: 'legs' },
    { bone: B.thighR, from: boneAt(B.thighR), to: boneAt(B.shinR), r: 7.4 * limb, group: 'legs' },
    { bone: B.shinL, from: boneAt(B.shinL), to: boneAt(B.footL), r: 5 * limb, group: 'legs' },
    { bone: B.shinR, from: boneAt(B.shinR), to: boneAt(B.footR), r: 5 * limb, group: 'legs' },
  ];
  const groups: Record<Ball['group'], number[]> = { head: [], legs: [] };
  const colliders: Json[] = [];
  for (const b of balls) {
    let r = b.r * k * CM;
    chains.forEach((c, ci) => {
      if (c.against !== b.group) return;
      c.joints.forEach((_, j) => {
        if (!j) return;
        const p = world[jointNode.get(chainJoint(ci, j)) as number] as Vector3;
        const ab = (b.to ?? b.from).clone().sub(b.from);
        const t = ab.lengthSq()
          ? Math.min(1, Math.max(0, p.clone().sub(b.from).dot(ab) / ab.lengthSq()))
          : 0;
        r = Math.min(
          r,
          p.distanceTo(b.from.clone().addScaledVector(ab, t)) - (c.radius + 0.1) * CM,
        );
      });
    });
    if (r < 0.015) continue;
    const base = place[b.bone] as Vector3;
    const offset = b.from.clone().sub(base).toArray();
    groups[b.group].push(colliders.length);
    colliders.push({
      node: boneNode[b.bone],
      shape: b.to
        ? { capsule: { offset, radius: r, tail: b.to.clone().sub(base).toArray() } }
        : { sphere: { offset, radius: r } },
    });
  }
  const names = (['head', 'legs'] as const).filter((n) => groups[n].length);
  const eye = eyePlace(a.face, headFor(a.head, rig.body.mold));
  const eyes = new Vector3(0, eye.y * seat.k + seat.at[1], 8 * seat.k + seat.at[2]).applyMatrix4(
    m[B.head] as Matrix4,
  );
  const look = { inputMaxValue: 60, outputScale: 1 };
  const sources = info.sources ?? [];
  /* 寫實人體、VRoid 素體是 CC0，不用寫出處 */
  const anime = !!own && isAnime(a);
  const credits = creditsOf(anime, sources);
  /* 裡面有別人做的東西 */
  const borrowed = credits.length > 0;
  const terms = anime ? ANIME_BODY.terms : sources.find((s) => s.url)?.url;

  const extensions: Json = {
    VRMC_vrm: {
      specVersion: '1.0',
      meta: {
        name: info.name,
        version: '1.0',
        authors: [
          info.author || '（沒有填寫）',
          ...(anime ? [ANIME_BODY.name] : []),
          ...sources.flatMap((s) => (s.authors.length ? s.authors : [s.name])),
        ],
        licenseUrl: 'https://vrm.dev/licenses/1.0/',
        avatarPermission: borrowed ? 'onlyAuthor' : 'everyone',
        allowExcessivelyViolentUsage: false,
        allowExcessivelySexualUsage: false,
        commercialUsage: 'corporation',
        allowPoliticalOrReligiousUsage: false,
        allowAntisocialOrHateUsage: false,
        creditNotation: borrowed ? 'required' : 'unnecessary',
        allowRedistribution: !borrowed,
        modification: borrowed ? 'allowModification' : 'allowModificationRedistribution',
        ...(borrowed ? { copyrightInformation: credits.join(' / ') } : {}),
        ...(terms ? { otherLicenseUrl: terms } : {}),
        ...(info.cover ? { thumbnailImage: g.image(info.cover, 'thumbnail') } : {}),
      },
      humanoid: {
        humanBones: Object.fromEntries(
          BONES.flatMap((b, i) =>
            HUMAN[b.name] ? [[HUMAN[b.name] as string, { node: boneNode[i] }]] : [],
          ),
        ),
      },
      firstPerson: { meshAnnotations: roots.slice(1).map((n) => ({ node: n, type: 'auto' })) },
      expressions,
      lookAt: {
        type: 'expression',
        offsetFromHeadBone: [
          0,
          +((eyes.y + up) * CM - (place[B.head] as Vector3).y).toFixed(4),
          +(eyes.z * CM - (place[B.head] as Vector3).z).toFixed(4),
        ],
        rangeMapHorizontalInner: look,
        rangeMapHorizontalOuter: look,
        rangeMapVerticalDown: look,
        rangeMapVerticalUp: look,
      },
    },
  };
  if (chains.length)
    extensions.VRMC_springBone = {
      specVersion: '1.0',
      ...(colliders.length
        ? { colliders, colliderGroups: names.map((name) => ({ name, colliders: groups[name] })) }
        : {}),
      springs: chains.map((c, ci) => ({
        name: c.name,
        joints: c.joints.map((_, j) => ({
          node: jointNode.get(chainJoint(ci, j)),
          hitRadius: c.radius * CM,
          stiffness: c.stiffness,
          gravityPower: c.gravity,
          gravityDir: [0, -1, 0],
          dragForce: c.drag,
        })),
        ...(names.includes(c.against) ? { colliderGroups: [names.indexOf(c.against)] } : {}),
      })),
    };
  return {
    bytes: g.finish(
      ROOT(credits, {
        extensionsUsed: [
          'KHR_materials_unlit',
          'VRMC_vrm',
          'VRMC_materials_mtoon',
          ...(chains.length ? ['VRMC_springBone'] : []),
        ],
        extensions,
      }),
    ),
    points,
    faces: tris,
    chains: chains.length,
  };
}
