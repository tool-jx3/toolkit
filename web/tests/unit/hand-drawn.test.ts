/** 手繪素材組（docs/refactor/specs/hand-drawn.md）：存檔、每種圖案與排法、版面的形狀、打包的內容 */
import { describe, expect, it } from 'vitest';
import {
  BLOOM_SHAPES,
  type BloomShape,
  bloomMarks,
  boundsOf,
  FLOWER_IDS,
  isPiece,
  type Mark,
  PIECE_IDS,
  PIECE_SETS,
  pieceMarks,
  pieceName,
  piecesOf,
  setOf,
} from '@/core/handdrawn';
import { singleSize, sizeOf } from '@/tools/hand-drawn/art';
import {
  LAYOUT_DRAW,
  ROOM_PARTS,
  ROOM_SIDE,
  tokenPath,
  windowPath,
} from '@/tools/hand-drawn/layouts';
import * as m from '@/tools/hand-drawn/model';
import { MANY_SIDE, packPictures, ROOM_CELL } from '@/tools/hand-drawn/output';

const doc = (o: Partial<m.DrawnDoc> = {}): m.DrawnDoc => ({ ...m.initialDoc(), ...o });
const keys = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as K[];
const sane = (marks: readonly Mark[]) =>
  marks.length > 0 &&
  marks.every((k) => k.pts.length > 0 && k.pts.every((p) => p.every((v) => Number.isFinite(v))));

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, { id: 3 }])('壞資料 %j 也能用', (bad) => {
    const first = m.initialDoc();
    for (const raw of [bad, Object.fromEntries(Object.keys(first).map((k) => [k, bad]))]) {
      const d = m.normalize(raw);
      expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
      const { width, height } = singleSize(d);
      expect(Math.max(width, height)).toBe(d.side);
    }
  });
  it('配色：套用後認得回來，改一個顏色就是自訂', () => {
    for (const name of m.PALETTE_NAMES) {
      const d = doc();
      m.applyPalette(d, name);
      expect(m.paletteOf(d)).toBe(name);
    }
    expect(m.paletteOf(doc({ hue1: '#123456' }))).toBe('custom');
  });
  it('換版面：沒改過的文字換成新的範例，改過的留著', () => {
    const d = doc({ title: '自己的標題' });
    m.applyLayout(d, 'stamp');
    expect(d.layout).toBe('stamp');
    expect(d.title).toBe('自己的標題');
    expect(d.script).toBe(m.TEXTS.stamp.script);
    expect(d.number).toBe('50');
  });
  it('隨機：筆觸、文字、版面不動；內容都認得', () => {
    const d = doc({ style: 'ink', title: '不要動', layout: 'badge', mode: 'bloom' });
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      m.shuffle(d);
      expect(d).toMatchObject({ style: 'ink', title: '不要動', layout: 'badge', mode: 'bloom' });
      expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(new Set(m.flowersOf(d)).size).toBe(m.flowersOf(d).length);
      seen.add(`${d.piece}${d.shape}${d.hue1}`);
    }
    expect(seen.size).toBeGreaterThan(30);
  });
});

