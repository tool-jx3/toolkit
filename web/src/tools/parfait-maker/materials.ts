/**
 * 材質（自己寫的部分）：
 * - food()：不透光的食物。MeshPhysicalMaterial 加上表面的細紋、旁邊東西的遮蔽（用疊放的球算）、柔柔的透光、灑粉。
 * - liquid()：果凍、果醬、氣泡飲、星空。先把不透光的東西畫到一張圖（有深度），再沿著視線算光在裡面走多遠、被吸掉多少。
 * - glass()：杯壁與杯腳。反射攝影棚，邊緣比較深；輸出的透明度照看得到多少玻璃。
 */
import {
  type BufferGeometry,
  Color,
  type CubeTexture,
  DoubleSide,
  FrontSide,
  type IUniform,
  MeshPhysicalMaterial,
  ShaderMaterial,
  type Side,
  type Texture,
  Vector2,
  Vector4,
} from 'three';
import type { Mat } from './mold';

/** 遮蔽最多算幾顆球 */
export const BALLS = 44;
export interface Shared {
  uBalls: IUniform<Vector4[]>;
  uOwners: IUniform<number[]>;
  uCount: IUniform<number>;
  uDust: IUniform<number>;
  uDustColor: IUniform<Color>;
  uGlow: IUniform<Color>;
}
export const shared = (): Shared => ({
  uBalls: { value: Array.from({ length: BALLS }, () => new Vector4()) },
  uOwners: { value: new Array<number>(BALLS).fill(-9) },
  uCount: { value: 0 },
  uDust: { value: 0 },
  uDustColor: { value: new Color('#ffffff') },
  uGlow: { value: new Color('#ffffff') },
});

const NOISE = /* glsl */ `
float pHash(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float pNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(pHash(i), pHash(i+vec3(1,0,0)), f.x), mix(pHash(i+vec3(0,1,0)), pHash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(pHash(i+vec3(0,0,1)), pHash(i+vec3(1,0,1)), f.x), mix(pHash(i+vec3(0,1,1)), pHash(i+vec3(1,1,1)), f.x), f.y), f.z); }
`;

interface Feel {
  rough: number;
  coat?: number;
  coatRough?: number;
  metal?: number;
  /** 細紋：多密、多深 */
  grain: number;
  bump: number;
  /** 光透進去再散出來 */
  soft: number;
  side?: Side;
  env?: number;
}
const FEEL: Record<Exclude<Mat, 'glow'>, Feel> = {
  cream: { rough: 0.52, coat: 0.12, coatRough: 0.4, grain: 7, bump: 0.05, soft: 0.3 },
  ice: { rough: 0.6, coat: 0.22, coatRough: 0.42, grain: 11, bump: 0.2, soft: 0.22 },
  baked: { rough: 0.84, grain: 10, bump: 0.2, soft: 0.08 },
  choco: {
    rough: 0.36,
    coat: 0.45,
    coatRough: 0.28,
    grain: 3,
    bump: 0.03,
    soft: 0.03,
    side: DoubleSide,
  },
  fruit: { rough: 0.4, coat: 0.7, coatRough: 0.2, grain: 9, bump: 0.05, soft: 0.2 },
  candy: { rough: 0.2, coat: 1, coatRough: 0.06, grain: 5, bump: 0.02, soft: 0.5 },
  metal: { rough: 0.27, metal: 1, grain: 6, bump: 0.05, soft: 0, side: DoubleSide },
  petal: { rough: 0.62, grain: 8, bump: 0.05, soft: 0.4, side: DoubleSide },
  plain: { rough: 0.5, grain: 5, bump: 0.02, soft: 0.12 },
};

