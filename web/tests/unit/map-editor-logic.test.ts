/**
 * 地圖編輯器的純函式（web/src/tools/map-editor/）：
 * - 幾何與數值（geometry.ts）：與舊版 `map_editor.js` 的同名函式逐一比對（直接執行舊版的原始碼）；
 * - 舊版存檔的轉換（legacy.ts）：夾具、拿掉的內建貼圖、平頭直線的位置、重複轉換不變；
 * - 格子的填滿（cellLogic.ts）、布林運算（boolLogic.ts）、地圖資料的整理（model.ts）、讀檔（storage.ts）、
 *   自訂素材的名稱（assets.ts）、復原的步驟（engine/history.ts）。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mapGrid } from '@/core/grid';
import { assetName, userAssetId } from '@/tools/map-editor/assets';
import {
  BOOL_OPS,
  booleanOp,
  CURVE_SAMPLES,
  ELLIPSE_SAMPLES,
  ellipseRing,
  multiPolygonPath,
  pathRings,
} from '@/tools/map-editor/boolLogic';
import { FILL_MAX_CELLS, floodFill, shiftedCells, solidEntry } from '@/tools/map-editor/cellLogic';
import { DECORS } from '@/tools/map-editor/decorCatalog';
import {
  HISTORY_BUDGET,
  HISTORY_MAX,
  HISTORY_MIN_STEPS,
  History,
  type Snapshot,
  shareSnapshot,
} from '@/tools/map-editor/engine/history';
import {
  bezierPath,
  boxFromPoints,
  closedBezierPath,
  cssToHex8,
  dashArray,
  exportCellDims,
  exportFileName,
  fmtCells,
  gridStyleOfDash,
  joinAlpha,
  labelAngle,
  nextRotateStop,
  rgbaOf,
  roundedPolyPath,
  segmentAngle,
  splitAlpha,
  styleOfDash,
  thumbSize,
} from '@/tools/map-editor/geometry';
import {
  convertMapData,
  fixLegacyLinePosition,
  isLegacyMapData,
  REMOVED_PATTERN_COLORS,
} from '@/tools/map-editor/legacy';
import {
  DEFAULT_MAP_PREFS,
  formatMapDate,
  generateMapId,
  mapJsonFileName,
  newMapData,
  prunePatterns,
  sanitizeMapData,
  sanitizeMapPrefs,
  type UserPattern,
  usedPatternIds,
} from '@/tools/map-editor/model';
import { unwrapMapJson } from '@/tools/map-editor/storage';
import { sanitizeVtt } from '@/tools/map-editor/vttData';
import HEX_FIX from '../e2e/fixtures/map-editor/legacy-hex-flat.json';
import SQUARE_FIX from '../e2e/fixtures/map-editor/legacy-square.json';
import { legacySource } from '../helpers/legacySource';

/* ---------- 舊版的原始碼 ---------- */

/** 舊版的 map_editor.js（上線後從 git 歷史取回，見 helpers/legacySource.ts） */
const EDITOR_SRC = await legacySource('tools/trpg-lab/trpg_map_maker/map_editor.js');

/** 從舊版的 map_editor.js 取出一個頂層的 function 或 const（大括號配對），在給定的全域下執行 */
function legacy<T>(name: string, scope: Record<string, unknown> = {}): T {
  const fnAt = EDITOR_SRC.indexOf(`function ${name}(`);
  const constAt = EDITOR_SRC.indexOf(`const ${name} = `);
  const start = fnAt >= 0 ? fnAt : constAt;
  if (start < 0) throw new Error(`舊版沒有 ${name}`);
  const open =
    fnAt >= 0
      ? EDITOR_SRC.indexOf('{', EDITOR_SRC.indexOf(')', start))
      : EDITOR_SRC.indexOf('{', start);
  let depth = 0;
  let end = open;
  for (; end < EDITOR_SRC.length; end++) {
    const ch = EDITOR_SRC[end];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) break;
    }
  }
  const src = EDITOR_SRC.slice(start, end + 1);
  return new Function(...Object.keys(scope), `${src}\nreturn ${name};`)(
    ...Object.values(scope),
  ) as T;
}

/** 固定的亂數 */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const randPts = (r: () => number, n: number) =>
  Array.from({ length: n }, () => ({
    x: Math.round((r() - 0.5) * 800),
    y: Math.round((r() - 0.5) * 800),
  }));

/* ================= 幾何 ================= */

