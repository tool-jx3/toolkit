/**
 * 載入的人體怎麼上色：皮膚的兩階影子、交界的一圈紅、鼻頭的光。
 * 算式改寫自 anime-body 的 view.js（Apache-2.0），改成跟著這個工具的光、影子與色調。
 */

import {
  DoubleSide,
  FrontSide,
  LinearMipmapLinearFilter,
  ShaderMaterial,
  Texture,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three';
import { bending } from '../bend';
import { rgb } from '../color';
import type { ToonShared } from '../toon';
import type { PictureName } from './grow';
import { Tables } from './table';

export type SkinPart = 'body' | 'head' | 'mouth' | 'eye';
/** 皮膚的上色方式；圖從 lookNow() 拿 */
export interface AnimePaint {
  part: SkinPart;
  /** 皮膚換成這個顏色（空的＝模型原本的） */
  tint: string;
  /** 五官換成這兩個顏色：上、下（空的＝模型原本的） */
  dye: readonly [string, string] | null;
  /** 換顏色時多亮的地方當成選的那個顏色 */
  level?: number;
}
export interface AnimeLook {
  textures: Record<PictureName, Texture>;
  /** 影子、交界、第二層影子、亮點的顏色 */
  colours: [Vector3, Vector3, Vector3, Vector3];
  numbers: Float32Array;
}
let current: AnimeLook | null = null;
export const lookNow = (): AnimeLook | null => current;

/** 每張圖縮到多大就夠用 */
const SIZE: Record<PictureName, number> = {
  colour_body: 1024,
  colour_head: 2048,
  colour_parts: 1024,
  normal_body_70k: 2048,
  normal_head_70k: 1024,
  normal_parts_70k: 1024,
  light: 1024,
  matcap: 256,
};
const NAMES = Object.keys(SIZE) as PictureName[];
/** 模型檔 → 畫面要的圖；null＝拿掉 */
export async function setLook(bytes: Uint8Array | null): Promise<void> {
  const old = current;
  current = null;
  if (old) for (const t of Object.values(old.textures)) t.dispose();
  if (!bytes) return;
  const tables = new Tables(bytes, true);
  const list = await Promise.all(
    NAMES.map(async (name) => {
      const image = await createImageBitmap(
        new Blob([tables.u8(name) as Uint8Array<ArrayBuffer>], { type: 'image/png' }),
        {
          imageOrientation: 'flipY',
          premultiplyAlpha: 'none',
          colorSpaceConversion: 'none',
          resizeWidth: SIZE[name],
          resizeHeight: SIZE[name],
          resizeQuality: 'high',
        },
      );
      const t = new Texture(image);
      t.flipY = false;
      t.generateMipmaps = true;
      t.minFilter = LinearMipmapLinearFilter;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return [name, t] as const;
    }),
  );
  const c = tables.f32('skin_colour', 3);
  current = {
    textures: Object.fromEntries(list) as AnimeLook['textures'],
    colours: [0, 1, 2, 3].map(
      (i) => new Vector3(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]),
    ) as AnimeLook['colours'],
    numbers: tables.f32('skin_number'),
  };
}

/** 模型原本的皮膚在亮面大約是這個顏色；換膚色用選的顏色除以它 */
export const OWN_SKIN = '#fdeee6';
export const tintOf = (hex: string): Vector3 => {
  if (!hex) return new Vector3(1, 1, 1);
  const [a, b] = [rgb(hex), rgb(OWN_SKIN)];
  return new Vector3(...a.map((v, i) => Math.min(1.05, v / (b[i] as number))));
};

