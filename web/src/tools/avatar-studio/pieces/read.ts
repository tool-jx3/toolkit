/** 讀使用者的模型檔（GLB、VRM、glTF、FBX、OBJ）：拆成一塊一塊，連同貼圖、骨架、檔案寫的使用條件。用到才載入。 */
import {
  CanvasTexture,
  type Color,
  Matrix4,
  type Mesh,
  type MeshStandardMaterial,
  NoColorSpace,
  type Object3D,
  type SkinnedMesh,
  type Texture,
  Vector3,
} from 'three';
import { parseGlb } from '@/core/three';
import { buildTree } from '@/tools/hair-strands/solve/bvh';
import { findSkull } from '@/tools/hair-strands/solve/head';
import { buildSurface } from '@/tools/hair-strands/solve/surface';
import { facing, findBones, missingBones } from '@/tools/sheet-model/bones';
import { openGlb, toGlb } from '@/tools/sheet-model/reader';
import { hexOf, rgb } from '../color';
import type { Look } from './looks';
import {
  type HeadSpot,
  isSnug,
  kindOf,
  labelOf,
  markSkirts,
  type Raw,
  type RawPart,
  type V3,
} from './raw';
import { refine } from './refine';

export { ModelFileError } from '@/tools/sheet-model/reader';
export const ACCEPT = '.vrm,.glb,.gltf,.fbx,.obj';
/** 太多面手機跑不動 */
export const MOST_FACES = 400_000;

/** 檔案自己寫的使用條件 */
export interface Terms {
  title: string;
  authors: string[];
  /** 一句一句給人看 */
  notes: string[];
  url: string;
}
export interface Opened {
  raw: Raw;
  looks: Record<string, Look>;
  terms: Terms | null;
}

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v && typeof v === 'object' ? (v as Rec) : {});
const text = (v: unknown): string => (typeof v === 'string' ? v.trim().slice(0, 200) : '');
const LICENSES: Record<string, string> = {
  Redistribution_Prohibited: '不可以再散布',
  CC0: 'CC0（公有領域，可以自由使用）',
  CC_BY: 'CC BY（要標出作者）',
  CC_BY_NC: 'CC BY-NC（要標出作者、不可以商用）',
  CC_BY_SA: 'CC BY-SA（要標出作者、改過的作品用一樣的授權）',
  CC_BY_NC_SA: 'CC BY-NC-SA（要標出作者、不可以商用、改過的作品用一樣的授權）',
  CC_BY_ND: 'CC BY-ND（要標出作者、不可以改）',
  CC_BY_NC_ND: 'CC BY-NC-ND（要標出作者、不可以商用、不可以改）',
};
export function termsOf(json: Rec): Terms | null {
  const ext = rec(json.extensions);
  const now = rec(rec(ext.VRMC_vrm).meta);
  const old = rec(rec(ext.VRM).meta);
  const link = (v: unknown) => (/^https?:\/\//.test(text(v)) ? text(v) : '');
  if (Object.keys(now).length) {
    const notes = [
      now.modification === 'prohibited' || !now.modification
        ? '檔案寫著「不可以改」：拆開來穿之前先問作者'
        : '',
      now.allowRedistribution === true ? '' : '不可以再散布',
      now.creditNotation === 'unnecessary' ? '' : '公開時要標出作者',
      now.commercialUsage === 'personalNonProfit' || !now.commercialUsage ? '不可以商用' : '',
    ].filter(Boolean);
    const list = Array.isArray(now.authors) ? now.authors.map(text).filter(Boolean) : [];
    return {
      title: text(now.name),
      authors: list.slice(0, 8),
      notes,
      url: link(now.otherLicenseUrl) || link(now.licenseUrl),
    };
  }
  if (Object.keys(old).length) {
    const l = text(old.licenseName);
    return {
      title: text(old.title),
      authors: [text(old.author)].filter(Boolean),
      notes: [
        LICENSES[l] ?? (l === 'Other' ? '另外有寫使用條件' : ''),
        /^Disallow/i.test(text(old.commercialUssageName)) && !l.startsWith('CC0')
          ? '不可以商用'
          : '',
      ].filter(Boolean),
      url: link(old.otherLicenseUrl) || link(old.otherPermissionUrl),
    };
  }
  const by = text(rec(json.asset).copyright);
  return by ? { title: '', authors: [], notes: [by], url: '' } : null;
}

/* ---------- 貼圖 ---------- */
interface Picture {
  texture: CanvasTexture;
  w: number;
  h: number;
  data: Uint8ClampedArray;
}
/** 圖畫進 canvas（最大 1024），方向換成和畫面上其他貼圖一樣 */
function pictureOf(t: Texture, key: string): Picture | null {
  const im = t.image as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (!im?.width) return null;
  const k = Math.min(1, 1024 / Math.max(im.width, im.height));
  const [w, h] = [Math.max(1, Math.round(im.width * k)), Math.max(1, Math.round(im.height * k))];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(im, 0, 0, w, h);
  const texture = new CanvasTexture(c);
  texture.wrapS = t.wrapS;
  texture.wrapT = t.wrapT;
  /* 顏色直接用圖上的數字算（和畫面上的其他貼圖一樣） */
  texture.colorSpace = NoColorSpace;
  texture.anisotropy = 4;
  texture.userData.key = key;
  return { texture, w, h, data: g.getImageData(0, 0, w, h).data };
}

/** 這一塊用到的地方平均是什麼顏色（描邊、換色時當基準） */
function meanOf(pic: Picture, uv: readonly number[], hole: Uint8Array, tone: string): string {
  const sum = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < hole.length; i += 1 + Math.floor(hole.length / 4000)) {
    if (hole[i]) continue;
    const [x, y] = texel(pic, uv[i * 2] as number, uv[i * 2 + 1] as number);
    const at = (y * pic.w + x) * 4;
    for (let k = 0; k < 3; k++) sum[k] = (sum[k] as number) + (pic.data[at + k] as number) / 255;
    n++;
  }
  const c = rgb(tone);
  return hexOf(sum.map((s, k) => (n ? s / n : 1) * (c[k] as number)));
}
function texel(pic: Picture, u: number, v: number): [number, number] {
  const wrap = (x: number) => x - Math.floor(x);
  return [
    Math.min(pic.w - 1, Math.floor(wrap(u) * pic.w)),
    Math.min(pic.h - 1, Math.floor((1 - wrap(v)) * pic.h)),
  ];
}

