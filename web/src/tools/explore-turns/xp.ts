/**
 * 5e 的 XP 分配（規格 F60～F64、3.6）：挑戰等級的經驗值（SRD 5.2.1）× 數量，平分給隊伍（無條件捨去）；
 * 升級照 SRD 5.2.1 的 Character Advancement。原作的遭遇倍率（2014 DMG 的規則，不在 SRD）不用（規格 D3）。
 * 另外拿 SRD 5.2.1 的 XP 預算判斷這場遭遇的難度（只是參考）。
 */
import { parseCr } from '@/core/srd5/cr';
import { levelForXp, MAX_LEVEL, xpAtLevel } from '@/core/srd5/srd52/advancement';
import {
  budgetForLevel,
  CR_XP,
  DIFFICULTIES,
  type EncounterDifficulty,
} from '@/core/srd5/srd52/encounter';
import type { Player, XpAward } from './model';

/** CR → 一隻的經驗值；看不懂時 null（CR 0 用 10，同 SRD 5.2.1 模組） */
export function crXp(cr: string): number | null {
  const c = parseCr(cr);
  return c ? CR_XP[c] : null;
}

/** 這場遭遇的 XP 總和（CR 看不懂時 null） */
export function xpForEncounter(cr: string, count: number): number | null {
  const one = crXp(cr);
  return one === null ? null : one * Math.max(0, Math.round(count));
}

/** 平分：每人拿到的經驗值（無條件捨去） */
export const shareXp = (total: number, people: number): number =>
  people > 0 ? Math.floor(total / people) : 0;

export interface LevelUp {
  name: string;
  level: number;
}

/** 分配給隊伍的每一個人（改 players；回傳分配前的紀錄與升級的人） */
export function distributeXp(
  players: Player[],
  total: number,
): { award: XpAward; promoted: LevelUp[] } {
  const each = shareXp(total, players.length);
  const before = players.map((p) => ({ id: p.id, xp: p.xp, level: p.level }));
  const promoted: LevelUp[] = [];
  for (const p of players) {
    p.xp = Math.min(1e9, p.xp + each);
    const level = Math.max(p.level, levelForXp(p.xp));
    if (level > p.level) promoted.push({ name: p.name, level });
    p.level = Math.min(MAX_LEVEL, level);
  }
  return { award: { total, each, players: before }, promoted };
}

/** 撤回：照分配前的紀錄還原（之後加入的人不動；刪掉的人略過） */
export function restoreXp(players: Player[], award: XpAward): void {
  for (const b of award.players) {
    const p = players.find((x) => x.id === b.id);
    if (!p) continue;
    p.xp = b.xp;
    p.level = b.level;
  }
}

/** 手動改等級：經驗值設成那一級的起點（照原作） */
export function setLevel(p: Player, level: number): void {
  p.level = Math.min(MAX_LEVEL, Math.max(1, Math.round(level)));
  p.xp = xpAtLevel(p.level);
}

export type Difficulty = 'none' | EncounterDifficulty | 'over';

/** 隊伍的 XP 預算（每個人那個等級的預算加總） */
export function partyBudget(players: readonly Player[]): Record<EncounterDifficulty, number> {
  const out: Record<EncounterDifficulty, number> = { low: 0, moderate: 0, high: 0 };
  for (const p of players) {
    const b = budgetForLevel(p.level);
    for (const k of DIFFICULTIES) out[k] += b[k];
  }
  return out;
}

/** XP 總和不超過哪一級的預算，就是那個難度（同 5e 速查計算） */
export function difficultyOf(
  total: number,
  budget: Record<EncounterDifficulty, number>,
): Difficulty {
  if (total <= 0) return 'none';
  if (total <= budget.low) return 'low';
  if (total <= budget.moderate) return 'moderate';
  if (total <= budget.high) return 'high';
  return 'over';
}
