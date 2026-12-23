/** 動態圖表產生器：刻度、曲線、分配、貼上的表格、讀回來一模一樣、每一種圖表每個時間點都畫得出來 */
import { describe, expect, it } from 'vitest';
import { type Picture, pictureSvg } from '@/core/vector';
import {
  chartAt,
  durationOf,
  MORPH,
  problem,
  publicPicture,
  tableText,
  truePicture,
} from '@/tools/chart-maker/art';
import {
  addCol,
  addRow,
  type ChartDoc,
  FILLS,
  initialDoc,
  KINDS,
  LOOKS,
  MAX_COLS,
  MAX_ROWS,
  normalize,
  pasteBlock,
  removeCol,
  removeRow,
  SIZES,
  STACKS,
  setGrid,
  transpose,
} from '@/tools/chart-maker/model';
import { valueAt } from '@/tools/chart-maker/paint';
import {
  allocate,
  CURVES,
  curveTo,
  curveY,
  formatNumber,
  grown,
  lineFloor,
  niceScale,
  ORDERS,
  parseGrid,
  parseValue,
  ranks,
  revealRanges,
  segments,
  smoothRanks,
  spread,
  squarify,
} from '@/tools/chart-maker/rules';
import { SAMPLES } from '@/tools/chart-maker/samples';

const sum = (l: readonly number[]) => l.reduce((a, b) => a + b, 0);
const fine = (p: Picture) => {
  expect(p.items.length).toBeGreaterThan(0);
  expect(pictureSvg(p)).not.toMatch(/NaN|Infinity|undefined|null/);
};
const texts = (p: Picture): string => pictureSvg(p).replace(/<[^>]+>/g, '|');

describe('刻度', () => {
  it('間隔是 1、2、5 的倍數，蓋住所有的數字', () => {
    expect(niceScale(0, 47).ticks).toEqual([0, 10, 20, 30, 40, 50]);
    expect(niceScale(0, 0.7).ticks.at(-1)).toBeGreaterThanOrEqual(0.7);
    for (const [a, b] of [
      [0, 1],
      [-13, 88],
      [0, 123456],
      [5, 5],
      [-4, -4],
      [0, 0],
    ] as const) {
      const s = niceScale(a, b);
      expect(s.min).toBeLessThanOrEqual(a);
      expect(s.max).toBeGreaterThanOrEqual(b);
      expect(s.max).toBeGreaterThan(s.min);
      expect(s.ticks.length).toBeLessThan(14);
    }
  });
  it('自己定範圍時不會超出去', () => {
    const s = niceScale(3, 97, 5, true);
    expect([s.min, s.max]).toEqual([3, 97]);
    expect(s.ticks.every((v) => v >= 3 && v <= 97)).toBe(true);
  });
  it('折線：數字都擠在上面時不從 0 開始', () => {
    expect(lineFloor(81, 97)).toBe(81);
    expect(lineFloor(3, 80)).toBe(0);
    expect(lineFloor(-5, 80)).toBe(-5);
  });
  it('數字的寫法', () => {
    expect(formatNumber(1234.56, 1)).toBe('1,234.6');
    expect(formatNumber(-0.001, 0)).toBe('0');
  });
});

describe('進場', () => {
  it.each(ORDERS)('%s：一開始是 0、最後都長滿，中間不會倒退', (order) => {
    for (let i = 0; i < 7; i++) {
      expect(grown(i, 7, 0, order)).toBe(0);
      expect(grown(i, 7, 1, order)).toBe(1);
      let last = 0;
      for (let p = 0; p <= 1.001; p += 0.05) {
        const g = grown(i, 7, p, order);
        expect(g).toBeGreaterThanOrEqual(last);
        last = g;
      }
    }
    expect(sum(revealRanges(1, order).map(([a, b]) => b - a))).toBeCloseTo(1);
  });
  it('從頭到尾、從尾到頭、從中間的先後', () => {
    expect(grown(0, 5, 0.3, 'forward')).toBeGreaterThan(grown(4, 5, 0.3, 'forward'));
    expect(grown(0, 5, 0.3, 'backward')).toBeLessThan(grown(4, 5, 0.3, 'backward'));
    expect(grown(2, 5, 0.3, 'center')).toBeGreaterThan(grown(0, 5, 0.3, 'center'));
    expect(grown(2, 5, 0.3, 'edges')).toBeLessThan(grown(0, 5, 0.3, 'edges'));
  });
});

