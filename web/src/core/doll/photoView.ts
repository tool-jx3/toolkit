/**
 * 讓人偶疊在照片的人上面（姿勢參考規格 3.10）：照片在畫面裡放哪裡、鏡頭站在哪裡、每個人站在哪裡。純計算。
 * 鏡頭的方向在 photo.ts 決定，這裡只算遠近、左右、上下與透視。
 */
import { MathUtils, Vector3 } from 'three';
import type { Figure } from './doc';
import { KEYPOINTS, type Keypoint, skeletonOf } from './openpose';
import { cameraAxes, type Person, SEEN } from './photo';
import type { Look } from './stage';

/** 照片在畫面裡的位置：左上角與寬高，畫面是 0～1 */
export interface PhotoRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** 骨架的點對到照片的哪一個關節點、要信多少（頭的形狀和真人差比較多） */
const MATCH: Partial<Record<Keypoint, readonly [number, number]>> = {
  nose: [0, 0.4],
  eyeL: [2, 0.3],
  eyeR: [5, 0.3],
  earL: [7, 0.4],
  earR: [8, 0.4],
  shoulderL: [11, 1],
  shoulderR: [12, 1],
  elbowL: [13, 0.8],
  elbowR: [14, 0.8],
  wristL: [15, 0.7],
  wristR: [16, 0.7],
  hipL: [23, 1],
  hipR: [24, 1],
  kneeL: [25, 0.8],
  kneeR: [26, 0.8],
  ankleL: [27, 0.7],
  ankleR: [28, 0.7],
};

/** 照片整張放進畫面；人很小的時候放大到人的附近 */
export function photoRect(
  people: readonly Person[],
  photoAspect: number,
  frameAspect: number,
): PhotoRect {
  const k = Math.min(1, photoAspect / frameAspect);
  const fit = { w: k, h: (k * frameAspect) / photoAspect };
  const spots = people.flatMap((p) => p.image.filter((s) => s.v >= SEEN));
  const place = (zoom: number, cx: number, cy: number): PhotoRect => {
    const w = fit.w * zoom;
    const h = fit.h * zoom;
    /* 比畫面大的時候不露出邊，比較小的時候放中間 */
    const at = (size: number, c: number) =>
      size <= 1 ? (1 - size) / 2 : MathUtils.clamp(0.5 - c * size, 1 - size, 0);
    return { x: at(w, cx), y: at(h, cy), w, h };
  };
  if (!spots.length) return place(1, 0.5, 0.5);
  const xs = spots.map((s) => MathUtils.clamp(s.x, 0, 1));
  const ys = spots.map((s) => MathUtils.clamp(s.y, 0, 1));
  const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  /* 頭頂與腳底比關節點再出去一點 */
  const tall = (b - t) * fit.h * 1.3;
  const wide = (r - l) * fit.w * 1.3;
  const zoom = 0.94 / Math.max(tall, wide, 0.02);
  /* 差一點點就不放大，整張都看得到比較好對 */
  return place(zoom < 1.35 ? 1 : Math.min(zoom, 8), (l + r) / 2, (t + b) / 2 - (b - t) * 0.03);
}

/** 解 3 個未知數的最小平方（正規方程式） */
function solve(rows: readonly (readonly number[])[], n: number): number[] | null {
  const a = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  for (const r of rows)
    for (let i = 0; i < n; i++) for (let j = 0; j <= n; j++) a[i]![j]! += r[i]! * r[j]!;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(a[k]![i]!) > Math.abs(a[p]![i]!)) p = k;
    [a[i], a[p]] = [a[p]!, a[i]!];
    const d = a[i]![i]!;
    if (Math.abs(d) < 1e-9) return null;
    for (let j = i; j <= n; j++) a[i]![j]! /= d;
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const m = a[k]![i]!;
      for (let j = i; j <= n; j++) a[k]![j]! -= m * a[i]![j]!;
    }
  }
  return a.map((r) => r[n]!);
}

interface Pair {
  p: Vector3;
  /** 畫面上的位置：−1～1，上面是正的 */
  x: number;
  y: number;
  w: number;
}
function pairs(f: Figure, person: Person, rect: PhotoRect): Pair[] {
  const { body } = skeletonOf(f, new Vector3(), true);
  return KEYPOINTS.flatMap((k, i) => {
    const m = MATCH[k];
    const p = body[i];
    if (!m || !p) return [];
    const s = person.image[m[0]]!;
    if (s.v < SEEN) return [];
    return [
      {
        p,
        x: (rect.x + s.x * rect.w) * 2 - 1,
        y: 1 - (rect.y + s.y * rect.h) * 2,
        w: m[1] * Math.sqrt(s.v),
      },
    ];
  });
}

