/** 2026-12-23 《Limbus Company》相關第二批的六個工具：規則、讀回來一模一樣、壞資料不會壞、畫出來的圖沒有 NaN */
import { describe, expect, it } from 'vitest';
import { createRandom } from '@/core/timeline/random';
import type { Picture } from '@/core/vector';
import * as pageArt from '@/tools/coin-clash/combat-page/art';
import * as page from '@/tools/coin-clash/combat-page/model';
import {
  type Die,
  type Kind as DieKind,
  findDuel,
  KINDS,
  pageOdds,
  percent as pagePercent,
  playPages,
  resolve,
} from '@/tools/coin-clash/combat-page/rules';
import { duelLog } from '@/tools/coin-clash/combat-page/strings';
import * as gachaArt from '@/tools/gacha-pull/art';
import * as gacha from '@/tools/gacha-pull/model';
import { itemOdds, needOdds, type PullSpec, pullOne, tierOdds } from '@/tools/gacha-pull/rules';
import { needLine, pullLog } from '@/tools/gacha-pull/strings';
import * as eventArt from '@/tools/gamebook/event-choice/art';
import * as event from '@/tools/gamebook/event-choice/model';
import {
  bonusOf,
  type Check,
  chanceBand,
  checkOdds,
  parsePeople,
  rollCheck,
} from '@/tools/gamebook/event-choice/rules';
import { hostText, toText } from '@/tools/gamebook/event-choice/strings';
import * as chainArt from '@/tools/skill-chain/art';
import * as chain from '@/tools/skill-chain/model';
import { bestPicks, canPay, handOf, type Pick, resonate } from '@/tools/skill-chain/rules';
import { turnText } from '@/tools/skill-chain/strings';
import * as stacksArt from '@/tools/status-stacks/art';
import * as stacks from '@/tools/status-stacks/model';
import { DECAYS, decayed, fire, totalOf } from '@/tools/status-stacks/rules';
import { boardText } from '@/tools/status-stacks/strings';
import * as shiftArt from '@/tools/work-shift/art';
import * as shift from '@/tools/work-shift/model';
import { gradeOf, runShift, shiftOdds, type WorkSpec } from '@/tools/work-shift/rules';
import { shiftLog } from '@/tools/work-shift/strings';

interface Model {
  TOOL_ID: string;
  initialDoc: () => unknown;
  normalize: (v: unknown) => unknown;
}
const MODELS = [gacha, event, shift, page, stacks, chain] as unknown as Model[];
const spoil = (v: unknown, bad: unknown): unknown =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).map((k) => [k, bad]))
    : bad;
const spoilDeep = (v: unknown, bad: unknown): unknown => {
  if (Array.isArray(v)) return [...v.map((x) => spoilDeep(x, bad)), bad];
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoilDeep(x, bad)]));
  return bad;
};
const sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);

describe.each(MODELS.map((m) => [m.TOOL_ID, m] as const))('%s 的內容', (_, m) => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, Number.NaN, [], {}, { id: 3 }, [null, 3, 'x', {}]])(
    '壞資料 %j 也整理成可以用的',
    (bad) => {
      for (const raw of [spoil(m.initialDoc(), bad), spoilDeep(m.initialDoc(), bad)]) {
        const d = m.normalize(raw);
        expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
        expect(Object.keys(d as object).sort()).toEqual(
          Object.keys(m.initialDoc() as object).sort(),
        );
      }
    },
  );
});

