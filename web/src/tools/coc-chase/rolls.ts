/**
 * 擲骰與日誌（規格 3.2、3.9）：百分骰（獎勵骰／懲罰骰，共用 `@/core/coc`）、NdM、檢定的判定與 CCFOLIA 的擲骰指令。
 * 面板內擲骰與「填入外部的骰值」走同一個判定，每次都寫進日誌。
 *
 * 亂數：預設 `cocRandom`（頁面上的 `window.__cocRandom` 可以注入，E2E 用）；單元測試直接傳函式。
 * 百分骰先擲個位骰、再依序擲十位骰（和 `@/core/coc` 的 rollPercentile 相同）。
 */
import {
  cocRandom,
  type RandomSource,
  rollDie,
  rollPercentile,
  SUCCESS_LEVEL_LABELS,
  type SuccessLevel,
  successLevel,
} from '@/core/coc';
import { type ChaseData, type Difficulty, LIMITS, makeId } from './model';
import { S } from './strings';

export type { RandomSource };
export { cocRandom };

/** 寫一行日誌（舊的超過上限時丟掉） */
export function say(d: ChaseData, text: string): void {
  d.log.push({ id: makeId('l'), round: d.round, text });
  if (d.log.length > LIMITS.log) d.log.splice(0, d.log.length - LIMITS.log);
}

/** 獎勵骰（正）／懲罰骰（負）最多 2 顆 */
export const clampBonus = (n: number): number =>
  Number.isFinite(n) ? Math.max(-2, Math.min(2, Math.trunc(n))) : 0;

/** 難度要的成功等級：一般＝一般以上、困難＝困難以上、極限＝極限以上（大成功都算） */
const PASS_LEVELS: Readonly<Record<Difficulty, readonly SuccessLevel[]>> = {
  regular: ['critical', 'extreme', 'hard', 'regular'],
  hard: ['critical', 'extreme', 'hard'],
  extreme: ['critical', 'extreme'],
};

export const meetsLevel = (level: SuccessLevel, need: Difficulty): boolean =>
  PASS_LEVELS[need].includes(level);

/** 難度的門檻：一般＝值、困難＝⌊值÷2⌋、極限＝⌊值÷5⌋ */
export function levelTarget(value: number, need: Difficulty): number {
  if (need === 'hard') return Math.floor(value / 2);
  if (need === 'extreme') return Math.floor(value / 5);
  return value;
}

export interface CheckOutcome {
  value: number;
  level: SuccessLevel;
  pass: boolean;
  /** 面板內擲的（false＝填入外部的骰值） */
  rolled: boolean;
  /** 十位骰與個位骰（面板內擲的才有） */
  detail: string;
}

/** 擲一次百分骰（不寫日誌） */
export function percentile(
  bonus: number,
  rng: RandomSource = cocRandom,
): { value: number; detail: string } {
  const r = rollPercentile(clampBonus(bonus), rng);
  const tens = r.tens.map((t) => (t === 0 ? '00' : String(t))).join('／');
  return { value: r.result, detail: r.tens.length > 1 ? `${tens}＋${r.ones}` : '' };
}

export interface CheckInput {
  who: string;
  /** 檢定的名稱（例：閃避、速度檢定） */
  label: string;
  /** 技能值或屬性值 */
  target: number;
  bonus: number;
  /** 難度（null＝不判定通過與否，只看成功等級：速度檢定、對抗 DEX） */
  need: Difficulty | null;
  /** 填入外部的骰值（1～100）；沒給時面板內擲 */
  value?: number;
}

/** 檢定：面板內擲或填入外部的骰值，判定成功等級與通過與否，寫進日誌 */
export function runCheck(
  d: ChaseData,
  input: CheckInput,
  rng: RandomSource = cocRandom,
): CheckOutcome {
  const bonus = clampBonus(input.bonus);
  const rolled = input.value === undefined;
  const r = rolled
    ? percentile(bonus, rng)
    : { value: Math.min(100, Math.max(1, Math.round(input.value as number))), detail: '' };
  const level = successLevel(r.value, input.target);
  const pass = meetsLevel(level, input.need ?? 'regular');
  say(
    d,
    S.log.check({
      who: input.who,
      label: input.label,
      need: input.need,
      target: input.target,
      bonus,
      value: r.value,
      detail: r.detail,
      level: SUCCESS_LEVEL_LABELS[level],
      pass: input.need === null ? null : pass,
      external: !rolled,
    }),
  );
  return { value: r.value, level, pass, rolled, detail: r.detail };
}

/** 百分骰對目標值（沒有難度：只看成功等級） */
export function rollVersus(
  d: ChaseData,
  who: string,
  label: string,
  target: number,
  bonus: number,
  rng: RandomSource = cocRandom,
): { value: number; level: SuccessLevel } {
  const r = runCheck(d, { who, label, target, bonus, need: null }, rng);
  return { value: r.value, level: r.level };
}

/** NdM（寫進日誌） */
export function rollSum(
  d: ChaseData,
  count: number,
  sides: number,
  label: string,
  rng: RandomSource = cocRandom,
): number {
  const n = Math.max(1, Math.min(100, Math.trunc(count) || 1));
  const s = Math.max(2, Math.min(1000, Math.trunc(sides) || 2));
  const each = Array.from({ length: n }, () => rollDie(s, rng));
  const total = each.reduce((a, b) => a + b, 0);
  say(d, S.log.sum(label, n, s, total, each));
  return total;
}

/**
 * CCFOLIA（BCDice 的 Cthulhu7th）的擲骰指令：`CC<=55 閃避`；獎勵骰 `CC(1)<=55`、懲罰骰 `CC(-1)<=55`。
 * 困難、極限寫在名稱後面（BCDice 照樣判定成功等級，由 KP 對照難度）。
 */
export function ccCommand(target: number, bonus: number, label: string, need: Difficulty): string {
  const b = clampBonus(bonus);
  const head = b ? `CC(${b})` : 'CC';
  const tail = need === 'regular' ? label : `${label}（${S.level[need]}）`;
  return `${head}<=${Math.max(0, Math.round(target))}${tail ? ` ${tail}` : ''}`;
}

/** 屬性代替技能（怪物沒有這項技能）：全部、一半、五分之一 */
export const standIn = (value: number) => ({
  full: value,
  half: Math.floor(value / 2),
  fifth: Math.floor(value / 5),
});
