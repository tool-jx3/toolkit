/**
 * 材質（規格 3.4、3.6）：DAZ 的材質換成 three 的，再加上三個自己寫的著色：
 * 扭轉不會縮水的骨架算法、皮膚的柔和明暗、頭髮與裙子的晃動。
 */
import {
  type Color,
  CustomBlending,
  type DataTexture,
  DoubleSide,
  FrontSide,
  LinearSRGBColorSpace,
  type Material,
  MeshPhysicalMaterial,
  OneFactor,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  type WebGLProgramParametersWithUniforms,
  ZeroFactor,
} from 'three';
import type { Picture, Surface } from './daz/surface';

/* ---------- 著色 ---------- */

const DUAL = /* glsl */ `
#ifdef USE_SKINNING
vec4 turnOf(mat4 m) {
  float t = m[0][0] + m[1][1] + m[2][2];
  vec4 q;
  if (t > 0.0) {
    float s = sqrt(t + 1.0) * 2.0;
    q = vec4(m[1][2] - m[2][1], m[2][0] - m[0][2], m[0][1] - m[1][0], 0.25 * s * s) / s;
  } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) {
    float s = sqrt(1.0 + m[0][0] - m[1][1] - m[2][2]) * 2.0;
    q = vec4(0.25 * s * s, m[1][0] + m[0][1], m[2][0] + m[0][2], m[1][2] - m[2][1]) / s;
  } else if (m[1][1] > m[2][2]) {
    float s = sqrt(1.0 + m[1][1] - m[0][0] - m[2][2]) * 2.0;
    q = vec4(m[1][0] + m[0][1], 0.25 * s * s, m[2][1] + m[1][2], m[2][0] - m[0][2]) / s;
  } else {
    float s = sqrt(1.0 + m[2][2] - m[0][0] - m[1][1]) * 2.0;
    q = vec4(m[2][0] + m[0][2], m[2][1] + m[1][2], 0.25 * s * s, m[0][1] - m[1][0]) / s;
  }
  return normalize(q);
}
void addBone(float index, float weight, vec4 first, inout vec4 turn, inout vec4 shift) {
  if (weight <= 0.0) return;
  mat4 m = bindMatrixInverse * getBoneMatrix(index) * bindMatrix;
  vec4 q = turnOf(m);
  if (dot(q, first) < 0.0) q = -q;
  vec3 t = m[3].xyz;
  turn += weight * q;
  shift += weight * 0.5 * vec4(t * q.w + cross(t, q.xyz), -dot(t, q.xyz));
}
mat4 dualSkin() {
  vec4 first = turnOf(bindMatrixInverse * getBoneMatrix(skinIndex.x) * bindMatrix);
  vec4 r = vec4(0.0);
  vec4 d = vec4(0.0);
  addBone(skinIndex.x, skinWeight.x, first, r, d);
  addBone(skinIndex.y, skinWeight.y, first, r, d);
  addBone(skinIndex.z, skinWeight.z, first, r, d);
  addBone(skinIndex.w, skinWeight.w, first, r, d);
  float k = length(r);
  if (k < 1e-6) return mat4(1.0);
  r /= k;
  d /= k;
  vec3 t = 2.0 * (r.w * d.xyz - d.w * r.xyz + cross(r.xyz, d.xyz));
  vec3 a = r.xyz * 2.0;
  vec3 xx = r.x * a;
  vec3 yy = r.y * a;
  vec3 zz = r.z * a;
  vec3 w = r.w * a;
  return mat4(
    1.0 - yy.y - zz.z, xx.y + w.z, xx.z - w.y, 0.0,
    xx.y - w.z, 1.0 - xx.x - zz.z, yy.z + w.x, 0.0,
    xx.z + w.y, yy.z - w.x, 1.0 - xx.x - yy.y, 0.0,
    t, 1.0);
}
#endif
`;
const SWAY = /* glsl */ `
attribute vec4 swayAt;
attribute vec4 swayBy;
uniform sampler2D swayMap;
vec3 swayOf(float i) { return texelFetch(swayMap, ivec2(int(i), 0), 0).xyz; }
`;
/** 光照到暗處的交界抹開一點、偏紅，皮膚才不會像塑膠 */
const SOFT = /* glsl */ `
	float dotRaw = dot( geometryNormal, directLight.direction );
	float dotNL = saturate( dotRaw );
	vec3 softEdge = saturate( ( vec3( dotRaw ) + vec3( 0.42, 0.2, 0.14 ) ) / vec3( 1.42, 1.2, 1.14 ) );
`;
export interface Tricks {
  dual?: boolean;
  soft?: boolean;
  sway?: DataTexture;
}
export const swap = (text: string, from: string, to: string): string => {
  if (!text.includes(from)) throw new Error(`three 的著色改了，找不到：${from}`);
  return text.replace(from, to);
};
export const DOT_LINE = 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );';
export const DIFFUSE_LINE =
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - F );';

