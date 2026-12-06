/**
 * 技能卡產生器的關鍵字標記與說明的排版（規格 F40～F44、3.3）：
 * [名字] 的切分與比對（硬幣、自己的關鍵字、素材包的狀態效果、找不到的照原樣）、插入、
 * 文字與圖示的換行（中日韓逐字、英文以單字、句讀不放行首、圖示黏著名字、換行）。
 */
import { describe, expect, it } from 'vitest';
import {
  descUnits,
  type LaidLine,
  layoutUnits,
  type MeasureFn,
  textUnits,
} from '@/tools/skill-card/layout';
import {
  insertMark,
  keywordIndex,
  markKey,
  type PackStatus,
  parseMarks,
  plainText,
  resolveMark,
  unknownMarks,
} from '@/tools/skill-card/markup';
import type { Keyword } from '@/tools/skill-card/model';

const kw = (name: string, icon = '', id = name): Keyword => ({
  id,
  name,
  color: '#ff0000',
  icon,
  desc: '',
});
const keywords = [
  kw('燃燒', 'shape:flame'),
  kw('使用時'),
  kw('Attack Up', 'shape:up'),
  kw('燃燒', '', 'dup'),
];
const packStatus = new Map<string, PackStatus>([
  [markKey('Shield_Up'), { key: 'status-effect/shield_up', name: 'Shield Up' }],
  [markKey('燃燒'), { key: 'status-effect/燃燒', name: '燃燒' }],
]);
const ctx = { keywords, packStatus };

describe('parseMarks', () => {
  it('切成文字、換行、標記；不像標記的方括號照原樣', () => {
    expect(parseMarks('[使用時] 給予[燃燒]\n下一行[ ]與[]與[a\nb]')).toEqual([
      { kind: 'mark', name: '使用時', raw: '[使用時]' },
      { kind: 'text', text: ' 給予' },
      { kind: 'mark', name: '燃燒', raw: '[燃燒]' },
      { kind: 'newline' },
      { kind: 'text', text: '下一行' },
      { kind: 'mark', name: ' ', raw: '[ ]' },
      { kind: 'text', text: '與[]與[a' },
      { kind: 'newline' },
      { kind: 'text', text: 'b]' },
    ]);
    expect(parseMarks(`[${'x'.repeat(41)}]`)).toEqual([
      { kind: 'text', text: `[${'x'.repeat(41)}]` },
    ]);
    expect(parseMarks('[a[b]')).toEqual([
      { kind: 'text', text: '[a' },
      { kind: 'mark', name: 'b', raw: '[b]' },
    ]);
  });
});

describe('resolveMark', () => {
  it('硬幣 1～9（全形數字也可以）', () => {
    expect(resolveMark('硬幣1', ctx)).toEqual({ kind: 'coin', n: 1 });
    expect(resolveMark('硬幣 ９', ctx)).toEqual({ kind: 'coin', n: 9 });
    expect(resolveMark('硬幣0', ctx)).toBeNull();
    expect(resolveMark('硬幣10', ctx)).toBeNull();
  });

  it('自己的關鍵字優先（同名時第一個），不分大小寫，底線＝空白', () => {
    expect(resolveMark('燃燒', ctx)).toEqual({ kind: 'keyword', keyword: keywords[0] });
    expect(resolveMark('attack_up', ctx)).toEqual({ kind: 'keyword', keyword: keywords[2] });
    expect(resolveMark('ＡＴＴＡＣＫ　ＵＰ', ctx)).toEqual({
      kind: 'keyword',
      keyword: keywords[2],
    });
  });

  it('再找素材包的狀態效果；都沒有時 null', () => {
    expect(resolveMark('shield up', ctx)).toEqual({
      kind: 'pack',
      status: packStatus.get('shield_up'),
    });
    expect(resolveMark('Shield_Up', ctx)).toEqual({
      kind: 'pack',
      status: packStatus.get('shield_up'),
    });
    expect(resolveMark('不存在', ctx)).toBeNull();
  });

  it('找不到的標記、純文字', () => {
    expect(unknownMarks('[燃燒][不存在][硬幣2][不存在][x]', ctx)).toEqual(['不存在', 'x']);
    expect(plainText('[使用時] [硬幣2] [shield_up] [?]', ctx)).toBe('使用時 硬幣2 Shield Up [?]');
  });

  it('markKey', () => {
    expect(markKey('  Attack__Power  Up ')).toBe('attack_power_up');
    expect(markKey('Ｃｏｉｎ')).toBe('coin');
  });

  it('keywordIndex 略過空白的名字', () => {
    expect(keywordIndex([kw(''), kw('a')]).size).toBe(1);
  });
});

