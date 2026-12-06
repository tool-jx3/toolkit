/**
 * CoC 劇本排版工具：6 版 → 7 版的數值換算（規格 1.10、3.14）。
 * 屬性 ×5（整數、骰子算式）、DB 的 −1D6／−1D4、表格依表頭換欄、行內的寫法、範圍、不換的（HP、理智、技能、程式碼區塊）、
 * 要自己判斷的（屬性 ×N、對抗表、認不得的值）、7 版的 DB／體格／移動力參考、寫回的那一段。
 */
import { describe, expect, it } from 'vitest';
import {
  changedSpan,
  convert6to7,
  lowDamageBonus,
  timesFive,
} from '@/tools/coc-typesetter/convert6';

const NPC6 = [
  '**林守義**　58 歲・燈塔看守人',
  '',
  '| STR | CON | SIZ | DEX | APP | INT | POW | EDU |',
  '|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|',
  '| 12 | 13 | 12 | 9 | 10 | 12 | 8 | 11 |',
  '',
  '| HP | MP | 理智 | DB | 主要技能 |',
  '|:-:|:-:|:-:|:-:|---|',
  '| 13 | 8 | 40 | 0 | 【機械維修】55％、【導航】60％ |',
].join('\n');

describe('timesFive、lowDamageBonus', () => {
  it('整數 ×5；骰子算式加 ×5（有加減時加括號）；其他認不得', () => {
    expect(timesFive('12')).toBe('60');
    expect(timesFive(' 3 ')).toBe('15');
    expect(timesFive('0')).toBe('0');
    expect(timesFive('210')).toBe('1050');
    expect(timesFive('3D6')).toBe('3D6×5');
    expect(timesFive('2d6+6')).toBe('(2D6+6)×5');
    expect(timesFive('4D6 － 2')).toBe('(4D6-2)×5');
    expect(timesFive('3D6（10）')).toBeNull();
    expect(timesFive('十二')).toBeNull();
    expect(timesFive('1000')).toBeNull();
  });

  it('DB 只有 −1D6、−1D4 會變（減號照原文）', () => {
    expect(lowDamageBonus('-1D6')).toBe('-2');
    expect(lowDamageBonus('－1d4')).toBe('－1');
    expect(lowDamageBonus('−1D4')).toBe('−1');
    expect(lowDamageBonus('0')).toBeNull();
    expect(lowDamageBonus('+1D4')).toBeNull();
    expect(lowDamageBonus('-2D6')).toBeNull();
  });
});