describe('圖案', () => {
  it('188 種、12 類，id 與名字都不重複', () => {
    expect(PIECE_IDS).toHaveLength(188);
    expect(PIECE_SETS).toHaveLength(12);
    expect(PIECE_SETS.flatMap(piecesOf)).toEqual([...PIECE_IDS]);
    for (const set of PIECE_SETS) {
      const names = piecesOf(set).map(pieceName);
      expect(new Set(names).size).toBe(names.length);
      for (const id of piecesOf(set)) expect(setOf(id)).toBe(set);
    }
    expect(isPiece('沒有這個')).toBe(false);
  });
  it.each(PIECE_SETS)('%s：每一種都有筆畫，範圍在 400 × 400 以內、不會太小', (set) => {
    for (const id of piecesOf(set)) {
      expect(sane(pieceMarks(id)), id).toBe(true);
      const b = boundsOf(pieceMarks(id));
      expect(Math.max(b.w, b.h), id).toBeGreaterThan(40);
      expect(Math.max(b.w, b.h), id).toBeLessThan(400);
    }
  });
  it('花束：九種排法、每種花都畫得出來；同樣的設定結果一樣，換種子會不同', () => {
    const base = {
      flowers: ['rose'],
      filler: 'fern',
      amount: 50,
      size: 100,
      bow: true,
      seed: 3,
    } as const;
    for (const shape of keys(BLOOM_SHAPES) as BloomShape[]) {
      const a = bloomMarks({ ...base, shape });
      expect(sane(a), shape).toBe(true);
      expect(bloomMarks({ ...base, shape })).toEqual(a);
      expect(bloomMarks({ ...base, shape, seed: 4 })).not.toEqual(a);
      expect(bloomMarks({ ...base, shape, amount: 100 }).length).toBeGreaterThan(
        bloomMarks({ ...base, shape, amount: 20 }).length,
      );
    }
    for (const id of FLOWER_IDS)
      expect(
        sane(bloomMarks({ ...base, shape: 'bouquet', flowers: [id], filler: 'none' })),
        id,
      ).toBe(true);
  });
});

describe('版面', () => {
  it('每一種都有名字、範例文字與畫法；大小固定', () => {
    for (const id of m.LAYOUT_IDS) {
      expect(LAYOUT_DRAW[id]).toBeTypeOf('function');
      expect(m.TEXTS[id]).toBeDefined();
      const [, width, height] = m.LAYOUTS[id];
      expect(sizeOf(doc({ mode: 'layout', layout: id, side: 300 }))).toEqual({ width, height });
    }
  });
  it('窗與棋子的外框：封閉、沒有壞掉的數字、每一種都不同', () => {
    const all = [
      ...keys(m.WINDOWS).map((id) => windowPath(id, 0, 0, 500, 900)),
      ...keys(m.TOKENS).map((token) => tokenPath({ token })),
    ];
    expect(new Set(all).size).toBe(all.length);
    for (const d of all) {
      expect(d).toMatch(/^M.*Z$/s);
      expect(d).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
  it('房間的面板：寬高剛好是整格，都在底板裡面，名字不重複', () => {
    expect(ROOM_SIDE % ROOM_CELL).toBe(0);
    for (const p of ROOM_PARTS) {
      expect([p.w % ROOM_CELL, p.h % ROOM_CELL], p.name).toEqual([0, 0]);
      expect(p.x >= 0 && p.y >= 0 && p.x + p.w <= ROOM_SIDE && p.y + p.h <= ROOM_SIDE, p.name).toBe(
        true,
      );
    }
    expect(new Set(ROOM_PARTS.map((p) => p.name)).size).toBe(ROOM_PARTS.length);
  });
});

describe('打包', () => {
  const names = (o: Partial<m.DrawnDoc>) => packPictures(doc(o)).map((p) => p.name);
  it('每一種打包的張數；名字不重複', () => {
    const count: Record<m.PackId, number> = {
      set: 20,
      all: 188,
      colors: 14,
      styles: 7,
      numbers: 12,
    };
    for (const pack of keys(m.PACKS)) {
      const list = names({ pack });
      expect(list, pack).toHaveLength(count[pack]);
      expect(new Set(list).size).toBe(list.length);
    }
    expect(names({ pack: 'set', piece: 'cat' })).toContain('生物-黑貓');
  });
  it('全部一起打包時不會太大；數字棋不管現在畫什麼都是數字棋', () => {
    for (const p of packPictures(doc({ pack: 'all', side: 3000 })))
      expect(Math.max(p.picture.width, p.picture.height)).toBe(MANY_SIDE);
    expect(packPictures(doc({ pack: 'numbers' }))[0]!.picture).toMatchObject({
      width: 600,
      height: 600,
    });
  });
});
