/**
 * 大圖分割器的切法（grid.ts）、狀態的整理與格式（model.ts）、檔名與位置清單（text.ts）：
 * - 依尺寸的切法（規格 3.2 的例子）、均分、補邊與不補邊、對齊與不對齊、單位比上限大；
 * - 依大小多切的下一個格子（塊數一定變多、放得下的塊數最少、長寬比、到上限時 null）；
 * - 盤面中央（奇數、偶數、小數格）與場景的盤面大小；
 * - 讀回時的整理、縮放、上限、照原檔的格式；
 * - 檔名開頭、編號補 0、位置清單的文字。
 */
import { describe, expect, it } from 'vitest';
import {
  axisPlan,
  ceilEven,
  cellText,
  fieldCells,
  type GridInput,
  gridPossible,
  gridTiles,
  initialGrid,
  maxTileSize,
  nextGrid,
  originCells,
  placeTiles,
  tileCount,
} from '@/tools/image-split/grid';
import {
  defaultSettings,
  initialState,
  limitChanged,
  normalizeState,
  resolveFormat,
  scaledSize,
  sizeProblem,
} from '@/tools/image-split/model';
import { makePlan } from '@/tools/image-split/plan';
import { filePrefix, positionsText, tileFileName, tileNumber } from '@/tools/image-split/text';

const g = (o: Partial<GridInput> = {}): GridInput => ({
  width: 4000,
  height: 3000,
  unit: 24,
  pad: true,
  maxWidth: 1280,
  maxHeight: 720,
  ...o,
});

describe('依尺寸的切法（3.2）', () => {
  it('規格的例子：4000 × 3000、24 px、1280 × 720 → 5 列 × 4 欄', () => {
    const grid = initialGrid(g());
    expect(grid.x).toEqual({ units: 167, total: 4008, per: 42, count: 4 });
    expect(grid.y).toEqual({ units: 125, total: 3000, per: 25, count: 5 });
    expect(tileCount(grid)).toBe(20);
    const tiles = gridTiles(grid, 24);
    expect(tiles).toHaveLength(20);
    expect(tiles[0]).toEqual({ index: 0, row: 0, col: 0, x: 0, y: 0, w: 1008, h: 600 });
    expect(tiles[3]).toEqual({ index: 3, row: 0, col: 3, x: 3024, y: 0, w: 984, h: 600 });
    expect(tiles[19]).toEqual({ index: 19, row: 4, col: 3, x: 3024, y: 2400, w: 984, h: 600 });
    /* 每塊都在上限內、拼起來剛好蓋滿補邊後的圖 */
    for (const t of tiles) {
      expect(t.w).toBeLessThanOrEqual(1280);
      expect(t.h).toBeLessThanOrEqual(720);
      expect(t.w % 24).toBe(0);
      expect(t.h % 24).toBe(0);
    }
    expect(tiles.reduce((s, t) => s + t.w * t.h, 0)).toBe(4008 * 3000);
  });

  it('不補邊：最右一欄保持原圖的邊', () => {
    const grid = initialGrid(g({ pad: false }));
    expect(grid.x.total).toBe(4000);
    const tiles = gridTiles(grid, 24);
    expect(tiles[3].w).toBe(4000 - 3024);
    expect(tiles.reduce((s, t) => s + t.w * t.h, 0)).toBe(4000 * 3000);
  });

  it('不對齊（單位 1 px）：均分', () => {
    const grid = initialGrid(g({ unit: 1, pad: false }));
    expect(grid.x).toEqual({ units: 4000, total: 4000, per: 1000, count: 4 });
    expect(grid.y).toEqual({ units: 3000, total: 3000, per: 600, count: 5 });
    expect(maxTileSize(grid, 1)).toEqual({ w: 1000, h: 600 });
  });

  it('剛好一塊、比上限小的圖', () => {
    const grid = initialGrid(g({ width: 100, height: 50 }));
    expect(tileCount(grid)).toBe(1);
    expect(gridTiles(grid, 24)).toEqual([{ index: 0, row: 0, col: 0, x: 0, y: 0, w: 120, h: 72 }]);
    const noPad = initialGrid(g({ width: 100, height: 50, pad: false }));
    expect(gridTiles(noPad, 24)[0]).toMatchObject({ w: 100, h: 50 });
  });

  it('均分時實際欄數可能比要的少（不會有空的欄）', () => {
    expect(axisPlan(9 * 24, 24, true, 4)).toEqual({ units: 9, total: 216, per: 3, count: 3 });
    expect(axisPlan(10 * 24, 24, true, 4)).toEqual({ units: 10, total: 240, per: 3, count: 4 });
  });

  it('單位比上限大：切不了', () => {
    expect(gridPossible(g({ unit: 800 }))).toBe(false);
    expect(gridPossible(g({ unit: 720 }))).toBe(true);
  });
});