describe('曲線', () => {
  const pts = [
    [0, 10],
    [10, 50],
    [20, 50],
    [30, 5],
  ] as const;
  it.each(CURVES)('%s 經過每一點，而且不會衝過頭', (curve) => {
    expect(curveTo(pts, curve)).not.toMatch(/NaN/);
    for (const [x, y] of pts.filter((p) => curve !== 'step' || p[0] === 30))
      expect(curveY(pts, curve, x)).toBeCloseTo(y, 1);
    for (let x = 0; x <= 30; x += 0.5) {
      const y = curveY(pts, curve, x)!;
      expect(y).toBeGreaterThanOrEqual(5 - 1e-6);
      expect(y).toBeLessThanOrEqual(50 + 1e-6);
    }
    expect(curveY(pts, curve, 31)).toBeNull();
  });
  it('空格把線斷開', () => {
    expect(segments([[0, 1], null, [2, 1], [3, 1], null]).map((s) => s.length)).toEqual([1, 2]);
  });
});

describe('分配與排法', () => {
  it('方格加起來一定是 100', () => {
    expect(allocate([1, 1, 1], 100)).toEqual([34, 33, 33]);
    expect(sum(allocate([94, 6, 0.4, 7.7], 100))).toBe(100);
    expect(allocate([0, -3], 100)).toEqual([0, 0]);
  });
  it('區塊的面積照比例、都在範圍裡、不重疊', () => {
    const v = [340, 210, 165, 0, 120, 185, 3];
    const box = { x: 10, y: 20, w: 600, h: 300 };
    const r = squarify(v, box);
    r.forEach((b, i) => {
      expect(b.w * b.h).toBeCloseTo((v[i]! / sum(v)) * 180000, 0);
      if (!v[i]) return;
      expect(b.x).toBeGreaterThanOrEqual(10 - 1e-6);
      expect(b.x + b.w).toBeLessThanOrEqual(610 + 1e-6);
      expect(b.y + b.h).toBeLessThanOrEqual(320 + 1e-6);
      r.forEach((c, k) => {
        if (k <= i || !v[k]) return;
        const w = Math.min(b.x + b.w, c.x + c.w) - Math.max(b.x, c.x);
        const h = Math.min(b.y + b.h, c.y + c.h) - Math.max(b.y, c.y);
        expect(w > 1e-6 && h > 1e-6).toBe(false);
      });
    });
  });
  it('名次：一樣大照原本的順序；超車時慢慢換', () => {
    expect(ranks([5, 9, 5])).toEqual([1, 0, 2]);
    const at = (t: number) => [10, 9 + t * 2];
    expect(smoothRanks(at, 0)).toEqual([0, 1]);
    const mid = smoothRanks(at, 0.7);
    expect(mid[0]).toBeGreaterThan(0);
    expect(mid[0]).toBeLessThan(1);
    expect(smoothRanks(at, 1)[1]).toBeCloseTo(0);
  });
  it('重疊的字推開，順序不變、不超出範圍', () => {
    const y = spread([50, 51, 49, 100], 20, 0, 100);
    expect(y[2]!).toBeLessThan(y[0]!);
    const s = [...y].sort((a, b) => a - b);
    for (let i = 1; i < s.length; i++) expect(s[i]! - s[i - 1]!).toBeGreaterThanOrEqual(20 - 1e-6);
    expect(Math.max(...y)).toBeLessThanOrEqual(100);
    expect(Math.min(...spread(Array(9).fill(5), 20, 0, 40))).toBeGreaterThanOrEqual(-1e-6);
  });
});