describe('抽取演出', () => {
  const spec = (p: Partial<PullSpec> = {}): PullSpec => ({
    rates: [80, 15, 4, 1],
    items: [
      { tier: 0, weight: 1 },
      { tier: 0, weight: 3 },
      { tier: 1, weight: 1 },
      { tier: 2, weight: 1 },
      { tier: 3, weight: 1 },
      { tier: 3, weight: 1 },
    ],
    guards: [
      { every: 0, tier: 3 },
      { every: 0, tier: 1 },
    ],
    ...p,
  });
  it('機率加起來是 1；照比重分；空的級分給其他級', () => {
    expect(sum(itemOdds(spec()))).toBeCloseTo(1, 12);
    expect(itemOdds(spec())[1]).toBeCloseTo(0.6, 12);
    const empty = spec({
      items: [
        { tier: 0, weight: 1 },
        { tier: 3, weight: 1 },
      ],
    });
    expect(tierOdds(empty)).toEqual([
      expect.closeTo(80 / 81, 12),
      0,
      0,
      expect.closeTo(1 / 81, 12),
    ]);
  });
  it('沒有東西、機率都是 0：抽不到，不會壞', () => {
    expect(pullOne(spec({ items: [] }), [], () => 0.5)).toBe(-1);
    expect(pullOne(spec({ rates: [0, 0, 0, 0] }), [], () => 0.5)).toBe(-1);
    expect(needOdds(spec({ rates: [0, 1, 1, 1] }), 0)).toBeNull();
    expect(needOdds(spec(), 99)).toBeNull();
  });
  it('連抽一萬次，從來沒有超過保底；保底的那一級是空的就當沒有', () => {
    const s = spec({
      guards: [
        { every: 30, tier: 3 },
        { every: 10, tier: 1 },
      ],
    });
    const r = createRandom('pity');
    const misses = [0, 0];
    let [top, any] = [0, 0];
    for (let i = 0; i < 10_000; i++) {
      const { tier } = s.items[pullOne(s, misses, r.next)]!;
      top = tier >= 3 ? 0 : top + 1;
      any = tier >= 1 ? 0 : any + 1;
      expect(top).toBeLessThan(30);
      expect(any).toBeLessThan(10);
    }
    const low = spec({ items: [{ tier: 0, weight: 1 }], guards: s.guards });
    const m = [500, 500];
    expect(pullOne(low, m, r.next)).toBe(0);
    expect(needOdds(low, 0)).toMatchObject({ mean: 1, half: 1, most: 1 });
  });
  it('沒有保底：平均是機率的倒數，n 抽內是 1−(1−p)ⁿ', () => {
    const o = needOdds(spec(), 3)!;
    expect(o.mean).toBeCloseTo(25, 3);
    expect(o.curve[10]).toBeCloseTo(1 - 0.96 ** 10, 12);
    expect(o.half).toBe(Math.ceil(Math.log(0.5) / Math.log(0.96)));
    /* 機率很小時尾巴也算進平均 */
    const rare = needOdds(spec({ rates: [99.9, 0, 0, 0.1] }), 4)!;
    expect(rare.mean).toBeCloseTo(2000, 0);
    expect(rare.most).toBeNull();
  });
  it('有保底：和真的抽兩萬輪差不多', () => {
    const s = spec({
      guards: [
        { every: 40, tier: 3 },
        { every: 10, tier: 1 },
      ],
    });
    const o = needOdds(s, 4)!;
    const r = createRandom('need');
    const n = 20_000;
    let [total, in40] = [0, 0];
    for (let i = 0; i < n; i++) {
      const m = [0, 0];
      let k = 1;
      while (pullOne(s, m, r.next) !== 4) k++;
      total += k;
      if (k <= 40) in40++;
    }
    expect(Math.abs(total / n / o.mean - 1)).toBeLessThan(0.03);
    expect(Math.abs(in40 / n - o.curve[40]!)).toBeLessThan(0.015);
  });
  it('同一個號碼抽到的一樣；文字紀錄一張一行', () => {
    const d = gacha.initialDoc();
    const got = gacha.pullsOf(d);
    expect(got).toHaveLength(10);
    expect(gacha.pullsOf(d)).toEqual(got);
    expect(got.some((p) => p.tier === '3')).toBe(true);
    expect(pullLog(d, got).split('\n')).toHaveLength(11);
    expect(gacha.pullsOf({ ...d, prizes: [] })).toEqual([]);
    expect(needLine('甲', null)).toContain('抽不到');
  });
});

