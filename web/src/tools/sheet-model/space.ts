/**
 * 共用的座標（規格 3.1）。單位＝角色的身高：腳底是 0、頭頂是 1；x 是角色的左邊、y 往上、z 朝正面。
 * 視圖的角度 yaw：0 是正面，90 看到角色的左邊（臉朝畫面左邊），180 是背面，270 臉朝畫面右邊。
 */
export const RAD = Math.PI / 180;
/** 遮罩每個身高幾格 */
export const GRID = 200;
export const LOW = -0.06;
export const HIGH = 1.1;

/** 每一格畫面都用同一個範圍：左右各 half、上下 LOW～HIGH */
export interface Frame {
  half: number;
}
export interface Mask {
  w: number;
  h: number;
  /** 1＝角色 */
  data: Uint8Array;
}
export const maskSize = (f: Frame): { w: number; h: number } => ({
  w: 2 * Math.round(f.half * GRID) + 1,
  h: Math.round((HIGH - LOW) * GRID),
});
export const emptyMask = (f: Frame): Mask => {
  const { w, h } = maskSize(f);
  return { w, h, data: new Uint8Array(w * h) };
};
/** 第幾列 ↔ 離地多高 */
export const heightAt = (row: number): number => HIGH - (row + 0.5) / GRID;
export const rowAt = (y: number): number => (HIGH - y) * GRID - 0.5;
export const wrap360 = (a: number): number => ((a % 360) + 360) % 360;
/** 兩個角度差幾度（0～180） */
export const gapOf = (a: number, b: number): number => {
  const d = Math.abs(wrap360(a) - wrap360(b));
  return Math.min(d, 360 - d);
};
/** 立體的一點落在畫面的左右哪裡（平行投影） */
export const across = (x: number, z: number, yaw: number): number =>
  x * Math.cos(yaw * RAD) - z * Math.sin(yaw * RAD);

const NAMES: readonly [number, string][] = [
  [0, '正面'],
  [45, '左前'],
  [90, '左側'],
  [135, '左後'],
  [180, '背面'],
  [225, '右後'],
  [270, '右側'],
  [315, '右前'],
];
/** 看到角色的哪一面 */
export function nameOfYaw(yaw: number): string {
  let best = NAMES[0]!;
  for (const n of NAMES) if (gapOf(yaw, n[0]) < gapOf(yaw, best[0])) best = n;
  const off = gapOf(yaw, best[0]);
  return off < 0.5 ? best[1] : `${best[1]}（${Math.round(wrap360(yaw))}°）`;
}
