/**
 * 立體的上色（規格 3.7）：預覽（three.js 的 RawShaderMaterial）和玩家的 HTML（自己寫的 WebGL）用**同一份** GLSL，看起來才一樣。
 *
 * - 顏色：每一點照法線混三個方向的顏色（方塊的面只會是其中一個；圓滑的轉角是漸層），底座另一個顏色。
 * - 光固定在畫面上（跟著看的人），正對畫面的面的明暗一定是 1：在答案的角度，圖案就是選的那個顏色。
 * - 材質只是反光、邊緣光、紋理的比重不同（FINISH_SHADE）；GLB 用最接近的金屬度與粗糙度。
 */
import type { Finish, Look } from './model';

/** 圖案會放在哪些底色上（預覽的桌面除外）：解答圖的格子、深色的底（玩家的 HTML、沒有透明的影片）、開頁的縮圖 */
export const GROUND = { sheet: '#ebe6dc', dark: '#17161b', thumb: '#1d1b22' } as const;

export const VERTEX_SHADER = `precision highp float;
attribute vec3 position;
attribute vec3 normal;
attribute float plinth;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uFront;
uniform vec3 uSide;
uniform vec3 uTop;
uniform vec3 uBase;
varying vec3 vNormal;
varying vec3 vPaint;
varying vec3 vSpot;
void main() {
  vec3 n = normalize(normal);
  vec3 share = n * n;
  vPaint = mix(share.y * uFront + share.x * uSide + share.z * uTop, uBase, plinth);
  vSpot = position / 128.0;
  vNormal = (modelViewMatrix * vec4(n, 0.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const FRAGMENT_SHADER = `precision highp float;
varying vec3 vNormal;
varying vec3 vPaint;
varying vec3 vSpot;
uniform vec3 uLight;
uniform float uShade;
uniform vec4 uGloss;
uniform vec3 uGrain;
uniform float uGlow;
float speck(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float cloud(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(speck(i), speck(i + vec3(1, 0, 0)), f.x), mix(speck(i + vec3(0, 1, 0)), speck(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(speck(i + vec3(0, 0, 1)), speck(i + vec3(1, 0, 1)), f.x), mix(speck(i + vec3(0, 1, 1)), speck(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float skyline(float y) {
  float dip = (y - 0.32) * 5.0;
  return 0.3 * smoothstep(0.1, 1.0, y) - 0.6 * smoothstep(0.0, 0.9, -y) - 0.32 * exp(-dip * dip);
}
void main() {
  vec3 n = normalize(vNormal);
  float wrap = 0.5 + 0.5 * dot(n, uLight);
  float flatness = 0.5 + 0.5 * uLight.z;
  float tone = 1.0 + uShade * (wrap * wrap - flatness * flatness);
  vec3 color = vPaint;
  vec3 spot = vSpot * uGrain.z;
  if (uGrain.x > 0.0) {
    float ring = length(vec2(spot.x, spot.y * 0.45) + cloud(spot * 0.16) * 2.6);
    color *= 1.0 - uGrain.x * smoothstep(0.35, 0.95, fract(ring * 0.42 + cloud(spot * vec3(1.6, 1.6, 0.12)) * 0.35));
  }
  if (uGrain.y > 0.0)
    color *= 1.0 + uGrain.y * (cloud(spot * 0.55) * 0.6 + cloud(spot * 1.9) * 0.55 - 0.6);
  color *= mix(tone, 1.0, uGlow * 0.75);
  if (uGloss.w > 0.0) {
    vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
    float y = r.y + r.x * 0.18;
    color *= 1.0 + uGloss.w * (skyline(y) - skyline(0.0));
  }
  vec3 h = normalize(uLight + vec3(0.0, 0.0, 1.0));
  float sheen = max(0.0, pow(max(dot(n, h), 0.0), uGloss.y) - pow(h.z, uGloss.y)) * uGloss.x;
  float rim = pow(1.0 - max(n.z, 0.0), 2.5) * uGloss.z;
  color += (sheen + rim) * mix(vec3(1.0), vPaint + 0.25, 0.5);
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

/** 材質的比重 */
export interface FinishShade {
  /** 反光的強度、反光的集中、邊緣光、金屬的明暗帶 */
  gloss: [number, number, number, number];
  /** 木紋、石紋 */
  grain: [number, number];
  /** 自己發光（明暗變淡） */
  glow: number;
  /** GLB 的金屬度、粗糙度 */
  metallic: number;
  roughness: number;
}

export const FINISH_SHADE: Record<Finish, FinishShade> = {
  matte: { gloss: [0, 1, 0, 0], grain: [0, 0], glow: 0, metallic: 0, roughness: 0.95 },
  gloss: { gloss: [0.42, 26, 0.12, 0], grain: [0, 0], glow: 0, metallic: 0, roughness: 0.25 },
  metal: { gloss: [0.3, 18, 0.1, 0.6], grain: [0, 0], glow: 0, metallic: 1, roughness: 0.35 },
  stone: { gloss: [0, 1, 0, 0], grain: [0, 0.38], glow: 0, metallic: 0, roughness: 1 },
  wood: { gloss: [0.06, 10, 0, 0], grain: [0.26, 0.08], glow: 0, metallic: 0, roughness: 0.8 },
  glow: { gloss: [0, 1, 0.55, 0], grain: [0, 0], glow: 1, metallic: 0, roughness: 1 },
};

const rgb = (hex: string): [number, number, number] => [
  Number.parseInt(hex.slice(1, 3), 16) / 255,
  Number.parseInt(hex.slice(3, 5), 16) / 255,
  Number.parseInt(hex.slice(5, 7), 16) / 255,
];

/** 光盤上的位置 → 光的方向（畫面座標：右、上、朝著看的人） */
export function lightVector({ x, y }: Look['light']): [number, number, number] {
  const flat = Math.min(0.98, Math.hypot(x, y));
  const k = Math.hypot(x, y) > 0 ? flat / Math.hypot(x, y) : 0;
  return [x * k, -y * k, Math.sqrt(1 - flat * flat)];
}

/** 著色器的參數；grain 的第三個值把格子換算成固定的紋理大小（和解析度無關） */
export interface ShadeUniforms {
  uFront: number[];
  uSide: number[];
  uTop: number[];
  uBase: number[];
  uLight: number[];
  uShade: number;
  uGloss: number[];
  uGrain: number[];
  uGlow: number;
}

/** 三個方向實際用的顏色（單色時都是正面的顏色） */
export const faceColors = (look: Look): Look['colors'] =>
  look.split
    ? look.colors
    : { front: look.colors.front, side: look.colors.front, top: look.colors.front };

export function shadeUniforms(look: Look, longSide: number): ShadeUniforms {
  const f = FINISH_SHADE[look.finish];
  const c = faceColors(look);
  return {
    uFront: rgb(c.front),
    uSide: rgb(c.side),
    uTop: rgb(c.top),
    uBase: rgb(look.baseColor),
    uLight: lightVector(look.light),
    uShade: look.shade / 100,
    uGloss: [...f.gloss],
    uGrain: [...f.grain, 48 / Math.max(1, longSide)],
    uGlow: f.glow,
  };
}