describe('抉擇事件', () => {
  const check = (p: Partial<Check>): Check => ({ ...event.newCheck(), ...p });
  it('成功率：和手算的一樣', () => {
    expect(checkOdds(check({ kind: 'none' }))).toBe(1);
    /* 4＋4×正面 ≥ 12：三枚裡兩枚以上 */
    expect(checkOdds(check({ kind: 'coin', target: 12 }))).toBeCloseTo(0.5, 12);
    expect(checkOdds(check({ kind: 'dice', target: 7 }))).toBeCloseTo(21 / 36, 12);
    expect(checkOdds(check({ kind: 'dice', target: 7 }), 2)).toBeCloseTo(30 / 36, 12);
    expect(checkOdds(check({ kind: 'percent', target: 45 }), 10)).toBeCloseTo(0.55, 12);
    expect(checkOdds(check({ kind: 'percent', target: 95 }), 10)).toBe(1);
  });
  it('和真的擲兩萬次差不多', () => {
    const r = createRandom('check');
    for (const c of [
      check({ kind: 'coin', target: 13, base: 3, coin: 3, coins: 5, sanity: 15 }),
      check({ kind: 'dice', target: 18, n: 4, sides: 8, mod: -1 }),
      check({ kind: 'percent', target: 33 }),
    ]) {
      let ok = 0;
      for (let i = 0; i < 20_000; i++) if (rollCheck(c, 1, r.next).ok) ok++;
      expect(Math.abs(ok / 20_000 - checkOdds(c, 1))).toBeLessThan(0.015);
    }
  });
  it('誰去做：各種寫法', () => {
    const [a, b, c] = parsePeople('阿光：力氣 3、觀察 1\n小夜: 觀察+4，口才-2\n路人');
    expect(a).toEqual({ name: '阿光', skills: { 力氣: 3, 觀察: 1 } });
    expect(b).toEqual({ name: '小夜', skills: { 觀察: 4, 口才: -2 } });
    expect(c).toEqual({ name: '路人', skills: {} });
    expect(bonusOf(a, ' 力氣 ')).toBe(3);
    expect(bonusOf(a, '')).toBe(0);
    expect(bonusOf(undefined, '力氣')).toBe(0);
  });
  it('成功率的說法', () => {
    expect([1, 0.9, 0.7, 0.4, 0.2, 0.1].map(chanceBand)).toEqual([0, 0, 1, 2, 3, 4]);
  });
  it('接到的場面被刪掉就是結束；文字稿寫到每個選項', () => {
    const d = event.initialDoc();
    expect(toText(d, 's2')).toContain('鑰匙');
    expect(toText({ ...d, scenes: [d.scenes[0]!] }, 's2')).toBe('結束');
    const said = hostText(d);
    for (const s of d.scenes) for (const c of s.choices) expect(said).toContain(c.text);
  });
});

describe('收容作業', () => {
  const spec = (p: Partial<WorkSpec> = {}): WorkSpec => ({
    boxes: 16,
    rate: 60,
    hurtMin: 1,
    hurtMax: 3,
    limit: 0,
    ...p,
  });
  it('倒下之後的格子都算失敗，也不再受傷', () => {
    const s = runShift(spec({ rate: 0, limit: 5, hurtMin: 2, hurtMax: 2 }), () => 0.5);
    expect(s).toMatchObject({ down: 2, hurt: 6, got: 0 });
    expect(s.hurts.slice(3)).toEqual(Array.from({ length: 13 }, () => 0));
  });
  it('結果的分界；「幾格以上」超過格數就是不會出現', () => {
    expect([12, 11, 8, 7].map((n) => gradeOf(n, 12, 8))).toEqual([2, 1, 1, 0]);
    expect(shiftOdds(spec(), 30, 30).grade).toEqual([expect.closeTo(1, 12), 0, 0]);
  });
  it.each([0, 14])('機率表（受傷 %i 就倒下）：加起來是 1，和真的跑兩萬次差不多', (limit) => {
    const s = spec({ limit });
    const o = shiftOdds(s, 11, 8);
    expect(sum(o.grade)).toBeCloseTo(1, 10);
    const r = createRandom('shift');
    const n = 20_000;
    const seen = [0, 0, 0];
    let [hurt, down, got] = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const v = runShift(s, r.next);
      seen[gradeOf(v.got, 11, 8)]!++;
      hurt += v.hurt;
      got += v.got;
      if (v.down >= 0) down++;
    }
    for (const g of [0, 1, 2] as const)
      expect(Math.abs(seen[g]! / n - o.grade[g])).toBeLessThan(0.015);
    expect(Math.abs(hurt / n - o.hurt)).toBeLessThan(0.15);
    expect(Math.abs(got / n - o.got)).toBeLessThan(0.1);
    expect(Math.abs(down / n - o.down)).toBeLessThan(0.015);
    if (!limit) expect(o.got).toBeCloseTo(9.6, 10);
  });
  it('計數器：加減、不超過上限，降到 0 之後下一次重新收容；同一份紀錄結果一樣', () => {
    const d = shift.initialDoc();
    d.works[3]!.rate = 0;
    d.works[0]!.rate = 100;
    const run = (work: number, seed: number) => ({ work, who: '', seed, reset: false });
    d.runs = [run(0, 1), run(3, 2), run(3, 3), run(3, 4)];
    const list = shift.played(d);
    expect(list.map((p) => [p.before, p.after])).toEqual([
      [2, 2],
      [2, 1],
      [1, 0],
      [2, 1],
    ]);
    expect(list.at(-1)!.total).toBe(16);
    expect(shift.played(d)).toEqual(list);
    expect(shiftLog(d, list)).toContain('暴走');
  });
});