export function food(mat: Mat, self: number, common: Shared, map?: Texture): MeshPhysicalMaterial {
  const glow = mat === 'glow';
  const f = glow ? FEEL.plain : FEEL[mat];
  const m = new MeshPhysicalMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: f.rough,
    metalness: f.metal ?? 0,
    clearcoat: f.coat ?? 0,
    clearcoatRoughness: f.coatRough ?? 0,
    side: f.side ?? FrontSide,
    envMapIntensity: f.env ?? 1,
  });
  if (map) {
    m.map = map;
    m.alphaTest = 0.35;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
  }
  const own = {
    uSelf: { value: self },
    uGrain: { value: f.grain },
    uBump: { value: f.bump },
    uSoft: { value: glow ? 3.2 : f.soft },
    uDusty: { value: mat === 'metal' || glow ? 0 : 1 },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, common, own);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
uniform vec4 uBalls[${BALLS}]; uniform float uOwners[${BALLS}]; uniform float uCount; uniform float uSelf;
varying vec3 vLocal; varying vec3 vPlace; varying float vShade;`,
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `#include <project_vertex>
vLocal = position;
vPlace = (modelMatrix * vec4(transformed, 1.)).xyz;
vec3 faceUp = normalize(mat3(modelMatrix) * objectNormal);
float dark = 0.;
for (int i = 0; i < ${BALLS}; i++) {
  if (float(i) >= uCount) break;
  if (abs(uOwners[i] - uSelf) < .5) continue;
  vec3 d = uBalls[i].xyz - vPlace; float l = max(length(d), 1e-3); float q = uBalls[i].w / max(l, uBalls[i].w * .92);
  dark += max(0., dot(faceUp, d / l) * .85 + .15) * q * q;
}
vShade = exp(-dark * 1.15);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
uniform float uGrain, uBump, uSoft, uDust, uDusty; uniform vec3 uDustColor, uGlow;
varying vec3 vLocal; varying vec3 vPlace; varying float vShade; ${NOISE}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `#include <normal_fragment_maps>
{
  vec3 q = vLocal * uGrain; float e = .12;
  float n0 = pNoise(q) + .5 * pNoise(q * 2.3);
  vec3 g = vec3(pNoise(q + vec3(e,0,0)) + .5 * pNoise((q + vec3(e,0,0)) * 2.3), pNoise(q + vec3(0,e,0)) + .5 * pNoise((q + vec3(0,e,0)) * 2.3), pNoise(q + vec3(0,0,e)) + .5 * pNoise((q + vec3(0,0,e)) * 2.3)) - n0;
  vec3 gv = (viewMatrix * vec4(g / e, 0.)).xyz;
  normal = normalize(normal - uBump * (gv - dot(gv, normal) * normal));
  vec3 up = inverseTransformDirection(normal, viewMatrix);
  float fall = smoothstep(.12, .85, up.y) * uDust * uDusty;
  float speck = pNoise(vPlace * 9.) * .5 + pNoise(vPlace * 26.) * .5;
  float dusty = smoothstep(1. - fall * 1.15, 1.18 - fall * 1.15, speck + fall * .35);
  diffuseColor.rgb = mix(diffuseColor.rgb, uDustColor, dusty * .92);
  roughnessFactor = mix(roughnessFactor, .95, dusty);
}`,
      )
      .replace(
        '#include <aomap_fragment>',
        /* glsl */ `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= vShade;
reflectedLight.indirectSpecular *= mix(.35, 1., vShade);
reflectedLight.directDiffuse *= mix(.6, 1., vShade);
#ifdef USE_CLEARCOAT
  clearcoatSpecularIndirect *= mix(.3, 1., vShade);
#endif`,
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
float facing = clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.);
outgoingLight += diffuseColor.rgb * uGlow * uSoft * (.3 + .5 * pow(1. - facing, 1.6)) * mix(.5, 1., vShade);
#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'parfait-food';
  return m;
}

/* ---------- 房間 ---------- */

export interface Room {
  uRoom: IUniform<CubeTexture | null>;
  uPower: IUniform<number>;
}

/* ---------- 果凍 ---------- */