describe('幾何與數值：與舊版相同', () => {
  it('線型的虛線陣列（getDashArray）', () => {
    const L = legacy<(s: string, w: number) => number[] | null>('getDashArray');
    for (const s of ['solid', 'dashed', 'dotted', 'dashdot', 'longdash'] as const)
      for (const w of [0, 1, 3, 4, 12, 20]) expect(dashArray(s, w)).toEqual(L(s, w));
  });

  it('曲線、封閉曲線（buildBezierPath、buildClosedBezierPath）', () => {
    const L1 = legacy<(p: unknown[]) => string>('buildBezierPath');
    const L2 = legacy<(p: unknown[]) => string>('buildClosedBezierPath');
    const r = rng(7);
    for (let n = 0; n <= 7; n++)
      for (let k = 0; k < 5; k++) {
        const pts = randPts(r, n);
        expect(bezierPath(pts)).toBe(L1(pts));
        expect(closedBezierPath(pts)).toBe(L2(pts));
      }
  });

  it('圓角（roundedPolyPath）：折線、多邊形、房間的地面', () => {
    const L =
      legacy<(p: unknown[], c: boolean | 'fill', r: number) => string | null>('roundedPolyPath');
    const r = rng(11);
    for (let n = 2; n <= 7; n++)
      for (const closed of [false, true, 'fill'] as const)
        for (const radius of [0, 5, 20, 500]) {
          const pts = randPts(r, n);
          expect(roundedPolyPath(pts, closed, radius)).toBe(L(pts, closed, radius));
        }
  });

  it('測量的格數（fmtCells）、R 旋轉的角度表（nextRotateStop）、rgba()', () => {
    const fmt = legacy<(px: number) => string>('fmtCells', { App: { cellSize: 72 } });
    for (const px of [0, 1, 35, 36, 71, 72, 75, 108, 143.9, 144.5, 1000])
      expect(fmtCells(px, 72)).toBe(fmt(px));
    const ROTATE_STOPS = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
    const next = legacy<(c: number, r: boolean) => number>('nextRotateStop', { ROTATE_STOPS });
    for (let a = -400; a <= 400; a += 7.5) {
      expect(nextRotateStop(a, false)).toBe(next(a, false));
      expect(nextRotateStop(a, true)).toBe(next(a, true));
    }
    const rgba = legacy<(h: string, a: number) => string>('rgba');
    for (const [h, a] of [
      ['#4a90c4', 1],
      ['#000000', 0.5],
      ['#ffffff', 0],
    ] as const)
      expect(rgbaOf(h, a)).toBe(rgba(h, a));
  });

  it('匯出的格數與檔名（exportCellDims、exportDimSuffix）', () => {
    const r = rng(3);
    for (const gridType of [
      'square',
      'hex-flat',
      'hex-flat-fit',
      'hex-pointy',
      'hex-pointy-fit',
    ] as const) {
      const App = { cellSize: 72, gridType };
      const dims = legacy<(r: { w: number; h: number }) => { n: number; m: number }>(
        'exportCellDims',
        { App },
      );
      const suffix = legacy<(r: { w: number; h: number }) => string>('exportDimSuffix', {
        App,
        exportCellDims: dims,
      });
      for (let i = 0; i < 50; i++) {
        const rect = { w: r() * 2000, h: r() * 2000 };
        expect(exportCellDims(rect, gridType, 72)).toEqual(dims(rect));
        expect(exportFileName(rect, gridType, 72, 'png')).toBe(`trpg-map${suffix(rect)}.png`);
      }
    }
    expect(exportFileName({ w: 576, h: 432 }, 'square', 72, 'png')).toBe('trpg-map_8x6.png');
    expect(exportFileName({ w: 10, h: 10 }, 'square', 72, 'svg')).toBe('trpg-map.svg');
  });

  it('其他：外接框、角度、線型的判斷、色碼、縮圖尺寸', () => {
    expect(boxFromPoints({ x: 10, y: 50 }, { x: 0, y: 0 }, false)).toEqual({
      left: 0,
      top: 0,
      w: 10,
      h: 50,
    });
    expect(boxFromPoints({ x: 0, y: 0 }, { x: 3, y: 4 }, true)).toEqual({
      left: -5,
      top: -5,
      w: 10,
      h: 10,
    });
    expect(segmentAngle(1, 0)).toBe(0);
    expect(segmentAngle(0, -1)).toBe(90);
    expect(segmentAngle(-1, 0)).toBe(180);
    expect(segmentAngle(0, 1)).toBe(270);
    expect(labelAngle(-1, 0)).toBeCloseTo(0);
    expect(labelAngle(0, 1)).toBe(90);
    expect(styleOfDash(null)).toBe('solid');
    expect(styleOfDash([20, 12])).toBe('dashed');
    expect(styleOfDash([4, 8])).toBe('dotted');
    expect(styleOfDash([20, 8, 4, 8])).toBe('dashdot');
    expect(styleOfDash([40, 16])).toBe('longdash');
    expect(gridStyleOfDash([10, 5])).toBe('dashed');
    expect(gridStyleOfDash([2, 4])).toBe('dotted');
    expect(gridStyleOfDash(null)).toBe('solid');
    expect(splitAlpha('#0000008c')).toEqual({ hex: '#000000', alpha: 0.549 });
    expect(joinAlpha('#123456', 0.5)).toBe('#12345680');
    expect(cssToHex8('rgba(74,144,196,0.5)')).toBe('#4a90c480');
    expect(cssToHex8('#abc')).toBe('#aabbccff');
    expect(cssToHex8({})).toBeNull();
    expect(thumbSize(1600, 900)).toEqual({ w: 400, h: 225 });
    expect(thumbSize(100, 50)).toEqual({ w: 100, h: 50 });
    expect(thumbSize(500, 1000)).toEqual({ w: 125, h: 250 });
  });
});

/* ================= 舊版存檔 ================= */

type Json = Record<string, unknown>;

function walk(objs: Json[], fn: (o: Json) => void) {
  for (const o of objs) {
    fn(o);
    if (Array.isArray(o.objects)) walk(o.objects as Json[], fn);
  }
}