describe('戰鬥書頁', () => {
  const die = (kind: DieKind, min: number, max = min): Die => ({ kind, min, max });
  it('一顆對一顆：每一種組合', () => {
    const at = (a: DieKind, b: DieKind, x: number, y: number) =>
      resolve(die(a, x), die(b, y), x, y);
    expect(at('slash', 'blunt', 7, 4)).toMatchObject({ winner: 'a', hurt: { a: 0, b: 7 } });
    expect(at('slash', 'block', 7, 4)).toMatchObject({ winner: 'a', hurt: { a: 0, b: 3 } });
    expect(at('slash', 'block', 4, 9)).toMatchObject({
      winner: 'b',
      hurt: { a: 0, b: 0 },
      push: { a: 5, b: 0 },
    });
    expect(at('slash', 'evade', 7, 4)).toMatchObject({ winner: 'a', hurt: { b: 7 }, keep: null });
    expect(at('slash', 'evade', 4, 7)).toMatchObject({ winner: 'b', hurt: { a: 0 }, keep: 'b' });
    expect(at('pierce', 'pierce', 5, 5)).toMatchObject({ winner: 'tie', keep: null });
    expect(at('block', 'evade', 1, 9)).toMatchObject({ winner: null, keep: null });
  });
  it('迴避成功留著對下一顆；一邊用完，剩下的攻擊骰直接打中、防禦骰沒有用', () => {
    const d = playPages([die('evade', 9)], [die('slash', 3), die('slash', 4), die('block', 5)], 1);
    expect(d.steps.map((s) => [s.i, s.j, s.hit.keep])).toEqual([
      [0, 0, 'a'],
      [0, 1, 'a'],
      [0, 2, null],
    ]);
    const e = playPages([die('slash', 6), die('blunt', 5), die('block', 9)], [die('pierce', 2)], 1);
    expect(e.hurt).toEqual({ a: 0, b: 11 });
    expect(e.winner).toBe('a');
  });
  it('機率：和手算的一樣；最小最大寫反也一樣；沒有骰子不會壞', () => {
    const o = pageOdds([die('slash', 1, 2)], [die('blunt', 1, 2)]);
    expect(o).toMatchObject({ a: 0.25, b: 0.25, even: 0.5, hurt: { a: 0.5, b: 0.5 } });
    expect(pageOdds([die('slash', 2, 1)], [die('blunt', 1, 2)])).toEqual(o);
    expect(pageOdds([], [])).toMatchObject({ a: 0, b: 0, even: 1 });
    expect(pageOdds([die('slash', 3, 5)], [])).toMatchObject({ a: 1, hurt: { b: 4 } });
  });
  it('左右對調結果對調；和真的打兩萬次差不多', () => {
    const a = [die('blunt', 4, 8), die('evade', 3, 9), die('slash', 5, 10)];
    const b = [die('pierce', 3, 7), die('slash', 4, 8), die('block', 4, 9), die('pierce', 1, 6)];
    const [x, y] = [pageOdds(a, b), pageOdds(b, a)];
    expect(x.a).toBeCloseTo(y.b, 10);
    expect(x.hurt.a).toBeCloseTo(y.hurt.b, 10);
    expect(x.a + x.b + x.even).toBeCloseTo(1, 10);
    const n = 20_000;
    let [win, hurt, push] = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const d = playPages(a, b, i);
      if (d.winner === 'a') win++;
      hurt += d.hurt.b;
      push += d.push.a;
    }
    expect(Math.abs(win / n - x.a)).toBeLessThan(0.015);
    expect(Math.abs(hurt / n / x.hurt.b - 1)).toBeLessThan(0.02);
    expect(Math.abs(push / n - x.push.a)).toBeLessThan(0.05);
  });
  it('指定哪邊打得多就找得到；文字一步一行；百分比不寫成 0 或 100', () => {
    const d = page.initialDoc();
    for (const want of ['a', 'b'] as const)
      expect(findDuel(d.a.dice, d.b.dice, 3, want).winner).toBe(want);
    const r = playPages(d.a.dice, d.b.dice, 1);
    expect(duelLog(d, r).split('\n')).toHaveLength(r.steps.length + 2);
    expect([0, 0.0001, 0.99999, 1].map(pagePercent)).toEqual(['0%', '<0.1%', '>99.9%', '100%']);
  });
});

