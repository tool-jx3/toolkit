/**
 * 三個方向與座標（規格 3.1）。全工具只有這裡決定「哪一格對到哪一顆方塊」，鏡像對不對就看這裡。
 *
 * 立體的座標：x 往右、y 往裡面（離開正面的人）、z 往上，每軸 0～n−1。
 * - 正面：站在 y 小的那一側往裡面看。圖的左邊＝x 小、上面＝z 大。
 * - 側面：站在右邊（x 大的那一側）往左看。圖的左邊＝y 小（靠正面的那一側）、上面＝z 大。
 * - 上面：從上往下看，頭朝裡面。圖的左邊＝x 小、上面＝y 大。
 *
 * 角度：yaw（左右，度）＝繞著立體往右走多少，0 是正面、90 是側面；pitch（上下，度）＝往上抬多少，90 是正上方。
 */

export type FaceId = 'front' | 'side' | 'top';
export const FACE_IDS: readonly FaceId[] = ['front', 'side', 'top'];

/** 每個方向一張 n × n 的剪影（1＝圖案；null＝這一面不用） */
export type Masks = Record<FaceId, Uint8Array | null>;

export interface Pose {
  yaw: number;
  pitch: number;
}

/** 每個面正對時的角度 */
export const FACE_POSE: Record<FaceId, Pose> = {
  front: { yaw: 0, pitch: 0 },
  side: { yaw: 90, pitch: 0 },
  top: { yaw: 0, pitch: 90 },
};

/** 方塊 (x, y, z) 落在某一面剪影的第幾格（列 × n ＋ 欄） */
export function cellOnFace(face: FaceId, n: number, x: number, y: number, z: number): number {
  if (face === 'top') return (n - 1 - y) * n + x;
  return (n - 1 - z) * n + (face === 'front' ? x : y);
}

/** 剪影的一格往裡面看是哪一條方塊：回傳第 depth 顆的位置 */
export function cellAlongRay(
  face: FaceId,
  n: number,
  pixel: number,
  depth: number,
): [number, number, number] {
  const across = pixel % n;
  const up = n - 1 - Math.floor(pixel / n);
  if (face === 'front') return [across, depth, up];
  if (face === 'side') return [depth, across, up];
  return [across, up, depth];
}

/** 角度收進 −180～180（左右）、−90～90（上下） */
export function normalizePose(p: Pose): Pose {
  const yaw = ((((p.yaw + 180) % 360) + 360) % 360) - 180;
  return { yaw: yaw === -180 ? 180 : yaw, pitch: Math.max(-90, Math.min(90, p.pitch)) };
}

/** 存起來的角度：整理到 0.1°（介面、檔名、重開之後都是同一個數字） */
export function tidyPose(p: Pose): Pose {
  const tenth = (v: number) => Math.round(v * 10) / 10 + 0;
  const { yaw, pitch } = normalizePose(p);
  return { yaw: tenth(yaw) === -180 ? 180 : tenth(yaw), pitch: tenth(pitch) };
}

/** 從這個角度看過去的方向（從立體指向眼睛的單位向量；立體座標） */
export function eyeDirection({ yaw, pitch }: Pose): [number, number, number] {
  const a = (yaw * Math.PI) / 180;
  const b = (pitch * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(b), -Math.cos(a) * Math.cos(b), Math.sin(b)];
}

/**
 * 畫面的兩個軸（立體座標）：right＝畫面往右、up＝畫面往上。平行投影：畫面座標＝和這兩個向量的內積。
 */
export function screenAxes({ yaw, pitch }: Pose): {
  right: [number, number, number];
  up: [number, number, number];
} {
  const a = (yaw * Math.PI) / 180;
  const b = (pitch * Math.PI) / 180;
  return {
    right: [Math.cos(a), Math.sin(a), 0],
    up: [-Math.sin(a) * Math.sin(b), Math.cos(a) * Math.sin(b), Math.cos(b)],
  };
}