describe('舊版存檔的轉換', () => {
  it('方格夾具：型別名稱、版本、上層欄位', () => {
    const raw = (SQUARE_FIX as { data: Json }).data;
    expect(isLegacyMapData(raw)).toBe(true);
    const d = convertMapData(raw);
    expect(d.version).toBe(2);
    expect(d.canvas.version).toBe('7.4.0');
    expect(d.gridType).toBe('square');
    expect(d.wallThickness).toBe(raw.wallThickness);
    expect(d.userPatterns).toHaveLength(1);
    expect(d.decorId).toBe(raw.decorId);
    const types = new Set<string>();
    walk(d.canvas.objects, (o) => {
      types.add(String(o.type));
      expect(o.version === undefined || o.version === '7.4.0').toBe(true);
    });
    for (const t of types) expect(t[0]).toBe(t[0].toUpperCase());
    expect([...types]).toEqual(
      expect.arrayContaining([
        'Rect',
        'Ellipse',
        'Line',
        'Polyline',
        'Path',
        'Group',
        'Textbox',
        'Image',
      ]),
    );
    /* 轉過的再轉一次不變 */
    expect(convertMapData(d)).toEqual(d);
    expect(isLegacyMapData(d)).toBe(false);
  });

  it('平頭的水平線：left 往左半個線寬（中心與舊版相同）', () => {
    const raw = (SQUARE_FIX as { data: { canvas: { objects: Json[] } } }).data;
    const wall = raw.canvas.objects.find((o) => o._layerName === '牆_直線1') as Json;
    expect(fixLegacyLinePosition(wall)).toMatchObject({ left: 930, top: 930 });
    expect(fixLegacyLinePosition({ ...wall, strokeLineCap: 'round' })).toMatchObject({ left: 936 });
    expect(fixLegacyLinePosition({ ...wall, originX: 'center', originY: 'center' })).toMatchObject({
      left: 936,
    });
    /* 垂直線、旋轉 90° 的水平線 */
    const v = fixLegacyLinePosition({
      type: 'line',
      left: 0,
      top: 0,
      width: 0,
      height: 100,
      strokeWidth: 10,
    });
    expect(v).toMatchObject({ left: 0, top: -5 });
    const rot = fixLegacyLinePosition({
      type: 'line',
      left: 0,
      top: 0,
      width: 100,
      height: 0,
      strokeWidth: 10,
      angle: 90,
    });
    expect(rot.left as number).toBeCloseTo(0);
    expect(rot.top as number).toBeCloseTo(-5);
    /* 新版的物件（型別名稱 Line）不動 */
    expect(fixLegacyLinePosition({ ...wall, type: 'Line' })).toMatchObject({ left: 936 });
  });

  it('拿掉的內建貼圖：與舊版 replaceRemovedPatterns 相同', () => {
    const canvas = {
      objects: [
        {
          type: 'rect',
          _patternState: { mode: 'pattern', id: 'grass', solidColor: '#ffffffff' },
          fill: { type: 'pattern', source: 'images/grass.png' },
        },
        {
          type: 'rect',
          _patternState: { mode: 'pattern', id: 'unknown-x', solidColor: '#123456ff' },
          stroke: { type: 'pattern', source: 'data:image/png;base64,AAA' },
        },
        { type: 'rect', fill: { type: 'pattern', source: 'https://example.com/lava.png' } },
        {
          type: 'group',
          objects: [
            { type: 'path', _patternState: { mode: 'pattern', id: 'water' }, fill: '#000' },
          ],
          _cellEntries: [
            { col: 0, row: 0, fillKey: 'pattern:brick', mode: 'pattern', patternId: 'brick' },
            { col: 1, row: 0, fillKey: 'solid:#fff', mode: 'solid', solidColor: '#fff' },
          ],
        },
        { type: 'rect', isPreview: true },
      ],
    };
    const colors = legacy<Record<string, string>>('REMOVED_PATTERN_COLORS');
    expect(REMOVED_PATTERN_COLORS).toEqual(colors);
    const expected = structuredClone(canvas);
    legacy<(c: unknown) => void>('replaceRemovedPatterns', {
      REMOVED_PATTERN_COLORS: colors,
      getPatternDef: () => null,
    })(expected);
    const got = convertMapData({ version: 1, canvas: structuredClone(canvas) }).canvas.objects;
    /* 唯一刻意的差異（F113，7.1）：圖片存在物件裡（data URL）的自訂圖樣，圖樣刪掉之後照舊保留（舊版改成單色） */
    (expected.objects as Json[])[1] = structuredClone(canvas.objects[1] as Json);
    expect(got[1]).toMatchObject({
      _patternState: { mode: 'pattern', id: 'unknown-x' },
      stroke: { type: 'pattern', source: 'data:image/png;base64,AAA' },
    });
    /* 預覽刪掉、型別名稱換掉，其餘與舊版相同 */
    const norm = (list: Json[]): Json[] =>
      list
        .filter((o) => !o.isPreview)
        .map((o) => {
          const c: Json = { ...o, type: String(o.type).toLowerCase() };
          if (Array.isArray(c.objects)) c.objects = norm(c.objects as Json[]);
          return c;
        });
    expect(norm(got)).toEqual(norm(expected.objects as Json[]));
    expect(got[0]).toMatchObject({
      fill: '#4a8c3f',
      _patternState: { mode: 'solid', id: null, solidColor: '#4a8c3f' },
    });
    expect(got[2]).toMatchObject({ fill: '#888888' });
  });

  it('上層欄位：不存在的圖樣選擇改單色、拿掉的格局圖清空、整理', () => {
    const d = convertMapData({
      version: 1,
      gridType: 'hex-pointy',
      groundPattern: { mode: 'pattern', id: 'grass', genreId: 'all', solidColor: '#ffffff' },
      decorId: 'fp-bed',
      wallThickness: 9999,
      gridDashArray: null,
      canvas: { version: '5.3.0', objects: [] },
    });
    expect(d.groundPattern.mode).toBe('solid');
    expect(d.decorId).toBeNull();
    expect(d.wallThickness).toBe(200);
    expect(d.gridDashArray).toBeNull();
    expect(d.gridType).toBe('hex-pointy');
    const hex = convertMapData((HEX_FIX as { data: Json }).data);
    expect(hex.gridType).toBe('hex-flat');
  });
});

/* ================= 格子 ================= */

