/** 選項的檢定：成功率與擲一次（純計算；2026-12-23，本站原創） */

export const CHECKS = ['none', 'coin', 'dice', 'percent'] as const;
export type CheckKind = (typeof CHECKS)[number];
export interface Check {
  kind: CheckKind;
  /** 要多少以上才成功；percent 是「擲 1～100 要在多少以下」 */
  target: number;
  /** 硬幣：基礎 base，每枚正面加 coin，丟 coins 枚；正面的機率是 50＋sanity（％） */
  base: number;
  coin: number;
  coins: number;
  sanity: number;
  /** 骰子：n 顆 sides 面，再加 mod */
  n: number;
  sides: number;
  mod: number;
}
export interface Rolled {
  /** 每一枚硬幣（1 是正面）或每一顆骰子 */
  each: number[];
  total: number;
  ok: boolean;
}
/** 擲一次。會用 `toString()` 放進玩家的 HTML，不可以用到函式外面的東西 */
export function rollCheck(c: Check, bonus: number, random: () => number): Rolled {
  if (c.kind === 'none') return { each: [], total: 0, ok: true };
  if (c.kind === 'coin') {
    const p = Math.min(95, Math.max(5, 50 + c.sanity)) / 100;
    const each = Array.from({ length: c.coins }, () => (random() < p ? 1 : 0));
    const total = c.base + bonus + c.coin * each.reduce((a: number, b) => a + b, 0);
    return { each, total, ok: total >= c.target };
  }
  if (c.kind === 'dice') {
    const each = Array.from({ length: c.n }, () => 1 + Math.floor(random() * c.sides));
    const total = c.mod + bonus + each.reduce((a, b) => a + b, 0);
    return { each, total, ok: total >= c.target };
  }
  const v = 1 + Math.floor(random() * 100);
  return { each: [v], total: v, ok: v <= c.target + bonus };
}
/** 成功率（精確） */
export function checkOdds(c: Check, bonus = 0): number {
  if (c.kind === 'none') return 1;
  if (c.kind === 'percent') return Math.min(100, Math.max(0, c.target + bonus)) / 100;
  let row = [1];
  const add = (faces: number[]) => {
    const next = Array.from({ length: row.length + faces.length - 1 }, () => 0);
    row.forEach((p, i) => {
      faces.forEach((q, k) => {
        next[i + k]! += p * q;
      });
    });
    row = next;
  };
  if (c.kind === 'coin') {
    const p = Math.min(95, Math.max(5, 50 + c.sanity)) / 100;
    for (let i = 0; i < c.coins; i++) add([1 - p, p]);
    return row.reduce((s, p, h) => s + (c.base + bonus + c.coin * h >= c.target ? p : 0), 0);
  }
  const die = [0, ...Array.from({ length: c.sides }, () => 1 / c.sides)];
  for (let i = 0; i < c.n; i++) add(die);
  return row.reduce((s, p, v) => s + (v + c.mod + bonus >= c.target ? p : 0), 0);
}
export interface Person {
  name: string;
  skills: Record<string, number>;
}
/** 一行一個人：「阿光：力氣 2、觀察 5」 */
export function parsePeople(text: string): Person[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((l) => {
      const [name = '', rest = ''] = l.split(/[：:](.*)/s);
      const skills: Record<string, number> = {};
      for (const m of rest
        .normalize('NFKC')
        .matchAll(/([^\s,、，;；\d+-][^,、，;；\d+-]*?)\s*([+-]?\d+)/g))
        skills[m[1]!.trim()] = Math.max(-99, Math.min(99, Number(m[2])));
      return { name: name.trim().slice(0, 20) || '？', skills };
    });
}
export const bonusOf = (p: Person | undefined, skill: string): number =>
  (skill.trim() && p?.skills[skill.trim().normalize('NFKC')]) || 0;
/** 很高、高、普通、低、很低（索引） */
export const chanceBand = (p: number): number =>
  p >= 0.9 ? 0 : p >= 0.7 ? 1 : p >= 0.4 ? 2 : p >= 0.2 ? 3 : 4;
export const percent = (p: number): string => {
  const v = p * 100;
  if (v > 0 && v < 0.5) return '<1%';
  if (v < 100 && v >= 99.5) return '>99%';
  return `${Math.round(v)}%`;
};