describe('貼上的表格', () => {
  it('數字的寫法', () => {
    expect(parseValue(' 1,234 ')).toBe(1234);
    expect(parseValue('５０％')).toBe(50);
    expect(parseValue('−3.5')).toBe(-3.5);
    expect(parseValue('')).toBeNull();
    expect(parseValue('abc')).toBeNull();
  });
  it('有標題列與名稱欄', () => {
    expect(parseGrid('\t票數\t得票率\n甲\t1,200\t40%\n乙\t\t60%', 24, 12)).toEqual({
      cols: ['票數', '得票率'],
      rows: [
        { name: '甲', values: [1200, 40] },
        { name: '乙', values: [null, 60] },
      ],
    });
  });
  it('沒有標題、只有一欄數字、逗號分開的', () => {
    expect(parseGrid('3\n5', 24, 12)).toEqual({
      cols: ['數列 1'],
      rows: [
        { name: '第 1 筆', values: [3] },
        { name: '第 2 筆', values: [5] },
      ],
    });
    expect(parseGrid('甲,3\n乙,5', 24, 12)?.rows.map((r) => r.name)).toEqual(['甲', '乙']);
    expect(parseGrid('年,人\n1990,3\n2000,5', 24, 12)?.cols).toEqual(['人']);
    expect(parseGrid('  \n', 24, 12)).toBeNull();
  });
  it('複製出去的文字再貼回來是同一張表', () => {
    const d = initialDoc();
    const g = parseGrid(tableText(d, 0), MAX_ROWS, MAX_COLS)!;
    const e = initialDoc();
    setGrid(e, g);
    expect(e.cols.map((c) => c.values)).toEqual(d.cols.map((c) => c.values));
    expect(e.rows.map((r) => r.name)).toEqual(d.rows.map((r) => r.name));
    expect(e.cols.map((c) => c.line)).toEqual([false, true]);
    expect(tableText(d, 1)).toContain('十月\t47\t9');
  });
});

describe('改表格', () => {
  const same = (d: ChartDoc) =>
    d.cols.every((c) => c.values.length === d.rows.length && c.after.length === d.rows.length);
  it('加、刪、對調之後每一欄都和列數一樣長', () => {
    const d = initialDoc();
    addRow(d);
    addCol(d);
    removeRow(d, 0);
    expect(same(d)).toBe(true);
    const before = structuredClone(d.cols.map((c) => c.values));
    expect(transpose(d)).toBe(true);
    expect(same(d)).toBe(true);
    expect(transpose(d)).toBe(true);
    expect(d.cols.map((c) => c.values)).toEqual(before);
    removeCol(d, 0);
    removeCol(d, 0);
    removeCol(d, 0);
    expect(d.cols).toHaveLength(1);
  });
  it('刪掉標記的那一列就沒有標記', () => {
    const d = initialDoc();
    removeRow(d, 9);
    expect(d.mark.row).toBe('');
  });
  it('太多列不能對調', () => {
    const d = initialDoc();
    while (d.rows.length <= MAX_COLS) addRow(d);
    expect(transpose(d)).toBe(false);
  });
  it('貼一塊數字：不夠的列與欄自動加，到上限為止', () => {
    const d = initialDoc();
    pasteBlock(d, 'values', 9, 1, [
      [1, 2],
      [3, null],
    ]);
    expect([d.rows.length, d.cols.length]).toEqual([11, 3]);
    expect(d.cols[1]!.values.slice(9)).toEqual([1, 3]);
    expect(d.cols[2]!.values.slice(9)).toEqual([2, null]);
    pasteBlock(d, 'values', 0, 0, Array(99).fill(Array(99).fill(1)));
    expect([d.rows.length, d.cols.length]).toEqual([MAX_ROWS, MAX_COLS]);
    expect(same(d)).toBe(true);
  });
});

describe('存檔', () => {
  it('存了再讀回來一模一樣，範例也是', () => {
    for (const d of [initialDoc(), ...SAMPLES.map((s) => s.doc)]) {
      const j = JSON.parse(JSON.stringify(d));
      expect(normalize(j)).toEqual(j);
    }
  });
  const spoil = (v: unknown, bad: unknown): unknown => {
    if (Array.isArray(v)) return [...v.map((x) => spoil(x, bad)), bad];
    if (v && typeof v === 'object')
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoil(x, bad)]));
    return bad;
  };
  it.each([null, 'x', -1, Number.NaN, 1e300, [], {}])('壞資料 %j 也畫得出來', (bad) => {
    const d = normalize(spoil(initialDoc(), bad));
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    for (const kind of KINDS) fine(truePicture({ ...d, kind }));
  });
});

