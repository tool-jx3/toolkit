/** 跑團海報（docs/refactor/specs/session-poster.md） */
import { describe, expect, it } from 'vitest';
import { GOOGLE_FONTS } from '@/core/fonts';
import { polishPreset } from '@/core/polish';
import type { Picture, Shape } from '@/core/vector';
import { lightness } from '@/core/vector/kit';
import { posterPicture, SIZES, styleOf, wordsOf } from '@/tools/session-poster/art';
import { flow, readable, splitTitle } from '@/tools/session-poster/kit';
import {
  chooseStyle,
  initialDoc,
  normalize,
  type PosterDoc,
  STYLE_IDS,
} from '@/tools/session-poster/model';
import { POSTER_STYLES } from '@/tools/session-poster/styles';

const texts = (items: readonly Shape[]): string[] =>
  items.flatMap((s) => (s.type === 'text' ? [s.text] : s.type === 'group' ? texts(s.items) : []));
const all = (p: Picture) => texts(p.items).join('');
const LONG: Partial<PosterDoc> = {
  title: '失落的王國與被遺忘的七位守護者之歌',
  english: 'The Lost Kingdom and the Seven Forgotten Guardian',
  info: '2027 年 1 月 3 日\n規則：第五版\n五位玩家\n台北車站\n場地費兩百元',
};
const EMPTY: Partial<PosterDoc> = { title: '', english: '', tagline: '', info: '', credit: '' };

describe('每一種風格', () => {
  it('27 種，編號與名稱不重複，每一種三組不同的配色', () => {
    expect(POSTER_STYLES).toHaveLength(27);
    expect(new Set(STYLE_IDS).size).toBe(27);
    expect(new Set(POSTER_STYLES.map((s) => s.name)).size).toBe(27);
    for (const s of POSTER_STYLES) {
      expect(s.palettes).toHaveLength(3);
      expect(new Set(s.palettes.map((p) => p.join())).size, s.id).toBe(3);
      for (const c of s.palettes.flat()) expect(c).toMatch(/^#[0-9a-f]{6}$/);
      if (s.polish) expect(polishPreset(s.polish), s.id).toBeTruthy();
    }
  });
  it('字型都在字型清單裡，圖上用到的也都有先載入', () => {
    const known = new Set(GOOGLE_FONTS.map((f) => f.family));
    for (const s of POSTER_STYLES) {
      const listed = new Set(s.fonts.map(([f, w]) => `${f}/${w}`));
      for (const [f] of s.fonts) expect(known.has(f), f).toBe(true);
      const d = { ...initialDoc(), style: s.id };
      const walk = (items: readonly Shape[]): void => {
        for (const x of items)
          if (x.type === 'group') walk(x.items);
          else if (x.type === 'text' && x.family)
            expect(listed, `${s.id}：${x.text}`).toContain(
              `${x.family.replace(/"/g, '')}/${x.weight ?? 400}`,
            );
      };
      walk(posterPicture(d, 1528, null).items);
    }
  });
  it.each(STYLE_IDS)('%s：三種尺寸、長的與空白的字都畫得出來，沒有 NaN', (style) => {
    for (const { h } of SIZES)
      for (const more of [{}, LONG, EMPTY]) {
        const p = posterPicture({ ...initialDoc(), style, ...more }, h, null);
        expect([p.width, p.height]).toEqual([1080, h]);
        const s = JSON.stringify(p, (k, v) => {
          if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${k} 是 ${v}`);
          return v;
        });
        expect(s).not.toMatch(/NaN|Infinity|undefined/);
      }
  });
  it.each(STYLE_IDS)('%s：填的每一項都在圖上', (style) => {
    const base = { ...initialDoc(), style, colors: styleOf(style).palettes[0]! };
    for (const d of [base, { ...base, ...LONG }]) {
      const on = all(posterPicture(d, 1350, null))
        .replace(/\s/g, '')
        .toUpperCase();
      const w = wordsOf(d);
      const parts = [w.title, w.english, w.tagline, ...w.info, ...w.credit.split(/[：:]/)];
      for (const t of parts) {
        const want = t.replace(/\s/g, '').toUpperCase();
        expect(on.includes(want), `${style}：${t}`).toBe(true);
      }
    }
  });
  it('同一個排法每次畫的都一樣，換一種排法就不同', () => {
    const d = { ...initialDoc(), style: 'aurora' };
    const draw = (seed: number) => JSON.stringify(posterPicture({ ...d, seed }, 1528, null));
    expect(draw(3)).toBe(draw(3));
    expect(draw(3)).not.toBe(draw(4));
  });
});

describe('排字', () => {
  it('分行：先看空白與換行，再來是「的、之、與」後面，標點不放在行首', () => {
    expect(splitTitle('霧港的最後一班船', 2)).toEqual(['霧港的', '最後一班船']);
    expect(splitTitle('霧港 最後一班船', 2)).toEqual(['霧港', '最後一班船']);
    expect(splitTitle('一\n二三四五', 1)).toEqual(['一', '二三四五']);
    expect(splitTitle('夜', 2)).toEqual(['夜']);
    for (const t of ['誰殺了知更鳥？是我', '你好，世界的盡頭'])
      for (const l of splitTitle(t, 2)) expect(l).not.toMatch(/^[，？]/);
    expect(splitTitle('失落的王國與七位守護者', 2).join('')).toBe('失落的王國與七位守護者');
  });
  it('資訊太長才排成兩行，兩行一樣大', () => {
    expect(flow(['A', 'B'], 0, 0, 20, 900)).toHaveLength(1);
    const two = flow(['一'.repeat(20), '二'.repeat(20), '三'.repeat(20)], 0, 0, 20, 500);
    expect(two).toHaveLength(2);
    const sizes = two.map((s) => (s.type === 'text' ? s.size : 0));
    expect(sizes[0]).toBe(sizes[1]);
  });
  it('選比較看得清楚的顏色', () => {
    expect(readable('#000000', '#222222', '#eeeeee')).toBe('#eeeeee');
    expect(lightness('#ffffff')).toBeGreaterThan(lightness('#000000'));
  });
});

describe('設定', () => {
  it('換風格：顏色跟著換；自己調過的後製留著，風格附的才換', () => {
    const d = { ...initialDoc() };
    chooseStyle(d, 'cyber');
    expect(d.colors).toEqual(styleOf('cyber').palettes[0]);
    /* 維多利亞附「印刷」；這裡沒有套，表示使用者拿掉了 */
    expect(d.polish).toBeUndefined();
    chooseStyle(d, 'deco');
    chooseStyle(d, 'cyber');
    expect(d.polish?.preset).toBe('neon');
    d.polish!.grain = 77;
    chooseStyle(d, 'aurora');
    expect(d.polish?.grain).toBe(77);
  });
  it('存了讀回來一模一樣；壞的資料整理成可以用的', () => {
    const { polish: _, ...d } = initialDoc();
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    for (const bad of [null, 3, 'x', [], { style: '?', colors: ['red'], zoom: 1e9, seed: 'a' }]) {
      const n = normalize(bad);
      expect(STYLE_IDS).toContain(n.style);
      expect(n.colors).toHaveLength(5);
      expect(n.zoom).toBeLessThanOrEqual(300);
    }
  });
  it('資訊最多 5 行，空行不算；沒有劇本名時有替代的字', () => {
    const w = wordsOf({ ...initialDoc(), title: ' ', info: 'a\n\nb\nc\nd\ne\nf' });
    expect(w.info).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(w.title).toBe('未命名的故事');
  });
});