describe('依大小多切（3.3）', () => {
  it('塊數一定變多，放得下的格子裡塊數最少', () => {
    const input = g();
    const start = initialGrid(input);
    const tiles = gridTiles(start, 24);
    /* 每塊 2 倍上限：目標面積約 0.46 倍 */
    const sizes = tiles.map((t) => ({
      pixels: t.w * t.h,
      bytes: 2_000_000 * ((t.w * t.h) / (1008 * 600)),
    }));
    const next = nextGrid(input, start, sizes, 1_000_000);
    expect(next).not.toBeNull();
    if (!next) return;
    expect(tileCount(next)).toBeGreaterThan(20);
    const t = maxTileSize(next, 24);
    expect(t.w * t.h).toBeLessThanOrEqual((0.92 * 1_000_000) / (2_000_000 / (1008 * 600)));
    /* 再少一塊的格子都放不下（逐一檢查） */
    expect(t.w).toBeLessThanOrEqual(1272);
    expect(t.h).toBeLessThanOrEqual(720);
  });

  it('只有一塊超過也整張圖換格子；只超過一點點時只多切一點', () => {
    const input = g({ width: 2000, height: 700 });
    const start = initialGrid(input);
    expect(tileCount(start)).toBe(2);
    const sizes = gridTiles(start, 24).map((t, i) => ({
      pixels: t.w * t.h,
      bytes: i === 0 ? 1_050_000 : 400_000,
    }));
    const next = nextGrid(input, start, sizes, 1_000_000);
    expect(next && tileCount(next)).toBe(3);
  });

  it('到上限時 null', () => {
    const input = g({ width: 240, height: 240 });
    const start = initialGrid(input);
    const sizes = [{ pixels: 240 * 240, bytes: 100_000_000 }];
    expect(nextGrid(input, start, sizes, 1_000_000, 1)).toBeNull();
    /* 都放不下時用最細的（最大塊最小的） */
    const fine = nextGrid(input, start, sizes, 1_000_000, 400);
    expect(fine && tileCount(fine)).toBe(100);
    if (fine) expect(nextGrid(input, fine, sizes, 1_000_000, 400)).toBeNull();
  });
});

describe('盤面（3.4）', () => {
  it('盤面中央：不小於的最小偶數的一半', () => {
    expect(ceilEven(167)).toBe(168);
    expect(ceilEven(166)).toBe(166);
    expect(ceilEven(166.67)).toBe(168);
    expect(originCells({ w: 167, h: 125 }, { mode: 'center', x: 9, y: 9 })).toEqual({
      x: -84,
      y: -63,
    });
    expect(originCells({ w: 166, h: 2 }, { mode: 'center', x: 0, y: 0 })).toEqual({
      x: -83,
      y: -1,
    });
    expect(originCells({ w: 5, h: 5 }, { mode: 'custom', x: 3, y: -4 })).toEqual({ x: 3, y: -4 });
  });

  it('場景的盤面大小放得下整張圖', () => {
    expect(fieldCells({ x: -84, y: -63 }, { w: 167, h: 125 })).toEqual({ width: 168, height: 126 });
    expect(fieldCells({ x: 10, y: 0 }, { w: 5, h: 1 })).toEqual({ width: 30, height: 2 });
    expect(fieldCells({ x: -1, y: -1 }, { w: 0.5, h: 0.5 })).toEqual({ width: 2, height: 2 });
  });

  it('每塊的位置與大小（格，最多兩位小數）', () => {
    const grid = initialGrid(g({ pad: false }));
    const placed = placeTiles(gridTiles(grid, 24), 24, { x: -84, y: -63 });
    expect(placed[0]).toMatchObject({ cx: -84, cy: -63, cw: 42, ch: 25 });
    expect(placed[3]).toMatchObject({ cx: 42, cy: -63, cw: 40.67, ch: 25 });
    expect(cellText(40.666)).toBe('40.67');
    expect(cellText(-0.001)).toBe('0');
  });
});

