/** 開場圖：每一張都畫得出來，16 個工具都放得進玩家的 HTML，舊存檔有後備值 */
import { describe, expect, it } from 'vitest';
import { OPENING_OPTIONS, OPENING_PICKS, OPENINGS } from '@/core/vector/openingIds';
import { openingSvg } from '@/core/vector/openings';
import * as anomaly from '@/tools/anomaly-file/model';
import * as balance from '@/tools/balance-puzzle/model';
import * as bomb from '@/tools/bomb-puzzle/model';
import * as elevator from '@/tools/elevator-panel/model';
import * as book from '@/tools/gamebook/model';
import { sampleBook } from '@/tools/gamebook/sample';
import * as jug from '@/tools/jug-puzzle/model';
import * as lockpick from '@/tools/lockpick/model';
import * as maze from '@/tools/maze-walk/model';
import * as melody from '@/tools/melody-puzzle/model';
import * as pipe from '@/tools/pipe-puzzle/model';
import * as potion from '@/tools/potion-puzzle/model';
import { playConfig } from '@/tools/prescript-pager/exportHtml';
import * as pager from '@/tools/prescript-pager/model';
import * as letter from '@/tools/secret-letter/model';
import * as slide from '@/tools/slide-puzzle/model';
import * as lights from '@/tools/tile-lights/model';
import * as truth from '@/tools/truth-puzzle/model';

type Model = {
  initialDoc: () => { opening: string };
  normalize: (raw: unknown) => { opening: string };
};
const MODELS: Record<string, Model> = {
  anomaly,
  balance,
  bomb,
  elevator,
  jug,
  lockpick,
  maze,
  melody,
  pipe,
  potion,
  pager,
  letter,
  slide,
  lights,
  truth,
};
const without = (doc: object): object => ({ ...doc, opening: undefined });

describe('開場圖', () => {
  it.each(OPENINGS)('%s：座標都是數字，每次一樣，給裝飾用', (id) => {
    const svg = openingSvg(id);
    expect(svg).toMatch(/^<svg /);
    expect(svg).not.toMatch(/NaN|undefined|null|Infinity/);
    expect(svg).toContain('aria-hidden="true"');
    expect(svg.length).toBeLessThan(80_000);
  });
  it('漸層與裁切的代號不會撞到別張（結束畫面和開始畫面放在同一頁）', () => {
    for (const id of OPENINGS) {
      const svg = openingSvg(id);
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!);
      expect(new Set(ids).size, id).toBe(ids.length);
      for (const [, used] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids, id).toContain(used);
    }
  });
  it('不放圖是空字串，選單的名字不重複', () => {
    expect(openingSvg('none')).toBe('');
    expect(new Set(OPENING_OPTIONS.map((o) => o.label)).size).toBe(OPENING_PICKS.length);
  });
  it.each(Object.keys(MODELS))('%s：預設有圖，舊存檔用預設，選過的留著', (name) => {
    const m = MODELS[name]!;
    const first = m.initialDoc();
    expect(OPENINGS).toContain(first.opening);
    expect(m.normalize(without(first)).opening).toBe(first.opening);
    expect(m.normalize({ ...first, opening: 'none' }).opening).toBe('none');
    expect(m.normalize({ ...first, opening: '沒有這張' }).opening).toBe(first.opening);
  });
  it('有主題的工具：舊存檔用那個主題的圖', () => {
    for (const [m, themes] of [
      [jug, jug.THEMES],
      [maze, maze.THEMES],
      [potion, potion.THEMES],
      [slide, slide.THEMES],
      [lights, lights.THEMES],
    ] as const)
      for (const theme of themes) {
        const got = (m as Model).normalize(without({ ...m.initialDoc(), theme }));
        expect(got.opening).toBe((m.OPENING as Record<string, string>)[theme]);
      }
  });
  it('遊戲書：範例有圖，舊的書不放', () => {
    expect(sampleBook().opening).toBe('platform');
    expect(book.normalize(without(sampleBook())).opening).toBe('none');
  });
  it('玩家的 HTML 只帶選到的那一張；不放圖就沒有', () => {
    const doc = pager.initialDoc();
    expect(playConfig(doc).opening).toBe(openingSvg('alley'));
    expect(playConfig({ ...doc, opening: 'none' }).opening).toBe('');
  });
});
