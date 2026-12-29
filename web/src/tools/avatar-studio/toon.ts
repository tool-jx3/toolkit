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
  Vector4,
} from 'three';
import { type AnimePaint, animeMaterial, lookNow } from './anime/skin';
import { bending } from './bend';
import { lineOf, type RGB, rgb, type Stuff, shadeOf } from './color';

/** 眼睛裡的亮點：圓點、星芒、水潤（很多小點） */
export const GLEAMS = ['dot', 'star', 'drops'] as const;
export type Gleam = (typeof GLEAMS)[number];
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
  /** 光圈畫成一塊一塊、邊緣像筆刷的鋸齒：頭的中心（公分）與大小 */
  halo?: readonly [x: number, y: number, z: number, k: number];
  /** 眼睛裡的亮點：看的角度變了會跟著移動 */
  gleam?: Gleam;
  /** 存成 3D 檔時用的圖：亮點畫在圖上 */
  baked?: Texture | null;
  /** 貼圖透明的地方切掉（載入的衣服、頭髮） */
  cut?: boolean;
  /** 貼圖是半透明的（紗） */
  see?: boolean;
  /** 自己發光（光環、魔法） */
  glow?: number;
  cast?: boolean;
  /** 寫實的皮膚：明暗慢慢變，交界偏紅，有一點油光；點和別的零件共用 */
  soft?: boolean;
  /** 點和別的零件共用：存檔時各自只留用得到的 */
  shared?: boolean;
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
#ifdef EYE
varying vec2 vSlant;
#endif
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
  #ifdef EYE
    /* 鏡頭在臉的哪一邊：和頭的左右、上下比 */
    mat3 turn = mat3(modelViewMatrix);
    #ifdef USE_SKINNING
      turn = turn * mat3(skinMatrix);
    #endif
    vec3 to = normalize(vV);
    vSlant = vec2(dot(to, normalize(turn[0])), dot(to, normalize(turn[1])));
  #endif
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
#ifdef HALO
uniform vec4 uHalo;
float rough(float v) { return fract(sin(v * 91.7 + 4.1) * 4375.85); }
/** 一束一束的尖角：0～1 */
float spikes(float a, float n, float seed) {
  float v = a * n;
  float i = floor(v);
  return (1.0 - abs(fract(v) * 2.0 - 1.0)) * (0.25 + 0.75 * rough(mod(i, n) + seed));
}
#endif
#ifdef EYE
varying vec2 vSlant;
float fill(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-4), 0.0, 1.0); }
float oval(vec2 p, vec2 size) { return (length(p / size) - 1.0) * min(size.x, size.y); }
/** 四角星：r 是尖端多長 */
float spark(vec2 p, float r) {
  p = abs(p) / r;
  return (sqrt(p.x) + sqrt(p.y) - 1.0) * r * 0.5;
}
/** 眼睛裡的亮點；p 的範圍是 −1～1，y 往上 */
float gleam(vec2 p, vec2 slant) {
  /* 眼睛外面是一層透明的圓頂：亮點是圓頂上的反光，往和視角相反的方向跑 */
  vec2 q = p - slant * vec2(0.34, 0.26);
  float flare = 0.5 + 0.5 * sin(slant.x * 5.2 + slant.y * 3.1 + 0.6);
  #if EYE == 0
    float c = cos(0.35), s = sin(0.35);
    vec2 a = q - vec2(-0.38, 0.4);
    float v = fill(oval(vec2(a.x * c - a.y * s, a.x * s + a.y * c), vec2(0.23, 0.29)));
    v = max(v, fill(oval(p - vec2(0.38, -0.36), vec2(0.1, 0.12))));
    return max(v, 0.6 * fill(oval(p - vec2(0.3, 0.38), vec2(0.06, 0.07))));
  #elif EYE == 1
    float v = max(fill(spark(q - vec2(-0.36, 0.36), 0.52)), fill(oval(q - vec2(-0.36, 0.36), vec2(0.15, 0.17))));
    v = max(v, fill(spark(p - vec2(0.42, -0.38), mix(0.16, 0.36, flare))));
    return max(v, 0.85 * fill(oval(p - vec2(0.12, -0.62), vec2(0.07, 0.06))));
  #else
    float v = fill(oval(q - vec2(-0.36, 0.4), vec2(0.3, 0.24)));
    v = max(v, fill(oval(q - vec2(-0.02, 0.62), vec2(0.09, 0.07))));
    v = max(v, (0.55 + 0.45 * flare) * fill(oval(p - vec2(0.46, -0.3), vec2(0.13, 0.15))));
    v = max(v, 0.9 * fill(oval(p - vec2(0.2, -0.6), vec2(0.09, 0.08))));
    return max(v, 0.7 * fill(oval(p - vec2(-0.16, -0.66), vec2(0.06, 0.05))));
  #endif
}
#endif
void main() {
  vec4 base = vec4(uColor, uAlpha);
  vec2 at = vUv2;
  #ifdef EYE
    /* 瞳孔在圓頂後面，比外圈深一點 */
    vec2 eye = vUv2 * 2.0 - 1.0;
    at -= vSlant * vec2(0.07, 0.05) * max(0.0, 1.0 - dot(eye, eye));
  #endif
  #ifdef HAS_MAP
    vec4 t = texture2D(uMap, at);
    base.rgb *= t.rgb;
    base.a *= t.a;
    #ifdef CUT
      if (base.a < 0.5) discard;
      base.a = 1.0;
    #endif
    if (base.a < 0.004) discard;
  #endif
  #ifdef EYE
    base.rgb = mix(base.rgb, vec3(1.0), gleam(eye, vSlant));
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
    #ifdef HALO
    {
      vec3 h = (vObj - uHalo.xyz) / uHalo.w;
      float turn = atan(h.x, h.z) / 6.2831853 + 0.5;
      /* 看的高度變了，光圈跟著上下滑一點 */
      vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      float high = atan(h.y, length(h.xz)) - 0.12 * dot(v, up);
      float low = 0.56 - 0.2 * spikes(turn, 34.0, 1.0) - 0.07 * spikes(turn, 83.0, 5.0);
      float top = 0.68 + 0.12 * spikes(turn, 47.0, 9.0) + 0.05 * spikes(turn, 97.0, 3.0);
      /* 不是整圈：一塊一塊斷開 */
      float gap = 0.5 + 0.5 * sin(turn * 44.0 + 1.7 * sin(turn * 25.0));
      float d = max(max(low - high, high - top), (0.22 - gap) * 0.35);
      float e = max(fwidth(d), 0.004);
      float g = clamp(0.5 - d / e, 0.0, 1.0) * (0.45 + 0.55 * k);
      c = mix(c, min(vec3(1.0), c * 1.22 + 0.17), g * min(1.0, uGloss * 1.5));
    }
    #else
    if (uGloss > 0.0) {
      vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      float ring = dot(n, normalize(up * 0.9 + v * 0.75));
      float zig = sin(vUv2.x * 62.0) * 0.02 + sin(vUv2.x * 25.0 + 1.0) * 0.018;
      float g = smoothstep(0.90, 0.955, ring + zig) * (0.35 + 0.65 * k);
      c = mix(c, min(vec3(1.0), c * 1.18 + 0.2), g * uGloss);
    }
    #endif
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
  if (p.gleam) defines.EYE = String(GLEAMS.indexOf(p.gleam));
  if (p.halo) defines.HALO = '';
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
  if (p.halo) m.uniforms.uHalo = { value: new Vector4(...p.halo) };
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