describe('狀態層數', () => {
  const body = { hp: 10, hpMax: 12, mind: 3, mindMin: -5, mindMax: 5 };
  it('發作之後怎麼減少；有一個變成 0 就消失', () => {
    const s = { power: 5, count: 3 };
    expect(DECAYS.map((k) => decayed(s, k))).toEqual([
      { power: 5, count: 2 },
      { power: 5, count: 1 },
      { power: 4, count: 3 },
      null,
      s,
    ]);
    expect(decayed({ power: 5, count: 1 }, 'one')).toBeNull();
    expect(decayed({ power: 1, count: 9 }, 'power')).toBeNull();
  });
  it('放到消失總共多少', () => {
    expect(DECAYS.map((k) => totalOf({ power: 5, count: 3 }, k))).toEqual([15, 10, 15, 5, null]);
    expect(totalOf({ power: 0, count: 3 }, 'one')).toBe(0);
  });
  it('只有對的時機才發作；體力、理智不超過範圍；原來的不會被改到', () => {
    const rules = [
      { id: 'x', trigger: 'end', effect: 'hurt', decay: 'one' },
      { id: 'y', trigger: 'end', effect: 'mind', decay: 'one' },
      { id: 'z', trigger: 'hit', effect: 'heal', decay: 'clear' },
      { id: 'n', trigger: 'none', effect: 'hurt', decay: 'one' },
    ] as const;
    const have = Object.fromEntries(rules.map((r) => [r.id, { power: 99, count: 2 }]));
    const end = fire(body, have, rules, 'end');
    expect(end.body).toMatchObject({ hp: 0, mind: -5 });
    expect(end.fired.map((f) => f.id)).toEqual(['x', 'y']);
    expect(end.stacks.x).toEqual({ power: 99, count: 1 });
    const hit = fire(body, have, rules, 'hit');
    expect(hit.body.hp).toBe(12);
    expect(hit.stacks.z).toBeUndefined();
    expect(fire(body, have, rules, 'none').fired).toEqual([]);
    expect(have.x).toEqual({ power: 99, count: 2 });
  });
  it('場上的人照規則變；不認得的狀態讀進來就拿掉；總表的文字', () => {
    const d = stacks.initialDoc();
    stacks.trigger(d, 2, 'end');
    expect(d.chars[2]).toMatchObject({ hp: 51, stacks: { burn: { power: 7, count: 2 } } });
    expect(boardText(d)).toContain('燒傷 7／2');
    const raw = JSON.parse(JSON.stringify(d));
    raw.chars[0].stacks.ghost = { power: 1, count: 1 };
    expect(stacks.normalize(raw).chars[0]!.stacks).not.toHaveProperty('ghost');
  });
});