describe('格子：填滿（F092）', () => {
  const g = mapGrid('square', 72);
  const data = (cells: [number, number, string][]) =>
    new Map(cells.map(([c, r, color]) => [g.cellKey(c, r), solidEntry(c, r, color)]));
  const red = (c: number, r: number) => solidEntry(c, r, 'red');

  it('空的、範圍外、同色、成功（4 鄰、外接框內）', () => {
    expect(floodFill(new Map(), g, 0, 0, red)).toEqual({ ok: false, reason: 'empty' });
    const d = data([
      [0, 0, 'blue'],
      [2, 2, 'blue'],
      [1, 1, 'blue'],
    ]);
    expect(floodFill(d, g, 3, 0, red)).toEqual({ ok: false, reason: 'outside' });
    expect(floodFill(d, g, 0, 0, (c, r) => solidEntry(c, r, 'blue'))).toEqual({
      ok: false,
      reason: 'same',
    });
    /* 空白的 (1,0)、(2,0)、(2,1) 相連；(0,1)、(0,2)、(1,2) 隔著對角，不算 */
    const res = floodFill(d, g, 1, 0, red);
    expect(res).toEqual({ ok: true, count: 3 });
    expect(d.get(g.cellKey(2, 1))?.solidColor).toBe('red');
    expect(d.get(g.cellKey(0, 1))).toBeUndefined();
  });

  it('上限 10000 格', () => {
    const d = data([
      [0, 0, 'blue'],
      [200, 200, 'blue'],
    ]);
    expect(floodFill(d, g, 1, 0, red)).toEqual({ ok: false, reason: 'limit' });
    expect(FILL_MAX_CELLS).toBe(10000);
  });

  it('六角格是 6 鄰；整格移動', () => {
    const h = mapGrid('hex-flat', 72);
    const d = new Map([
      [h.cellKey(0, 0), solidEntry(0, 0, 'blue')],
      [h.cellKey(2, 0), solidEntry(2, 0, 'blue')],
    ]);
    const res = floodFill(d, h, 1, 0, red);
    expect(res.ok).toBe(true);
    const moved = shiftedCells(d, h, 1, -1);
    expect([...moved.keys()].sort()).toEqual(['1,-1', '2,-1', '3,-1'].sort());
  });
});

/* ================= 布林運算 ================= */

describe('布林運算（F170）', () => {
  const sq = (x: number, y: number, s: number): [number, number][] => [
    [x, y],
    [x + s, y],
    [x + s, y + s],
    [x, y + s],
  ];
  const area = (ring: [number, number][]) => {
    let a = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x1, y1] = ring[i];
      const [x2, y2] = ring[(i + 1) % ring.length];
      a += x1 * y2 - x2 * y1;
    }
    return Math.abs(a / 2);
  };
  const total = (mp: ReturnType<typeof booleanOp>) =>
    mp.reduce(
      (s, poly) =>
        s +
        area(poly[0] as [number, number][]) -
        poly.slice(1).reduce((h, r) => h + area(r as [number, number][]), 0),
      0,
    );

  it('聯集、交集、差集、互斥的面積', () => {
    const a = [sq(0, 0, 10)];
    const b = [sq(5, 5, 10)];
    expect(BOOL_OPS).toEqual(['union', 'intersection', 'difference', 'xor']);
    expect(total(booleanOp('union', [a, b]))).toBeCloseTo(175);
    expect(total(booleanOp('intersection', [a, b]))).toBeCloseTo(25);
    expect(total(booleanOp('difference', [a, b]))).toBeCloseTo(75);
    expect(total(booleanOp('xor', [a, b]))).toBeCloseTo(150);
    expect(booleanOp('intersection', [[sq(0, 0, 1)], [sq(5, 5, 1)]])).toEqual([]);
    /* 洞：大正方形減掉中間的小正方形 → 一個多邊形兩個環 */
    const hole = booleanOp('difference', [[sq(0, 0, 30)], [sq(10, 10, 10)]]);
    expect(hole).toHaveLength(1);
    expect(hole[0]).toHaveLength(2);
    expect(multiPolygonPath(hole).match(/M/g)).toHaveLength(2);
  });

  it('取樣：橢圓 64 點、曲線每段 24 點；少於 3 點的環丟掉', () => {
    const id = (x: number, y: number): [number, number] => [x, y];
    expect(ellipseRing(10, 5, id)).toHaveLength(ELLIPSE_SAMPLES);
    const rings = pathRings(
      [
        ['M', 0, 0],
        ['Q', 10, 0, 10, 10],
        ['C', 10, 20, 0, 20, 0, 10],
        ['Z'],
        ['M', 50, 50],
        ['L', 60, 60],
      ],
      { x: 0, y: 0 },
      id,
    );
    expect(rings).toHaveLength(1);
    expect(rings[0]).toHaveLength(1 + CURVE_SAMPLES * 2);
  });
});

/* ================= 地圖資料、讀檔、素材 ================= */