export interface LiquidLook {
  color: string;
  color2: string;
  /** 上下漸層多少 */
  blend: number;
  /** 顏色多濃（每公分） */
  dense: number;
  /** 混濁 */
  cloud: number;
  bubbles: number;
  glitter: number;
}
export interface Scene2 {
  uScene: IUniform<Texture | null>;
  uDepth: IUniform<Texture | null>;
  uSize: IUniform<Vector2>;
  uNear: IUniform<number>;
  uFar: IUniform<number>;
  uTime: IUniform<number>;
  /** 倒影那一次不找裡面的東西（畫面位置對不上） */
  uBlind: IUniform<number>;
  uBehind: IUniform<Color>;
}
export function liquid(
  l: LiquidLook,
  low: number,
  high: number,
  room: Room,
  scene: Scene2,
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      ...room,
      ...scene,
      uA: { value: new Color(l.color) },
      uB: { value: new Color(l.color2) },
      uBlend: { value: l.blend },
      uDense: { value: l.dense },
      uCloud: { value: l.cloud },
      uBubbles: { value: l.bubbles },
      uGlitter: { value: l.glitter },
      uLow: { value: low },
      uHigh: { value: high },
    },
    vertexShader: /* glsl */ `
varying vec3 vP; varying vec3 vN; varying float vR;
void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vN = normalize(mat3(modelMatrix) * normal); vR = length(vP.xz);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: /* glsl */ `
uniform samplerCube uRoom; uniform float uPower; uniform sampler2D uScene, uDepth; uniform vec2 uSize; uniform float uNear, uFar, uTime, uBlind;
uniform vec3 uA, uB, uBehind; uniform float uBlend, uDense, uCloud, uBubbles, uGlitter, uLow, uHigh;
uniform mat4 projectionMatrix;
varying vec3 vP; varying vec3 vN; varying float vR;
${NOISE}
float eye(float d){ return uNear * uFar / (uFar - d * (uFar - uNear)); }
/* 這個點在看得到的東西後面多遠（公分） */
float behind(vec3 q, out vec2 uv, out float z){ vec4 s = viewMatrix * vec4(q, 1.); vec4 h = projectionMatrix * s; uv = h.xy / h.w * .5 + .5; z = eye(texture2D(uDepth, uv).r); return -s.z - z; }
/* 氣泡與亮粉：一格一顆 */
vec4 specks(vec3 p, float n, float size){
  vec3 q = p * n; vec3 c = floor(q); vec3 h = vec3(pHash(c), pHash(c + 7.1), pHash(c + 13.7));
  vec3 d = fract(q) - (.25 + h * .5); float r = size * (.4 + .6 * h.x);
  return vec4(smoothstep(r, r * .55, length(d)), h.y, h.z, length(d) / r);
}
void main(){
  vec3 V = normalize(vP - cameraPosition);
  vec3 N = normalize(vN); if (dot(N, V) > 0.) N = -N;
  vec3 D = normalize(refract(V, N, 1. / 1.22));
  /* 在圓柱裡走多遠 */
  float a = max(dot(D.xz, D.xz), 1e-4); float R = max(vR, .3);
  float b = dot(vP.xz, D.xz); float c = dot(vP.xz, vP.xz) - R * R * 1.0;
  float far = (-b + sqrt(max(b * b - a * c, 0.))) / a;
  if (D.y < -1e-3) far = min(far, (uLow - vP.y) / D.y);
  if (D.y > 1e-3) far = min(far, max(.05, (uHigh - vP.y) / D.y));
  far = max(far, R * .32);
  /* 裡面有沒有東西：沿路和深度比 */
  vec3 seen = vec3(0.); float hit = 0.; float path = far;
  const int STEPS = 26;
  if (uBlind < .5) {
    float gap = far / float(STEPS); float own = -(viewMatrix * vec4(vP, 1.)).z;
    for (int i = 0; i < STEPS; i++) {
      float t = gap * (float(i) + .6); vec2 uv; float z = 0., over = 0.;
      /* 一開始離得遠就大步走；剛好穿過去時往回修細 */
      float a0 = t - gap, a1 = t; over = behind(vP + D * a1, uv, z);
      if (over < 0. || over > .42 + gap || z < own - .1) continue;
      for (int k = 0; k < 4; k++) { float am = (a0 + a1) * .5; if (behind(vP + D * am, uv, z) > 0.) a1 = am; else a0 = am; }
      over = behind(vP + D * a1, uv, z); if (over > .3 || over < 0. || z < own - .1) continue;
      vec4 px = texture2D(uScene, uv); if (px.a > .4) { seen = px.rgb / px.a; hit = smoothstep(.4, .9, px.a); path = max(.05, a1); break; }
    }
  }
  float up = clamp((vP.y + D.y * path * .5 - uLow) / max(.01, uHigh - uLow), 0., 1.);
  vec3 tone = mix(uA, uB, smoothstep(.15, .9, up + (pNoise(vP * .8) - .5) * .35) * uBlend);
  vec3 sigma = -log(clamp(tone, .012, .985)) * uDense;
  vec3 T = exp(-sigma * path);
  vec3 out1 = normalize(refract(D, -N, 1.22) + D * .5);
  vec3 light = textureLod(uRoom, out1, 5.5).rgb;
  vec3 back = mix(uBehind, light * .8, .38) * uPower;
  vec3 col = mix(back, seen, hit) * T;
  /* 混濁：自己的顏色 */
  float haze = 1. - exp(-uCloud * path);
  col = mix(col, tone * uBehind * uPower * (.62 + .28 * N.y), haze);
  /* 邊緣聚光：下緣和遠的那一側比較亮 */
  float rim = pow(1. - max(0., dot(-V, N)), 2.);
  col += tone * uBehind * uPower * rim * .16;
  for (int k = 0; k < 4; k++) {
    float t = path * (.08 + float(k) * .22); vec3 q = vP + D * t; vec3 veil = exp(-sigma * t);
    if (uBubbles > 0.) { q.y -= uTime * 2.; vec4 s = specks(q, 3.4 + float(k) * .6, .22); if (s.y < uBubbles) col = mix(col, back * veil * (1.1 + .4 * smoothstep(.6, 1., s.w)), s.x * .55 * smoothstep(.45, 1., s.w) + s.x * .08); }
    if (uGlitter > 0.) { vec4 s = specks(q, 5.5 + float(k) * 1.7, .16); float tw = .55 + .45 * sin(6.2832 * (uTime + s.z)); if (s.y < uGlitter * .6) col += mix(vec3(1.), uB * 1.5, s.z) * s.x * tw * veil * 1.4; }
  }
  if (uGlitter > 0.) { float neb = pNoise(vP * vec3(.7, 1.1, .7) + D * 2.); col += uB * uBehind * smoothstep(.5, .9, neb) * .28 * uGlitter; }
  float F = .03 + .97 * pow(1. - max(0., dot(-V, N)), 5.);
  col += textureLod(uRoom, reflect(V, N), 1.5).rgb * F * uPower * .7;
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}

