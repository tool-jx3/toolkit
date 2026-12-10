/**
 * 探索回合與隨機遭遇：遭遇表（規格 3.3、3.7）——抽一列（對不到的骰值隨機一列、每列機率相同）、表的檢查、
 * 讀入 CSV／JSON（原作的格式、中文標題、壞檔、超過上限、欄位缺少）、推測骰子、匯出再讀入逐欄相同、範例表沒有問題。
 */
import { describe, expect, it } from 'vitest';
import { fixedRandom, randomForFace } from '@/core/coc';
import { exampleTables, type Row, type Table } from '@/tools/explore-turns/model';
import {
  compactValues,
  drawRow,
  findRow,
  inferDice,
  parseTableFile,
  tableIssues,
  tableToCsv,
  tableToJson,
} from '@/tools/explore-turns/tables';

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

const row = (roll: string, name: string, extra: Partial<Row> = {}): Row => ({
  id: `r-${roll}-${name}`,
  roll,
  name,
  count: '',
  note: '',
  detail: '',
  cr: '',
  hp: null,
  ac: null,
  ...extra,
});
const table = (dice: string, rows: Row[]): Table => ({ id: 't1', name: '測試', dice, rows });
const strip = (rows: Row[]) => rows.map(({ id: _id, ...r }) => r);

describe('抽一列', () => {
  const t = table('1D6', [row('1', '甲'), row('2-4', '乙'), row('5', '丙')]);
  it('依骰值找列', () => {
    expect(findRow(t, 3)?.name).toBe('乙');
    expect(findRow(t, 5)?.name).toBe('丙');
    expect(findRow(t, 6)).toBeNull();
  });
  it('擲到表裡沒有的值：隨機一列、標 missed（照原作）', () => {
    const d = drawRow(t, fixedRandom([randomForFace(6, 6), randomForFace(2, 3)]));
    expect(d).toMatchObject({ dice: '1D6', missed: true });
    expect(d.roll?.value).toBe(6);
    expect(d.row?.name).toBe('乙');
  });
  it('每列機率相同的表', () => {
    const u = table('', [row('', '甲'), row('', '乙')]);
    const d = drawRow(u, fixedRandom([randomForFace(2, 2)]));
    expect(d).toMatchObject({ dice: '', roll: null, missed: false });
    expect(d.row?.name).toBe('乙');
  });
  it('空的表', () => {
    expect(drawRow(table('1D6', []))).toMatchObject({ row: null, roll: null });
  });
  it('分布：範例「地城」的 3-4 約 2/12，其他各約 1/12', () => {
    const ex = exampleTables()[0];
    const rnd = seeded(7);
    const N = 48000;
    const c = new Map<string, number>();
    for (let i = 0; i < N; i++) {
      const r = drawRow(ex, rnd).row?.roll as string;
      c.set(r, (c.get(r) ?? 0) + 1);
    }
    expect(Math.abs((c.get('3-4') ?? 0) / N - 2 / 12)).toBeLessThan(0.01);
    expect(Math.abs((c.get('11') ?? 0) / N - 1 / 12)).toBeLessThan(0.008);
  });
});

describe('表的檢查', () => {
  it('重疊、缺的骰值、超出範圍', () => {
    const t = table('1D6', [row('1-3', '甲'), row('3', '乙'), row('7', '丙')]);
    const kinds = Object.fromEntries(tableIssues(t).map((x) => [x.kind, x]));
    expect(kinds.overlap.values).toEqual([3]);
    expect(kinds.missing.values).toEqual([4, 5, 6]);
    expect(kinds.outside.rows).toEqual([3]);
  });
  it('沒有骰值、看不懂、沒有名稱、數量、CR', () => {
    const t = table('1D6', [
      row('', '甲'),
      row('x', '乙'),
      row('3', ''),
      row('4', '丁', { count: '2個' }),
      row('5-6', '戊', { cr: '1/3' }),
    ]);
    const kinds = Object.fromEntries(tableIssues(t).map((x) => [x.kind, x]));
    expect(kinds.noRoll).toMatchObject({ level: 'error', rows: [1] });
    expect(kinds.badRoll).toMatchObject({ level: 'error', rows: [2] });
    expect(kinds.noName.rows).toEqual([3]);
    expect(kinds.badCount).toMatchObject({ level: 'error', rows: [4] });
    expect(kinds.badCr.rows).toEqual([5]);
  });
  it('骰子看不懂、空的表、每列機率相同的表不看骰值', () => {
    expect(tableIssues(table('六面', [row('1', '甲')])).map((x) => x.kind)).toContain('dice');
    expect(tableIssues(table('1D6', [])).map((x) => x.kind)).toEqual(['empty']);
    expect(tableIssues(table('', [row('', '甲'), row('x', '乙')]))).toEqual([]);
  });
  it('D66 只看 36 種值', () => {
    const rows: Row[] = [];
    for (let a = 1; a <= 6; a++) rows.push(row(`${a}1-${a}6`, `第 ${a} 組`));
    expect(tableIssues(table('D66', rows))).toEqual([]);
    rows.pop();
    const missing = tableIssues(table('D66', rows)).find((x) => x.kind === 'missing');
    expect(missing?.values).toEqual([61, 62, 63, 64, 65, 66]);
  });
  it('範例表都沒有問題', () => {
    for (const t of exampleTables()) expect(tableIssues(t), t.name).toEqual([]);
  });
  it('連續的數字寫成範圍', () => {
    expect(compactValues([1, 2, 3, 5, 7, 8])).toBe('1-3、5、7-8');
    expect(compactValues([])).toBe('');
  });
});

