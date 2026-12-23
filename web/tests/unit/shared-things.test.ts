// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeSwaps } from '@/core/fonts/swaps';
import { type MyPic, PICS_MAX, PICS_MAX_BYTES, picsToDrop, toolOfPath } from '@/core/mine/pics';
import { addMyColors, MY_COLORS_MAX, rememberColor, rememberFont } from '@/core/mine/shelf';
import { createDocTool } from '@/core/storage';
import { freeName, titleOf } from '@/core/storage/works';
import { type Picture, pictureSvg } from '@/core/vector';
import {
  faceKey,
  facesReady,
  facesVersion,
  type PictureFace,
  pictureFaces,
  setPictureFaces,
  showFaces,
  shownFaces,
} from '@/core/vector/faces';

const stored = (name: string) =>
  JSON.parse(localStorage.getItem(`trpg-toolkit:_shared:${name}`) ?? 'null');
beforeEach(() => localStorage.clear());

describe('我的顏色、最近用過的字型', () => {
  it('重複的、寫法不對的不收，回傳真的加了幾個', () => {
    expect(addMyColors(['#FF0000', '#ff0000', 'red', '#00ff00'])).toBe(2);
    expect(addMyColors(['#ff0000'])).toBe(0);
    expect(stored('colors').saved).toEqual(['#ff0000', '#00ff00']);
  });
  it('放滿了就不再加', () => {
    const many = Array.from({ length: 40 }, (_, i) => `#0000${i.toString(16).padStart(2, '0')}`);
    expect(addMyColors(many)).toBe(MY_COLORS_MAX);
  });
  it('最近用過的排在最前面、不重複', () => {
    for (const c of ['#111111', '#222222', '#111111']) rememberColor(c);
    expect(stored('colors').recent).toEqual(['#111111', '#222222']);
    for (const family of ['A', 'B', 'A']) rememberFont({ source: 'google', family });
    expect(stored('fonts').map((f: { family: string }) => f.family)).toEqual(['A', 'B']);
  });
});

describe('我的圖', () => {
  const pic = (id: string, at: number, more: Partial<MyPic> = {}) =>
    ({ id, at, bytes: 1000, kept: false, ...more }) as MyPic;
  it('超過張數或容量時從最舊的丟，留著的不丟', () => {
    const list = Array.from({ length: PICS_MAX + 2 }, (_, i) => pic(`p${i}`, i));
    list[0]!.kept = true;
    expect(picsToDrop(list)).not.toContain('p0');
    expect(picsToDrop(list)).toContain('p1');
    expect(picsToDrop([pic('old', 1), pic('big', 2, { bytes: PICS_MAX_BYTES })])).toEqual(['old']);
  });
  it('從網址認出是哪個工具', () => {
    expect(toolOfPath('/tools/item-card/')).toBe('item-card');
  });
});

describe('我的作品的名字', () => {
  it('用內容裡的標題，重複時加編號', () => {
    expect(titleOf({ title: '  霧港  ' })).toBe('霧港');
    expect(freeName('霧港', [])).toBe('霧港');
    expect(freeName('霧港', ['霧港'])).not.toBe('霧港');
  });
});

describe('圖上的字型', () => {
  const pic: Picture = {
    width: 100,
    height: 100,
    items: [
      { type: 'text', x: 0, y: 0, text: '標題', size: 40, weight: 700 },
      {
        type: 'group',
        items: [
          { type: 'text', x: 0, y: 0, text: '小字', size: 10, family: '"Noto Serif TC", serif' },
          { type: 'text', x: 0, y: 0, text: '★', size: 90, family: 'Symbols' },
        ],
      },
    ],
  };
  const load = vi.fn(async () => true);
  const face: PictureFace = { css: '"新字型"', weight: () => 400, load };
  afterEach(() => {
    setPictureFaces(new Map());
    load.mockClear();
  });

  it('列出用到的字型：大的在前，只有符號的不算', () => {
    expect(faceKey(`'LXGW WenKai TC', serif`)).toBe('LXGW WenKai TC');
    expect(pictureFaces([pic])).toEqual(['Noto Sans TC', 'Noto Serif TC']);
  });
  it('只換指定的那一種，沒有換時輸出不變', () => {
    const before = pictureSvg(pic);
    setPictureFaces(new Map([['Noto Serif TC', face]]));
    const after = pictureSvg(pic);
    expect(after).toContain('font-family="&quot;新字型&quot;"');
    expect(after).toContain('font-weight="700"');
    setPictureFaces(new Map());
    expect(pictureSvg(pic)).toBe(before);
  });
  it('匯出前等字載好，載好後通知預覽重畫；一樣的字不重複載入', async () => {
    setPictureFaces(new Map([['Noto Sans TC', { ...face, css: '"另一個"' }]]));
    const v = facesVersion();
    await facesReady(() => [pic]);
    await facesReady(() => [pic]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledWith(400, '標題');
    expect(facesVersion()).toBeGreaterThan(v);
  });
  it('沒有換字型時不用畫圖來檢查', async () => {
    const pictures = vi.fn(() => [pic]);
    await facesReady(pictures);
    expect(pictures).not.toHaveBeenCalled();
  });
  it('預覽收掉之後不再列出', () => {
    const a = showFaces(['A', 'B']);
    const b = showFaces(['B', 'C']);
    expect(shownFaces()).toEqual(['A', 'B', 'C']);
    a();
    expect(shownFaces()).toEqual(['B', 'C']);
    b();
    expect(shownFaces()).toEqual([]);
  });
  it('讀回來的替換：壞掉的丟掉，都壞掉就當成沒有', () => {
    expect(
      normalizeSwaps({
        黑: { source: 'google', family: ' Huninn ', weight: 'x' },
        空: { source: 'google', family: '' },
        壞: { source: 'web', family: 'A', weight: 400 },
        無: null,
      }),
    ).toEqual({ 黑: { source: 'google', family: 'Huninn', weight: 400 } });
    expect(normalizeSwaps([])).toBeUndefined();
    expect(normalizeSwaps({ 空: {} })).toBeUndefined();
  });
  it('每個 createDocTool 的文件都留得住，沒有換的不會多出欄位', () => {
    const tool = createDocTool<{ a: number }>({
      id: 'swap-test',
      initial: () => ({ a: 1 }),
      normalize: () => ({ a: 1 }),
    });
    const pictureFonts = { x: { source: 'google', family: 'Huninn', weight: 400 } };
    expect(tool.normalize({ pictureFonts })).toEqual({ a: 1, pictureFonts });
    expect(tool.normalize({})).toEqual({ a: 1 });
  });
});