type Mat = MeshStandardMaterial & { color?: Color; map?: Texture | null };
interface Growing {
  mat: Mat | undefined;
  names: [string, string];
  p: number[];
  n: number[];
  t: number[];
  ix: number[];
  j: number[];
  w: number[];
  loose: number[];
  tint: [number, number, number, number];
}
const DANGLE = /twist|roll|bust|breast|cheek|eye|jaw|finger|toe|ik|helper|corrective/i;

export async function readPieces(file: File, id: string): Promise<Opened & { bytes: Uint8Array }> {
  const bytes = await toGlb(file);
  return { ...(await openPieces(bytes, id)), bytes };
}
export async function openPieces(bytes: Uint8Array, id: string): Promise<Opened> {
  const { root, named } = await openGlb(bytes);
  root.updateMatrixWorld(true);
  const found = findBones(root, named);
  /* 少了重要的骨頭就當作沒有骨架 */
  const rigged = missingBones(found).filter((b) => !/Hand|Foot|head/.test(b)).length === 0;
  const bones = rigged ? found : new Map<string, Object3D>();
  const joints = [...bones.keys()].filter((b) => !/Eye|jaw/i.test(b));
  const slot = new Map(joints.map((b, i) => [bones.get(b) as Object3D, i]));

  /* 換成公分、臉朝 +z */
  const world = new Matrix4().makeRotationY((facing(bones) * Math.PI) / 180);
  const where = (o: Object3D) => o.getWorldPosition(new Vector3()).applyMatrix4(world);
  const foot = bones.get('leftFoot') ?? bones.get('leftLowerLeg');
  const neck = bones.get('neck') ?? bones.get('head') ?? bones.get('hips');
  let unit = 100;
  if (rigged && foot && neck) {
    const tall = where(neck).y - where(foot).y;
    /* 有的檔案用公分、有的用公尺：脖子到腳踝當成 130 公分 */
    if (tall > 0) unit = 130 / tall;
  }
  world.premultiply(new Matrix4().makeScale(unit, unit, unit));
  const at: Record<string, V3> = {};
  for (const b of bones.keys()) {
    const p = where(bones.get(b) as Object3D);
    at[b] = [p.x, p.y, p.z];
  }

  /** 這根骨頭算哪一根：自己不是人的骨頭時往上找；第二個值＝是不是裙子那種多出來的 */
  const known = new Map<Object3D, readonly [number, boolean]>();
  const owner = (o: Object3D): readonly [number, boolean] => {
    const hit = known.get(o);
    if (hit) return hit;
    let up: Object3D | null = o;
    while (up && !slot.has(up)) up = up.parent;
    const j = up ? (slot.get(up) as number) : Math.max(0, joints.indexOf('hips'));
    const low = /hips|spine|UpperLeg|LowerLeg/.test(joints[j] ?? '');
    const out = [j, up !== o && low && !DANGLE.test(o.name)] as const;
    known.set(o, out);
    return out;
  };

  const parts = new Map<string, Growing>();
  const v = new Vector3();
  const u = new Vector3();
  const add = (mesh: Mesh) => {
    const g = mesh.geometry;
    const pos = g.getAttribute('position');
    if (!pos?.count) return;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const normal = g.getAttribute('normal');
    const color = g.getAttribute('color');
    const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as Mat[];
    const total = g.index ? g.index.count : pos.count;
    const groups =
      mats.length > 1 && g.groups.length
        ? g.groups
        : [{ start: 0, count: total, materialIndex: 0 }];
    const skin = (mesh as SkinnedMesh).isSkinnedMesh ? (mesh as SkinnedMesh) : null;
    const si = g.getAttribute('skinIndex');
    const sw = g.getAttribute('skinWeight');
    const full = world.clone().multiply(mesh.matrixWorld);
    const flip = full.determinant() < 0;
    for (const { start, count, materialIndex = 0 } of groups) {
      const mat = mats[materialIndex];
      const m = mat?.name ?? '';
      const own = mesh.name || mesh.parent?.name || '';
      const key = `${m || own.replace(/[_.]?\d+$/, '')}|${kindOf(m, own)}`;
      const o: Growing = parts.get(key) ?? {
        mat,
        names: [m, own],
        p: [],
        n: [],
        t: [],
        ix: [],
        j: [],
        w: [],
        loose: [],
        tint: [0, 0, 0, 0],
      };
      parts.set(key, o);
      const map = mat?.map;
      map?.updateMatrix();
      const uv = g.getAttribute(map?.channel ? `uv${map.channel}` : 'uv');
      const e = map?.matrix.elements;
      const to = new Map<number, number>();
      const end = Math.min(total, start + count);
      for (let i = start; i < end; i++) {
        const a = g.index ? g.index.getX(i) : i;
        let b = to.get(a);
        if (b === undefined) {
          b = o.p.length / 3;
          to.set(a, b);
          mesh.getVertexPosition(a, v);
          u.fromBufferAttribute(normal, a);
          if (skin) {
            /* 法線跟著骨頭轉：沿著法線走一小步，看走到哪裡 */
            const p = new Vector3().fromBufferAttribute(pos, a);
            const base = skin.applyBoneTransform(a, p.clone());
            u.multiplyScalar(1e-3).add(p);
            skin.applyBoneTransform(a, u);
            u.sub(base);
          }
          v.applyMatrix4(full);
          u.transformDirection(full);
          o.p.push(v.x, v.y, v.z);
          o.n.push(u.x, u.y, u.z);
          let [s, t] = uv ? [uv.getX(a), uv.getY(a)] : [0, 0];
          if (e)
            [s, t] = [
              (e[0] as number) * s + (e[3] as number) * t + (e[6] as number),
              (e[1] as number) * s + (e[4] as number) * t + (e[7] as number),
            ];
          o.t.push(s, map?.flipY ? t : 1 - t);
          let sum = 0;
          let loose = 0;
          for (let k = 0; k < 4; k++) {
            const w = skin && si && sw ? sw.getComponent(a, k) : k ? 0 : 1;
            const bone = skin && si ? skin.skeleton.bones[si.getComponent(a, k)] : mesh;
            const [j, hang] = bone && joints.length ? owner(bone) : ([0, false] as const);
            o.j.push(j);
            o.w.push(w);
            sum += w;
            if (hang && skin) loose += w;
          }
          for (let k = 1; k <= 4; k++) o.w[o.w.length - k] = (o.w.at(-k) as number) / (sum || 1);
          o.loose.push(loose / (sum || 1));
          if (color) {
            o.tint[0] += color.getX(a);
            o.tint[1] += color.getY(a);
            o.tint[2] += color.getZ(a);
            o.tint[3]++;
          }
        }
        o.ix.push(b);
      }
      if (flip)
        for (let i = o.ix.length - (end - start); i < o.ix.length; i += 3)
          [o.ix[i], o.ix[i + 1]] = [o.ix[i + 1] as number, o.ix[i] as number];
    }
  };
  root.traverse((o) => {
    if ((o as Mesh).isMesh) add(o as Mesh);
  });

  const pictures = new Map<Texture, Picture | null>();
  const looks: Record<string, Look> = {};
  const count = new Map<string, number>();
  const list = [...parts].flatMap(([key, o], n): RawPart[] => {
    if (o.ix.length < 12) return [];
    const kind = key.split('|').at(-1) as RawPart['kind'];
    const map = o.mat?.map ?? null;
    if (map && !pictures.has(map)) pictures.set(map, pictureOf(map, `${id}:${pictures.size}`));
    const pic = map ? pictures.get(map) : null;
    const pid = `p${n}`;
    const snug = isSnug(o.names[0]);
    const name = labelOf(...o.names, kind);
    const nth = (count.get(name) ?? 0) + 1;
    count.set(name, nth);
    const hole = new Uint8Array(o.p.length / 3);
    const see = !!o.mat && (o.mat.alphaTest > 0 || o.mat.transparent);
    let soft = 0;
    if (pic && see) {
      const cut = o.mat?.alphaTest || 0.5;
      for (let i = 0; i < hole.length; i++) {
        const [x, y] = texel(pic, o.t[i * 2] as number, o.t[i * 2 + 1] as number);
        const a = (pic.data[(y * pic.w + x) * 4 + 3] as number) / 255;
        if (a < cut) hole[i] = 1;
        if (a > 0.15 && a < 0.85) soft++;
      }
    }
    const flat = o.mat?.color?.clone().convertLinearToSRGB();
    const paint = o.tint[3] && !pic ? o.tint.slice(0, 3).map((c) => c / o.tint[3]) : [1, 1, 1];
    const color = hexOf([
      (flat?.r ?? 1) * (paint[0] as number),
      (flat?.g ?? 1) * (paint[1] as number),
      (flat?.b ?? 1) * (paint[2] as number),
    ]);
    looks[pid] = {
      map: pic?.texture ?? null,
      color,
      mean: pic ? meanOf(pic, o.t, hole, color) : color,
      /* 大半都是半透明的（紗）才真的畫成半透明；其他的照有沒有切掉 */
      see: see && soft > hole.length * 0.3 && kind !== 'hair',
      cut: see && !!pic,
      hair: kind === 'hair',
    };
    return [
      {
        id: pid,
        label: nth > 1 ? `${name} ${nth}` : name,
        kind,
        faces: o.ix.length / 3,
        position: Float32Array.from(o.p),
        normal: Float32Array.from(o.n),
        uv: Float32Array.from(o.t),
        index: Uint32Array.from(o.ix),
        joint: Uint8Array.from(o.j),
        weight: Float32Array.from(o.w),
        /* 貼著皮膚的不會飄（VRoid 的腿有一點點跟著裙子的骨頭） */
        loose: snug ? new Float32Array(o.loose.length) : Float32Array.from(o.loose),
        hole,
        ...(snug ? { snug } : {}),
      },
    ];
  });
  const raw: Raw = { id, joints, at, head: null, parts: list };
  /* 沒有骨架、只有一塊的檔案多半就是頭髮或一件東西，名稱看不出來時照形狀看 */
  raw.head = headSpot(raw);
  markSkirts(raw);
  if (joints.length)
    raw.parts = raw.parts.map((p) => (p.kind === 'wear' ? refine(p, p.snug ? 2 : 3) : p));
  let json: Rec = {};
  try {
    json = parseGlb(bytes).json as Rec;
  } catch {
    /* 讀得了模型，只是沒有使用條件 */
  }
  return { raw, looks, terms: termsOf(json) };
}