describe('讀入 CSV（原作的格式）', () => {
  const upstream = [
    'roll,name,cr,count,desc',
    '1,"Giant Rats","CR 1/8","2d4","Squealing in the walls"',
    '2,"Ghoul","CR 1","1","A hunched figure, feeding"',
  ].join('\n');
  it('標題列、引號、逗號；CR 前綴去掉', () => {
    const r = parseTableFile('table.csv', upstream);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.dice).toBeNull();
    expect(r.unnamed).toBe(0);
    expect(strip(r.rows)).toEqual([
      {
        roll: '1',
        name: 'Giant Rats',
        cr: '1/8',
        count: '2d4',
        note: 'Squealing in the walls',
        detail: '',
        hp: null,
        ac: null,
      },
      {
        roll: '2',
        name: 'Ghoul',
        cr: '1',
        count: '1',
        note: 'A hunched figure, feeding',
        detail: '',
        hp: null,
        ac: null,
      },
    ]);
  });
  it('沒有標題列時照原作的欄位順序；空行略過', () => {
    const r = parseTableFile('t.txt', '1,甲,,1D3,說明一\n\n2-3,乙\n');
    expect(r.ok && strip(r.rows).map((x) => [x.roll, x.name, x.count, x.note])).toEqual([
      ['1', '甲', '1D3', '說明一'],
      ['2-3', '乙', '', ''],
    ]);
  });
  it('中文標題、欄位順序不同、TSV、BOM', () => {
    const r = parseTableFile(
      't.tsv',
      '﻿名稱\t骰值\t數量\t描述\tHP\tAC\n老鼠\t1-2\t2D6\t吱吱叫\t4 (1d8)\t12\n',
    );
    expect(r.ok && strip(r.rows)).toEqual([
      {
        roll: '1-2',
        name: '老鼠',
        cr: '',
        count: '2D6',
        note: '吱吱叫',
        detail: '',
        hp: 4,
        ac: 12,
      },
    ]);
  });
  it('缺名稱：補「未命名」並算有幾列（原作補 Monster N）；缺骰值：照順序編號', () => {
    const r = parseTableFile('t.csv', 'roll,name,desc\n1,,沒有名字\n,乙,沒有骰值\n');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.unnamed).toBe(1);
    expect(r.rows.map((x) => [x.roll, x.name])).toEqual([
      ['1', '未命名 1'],
      ['2', '乙'],
    ]);
  });
  it('壞檔：空的、只有標題、超過 100 列、有標題卻沒有名稱欄', () => {
    expect(parseTableFile('t.csv', '')).toEqual({ ok: false, error: 'empty' });
    expect(parseTableFile('t.csv', '\n\n')).toEqual({ ok: false, error: 'empty' });
    expect(parseTableFile('t.csv', 'roll,name,cr,count,desc\n')).toEqual({
      ok: false,
      error: 'header-only',
    });
    const many = ['roll,name', ...Array.from({ length: 101 }, (_, i) => `${i + 1},x${i}`)].join(
      '\n',
    );
    expect(parseTableFile('t.csv', many)).toEqual({ ok: false, error: 'too-many', count: 101 });
    const hundred = ['roll,name', ...Array.from({ length: 100 }, (_, i) => `${i + 1},x${i}`)].join(
      '\n',
    );
    expect(parseTableFile('t.csv', hundred).ok).toBe(true);
    expect(parseTableFile('t.csv', 'roll,cr\n1,2\n')).toEqual({
      ok: false,
      error: 'no-name-column',
    });
  });
});