describe('技能鏈', () => {
  const deck = { copies: [3, 2, 1] };
  it('每一堆裡的張數都對；沒選的那招留在手上，選的補新的', () => {
    let past: Pick[] = [];
    const used: number[] = [];
    let hand = handOf(deck, 'k', past);
    for (let i = 0; i < 40; i++) {
      const p = (i % 3 === 0 ? 1 : 0) as 0 | 1;
      used.push(hand.now[p]);
      past = [...past, p];
      const next = handOf(deck, 'k', past);
      expect(next.now[p ? 0 : 1]).toBe(hand.now[p ? 0 : 1]);
      hand = next;
    }
    /* 抽過 42 張＝7 堆：用掉的加手上的，張數剛好 */
    const all = [...used, ...hand.now];
    expect([0, 1, 2].map((s) => all.filter((x) => x === s).length)).toEqual([21, 14, 7]);
    expect(hand.left).toBe(0);
    expect(handOf({ copies: [0, 0, 0] }, 'k', [0]).now).toEqual([-1, -1]);
  });
  it('共鳴：總數與最長連續；防守會打斷', () => {
    const r = resonate([0, 0, 3, 0, -1, -1, 0, 0, 0]);
    expect(r.counts).toEqual([6, 0, 0, 1, 0, 0, 0]);
    expect(r.runs).toEqual([3, 0, 0, 1, 0, 0, 0]);
  });
  it('自動排：沒有別的選法連得更長', () => {
    const r = createRandom('best');
    for (let i = 0; i < 40; i++) {
      const hands = Array.from({ length: 6 }, () => [r.int(0, 3), r.int(0, 3)] as const);
      const longest = (p: readonly Pick[]) =>
        Math.max(...resonate(hands.map((h, k) => h[p[k] as 0 | 1])).runs);
      const best = longest(bestPicks(hands));
      for (let m = 0; m < 64; m++)
        expect(longest(hands.map((_, k) => ((m >> k) & 1) as Pick))).toBeLessThanOrEqual(best);
    }
    expect(bestPicks([])).toEqual([]);
  });
  it('資源夠不夠；這一回合的文字；範例一打開就有共鳴', () => {
    expect(canPay([1, 2], [1, 2])).toBe(true);
    expect(canPay([1, 2], [2, 0])).toBe(false);
    const d = chain.initialDoc();
    const b = chain.boardOf(d);
    expect(Math.max(...b.res.runs)).toBeGreaterThanOrEqual(3);
    expect(turnText(d, b)).toContain('共鳴');
    const none = { ...d, picks: Object.fromEntries(d.members.map((m) => [m.id, 2 as Pick])) };
    expect(sum(chain.boardOf(none).res.counts)).toBe(0);
  });
});

