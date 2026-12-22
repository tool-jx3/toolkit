// @vitest-environment jsdom
/** 日誌擲骰統計：讀 BCDice 的各種寫法、兩種日誌格式、統計與成長名單 */
import { describe, expect, it } from 'vitest';
import type { StatsDoc } from '@/tools/log-stats/model';
import { peopleOf, readLogs, readText, rollsIn } from '@/tools/log-stats/parse';
import { sampleText } from '@/tools/log-stats/sample';
import { canGrow, growthOf, growthText, statsOf, totalOf } from '@/tools/log-stats/stats';
import LC from '../../../docs/refactor/specs/log-converter.examples.json';

const LOGS = (LC as unknown as { 樣本日誌: Record<string, string> }).樣本日誌;
const one = (t: string) => {
  const r = rollsIn(t, 'A');
  expect(r, t).toHaveLength(1);
  return r[0]!;
};
const doc = (text: string, part: Partial<StatsDoc> = {}) => {
  const r = readText(text);
  return {
    rolls: r.rolls,
    people: peopleOf(r, []),
    sort: 'count' as const,
    noBonus: true,
    ...part,
  };
};

describe('一次擲骰', () => {
  it('CoC 7 版：日文、中文，獎勵骰與懲罰骰', () => {
    expect(
      one('CC<=60 【偵查】 (1D100<=60) ボーナス・ペナルティダイス[0] ＞ 23 ＞ 23 ＞ ハード成功'),
    ).toEqual({
      speaker: 'A',
      skill: '偵查',
      sides: 100,
      target: 60,
      value: 23,
      natural: 23,
      bonus: 0,
      outcome: 'hard',
    });
    expect(
      one(
        'CC2<=60 図書館 (1D100<=60) ボーナス・ペナルティダイス[2] ＞ 73, 13, 93 ＞ 13 ＞ ハード成功',
      ),
    ).toMatchObject({ skill: '図書館', bonus: 2, value: 13 });
    expect(
      one('CC-1<=40 【聆聽】 (1D100<=40) 獎勵、懲罰骰[-1] ＞ 12, 92 ＞ 92 ＞ 失敗'),
    ).toMatchObject({ bonus: -1, value: 92, outcome: 'failure' });
    expect(one('CC<=60 【偵查】 (1D100<=60) ＞ 1 ＞ 1 ＞ クリティカル').outcome).toBe('critical');
    expect(one('CC<=30 (1D100<=30) ＞ 99 ＞ 99 ＞ ファンブル')).toMatchObject({
      outcome: 'fumble',
      skill: '',
    });
  });
  it('CoC 6 版的說法', () => {
    expect(one('CCB<=70 目星 (1D100<=70) ＞ 3 ＞ 決定的成功/スペシャル').outcome).toBe('critical');
    expect(one('CCB<=70 【目星】 (1D100<=70) ＞ 12 ＞ スペシャル').outcome).toBe('extreme');
    expect(one('CCB<=70 【目星】 (1D100<=70) ＞ 100 ＞ 致命的失敗').outcome).toBe('fumble');
    expect(one('1D100<=70 【目星】 (1D100<=70) ＞ 50 ＞ 成功')).toMatchObject({
      skill: '目星',
      outcome: 'success',
    });
  });
  it('傷害不是檢定；D20 看骰出的面', () => {
    expect(one('2D6+1 傷害 (2D6+1) ＞ 7[3,4]+1 ＞ 8')).toMatchObject({
      skill: '傷害',
      sides: 0,
      value: 8,
      natural: null,
      outcome: null,
    });
    expect(one('1D20+5>=15 攻擊 (1D20+5>=15) ＞ 12[12]+5 ＞ 17 ＞ 成功')).toMatchObject({
      sides: 20,
      natural: 12,
      value: 17,
      target: 15,
      outcome: 'success',
    });
    expect(one('1D20+5 (1D20+5) ＞ 20[20]+5 ＞ 25').outcome).toBe('critical');
    expect(one('1D20 (1D20) ＞ 1').outcome).toBe('fumble');
  });
  it('連續擲骰拆成好幾次；一般的話不算', () => {
    const r = rollsIn(
      'x3 CCB<=50 【聞き耳】 #1 (1D100<=50) ＞ 3 ＞ 決定的成功/スペシャル\n\n#2 (1D100<=50) ＞ 80 ＞ 失敗\n\n#3 (1D100<=50) ＞ 40 ＞ 成功',
      'A',
    );
    expect(r.map((v) => [v.value, v.outcome, v.skill])).toEqual([
      [3, 'critical', '聞き耳'],
      [80, 'failure', '聞き耳'],
      [40, 'success', '聞き耳'],
    ]);
    for (const t of ['我覺得會成功', '等一下擲 1D100<=50', '(笑) > 好', ''])
      expect(rollsIn(t, 'A')).toEqual([]);
  });
});