describe('讀入 JSON', () => {
  it('原作的格式：lore、tactics、habitat 併進細節，stats 的 HP、AC 取開頭的數字', () => {
    const src = JSON.stringify([
      {
        roll: 2,
        name: 'Ghoul',
        cr: 'CR 1',
        count: '1',
        desc: 'A hunched figure',
        lore: 'Once a grave robber.',
        tactics: 'Claws first.',
        habitat: 'Crypts.',
        stats: { ac: '12', hp: '22 (5d8)', spd: '30 ft' },
      },
      { name: 'Rats', count: 3 },
    ]);
    const r = parseTableFile('t.json', src);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(strip(r.rows)).toEqual([
      {
        roll: '2',
        name: 'Ghoul',
        cr: '1',
        count: '1',
        note: 'A hunched figure',
        detail: 'Once a grave robber.\n戰術：Claws first.\n出沒：Crypts.',
        hp: 22,
        ac: 12,
      },
      { roll: '2', name: 'Rats', cr: '', count: '3', note: '', detail: '', hp: null, ac: null },
    ]);
  });
  it('壞檔：不是 JSON、形狀不對、某一列不是物件、空的、超過 100 列', () => {
    expect(parseTableFile('t.json', '{ not json')).toEqual({ ok: false, error: 'bad-json' });
    expect(parseTableFile('t.json', '{"name":"x"}')).toEqual({ ok: false, error: 'json-shape' });
    expect(parseTableFile('t.json', '"abc"')).toEqual({ ok: false, error: 'json-shape' });
    expect(parseTableFile('t.json', '[{"name":"a"}, 3]')).toEqual({
      ok: false,
      error: 'bad-row',
      row: 2,
    });
    expect(parseTableFile('t.json', '[]')).toEqual({ ok: false, error: 'empty' });
    const many = JSON.stringify(Array.from({ length: 101 }, (_, i) => ({ name: `x${i}` })));
    expect(parseTableFile('t.json', many)).toEqual({ ok: false, error: 'too-many', count: 101 });
  });
});

describe('匯出再讀入', () => {
  const ex = exampleTables()[0];
  it('JSON：表名、骰子、每一欄都相同', () => {
    const r = parseTableFile('x.json', tableToJson(ex));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.name).toBe(ex.name);
    expect(r.dice).toBe(ex.dice);
    expect(strip(r.rows)).toEqual(strip(ex.rows));
  });
  it('CSV：BOM、英文標題（原作讀得進去的前五欄）、每一欄都相同；防公式注入', () => {
    const t = table('1D6', [
      row('1', '=SUM(A1)', {
        note: '-- 寂靜 --',
        detail: '第一行\n第二行，有逗號',
        cr: '1/2',
        hp: 7,
        ac: 13,
        count: '1D4+1',
      }),
      row('2-6', '一般'),
    ]);
    const csv = tableToCsv(t);
    expect(csv.startsWith('﻿roll,name,cr,count,desc,detail,hp,ac\r\n')).toBe(true);
    expect(csv).toContain("'=SUM(A1)");
    expect(csv).toContain("'-- 寂靜 --");
    const r = parseTableFile('x.csv', csv);
    expect(r.ok && strip(r.rows)).toEqual(strip(t.rows));
  });
  it('範例表全部讀得回來', () => {
    for (const t of exampleTables()) {
      const r = parseTableFile('x.csv', tableToCsv(t));
      expect(r.ok && strip(r.rows), t.name).toEqual(strip(t.rows));
      expect(r.ok && inferDice(r.rows), t.name).toBe(t.dice);
    }
  });
});

describe('推測骰子（讀入的檔沒有寫骰子時）', () => {
  const rolls = (...r: string[]) => r.map((x, i) => row(x, `n${i}`));
  it('常見的骰子', () => {
    expect(inferDice(rolls('1', '2', '20'))).toBe('1D20');
    expect(inferDice(rolls('1', '12'))).toBe('1D12');
    expect(inferDice(rolls('2', '3-6', '7', '12'))).toBe('2D6');
    expect(inferDice(rolls('11-16', '21-36', '41-66'))).toBe('D66');
    expect(inferDice(rolls('1-50', '51-00'))).toBe('1D100');
    expect(inferDice(rolls('1', '150'))).toBe('1D150');
    expect(inferDice(rolls('', 'x'))).toBe('');
    expect(inferDice(rolls('0', '5'))).toBe('');
  });
});