describe('insertMark', () => {
  it('放在游標或取代選取範圍，回傳新的游標位置', () => {
    expect(insertMark('給予層', 2, 2, '燃燒')).toEqual({ text: '給予[燃燒]層', caret: 6 });
    expect(insertMark('給予XX層', 2, 4, '燃燒')).toEqual({ text: '給予[燃燒]層', caret: 6 });
    expect(insertMark('', 5, 9, 'a')).toEqual({ text: '[a]', caret: 3 });
  });
});

/* ---------- 排版 ---------- */

/** 假的量字：全形 10、半形 5 */
const measure: MeasureFn = (t) =>
  [...t].reduce((w, ch) => w + (/[\x20-\x7e]/.test(ch) ? 5 : 10), 0);
const style = { color: null, iconWidth: 12, keywordColor: '#fff', packColor: '#ccc' };
const lineText = (l: LaidLine) =>
  l.units.map((p) => (p.unit.t === 'icon' ? '◎' : p.unit.text)).join('');

describe('layoutUnits', () => {
  it('中文逐字換行；換行符號另起一行；空行保留', () => {
    const lines = layoutUnits(
      textUnits('一二三四五六七', { color: null, bold: false, underline: false }, measure),
      30,
      measure,
    );
    expect(lines.map(lineText)).toEqual(['一二三', '四五六', '七']);
    const withBreaks = layoutUnits(descUnits('甲\n\n乙\n', ctx, style, measure), 100, measure);
    expect(withBreaks.map(lineText)).toEqual(['甲', '', '乙']);
  });

  it('英文以單字換行、行首的空白拿掉；比一行長的單字從中間斷', () => {
    const u = textUnits('aa bbbb cc', { color: null, bold: false, underline: false }, measure);
    expect(layoutUnits(u, 30, measure).map(lineText)).toEqual(['aa', 'bbbb', 'cc']);
    const long = textUnits('abcdefghij', { color: null, bold: false, underline: false }, measure);
    expect(layoutUnits(long, 20, measure).map(lineText)).toEqual(['abcd', 'efgh', 'ij']);
  });

  it('句讀不放行首（留在上一行，可以稍微超出）', () => {
    const u = textUnits('一二三。四', { color: null, bold: false, underline: false }, measure);
    const lines = layoutUnits(u, 30, measure);
    expect(lines.map(lineText)).toEqual(['一二三。', '四']);
    expect(lines[0].width).toBe(40);
  });

  it('關鍵字：圖示＋名字（顏色、有圖示時底線），圖示不會留在行尾', () => {
    const units = descUnits('一二[燃燒]', ctx, style, measure);
    expect(units.map((u) => (u.t === 'icon' ? 'icon' : u.t === 'text' ? u.text : 'br'))).toEqual([
      '一',
      '二',
      'icon',
      '燃',
      '燒',
    ]);
    const burn = units[3];
    expect(burn.t === 'text' && burn.color === '#ff0000' && burn.underline).toBe(true);
    /* 寬 34：一二（20）＋圖示（12）放得下，「燃」放不下 → 圖示跟著「燃」換到下一行 */
    expect(layoutUnits(units, 34, measure).map(lineText)).toEqual(['一二', '◎燃燒']);
  });

  it('沒有圖示的關鍵字只有顏色；硬幣是圖示；找不到的照原樣', () => {
    const units = descUnits('[使用時][硬幣3][nope]', ctx, style, measure);
    const first = units[0];
    expect(first.t === 'text' && first.color === '#ff0000' && !first.underline).toBe(true);
    const coin = units.find((u) => u.t === 'icon');
    expect(coin?.t === 'icon' && coin.icon).toEqual({ kind: 'coin', n: 3 });
    expect(layoutUnits(units, 999, measure).map(lineText)).toEqual(['使用時◎[nope]']);
  });

  it('素材包的狀態效果用素材包的圖示（沒有素材包時不給圖示）', () => {
    const withPack = descUnits('[Shield_Up]', ctx, style, measure);
    expect(withPack[0]).toMatchObject({
      t: 'icon',
      icon: { kind: 'ref', ref: 'pack:status-effect/shield_up' },
    });
    const noPack = descUnits('[Shield_Up]', ctx, style, measure, () => null);
    expect(noPack[0]).toMatchObject({ t: 'text', text: 'Shield', underline: false });
  });
});
