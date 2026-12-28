/** 卡通上色：亮面、暗面兩階，邊緣一道光；描邊是把模型往外撐一點、只畫背面。 */
import {
  BackSide,
  type Color,
  DoubleSide,
  FrontSide,
  ShaderMaterial,
  type Texture,
  UniformsLib,
  UniformsUtils,
  type Vector2,
  Vector3,
} from 'three';
import { type AnimePaint, animeMaterial, lookNow } from './anime/skin';
import { bending } from './bend';
import { lineOf, type RGB, rgb, type Stuff, shadeOf } from './color';

export interface Paint {
  color: string;
  stuff: Stuff;
  map?: Texture | null;
  /** 描邊用的顏色（有貼圖時 color 是白的） */
  ink?: string;
  /** 1＝不透明 */
  alpha?: number;
  /** 不受光照（五官） */
  flat?: boolean;
  /** 兩面都看得到（衣服） */
  double?: boolean;
  /** 描邊的粗細倍數；0＝不描 */
  line?: number;
  /** 疊在別的東西表面的薄片：越大越前面 */
  order?: number;
  /** 頭髮的光圈（0～1） */
  gloss?: number;
  /** 貼圖透明的地方切掉（載入的衣服、頭髮） */
  cut?: boolean;
  /** 貼圖是半透明的（紗） */
  see?: boolean;
  /** 自己發光（光環、魔法） */
  glow?: number;
  cast?: boolean;
  /** 寫實的皮膚：明暗慢慢變，交界偏紅，有一點油光；點和別的零件共用 */
  soft?: boolean;
  /** 影子用正反兩面一起投：緊貼在一起的地方（下巴和脖子）才不會漏光 */
  solid?: boolean;
  receive?: boolean;
  /** 載入的人體的皮膚與五官（圖已經讀好才有用） */
  anime?: AnimePaint;
}

