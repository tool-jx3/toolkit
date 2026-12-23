/** 文字裝飾產生器：排法、對稱、英文字體、讀回存檔；共用的 core/textart */
import { describe, expect, it } from 'vitest';
import { BLANK, centeredLine, cleanArt, emWidth, isCommon } from '@/core/textart';
import { asPiece, initialDoc, initialRecipe, shelf, tool } from '@/tools/text-deco/model';
import { MOTIF_RULES, MOTIFS } from '@/tools/text-deco/motifs';
import {
  KINDS,
  LETTERS,
  mirror,
  page,
  type Recipe,
  render,
  styleText,
} from '@/tools/text-deco/rules';

const recipe = (over: Partial<Recipe> = {}): Recipe => ({ ...initialRecipe(), ...over });
const each = (fn: (over: Pick<Recipe, 'kind' | 'motif'>) => void) => {
  for (const kind of KINDS) for (const motif of MOTIFS) fn({ kind, motif });
};
const EMOJI = /\p{Emoji_Presentation}|\ufe0f/u;

describe('排出來的裝飾', () => {
  it('每一種每一個主題都有一頁不重複的，填的字在裡面', () => {
    each((x) => {
      const texts = page(recipe(x), 10).map(render);
      expect(new Set(texts).size, `${x.kind} ${x.motif}`).toBe(10);
      for (const t of texts) {
        expect(t).not.toMatch(/undefined|NaN/);
        expect(t.includes('第一幕')).toBe(!['mark', 'line'].includes(x.kind));
        expect(t.split('\n').length).toBe(x.kind === 'banner' ? 3 : x.kind === 'scene' ? 5 : 1);
      }
    });
  });
  it('只用常見的符號、加不加表情符號', () => {
    each((x) => {
      for (const o of page(recipe({ ...x, common: true, text: '' }), 10))
        expect(isCommon(render(o).replaceAll('\ufe0e', '')), render(o)).toBe(true);
      for (const o of page(recipe({ ...x, text: '' }), 10)) expect(render(o)).not.toMatch(EMOJI);
      expect(
        page(recipe({ ...x, emoji: true }), 10)
          .map(render)
          .join(''),
      ).toMatch(EMOJI);
    });
  });
  it('左右包住是對稱的', () => {
    expect(mirror(['˚', ' ', '꒰', ' ', '୨୧'])).toEqual(['୨୧', ' ', '꒱', ' ', '˚']);
    for (const o of page(recipe({ kind: 'frame', motif: 'wing', text: 'X' }), 10)) {
      const [l, r] = render(o).split('X') as [string, string];
      expect(emWidth(l)).toBeCloseTo(emWidth(r));
    }
  });
  it('寬度、行數有作用；好幾行的字都在', () => {
    const w = (width: number) => emWidth(render(recipe({ kind: 'line', width })));
    expect(w(28)).toBeGreaterThan(w(8) * 2);
    for (const rows of [3, 9])
      expect(render(recipe({ kind: 'scene', rows })).split('\n')).toHaveLength(rows);
    const two = render(recipe({ text: '第一幕\n雨夜的洋館' }));
    expect(two.split('\n')).toHaveLength(4);
    expect(two).toContain('雨夜的洋館');
  });
  it('主題的符號成對、沒有空的', () => {
    for (const m of Object.values(MOTIF_RULES)) {
      for (const list of [m.main, m.small, m.fill, m.emoji]) {
        expect(list.length).toBeGreaterThan(1);
        expect(list.every(Boolean)).toBe(true);
      }
      expect(m.wrap.flat().every(Boolean)).toBe(true);
    }
  });
});

describe('英文與數字的字體', () => {
  const ALL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  it('每個字都換成自己的那一個，中文不動', () => {
    for (const k of LETTERS) {
      const out = styleText(ALL, k);
      expect([...out]).toHaveLength(62);
      if (k !== 'caps') {
        expect(new Set(out).size, k).toBe(62);
        expect(out.normalize('NFKC'), k).toBe(ALL);
      }
      expect(styleText('第一幕！', k)).toBe('第一幕！');
    }
    expect(styleText('Hi', 'caps')).toBe('ʜɪ');
    expect(styleText('Zz9', 'double')).toBe('ℤ𝕫𝟡');
  });
  it('字和字分開', () => {
    expect(render(recipe({ kind: 'frame', text: 'ABC', spaced: true }))).toContain('A B C');
  });
});

describe('core/textart', () => {
  it('對到中心，行首用不會被刪掉的空白', () => {
    const line = centeredLine([{ text: '♡', center: 5 }]);
    expect(line.startsWith(BLANK)).toBe(true);
    expect(emWidth(line) - emWidth('♡') / 2).toBeCloseTo(5, 0);
    expect(centeredLine([{ text: '♡', center: 0 }])).toBe('♡');
  });
  it('整理：空白行拿掉、有上限', () => {
    expect(cleanArt('  a\r\n\n \u2800\nb  ', 99, 9)).toBe('  a\nb');
    expect(cleanArt('a\nb\nc', 99, 2)).toBe('a\nb');
    expect(cleanArt('abcdef', 3, 2)).toBe('abc');
  });
});

describe('存檔', () => {
  it('存了讀回來一模一樣，壞資料整理成可以用的', () => {
    expect(tool.normalize(JSON.parse(JSON.stringify(initialDoc())))).toEqual(initialDoc());
    each((x) => {
      const p = { recipe: recipe(x), art: '自己改過' };
      expect(asPiece(JSON.parse(JSON.stringify(p)))).toEqual(p);
    });
    for (const bad of [null, 3, {}, { recipe: { kind: 1, width: 'x', seed: -5 }, art: 7 }])
      expect(tool.normalize(bad).art.length).toBeGreaterThan(3);
    expect(shelf.normalize({ kept: [{ art: 'x' }, { art: 'x' }] }).kept).toHaveLength(1);
  });
});
