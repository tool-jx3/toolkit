/** 拼貼場景組：20 種風格的資料都合法、標籤齊全、讀回來一樣、換風格留下自己的東西、分開匯出的安排 */
import { describe, expect, it } from 'vitest';
import { ARTS, artUrl } from '@/core/artlib/arts';
import { makePlate, PLATES, parsePlate } from '@/core/artlib/photo';
import { isBuiltin } from '@/core/artlib/sources';
import { shownEls } from '@/tools/collage-set/draw/board';
import { panelBoxes } from '@/tools/collage-set/draw/paint';
import { isBig, makeEl } from '@/tools/collage-set/elements';
import {
  artIds,
  BOARD_SIZE,
  BOARDS,
  CAST_MAX,
  EL_MAX,
  el,
  fillWords,
  fixEl,
  imageIds,
  KINDS,
  newCast,
  normalizeWith,
  personIndex,
  STYLES,
  VERDICTS,
  widen,
  wrapTurn,
} from '@/tools/collage-set/model';
import { roomPlan, splitPanels } from '@/tools/collage-set/output';
import { STYLE_LABEL } from '@/tools/collage-set/strings';
import { applyTheme, fresh, THEMES } from '@/tools/collage-set/themes';

const IMAGE = { id: 'mine', name: '立繪.png', width: 800, height: 1200 } as never;

describe.each(THEMES.map((t) => [t.label, t.id] as const))('風格「%s」', (_, id) => {
  const d = fresh(id);
  it('存了讀回來一樣（每個欄位都在範圍裡）', () => {
    expect(normalizeWith(JSON.parse(JSON.stringify(d)), fresh('rain'))).toEqual(d);
  });
  it('用到的內建圖都有，元素的號碼不重複、數量在上限內', () => {
    for (const art of artIds(d)) expect(isBuiltin(art), art).toBe(true);
    for (const b of BOARDS) {
      const els = d.boards[b].els;
      expect(els.length).toBeGreaterThan(3);
      expect(els.length).toBeLessThanOrEqual(EL_MAX);
      expect(new Set(els.map((e) => e.id)).size).toBe(els.length);
    }
    expect(d.verdicts).toHaveLength(VERDICTS);
  });
  it('場景有視窗、角色框和標題；判定的 cut-in 有結果的字，而且是登場的', () => {
    const kinds = d.boards.scene.els.map((e) => e.kind);
    expect(kinds).toContain('screen');
    expect(kinds.some((k) => k === 'panels' || k === 'person')).toBe(true);
    expect(d.boards.cutin.els.some((e) => e.text.includes('{結果}') && e.enter !== 'none')).toBe(
      true,
    );
  });
  it('代號都換得掉', () => {
    for (const b of BOARDS)
      for (const e of d.boards[b].els) expect(fillWords(d, e.text)).not.toMatch(/[{}]/);
  });
  it('有縮圖', () => {
    const thumbs = import.meta.glob('../../src/tools/collage-set/thumbs/*.webp');
    expect(Object.keys(thumbs)).toContain(`../../src/tools/collage-set/thumbs/${id}.webp`);
  });
});

