// @vitest-environment jsdom
/** 遊戲書：檢查、段落號碼、純文字存了再讀、刪掉之後的連結、給玩家的內容 */
import { describe, expect, it } from 'vitest';
import { playerKit } from '@/core/interactive/playerKit';
import { puzzleFrame } from '@/core/interactive/puzzleFrame';
import { bookPages, mapLayout } from '@/tools/gamebook/art';
import { checkBook, isSerious } from '@/tools/gamebook/check';
import { mountBook } from '@/tools/gamebook/engine';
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
  it('內文像記號、選項裡有箭頭和方括號、名字很長又重複，寫出再讀回也一樣', () => {
    const long = '很長很長的段落名字'.repeat(4).slice(0, 30);
    const d = { ...initialDoc(), stats: [], bag: '' };
    d.parts = [
      newPart('開門->進去→裡面', {
        id: 'a',
        text: '# 不是標題\n- 清單\n\\- 本來就有斜線\n　* 縮排的\n= 等於\n-5 度\n「- 一」',
        choices: [
          newChoice('b', '從 A -> B 走 [小心]\\'),
          newChoice('c', '往左 → 往右', { need: 'has', item: '[銀] 鑰匙' }),
          newChoice('', '還沒接 -> 的'),
        ],
      }),
      newPart(long, { id: 'b', text: '乙' }),
      newPart(long, { id: 'c', text: '丙' }),
    ];
    const back = readSource(writeSource(d), d);
    expect(back.notes).toEqual([]);
    expect(back.parts.map((p) => p.id)).toEqual(['a', 'b', 'c']);
    expect(back.parts.map((p) => p.text)).toEqual(d.parts.map((p) => p.text));
    expect(back.parts[0]).toMatchObject({ gain: '', lose: '', ending: '' });
    const pick = (p: (typeof d.parts)[0]) =>
      p.choices.map(({ text, to, need, item }) => ({ text, to, need, item }));
    expect(pick(back.parts[0]!)).toEqual(pick(d.parts[0]!));
  });
  it('超過段數上限：說有幾段沒放進來，不會多出「開頭」', () => {
    const source = Array.from({ length: MAX_PARTS + 3 }, (_, i) => `# 第${i}\n字${i}`).join('\n');
    const { parts, notes } = readSource(source, initialDoc());
    expect(parts).toHaveLength(MAX_PARTS);
    expect(parts.filter((p) => p.name === '開頭')).toEqual([]);
    expect(parts.at(-1)!.text).toBe(`字${MAX_PARTS - 1}`);
    expect(notes).toEqual([`最多 ${MAX_PARTS} 段，後面的 3 段沒有放進來。`]);
  });
  it('接到不存在的段落會說', () => {
    const { notes, parts } = readSource('# 甲\n字\n* 走 -> 沒有這一段', initialDoc());
    expect(notes.length).toBeGreaterThan(0);
    expect(parts[0]!.choices[0]!.to).toBe('');
  });
});
describe('數值歸零', () => {
  it('重新打開接著讀、按上一步退回，都還是只能前往指定的段落', () => {
    localStorage.clear();
    const d = {
      ...initialDoc(),
      bag: '',
      stats: [{ id: 's', name: '體力', start: 2, max: 9, zero: 'end' }],
    };
    d.parts = [
      newPart('甲', { id: 'a', text: '甲', choices: [newChoice('b', '跳下去')] }),
      newPart('乙', {
        id: 'b',
        text: '乙',
        change: { s: -5 },
        choices: [newChoice('c', '繼續走')],
      }),
      newPart('丙', { id: 'c', text: '丙', ending: 'good' }),
      newPart('倒下', { id: 'end', text: '倒下', choices: [newChoice('a', '醒來')] }),
    ];
    const cfg = { ...playConfig(d, new Map()), save: 'gb-test', back: true };
    const open = () => {
      const root = document.createElement('div');
      mountBook(root, cfg, { kit: playerKit, frame: puzzleFrame });
      const names = () => [...root.querySelectorAll('button')].map((b) => b.textContent ?? '');
      const press = (t: string) =>
        [...root.querySelectorAll('button')].find((b) => b.textContent?.includes(t))!.click();
      return { names, press };
    };
    const has = (list: string[], t: string) => list.some((x) => x.includes(t));
    const one = open();
    one.press(cfg.labels.start!);
    one.press('跳下去');
    expect(has(one.names(), '繼續走')).toBe(false);
    const two = open();
    two.press(cfg.labels.resume!);
    expect(has(two.names(), '繼續走')).toBe(false);
    two.press(cfg.labels.next!);
    expect(has(two.names(), '醒來')).toBe(true);
    two.press(cfg.labels.back!);
    expect(has(two.names(), '繼續走')).toBe(false);
    expect(has(two.names(), cfg.labels.next!)).toBe(true);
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