const VERTEX = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
attribute float sway;
uniform vec4 uWind;
varying vec2 vUv2;
varying vec3 vN;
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
  transformed += WIND(position, sway, uWind);
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vN = normalize(transformedNormal);
  vV = -mvPosition.xyz;
}`;
/** 頭髮與裙擺輕輕地飄：sway 是 0（根部）～1（尾端），uWind＝強度、相位、方向 */
const WIND = /* glsl */ `
vec3 windAt(vec3 p, float s, vec4 w) {
  float a = w.y + p.x * 0.11 + p.y * 0.05 + p.z * 0.07;
  float k = s * s * w.x;
  return vec3(sin(a) * 0.8 + w.z * (0.6 + 0.4 * sin(a * 2.0 + p.y * 0.1)), abs(sin(a * 0.5)) * 0.12, cos(a * 1.0 + 1.3) * 0.45 + w.w * 0.8) * k;
}
#define WIND(p, s, w) windAt(p, s, w)
`;
const FRAGMENT = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform vec3 uColor;
uniform vec3 uShade;
uniform vec3 uSun;
uniform vec4 uTone; // 明暗交界、柔和、邊緣光、環境
uniform float uAlpha;
uniform float uGloss;
uniform float uGlow;
uniform float uGray;
#ifdef HAS_MAP
uniform sampler2D uMap;
#endif
varying vec2 vUv2;
varying vec3 vN;
varying vec3 vV;
varying vec3 vObj;
void main() {
  vec4 base = vec4(uColor, uAlpha);
  #ifdef HAS_MAP
    vec4 t = texture2D(uMap, vUv2);
    base.rgb *= t.rgb;
    base.a *= t.a;
    #ifdef CUT
      if (base.a < 0.5) discard;
      base.a = 1.0;
    #endif
    if (base.a < 0.004) discard;
  #endif
  #ifndef IS_FLAT
    vec3 n = normalize(vN);
    #ifdef DOUBLE_SIDED
      if (!gl_FrontFacing) n = -n;
    #endif
    vec3 v = normalize(vV);
    float lit = dot(n, uSun) * 0.5 + 0.5;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      #ifdef RECEIVE
        DirectionalLightShadow s = directionalLightShadows[0];
        float shadow = getShadow(directionalShadowMap[0], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[0]);
        #ifdef SOFT
          lit = min(lit, mix(uTone.x - 0.2, 1.0, smoothstep(0.0, 1.0, shadow)));
        #else
          lit = min(lit, mix(uTone.x - uTone.y * 1.2, 1.0, smoothstep(0.25, 0.75, shadow)));
        #endif
      #endif
    #endif
    #ifdef DOUBLE_SIDED
      if (!gl_FrontFacing) lit = min(lit, uTone.x - uTone.y * 1.3);
    #endif
    #ifdef SOFT
      float k = smoothstep(uTone.x - 0.3, uTone.x + 0.26, lit);
    #else
      float k = smoothstep(uTone.x - uTone.y, uTone.x + uTone.y, lit);
    #endif
    vec3 dark = base.rgb * uShade;
    #ifdef HAIR
      /* 暗面也分兩階：一縷中間亮、兩邊暗，背光的時候才看得出一縷一縷 */
      float ridge = dot(n, v) + sin(vUv2.x * 47.0) * 0.035;
      dark *= mix(vec3(0.84, 0.82, 0.88), vec3(1.13, 1.1, 1.06), smoothstep(0.62, 0.7, ridge));
      base.rgb *= mix(0.93, 1.0, smoothstep(0.4, 0.5, ridge));
    #endif
    vec3 c = mix(dark, base.rgb, max(k, uGlow));
    #ifdef SOFT
      /* 光透過皮膚：明暗交界的地方紅一點 */
      c *= mix(vec3(1.0), vec3(1.07, 0.95, 0.92), 4.0 * k * (1.0 - k));
      vec3 h = normalize(uSun + v);
      c += vec3(0.1, 0.095, 0.09) * pow(max(0.0, dot(n, h)), 22.0) * k;
    #endif
    if (uGloss > 0.0) {
      vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      float ring = dot(n, normalize(up * 0.9 + v * 0.75));
      float zig = sin(vUv2.x * 62.0) * 0.02 + sin(vUv2.x * 25.0 + 1.0) * 0.018;
      float g = smoothstep(0.90, 0.955, ring + zig) * (0.35 + 0.65 * k);
      c = mix(c, min(vec3(1.0), c * 1.18 + 0.2), g * uGloss);
    }
    float rim = pow(1.0 - max(0.0, dot(n, v)), 3.2) * smoothstep(-0.1, 0.6, dot(n, uSun));
    c += rim * uTone.z * (0.4 + 0.6 * k);
    base.rgb = c;
  #endif
  base.rgb = mix(base.rgb, vec3(dot(base.rgb, vec3(0.299, 0.587, 0.114))), uGray);
  gl_FragColor = vec4(clamp(base.rgb, 0.0, 1.0), base.a);
}`;
const LINE_VERTEX = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute float sway;
varying vec2 vUv2;
uniform vec4 uWind;
uniform vec4 uLine; // 粗細（公分）、最細、最粗（畫面高度的千分之幾）、畫面高度
uniform vec2 uView;
void main() {
  vUv2 = uv;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  transformed += WIND(position, sway, uWind);
  vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
  vec4 p = projectionMatrix * mv;
  vec3 n = normalize(normalMatrix * objectNormal);
  vec2 d = vec2(n.x * projectionMatrix[0][0], n.y * projectionMatrix[1][1]);
  float px = projectionMatrix[1][1] / max(p.w, 0.001) * uLine.x * 500.0; // 千分之幾
  px = clamp(px, uLine.y, uLine.z);
  vec2 dir = normalize(vec2(n.x, n.y) + 1e-5);
  p.xy += dir * vec2(uView.y / uView.x, 1.0) * px * 0.002 * p.w * min(1.0, length(n.xy) * 1.6);
  p.z += 0.00004 * p.w;
  gl_Position = p;
}`;
const LINE_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uGray;
varying vec2 vUv2;
#ifdef CUT
uniform sampler2D uMap;
#endif
void main() {
  #ifdef CUT
    if (texture2D(uMap, vUv2).a < 0.5) discard;
  #endif
  gl_FragColor = vec4(mix(uColor, vec3(dot(uColor, vec3(0.299, 0.587, 0.114))), uGray), 1.0);
}`;

