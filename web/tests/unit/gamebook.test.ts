/** 遊戲書：檢查、段落號碼、純文字存了再讀、刪掉之後的連結、給玩家的內容 */
import { describe, expect, it } from 'vitest';
import { bookPages, mapLayout } from '@/tools/gamebook/art';
import { checkBook, isSerious } from '@/tools/gamebook/check';
import { playConfig } from '@/tools/gamebook/exportHtml';
import {
  initialDoc,
  itemsOf,
  LOOKS,
  MAX_CHOICES,
  MAX_PARTS,
  newChoice,
  newPart,
  normalize,
  unlinkPart,
  unlinkStat,
} from '@/tools/gamebook/model';
import { numbersOf, plainBook, readSource, writeSource } from '@/tools/gamebook/numbering';

describe('檢查', () => {
  it('範例沒有要改的地方，每個結局都走得到', () => {
    const r = checkBook(initialDoc());
    expect(r.problems.filter(isSerious)).toEqual([]);
    expect(r.endings.length).toBeGreaterThanOrEqual(3);
    for (const e of r.endings) expect(e.steps).not.toBeNull();
    expect(r.depth.get('start')).toBe(0);
  });
  it('沒接好、死路、走不到、沒有結局都找得到', () => {
    const d = { ...initialDoc(), stats: [], bag: '' };
    d.parts = [
      newPart('甲', {
        id: 'a',
        text: '甲',
        choices: [newChoice('b', '去'), newChoice('', '空的')],
      }),
      newPart('乙', { id: 'b', text: '乙' }),
      newPart('丙', { id: 'c', text: '丙', choices: [newChoice('a', '回去')] }),
    ];
    const kinds = checkBook(d).problems.map((p) => p.kind);
    for (const k of ['loose', 'dead', 'orphan', 'noEnding']) expect(kinds).toContain(k);
  });
  it('要的東西沒有地方拿得到，會提醒', () => {
    const d = { ...initialDoc(), stats: [], bag: '' };
    d.parts = [
      newPart('甲', {
        id: 'a',
        text: '甲',
        choices: [newChoice('b', '開門', { need: 'has', item: '鑰匙' })],
      }),
      newPart('乙', { id: 'b', text: '乙', ending: 'good' }),
    ];
    const kinds = () => checkBook(d).problems.map((p) => p.kind);
    expect(kinds()).toContain('item');
    d.bag = '鑰匙';
    expect(kinds()).not.toContain('item');
  });
});
describe('段落號碼', () => {
  it('開頭永遠是 1、每段不一樣、同一個編號打散的結果一樣', () => {
    const d = initialDoc();
    const no = numbersOf(d);
    expect(no.get(d.parts[0]!.id)).toBe(1);
    expect([...no.values()].sort((a, b) => a - b)).toEqual(d.parts.map((_, i) => i + 1));
    expect(numbersOf(d)).toEqual(no);
    expect(numbersOf({ ...d, seed: d.seed + 1 })).not.toEqual(no);
    expect([...numbersOf({ ...d, shuffle: false }).values()]).toEqual(d.parts.map((_, i) => i + 1));
  });
  it('印成的文字裡，每個「前往」的號碼都有那一段', () => {
    const t = plainBook(initialDoc());
    const heads = new Set([...t.matchAll(/【(\d+)】/g)].map((m) => m[1]));
    expect(heads.size).toBe(initialDoc().parts.length);
    expect(t).not.toContain('undefined');
  });
});
describe('純文字', () => {
  it('寫出來再讀回去，內容一樣', () => {
    const d = initialDoc();
    const source = writeSource(d);
    const back = readSource(source, d);
    expect(back.notes).toEqual([]);
    expect(back.parts.map((p) => p.id)).toEqual(d.parts.map((p) => p.id));
    expect(writeSource({ ...d, parts: back.parts, stats: back.stats })).toBe(source);
  });
  it('新寫的讀得懂：條件、擲骰、拿東西、結局', () => {
    const empty = { ...initialDoc(), stats: [], parts: [newPart('空')] };
    const { parts, stats, notes } = readSource(
      '# 門口\n門關著。\n+ 鑰匙、手電筒\n@ 體力 -2\n* 開鎖 [有 鑰匙] -> 裡面\n* 撞開 [2D6+體力 >= 9] -> 裡面 | 受傷\n\n# 裡面\n到了。\n= 好結局\n\n# 受傷\n好痛。\n* 再來 → 門口',
      empty,
    );
    expect(notes).toEqual([]);
    expect(stats.map((s) => s.name)).toEqual(['體力']);
    const [door, inside, hurt] = parts;
    expect(itemsOf(door!.gain)).toEqual(['鑰匙', '手電筒']);
    expect(door!.change[stats[0]!.id]).toBe(-2);
    expect(door!.choices[0]).toMatchObject({ need: 'has', item: '鑰匙', to: inside!.id });
    expect(door!.choices[1]).toMatchObject({
      roll: 'sum',
      dice: 2,
      sides: 6,
      target: 9,
      to: inside!.id,
      fail: hurt!.id,
      bonus: stats[0]!.id,
    });
    expect(inside!.ending).toBe('good');
    expect(hurt!.choices[0]!.to).toBe(door!.id);
  });
  it('接到不存在的段落會說', () => {
    const { notes, parts } = readSource('# 甲\n字\n* 走 -> 沒有這一段', initialDoc());
    expect(notes.length).toBeGreaterThan(0);
    expect(parts[0]!.choices[0]!.to).toBe('');
  });
});
describe('資料', () => {
  it('刪掉段落、數值後，用到它的地方一起清掉', () => {
    const d = initialDoc();
    unlinkPart(d, 'stairs');
    unlinkStat(d, 'nerve');
    const all = d.parts.flatMap((p) => p.choices);
    expect(all.some((c) => c.to === 'stairs' || c.fail === 'stairs')).toBe(false);
    expect(all.some((c) => c.bonus === 'nerve' || c.stat === 'nerve')).toBe(false);
    expect(d.parts.some((p) => 'nerve' in p.change)).toBe(false);
  });
  it('讀壞掉的檔：重複的 id 換掉、接不到的清掉、數量有上限', () => {
    expect(normalize(null).parts.length).toBeGreaterThan(5);
    const d = normalize({
      look: '沒有這種',
      parts: [...Array.from({ length: MAX_PARTS + 5 }, () => ({ id: 'x', text: '字' }))].map(
        (p, i) =>
          i ? p : { ...p, choices: Array.from({ length: 9 }, () => ({ id: 'c', to: '不存在' })) },
      ),
    });
    expect(d.parts).toHaveLength(MAX_PARTS);
    expect(new Set(d.parts.map((p) => p.id)).size).toBe(MAX_PARTS);
    expect(d.parts[0]!.choices).toHaveLength(MAX_CHOICES);
    expect(new Set(d.parts[0]!.choices.map((c) => c.id)).size).toBe(MAX_CHOICES);
    expect(d.parts[0]!.choices.every((c) => c.to === '')).toBe(true);
    expect(LOOKS).toContain(d.look);
  });
  it('自己存的檔讀回來一樣', () => {
    const d = initialDoc();
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
});
describe('輸出', () => {
  it('給玩家的內容：前往的都是真的段落', () => {
    const d = initialDoc();
    const c = playConfig(d, new Map());
    expect(c.parts).toHaveLength(d.parts.length);
    for (const p of c.parts)
      for (const x of p.choices) {
        expect(c.parts[x.to]).toBeDefined();
        if (x.roll !== 'none') expect(c.parts[x.fail]).toBeDefined();
      }
    /* 作者自己認的名字不可以交給玩家 */
    expect(JSON.stringify(c)).not.toContain('踩空"');
  });
  it('地圖：每一段都有位置、不會疊在一起', () => {
    const d = initialDoc();
    const { at: spots } = mapLayout(d);
    const at = d.parts.map((p) => `${spots.get(p.id)?.x},${spots.get(p.id)?.y}`);
    expect(at.join()).not.toContain('undefined');
    expect(at).toHaveLength(d.parts.length);
    expect(new Set(at).size).toBe(at.length);
  });
  it('每種樣子都印得出來；很長的內文會換頁', () => {
    for (const look of LOOKS)
      expect(bookPages({ ...initialDoc(), look }).length).toBeGreaterThan(1);
    const d = initialDoc();
    d.parts[0]!.text = '很長的內文，'.repeat(600);
    expect(bookPages(d).length).toBeGreaterThan(bookPages(initialDoc()).length + 1);
  });
});
