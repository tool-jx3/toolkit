/**
 * 探索回合與隨機遭遇：骰子（規格 3.2～3.4）——算式與上限、逐值的機率分布、命中機率、換骰子時的門檻、
 * BCDice 風的寫法、遭遇表的骰子（含 D66）、骰值的範圍、數量欄；擲骰的分布用固定種子的亂數大量擲來驗。
 */
import { describe, expect, it } from 'vitest';
import { fixedRandom, randomForFace } from '@/core/coc';
import {
  bcdiceText,
  clampTarget,
  type DiceShape,
  distribution,
  hitChance,
  parseCheckText,
  parseRange,
  readCount,
  readDice,
  readTableDice,
  rollCount,
  rollShape,
  rollTableDice,
  type TableDice,
  tableDiceValues,
  targetForChance,
} from '@/tools/explore-turns/dice';

/** 固定種子的亂數（mulberry32） */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dice = (t: string) => readDice(t) as DiceShape;
const probOf = (shape: DiceShape, v: number) => {
  const { min, probs } = distribution(shape);
  return probs[v - min] ?? 0;
};

describe('算式（3.2）', () => {
  it('整理寫法、最小與最大值', () => {
    expect(dice('1d100')).toMatchObject({ code: '1D100', min: 1, max: 100 });
    expect(dice('2D6+1')).toMatchObject({ code: '2D6+1', min: 3, max: 13 });
    expect(dice('1D6-1D4')).toMatchObject({ code: '1D6-1D4', min: -3, max: 5 });
    expect(dice('１Ｄ２０')).toMatchObject({ code: '1D20', min: 1, max: 20 });
    expect(dice('D6')).toMatchObject({ code: '1D6' });
    expect(dice('3')).toMatchObject({ code: '3', min: 3, max: 3 });
  });
  it('看不懂、超過上限時 null', () => {
    expect(readDice('abc')).toBeNull();
    expect(readDice('')).toBeNull();
    expect(readDice('1D6*2')).toBeNull();
    expect(readDice('21D6')).toBeNull();
    expect(readDice('1D1001')).toBeNull();
    expect(readDice('20D1000')).toMatchObject({ min: 20, max: 20000 });
    expect(readDice('20D6+1D6')).toBeNull();
  });
});

