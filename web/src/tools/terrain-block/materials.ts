/** 地面、切面、水面、東西、落下物的材質（規格 3.5）：在 three.js 的標準材質上加一段著色，光影與陰影沿用它的。 */
import {
  Color,
  DoubleSide,
  type IUniform,
  MeshStandardMaterial,
  ShaderMaterial,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import type { Fall, Liquid } from './model';

const NOISE = /* glsl */ `
vec2 tbHash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453);
}
float tbNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(dot(tbHash(i), f), dot(tbHash(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
    mix(dot(tbHash(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(tbHash(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
    u.y
  );
}
`;

type Shader = WebGLProgramParametersWithUniforms;
const after = (code: string, chunk: string, add: string) =>
  code.replace(`#include <${chunk}>`, `#include <${chunk}>\n${add}`);

/** 地面與切面 */
export function landMaterial(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
  m.onBeforeCompile = (s: Shader) => {
    s.vertexShader = after(
      s.vertexShader.replace(
        '#include <common>',
        '#include <common>\nattribute vec3 info;\nvarying vec3 vInfo;\nvarying vec3 vSpot;',
      ),
      'begin_vertex',
      'vInfo = info;\nvSpot = position;',
    );
    s.fragmentShader = after(
      s.fragmentShader.replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vInfo;\nvarying vec3 vSpot;\n${NOISE}`,
      ),
      'color_fragment',
      /* glsl */ `
      float kind = floor(vInfo.x + 0.5);
      float grain = tbNoise(vSpot.xz * 420.0 + vSpot.y * 3.1) + tbNoise(vSpot.xz * 160.0) * 0.6;
      if (kind < 0.5) {
        /* 平面：靠近上一層的牆腳暗一點，像疊起來的紙 */
        diffuseColor.rgb *= mix(0.7, 1.0, smoothstep(0.0, 0.0065, vInfo.y));
        diffuseColor.rgb *= vInfo.z * (1.0 + grain * 0.11);
      } else if (kind < 1.5) {
        diffuseColor.rgb *= mix(0.66, 1.12, smoothstep(0.0, 1.0, vInfo.y)) * mix(1.0, vInfo.z, 0.6);
        diffuseColor.rgb *= 1.0 + tbNoise(vec2((vSpot.x + vSpot.z) * 300.0, vSpot.y * 9.0)) * 0.14;
      } else if (kind < 2.5) {
        float f = fract(vInfo.y);
        float width = fwidth(vInfo.y);
        float line = smoothstep(0.0, 0.16 + width, f) * (1.0 - smoothstep(0.9 - width, 1.0, f) * 0.35);
        diffuseColor.rgb *= mix(1.0, mix(0.62, 1.06, line), clamp(1.0 - width * 1.4, 0.0, 1.0));
        diffuseColor.rgb *= 1.0 + tbNoise(vec2((vSpot.x + vSpot.z) * 200.0, floor(vInfo.y) * 7.3)) * 0.16;
        /* 幾層合起來一條粗的：層很細、看不出線時，切面還是有層次 */
        float bed = vInfo.y / 3.7 + tbNoise(vec2((vSpot.x - vSpot.z) * 3.0, 4.0)) * 0.5;
        diffuseColor.rgb *= 1.0 + tbNoise(vec2(floor(bed) * 5.17 + 0.37, 0.61)) * 0.55;
        diffuseColor.rgb *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.18, fract(bed)));
      } else {
        diffuseColor.rgb *= 1.0 + tbNoise(vSpot.xz * 40.0 + vSpot.y) * 0.4;
      }`,
    );
  };
  return m;
}

export interface WaterUniforms {
  uTime: IUniform<number>;
  uDeep: IUniform<Color>;
  uShallow: IUniform<Color>;
  uFoamColor: IUniform<Color>;
  uFoam: IUniform<number>;
  /** 0 水、1 冰、2 岩漿、3 毒沼 */
  uKind: IUniform<number>;
}
const KIND: Record<Exclude<Liquid, 'none'>, number> = { water: 0, ice: 1, lava: 2, swamp: 3 };

export function waterMaterial(): { material: MeshStandardMaterial; uniforms: WaterUniforms } {
  const uniforms: WaterUniforms = {
    uTime: { value: 0 },
    uDeep: { value: new Color() },
    uShallow: { value: new Color() },
    uFoamColor: { value: new Color() },
    uFoam: { value: 0.6 },
    uKind: { value: 0 },
  };
  const material = new MeshStandardMaterial({
    roughness: 0.34,
    metalness: 0,
    transparent: true,
  });
  material.onBeforeCompile = (s: Shader) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = after(
      s.vertexShader.replace(
        '#include <common>',
        '#include <common>\nattribute vec3 shore;\nvarying vec3 vShore;\nvarying vec3 vSpot;\nvarying float vUp;',
      ),
      'begin_vertex',
      'vShore = shore;\nvSpot = position;\nvUp = normal.y;',
    );
    s.fragmentShader = after(
      s.fragmentShader.replace(
        '#include <common>',
        /* glsl */ `#include <common>
varying vec3 vShore;
varying vec3 vSpot;
varying float vUp;
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uFoamColor;
uniform float uFoam;
uniform float uKind;
${NOISE}
/* 繞一圈回到原點：動畫的頭尾接得起來 */
vec2 tbDrift(float r, float turns, float shift) {
  float a = (uTime * turns + shift) * 6.2831853;
  return vec2(cos(a), sin(a)) * r;
}
float tbSwell(vec2 p) {
  return tbNoise(p * 9.0 + tbDrift(0.55, 1.0, 0.0)) * 0.6 + tbNoise(p * 23.0 + tbDrift(0.7, -1.0, 0.3)) * 0.4;
}
float tbVeins(vec2 p) {
  vec2 w = vec2(tbNoise(p * 7.0 + tbDrift(0.5, 1.0, 0.1)), tbNoise(p * 7.0 + 19.0 + tbDrift(0.5, -1.0, 0.6)));
  float n = tbNoise(p * 15.0 + w * 1.7 + tbDrift(0.35, 1.0, 0.45));
  return pow(max(0.0, 1.0 - abs(n) * 6.5), 3.0) * smoothstep(-0.2, 0.35, tbNoise(p * 5.0 + 7.0));
}
float tbGlow = 0.0;`,
      ),
      'color_fragment',
      /* glsl */ `
      {
        float depth = vShore.x;
        float far = vShore.y;
        bool top = vUp > 0.5;
        vec2 p = vSpot.xz;
        vec3 c = mix(uShallow, uDeep, smoothstep(0.0, 0.2, depth));
        float alpha = mix(0.72, 0.95, smoothstep(0.0, 0.12, depth));
        float swell = tbSwell(p);
        if (uKind < 0.5 || uKind > 2.5) {
          float strength = uKind > 2.5 ? 0.35 : 1.0;
          c *= 1.0 + swell * 0.32;
          if (top) {
            float ragged = tbNoise(p * 60.0 + tbDrift(0.4, 1.0, 0.2)) * 0.5 + tbNoise(p * 24.0) * 0.6;
            float edge = 1.0 - smoothstep(0.0025, 0.0085, far + ragged * 0.005);
            float ring = sin((far * 190.0 - uTime * 6.2831853) + ragged * 3.0);
            float rings = smoothstep(0.72, 0.98, ring) * (1.0 - smoothstep(0.012, 0.05, far)) * 0.7;
            float veins = tbVeins(p) * 0.3;
            float foam = clamp(edge + rings * step(0.006, far) + veins, 0.0, 1.0) * uFoam * strength;
            c = mix(c, uFoamColor, foam);
            alpha = max(alpha, foam);
          } else {
            c = mix(uShallow, uDeep, smoothstep(-0.02, 0.16, depth)) * (0.86 + 0.14 * sin(vSpot.y * 6.2831853));
            alpha = 0.94;
            float lip = 1.0 - smoothstep(0.0, 0.012, depth - 0.0);
            c = mix(c, uFoamColor, lip * 0.35 * uFoam);
          }
          /* 毒沼自己有一點光 */
          if (uKind > 2.5) tbGlow = 0.22 + max(0.0, swell) * 0.7;
        } else if (uKind < 1.5) {
          float crack = pow(max(0.0, 1.0 - abs(tbNoise(p * 11.0 + tbNoise(p * 26.0) * 0.5)) * 11.0), 2.0);
          crack += pow(max(0.0, 1.0 - abs(tbNoise(p * 27.0 + 5.0)) * 14.0), 2.0) * 0.5;
          c = mix(uShallow, uDeep, smoothstep(0.0, 0.3, depth) * 0.6);
          c = mix(c, uFoamColor, clamp(crack * 0.65 * uFoam + (1.0 - smoothstep(0.0, 0.02, far)) * 0.5, 0.0, 1.0));
          c *= 1.0 + tbNoise(p * 48.0) * 0.12;
          alpha = 0.96;
        } else {
          float crust = tbNoise(p * 6.5 + swell) * 0.7 + tbNoise(p * 17.0 + tbDrift(0.3, 1.0, 0.0)) * 0.4;
          float hot = pow(max(0.0, 1.0 - abs(crust) * 4.2), 2.0);
          hot = max(hot, 1.0 - smoothstep(0.0, 0.016, far));
          c = mix(uDeep, uShallow, hot);
          c = mix(c, uFoamColor, pow(hot, 4.0) * 0.6);
          if (!top) c = mix(uShallow, uDeep, smoothstep(0.0, 0.12, depth));
          tbGlow = 0.35 + hot * 0.9;
          alpha = 1.0;
        }
        diffuseColor = vec4(c, alpha);
      }`,
    );
    s.fragmentShader = after(
      s.fragmentShader,
      'normal_fragment_maps',
      /* glsl */ `
      if (vUp > 0.5 && uKind != 1.0) {
        float e = 0.004;
        float h0 = tbSwell(vSpot.xz * 3.0);
        vec3 bump = vec3(h0 - tbSwell((vSpot.xz + vec2(e, 0.0)) * 3.0), 0.0, h0 - tbSwell((vSpot.xz + vec2(0.0, e)) * 3.0));
        normal = normalize(normal + (viewMatrix * vec4(bump * (uKind > 1.5 && uKind < 2.5 ? 0.3 : 0.42), 0.0)).xyz);
      }`,
    );
    s.fragmentShader = after(
      s.fragmentShader,
      'emissivemap_fragment',
      'totalEmissiveRadiance += diffuseColor.rgb * tbGlow;',
    );
  };
  return { material, uniforms };
}

export function setWater(u: WaterUniforms, liquid: Liquid, color: string, foam: number): void {
  if (liquid === 'none') return;
  const c = new Color(color);
  u.uKind.value = KIND[liquid];
  u.uFoam.value = foam / 100;
  const white = new Color('#ffffff');
  const black = new Color('#000000');
  u.uFoamColor.value.set(
    liquid === 'lava' ? '#ffe38a' : liquid === 'swamp' ? '#d8e6a0' : '#ffffff',
  );
  if (liquid === 'lava') {
    u.uDeep.value.copy(c).lerp(black, 0.86);
    u.uShallow.value.copy(c);
  } else if (liquid === 'ice') {
    u.uDeep.value.copy(c).lerp(white, 0.25);
    u.uShallow.value.copy(c).lerp(white, 0.68);
  } else {
    u.uDeep.value.copy(c).lerp(black, 0.42);
    u.uShallow.value.copy(c).lerp(white, 0.16);
  }
}

/** 樹、房子、地標：每一個有自己的顏色；窗戶晚上會亮 */
export function propMaterial(): { material: MeshStandardMaterial; glow: IUniform<number> } {
  const glow: IUniform<number> = { value: 0 };
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0,
    /* 預設只畫背面，細的東西影子會離開腳邊 */
    shadowSide: DoubleSide,
  });
  material.onBeforeCompile = (s: Shader) => {
    s.uniforms.uGlow = glow;
    s.vertexShader = after(
      s.vertexShader.replace(
        '#include <common>',
        '#include <common>\nattribute float part;\nattribute vec3 tint;\nvarying float vPart;',
      ),
      'color_vertex',
      'vPart = part;\nif (part > 0.5 && part < 1.5) vColor.rgb *= tint;',
    );
    s.fragmentShader = after(
      s.fragmentShader.replace(
        '#include <common>',
        '#include <common>\nvarying float vPart;\nuniform float uGlow;',
      ),
      'emissivemap_fragment',
      `if (vPart > 1.5) {
        bool fire = diffuseColor.r > 0.6;
        vec3 lamp = fire ? diffuseColor.rgb : vec3(1.0, 0.62, 0.2);
        totalEmissiveRadiance += lamp * (fire ? max(0.55, uGlow) : uGlow);
      }`,
    );
  };
  return { material, glow };
}

/* ---------- 雨、雪、花瓣… ---------- */

interface FallLook {
  color: string;
  /** 畫面高度的幾分之一 */
  size: number;
  /** 長度是寬的幾倍（雨是一條線） */
  long: number;
  alpha: number;
  /** 一輪落幾次 */
  speed: number;
  sway: number;
  /** 往上飄 */
  up?: boolean;
  count: number;
}
export const FALL_LOOK: Record<Exclude<Fall, 'none'>, FallLook> = {
  rain: { color: '#e6f1ff', size: 0.03, long: 14, alpha: 0.55, speed: 5, sway: 0, count: 1500 },
  snow: {
    color: '#ffffff',
    size: 0.0085,
    long: 1,
    alpha: 0.95,
    speed: 1,
    sway: 0.028,
    count: 1500,
  },
  petal: {
    color: '#ffc4d8',
    size: 0.0125,
    long: 1.7,
    alpha: 0.95,
    speed: 1,
    sway: 0.05,
    count: 420,
  },
  leaf: { color: '#d9782d', size: 0.014, long: 1.6, alpha: 0.95, speed: 1, sway: 0.06, count: 320 },
  ash: { color: '#5b5550', size: 0.0085, long: 1.2, alpha: 0.85, speed: 1, sway: 0.04, count: 900 },
  spark: {
    color: '#ffb04a',
    size: 0.007,
    long: 1,
    alpha: 1,
    speed: 1,
    sway: 0.035,
    up: true,
    count: 520,
  },
};
export function fallMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uBox: { value: new Vector3(10, 5, 10) },
      uFloor: { value: 0 },
      uPixels: { value: 1 },
      uSize: { value: 0.01 },
      uLong: { value: 1 },
      uSpeed: { value: 1 },
      uSway: { value: 0 },
      uUp: { value: 0 },
      uColor: { value: new Color() },
      uAlpha: { value: 1 },
      uRain: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 seed;
      uniform float uTime, uFloor, uPixels, uSize, uLong, uSpeed, uSway, uUp;
      uniform vec3 uBox;
      varying float vTurn;
      varying float vFade;
      void main() {
        /* 每一輪落整數次，頭尾才接得起來 */
        float laps = uSpeed + floor(seed.w * 2.0);
        float h = fract(seed.y + (uUp > 0.5 ? 1.0 : -1.0) * uTime * laps);
        float a = 6.2831853 * (uTime * (1.0 + floor(seed.w * 3.0)) + seed.w);
        vec3 p = vec3((seed.x - 0.5) * uBox.x, uFloor + h * uBox.y, (seed.z - 0.5) * uBox.z);
        p.x += sin(a) * uSway * uBox.x;
        p.z += cos(a * 1.0 + 1.7) * uSway * uBox.z;
        vTurn = a + seed.x * 6.0;
        vFade = smoothstep(0.0, 0.06, h) * (1.0 - smoothstep(0.9, 1.0, h));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.5, uPixels * uSize * (0.65 + seed.w * 0.7));
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha, uLong, uRain;
      varying float vTurn;
      varying float vFade;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float a;
        if (uRain > 0.5) {
          a = (1.0 - smoothstep(0.02, 0.07, abs(p.x + p.y * 0.05))) * (1.0 - abs(p.y));
        } else {
          float c = uLong > 1.05 ? cos(vTurn) : 1.0;
          float s = uLong > 1.05 ? sin(vTurn) : 0.0;
          p = mat2(c, -s, s, c) * p;
          p.y *= uLong;
          a = 1.0 - smoothstep(0.72, 1.0, length(p));
        }
        a *= uAlpha * vFade;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
  });
}
