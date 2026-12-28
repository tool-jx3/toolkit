/**
 * 彎關節時補形狀。
 *
 * 一般的做法是把每根骨頭帶到的位置照份量平均，彎得越多、中間越往裡縮（手肘像折到的水管）。
 * 這裡平均的是「轉多少、移多少」（對偶四元數），關節的粗細就會留著。第一根骨頭當基準，
 * 其他骨頭都換成相對它的動作，所以整個人轉身、放大都不影響。
 * 畫面（bending）與存 GLB（bentMatrix）用同一套算法。
 * 裙子另外有「往大腿貼」：抬腿時前面的布會落在大腿上，不然蹲低時下襬會穿過身體。
 * VRM 都不補：別的軟體照骨架擺姿勢時，只會用一般的做法。
 */
import { MeshDepthMaterial } from 'three';
import { B, type Skin } from './rig';

/** 每個關節補多少（0～1）：一節一節的手腳補滿；大腿根只補一點，不然蹲下時屁股會鼓太大 */
export const FULL = 0.85;
const HIP = 0.35;
/** 肩膀只補上面：手舉高時腋下的布是拉直的，補了會鼓一大包 */
const SHOULDER = 0.7;
const TRUNK = 0.2;
const trunk = new Set([B.hips, B.waist, B.chest, B.neck, B.head, B.clavL, B.clavR]);
const thigh = new Set([B.thighL, B.thighR]);
const upper = new Set([B.armL, B.armR]);
/** 每一點補多少：看它夾在哪兩根骨頭中間 */
export function bendAmounts(skin: Skin, normal: Float32Array): Float32Array {
  const { bones, weights } = skin;
  const out = new Float32Array(bones.length / 4);
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    let all = 0;
    for (let a = 0; a < 3; a++) {
      const w = weights[i * 4 + a] as number;
      if (!w) continue;
      for (let b = a + 1; b < 4; b++) {
        const k = w * (weights[i * 4 + b] as number);
        if (!k) continue;
        const p = bones[i * 4 + a] as number;
        const q = bones[i * 4 + b] as number;
        const both = trunk.has(p) && trunk.has(q);
        const root = trunk.has(p) || trunk.has(q);
        all += k;
        if (both) sum += k * TRUNK;
        else if (root && (upper.has(p) || upper.has(q))) {
          const up = Math.min(1, Math.max(0, ((normal[i * 3 + 1] as number) + 0.05) / 0.5));
          sum += k * SHOULDER * up * up * (3 - 2 * up);
        } else if (root || (thigh.has(p) && thigh.has(q))) sum += k * HIP;
        else sum += k * FULL;
      }
    }
    out[i] = all ? sum / all : 0;
  }
  return out;
}

/** 抬腿時，裙子前面離大腿太遠的布要往大腿貼多少（公分）。
 * front(y)＝大腿正面在哪裡；top、knee＝大腿根與膝蓋的高度（膝蓋以下照原本垂著）。
 */
