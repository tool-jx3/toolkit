/** 第四批：架空貨幣、旗幟、架空文字、籤詩、電視新聞、星座圖 */
import { describe, expect, it } from 'vitest';
import type { Picture } from '@/core/vector';
import { band, ringNet, rosette } from '@/tools/coin-maker/guilloche';
import { coinSet, initialDoc as moneyDoc, serialText } from '@/tools/coin-maker/model';
import { chartTop, mythText, skyPicture } from '@/tools/constellation/art';
import { inSky, randomSky, removeStar, toggleLine } from '@/tools/constellation/model';
import { sheetCell, sheetFlag, sheetSize } from '@/tools/flag-maker/art';
import { colorMeaning, meaningText } from '@/tools/flag-maker/meaning';
import { DIVISIONS, initialDoc as flagDoc, randomFlag, SHAPES } from '@/tools/flag-maker/model';
import { itemsFor, LOTS, numeral, parseItems, rankLevel } from '@/tools/fortune-slip/lots';
import { applyLot, initialDoc as fortuneDoc } from '@/tools/fortune-slip/model';
import { knownSet, wrapText } from '@/tools/glyph-maker/art';
import { difference, footprint, makeAlphabet } from '@/tools/glyph-maker/glyphs';
import {
  ALPHABETS,
  initialDoc as glyphDoc,
  STYLES,
  WITCH_LETTERS,
} from '@/tools/glyph-maker/model';
import { clipLength, newsFrame, tickerText } from '@/tools/news-screen/art';
import { initialDoc as newsDoc } from '@/tools/news-screen/model';

const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe('架空貨幣', () => {
  it('花紋的線都在範圍裡', () => {
    for (const n of numbers(rosette(0, 0, 100, 96, 36, 40)))
      expect(Math.abs(n)).toBeLessThanOrEqual(101);
    expect(ringNet(0, 0, 50, 90, 12, 6)).not.toContain('NaN');
    expect(band(0, 0, 300, 40, 6, 5)).not.toContain('NaN');
  });
  it('整套面額去掉重複與空白；流水號往上加', () => {
    const d = moneyDoc();
    d.coin.set = '1, 5，5、10,,';
    expect(coinSet(d)).toEqual(['1', '5', '10']);
    d.note.prefix = 'AB';
    d.note.serial = 99999999;
    expect([serialText(d), serialText(d, 1)]).toEqual(['AB99999999', 'AB00000000']);
  });
});

describe('旗幟', () => {
  it('隨機的旗：同一個種子一樣，圖案和底色分得開', () => {
    expect(randomFlag('a')).toEqual(randomFlag('a'));
    const seen = new Set(Array.from({ length: 60 }, (_, i) => randomFlag(String(i)).division));
    expect(seen.size).toBeGreaterThan(8);
  });
  it('十二面排得下、不重疊；挑中的那面就是看到的那面', () => {
    for (const shape of SHAPES) {
      const d = { ...flagDoc(), shape };
      const { width: w, height: h } = sheetSize(d);
      for (let i = 0; i < 12; i++) {
        const c = sheetCell(d, i);
        expect(c.x >= 0 && c.y >= 0 && c.x < w && c.y < h).toBe(true);
      }
    }
    expect(sheetFlag(flagDoc(), 3)).toEqual(sheetFlag(flagDoc(), 3));
  });
  it('顏色的意思與說明文字', () => {
    expect(colorMeaning('#b3261e')[0]).toMatch(/紅/);
    expect(colorMeaning('#1d3a5f')[0]).toMatch(/藍/);
    for (const division of DIVISIONS)
      expect(meaningText({ ...flagDoc(), division }).length).toBeGreaterThan(20);
  });
});

describe('架空文字', () => {
  it('每種樣子、每套字母：每個字都有，而且認得出不同', () => {
    for (const style of STYLES)
      for (const set of Object.keys(ALPHABETS) as (keyof typeof ALPHABETS)[]) {
        const a = makeAlphabet({ style, set, seed: 5 });
        const prints = [...a.values()].map(footprint);
        expect(new Set(a.keys()).size).toBe(a.size);
        let min = 99;
        for (const [i, p] of prints.entries())
          for (const q of prints.slice(i + 1)) min = Math.min(min, difference(p, q));
        expect(min, `${style} ${set}`).toBeGreaterThan(0);
      }
  });
  it('換行照設定；字母表沒有的字列出來；殘缺的對照表照比例', () => {
    const d = { ...glyphDoc(), set: 'latin' as const, text: 'ABC貓', wrap: 2 };
    const { missing } = wrapText(d);
    expect(missing).toEqual(['貓']);
    expect(knownSet({ ...d, known: 0 }).size).toBe(0);
    const all = knownSet({ ...d, known: 100 }).size;
    expect(knownSet({ ...d, known: 50 }).size).toBeCloseTo(all / 2, -1);
    expect([...knownSet(d)]).toEqual([...knownSet(d)]);
  });
  it('魔女文字：字形固定、每個字都在格子裡；德文字母不會被拆掉', () => {
    const looks = new Set<string>();
    for (const style of ['witch', 'witchModern', 'witchMusical', 'witchLatin'] as const) {
      const a = makeAlphabet({ style, set: 'zhuyin', seed: 1 });
      expect([...a.keys()].join('')).toBe(WITCH_LETTERS);
      expect(makeAlphabet({ style, set: 'latin', seed: 9 })).toEqual(a);
      for (const [c, b] of a) {
        expect(b.solid?.d, c).toMatch(/^M[-\d. MLCQZ]+Z$/);
        for (const [x, y] of b.solid?.edge.flat() ?? []) {
          expect(Math.abs(x), c).toBeLessThanOrEqual(50.01);
          expect(Math.abs(y), c).toBeLessThanOrEqual(56);
        }
      }
      const d = { ...glyphDoc(), style, set: 'zhuyin' as const, text: 'Grüße ㄅ' };
      expect(wrapText(d)).toEqual({ rows: [[...'GRÜẞE']], missing: ['ㄅ'] });
      expect(knownSet({ ...d, known: 100 }).size).toBe(WITCH_LETTERS.length);
      looks.add(a.get('A')?.solid?.d ?? '');
    }
    expect(looks.size).toBe(4);
  });
});