describe('選項', () => {
  it('每一種樣式都有名字', () => {
    for (const k of KINDS)
      for (const s of STYLES[k]) expect(STYLE_LABEL[k][s], `${k} ${s}`).toBeTruthy();
  });
  it('內建圖都有檔案、出處和作品頁', () => {
    expect(new Set(ARTS.map((a) => a.id)).size).toBe(ARTS.length);
    for (const a of ARTS) {
      expect(artUrl(a.id), a.id).toBeTruthy();
      expect(a.page).toMatch(/^https:\/\//);
      expect(a.title).toBeTruthy();
    }
  });
  it('新的元素放在中間；滿版的天氣不擋住別的', () => {
    for (const board of BOARDS)
      for (const k of KINDS)
        for (const s of STYLES[k]) {
          const e = makeEl(k, s, board);
          expect(fixEl(e)).toEqual(e);
          expect([e.x * 2, e.y * 2]).toEqual([...BOARD_SIZE[board]]);
          expect(isBig(e, board)).toBe(['fall', 'smoke', 'wash'].includes(k));
        }
  });
});

describe('程式畫的景', () => {
  it('同一個號碼畫出同樣的圖，換號碼就不一樣', () => {
    const at = (n: number) => makePlate('peaks', n)!;
    const sum = (n: number) => at(n).alpha.reduce((a, v, i) => a + v * (i % 997), 0);
    expect(at(2).light).toHaveLength(1500 * 660);
    expect(sum(2)).toBe(sum(2));
    expect(sum(2)).not.toBe(sum(3));
  });
  it('看不懂的名字不畫', () => {
    expect(parsePlate('plate:peaks:3')).toEqual({ id: 'peaks', seed: 3 });
    expect(parsePlate('plate:nothing:1')).toBeNull();
    expect(parsePlate('peaks')).toBeNull();
    expect(Object.keys(PLATES)).toHaveLength(20);
  });
});

describe('整理讀進來的資料', () => {
  const base = fresh();
  it('亂寫的內容變成可以用的', () => {
    const d = normalizeWith(
      {
        colors: ['紅', '#ff0000'],
        cast: Array.from({ length: 20 }, () => ({ name: 5 })),
        who: 99,
        boards: { scene: { els: [{ kind: 'nope' }, { kind: 'hud', w: -5, turn: 999 }, 3] } },
      },
      base,
    );
    expect(d.colors).toEqual([base.colors[0], '#ff0000', ...base.colors.slice(2)]);
    expect(d.cast).toHaveLength(CAST_MAX);
    expect(d.who).toBe(CAST_MAX - 1);
    expect(d.boards.scene.els).toHaveLength(1);
    expect(d.boards.scene.els[0]).toMatchObject({ kind: 'hud', w: 4, turn: -81 });
    expect(d.boards.card.els).toEqual(base.boards.card.els);
    expect(normalizeWith(null, base)).toEqual(base);
  });
  it('還沒有橫長版的舊檔：從它自己的場景排出來', () => {
    const { wide: _, ...boards } = fresh('rain').boards;
    const d = normalizeWith({ ...fresh('rain'), boards }, base);
    const plain = (list: typeof d.boards.wide.els) => list.map(({ id: _id, ...e }) => e);
    expect(plain(d.boards.wide.els)).toEqual(plain(widen(boards.scene.els)));
    expect(d.boards.scene).toEqual(boards.scene);
  });
  it('號碼重複的元素會換號碼', () => {
    const e = { ...el({ kind: 'shape' }), id: 'same' };
    const d = normalizeWith({ boards: { scene: { els: [e, e] } } }, base);
    expect(new Set(d.boards.scene.els.map((x) => x.id)).size).toBe(2);
  });
  it('角度收在 -180～180', () => {
    expect([wrapTurn(190), wrapTurn(-190), wrapTurn(180), wrapTurn(720)]).toEqual([
      -170, 170, 180, 0,
    ]);
  });
});

describe('橫長場景', () => {
  it('滿版的拉滿，靠左、中間、靠右的東西還是在左、中、右', () => {
    const [W, H] = BOARD_SIZE.wide;
    const at = (x: number, w = 100) => el({ kind: 'hud', x, w });
    const [full, left, mid, right] = widen([at(960, 1920), at(0), at(960), at(1920)]);
    expect(full).toMatchObject({ x: W / 2, w: W });
    expect([left!.x, mid!.x, right!.x]).toEqual([0, W / 2, W]);
    expect([left!.w, mid!.w]).toEqual([100, 100]);
    /* 1 格 24 px，剛好整數格 */
    expect([W % 24, H % 24]).toEqual([0, 0]);
  });
  it('每種風格都有，而且視窗、角色框都在畫面裡', () => {
    const [W] = BOARD_SIZE.wide;
    for (const t of THEMES)
      for (const e of fresh(t.id).boards.wide.els)
        if (e.kind === 'screen' || e.kind === 'panels') {
          expect(e.x - e.w / 2, t.id).toBeGreaterThanOrEqual(0);
          expect(e.x + e.w / 2, t.id).toBeLessThanOrEqual(W);
        }
  });
});

describe('換風格', () => {
  it('自己寫的字、角色、上傳的圖留著；還是範本的才換', () => {
    const d = fresh('whitenight');
    d.words.title = '自己的劇本';
    d.pics.p1 = { art: '', image: IMAGE };
    d.cast[0]!.pics.main = IMAGE;
    applyTheme(d, 'crimson');
    const next = fresh('crimson');
    expect(d.words.title).toBe('自己的劇本');
    expect(d.words.sub).toBe(next.words.sub);
    expect(d.pics.p1.image).toBe(IMAGE);
    expect(d.pics.i1).toEqual(next.pics.i1);
    expect(d.cast[0]!.pics.main).toBe(IMAGE);
    expect(d.colors).toEqual(next.colors);
    expect(imageIds(d).filter(Boolean)).toEqual(['mine', 'mine']);
  });
});

describe('文字的代號與角色', () => {
  const d = fresh();
  it('標題切成兩半，放在左右兩邊', () => {
    const at = (title: string) =>
      fillWords({ ...d, words: { ...d.words, title } }, '{標題前半}|{標題後半}');
    expect([at('夜渡百鬼'), at('無光帶'), at('雨')]).toEqual(['夜渡|百鬼', '無光|帶', '雨|']);
  });
  d.cast = [newCast('甲', 'A'), newCast('乙', 'B')];
  it('{名字} 是現在這一位，{名字2} 是第 2 位，沒有這一位就空著', () => {
    d.who = 1;
    expect(fillWords(d, '{名字}/{名字1}/{名字2}/{名字3}/{不認得}')).toBe('乙/甲/乙//{不認得}');
  });
  it('指定的角色：現在、下一位、固定', () => {
    d.who = 1;
    expect([0, -1, 1, 2, 3].map((n) => personIndex(d, n))).toEqual([1, 0, 0, 1, -1]);
  });
});

describe('匯出的安排', () => {
  const d = fresh();
  it('角色框拆成一人一個，位置和原本的框一樣', () => {
    const e = makeEl('panels', 'metal', 'scene', 3);
    const parts = splitPanels(d, e);
    const boxes = panelBoxes(e);
    expect(parts.map((p) => p.e.who)).toEqual([1, 2, 3]);
    parts.forEach((p, i) => {
      const b = boxes[i]!;
      expect(p.e.x).toBeCloseTo(e.x - e.w / 2 + b.x + b.w / 2);
      expect(p.e.w).toBe(b.w);
      expect(p.e.style).toBe('metal');
    });
    expect(splitPanels(d, el({ kind: 'hud' }))).toEqual([]);
  });
  it('前景：不會動的各自一張，會動的合成一張；不要底圖時沒有底圖那一層', () => {
    const { solo, motion } = roomPlan(d);
    const front = shownEls(d, 'scene', 'front');
    expect(solo.length + motion.length).toBe(front.length);
    expect(motion.some((e) => e.kind === 'fall')).toBe(true);
    expect(solo.some((e) => e.kind === 'fall')).toBe(false);
    expect(shownEls({ ...d, bare: true }, 'scene', 'all').some((e) => e.layer === 'base')).toBe(
      false,
    );
  });
});
