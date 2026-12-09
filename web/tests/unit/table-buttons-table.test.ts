/**
 * 隨機表按鈕產生器：骰子算式、骰值的範圍、檢查、`/roll-table` 指令、讀入（規格 3.1～3.3）。
 */
import { describe, expect, it } from 'vitest';
import {
  type DiceSpec,
  isOutcome,
  outcomeProbabilities,
  parseDice,
  rollDice,
} from '@/tools/table-buttons/dice';
import { normalizeDoc, type RollRow } from '@/tools/table-buttons/model';
import {
  checkTable,
  commandName,
  commandText,
  escapeResult,
  formatValues,
  mergeRows,
  missingRows,
  parseImport,
  parseRange,
  rollResultText,
  sortRows,
} from '@/tools/table-buttons/table';

const rows = (list: [string, string][]): RollRow[] =>
  list.map(([range, text], i) => ({ id: `r${i}`, range, text }));
const table = (dice: string, list: [string, string][], name = '天氣') => ({
  name,
  dice,
  rows: rows(list),
});
const spec = (t: string) => parseDice(t) as DiceSpec;

describe('骰子算式（3.1）', () => {
  it('NDM：整理寫法、骰值範圍', () => {
    expect(spec('1D6')).toMatchObject({ code: '1D6', min: 1, max: 6, kind: 'sum' });
    expect(spec('2d6').outcomes).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(spec('１Ｄ１００').code).toBe('1D100');
    expect(spec(' 3 d 6 ').code).toBe('3D6');
    expect(spec('D20').code).toBe('1D20');
    expect(spec('1D1000').outcomes).toHaveLength(1000);
    expect(spec('1D1').outcomes).toEqual([1]);
  });

  it('看不懂或超過上限：null', () => {
    for (const t of ['', 'abc', '0D6', '1D0', '2D1000', '101D2', '1D1001', '2D6+1', 'D', '1d']) {
      expect(parseDice(t), t).toBeNull();
    }
  });

  it('D66 的四種', () => {
    expect(spec('d66').outcomes).toHaveLength(36);
    expect(spec('D66N').code).toBe('D66N');
    const asc = spec('D66A');
    expect(asc.outcomes).toHaveLength(21);
    expect(asc.outcomes.every((v) => Math.floor(v / 10) <= v % 10)).toBe(true);
    expect(spec('D66S').outcomes).toEqual(asc.outcomes);
    const desc = spec('d66d');
    expect(desc.outcomes).toHaveLength(21);
    expect(desc.outcomes.every((v) => Math.floor(v / 10) >= v % 10)).toBe(true);
    expect(isOutcome(spec('D66'), 17)).toBe(false);
    expect(isOutcome(asc, 21)).toBe(false);
    expect(isOutcome(desc, 21)).toBe(true);
  });

  it('機率：2D6 的 7 是 6/36、和是 1；D66A 同點 1/36、其他 2/36', () => {
    const p = outcomeProbabilities(spec('2D6'));
    expect(p.get(7)).toBeCloseTo(6 / 36, 12);
    expect(p.get(2)).toBeCloseTo(1 / 36, 12);
    const sum = (m: Map<number, number>) => [...m.values()].reduce((s, v) => s + v, 0);
    expect(sum(p)).toBeCloseTo(1, 12);
    const a = outcomeProbabilities(spec('D66A'));
    expect(a.get(11)).toBeCloseTo(1 / 36, 12);
    expect(a.get(12)).toBeCloseTo(2 / 36, 12);
    expect(sum(a)).toBeCloseTo(1, 12);
    expect(sum(outcomeProbabilities(spec('10D100')))).toBeCloseTo(1, 9);
  });

  it('擲骰：NDM 是和；D66A 小的當十位、D66D 大的當十位', () => {
    const seq = (vals: number[]) => {
      let i = 0;
      return () => (vals[i++ % vals.length] - 1) / 6 + 0.01;
    };
    expect(rollDice(spec('2D6'), seq([3, 5]))).toEqual({ dice: [3, 5], value: 8 });
    expect(rollDice(spec('D66'), seq([5, 2])).value).toBe(52);
    expect(rollDice(spec('D66A'), seq([5, 2])).value).toBe(25);
    expect(rollDice(spec('D66D'), seq([2, 5])).value).toBe(52);
    for (let i = 0; i < 200; i++) {
      const r = rollDice(spec('3D6'));
      expect(r.value).toBeGreaterThanOrEqual(3);
      expect(r.value).toBeLessThanOrEqual(18);
    }
  });
});