const VERTEX = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
attribute vec4 tan4;
attribute vec4 shade4;
varying vec2 vUv2;
varying vec3 vN;
varying vec4 vT;
varying vec4 vS;
varying vec3 vV;
varying vec3 vObj;
void main() {
  vUv2 = uv;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  vObj = transformed;
  #include <skinning_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  mat3 turn = normalMatrix * mat3(skinMatrix);
  vN = transformedNormal;
  vT = vec4(turn * tan4.xyz, tan4.w);
  vS = vec4(turn * shade4.xyz, shade4.w);
  vV = -mvPosition.xyz;
}`;
const FRAGMENT = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform sampler2D uColour, uBumps, uShine, uMatcap;
uniform vec3 uSun, uTint, uTop, uLow;
uniform vec3 uShadow, uBand, uShadow2, uGlossy;
uniform vec4 uTone;
uniform vec4 uEdge; // 兩層影子的位置與柔和
uniform float uRange, uGray, uLevel, uNeck;
varying vec2 vUv2;
varying vec3 vN;
varying vec4 vT;
varying vec4 vS;
varying vec3 vV;
varying vec3 vObj;
vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 srgb(vec3 c) { return mix(12.92 * c, 1.055 * pow(max(c, vec3(1e-9)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float ramp(float v, vec2 e, float more) {
  float lo = max(e.x - e.y * 0.5 - more, 0.0);
  float hi = min(e.x + e.y * 0.5, 1.0);
  return clamp((v - lo) / max(hi - lo, 1e-4), 0.0, 1.0);
}
void main() {
  vec3 raw = texture2D(uColour, vUv2).rgb;
  vec3 outColour;
  #ifdef EYE
    outColour = raw;
    #ifdef DYE
      /* 照原本的明暗換顏色：上面深、下面淺，亮的地方往白色 */
      float bright = max(raw.r, max(raw.g, raw.b));
      vec3 want = mix(uLow, uTop, smoothstep(-0.7, 0.5, vS.x));
      float k = bright / uLevel;
      outColour = k < 1.0 ? want * k : mix(want, vec3(1.0), min(1.0, (k - 1.0) * uLevel / (1.0 - uLevel + 0.001)));
    #endif
  #else
    vec3 c = linear(raw);
    vec3 n = normalize(vN);
    vec3 t = normalize(vT.xyz - n * dot(n, vT.xyz));
    vec3 b = texture2D(uBumps, vUv2).xyz * 2.0 - 1.0;
    n = normalize(t * b.x + cross(n, t) * vT.w * b.y + n * b.z);
    /* 臉上的影子照比較平滑的方向算，才不會東一塊西一塊 */
    float l = clamp(dot(normalize(mix(n, normalize(vS.xyz), vS.w)), uSun) * 0.5 + 0.5, 0.0, 1.0);
    vec2 edge = vec2(uEdge.x + uTone.x - 0.5, uEdge.y * max(0.2, uTone.y / 0.036));
    vec2 edge2 = vec2(uEdge.z + uTone.x - 0.5, uEdge.w * max(0.2, uTone.y / 0.036));
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow s = directionalLightShadows[0];
      float shadow = getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]);
      /* 臉上不接影子；從脖子往下慢慢變成有 */
      float more = 1.0 - smoothstep(uNeck, uNeck + 3.5, vObj.y);
      l = min(l, mix(1.0, mix(edge.x - edge.y, 1.0, smoothstep(0.25, 0.75, shadow)), more));
    #endif
    float first = ramp(l, edge, 0.0);
    float second = ramp(l, edge2, 0.0);
    float rim = ramp(l, edge, uRange);
    vec3 dark = c * linear(uShadow);
    dark = min(mix(c * linear(uShadow2), dark, second), c);
    dark += (c - dark) * rim * linear(uBand);
    vec3 skin = mix(dark, c, first);
    vec3 v = normalize(vV);
    vec3 up = normalize(vec3(0.0, 1.0, 0.0) - v * v.y);
    vec3 right = cross(up, v);
    skin = srgb(skin * linear(texture2D(uMatcap, vec2(dot(n, right), dot(n, up)) * 0.5 + 0.5).rgb));
    #ifdef HEAD
      skin = mix(skin, uGlossy, texture2D(uShine, vUv2).r * first);
    #endif
    #ifdef MOUTH
      outColour = skin;
    #else
      /* 畫上去的內衣不跟著膚色變 */
      float cloth = 0.0;
      #ifndef HEAD
        cloth = 1.0 - smoothstep(0.86, 0.95, raw.r);
      #endif
      outColour = skin * mix(uTint, vec3(1.0), cloth);
    #endif
    float glow = pow(1.0 - max(0.0, dot(n, v)), 3.2) * smoothstep(-0.1, 0.6, dot(n, uSun));
    outColour += glow * uTone.z * 0.5;
  #endif
  outColour = mix(outColour, vec3(dot(outColour, vec3(0.299, 0.587, 0.114))), uGray);
  gl_FragColor = vec4(clamp(outColour, 0.0, 1.0), 1.0);
}`;

const PICTURE = {
  body: ['colour_body', 'normal_body_70k'],
  head: ['colour_head', 'normal_head_70k'],
  mouth: ['colour_head', 'normal_head_70k'],
  eye: ['colour_parts', 'normal_parts_70k'],
} as const satisfies Record<SkinPart, readonly [PictureName, PictureName]>;
/** 影子從脖子的哪裡開始變淡（做衣服的姿勢、公分） */
const NECK = 145;
export function animeMaterial(p: AnimePaint, look: AnimeLook, shared: ToonShared): ShaderMaterial {
  const defines: Record<string, string> = {};
  if (p.part === 'eye') defines.EYE = '';
  if (p.part === 'mouth') defines.MOUTH = '';
  if (p.part === 'head' || p.part === 'mouth') defines.HEAD = '';
  if (p.dye) defines.DYE = '';
  const [colour, bumps] = PICTURE[p.part];
  const [border, blur, range, border2, blur2] = look.numbers as unknown as number[];
  const v = (hex: string) => new Vector3(...rgb(hex));
  const m = new ShaderMaterial({
    vertexShader: bending(VERTEX),
    fragmentShader: FRAGMENT,
    defines,
    lights: true,
    side: p.part === 'eye' ? DoubleSide : FrontSide,
    uniforms: UniformsUtils.merge([
      UniformsLib.lights,
      {
        uTint: { value: tintOf(p.tint) },
        uTop: { value: v(p.dye?.[0] ?? '#ffffff') },
        uLow: { value: v(p.dye?.[1] ?? '#ffffff') },
        uLevel: { value: p.level ?? 0.5 },
        uShadow: { value: look.colours[0] },
        uBand: { value: look.colours[1] },
        uShadow2: { value: look.colours[2] },
        uGlossy: { value: look.colours[3] },
        uEdge: { value: { x: border, y: blur, z: border2, w: blur2 } },
        uRange: { value: range },
        uNeck: { value: NECK },
      },
    ]),
  });
  Object.assign(m.uniforms, shared, {
    uColour: { value: look.textures[colour] },
    uBumps: { value: look.textures[bumps] },
    uShine: { value: look.textures.light },
    uMatcap: { value: look.textures.matcap },
  });
  return m;
}