interface Note {
  surface?: Surface;
  tricks?: Tricks;
  /** 還沒加著色之前的 */
  before?: Material['onBeforeCompile'];
  key?: () => string;
  /** three 原本的打光算式 */
  physical?: string;
}
/* 不放 userData：存 GLB 時會被一起寫出去 */
const notes = new WeakMap<Material, Note>();
const noteOf = (m: Material): Note => {
  let n = notes.get(m);
  if (!n) {
    n = {};
    notes.set(m, n);
  }
  return n;
};
export const surfaceIn = (m: Material): Surface | undefined => notes.get(m)?.surface;

/** 幫材質加上這幾種著色（可以疊；之前加過的留著） */
export function addTricks(m: Material, add: Tricks, physical = ''): void {
  const note = noteOf(m);
  if (physical) note.physical = physical;
  const now: Tricks = { ...note.tricks, ...add };
  note.tricks = now;
  note.before ??= m.onBeforeCompile;
  note.key ??= m.customProgramCacheKey;
  const { before, key } = note;
  m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms, r) => {
    before.call(m, s, r);
    if (now.dual) {
      s.vertexShader = swap(
        s.vertexShader,
        '#include <skinning_pars_vertex>',
        `#include <skinning_pars_vertex>\n${DUAL}`,
      );
      s.vertexShader = swap(
        s.vertexShader,
        '#include <skinbase_vertex>',
        '#ifdef USE_SKINNING\nmat4 dualMatrix = dualSkin();\n#endif',
      );
      s.vertexShader = swap(
        s.vertexShader,
        '#include <skinnormal_vertex>',
        '#ifdef USE_SKINNING\nobjectNormal = mat3(dualMatrix) * objectNormal;\n#endif',
      );
      s.vertexShader = swap(
        s.vertexShader,
        '#include <skinning_vertex>',
        '#ifdef USE_SKINNING\ntransformed = (dualMatrix * vec4(transformed, 1.0)).xyz;\n#endif\n#include <sway>',
      );
    }
    if (now.sway) {
      s.uniforms.swayMap = { value: now.sway };
      if (!now.dual)
        s.vertexShader = swap(
          s.vertexShader,
          '#include <skinning_vertex>',
          '#include <skinning_vertex>\n#include <sway>',
        );
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${SWAY}`)
        .replace(
          '#include <sway>',
          'transformed += inverse(mat3(modelMatrix)) * (swayBy.x * swayOf(swayAt.x) + swayBy.y * swayOf(swayAt.y) + swayBy.z * swayOf(swayAt.z) + swayBy.w * swayOf(swayAt.w));',
        );
    }
    s.vertexShader = s.vertexShader.replace('#include <sway>', '');
    if (now.soft)
      s.fragmentShader = swap(
        s.fragmentShader,
        '#include <lights_physical_pars_fragment>',
        swap(
          swap(note.physical ?? '', DOT_LINE, SOFT),
          DIFFUSE_LINE,
          'reflectedLight.directDiffuse += softEdge * directLight.color * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - F );',
        ),
      );
  };
  m.customProgramCacheKey = () =>
    `${key.call(m)}|${now.dual ? 'd' : ''}${now.soft ? 's' : ''}${now.sway ? 'w' : ''}`;
  m.needsUpdate = true;
}

/** 不晃了：把晃動的貼圖拿掉 */
export function dropSway(m: Material): void {
  const t = notes.get(m)?.tricks;
  if (!t?.sway) return;
  delete t.sway;
  addTricks(m, {});
}

/* ---------- DAZ 的材質 ---------- */

export type GetTexture = (p: Picture, color: boolean) => Promise<Texture | null>;

export function materialFor(s: Surface, dual: boolean, physical: string): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({ name: s.name });
  if (s.kind === 'glass') {
    /* 角膜、鏡片：只留反光，不蓋住後面，也不影響透明底 */
    m.color.set(0);
    m.roughness = 0.06;
    m.transparent = true;
    m.depthWrite = false;
    m.blending = CustomBlending;
    m.blendSrc = OneFactor;
    m.blendDst = OneFactor;
    m.blendSrcAlpha = ZeroFactor;
    m.blendDstAlpha = OneFactor;
    m.side = FrontSide;
  } else m.side = DoubleSide;
  noteOf(m).surface = s;
  if (dual || s.kind === 'skin') addTricks(m, { dual, soft: s.kind === 'skin' }, physical);
  return m;
}
export const isGlass = (m: Material): boolean => surfaceIn(m)?.kind === 'glass';

/** 數字與貼圖放上去；貼圖一張一張載好就換 */
export async function dressMaterial(m: MeshPhysicalMaterial, s: Surface, get: GetTexture) {
  noteOf(m).surface = s;
  if (s.kind === 'glass') return;
  setColor(m.color, s.color);
  m.roughness = s.roughness;
  m.metalness = s.metal;
  m.specularIntensity = s.metal > 0.5 ? 1 : 0.25 + 0.75 * s.shine;
  m.opacity = s.opacity;
  m.normalScale.set(s.normal, s.normal);
  m.bumpScale = s.bump * 0.01;
  if (s.glow) setColor(m.emissive, s.glow);
  else m.emissive.set(0);
  const load = async (
    slot:
      | 'map'
      | 'alphaMap'
      | 'roughnessMap'
      | 'metalnessMap'
      | 'normalMap'
      | 'bumpMap'
      | 'emissiveMap',
    p: Picture | null,
    color: boolean,
  ) => {
    const base = p && (await get(p, color));
    let t: Texture | null = null;
    if (base) {
      const plain = s.tile[0] === 1 && s.tile[1] === 1 && !s.shift[0] && !s.shift[1];
      t = plain ? base : base.clone();
      t.wrapS = RepeatWrapping;
      t.wrapT = RepeatWrapping;
      if (!plain) {
        t.repeat.set(...s.tile);
        t.offset.set(...s.shift);
      }
      t.colorSpace = color ? SRGBColorSpace : LinearSRGBColorSpace;
    }
    if (m[slot] === t) return;
    m[slot] = t;
    m.needsUpdate = true;
  };
  await Promise.all([
    load('map', s.map, true),
    load('alphaMap', s.alphaMap, false),
    load('roughnessMap', s.roughnessMap, false),
    load('metalnessMap', s.metalMap, false),
    load('normalMap', s.normalMap, false),
    load('bumpMap', s.normalMap ? null : s.bumpMap, false),
    load('emissiveMap', s.glowMap, true),
  ]);
  const cut = !!m.alphaMap;
  const see = s.opacity < 0.98;
  /* 髮片、睫毛：用鏤空的（不用排前後），薄紗這種整片半透明的才用混色 */
  m.alphaTest = cut && !see ? 0.32 : 0;
  m.alphaToCoverage = cut && !see;
  m.transparent = see;
  m.depthWrite = !see || s.opacity > 0.5;
  m.visible = s.opacity > 0.01;
  m.needsUpdate = true;
}
function setColor(c: Color, [r, g, b]: readonly [number, number, number]): void {
  c.setRGB(r, g, b, SRGBColorSpace);
}