export interface Matched {
  look: Look;
  /** 每個人站在哪裡 */
  places: { x: number; z: number }[];
  /** 平均差多少（畫面高度的比例），測試與挑透視用 */
  miss: number;
}
/** 比較常見的相機；看不出來時偏向中間這一個 */
const FOVS = [18, 26, 36, 48, 62] as const;
const USUAL = 36;

/** figures[0] 站在原地當基準，其他人照照片站到旁邊；figures 的 turn 要先設好 */
export function matchCamera(
  figures: readonly Figure[],
  people: readonly Person[],
  rect: PhotoRect,
  aspect: number,
  angle: { yaw: number; pitch: number },
): Matched | null {
  const [r, u, b] = cameraAxes(angle.yaw, angle.pitch);
  const sets = figures.map((f, i) => pairs(f, people[i]!, rect));
  const main = sets[0]!;
  if (main.length < 4) return null;
  let best: { c: number[]; fov: number; cost: number; miss: number } | null = null;
  for (const fov of FOVS) {
    const ty = Math.tan((fov * MathUtils.DEG2RAD) / 2);
    const tx = ty * aspect;
    const c = solve(
      main.flatMap(({ p, x, y, w }) => [
        [w, 0, w * x * tx, w * (p.dot(r) + x * tx * p.dot(b))],
        [0, w, w * y * ty, w * (p.dot(u) + y * ty * p.dot(b))],
      ]),
      3,
    );
    if (!c || c[2]! <= Math.max(...main.map((v) => v.p.dot(b))) + 5) continue;
    let sum = 0;
    let all = 0;
    for (const { p, x, y, w } of main) {
      const d = c[2]! - p.dot(b);
      sum +=
        w * Math.hypot(((p.dot(r) - c[0]!) / d / tx - x) * aspect, (p.dot(u) - c[1]!) / d / ty - y);
      all += w;
    }
    const miss = sum / all / 2;
    const cost = miss * (1 + 0.12 * Math.abs(Math.log2(fov / USUAL)));
    if (!best || cost < best.cost) best = { c, fov, cost, miss };
  }
  if (!best) return null;
  const [cx, cy, cb] = best.c as [number, number, number];
  const ty = Math.tan((best.fov * MathUtils.DEG2RAD) / 2);
  const tx = ty * aspect;
  const places = figures.map((f, i) => {
    const list = sets[i]!;
    if (!i || list.length < 3) return { x: f.x, z: f.z };
    const rows = list.flatMap(({ p, x, y, w }) =>
      (
        [
          [r, cx, x * tx],
          [u, cy, y * ty],
        ] as const
      ).map(([axis, at, k]) => {
        const v = axis.clone().addScaledVector(b, k);
        return [w * v.x, w * v.z, w * v.y, w * (at + k * cb - v.dot(p))] as const;
      }),
    );
    /* 腳踩在同一個地面上：只能在地上移動 */
    const flat = solve(
      rows.map(([x, z, , to]) => [x, z, to]),
      2,
    );
    /* 不管地面，照身體在照片裡的大小算有多遠 */
    const free = solve(rows, 3);
    if (!flat || !free) return { x: f.x, z: f.z };
    const far = (v: number[]) =>
      cb - list.reduce((s, { p }) => s + p.dot(b), 0) / list.length - v[0]! * b.x - v[1]! * b.z;
    const ratio = far(flat) / Math.max(1, far(free));
    /* 兩個差很多：腳被擋住、站在高處或是小孩。大小對比較重要 */
    const v = ratio > 0.75 && ratio < 1.35 ? flat : free;
    return { x: f.x + v[0]!, z: f.z + v[1]! };
  });
  const middle = main.reduce((s, v) => s + v.p.dot(b), 0) / main.length;
  const at = r.clone().multiplyScalar(cx).addScaledVector(u, cy).addScaledVector(b, middle);
  return {
    look: {
      ...angle,
      fov: best.fov,
      far: cb - middle,
      at: [at.x, at.y, at.z],
    },
    places,
    miss: best.miss,
  };
}