export function drapeOf(
  position: Float32Array,
  front: (y: number) => number,
  top: number,
  knee: number,
) {
  return Float32Array.from({ length: position.length / 3 }, (_, i) => {
    const y = position[i * 3 + 1] as number;
    const near = Math.min(1, Math.max(0, (top - y) / 12));
    const above = Math.min(1, Math.max(0, (y - knee + 6) / 14));
    /* 留一點厚度，褶子才不會疊在同一個平面上 */
    return near * above * 0.85 * Math.max(0, (position[i * 3 + 2] as number) - front(y) - 1.6);
  });
}
/** 大腿抬多高才開始貼（和骨盆夾角的 cos）：站著、走路時不動 */
const LAP = [0.5, -0.5] as const;
export const BEND_PARS = /* glsl */ `
/* 相對於基準骨頭 a（反過來的轉動 r、移動 o、縮放的平方分之一 k）的轉動與移動 */
void bendAdd(mat3 r, vec3 o, float k, mat4 b, float w, inout vec4 q, inout vec4 d) {
  if (w < 0.001) return;
  mat3 m = r * mat3(b) * k;
  vec3 t = r * (b[3].xyz - o) * k;
  vec4 p = normalize(vec4(m[1][2] - m[2][1], m[2][0] - m[0][2], m[0][1] - m[1][0], max(0.02, 1.0 + m[0][0] + m[1][1] + m[2][2])));
  q += p * w;
  d += 0.5 * w * vec4(t * p.w + cross(t, p.xyz), -dot(t, p.xyz));
}
attribute vec2 bend; // 補多少、抬腿時往大腿貼多少
float drapeOf(vec3 p) {
  if (bend.y < 0.01) return 0.0;
  vec3 hip = normalize(getBoneMatrix(${B.hips.toFixed(1)})[1].xyz);
  vec2 lift = vec2(
    dot(hip, normalize(getBoneMatrix(${B.thighR.toFixed(1)})[1].xyz)),
    dot(hip, normalize(getBoneMatrix(${B.thighL.toFixed(1)})[1].xyz)));
  lift = smoothstep(0.0, 1.0, (${LAP[0].toFixed(1)} - lift) / ${(LAP[0] - LAP[1]).toFixed(1)});
  return bend.y * mix(lift.x, lift.y, smoothstep(-4.0, 4.0, p.x));
}
mat4 bendOf(mat4 a, mat4 b, mat4 c, mat4 e, vec4 w) {
  mat4 plain = a * w.x + b * w.y + c * w.z + e * w.w;
  if (w.x > 0.999 || bend.x < 0.01) return plain;
  float k = 1.0 / dot(a[0].xyz, a[0].xyz);
  mat3 r = transpose(mat3(a));
  vec4 q = vec4(0.0, 0.0, 0.0, w.x);
  vec4 d = vec4(0.0);
  bendAdd(r, a[3].xyz, k, b, w.y, q, d);
  bendAdd(r, a[3].xyz, k, c, w.z, q, d);
  bendAdd(r, a[3].xyz, k, e, w.w, q, d);
  float l = 1.0 / length(q);
  q *= l;
  d *= l;
  vec3 t = 2.0 * (d.xyz * q.w - d.w * q.xyz - cross(d.xyz, q.xyz));
  vec3 u = q.xyz * 2.0;
  vec3 xx = q.xyz * u.x, yy = q.xyz * u.y, zz = q.xyz * u.z;
  vec3 s = u * q.w;
  mat4 turn = mat4(
    1.0 - yy.y - zz.z, xx.y + s.z, xx.z - s.y, 0.0,
    xx.y - s.z, 1.0 - xx.x - zz.z, yy.z + s.x, 0.0,
    xx.z + s.y, yy.z - s.x, 1.0 - xx.x - yy.y, 0.0,
    t, 1.0);
  return plain * (1.0 - bend.x) + a * turn * bend.x;
}
`;
/** 四根骨頭都換成混好的那一個，後面照 three 原本的程式做 */
const BEND = /* glsl */ `
#include <skinbase_vertex>
#ifdef USE_SKINNING
  boneMatX = boneMatY = boneMatZ = boneMatW = bendOf(boneMatX, boneMatY, boneMatZ, boneMatW, skinWeight);
#endif
`;
/** three 的頂點程式 → 彎關節會補形狀的 */
export const bending = (vertex: string): string =>
  vertex
    .replace('#include <skinning_pars_vertex>', `#include <skinning_pars_vertex>\n${BEND_PARS}`)
    .replace('#include <skinbase_vertex>', BEND)
    .replace(
      '#include <skinning_vertex>',
      `#ifdef USE_SKINNING
  transformed.z -= drapeOf(position);
#endif
#include <skinning_vertex>`,
    );

/** 影子也要跟著補：不然影子還是舊的形狀，關節上會多一塊暗 */
export function bendingShadow(): MeshDepthMaterial {
  const m = new MeshDepthMaterial();
  m.onBeforeCompile = (s) => {
    s.vertexShader = bending(s.vertexShader);
  };
  return m;
}

