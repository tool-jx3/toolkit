/** 「我的隨機表」（core/rolltable）：機率、各種寫法互換、讀各工具存的表。 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  chances,
  fromLines,
  type RollTable,
  toBcdice,
  toDiced,
  toLines,
  toWeightedText,
  weightsOf,
} from '@/core/rolltable';
import { readTables } from '@/core/rolltable/shelf';
import { parseWeighted } from '@/core/weighted';
import { TABLE_DICE } from '@/tools/coc-dice/any-dice/model';
import { fillFrom, initialDoc as flower } from '@/tools/hex-flower/model';

const diced = (dice: string, ...rows: [string, string][]): RollTable => ({
  name: '天氣',
  dice,
  lines: rows.map(([range, text]) => ({ range, text, weight: 1 })),
});
const listed = (text: string): RollTable => ({
  name: '天氣',
  dice: '',
  lines: parseWeighted(text).map((w) => ({ range: '', ...w })),
});

describe('機率', () => {
  it('幾種組合', () => {
    expect(chances('2D6')!.get(7)).toBe(6);
    expect([...chances('d66')!.keys()]).toHaveLength(36);
    expect(chances('D8')!.size).toBe(8);
    expect(chances('1D6+1')).toBeNull();
    expect(chances('99D999')).toBeNull();
  });
  it('每行幾倍：約分，看不懂的當 1 倍', () => {
    expect(weightsOf(diced('1D6', ['1-2', 'a'], ['3', 'b'], ['4～6', 'c']))).toEqual([2, 1, 3]);
    expect(weightsOf(diced('2D6', ['2', 'a'], ['7', 'b']))).toEqual([1, 6]);
    expect(weightsOf(diced('奇怪', ['1', 'a'], ['2', 'b']))).toEqual([1, 1]);
    expect(weightsOf(listed('a *2\nb\nc *0.5'))).toEqual([4, 2, 1]);
  });
});
describe('換寫法', () => {
  it('一行一個加倍數，再讀回來一樣', () => {
    const t = toWeightedText(diced('1D6', ['1-3', '晴\n天'], ['4', '雨'], ['5-6', '雪']));
    expect(t).toBe('晴 天 *3\n雨\n雪 *2');
    expect(parseWeighted(t).map((w) => w.weight)).toEqual([3, 1, 2]);
  });
  it('原本的骰子工具收就照原本的', () => {
    const t = diced('d6', ['1-3', 'a'], ['4-6', 'b']);
    expect(toDiced(t, TABLE_DICE)).toEqual({
      dice: '1D6',
      lines: [
        { range: '1-3', text: 'a' },
        { range: '4-6', text: 'b' },
      ],
    });
  });
  it('換骰子：挑分得剛好的，分不剛好用 1D100', () => {
    expect(toDiced(listed('a\nb *2\nc'), TABLE_DICE)).toEqual({
      dice: '1D4',
      lines: [
        { range: '1', text: 'a' },
        { range: '2-3', text: 'b' },
        { range: '4', text: 'c' },
      ],
    });
    const seven = toDiced(listed('a\nb\nc\nd\ne\nf\ng'), TABLE_DICE);
    expect(seven.dice).toBe('1D100');
    expect(seven.lines[0]!.range).toBe('1-14');
    expect(seven.lines[6]!.range).toBe('87-100');
    expect(toDiced(listed('a\nb\nc\nd\ne\nf\ng')).dice).toBe('1D7');
  });
  it('BCDice 的寫法：每個骰值一行', () => {
    expect(toBcdice(diced('1D6', ['1-2', 'a'], ['3-6', 'b\nc']))).toBe(
      '天氣\n1D6\n1:a\n2:a\n3:b\\nc\n4:b\\nc\n5:b\\nc\n6:b\\nc',
    );
  });
  it('一行一個的文字：沒寫骰值的接在空著的地方', () => {
    const t = fromLines('x', '1D6', '3-4：雨\n晴\n陰');
    expect(t.lines.map((l) => l.range)).toEqual(['3-4', '1', '2']);
    expect(toLines(t.lines)).toBe('3-4：雨\n1：晴\n2：陰');
  });
});
describe('讀各工具存的表', () => {
  const m = new Map<string, string>();
  const save = (tool: string, data: unknown) =>
    m.set(`trpg-toolkit:${tool}`, JSON.stringify({ state: { data }, version: 1 }));
  beforeEach(() => {
    m.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null });
  });
  it('六個工具都讀得到，空的、自己的不列，壞掉的略過', () => {
    save('any-dice', {
      tables: [
        { name: 'A', dice: '1D4', rows: '晴\n雨' },
        { name: '空', rows: '' },
      ],
    });
    save('table-buttons', {
      tables: [{ name: 'B', dice: '1D6', rows: [{ range: '1-6', text: 'x' }] }],
    });
    save('explore-turns', {
      tables: [
        {
          name: 'C',
          dice: '1D6',
          rows: [{ roll: '1', name: '哥布林', count: '1D4', note: '埋伏' }],
        },
      ],
    });
    save('solo-oracle', { tables: [{ name: 'D', list: '門\n信 *2' }] });
    save('spin-wheel', { title: 'E', list: '甲\n乙' });
    save('fantasy-gen', { customs: [{ text: '範本\n  {人物}來了\n人物\n  船夫 ^2\n  鎮長\n' }] });
    const got = readTables();
    expect(got.map((t) => [t.from, t.name])).toEqual([
      ['any-dice', 'A'],
      ['table-buttons', 'B'],
      ['explore-turns', 'C'],
      ['solo-oracle', 'D'],
      ['spin-wheel', 'E'],
      ['fantasy-gen', '人物'],
    ]);
    expect(got[2]!.lines[0]!.text).toBe('哥布林 ×1D4：埋伏');
    expect(weightsOf(got[5]!)).toEqual([2, 1]);
    expect(readTables('any-dice')).toHaveLength(5);
    m.set('trpg-toolkit:spin-wheel', '{');
    expect(readTables()).toHaveLength(5);
  });
});

describe('命運六角花', () => {
  it('十九格都有字：每項至少一格，機會大的佔比較多格', () => {
    const d = flower();
    fillFrom(d, listed('晴\n雨 *3\n雪'));
    const n = (x: string) => d.cells.filter((c) => c.text === x).length;
    expect([n('晴'), n('雨'), n('雪')]).toEqual([4, 11, 4]);
    expect(d.title).toBe('天氣');
    fillFrom(d, listed(Array.from({ length: 30 }, (_, i) => `第${i}`).join('\n')));
    expect(d.cells.map((c) => c.text)).toEqual(Array.from({ length: 19 }, (_, i) => `第${i}`));
  });
});