/** 頭髮要對準的地方：有眼睛的骨頭就照眼睛；沒有頭的檔案，在頭髮裡面找放得下頭的地方 */
function headSpot(raw: Raw): HeadSpot | null {
  const head = raw.at.head;
  const headJoint = raw.joints.indexOf('head');
  const skin = raw.parts.filter((p) => p.kind === 'body');
  const [l, r] = [raw.at.leftEye, raw.at.rightEye];
  if (head && skin.length) {
    const pts: V3[] = [];
    for (const p of skin)
      for (let i = 0; i < p.position.length / 3; i++) {
        let w = 0;
        for (let k = 0; k < 4; k++)
          if (p.joint[i * 4 + k] === headJoint) w += p.weight[i * 4 + k] as number;
        if (w > 0.6) pts.push([...p.position.slice(i * 3, i * 3 + 3)] as V3);
      }
    if (pts.length > 50) {
      const top = Math.max(...pts.map((p) => p[1]));
      const y = l && r ? (l[1] + r[1]) / 2 : head[1] + (top - head[1]) * 0.42;
      /* 眼睛那麼高的一圈；耳朵不算，所以只看前半邊 */
      const near = pts.filter((p) => Math.abs(p[1] - y) < 2.5);
      const front = Math.max(...near.map((p) => p[2]));
      const face = near.filter((p) => p[2] > front - 9).map((p) => Math.abs(p[0] - head[0]));
      const wide = Math.max(...face) * 2;
      if (wide > 6 && wide < 40) return { by: 'eyes', x: head[0], y, front, wide };
    }
  }
  const hair = raw.parts.filter((p) => p.kind === 'hair');
  const list = hair.length ? hair : raw.joints.length ? [] : raw.parts;
  if (!list.length) return null;
  const pos = new Float32Array(list.reduce((s, p) => s + p.position.length, 0));
  const idx = new Uint32Array(list.reduce((s, p) => s + p.index.length, 0));
  let [a, b] = [0, 0];
  for (const p of list) {
    pos.set(p.position, a);
    p.index.forEach((i, k) => {
      idx[b + k] = i + a / 3;
    });
    a += p.position.length;
    b += p.index.length;
  }
  try {
    const s = buildSurface({ pos, idx });
    const skull = findSkull(s, buildTree(s.pos, s.tri), raw.joints.length ? 'z' : 'auto');
    /* 臉不是朝 +z 的轉過來 */
    if (skull.front[2] < 0.5) {
      const turn = Math.atan2(skull.front[0], skull.front[2]);
      spin(raw, -turn);
      const [x, , z] = skull.center;
      const [c, q] = [Math.cos(-turn), Math.sin(-turn)];
      skull.center[0] = x * c + z * q;
      skull.center[2] = -x * q + z * c;
    }
    return { by: 'skull', center: skull.center, radius: skull.r };
  } catch {
    return null;
  }
}
function spin(raw: Raw, a: number): void {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  for (const p of raw.parts)
    for (const l of [p.position, p.normal])
      for (let i = 0; i < l.length; i += 3) {
        const [x, z] = [l[i] as number, l[i + 2] as number];
        l[i] = x * c + z * s;
        l[i + 2] = -x * s + z * c;
      }
}
