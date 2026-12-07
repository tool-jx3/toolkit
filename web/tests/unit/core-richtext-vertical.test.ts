/**
 * core/richtext 的直書排版（layoutVertical，2026-12-07 線索道具產生器加的）：
 * 正立／轉 90°／縱中橫的判斷、沿著行的長度、換行（句讀不放行首、左括號不放行尾、英數字詞不拆開）、每段從新的一行開始、
 * 片段前後的留白、行尾的空白；以及搬到 breaks.ts 的換行規則（橫書的結果不變）。
 */
import { describe, expect, it } from 'vitest';
import {
  layoutVertical,
  NO_LINE_END,
  NO_LINE_START,
  plainDoc,
  type RichDoc,
  tcyScaleX,
  verticalOrient,
} from '@/core/richtext';

/** 假的量字：全形（中日韓）＝字級，半形＝0.5 × 字級 */
const SIZE = 10;
const measure = (t: string) =>
  Array.from(t).reduce((a, ch) => a + ((ch.codePointAt(0) ?? 0) < 0x100 ? SIZE * 0.5 : SIZE), 0);
const lay = (text: string, height: number, o: { tcy?: number; spacing?: number } = {}) =>
  layoutVertical(plainDoc(text), { height, size: SIZE, measure, ...o });
const texts = (cols: ReturnType<typeof lay>) =>
  cols.map((c) => c.cells.map((x) => x.text).join(''));

describe('直書：方向', () => {
  it('中文字、句讀正立；括號、破折號、刪節號、冒號轉 90°；半形英數轉 90°', () => {
    for (const ch of Array.from('字。，、！？．　')) expect(verticalOrient(ch)).toBe('upright');
    for (const ch of Array.from('「」『』（）《》—…～：；'))
      expect(verticalOrient(ch)).toBe('rotate');
    for (const ch of Array.from('Ab1 -')) expect(verticalOrient(ch)).toBe('rotate');
  });

  it('縱中橫：前後不是半形英數的一兩位數字合成一格；三位以上、跟英文連在一起的照樣轉 90°', () => {
    const [col] = lay('民國17年5月207號A12', 1000);
    const cells = col.cells.map((c) => [c.text, c.orient]);
    expect(cells).toContainEqual(['17', 'tcy']);
    expect(cells).toContainEqual(['5', 'tcy']);
    const at = cells.findIndex(([t]) => t === '2');
    expect(cells.slice(at, at + 3)).toEqual([
      ['2', 'rotate'],
      ['0', 'rotate'],
      ['7', 'rotate'],
    ]);
    expect(cells.slice(-3)).toEqual([
      ['A', 'rotate'],
      ['1', 'rotate'],
      ['2', 'rotate'],
    ]);
    /* 縱中橫佔一格（字級），不用 tcy 時逐字轉 */
    expect(col.cells.find((c) => c.text === '17')?.adv).toBe(SIZE);
    expect(lay('第12', 100, { tcy: 0 })[0].cells.map((c) => c.orient)).toEqual([
      'upright',
      'rotate',
      'rotate',
    ]);
  });

  it('沿著行的長度：正立與全形的轉 90° 佔字級、半形佔橫寫的寬；字距加在每一格後面', () => {
    const [col] = lay('字「Ab」', 1000, { spacing: 2 });
    expect(col.cells.map((c) => c.adv)).toEqual([12, 12, 7, 7, 12]);
    expect(col.cells.map((c) => c.y)).toEqual([0, 12, 24, 31, 38]);
    expect(col.length).toBe(50);
  });

  it('縱中橫的橫向壓縮：放不下字格的 0.92 時壓到剛好', () => {
    expect(tcyScaleX(5, 10)).toBe(1);
    expect(tcyScaleX(20, 10)).toBeCloseTo(0.46);
  });
});

describe('直書：換行', () => {
  it('超過行長就換到下一行（從右往左的第二行）；每一段從新的一行開始', () => {
    expect(texts(lay('一二三四五六七', 30))).toEqual(['一二三', '四五六', '七']);
    const cols = lay('一二\n三', 100);
    expect(texts(cols)).toEqual(['一二', '三']);
    expect(cols.map((c) => [c.line, c.last])).toEqual([
      [0, true],
      [1, true],
    ]);
  });

  it('句讀不放行首（連同前一個字換下去）、左括號不放行尾', () => {
    expect(texts(lay('一二三。四', 30))).toEqual(['一二', '三。四']);
    expect(texts(lay('一二「三」', 30))).toEqual(['一二', '「三」']);
  });

  it('英數字詞不拆開；比整行還長時才逐字切；空白掛在行尾', () => {
    expect(texts(lay('字 Hello 字', 35))).toEqual(['字 ', 'Hello ', '字']);
    expect(texts(lay('字 Hello 字', 40))).toEqual(['字 Hello ', '字']);
    expect(texts(lay('Abcdefghij', 20))).toEqual(['Abcd', 'efgh', 'ij']);
    /* 行尾的空白不算進長度 */
    const [first] = lay('字 Hello 字', 35);
    expect(first.length).toBe(10);
  });

  it('片段前後的留白（塗黑頭尾）：算進長度，字畫在留白之後', () => {
    const doc: RichDoc = {
      lines: [
        {
          runs: [
            { text: '甲', bold: false, color: '' },
            { text: '乙丙', bold: false, color: '', highlight: 'x' },
          ],
        },
      ],
    };
    const [col] = layoutVertical(doc, {
      height: 100,
      size: SIZE,
      measure,
      pad: (r) => (r.highlight ? { before: 3, after: 4 } : { before: 0, after: 0 }),
    });
    expect(col.cells.map((c) => [c.text, c.y, c.adv, c.before])).toEqual([
      ['甲', 0, 10, 0],
      ['乙', 10, 13, 3],
      ['丙', 23, 14, 0],
    ]);
  });

  it('空的段落是一個空行', () => {
    const cols = lay('一\n\n二', 100);
    expect(cols).toHaveLength(3);
    expect(cols[1].cells).toEqual([]);
  });
});

describe('換行規則搬到 breaks.ts（2026-12-07）', () => {
  it('匯出的禁則字照舊', () => {
    expect(NO_LINE_START.has('。')).toBe(true);
    expect(NO_LINE_START.has(')')).toBe(true);
    expect(NO_LINE_END.has('「')).toBe(true);
  });
});
