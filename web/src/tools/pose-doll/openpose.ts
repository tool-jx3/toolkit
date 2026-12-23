/**
 * OpenPose 的骨架（規格 3.8）：18 個點、每隻手 21 個點、標準的顏色與連法——這是公開的資料格式，
 * ControlNet 認的就是這一套。
 */
import { Vector3 } from 'three';
import { standing } from './figures';
import type { Figure } from './model';
import { fingerBones, type Joint, SIDES } from './skeleton';

export const KEYPOINTS = [
  'nose',
  'neck',
  'shoulderR',
  'elbowR',
  'wristR',
  'shoulderL',
  'elbowL',
  'wristL',
  'hipR',
  'kneeR',
  'ankleR',
  'hipL',
  'kneeL',
  'ankleL',
  'eyeR',
  'eyeL',
  'earR',
  'earL',
] as const;
export type Keypoint = (typeof KEYPOINTS)[number];
export const LIMBS: readonly (readonly [number, number])[] = [
  [1, 2],
  [1, 5],
  [2, 3],
  [3, 4],
  [5, 6],
  [6, 7],
  [1, 8],
  [8, 9],
  [9, 10],
  [1, 11],
  [11, 12],
  [12, 13],
  [1, 0],
  [0, 14],
  [14, 16],
  [0, 15],
  [15, 17],
];
export const COLORS: readonly (readonly [number, number, number])[] = [
  [255, 0, 0],
  [255, 85, 0],
  [255, 170, 0],
  [255, 255, 0],
  [170, 255, 0],
  [85, 255, 0],
  [0, 255, 0],
  [0, 255, 85],
  [0, 255, 170],
  [0, 255, 255],
  [0, 170, 255],
  [0, 85, 255],
  [0, 0, 255],
  [85, 0, 255],
  [170, 0, 255],
  [255, 0, 255],
  [255, 0, 170],
  [255, 0, 85],
];
export const HAND_LINKS: readonly (readonly [number, number])[] = [0, 1, 2, 3, 4].flatMap((f) =>
  [0, 1, 2, 3].map((i) => [i === 0 ? 0 : f * 4 + i, f * 4 + i + 1] as const),
);
/** 手的每一段一個顏色（色相轉一圈） */
export const handColor = (i: number): [number, number, number] => {
  const h = (i / HAND_LINKS.length) * 6;
  const c = (n: number) => {
    const k = (n + h) % 6;
    return Math.round(255 * (1 - Math.max(0, Math.min(1, Math.min(k, 4 - k)))));
  };
  return [c(5), c(3), c(1)];
};

export interface Skeleton3 {
  /** 舞台座標；null＝從這個角度看不到 */
  body: (Vector3 | null)[];
  hands: Record<'L' | 'R', Vector3[]>;
}
const ON_HEAD: Partial<
  Record<Keypoint, { at: [number, number, number]; out: [number, number, number] }>
> = {
  nose: { at: [0, 6.6, 11.2], out: [0, 0, 1] },
  eyeL: { at: [3.2, 10.3, 8.9], out: [0.3, 0, 1] },
  eyeR: { at: [-3.2, 10.3, 8.9], out: [-0.3, 0, 1] },
  earL: { at: [7.6, 8, -0.8], out: [1, 0, -0.1] },
  earR: { at: [-7.6, 8, -0.8], out: [-1, 0, -0.1] },
};

/** eye：鏡頭的位置；hidden＝看不到的臉也畫 */
export function skeletonOf(f: Figure, eye: Vector3, hidden: boolean): Skeleton3 {
  const { place, matrix } = standing(f);
  const world = (j: Joint, v: Vector3) =>
    v.applyQuaternion(place[j].q).add(place[j].p).applyMatrix4(matrix);
  const at = (j: Joint) => place[j].p.clone().applyMatrix4(matrix);
  const head = f.body.head / 100;
  const middle = world('head', new Vector3(0, 10 * head, 0));
  const facing = (o: [number, number, number]) => {
    const tip = world('head', new Vector3(0, 10 * head, 0).add(new Vector3(...o)));
    return tip.sub(middle).normalize().dot(eye.clone().sub(middle).normalize());
  };
  const body = KEYPOINTS.map((k): Vector3 | null => {
    const h = ON_HEAD[k];
    if (h) {
      if (!hidden && facing(h.out) < (k.startsWith('ear') ? -0.12 : -0.05)) return null;
      return world('head', new Vector3(...h.at).multiplyScalar(head));
    }
    if (k === 'neck') return at('armL').add(at('armR')).multiplyScalar(0.5);
    const side = k.slice(-1);
    const name = k.slice(0, -1);
    const j = {
      shoulder: 'arm',
      elbow: 'fore',
      wrist: 'hand',
      hip: 'thigh',
      knee: 'shin',
      ankle: 'foot',
    }[name];
    return at(`${j}${side}` as Joint);
  });
  const size = f.body.hand / 100;
  const hands = Object.fromEntries(
    SIDES.map((s) => {
      const bones = fingerBones(f.hands[s], s);
      const list = [at(`hand${s}`)];
      for (const name of ['thumb', 'index', 'middle', 'ring', 'pinky']) {
        const b = bones[name]!;
        for (const v of [b[0]!.a, b[1]!.a, b[2]!.a, b[2]!.b])
          list.push(world(`hand${s}`, v.clone().multiplyScalar(size)));
      }
      return [s, list];
    }),
  ) as Skeleton3['hands'];
  return { body, hands };
}

/** 存成 OpenPose 的 JSON（座標是圖上的 px；看不到的點是 0, 0, 0） */
export function poseJson(
  people: readonly {
    body: ([number, number] | null)[];
    hands: Record<'L' | 'R', [number, number][]> | null;
  }[],
  width: number,
  height: number,
): string {
  const r = (v: number) => Math.round(v * 100) / 100;
  const flat = (list: readonly ([number, number] | null)[]) =>
    list.flatMap((p) => (p ? [r(p[0]), r(p[1]), 1] : [0, 0, 0]));
  return JSON.stringify(
    {
      version: 1.3,
      canvas_width: width,
      canvas_height: height,
      people: people.map((p) => ({
        pose_keypoints_2d: flat(p.body),
        face_keypoints_2d: [],
        hand_left_keypoints_2d: p.hands ? flat(p.hands.L) : [],
        hand_right_keypoints_2d: p.hands ? flat(p.hands.R) : [],
      })),
    },
    null,
    2,
  );
}
