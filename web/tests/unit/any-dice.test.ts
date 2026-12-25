/** 萬用擲骰：336 個系統真的載得進來、常用指令看得懂、自己的表、連擲統計。用 npm 的 bcdice 檔案跑，和網頁的 Worker 是同一個引擎 */
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { commandsIn, createEngine, lastNumber, outcomeOf } from '../../src/core/bcdice/engine';
import {
  COMMON,
  findSystems,
  QUICK,
  SYSTEMS,
  systemOf,
  toChinese,
} from '../../src/core/bcdice/systems';
import {
  faces,
  initialDoc,
  MAX_LOG,
  newTable,
  normalize,
  tableText,
} from '../../src/tools/coc-dice/any-dice/model';
import { logText, shownText } from '../../src/tools/coc-dice/any-dice/strings';

const root = path.join(
  path.dirname(createRequire(import.meta.url).resolve('bcdice/package.json')),
  'lib/bcdice',
);
const engine = createEngine({
  system: async (name) => readFileSync(path.join(root, 'game_system', `${name}.js`), 'utf8'),
  text: async (base, locale) =>
    JSON.parse(readFileSync(path.join(root, 'i18n', `${base}.${locale}.json`), 'utf8')),
});

describe('any-dice 系統', () => {
  it('清單和套件裡的檔案對得起來', () => {
    const files = readdirSync(path.join(root, 'game_system')).filter((f) =>
      /^[A-Z][A-Za-z0-9_]*\.js$/.test(f),
    );
    expect(SYSTEMS.length).toBe(336);
    for (const s of engine.list()) expect(files).toContain(`${s.className}.js`);
  });
  it('每一個系統都載得進來，而且擲得動 1D100', async () => {
    const bad: string[] = [];
    for (const s of SYSTEMS) {
      try {
        const g = await engine.open(s.id);
        const r = await engine.roll(s.id, '1D100');
        if (!g.help || !r) bad.push(s.id);
      } catch (e) {
        bad.push(`${s.id} ${e}`);
      }
    }
    expect(bad).toEqual([]);
  }, 120_000);
  it('按鈕上的指令都看得懂', async () => {
    const bad: string[] = [];
    for (const [id, list] of Object.entries(QUICK)) {
      expect(systemOf(id).id).toBe(id);
      for (const [c] of [...list, ...COMMON])
        if (!(await engine.roll(id, c))) bad.push(`${id} ${c}`);
    }
    expect(bad).toEqual([]);
  });
  it('用中文、日文、代號、俗稱都找得到', () => {
    expect(findSystems('coc7')[0]!.id).toBe('Cthulhu7th:ChineseTraditional');
    expect(findSystems('克蘇魯神話')[0]!.locale).toBe('zh_hant');
    expect(findSystems('dx3').map((s) => s.id)).toContain('DoubleCross');
    expect(findSystems('シノビガミ')[0]!.id).toBe('ShinobiGami');
    expect(findSystems('劍世界').length).toBeGreaterThan(3);
    expect(findSystems('')).toHaveLength(336);
    expect(findSystems('沒有這個系統')).toEqual([]);
  });
});
describe('any-dice 擲骰', () => {
  it('結果帶骰面、祕密、成功等級', async () => {
    const r = (await engine.roll('Cthulhu7th:ChineseTraditional', 'CC<=100'))!;
    expect(r.dice[0]).toMatchObject({ sides: 10, tens: true });
    expect(['critical', 'success', 'fumble']).toContain(r.outcome);
    expect((await engine.roll('DiceBot', 'S2D6'))!.secret).toBe(true);
    expect((await engine.roll('DiceBot', '3B6'))!.dice).toHaveLength(3);
    expect(await engine.roll('DiceBot', '看不懂')).toBeNull();
  });
  it('擲出最大面但不是判定的，不算大成功', () => {
    const none = { success: false, failure: false, critical: false, fumble: false };
    expect(outcomeOf({ ...none, critical: true })).toBe('plain');
    expect(outcomeOf({ ...none, critical: true, success: true })).toBe('critical');
    expect(outcomeOf({ ...none, fumble: true, failure: true })).toBe('fumble');
  });
  it('最後的數字', () => {
    expect(lastNumber('(2D6+3>=9) ＞ 7[3,4]+3 ＞ 10 ＞ 成功')).toBe(10);
    expect(lastNumber('(2DM<=5) ＞ [4, 10] ＞ 0 ＞ 成功数0 失敗')).toBe(0);
    expect(lastNumber('シーン表(9) ＞ 強い雨が降り出す。')).toBeNull();
  });
  it('連擲：成功率和分布接近算出來的', async () => {
    const t = (await engine.trial('DiceBot', '2D6>=7', 6000))!;
    expect(t.outcomes.success / t.times).toBeGreaterThan(0.54);
    expect(t.outcomes.success / t.times).toBeLessThan(0.63);
    expect(t.values.map(([v]) => v)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(await engine.trial('DiceBot', '???', 10)).toBeNull();
  });
  it('從說明裡找出來的指令都真的能擲', async () => {
    const g = await engine.open('ShinobiGami');
    expect(g.commands).toEqual(expect.arrayContaining(['ET', 'FT', 'ST']));
    for (const c of g.commands) expect(await engine.roll('ShinobiGami', c)).not.toBeNull();
    expect(commandsIn('例）CC<=30，CC2<=50 普通的字 abc')).toEqual(['CC<=30', 'CC2<=50']);
  });
});
describe('any-dice 自己的表', () => {
  it('照順序配數字，也能自己寫範圍', async () => {
    expect(faces('2D6')).toHaveLength(11);
    expect(faces('D66')).toHaveLength(36);
    const t = { ...newTable(), name: '測試', rows: '甲\n乙\n丙\n丁\n戊\n己' };
    expect(tableText(t).text).toBe('測試\n1D6\n1:甲\n2:乙\n3:丙\n4:丁\n5:戊\n6:己');
    const own = tableText({ ...t, rows: '1-3：小\n4～6: 大' });
    expect(own.missing).toEqual([]);
    expect(own.text).toContain('3:小\n4:大');
    expect(tableText({ ...t, rows: '3.5 公尺\n乙' }).text).toContain('1:3.5 公尺\n2:乙');
    expect(tableText({ ...t, rows: '3. 丙' }).text).toContain('3:丙');
    expect(tableText({ ...t, rows: '甲\n乙' }).missing).toEqual([3, 4, 5, 6]);
    expect(tableText({ ...t, rows: Array(8).fill('一').join('\n') }).extra).toBe(2);
    expect(tableText({ ...t, rows: ' ' }).text).toBeNull();
    for (const dice of ['1D6', '2D6', 'D66', '1D100'] as const) {
      const rows = faces(dice)
        .map((n) => `結果${n}`)
        .join('\n');
      const r = (await engine.table(tableText({ ...t, dice, rows }).text!))!;
      expect(r.text).toMatch(/結果\d+/);
    }
  });
});
describe('any-dice 存檔與文字', () => {
  it('壞掉的內容整理得回來', () => {
    const d = normalize({
      system: '沒有',
      pins: ['DiceBot', 'DiceBot', 3],
      command: `a\nb${'x'.repeat(999)}`,
      log: Array.from({ length: 300 }, () => ({ text: 5, outcome: '?' })),
      tables: [{ dice: '9D9' }],
    });
    expect(d.system).toBe(initialDoc().system);
    expect(d.pins).toEqual(['DiceBot']);
    expect(d.command).not.toContain('\n');
    expect(d.log).toHaveLength(MAX_LOG);
    expect(d.log[0]).toMatchObject({ text: '', outcome: 'plain' });
    expect(d.tables[0]!.dice).toBe('1D6');
    expect(normalize(null)).toEqual(initialDoc());
  });
  it('結果裡常見的日文換成中文，只換日文的系統', () => {
    expect(toChinese('12[6,6] ＞ クリティカル')).toBe('12[6,6] ＞ 大成功');
    const e = { text: 'ファンブル', system: 'Cthulhu' };
    expect(shownText(e, true)).toBe('大失敗');
    expect(shownText(e, false)).toBe('ファンブル');
    expect(shownText({ ...e, system: 'Cthulhu:Korean' }, true)).toBe('ファンブル');
    const log = normalize({
      log: [
        { text: 'b', command: '2' },
        { text: 'a', command: '1' },
      ],
    }).log;
    expect(logText(log, true)).toMatch(/1\na[\s\S]*2\nb/);
  });
});