/** 整個畫面共用的設定：改一次全部的材質都跟著變 */
export interface ToonShared {
  uSun: { value: Vector3 };
  uTone: { value: { x: number; y: number; z: number; w: number } };
  uWind: { value: { x: number; y: number; z: number; w: number } };
  uLine: { value: { x: number; y: number; z: number; w: number } };
  uView: { value: Vector2 };
  uGray: { value: number };
}
const mul = (a: RGB, b: RGB) => a.map((v, i) => v * (b[i] as number)) as RGB;
/** 暗面的顏色；寫實的皮膚不要那麼橘 */
export const darkOf = (p: Paint): RGB =>
  p.soft ? mul(rgb(p.color), [0.8, 0.68, 0.65]) : shadeOf(p.color, p.stuff);
const v3 = (c: RGB) => new Vector3(...c);
export function toonMaterial(p: Paint, shared: ToonShared): ShaderMaterial {
  const look = p.anime && lookNow();
  if (p.anime && look) {
    const m = animeMaterial(p.anime, look, shared);
    if (p.solid) m.shadowSide = DoubleSide;
    return m;
  }
  const base = rgb(p.color);
  const dark = darkOf(p);
  const shade = base.map((v, i) => (v > 0.004 ? (dark[i] as number) / v : 1)) as RGB;
  const alpha = p.alpha ?? 1;
  const clear = alpha < 1 || !!p.see || !!p.map?.userData.clear;
  const defines: Record<string, string> = {};
  if (p.map) defines.HAS_MAP = '';
  if (p.cut) defines.CUT = '';
  if (p.flat) defines.IS_FLAT = '';
  if (p.soft) defines.SOFT = '';
  if (p.double) defines.DOUBLE_SIDED = '';
  if (p.stuff === 'hair') defines.HAIR = '';
  if (p.receive !== false && !p.flat) defines.RECEIVE = '';
  const m = new ShaderMaterial({
    vertexShader: WIND + bending(VERTEX),
    fragmentShader: FRAGMENT,
    defines,
    lights: true,
    transparent: clear,
    depthWrite: !clear,
    side: p.double ? DoubleSide : FrontSide,
    uniforms: UniformsUtils.merge([
      UniformsLib.lights,
      {
        uColor: { value: v3(base) },
        uShade: { value: v3(shade) },
        uAlpha: { value: alpha },
        uGloss: { value: p.gloss ?? 0 },
        uGlow: { value: p.glow ?? 0 },
      },
    ]),
  });
  if (p.solid) m.shadowSide = DoubleSide;
  Object.assign(m.uniforms, shared);
  if (p.map) m.uniforms.uMap = { value: p.map };
  /* 影子也照貼圖切 */
  if (p.map && p.cut) Object.assign(m, { map: p.map, alphaTest: 0.5 });
  if (p.order) {
    m.polygonOffset = true;
    m.polygonOffsetFactor = -p.order;
    m.polygonOffsetUnits = -p.order * 4;
  }
  return m;
}
export function lineMaterial(p: Paint, shared: ToonShared): ShaderMaterial {
  const m = new ShaderMaterial({
    vertexShader: WIND + bending(LINE_VERTEX),
    fragmentShader: LINE_FRAGMENT,
    side: BackSide,
    defines: p.map && p.cut ? { CUT: '' } : {},
    uniforms: { uColor: { value: v3(lineOf(p.ink ?? p.color, p.stuff)) } },
  });
  Object.assign(m.uniforms, shared);
  if (p.map && p.cut) m.uniforms.uMap = { value: p.map };
  return m;
}
export type { Color };