describe('骰值的範圍（3.1）', () => {
  it('數字、範圍、全形、各種連接號', () => {
    expect(parseRange('3')).toEqual({ ok: true, from: 3, to: 3 });
    for (const t of ['1-3', '1〜3', '１～３', '1 - 3', '1–3', '1~3', '01-03', '1－3']) {
      expect(parseRange(t), t).toEqual({ ok: true, from: 1, to: 3 });
    }
  });
  it('錯誤：空白、看不懂、寫反、太大', () => {
    expect(parseRange(' ')).toEqual({ ok: false, reason: 'empty' });
    expect(parseRange('a')).toEqual({ ok: false, reason: 'syntax' });
    expect(parseRange('1,2')).toEqual({ ok: false, reason: 'syntax' });
    expect(parseRange('3-1')).toEqual({ ok: false, reason: 'reversed' });
    expect(parseRange('1-2000')).toEqual({ ok: false, reason: 'too-wide' });
  });
  it('骰值清單的寫法：連續的合成範圍（D66 依擲得出來的順序）', () => {
    expect(formatValues([5, 1, 2, 3, 9])).toBe('1～3、5、9');
    expect(formatValues([16, 21, 22], spec('D66'))).toBe('16～22');
  });
});

describe('檢查（3.1、F15）', () => {
  it('完整的 1D6：沒有問題、每列的機率', () => {
    const c = checkTable(
      table('1D6', [
        ['1-3', 'a'],
        ['4', 'b'],
        ['5-6', 'c'],
      ]),
    );
    expect(c.ok).toBe(true);
    expect(c.issues).toEqual([]);
    expect(c.rows.map((r) => r.prob)).toEqual([0.5, 1 / 6, 1 / 3]);
  });

  it('缺少、重複、超出範圍', () => {
    const c = checkTable(
      table('1D6', [
        ['1-3', 'a'],
        ['3-4', 'b'],
        ['7', 'c'],
      ]),
    );
    expect(c.ok).toBe(false);
    const codes = c.issues.map((i) => [i.code, i.row ?? null, i.values ?? null, i.other ?? null]);
    expect(codes).toContainEqual(['duplicate', 2, [3], 1]);
    expect(codes).toContainEqual(['outside', 3, [7], null]);
    expect(codes).toContainEqual(['missing', null, [5, 6], null]);
    /* 重複的那個骰值算在第一列 */
    expect(c.rows[1].prob).toBeCloseTo(1 / 6, 12);
  });

  it('列的錯誤、骰子算式看不懂、沒有列', () => {
    const c = checkTable(
      table('1D6', [
        ['', 'a'],
        ['x', 'b'],
        ['6-1', 'c'],
      ]),
    );
    expect(c.issues.map((i) => i.code)).toEqual(
      expect.arrayContaining(['range-empty', 'range-syntax', 'range-reversed', 'missing']),
    );
    expect(checkTable(table('2D6+1', [['2', 'a']])).issues[0].code).toBe('dice');
    expect(checkTable(table('1D6', [])).issues.map((i) => i.code)).toContain('no-rows');
  });

  it('提醒（不擋匯出）：結果空白、表名空白；錯誤排在提醒前面', () => {
    const c = checkTable(
      table(
        '1D2',
        [
          ['1', 'a'],
          ['2', ' '],
        ],
        '',
      ),
    );
    expect(c.ok).toBe(true);
    expect(c.issues.map((i) => [i.level, i.code])).toEqual([
      ['warning', 'empty-name'],
      ['warning', 'empty-text'],
    ]);
    const d = checkTable(table('1D3', [['1', '']], ''));
    expect(d.issues[0].level).toBe('error');
  });

  it('D66：範圍中間擲不出的數字略過；端點擲不出時算超出', () => {
    const list: [string, string][] = [
      ['11-16', 'a'],
      ['21-36', 'b'],
      ['41-66', 'c'],
    ];
    expect(checkTable(table('D66', list)).ok).toBe(true);
    const bad = checkTable(table('D66', [...list.slice(0, 2), ['41-67', 'c']]));
    expect(bad.issues.find((i) => i.code === 'outside')?.values).toEqual([67]);
    const asc = checkTable(table('D66A', [['11-66', 'x']]));
    expect(asc.ok).toBe(true);
    expect(asc.rows[0].values).toHaveLength(21);
  });
});