describe('狀態與格式', () => {
  it('讀回時整理', () => {
    expect(normalizeState(null)).toEqual(initialState());
    const s = normalizeState({
      image: {
        id: 'a',
        name: 'm.png',
        width: 10,
        height: 20,
        kind: 'weird',
        frames: 3,
        animated: true,
      },
      settings: {
        limit: { width: 10, height: 99999, kb: 'x' },
        board: { cellPx: 24.4, origin: 'nope', x: 3.6 },
        output: { format: 'gif', background: '#ABCDEF', prefix: 'x'.repeat(80) },
        room: { kind: 'panels' },
      },
    });
    expect(s.image).toMatchObject({ id: 'a', kind: 'other', frames: 3, animated: true });
    expect(s.settings.limit).toEqual({ width: 64, height: 8192, kb: 1000 });
    expect(s.settings.board).toMatchObject({ cellPx: 24, origin: 'center', x: 4 });
    expect(s.settings.output).toMatchObject({ format: 'auto', background: '#abcdef' });
    expect(s.settings.output.prefix).toHaveLength(40);
    expect(s.settings.room.kind).toBe('panels');
    expect(normalizeState({ image: { id: 'a', width: 0, height: 1 } }).image).toBeNull();
    expect(limitChanged(defaultSettings())).toBe(false);
  });

  it('縮放與上限', () => {
    const src = { width: 4000, height: 3000 };
    expect(scaledSize(src, { mode: 'none', percent: 50, width: 10 })).toEqual(src);
    expect(scaledSize(src, { mode: 'percent', percent: 33, width: 0 })).toEqual({
      width: 1320,
      height: 990,
    });
    expect(scaledSize(src, { mode: 'width', percent: 100, width: 1001 })).toEqual({
      width: 1001,
      height: 751,
    });
    expect(
      scaledSize({ width: 1000, height: 1 }, { mode: 'percent', percent: 10, width: 0 }),
    ).toEqual({
      width: 100,
      height: 1,
    });
    expect(sizeProblem({ width: 10000, height: 10000 })).toBeNull();
    expect(sizeProblem({ width: 10001, height: 10000 })).toMatchObject({ code: 'pixels' });
    expect(sizeProblem({ width: 16385, height: 10 })).toMatchObject({ code: 'side' });
    expect(sizeProblem({ width: 1000, height: 1000 }, 101)).toMatchObject({ code: 'frame-pixels' });
    expect(sizeProblem({ width: 10, height: 10 }, 501)).toMatchObject({ code: 'frames' });
  });

  it('照原檔的格式與退回', () => {
    const out = defaultSettings().output;
    const png = { kind: 'png', animated: false, lossless: false } as const;
    expect(resolveFormat(png, out, true)).toMatchObject({
      format: 'png',
      ext: 'png',
      fallback: null,
    });
    expect(resolveFormat({ ...png, animated: true }, out, true)).toMatchObject({ format: 'apng' });
    expect(resolveFormat({ ...png, kind: 'jpeg' }, out, true)).toMatchObject({
      format: 'jpeg',
      quality: 0.92,
      ext: 'jpg',
    });
    expect(resolveFormat({ ...png, kind: 'webp', lossless: true }, out, true)).toMatchObject({
      format: 'webp',
      quality: 1,
    });
    expect(resolveFormat({ ...png, kind: 'webp', lossless: false }, out, true)).toMatchObject({
      quality: 0.9,
    });
    expect(resolveFormat({ ...png, kind: 'webp', animated: true }, out, true)).toMatchObject({
      format: 'webp-anim',
    });
    expect(resolveFormat({ ...png, kind: 'webp' }, out, false)).toMatchObject({
      format: 'png',
      fallback: 'no-webp',
    });
    expect(
      resolveFormat({ ...png, animated: true }, { ...out, format: 'jpeg' }, true),
    ).toMatchObject({
      format: 'apng',
      fallback: 'animated-jpeg',
    });
    expect(resolveFormat({ ...png, kind: 'gif' }, out, true)).toMatchObject({ format: 'png' });
    /* 選了 WebP：照設定的無損開關 */
    expect(
      resolveFormat(
        { ...png, kind: 'webp', lossless: true },
        { ...out, format: 'webp', webpLossless: false },
        true,
      ),
    ).toMatchObject({ quality: 0.9 });
  });
});