describe('機率分布', () => {
  it('1D6 平均、2D6 的三角形、和是 1', () => {
    for (let v = 1; v <= 6; v++) expect(probOf(dice('1D6'), v)).toBeCloseTo(1 / 6, 12);
    expect(probOf(dice('2D6'), 7)).toBeCloseTo(6 / 36, 12);
    expect(probOf(dice('2D6'), 2)).toBeCloseTo(1 / 36, 12);
    expect(probOf(dice('2D6'), 12)).toBeCloseTo(1 / 36, 12);
    const { probs } = distribution(dice('3D6+2'));
    expect(probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(probOf(dice('3D6+2'), 12)).toBeCloseTo(27 / 216, 12);
  });
  it('減一顆骰子', () => {
    const s = dice('1D6-1D4');
    expect(probOf(s, -3)).toBeCloseTo(1 / 24, 12);
    expect(probOf(s, 5)).toBeCloseTo(1 / 24, 12);
    expect(probOf(s, 0)).toBeCloseTo(4 / 24, 12);
    expect(distribution(s).probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });
});

describe('命中機率與門檻（3.2）', () => {
  it('≤ 門檻、≥ 門檻', () => {
    expect(hitChance(dice('1D100'), 'le', 35)).toBeCloseTo(0.35, 12);
    expect(hitChance(dice('1D6'), 'ge', 6)).toBeCloseTo(1 / 6, 12);
    expect(hitChance(dice('2D6'), 'le', 4)).toBeCloseTo(6 / 36, 12);
    expect(hitChance(dice('1D6'), 'le', 0)).toBe(0);
  });
  it('換骰子：門檻換成機率最接近的（原作的 d100→d20／d12／d6 的換算結果相同）', () => {
    const p = hitChance(dice('1D100'), 'le', 35);
    expect(targetForChance(dice('1D20'), 'le', p)).toBe(7);
    expect(targetForChance(dice('1D12'), 'le', p)).toBe(4);
    expect(targetForChance(dice('1D6'), 'le', p)).toBe(2);
    expect(targetForChance(dice('1D20'), 'ge', p)).toBe(14);
    expect(targetForChance(dice('1D100'), 'le', 1 / 6)).toBe(17);
  });
  it('門檻夾在擲得出來的範圍', () => {
    expect(clampTarget(dice('1D6'), 9)).toBe(6);
    expect(clampTarget(dice('2D6'), 0)).toBe(2);
    expect(clampTarget(dice('1D6'), Number.NaN)).toBe(1);
  });
  it('BCDice 的寫法', () => {
    expect(bcdiceText('1D100', 'le', 35)).toBe('1D100<=35');
    expect(bcdiceText('1D6', 'ge', 6)).toBe('1D6>=6');
  });
});

describe('BCDice 風的檢定寫法', () => {
  it('<=、>=、<、>，全形也可以', () => {
    expect(parseCheckText('1D6<=2')).toMatchObject({ ok: true, op: 'le', target: 2 });
    expect(parseCheckText('1d20>=15')).toMatchObject({ ok: true, op: 'ge', target: 15 });
    expect(parseCheckText('1D6<3')).toMatchObject({ ok: true, op: 'le', target: 2 });
    expect(parseCheckText('1D6>4')).toMatchObject({ ok: true, op: 'ge', target: 5 });
    expect(parseCheckText('１Ｄ６＜＝２')).toMatchObject({ ok: true, op: 'le', target: 2 });
    expect(parseCheckText('1D6 ≦ 2')).toMatchObject({ ok: true, op: 'le', target: 2 });
    expect(parseCheckText('1D6<=9')).toMatchObject({ ok: true, target: 6 });
  });
  it('只有算式時不帶判定；看不懂時 ok: false', () => {
    const r = parseCheckText('2D6');
    expect(r.ok && r.shape.code).toBe('2D6');
    expect(r.ok && r.op).toBeUndefined();
    expect(parseCheckText('x<=2').ok).toBe(false);
    expect(parseCheckText('1D6=3').ok).toBe(false);
  });
});

describe('擲骰的分布（固定種子，大量擲）', () => {
  it('1D100 ≤ 35 的命中率約 35%', () => {
    const rnd = seeded(1);
    const s = dice('1D100');
    let hits = 0;
    const N = 40000;
    for (let i = 0; i < N; i++) if (rollShape(s, rnd).value <= 35) hits++;
    expect(Math.abs(hits / N - 0.35)).toBeLessThan(0.01);
  });
  it('1D20 每一面約 5%，2D6 的 7 約 1/6', () => {
    const rnd = seeded(2);
    const N = 60000;
    const c20 = new Array(21).fill(0);
    for (let i = 0; i < N; i++) c20[rollShape(dice('1D20'), rnd).value]++;
    for (let v = 1; v <= 20; v++) expect(Math.abs(c20[v] / N - 0.05)).toBeLessThan(0.006);
    let sevens = 0;
    for (let i = 0; i < N; i++) if (rollShape(dice('2D6'), rnd).value === 7) sevens++;
    expect(Math.abs(sevens / N - 1 / 6)).toBeLessThan(0.008);
  });
  it('數量 2D4：2～8、平均約 5；1D4+2：3～6 各約 1/4', () => {
    const rnd = seeded(3);
    const N = 40000;
    let sum = 0;
    let lo = 99;
    let hi = 0;
    for (let i = 0; i < N; i++) {
      const r = rollCount('2D4', rnd);
      sum += r.count;
      lo = Math.min(lo, r.count);
      hi = Math.max(hi, r.count);
      expect(r.expr).toBe('2D4');
    }
    expect([lo, hi]).toEqual([2, 8]);
    expect(Math.abs(sum / N - 5)).toBeLessThan(0.03);
    const c = new Map<number, number>();
    for (let i = 0; i < N; i++) {
      const r = rollCount('1d4+2', rnd);
      c.set(r.count, (c.get(r.count) ?? 0) + 1);
    }
    expect([...c.keys()].sort()).toEqual([3, 4, 5, 6]);
    for (const n of c.values()) expect(Math.abs(n / N - 0.25)).toBeLessThan(0.01);
  });
  it('擲骰的明細與固定的亂數', () => {
    const r = rollShape(dice('2D6+1'), fixedRandom([randomForFace(3, 6), randomForFace(4, 6)]));
    expect(r).toEqual({ value: 8, detail: '2D6[3,4]+1' });
    expect(rollShape(dice('1D100'), fixedRandom([randomForFace(57, 100)]))).toEqual({
      value: 57,
      detail: '',
    });
  });
});

describe('遭遇表的骰子', () => {
  it('空白＝每列機率相同、D66、算式；看不懂 null', () => {
    expect(readTableDice('')).toEqual({ kind: 'uniform', code: '' });
    expect(readTableDice('d66')).toEqual({ kind: 'd66', code: 'D66' });
    expect(readTableDice('2d6')).toMatchObject({ kind: 'sum', code: '2D6' });
    expect(readTableDice('六面骰')).toBeNull();
  });
  it('可能的值', () => {
    const d66 = tableDiceValues(readTableDice('D66') as TableDice) as number[];
    expect(d66).toHaveLength(36);
    expect(d66.slice(0, 7)).toEqual([11, 12, 13, 14, 15, 16, 21]);
    expect(tableDiceValues(readTableDice('1D20') as TableDice)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1),
    );
    expect(tableDiceValues(readTableDice('') as TableDice)).toBeNull();
  });
  it('D66：第一顆是十位、第二顆是個位；36 種平均', () => {
    const td = readTableDice('D66') as TableDice;
    expect(rollTableDice(td, fixedRandom([randomForFace(3, 6), randomForFace(5, 6)]))).toEqual({
      value: 35,
      detail: 'D66[3,5]',
    });
    const rnd = seeded(4);
    const c = new Map<number, number>();
    const N = 36000;
    for (let i = 0; i < N; i++) {
      const v = rollTableDice(td, rnd)?.value as number;
      c.set(v, (c.get(v) ?? 0) + 1);
    }
    expect(c.size).toBe(36);
    for (const n of c.values()) expect(Math.abs(n / N - 1 / 36)).toBeLessThan(0.006);
  });
});

describe('骰值的範圍', () => {
  it('單一、範圍、相反、各種連字號、00＝100', () => {
    expect(parseRange('5')).toEqual({ lo: 5, hi: 5 });
    expect(parseRange('2-3')).toEqual({ lo: 2, hi: 3 });
    expect(parseRange('3-2')).toEqual({ lo: 2, hi: 3 });
    expect(parseRange('2～3')).toEqual({ lo: 2, hi: 3 });
    expect(parseRange('2 ~ 3')).toEqual({ lo: 2, hi: 3 });
    expect(parseRange('１－３')).toEqual({ lo: 1, hi: 3 });
    expect(parseRange('96-00')).toEqual({ lo: 96, hi: 100 });
  });
  it('空白、看不懂', () => {
    expect(parseRange('')).toBe('empty');
    expect(parseRange('  ')).toBe('empty');
    expect(parseRange('a')).toBeNull();
    expect(parseRange('1-2-3')).toBeNull();
  });
});

describe('數量（3.4）', () => {
  it('空白＝1、整數、算式；看不懂當成 1', () => {
    expect(rollCount('')).toEqual({ count: 1, expr: null, detail: '' });
    expect(rollCount('3')).toEqual({ count: 3, expr: null, detail: '' });
    expect(rollCount('0').count).toBe(1);
    expect(rollCount('5000').count).toBe(999);
    expect(readCount('abc').ok).toBe(false);
    expect(rollCount('abc')).toEqual({ count: 1, expr: null, detail: '' });
  });
  it('擲出 0 以下時算 1 隻', () => {
    const r = rollCount('1D4-5', fixedRandom([randomForFace(2, 4)]));
    expect(r).toMatchObject({ count: 1, expr: '1D4-5' });
  });
});