describe('指令（3.2）', () => {
  it('範圍展開成每個骰值一行、由小到大；換行寫成 \\n；去頭尾空白', () => {
    const t = table('1d6', [
      ['5-6', '  雷雨\r\n停電  '],
      ['1-3', '晴'],
      ['4', '雨'],
    ]);
    expect(commandText(t)).toBe(
      [
        '/roll-table',
        '天氣',
        '1D6',
        '1:晴',
        '2:晴',
        '3:晴',
        '4:雨',
        '5:雷雨\\n停電',
        '6:雷雨\\n停電',
      ].join('\n'),
    );
  });
  it('表名空白時「表」；有錯誤時 null', () => {
    expect(
      commandText(
        table(
          '1D2',
          [
            ['1', 'a'],
            ['2', 'b'],
          ],
          ' ',
        ),
      ),
    ).toBe('/roll-table\n表\n1D2\n1:a\n2:b');
    expect(commandText(table('1D3', [['1', 'a']]))).toBeNull();
  });
  it('單一骰值時和 scenario-editor 的 roll-table 輸出相同', () => {
    /* scenario-editor：「/roll-table\n名稱\n骰子算式\n骰值:結果」，結果的換行寫成 \n */
    expect(
      commandText(
        table(
          '1D2',
          [
            ['1', '甲\n乙'],
            ['2', '丙'],
          ],
          '表名',
        ),
      ),
    ).toBe('/roll-table\n表名\n1D2\n1:甲\\n乙\n2:丙');
  });
  it('試擲的結果文字', () => {
    expect(rollResultText('天氣', 4, '雨\n大雨')).toBe('天氣(4) ＞ 雨\n大雨');
    expect(escapeResult(' a\nb ')).toBe('a\\nb');
  });
});

describe('換行字元（3.2，BCDice 的 /R/）', () => {
  const BREAKS = ['\r\n', '\r', '\n', '\v', '\f', '\u0085', '\u2028', '\u2029'];

  it('結果裡的每一種換行都寫成 \\n；表名的換成空白（連續的算一個）', () => {
    for (const br of BREAKS) {
      expect(escapeResult(`甲${br}乙`), JSON.stringify(br)).toBe('甲\\n乙');
      expect(commandName(`天${br}氣`), JSON.stringify(br)).toBe('天 氣');
    }
    expect(escapeResult('a\u2028b\u2029c\vd\fe\u0085f\rg')).toBe('a\\nb\\nc\\nd\\ne\\nf\\ng');
    expect(commandName('A\u2029\r\nB')).toBe('A B');
    expect(escapeResult('\u2028前後\u2029')).toBe('前後');
  });

  it('指令裡沒有任何換行字元留在一行之內；讀入再產生一致', () => {
    const t = table(
      '1D3',
      [
        ['1', '一\u2028二'],
        ['2', '三\u2029四\v五'],
        ['3', '六\u0085七\f八\r九'],
      ],
      '表\u2028名',
    );
    const cmd = commandText(t) as string;
    for (const line of cmd.split('\n')) expect(line).not.toMatch(/[\r\v\f\u0085\u2028\u2029]/);
    expect(cmd.split('\n').slice(0, 3)).toEqual(['/roll-table', '表 名', '1D3']);
    expect(cmd).toContain('2:三\\n四\\n五');
    const back = parseImport(cmd, '讀入').tables[0];
    expect(back.name).toBe('表 名');
    expect(back.rows[1].text).toBe('三\n四\n五');
    const again = commandText({
      name: back.name,
      dice: back.dice,
      rows: rows(back.rows.map((r) => [r.range, r.text])),
    });
    expect(again).toBe(cmd);
  });

  it('貼上的文字用這些字元分行時也照 BCDice 切行', () => {
    const r = parseImport('/roll-table\u2028A\u20291D2\u00851:x\v2:y', '讀入');
    expect(r.errors).toEqual([]);
    expect(r.tables[0]).toMatchObject({ name: 'A', dice: '1D2' });
    expect(r.tables[0].rows).toEqual([
      { range: '1', text: 'x' },
      { range: '2', text: 'y' },
    ]);
  });

  it('自己打的 \\n（反斜線加 n）在指令裡照舊，讀入時變成換行，往返一致', () => {
    const t = table('1D2', [
      ['1', '甲\\n乙'],
      ['2', '丙'],
    ]);
    const cmd = commandText(t) as string;
    expect(cmd).toContain('1:甲\\n乙');
    const back = parseImport(cmd, '讀入').tables[0];
    expect(back.rows[0].text).toBe('甲\n乙');
    expect(
      commandText({
        name: back.name,
        dice: back.dice,
        rows: rows(back.rows.map((r) => [r.range, r.text])),
      }),
    ).toBe(cmd);
  });

  it('存檔整理：表名、按鈕上的字、副標的換行換成空白；結果的換行統一成 LF', () => {
    const d = normalizeDoc({
      tables: [
        {
          id: 'a',
          name: '天\u2028氣',
          label: 'x\u2029y',
          sub: 'p\vq',
          dice: '1D2',
          rows: [{ id: 'r', range: '1-2', text: 'm\u2028n\r\no' }],
        },
      ],
    });
    expect(d.tables[0].name).toBe('天 氣');
    expect(d.tables[0].label).toBe('x y');
    expect(d.tables[0].sub).toBe('p q');
    expect(d.tables[0].rows[0].text).toBe('m\nn\no');
  });
});