describe('地圖資料', () => {
  it('新地圖與預設值（F004）', () => {
    const d = newMapData('hex-flat-fit');
    expect(d).toMatchObject({
      version: 2,
      cellSize: 72,
      gridType: 'hex-flat-fit',
      gridColor: '#535353ff',
      gridLineWidth: 1,
      gridDashArray: [10, 5],
      gridVisible: true,
      nextLayerId: 10,
      viewportTransform: null,
    });
    expect(d.canvas).toEqual({ version: '7.4.0', objects: [] });
    expect(sanitizeMapPrefs({})).toEqual(DEFAULT_MAP_PREFS);
  });

  it('整理：型別不對的換成預設、範圍夾住、網格的虛線（沒有存＝虛線、null＝實線）', () => {
    const p = sanitizeMapPrefs({
      wallThickness: 'x' as unknown as number,
      decorScale: 99,
      gridColor: 'red',
      textFill: '#ABCDEF80',
      groundTool: 'nope' as never,
      gridDashArray: undefined,
    });
    expect(p.wallThickness).toBe(12);
    expect(p.decorScale).toBe(10);
    expect(p.gridColor).toBe('#535353ff');
    expect(p.textFill).toBe('#abcdef');
    expect(p.groundTool).toBe('cell');
    expect(p.gridDashArray).toEqual([10, 5]);
    expect(sanitizeMapPrefs({ gridDashArray: null }).gridDashArray).toBeNull();
    const d = sanitizeMapData({
      viewportTransform: [0, 0, 0, 0, 1, 1],
      gridType: 'tri',
      canvas: { objects: 'x' },
    });
    expect(d.viewportTransform).toBeNull();
    expect(d.gridType).toBe('square');
    expect(d.canvas.objects).toEqual([]);
  });

  it('VTT 的牆與光源（3.1 的 vtt）：型別不對、種類不認得、長度 0 的拿掉；沒有內容時沒有這個欄位', () => {
    const v = sanitizeVtt({
      walls: [
        { x1: 0, y1: 0, x2: 72.004, y2: 0, kind: 'wall' },
        { x1: 72, y1: 0, x2: 144, y2: 0, kind: 'door', open: true },
        { x1: 144, y1: 0, x2: 216, y2: 0, kind: 'window', open: true },
        { x1: 0, y1: 0, x2: 0, y2: 72, kind: 'zzz' },
        { x1: 0, y1: 72, x2: 72, y2: 72 },
        { x1: 0, y1: 0, x2: 0, y2: 72, kind: 3 },
        { x1: 'a', y1: 0, x2: 0, y2: 72, kind: 'wall' },
        { x1: 5, y1: 5, x2: 5, y2: 5, kind: 'wall' },
        null,
      ],
      lights: [
        { x: 10, y: 20, range: 99, color: '#ABCDEF' },
        { x: 'x', y: 0 },
      ],
    });
    expect(v).toEqual({
      walls: [
        { x1: 0, y1: 0, x2: 72, y2: 0, kind: 'wall' },
        { x1: 72, y1: 0, x2: 144, y2: 0, kind: 'door', open: true },
        { x1: 144, y1: 0, x2: 216, y2: 0, kind: 'window' },
      ],
      lights: [{ x: 10, y: 20, range: 60, color: '#abcdef' }],
    });
    expect(sanitizeVtt({ walls: [{ x1: 0, y1: 0, x2: 9, y2: 9, kind: 'zzz' }] })).toBeUndefined();
    expect(sanitizeVtt('x')).toBeUndefined();
    expect(
      'vtt' in sanitizeMapData({ vtt: { walls: [{ x1: 0, y1: 0, x2: 9, y2: 9, kind: 'zzz' }] } }),
    ).toBe(false);
    expect(
      sanitizeMapData({ vtt: { walls: [{ x1: 0, y1: 0, x2: 9, y2: 9, kind: 'door' }] } }).vtt,
    ).toEqual({
      walls: [{ x1: 0, y1: 0, x2: 9, y2: 9, kind: 'door' }],
      lights: [],
    });
  });

  it('id、日期、檔名', () => {
    expect(generateMapId(0, () => 0.5)).toBe('0i000');
    expect(generateMapId(Date.UTC(2026, 9, 8), () => 0.5)).toMatch(/^[0-9a-z]{8}[0-9a-z]{4}$/);
    expect(formatMapDate('2026-10-08T07:05:00+08:00')).toMatch(/^2026\/10\/0[78] \d{2}:05$/);
    expect(formatMapDate('nope')).toBe('');
    expect(mapJsonFileName('A/B:C*?"<>|')).toBe('A_B_C______.json');
    expect(mapJsonFileName('')).toBe('map.json');
  });

  it('讀檔：地圖資料、共用專案檔格式、沒有 canvas', () => {
    const map = { canvas: { objects: [] }, gridType: 'square' };
    expect(unwrapMapJson(map)).toBe(map);
    expect(unwrapMapJson({ format: 'trpg-toolkit-project', tool: 'map-editor', data: map })).toBe(
      map,
    );
    expect(unwrapMapJson({ foo: 1 })).toBeNull();
    expect(unwrapMapJson([1])).toBeNull();
    expect(unwrapMapJson(null)).toBeNull();
  });

  it('自訂素材的名稱與 id；內建裝飾 98 個（舊版的 56 個＋本站的平面擺設 42 個，2026-12-01）', () => {
    expect(assetName('石板地.png', '圖樣')).toBe('石板地');
    expect(assetName('.png', '圖樣')).toBe('圖樣');
    expect(assetName('a'.repeat(40), '圖樣')).toHaveLength(24);
    expect(userAssetId('user-pat', 0, () => 0.5)).toBe('user-pat-0i');
    expect(DECORS).toHaveLength(98);
    expect(new Set(DECORS.map((d) => d.id)).size).toBe(98);
    expect(DECORS.filter((d) => d.genres.includes('plan'))).toHaveLength(42);
    /* 舊版的 56 個照舊在前面（順序不變） */
    expect(DECORS.slice(0, 56).every((d) => !d.genres.includes('plan'))).toBe(true);
  });
});

/* ================= 復原 ================= */