describe('讀日誌', () => {
  it('舊格式與新格式的樣本都找得到擲骰', () => {
    const old = readLogs([LOGS['[小芋、阿和] 霧港燈塔 [main].html']!]);
    expect(old.rolls[0]).toMatchObject({
      speaker: '林曉雨',
      skill: '偵查',
      target: 60,
      value: 23,
      outcome: 'success',
    });
    const v2 = readLogs([LOGS['霧港燈塔 [all].html']!]);
    expect(v2.rolls.length).toBeGreaterThan(0);
    expect(v2.rolls.every((r) => r.speaker)).toBe(true);
    /* 同一個檔放兩次不會算兩倍 */
    expect(
      readLogs([LOGS['霧港燈塔 [all].html']!, LOGS['霧港燈塔 [all].html']!]).rolls,
    ).toHaveLength(v2.rolls.length);
  });
  it('貼上的文字：分頁、名字、名字自己一行', () => {
    const r = readText(
      '[main] 小芋 : CC<=50 【偵查】 (1D100<=50) ＞ 23 ＞ 23 ＞ 成功\n阿和\n- 今天 21:30\nCC<=40 【說服】 (1D100<=40) ＞ 90 ＞ 90 ＞ 失敗',
    );
    expect(r.rolls.map((v) => v.speaker)).toEqual(['小芋', '阿和']);
  });
  it('主持人預設關掉，改過的名字留著', () => {
    const r = readText('KP：1D100 (1D100) ＞ 5\n甲：1D100 (1D100) ＞ 6');
    const p = peopleOf(r, [{ from: '甲', name: '林', show: true, color: '#123456' }]);
    expect(p.map((v) => [v.from, v.name, v.show])).toEqual([
      ['KP', 'KP', false],
      ['甲', '林', true],
    ]);
  });
});

describe('統計', () => {
  const text = `甲：CC<=50 【偵查】 (1D100<=50) ＞ 20 ＞ 20 ＞ 困難的成功
甲：CC<=50 【偵查】 (1D100<=50) ＞ 60 ＞ 60 ＞ 失敗
甲：CC<=60 【理智】 (1D100<=60) ＞ 30 ＞ 30 ＞ 困難的成功
甲：CC1<=30 【潛行】 (1D100<=30) 獎勵、懲罰骰[1] ＞ 80, 10 ＞ 10 ＞ 困難的成功
乙：CC<=20 【說服】 (1D100<=20) ＞ 100 ＞ 100 ＞ 大失敗
乙：1D6 傷害 (1D6) ＞ 4`;
  it('次數、成功率、平均、骰運', () => {
    const [a, b] = statsOf(doc(text));
    expect(a).toMatchObject({
      name: '甲',
      count: 4,
      checks: 4,
      success: 3,
      average: 30,
      best: '偵查',
    });
    /* 30 加一顆獎勵骰：1−(0.7²…)；三次一般的期望是 0.5＋0.5＋0.6 */
    expect(a!.luck).toBeCloseTo(3 - 0.5 - 0.5 - 0.6 - 0.51, 1);
    expect(b).toMatchObject({ count: 2, checks: 1, success: 0, fumble: 1, average: 100 });
    expect(b!.luck).toBeCloseTo(-0.2, 10);
    expect(b!.bins[9]).toBe(1);
    expect(totalOf([a!, b!])).toMatchObject({
      count: 6,
      checks: 5,
      success: 3,
      d100: 5,
      average: 44,
    });
  });
  it('名字改成一樣的合起來；關掉的不算', () => {
    const d = doc(text);
    d.people[1]!.name = '甲';
    expect(statsOf(d)).toHaveLength(1);
    expect(statsOf(d)[0]!.count).toBe(6);
    d.people[0]!.show = false;
    expect(statsOf(d)[0]!.count).toBe(2);
  });
  it('成長名單：成功過的技能，理智不算，用了獎勵骰的可以選', () => {
    expect(growthText(growthOf(doc(text)))).toBe('甲\n・偵查（50）');
    expect(growthOf(doc(text, { noBonus: false }))[0]!.skills.map((s) => s.skill)).toEqual([
      '偵查',
      '潛行',
    ]);
    for (const t of ['幸運', 'SAN', 'STR×5', '正気度ロール', 'クトゥルフ神話', ''])
      expect(canGrow(t), t).toBe(false);
    for (const t of ['目星', '圖書館使用', '格鬥（鬥毆）']) expect(canGrow(t), t).toBe(true);
  });
  it('範例讀得出來，每次一樣', () => {
    expect(sampleText()).toBe(sampleText());
    const list = statsOf(doc(sampleText()));
    expect(list).toHaveLength(4);
    expect(list.reduce((n, s) => n + s.count, 0)).toBeGreaterThan(50);
  });
});