type M = ArrayLike<number>;
/** 和著色程式的 drapeOf 一樣：左右腿各抬了多少（0～1） */
export function lapOf(m: readonly { elements: M }[]): (x: number) => number {
  const up = (b: number) => {
    const e = (m[b] as { elements: M }).elements;
    const v = [e[4], e[5], e[6]] as [number, number, number];
    const l = Math.hypot(...v) || 1;
    return v.map((n) => n / l) as [number, number, number];
  };
  const smooth = (v: number) => {
    const t = Math.min(1, Math.max(0, v));
    return t * t * (3 - 2 * t);
  };
  const hip = up(B.hips);
  const [r, l] = [B.thighR, B.thighL].map((b) => {
    const v = up(b);
    const c = hip[0] * v[0] + hip[1] * v[1] + hip[2] * v[2];
    return smooth((LAP[0] - c) / (LAP[0] - LAP[1]));
  }) as [number, number];
  return (x) => r + (l - r) * smooth((x + 4) / 8);
}
/** 和 bendOf 一樣；list 是（矩陣, 份量），bend 是補多少。結果放進 out（欄優先的 16 個數字） */
export function bentMatrix(
  list: readonly (readonly [M, number])[],
  bend: number,
  out: Float64Array,
): void {
  out.fill(0);
  for (const [m, w] of list)
    for (let i = 0; i < 16; i++) out[i] = (out[i] as number) + (m[i] as number) * w;
  const [first] = list;
  if (!first || first[1] > 0.999 || bend < 0.01) return;
  const a = first[0];
  const A = (c: number, r: number) => a[c * 4 + r] as number;
  const k = 1 / (A(0, 0) ** 2 + A(0, 1) ** 2 + A(0, 2) ** 2);
  const q = [0, 0, 0, first[1]];
  const d = [0, 0, 0, 0];
  const rel = (b: M, c: number, o: number) =>
    [0, 1, 2].map(
      (r) =>
        k *
        [0, 1, 2].reduce((s, i) => s + A(r, i) * ((b[c * 4 + i] as number) - (o ? A(3, i) : 0)), 0),
    ) as [number, number, number];
  for (const [b, w] of list.slice(1)) {
    if (w < 0.001) continue;
    const [x, y, z] = [rel(b, 0, 0), rel(b, 1, 0), rel(b, 2, 0)];
    const t = rel(b, 3, 1);
    const p = [y[2] - z[1], z[0] - x[2], x[1] - y[0], Math.max(0.02, 1 + x[0] + y[1] + z[2])] as [
      number,
      number,
      number,
      number,
    ];
    const l = Math.hypot(...p);
    const [i, j, h, s] = p.map((v) => v / l) as [number, number, number, number];
    [i, j, h, s].forEach((v, n) => {
      q[n] = (q[n] as number) + v * w;
    });
    const e = [
      t[0] * s + t[1] * h - t[2] * j,
      t[1] * s + t[2] * i - t[0] * h,
      t[2] * s + t[0] * j - t[1] * i,
      -(t[0] * i + t[1] * j + t[2] * h),
    ];
    e.forEach((v, n) => {
      d[n] = (d[n] as number) + 0.5 * v * w;
    });
  }
  const l = Math.hypot(...q);
  const [x, y, z, w] = q.map((v) => v / l) as [number, number, number, number];
  const [dx, dy, dz, dw] = d.map((v) => v / l) as [number, number, number, number];
  const turn = [
    [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0],
    [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0],
    [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0],
    [
      2 * (dx * w - dw * x - (dy * z - dz * y)),
      2 * (dy * w - dw * y - (dz * x - dx * z)),
      2 * (dz * w - dw * z - (dx * y - dy * x)),
      1,
    ],
  ] as [number, number, number, number][];
  turn.forEach((column, c) => {
    for (let r = 0; r < 4; r++) {
      const v = [0, 1, 2, 3].reduce((s, i) => s + A(i, r) * (column[i] as number), 0);
      out[c * 4 + r] = (out[c * 4 + r] as number) * (1 - bend) + v * bend;
    }
  });
}