/* ---------- 玻璃 ---------- */

export interface GlassLook extends Room {
  uEdge: IUniform<Color>;
  uTint: IUniform<Color>;
  uTinted: IUniform<number>;
}
/** face：外側的正面、外側的背面（杯子的另一邊）、杯腳 */
export function glass(look: GlassLook, face: 'near' | 'far' | 'foot'): ShaderMaterial {
  const m = new ShaderMaterial({
    uniforms: {
      ...look,
      uFoot: { value: face === 'foot' ? 1 : 0 },
      uFar: { value: face === 'far' ? 1 : 0 },
    },
    transparent: true,
    depthWrite: face === 'foot',
    premultipliedAlpha: true,
    side: face === 'foot' ? FrontSide : face === 'near' ? FrontSide : 1,
    vertexShader: /* glsl */ `
varying vec3 vP; varying vec3 vN; varying float vSolid; varying float vStem;
void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vStem = smoothstep(.5, 1.2, abs(position.y)); vN = normalize(mat3(modelMatrix) * normal);
  #ifdef USE_COLOR
  vSolid = color.r;
  #else
  vSolid = 0.;
  #endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: /* glsl */ `
uniform samplerCube uRoom; uniform float uPower, uTinted, uFoot, uFar; uniform vec3 uEdge, uTint;
varying vec3 vP; varying vec3 vN; varying float vSolid; varying float vStem;
vec3 room(vec3 d, float lod){ return textureLod(uRoom, d, lod).rgb * uPower; }
void main(){
  vec3 V = normalize(vP - cameraPosition); vec3 N = normalize(vN); if (dot(N, V) > 0.) N = -N;
  float nv = clamp(dot(-V, N), 0., 1.);
  float F = .04 + .96 * pow(1. - nv, 5.);
  vec3 refl = room(reflect(V, N), 0.);
  float edge = pow(1. - nv, 2.6);
  /* 薄的杯壁：看得到的是反射，還有邊緣那一圈 */
  vec3 thin = refl * F * 1.15; float thinA = clamp(F * .8 + edge * .52, 0., .92);
  thin += uEdge * edge * .34 * uPower;
  /* 實心的杯腳：像一顆球一樣把後面的房間倒過來 */
  vec3 d1 = refract(V, N, 1. / 1.5); vec3 n2 = normalize(N - 2. * dot(N, d1) * d1);
  vec3 d2 = refract(d1, -n2, 1.5); if (dot(d2, d2) < .1) d2 = reflect(d1, -n2);
  vec3 through = room(d2, 1.2);
  float lum = dot(through, vec3(.3, .59, .11));
  vec3 thick = through * mix(.8, .62, vStem) * mix(1., .55, edge) + uEdge * edge * .4 * uPower + refl * F * 1.1; float thickA = clamp(mix(.12, .34, vStem) + abs(lum - .75) * .14 + edge * .55, 0., 1.);
  float s = max(vSolid, uFoot * .999);
  vec3 col = mix(thin, thick * thickA, s); float al = mix(thinA, thickA, s);
  /* 有顏色的玻璃 */
  float tint = uTinted * mix(.1 + edge * .5, .5, s);
  col = mix(col, col * uTint * 1.3 + uTint * uPower * .5 * tint, clamp(uTinted * 1.2, 0., 1.)); al = clamp(al + tint * .55, 0., 1.);
  if (uFar > .5) { col *= .55; al *= .5; }
  gl_FragColor = vec4(col / max(al, .001), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= al; gl_FragColor.a = al;
}`,
  });
  m.vertexColors = true;
  return m;
}

/* ---------- 桌上的影子 ---------- */

export function shade(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    uniforms: {
      uFoot: { value: 3 },
      uColor: { value: new Color('#ffffff') },
      uDark: { value: 0.5 },
      uTo: { value: new Vector2(1, 0) },
      uCaustic: { value: 0.5 },
    },
    vertexShader: `varying vec2 vQ; void main(){ vec4 p = modelMatrix * vec4(position, 1.); vQ = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
uniform float uFoot, uDark, uCaustic; uniform vec3 uColor; uniform vec2 uTo; varying vec2 vQ;
void main(){
  float r = length(vQ) / uFoot;
  float touch = exp(-pow(max(0., r - .86) * 3.4, 1.2)) * mix(.3, .62, smoothstep(.7, 1.05, r));
  float t = dot(vQ, uTo), s = dot(vQ, vec2(-uTo.y, uTo.x));
  vec2 e = vec2((t - uFoot * 1.35) / (uFoot * 1.9), s / (uFoot * (1.02 + max(0., t) * .03)));
  float thrown = exp(-pow(length(e), 3.2) * 1.25) * .42;
  float dark = 1. - (1. - touch) * (1. - thrown);
  /* 光穿過果凍，在影子裡留下顏色 */
  vec2 g = vec2((t - uFoot * 1.55) / (uFoot * 1.35), s / (uFoot * .62));
  float warm = exp(-dot(g, g) * 1.4) * uCaustic;
  float al = dark * uDark; vec3 col = mix(vec3(.10, .085, .09), uColor, clamp(warm * 1.5 + .12, 0., .92));
  al = clamp(al + warm * .22, 0., 1.);
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= al; gl_FragColor.a = al;
}`,
  });
}
export type Geo = BufferGeometry;