describe('復原的步驟（F185、F186）', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup() {
    let state = 0;
    const log: string[] = [];
    const h = new History({
      snapshot: () => ({ head: String(state), parts: [] }),
      restore: async (s) => {
        state = Number(s.head);
      },
      changed: (kind, name) => log.push(`${kind}:${name}`),
    });
    h.clear();
    return {
      h,
      log,
      set: (v: number) => {
        state = v;
      },
      get: () => state,
    };
  }

  it('記一步、復原、重做、新的一步清掉重做', async () => {
    const t = setup();
    t.set(1);
    t.h.push('a');
    t.set(2);
    t.h.push('b');
    expect(await t.h.undo()).toBe('b');
    expect(t.get()).toBe(1);
    expect(await t.h.undo()).toBe('a');
    expect(t.get()).toBe(0);
    expect(await t.h.undo()).toBeNull();
    expect(await t.h.redo()).toBe('a');
    expect(t.get()).toBe(1);
    t.set(5);
    t.h.push('c');
    expect(t.h.canRedo).toBe(false);
  });

  it('最多 50 步', async () => {
    const t = setup();
    for (let i = 1; i <= 60; i++) {
      t.set(i);
      t.h.push(`s${i}`);
    }
    expect(t.h.size).toBe(HISTORY_MAX);
    for (let i = 0; i < 50; i++) await t.h.undo();
    expect(t.get()).toBe(10);
  });

  it('屬性欄的手勢（2026-12-10，D73）：按下到放開算一步——每一下處理得慢、中途停 1 秒都一樣；名稱照舊', async () => {
    const t = setup();
    t.h.beginGesture('pointer');
    for (let i = 1; i <= 8; i++) {
      t.set(i);
      t.h.pushLive('變更不透明度');
      /* 每一下處理 0.7 秒（以前停 0.5 秒就記的計時器每一下之間都會跑完）；第 4 下之後停 1 秒 */
      vi.advanceTimersByTime(i === 4 ? 1000 : 700);
    }
    expect(t.h.size).toBe(0);
    expect(t.h.canUndo).toBe(true);
    expect(t.h.gestureKind).toBe('pointer');
    /* 放開才記 */
    expect(t.h.endGesture('pointer')).toBe(true);
    expect(t.h.size).toBe(1);
    expect(t.log.at(-1)).toBe('push:變更不透明度');
    vi.advanceTimersByTime(2000);
    expect(t.h.size).toBe(1);
    expect(await t.h.undo()).toBe('變更不透明度');
    expect(t.get()).toBe(0);
    expect(await t.h.redo()).toBe('變更不透明度');
    expect(t.get()).toBe(8);
    /* 鍵盤的手勢（數字欄：到離開或 Enter）：放開滑鼠不結束它；停多久都一樣 */
    t.h.beginGesture('key');
    t.set(1);
    t.h.pushLive('變更線寬');
    vi.advanceTimersByTime(1500);
    t.set(12);
    t.h.pushLive('變更線寬');
    expect(t.h.endGesture('pointer')).toBe(false);
    expect(t.h.gestureKind).toBe('key');
    expect(t.h.endGesture('key')).toBe(true);
    expect(t.h.size).toBe(2);
    expect(await t.h.undo()).toBe('變更線寬');
    expect(t.get()).toBe(8);
  });

  it('手勢的邊界：內容沒變不記；沒有修改不記；沒有手勢時一下一步；別的步驟、方向鍵、下一個手勢之前先記下來', async () => {
    const t = setup();
    /* 拖回原位：不記一步（也不留可以復原的狀態） */
    t.h.beginGesture('pointer');
    t.set(3);
    t.h.pushLive('變更填色');
    t.set(0);
    t.h.pushLive('變更填色');
    expect(t.h.endGesture()).toBe(false);
    expect(t.h.size).toBe(0);
    expect(t.h.canUndo).toBe(false);
    /* 只有按下、放開，沒有修改 */
    t.h.beginGesture('pointer');
    expect(t.h.canUndo).toBe(false);
    expect(t.h.endGesture('pointer')).toBe(false);
    /* 沒有手勢（吸管、上傳的圖樣、鍵盤切開關）：一下一步 */
    t.set(1);
    t.h.pushLive('變更陰影');
    t.set(2);
    t.h.pushLive('變更陰影');
    expect(t.h.size).toBe(2);
    /* 手勢中有別的步驟（push）：先記下手勢，再記那一步 */
    t.h.beginGesture('key');
    t.set(3);
    t.h.pushLive('變更線寬');
    t.set(4);
    t.h.push('刪除 矩形1');
    expect(t.h.size).toBe(4);
    expect(t.h.gestureKind).toBeNull();
    expect(t.log.slice(-2)).toEqual(['push:變更線寬', 'push:刪除 矩形1']);
    /* 下一個手勢開始時，開著的先記下來（不會併在一起） */
    t.h.beginGesture('key');
    t.set(5);
    t.h.pushLive('變更線寬');
    t.h.beginGesture('pointer');
    t.set(6);
    t.h.pushLive('變更不透明度');
    t.h.endGesture('pointer');
    expect(t.h.size).toBe(6);
    /* 方向鍵的連按：手勢先記下來，連按另算一步 */
    t.h.beginGesture('key');
    t.set(7);
    t.h.pushLive('變更圓角');
    t.set(8);
    t.h.pushRepeat('移動', 100);
    expect(t.h.size).toBe(7);
    vi.advanceTimersByTime(600);
    expect(t.h.size).toBe(8);
    /* 連按還在等（快照 0.5 秒後才拍）時開始手勢：連按先記下來 */
    t.set(9);
    t.h.pushRepeat('移動', 2000);
    t.h.beginGesture('pointer');
    expect(t.h.size).toBe(9);
    t.set(10);
    t.h.pushLive('變更填色');
    t.h.endGesture();
    expect(t.h.size).toBe(10);
    const names: string[] = [];
    for (let v = 10; v > 0; ) {
      names.push((await t.h.undo()) ?? '');
      v = t.get();
    }
    expect(names).toEqual([
      '變更填色',
      '移動',
      '移動',
      '變更圓角',
      '變更不透明度',
      '變更線寬',
      '刪除 矩形1',
      '變更線寬',
      '變更陰影',
      '變更陰影',
    ]);
    /* 開啟地圖（清空）時開著的手勢丟掉 */
    t.h.beginGesture('pointer');
    t.set(11);
    t.h.pushLive('變更填色');
    t.h.clear();
    expect(t.h.endGesture()).toBe(false);
    expect(t.h.size).toBe(0);
  });

  it('還按著時別的步驟插進來：後半段照樣是按下的手勢，放開才記；放開之後一下一步', async () => {
    const t = setup();
    t.h.beginGesture('pointer');
    expect(t.h.pointerHeld).toBe(true);
    t.set(1);
    t.h.pushLive('變更不透明度');
    t.set(2);
    t.h.push('其他步驟');
    expect(t.h.size).toBe(2);
    expect(t.h.gestureKind).toBeNull();
    /* 還按著：重開按下的手勢（不是一下一步） */
    for (let v = 3; v <= 6; v++) {
      t.set(v);
      t.h.pushLive('變更不透明度');
      vi.advanceTimersByTime(700);
    }
    expect(t.h.gestureKind).toBe('pointer');
    expect(t.h.size).toBe(2);
    /* 鍵盤的結束不結束它 */
    expect(t.h.endGesture('key')).toBe(false);
    expect(t.h.pointerHeld).toBe(true);
    /* 放開 */
    expect(t.h.endGesture('pointer')).toBe(true);
    expect(t.h.size).toBe(3);
    expect(t.h.pointerHeld).toBe(false);
    /* 放開之後：一下一步 */
    t.set(7);
    t.h.pushLive('變更不透明度');
    expect(t.h.size).toBe(4);
    expect(t.h.gestureKind).toBeNull();
    /* 復原（還按著時按 Ctrl＋Z）之後還按著：後半段也是按下的手勢 */
    t.h.beginGesture('pointer');
    t.set(8);
    t.h.pushLive('變更填色');
    expect(await t.h.undo()).toBe('變更填色');
    expect(t.get()).toBe(7);
    t.set(9);
    t.h.pushLive('變更填色');
    expect(t.h.gestureKind).toBe('pointer');
    expect(t.h.endGesture('pointer')).toBe(true);
    expect(t.log.at(-1)).toBe('push:變更填色');
    /* 開啟地圖（清空）時也放開 */
    t.h.beginGesture('pointer');
    t.h.clear();
    expect(t.h.pointerHeld).toBe(false);
  });

  it('還沒放開就按復原：一次回到手勢之前（拖回原位也是），不被之後的放開蓋掉；重做回到復原前', async () => {
    const t = setup();
    t.set(1);
    t.h.push('新增 矩形1');
    t.h.beginGesture('pointer');
    for (let i = 2; i <= 5; i++) {
      t.set(i * 10);
      t.h.pushLive('變更不透明度');
      vi.advanceTimersByTime(300);
    }
    expect(await t.h.undo()).toBe('變更不透明度');
    expect(t.get()).toBe(1);
    expect(t.h.gestureKind).toBeNull();
    /* 之後才放開：不會再記一步，也不會改掉復原的結果 */
    expect(t.h.endGesture('pointer')).toBe(false);
    vi.advanceTimersByTime(1400);
    expect(t.get()).toBe(1);
    expect(t.h.size).toBe(1);
    expect(t.h.canRedo).toBe(true);
    expect(await t.h.redo()).toBe('變更不透明度');
    expect(t.get()).toBe(50);
    /* 拖回原位時按復原：退的是這個手勢（看不出變化），不是更早的「新增」 */
    t.h.beginGesture('pointer');
    t.set(60);
    t.h.pushLive('變更不透明度');
    t.set(50);
    t.h.pushLive('變更不透明度');
    expect(await t.h.undo()).toBe('變更不透明度');
    expect(t.get()).toBe(50);
    expect(t.h.size).toBe(2);
    /* 重做時開著的手勢沒有改變內容：照常重做 */
    t.h.beginGesture('pointer');
    expect(await t.h.redo()).toBe('變更不透明度');
    expect(t.h.size).toBe(3);
  });

  it('方向鍵的連按看按鍵的時間（2026-12-09）：重畫慢（計時器先跑、已經記了一步）也併成一步；0.5 秒的邊界、中間有別的步驟另算', async () => {
    const t = setup();
    /* 每一下處理 0.7 秒：計時器（0.5 秒）每一下之間都先跑完；按鍵的時間每 33 ms 一下 */
    for (let i = 1; i <= 12; i++) {
      t.set(i);
      t.h.pushRepeat('移動', 1000 + (i - 1) * 33);
      vi.advanceTimersByTime(700);
    }
    expect(t.h.size).toBe(1);
    /* 0.5 秒以內併（改寫那一步）、超過另一步 */
    t.set(13);
    t.h.pushRepeat('移動', 1363 + 500);
    vi.advanceTimersByTime(700);
    expect(t.h.size).toBe(1);
    t.set(14);
    t.h.pushRepeat('移動', 1863 + 501);
    vi.advanceTimersByTime(700);
    expect(t.h.size).toBe(2);
    /* 中間有別的步驟：另算一步（別的步驟也不會被改寫） */
    t.set(20);
    t.h.push('改名');
    t.set(21);
    t.h.pushRepeat('移動', 2364 + 33);
    vi.advanceTimersByTime(700);
    expect(t.h.size).toBe(4);
    expect(await t.h.undo()).toBe('移動');
    expect(t.get()).toBe(20);
    expect(await t.h.undo()).toBe('改名');
    expect(t.get()).toBe(14);
    expect(await t.h.undo()).toBe('移動');
    expect(t.get()).toBe(13);
    expect(await t.h.undo()).toBe('移動');
    expect(t.get()).toBe(0);
    /* 復原之後再按：新的一串（不改寫復原後的那一步） */
    await t.h.redo();
    t.set(2);
    t.h.pushRepeat('移動', 2430);
    vi.advanceTimersByTime(100);
    /* 計時還沒到就按復原：先記下這一步再退 */
    expect(await t.h.undo()).toBe('移動');
    expect(t.get()).toBe(13);
    /* 還沒記時接著按（處理得快）：照舊等到停 0.5 秒才記成一步；換成屬性欄的修改時先記下來（2026-12-10 起是手勢，見下一項） */
    const u = setup();
    u.set(1);
    u.h.pushRepeat('移動', 100);
    u.set(2);
    u.h.pushRepeat('移動', 133);
    expect(u.h.size).toBe(0);
    u.h.beginGesture('pointer');
    expect(u.h.size).toBe(1);
    u.set(3);
    u.h.pushLive('移動');
    u.h.endGesture();
    vi.advanceTimersByTime(600);
    expect(u.h.size).toBe(2);
  });

  it('快照共用沒改到的物件：每一步只多算改到的那一個；順序變了也認得出來', () => {
    const big = (k: number) => `{"id":${k},"data":"${'x'.repeat(1000)}"}`;
    const base: Snapshot = { head: '{"v":1}', parts: [big(1), big(2), big(3)] };
    const moved = shareSnapshot({ head: '{"v":1}', parts: [big(1), big(2), big(4)] }, base);
    expect(moved.own).toBe(big(4).length);
    expect(moved.snap.parts).toEqual([big(1), big(2), big(4)]);
    const reordered = shareSnapshot({ head: '{"v":1}', parts: [big(3), big(1), big(2)] }, base);
    expect(reordered.own).toBe(0);
    expect(shareSnapshot({ head: '{"v":2}', parts: [] }, base).own).toBe(7);
    expect(shareSnapshot(base, null).own).toBe(7 + 3 * big(1).length);
  });

  it('大地圖：合計超過上限時丟掉最舊的步驟（至少留 10 步）；一般的修改照樣留 50 步', async () => {
    /* 每一步都換掉一個很大的物件（像是在很大的地形圖層上塗格子） */
    let state = 0;
    const huge = Math.ceil(HISTORY_BUDGET / 20);
    const h = new History({
      snapshot: () => ({
        head: '{}',
        parts: [`${state}`.padEnd(huge, '.'), 'small'],
      }),
      restore: async (s) => {
        state = Number.parseInt(s.parts[0] ?? '0', 10);
      },
      changed: () => {},
    });
    h.clear();
    for (let i = 1; i <= 40; i++) {
      state = i;
      h.push(`p${i}`);
    }
    expect(h.size).toBeLessThan(HISTORY_MAX);
    expect(h.size).toBeGreaterThanOrEqual(HISTORY_MIN_STEPS);
    expect(h.retained).toBeLessThanOrEqual(HISTORY_BUDGET);
    const kept = h.size;
    while (h.canUndo) await h.undo();
    /* 最早能回到的是第 40 − 留下的步數 步 */
    expect(state).toBe(40 - kept);
    /* 只改小物件：50 步都留著，合計很小 */
    let small = 0;
    const g = new History({
      snapshot: () => ({ head: '{}', parts: ['x'.repeat(huge), `${small}`] }),
      restore: async () => {},
      changed: () => {},
    });
    g.clear();
    for (let i = 1; i <= 60; i++) {
      small = i;
      g.push(`s${i}`);
    }
    expect(g.size).toBe(HISTORY_MAX);
    expect(g.retained).toBeLessThan(huge + 200);
  });
});