const LONG = '很長的字'.repeat(40);
const NONE = new Map();
const PICTURES: [string, () => Picture[]][] = [
  [
    'gacha-pull',
    () =>
      gacha.LOOKS.flatMap((look) =>
        gacha.COUNTS.flatMap((count) => {
          const d = { ...gacha.initialDoc(), look, count };
          const show = gachaArt.schedule(gacha.pullsOf(d));
          const clip = gachaArt.pullClip(d, show, NONE);
          const need = needOdds(gacha.specOf(d), 10);
          return [
            ...Array.from({ length: 60 }, (_, i) => clip.frame((clip.duration * i) / 59)),
            gachaArt.oddsPicture(d, need, d.prizes[10]),
            gachaArt.oddsPicture({ ...d, prizes: [] }, null, undefined),
            gachaArt.showPicture({ ...d, prizes: [] }, gachaArt.schedule([]), NONE, 3),
          ];
        }),
      ),
  ],
  [
    'event-choice',
    () =>
      event.LOOKS.flatMap((look) =>
        event.HINTS.flatMap((hint) => {
          const d = { ...event.initialDoc(), look, hint };
          const s = { ...d.scenes[0]!, text: LONG.repeat(3) };
          const many = { ...s, choices: Array.from({ length: 5 }, event.newChoice) };
          const kinds = (['none', 'coin', 'dice', 'percent'] as const).map((kind) => ({
            ...event.newChoice(),
            okText: LONG,
            check: { ...event.newCheck(), kind, n: 20, coins: 10 },
          }));
          return [
            eventArt.scenePicture(d, s, NONE),
            eventArt.scenePicture(d, many, NONE),
            eventArt.scenePicture(d, { ...s, choices: [] }, NONE),
            eventArt.resultPicture(d, s, undefined, true, NONE),
            ...kinds.flatMap((c) =>
              [true, false].map((ok) => eventArt.resultPicture(d, s, c, ok, NONE)),
            ),
            eventArt.hostPicture(d),
          ];
        }),
      ),
  ],
  [
    'work-shift',
    () =>
      [0, 100, 50].flatMap((rate) => {
        const d = { ...shift.initialDoc(), counter: 1, boxes: 30, note: LONG, breach: LONG };
        d.works = d.works.map((w) => ({ ...w, rate }));
        const p = shift.played(d)[0]!;
        const clip = shiftArt.shiftClip(d, p, NONE);
        return [
          ...Array.from({ length: 60 }, (_, i) => clip.frame((clip.duration * i) / 59)),
          shiftArt.shiftPicture(d, undefined, NONE, 0),
          shiftArt.shiftPicture(d, p, NONE, 0, true),
          shiftArt.oddsPicture(d),
        ];
      }),
  ],
  [
    'combat-page',
    () =>
      [0, 2, 5].flatMap((n) => {
        const doc = page.initialDoc();
        const dice = KINDS.slice(0, n).map((kind) => ({ ...page.newDie(), kind, note: LONG }));
        const d = { ...doc, a: { ...doc.a, dice, text: LONG, name: LONG.slice(0, 20) } };
        const r = playPages(d.a.dice, d.b.dice, 1);
        const clip = pageArt.duelClip(d, r, NONE);
        return [
          ...Array.from({ length: 50 }, (_, i) => clip.frame((clip.duration * i) / 49)),
          pageArt.pagePicture(d, 'a', NONE),
          pageArt.oddsPicture(d, pageOdds(d.a.dice, d.b.dice)),
        ];
      }),
  ],
  [
    'status-stacks',
    () =>
      stacks.SHAPES.flatMap((shape) =>
        (['both', 'power', 'none'] as const).flatMap((numbers) => {
          const d = { ...stacks.initialDoc(), shape, numbers };
          const all = Object.fromEntries(d.kinds.map((k) => [k.id, { power: 999, count: 999 }]));
          d.chars.push({ ...stacks.newChar(), hp: 0, stacks: all });
          return [
            stacksArt.boardPicture(d),
            stacksArt.sheetPicture(d),
            stacksArt.iconPicture(d, d.kinds[0]!, null),
            stacksArt.boardPicture({ ...d, chars: [], kinds: [] }),
            stacksArt.sheetPicture({ ...d, kinds: [] }),
          ];
        }),
      ),
  ],
  [
    'skill-chain',
    () =>
      [0, 1, 7].flatMap((n) =>
        ([0, 1, 2] as const).flatMap((p) => {
          const doc = chain.initialDoc();
          const members = Array.from({ length: n }, (_, i) => {
            const m = { ...chain.newMember(), id: `m${i}` };
            return i === 3 ? { ...m, skills: m.skills.map((s) => ({ ...s, copies: 0 })) } : m;
          });
          const d = { ...doc, members, picks: Object.fromEntries(members.map((m) => [m.id, p])) };
          return [
            chainArt.turnPicture(d, chain.boardOf(d)),
            chainArt.poolPicture(d),
            chainArt.poolPicture({ ...d, ults: [] }),
          ];
        }),
      ),
  ],
];
describe('畫出來的圖', () => {
  it.each(PICTURES)('%s：大小正常，沒有 NaN、Infinity、undefined', (_, make) => {
    for (const p of make()) {
      expect(p.width).toBeGreaterThan(10);
      expect(p.height).toBeGreaterThan(10);
      expect(p.items.length).toBeGreaterThan(0);
      const s = JSON.stringify(p, (k, v) => {
        if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${k} 是 ${v}`);
        return v;
      });
      expect(s).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
});
