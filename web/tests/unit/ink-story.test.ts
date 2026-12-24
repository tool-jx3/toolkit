/** ink 分支劇情：範例都玩得完、錯誤翻成中文、上色不掉字、自動試玩找得到斷掉的地方；遊戲書轉 ink */
import { describe, expect, it } from 'vitest';
import { toInk } from '@/tools/gamebook/ink';
import { initialDoc as bookDoc, normalize as normalizeBook } from '@/tools/gamebook/model';
import { mapBook } from '@/tools/ink-story/map';
import { useSample as applySample, initialDoc, normalize } from '@/tools/ink-story/model';
import { autoplay, compile } from '@/tools/ink-story/runner';
import { SAMPLES } from '@/tools/ink-story/samples';
import { picsOf, pieces, scan, speakersOf, varsOf } from '@/tools/ink-story/scan';
import { SNIPPETS } from '@/tools/ink-story/strings';

describe('ink 分支劇情', () => {
  for (const s of SAMPLES)
    it(`範例「${s.label}」沒有錯、每一節都走得到、沒有斷掉`, () => {
      const c = compile(s.source);
      expect(c.problems).toEqual([]);
      expect(c.json).toContain('inkVersion');
      const r = autoplay(s.source, 300)!;
      expect(r.bad).toEqual([]);
      expect(r.never).toEqual([]);
      expect(r.ends.length).toBeGreaterThan(0);
      const nodes = scan(s.source);
      expect(mapBook(nodes).parts.length).toBe(nodes.filter((n) => !n.isFunction).length);
      const d = initialDoc();
      applySample(d, s);
      expect(normalize(structuredClone(d))).toEqual(d);
    }, 30_000);
  it('小抄的每一種寫法放進故事都編得過', () => {
    for (const g of SNIPPETS)
      for (const s of g.list) {
        const own = /VAR|LIST/.test(s.text);
        const src = `${s.text.includes('VAR 體力') ? '' : 'VAR 體力 = 3\n'}VAR 變數 = 1\n${own ? s.text : ''}開始。\n${own ? '' : s.text}* [走] -> 節的名字\n- -> 節的名字\n=== 節的名字 ===\n到了。\n${s.note.includes('->->') ? '->->' : '-> END'}\n`;
        expect(
          compile(src).problems.filter((p) => p.serious),
          s.label,
        ).toEqual([]);
      }
  });
  it('錯誤是中文、行號對', () => {
    const p = compile('你好。\n-> 不存在的地方\n').problems;
    expect(p[0]).toMatchObject({ line: 2, serious: true });
    expect(p[0]!.text).toContain('不存在的地方');
    expect(p[0]!.text).toMatch(/[一-龥]{4}/);
  });
  it('斷掉的地方、從來沒走到的節', () => {
    const r = autoplay(
      '-> 路口\n=== 路口 ===\n* [左] 走進死巷。\n* [右] -> 出口\n=== 出口 ===\n# 結局: 天亮\n天亮了。\n-> END\n=== 密室 ===\n沒人來過。\n-> END\n',
      60,
    )!;
    expect(r.bad).toHaveLength(1);
    expect(r.never).toEqual(['密室']);
    expect(r.ends.map((e) => e.name)).toEqual(['天亮']);
    expect(r.ends[0]!.picks).toHaveLength(1);
  });
  it('一直繞圈的故事停得下來', () => {
    const r = autoplay('-> 甲\n=== 甲 ===\n+ [再來]\n-> 甲\n', 3, 40)!;
    expect(r.long).toBe(3);
  });
  it('上色不掉字；認得變數、說話的人、圖', () => {
    const src = SAMPLES.map((s) => s.source).join('\n/* 註\n解 */\n');
    let inside = false;
    for (const line of src.split('\n')) {
      const p = pieces(line, inside);
      expect(p.list.map((v) => v.text).join('')).toBe(line);
      inside = p.inside;
    }
    const t = 'VAR 體力 = 3\n小明：早安。\n小明：走吧。\n# 圖: 教室\n# 背景圖: 天空\n';
    expect(varsOf(t)).toEqual(['體力']);
    expect(speakersOf(t)).toContain('小明');
    expect(picsOf(t)).toEqual(expect.arrayContaining(['教室', '天空']));
  });
});

describe('遊戲書轉成 ink', () => {
  it('範例轉出來編得過、每一節都在、結局都到得了', () => {
    const d = normalizeBook(bookDoc());
    const src = toInk(d);
    expect(compile(src).problems.filter((p) => p.serious)).toEqual([]);
    const r = autoplay(src, 400)!;
    expect(r.bad).toEqual([]);
    expect(r.ends.length).toBeGreaterThanOrEqual(2);
  }, 30_000);
});