describe('刪掉的自訂圖樣（F113，7.1）', () => {
  const pat = (id: string, removed?: boolean): UserPattern => ({
    id,
    name: id,
    type: 'raster',
    dataUrl: 'data:image/png;base64,AAA',
    color: '#888888',
    scale: 0.5,
    ground: 'user',
    wall: 'user',
    ...(removed ? { removed: true } : {}),
  });
  const canvas = {
    objects: [
      { type: 'rect', _patternState: { mode: 'pattern', id: 'a' } },
      { type: 'rect', _patternState: { mode: 'solid', id: 'x' } },
      {
        type: 'group',
        objects: [
          {
            type: 'group',
            _cellEntries: [
              { col: 0, row: 0, mode: 'pattern', patternId: 'b' },
              { col: 1, row: 0, mode: 'solid', patternId: 'y' },
            ],
          },
        ],
      },
    ],
  };

  it('用到的圖樣：物件的選擇（只算圖樣模式）、群組裡的格子', () => {
    expect([...usedPatternIds(canvas)].sort()).toEqual(['a', 'b']);
    expect(usedPatternIds(null).size).toBe(0);
  });

  it('儲存時：刪掉而且沒人用的拿掉，刪掉但還有物件用的留著，沒刪的都留著', () => {
    const list = [pat('a', true), pat('b', true), pat('c', true), pat('d')];
    expect(prunePatterns(list, canvas).map((p) => p.id)).toEqual(['a', 'b', 'd']);
    expect(prunePatterns([pat('d')], { objects: [] }).map((p) => p.id)).toEqual(['d']);
  });

  it('讀檔時保留 removed（舊版的存檔沒有這個欄位）', () => {
    const prefs = sanitizeMapPrefs({ userPatterns: [pat('a', true), pat('b')] });
    expect(prefs.userPatterns.map((p) => p.removed ?? false)).toEqual([true, false]);
  });
});
