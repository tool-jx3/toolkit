/** 把擲骰整理成每個人的統計 */
import { levelOdds, successOdds } from '@/core/coc';
import type { Outcome, Roll, SortBy, StatsDoc } from './model';

export interface PersonStats {
  name: string;
  color: string;
  /** 所有擲骰 */
  count: number;
  /** 有成功或失敗的 */
  checks: number;
  success: number;
  critical: number;
  fumble: number;
  /** 1D100 骰了幾次、平均骰出多少 */
  d100: number;
  average: number | null;
  /** 1D100 每 10 點一格，出現幾次（1～10、11～20…） */
  bins: number[];
  /** 比依技能值算的多成功幾次（只看 1D100 有目標的） */
  luck: number;
  best: string;
}
export const isSuccess = (o: Outcome | null): boolean =>
  o !== null && o !== 'failure' && o !== 'fumble';

const oddsCache = new Map<string, number>();
/** 這一次應該有多少機會成功（獎勵骰、懲罰骰算進去） */
function chance(r: Roll): number {
  const t = Math.max(0, Math.min(100, r.target ?? 0));
  if (!r.bonus) return t / 100;
  const key = `${t},${r.bonus}`;
  let v = oddsCache.get(key);
  if (v === undefined) {
    v = successOdds(levelOdds(t, r.bonus));
    oddsCache.set(key, v);
  }
  return v;
}
export function statsOf(d: Pick<StatsDoc, 'rolls' | 'people' | 'sort'>): PersonStats[] {
  const who = new Map(d.people.map((p) => [p.from, p]));
  const out = new Map<string, PersonStats & { sum: number; tries: Map<string, number> }>();
  for (const r of d.rolls) {
    const p = who.get(r.speaker);
    if (!p?.show) continue;
    const name = p.name.trim() || p.from || '（沒有名字）';
    let s = out.get(name);
    if (!s) {
      s = {
        name,
        color: p.color,
        count: 0,
        checks: 0,
        success: 0,
        critical: 0,
        fumble: 0,
        d100: 0,
        average: null,
        bins: Array(10).fill(0),
        luck: 0,
        best: '',
        sum: 0,
        tries: new Map(),
      };
      out.set(name, s);
    }
    s.count++;
    if (r.outcome) {
      s.checks++;
      if (isSuccess(r.outcome)) s.success++;
      if (r.outcome === 'critical') s.critical++;
      if (r.outcome === 'fumble') s.fumble++;
      if (r.skill) s.tries.set(r.skill, (s.tries.get(r.skill) ?? 0) + 1);
    }
    if (r.sides === 100 && r.natural !== null && r.natural >= 1 && r.natural <= 100) {
      s.d100++;
      s.sum += r.natural;
      s.bins[Math.floor((r.natural - 1) / 10)]!++;
      if (r.target !== null && r.outcome) s.luck += (isSuccess(r.outcome) ? 1 : 0) - chance(r);
    }
  }
  const by: Record<SortBy, (s: PersonStats) => number> = {
    count: (s) => s.count,
    rate: (s) => (s.checks ? s.success / s.checks : -1),
    luck: (s) => s.luck,
    fumble: (s) => s.fumble,
  };
  return [...out.values()]
    .map(({ sum, tries, ...s }) => ({
      ...s,
      average: s.d100 ? sum / s.d100 : null,
      best: [...tries].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '',
    }))
    .sort((a, b) => by[d.sort](b) - by[d.sort](a) || b.count - a.count);
}
/** 全部人加起來 */
export function totalOf(list: readonly PersonStats[]) {
  const sum = (f: (s: PersonStats) => number) => list.reduce((n, s) => n + f(s), 0);
  const n = sum((s) => s.d100);
  return {
    count: sum((s) => s.count),
    checks: sum((s) => s.checks),
    success: sum((s) => s.success),
    critical: sum((s) => s.critical),
    fumble: sum((s) => s.fumble),
    average: n ? sum((s) => (s.average ?? 0) * s.d100) / n : null,
    bins: Array.from({ length: 10 }, (_, i) => sum((s) => s.bins[i]!)),
    d100: n,
  };
}

/** 不能成長的：能力值、理智、幸運、克蘇魯神話、信用評級這些 */
const NO_GROWTH =
  /^(str|con|pow|dex|app|siz|int|edu|san|luk|luck|db|hp|mp|力量|體質|体質|意志|敏捷|外貌|外表|體型|体格|智力|教育|知性|理智|理智檢定|san值|san檢定|正気度|正気度ロール|sanチェック|幸運|幸運值|靈感|アイデア|アイディア|知識|克蘇魯神話|クトゥルフ神話|信用|信用評級|信用評等|傷害|ダメージ)(\s*[x×*]\s*\d+)?$/i;
export const canGrow = (skill: string): boolean => {
  const t = skill.replace(/[(（].*$/, '').trim();
  return !!t && !NO_GROWTH.test(t);
};
export interface Growth {
  name: string;
  skills: { skill: string; target: number | null; times: number }[];
}
/** 每個人成功過、可以做成長檢定的技能 */
export function growthOf(d: Pick<StatsDoc, 'rolls' | 'people' | 'sort' | 'noBonus'>): Growth[] {
  const who = new Map(d.people.map((p) => [p.from, p]));
  const out = new Map<
    string,
    Map<string, { skill: string; target: number | null; times: number }>
  >();
  for (const r of d.rolls) {
    const p = who.get(r.speaker);
    if (!p?.show || r.sides !== 100 || !isSuccess(r.outcome) || !canGrow(r.skill)) continue;
    if (d.noBonus && r.bonus > 0) continue;
    const name = p.name.trim() || p.from;
    const list = out.get(name) ?? new Map();
    out.set(name, list);
    const old = list.get(r.skill);
    if (old) {
      old.times++;
      old.target = r.target ?? old.target;
    } else list.set(r.skill, { skill: r.skill, target: r.target, times: 1 });
  }
  return [...out].map(([name, m]) => ({ name, skills: [...m.values()] }));
}
export const growthText = (list: readonly Growth[]): string =>
  list
    .map(
      (g) =>
        `${g.name}\n${g.skills.map((s) => `・${s.skill}${s.target === null ? '' : `（${s.target}）`}`).join('\n')}`,
    )
    .join('\n\n');
export const signed = (v: number): string =>
  Math.abs(v) < 0.05 ? '0.0' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`;
export const rate = (s: { success: number; checks: number }): string =>
  s.checks ? `${Math.round((s.success / s.checks) * 100)}%` : '－';