describe('籤詩', () => {
  it('二十支籤：每支四句，每句七個字', () => {
    expect(LOTS.length).toBeGreaterThanOrEqual(20);
    for (const l of LOTS) for (const s of l.lines) expect([...s], s).toHaveLength(7);
    expect(new Set(LOTS.flatMap((l) => l.lines)).size).toBe(LOTS.length * 4);
  });
  it('中文數字、吉凶、分項', () => {
    expect([1, 10, 13, 20, 24, 100, 105, 110, 999].map(numeral)).toEqual([
      '一',
      '十',
      '十三',
      '二十',
      '二十四',
      '一百',
      '一百〇五',
      '一百一十',
      '九百九十九',
    ]);
    expect(['大吉', '中吉', '末吉', '凶', '大凶'].map(rankLevel)).toEqual([0, 1, 2, 3, 4]);
    expect(parseItems(itemsFor('大凶')).length).toBe(8);
    expect(parseItems('失物：找不到\n沒有冒號')).toEqual([
      ['失物', '找不到'],
      ['', '沒有冒號'],
    ]);
  });
  it('抽一支：號碼、籤詩、解說一起換', () => {
    const d = fortuneDoc();
    applyLot(d, 4);
    expect(d.poem.split('\n')).toEqual([...LOTS[4]!.lines]);
    expect(d.rank).toBe(LOTS[4]!.rank);
    expect(d.say).toBe(LOTS[4]!.say);
  });
});

describe('電視新聞畫面', () => {
  it('跑馬燈接得起來：頭尾同一格；沒有跑馬燈也能動', () => {
    const d = newsDoc();
    const at = (t: number) => JSON.stringify(newsFrame(d, new Map(), t, null));
    expect(tickerText(d).length).toBeGreaterThan(10);
    expect(at(0)).toBe(at(clipLength(d)));
    expect(at(0)).not.toBe(at(clipLength(d) / 3));
    expect(clipLength({ ...d, ticker: '' })).toBe(4);
  });
});

describe('星座圖', () => {
  it('隨機的夜空：星星都在天空裡，連線都接得到星星，同種子一樣', () => {
    for (const shape of ['circle', 'rect'] as const)
      for (let seed = 1; seed <= 25; seed++) {
        const sets = randomSky(shape, 8, seed);
        expect(sets).toHaveLength(8);
        expect(new Set(sets.map((c) => c.name)).size).toBe(8);
        for (const c of sets) {
          for (const s of c.stars) expect(inSky(shape, s.x, s.y)).toBe(true);
          const seen = new Set(c.lines.flat());
          expect(seen.size).toBe(c.stars.length);
          for (const i of seen) expect(i).toBeLessThan(c.stars.length);
        }
      }
    const strip = (l: ReturnType<typeof randomSky>) => l.map(({ id: _, ...c }) => c);
    expect(strip(randomSky('rect', 5, 3))).toEqual(strip(randomSky('rect', 5, 3)));
  });
  it('連線可以加、可以拿掉；刪星星時連線跟著改', () => {
    const c = {
      id: 'c',
      name: '',
      latin: '',
      myth: '',
      stars: [1, 2, 3].map((v) => ({ x: v, y: v, mag: 3 })),
      lines: [
        [0, 1],
        [1, 2],
      ] as [number, number][],
    };
    toggleLine(c, 2, 0);
    expect(c.lines).toHaveLength(3);
    toggleLine(c, 0, 1);
    expect(c.lines).toHaveLength(2);
    removeStar(c, 1);
    expect(c.stars).toHaveLength(2);
    expect(c.lines.map((l) => [...l].sort())).toEqual([[0, 1]]);
  });
  it('給玩家的不寫名字和傳說；傳說文字', () => {
    const sets = randomSky('circle', 3, 2);
    const d = {
      title: '夜空',
      shape: 'circle' as const,
      style: 'classic' as const,
      sets,
      density: 100,
      milky: true,
      grid: true,
      names: true,
      myths: true,
      count: 3,
      seed: 2,
    };
    const text = (p: Picture) => JSON.stringify(p);
    expect(text(skyPicture(d, false))).toContain(sets[0]!.name);
    expect(text(skyPicture(d, true))).not.toContain(sets[0]!.name);
    expect(mythText(d)).toContain(`【${sets[0]!.name}】`);
    expect(chartTop({ ...d, title: ' ' })).toBe(0);
  });
});