describe('公開的數字與真正的數字', () => {
  const d = initialDoc();
  it('空白的格子和公開的一樣；關掉就不會用到', () => {
    expect(valueAt(d, d.cols[0], 9, 0)).toBe(5);
    expect(valueAt(d, d.cols[0], 9, 1)).toBe(47);
    expect(valueAt(d, d.cols[1], 9, 1)).toBe(9);
    expect(valueAt({ ...d, twist: { ...d.twist, on: false } }, d.cols[0], 9, 1)).toBe(5);
  });
  it('換之前看不到任何一個真正的數字與標題', () => {
    const before = texts(chartAt(d, d.intro + d.twist.wait));
    expect(before).toContain(d.title);
    expect(before).not.toContain(d.twist.title);
    expect(before).not.toContain('|47|');
    expect(before).not.toContain('|50|');
    expect(texts(publicPicture(d))).not.toContain('|47|');
    const after = texts(truePicture(d));
    expect(after).toContain(d.twist.title);
    expect(after).toContain('|47|');
    expect(after).not.toContain(d.title);
  });
  it('長度＝長出來＋等＋變＋停', () => {
    expect(durationOf(d)).toBeCloseTo(2.5 + 2 + MORPH + 2.5);
  });
});

describe('每一種圖表', () => {
  it('範例蓋住全部的種類，而且都畫得出來', () => {
    expect(new Set(SAMPLES.map((s) => s.doc.kind)).size).toBe(KINDS.length);
    for (const s of SAMPLES) {
      expect(problem(s.doc), s.id).toBe('');
      const T = durationOf(s.doc);
      for (let i = 0; i <= 12; i++) fine(chartAt(s.doc, (T * i) / 12));
    }
  });
  it.each(KINDS)('%s：每種風格、大小、填色、疊法', (kind) => {
    const base = SAMPLES.find((s) => s.doc.kind === kind)!.doc;
    LOOKS.forEach((look, i) => {
      fine(
        truePicture({
          ...base,
          look,
          size: SIZES[i % SIZES.length]!,
          fill: FILLS[i % FILLS.length]!,
          stack: STACKS[i % STACKS.length]!,
          curve: CURVES[i % CURVES.length]!,
          order: ORDERS[i % ORDERS.length]!,
          sort: i % 2 === 0,
          half: i % 2 === 1,
          rightAxis: i % 2 === 1,
          auto: i % 3 !== 0,
          clear: i === 4,
        }),
      );
    });
  });
  it.each(KINDS)('%s：一格、最多格、全部是 0、有負的、沒有數字', (kind) => {
    const one = { ...initialDoc(), kind };
    one.rows = one.rows.slice(0, 1);
    one.cols = [{ ...one.cols[0]!, values: [3], after: [null] }];
    fine(truePicture(one));
    const many = { ...initialDoc(), kind };
    pasteBlock(
      many,
      'values',
      0,
      0,
      Array.from({ length: MAX_ROWS }, (_, r) =>
        Array.from({ length: MAX_COLS }, (_, c) => ((r * 7 + c * 13) % 29) - 6),
      ),
    );
    fine(chartAt(many, 1));
    fine(truePicture(many));
    for (const v of [0, null, -5]) {
      const d = { ...initialDoc(), kind };
      d.cols = d.cols.map((c) => ({
        ...c,
        values: c.values.map(() => v),
        after: c.after.map(() => null),
      }));
      fine(truePicture(d));
    }
  });
  it('圓餅最後一塊很小，掃完的時候名稱也整個出來', () => {
    const d: ChartDoc = { ...initialDoc(), kind: 'pie' };
    const rows = [60, 39, 1].map((v, i) => ({ name: `第 ${i} 塊`, values: [v] }));
    setGrid(d, { cols: ['人'], rows });
    const seen = new Map<string, number>();
    const walk = (list: Picture['items'], o: number) => {
      for (const it of list) {
        const now = o * (it.opacity ?? 1);
        if (it.type === 'group') walk(it.items, now);
        else if (it.type === 'text') seen.set(it.text, now);
      }
    };
    walk(publicPicture(d).items, 1);
    expect(seen.get('第 2 塊')).toBeGreaterThan(0);
    expect(seen.get('第 2 塊')).toBeCloseTo(seen.get('第 0 塊')!, 5);
  });
  it('缺列或缺欄時說清楚', () => {
    const d = initialDoc();
    expect(problem({ ...d, kind: 'radar', rows: d.rows.slice(0, 2) })).toContain('三列');
    expect(problem({ ...d, kind: 'slope', cols: d.cols.slice(0, 1) })).toContain('兩欄');
    expect(problem({ ...d, kind: 'race', cols: d.cols.slice(0, 1) })).toContain('兩欄');
  });
  it('不要背景時只有圖表', () => {
    const d = initialDoc();
    expect(publicPicture({ ...d, clear: true }).items.length).toBeLessThan(
      publicPicture(d).items.length,
    );
    expect(publicPicture({ ...d, clear: true }).background).toBeUndefined();
  });
});