describe('讀入（3.3）', () => {
  it('指令讀回來：連續、結果相同的骰值合成範圍；\\n 換回換行；再產生的指令相同', () => {
    const t = table('2D6', [
      ['2-6', '甲\n乙'],
      ['7', '丙'],
      ['8-12', '丁'],
    ]);
    const cmd = commandText(t) as string;
    const r = parseImport(cmd, '讀入');
    expect(r.errors).toEqual([]);
    expect(r.tables).toHaveLength(1);
    expect(r.tables[0]).toMatchObject({ name: '天氣', dice: '2D6' });
    expect(r.tables[0].rows).toEqual([
      { range: '2-6', text: '甲\n乙' },
      { range: '7', text: '丙' },
      { range: '8-12', text: '丁' },
    ]);
    expect(
      commandText({
        name: '天氣',
        dice: '2D6',
        rows: rows(r.tables[0].rows.map((x) => [x.range, x.text])),
      }),
    ).toBe(cmd);
  });

  it('好幾張指令、沒有 /roll-table 行的寫法、全形冒號、範圍、CRLF、BOM', () => {
    const text = '﻿/roll-table\r\nA\r\n1D2\r\n1:a\r\n2:b\r\n\r\n/roll-table\nB\nd66a\n11-66：x\n';
    const r = parseImport(text, '讀入');
    expect(r.tables.map((t) => [t.name, t.dice, t.rows.length])).toEqual([
      ['A', '1D2', 2],
      ['B', 'D66A', 1],
    ]);
    const plain = parseImport('天氣\n1D3\n1-2:晴\n3：雨', '讀入');
    expect(plain.tables[0].rows).toEqual([
      { range: '1-2', text: '晴' },
      { range: '3', text: '雨' },
    ]);
  });

  it('choice 與一行一個項目 → 1D 項目數', () => {
    expect(parseImport('choice[紅, 藍,綠]', '選').tables[0]).toMatchObject({
      name: '選',
      dice: '1D3',
      rows: [
        { range: '1', text: '紅' },
        { range: '2', text: '藍' },
        { range: '3', text: '綠' },
      ],
    });
    expect(parseImport('choice(甲,乙)', '選').tables[0].dice).toBe('1D2');
    expect(parseImport('choice 甲 乙 丙', '選').tables[0].dice).toBe('1D3');
    const list = parseImport('蘋果\n\n香蕉\n芭樂\n', '清單');
    expect(list.tables[0]).toMatchObject({ name: '清單', dice: '1D3' });
  });

  it('讀不懂的地方：第幾行', () => {
    const r = parseImport('/roll-table\nA\n1D3\n1:a\n這行不對\n3:c', '讀入');
    expect(r.tables).toEqual([]);
    expect(r.errors).toEqual([{ line: 5, code: 'row-syntax' }]);
    expect(parseImport('/roll-table\nA\n1D3\n', '讀入').errors).toEqual([
      { line: 2, code: 'too-short' },
    ]);
    expect(parseImport('choice[]', '讀入').errors).toEqual([{ line: 1, code: 'no-items' }]);
    const many = Array.from({ length: 5 }, (_, i) => `項目${i}`).join('\n');
    expect(parseImport(many, '讀入', 4).errors).toEqual([{ line: 1, code: 'too-many' }]);
  });

  it('mergeRows：只合連續的、骰子算式看不懂時不合', () => {
    const list = [
      { range: '1', text: 'a' },
      { range: '2', text: 'a' },
      { range: '4', text: 'a' },
      { range: '5', text: 'b' },
    ];
    expect(mergeRows('1D6', list).map((r) => r.range)).toEqual(['1-2', '4', '5']);
    expect(mergeRows('??', list).map((r) => r.range)).toEqual(['1', '2', '4', '5']);
    expect(
      mergeRows('D66', [
        { range: '16', text: 'x' },
        { range: '21', text: 'x' },
      ])[0].range,
    ).toBe('16-21');
  });
});

describe('補上缺的骰值、排序（F14）', () => {
  it('缺的 ≤ 36 個時每個一列；更多時每段連續的缺口一列', () => {
    expect(missingRows(table('1D6', [['2-3', 'a']])).map((r) => r.range)).toEqual([
      '1',
      '4',
      '5',
      '6',
    ]);
    expect(missingRows(table('1D100', [['30-40', 'a']])).map((r) => r.range)).toEqual([
      '1-29',
      '41-100',
    ]);
  });
  it('依骰值排序（看不懂的放最後）', () => {
    const r = sortRows([{ range: '5' }, { range: 'x' }, { range: '1-2' }, { range: '3' }]);
    expect(r.map((x) => x.range)).toEqual(['1-2', '3', '5', 'x']);
  });
});