describe('切法（plan.ts）', () => {
  const image = {
    id: 'a',
    name: 'm.png',
    width: 2000,
    height: 1000,
    kind: 'png' as const,
    animated: false,
    frames: 1,
    durationMs: 0,
    bytes: 1,
    lossless: false,
  };
  it('1 格比每塊的上限大：切不了，不算塊數（驗證後修正）', () => {
    const st = initialState();
    st.image = image;
    st.settings.limit.width = 64;
    st.settings.board.cellPx = 100;
    const p = makePlan(st, true);
    expect(p).toMatchObject({ impossible: true, tooMany: false, ready: false });
    st.settings.board.cellPx = 64;
    expect(makePlan(st, true)).toMatchObject({ impossible: false, ready: true });
    /* 關掉對齊整格時單位是 1 px，不會切不了 */
    st.settings.board.cellPx = 512;
    st.settings.board.align = false;
    expect(makePlan(st, true)).toMatchObject({ impossible: false });
  });
});

describe('檔名與位置清單（3.6、3.7）', () => {
  it('檔名開頭與編號', () => {
    expect(filePrefix('', '城鎮地圖.final.png')).toBe('城鎮地圖.final');
    expect(filePrefix('  a/b:c  ', 'x.png')).toBe('a_b_c');
    expect(filePrefix('', '.png')).toBe('png');
    expect(filePrefix('', '???.png')).toBe('大圖');
    expect(tileNumber(0, 12)).toBe('01');
    expect(tileNumber(0, 120)).toBe('001');
    expect(tileFileName('map', 11, 12, 'jpg')).toBe('map_12.jpg');
  });

  it('位置清單', () => {
    const grid = initialGrid(g({ width: 2000, height: 1000 }));
    const placed = placeTiles(gridTiles(grid, 24), 24, { x: -42, y: -21 });
    const text = positionsText({
      imageName: 'map.png',
      source: { width: 4000, height: 2000 },
      scaled: { width: 2000, height: 1000 },
      total: { width: grid.x.total, height: grid.y.total },
      cellPx: 24,
      rows: grid.y.count,
      cols: grid.x.count,
      limit: { width: 1280, height: 720, kb: 1000 },
      refined: false,
      step: { x: (grid.x.per * 24) / 24, y: (grid.y.per * 24) / 24 },
      tiles: placed.map((t) => ({
        ...t,
        fileName: tileFileName('map', t.index, placed.length, 'png'),
      })),
    });
    expect(text).toBe(
      [
        '大圖分割：map.png',
        '整張圖 2016 × 1008 px（盤面上 84 × 42 格，1 格＝24 px）；原圖 4000 × 2000 px，縮放成 2000 × 1000 px；右邊、下面補到整格',
        '切成 2 列 × 2 欄，共 4 塊（每塊 1280 × 720 px 以內、未滿 1,000 KB）',
        '座標是每塊左上角在盤面上的位置（格）：盤面中央是 0, 0，往右、往下為正',
        '相鄰的塊：往右一欄 X 加 42，往下一列 Y 加 21',
        '',
        '01  map_01.png  X -42  Y -21  寬 42  高 21',
        '02  map_02.png  X 0  Y -21  寬 42  高 21',
        '03  map_03.png  X -42  Y 0  寬 42  高 21',
        '04  map_04.png  X 0  Y 0  寬 42  高 21',
        '',
      ].join('\n'),
    );
  });
});
