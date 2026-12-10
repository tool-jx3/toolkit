/**
 * SRD 5.2.1 的等級與經驗值（Character Creation → Level Advancement 的 Character Advancement 表），本站改成程式可讀的表。
 * 出處與授權見同資料夾的 LICENSE.txt。探索回合與隨機遭遇（explore-turns）的 XP 分配用（2026-12-09 新增）。
 */

/** 等級上限 */
export const MAX_LEVEL = 20;

/** 到達各等級需要的經驗值：索引＝等級（1～20；索引 0 不用，寫 0） */
export const XP_FOR_LEVEL: readonly number[] = [
  0, 0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000,
  165000, 195000, 225000, 265000, 305000, 355000,
];

/** 某個等級的起點經驗值（等級夾在 1～20） */
export function xpAtLevel(level: number): number {
  const l = Math.min(MAX_LEVEL, Math.max(1, Math.round(level)));
  return XP_FOR_LEVEL[l];
}

/** 升到下一級要的經驗值（已經 20 級時 null） */
export function xpForNextLevel(level: number): number | null {
  const l = Math.min(MAX_LEVEL, Math.max(1, Math.round(level)));
  return l >= MAX_LEVEL ? null : XP_FOR_LEVEL[l + 1];
}

/** 經驗值對應的等級（1～20） */
export function levelForXp(xp: number): number {
  let level = 1;
  for (let l = 2; l <= MAX_LEVEL; l++) if (xp >= XP_FOR_LEVEL[l]) level = l;
  return level;
}