describe('convert6to7', () => {
  it('資料表：屬性欄 ×5，HP、MP、理智、技能不變；DB 欄 0 不變', () => {
    const r = convert6to7(NPC6);
    expect(r.text.split('\n')[4]).toBe('| 60 | 65 | 60 | 45 | 50 | 60 | 40 | 55 |');
    expect(r.text.split('\n').slice(5).join('\n')).toBe(NPC6.split('\n').slice(5).join('\n'));
    expect(r.changes).toHaveLength(8);
    expect(r.changes[0]).toEqual({ line: 4, key: 'STR', from: '12', to: '60' });
    expect(r.lines).toEqual([0, 8]);
    /* 7 版的參考：STR＋SIZ＝120 → DB 0、體格 0；DEX 45 < SIZ 60、STR 60＝SIZ → 移動力 8 */
    expect(r.refs).toEqual([{ line: 4, db: '0', build: 0, mov: 8 }]);
    expect(r.notes).toEqual([]);
  });

  it('表頭可以是繁中或「STR（力量）」；DB 欄的 −1D4 → −1；格的空白照原樣', () => {
    const t = [
      '| 名字 | 力量 | 體型 | STR（敏捷） | 傷害加成 |',
      '|---|---|---|---|---|',
      '| 小孩 |  5  | 6 | 7 | -1D4 |',
    ].join('\n');
    const r = convert6to7(t);
    /* 「STR（敏捷）」有兩個名稱：不算屬性欄 */
    expect(r.text.split('\n')[2]).toBe('| 小孩 |  25  | 30 | 7 | -1 |');
    expect(r.refs).toEqual([{ line: 2, db: '-2', build: -2, mov: null }]);
  });

  it('行內：英文縮寫（只認大寫）、繁中要有冒號；骰子算式；DB', () => {
    const t = [
      'STR 13 CON:10 SIZ＝ 15 dex 12',
      '力量：12、體質 10、精神：3D6、教育: 2D6+6',
      '他的力量 10 倍於常人。手機 app 3 個。',
      'DB：-1D6，傷害加成 +1D4。',
      'STR 50% 與 POW 12.5',
    ].join('\n');
    const r = convert6to7(t);
    expect(r.text.split('\n')).toEqual([
      'STR 65 CON:50 SIZ＝ 75 dex 12',
      '力量：60、體質 10、精神：3D6×5、教育: (2D6+6)×5',
      '他的力量 10 倍於常人。手機 app 3 個。',
      'DB：-2，傷害加成 +1D4。',
      'STR 50% 與 POW 12.5',
    ]);
    expect(r.changes.map((c) => `${c.line}:${c.key}`)).toEqual([
      '0:STR',
      '0:CON',
      '0:SIZ',
      '1:STR',
      '1:POW',
      '1:EDU',
      '3:DB',
    ]);
    /* 全形等號也是分隔（2026-12-06 驗證後修正）；STR＋SIZ＝140 → +1D4／1，沒有大寫的 DEX → 沒有移動力 */
    expect(r.refs).toEqual([{ line: 0, db: '+1D4', build: 1, mov: null }]);
  });

  it('分隔：空白、半形與全形的冒號、半形與全形的等號；DB 也一樣（2026-12-06 驗證後修正）', () => {
    const r = convert6to7('STR＝12、CON=10、POW：8、EDU:9、APP 7\nDB＝-1D4、DB = －1D6');
    expect(r.text).toBe('STR＝60、CON=50、POW：40、EDU:45、APP 35\nDB＝-1、DB = －2');
    /* 繁中的名稱還是要有冒號（等號不算） */
    expect(convert6to7('力量＝12').text).toBe('力量＝12');
  });

  it('同一行有 STR、SIZ、DEX 時給 7 版的參考', () => {
    const r = convert6to7('STR 18 SIZ 16 DEX 14\nSTR 18 SIZ 12 DEX 14\nSTR 8 SIZ 3');
    expect(r.text).toBe('STR 90 SIZ 80 DEX 70\nSTR 90 SIZ 60 DEX 70\nSTR 40 SIZ 15');
    expect(r.refs).toEqual([
      /* STR＋SIZ 170 → +1D6／2；DEX 70 < SIZ 80 < STR 90 → 8 */
      { line: 0, db: '+1D6', build: 2, mov: 8 },
      /* 150 → +1D4／1；DEX、STR 都大於 SIZ → 9 */
      { line: 1, db: '+1D4', build: 1, mov: 9 },
      /* 55 → −2／−2；沒有 DEX 時沒有移動力 */
      { line: 2, db: '-2', build: -2, mov: null },
    ]);
  });

  it('屬性 ×N 的檢定、對抗表、認不得的值：不換，列出來', () => {
    const t = [
      '進行 POW×3 的檢定，或 DEX x5。',
      '用對抗表比 STR。',
      '| STR | SIZ |',
      '|---|---|',
      '| 3D6（10） | — |',
    ].join('\n');
    const r = convert6to7(t);
    expect(r.text).toBe(t);
    expect(r.changes).toEqual([]);
    expect(r.notes).toEqual([
      { line: 0, kind: 'roll', text: 'POW×3' },
      { line: 0, kind: 'roll', text: 'DEX x5' },
      { line: 1, kind: 'resist', text: '對抗表' },
      { line: 4, kind: 'unknown', text: 'STR 3D6（10）' },
    ]);
  });

  it('範圍：擴大到整行；選取以換行結尾時不含下一行；表頭在範圍外也認得', () => {
    const t = 'STR 10\nSTR 11\nSTR 12\n| STR |\n|---|\n| 9 |';
    const at = (n: number) => t.split('\n').slice(0, n).join('\n').length + (n ? 1 : 0);
    let r = convert6to7(t, at(1) + 2, at(2));
    expect(r.lines).toEqual([1, 1]);
    expect(r.text).toBe('STR 10\nSTR 55\nSTR 12\n| STR |\n|---|\n| 9 |');
    r = convert6to7(t, at(5), at(5) + 1);
    expect(r.text).toBe('STR 10\nSTR 11\nSTR 12\n| STR |\n|---|\n| 45 |');
    r = convert6to7(t, 0, 0);
    expect(r.changes).toHaveLength(4);
  });

  it('程式碼區塊裡的不換；不是表格（第二列不是分隔列）時當成一般的行', () => {
    const t = '```\nSTR 12\n```\n| STR 12 |\n| x |';
    const r = convert6to7(t);
    expect(r.text).toBe('```\nSTR 12\n```\n| STR 60 |\n| x |');
  });

  it('changedSpan：第一個到最後一個有改的行', () => {
    const t = '前言\nSTR 10\n中間\nPOW 8\n後記';
    const r = convert6to7(t);
    expect(changedSpan(t, r)).toEqual({ start: 3, end: 18, text: 'STR 50\n中間\nPOW 40' });
    expect(changedSpan('沒有', convert6to7('沒有'))).toBeNull();
  });
});
