/** 地圖揭露台：遮罩（塗、存成文字、透明度）、格子、房間 */
import { describe, expect, it } from 'vitest';
import { growRoom } from '@/tools/reveal-map/actions';
import {
  cellDistance,
  cellKey,
  cellsAround,
  cellsBetween,
  distanceText,
  gridFromBox,
  gridPeriod,
  placeGrid,
  snapCenter,
  snapCorner,
  stepCell,
  tidyGrid,
} from '@/tools/reveal-map/cells';
import {
  alphaOf,
  decodeFog,
  diffArea,
  encodeFog,
  growArea,
  MASK_PIXELS,
  MASK_SIDE,
  type Mask,
  maskSizeOf,
  paintLoops,
  paintRect,
  paintStroke,
  revealedRatio,
} from '@/tools/reveal-map/fog';
import type { GridSettings } from '@/tools/reveal-map/model';
import {
  gridOriginOf,
  roomAt,
  roomOutline,
  roomShown,
  roomsFromHandoff,
} from '@/tools/reveal-map/rooms';

const blank = (w: number, h: number): Mask => new Uint8Array(w * h);
const count = (m: Mask) => m.reduce((n, v) => n + v, 0);

describe('遮罩的大小', () => {
  it('小圖一樣大；大圖長邊 2048、最多 300 萬 px，換算照實際的寬高', () => {
    expect(maskSizeOf(1600, 1200)).toEqual({ width: 1600, height: 1200, kx: 1, ky: 1 });
    const big = maskSizeOf(8000, 6000);
    expect([big.width, big.height]).toEqual([2000, 1500]);
    expect(big.kx).toBeCloseTo(0.25, 6);
    for (const [w, h] of [
      [4001, 333],
      [12_000, 12_000],
      [1, 9000],
    ]) {
      const s = maskSizeOf(w, h);
      expect(Math.max(s.width, s.height)).toBeLessThanOrEqual(MASK_SIDE);
      expect(s.width * s.height).toBeLessThanOrEqual(MASK_PIXELS * 1.01);
      expect(s.width * (1 / s.kx)).toBeCloseTo(w, 6);
    }
  });
});

describe('塗', () => {
  it('相鄰的六角格、方格：沒有縫也不重疊', () => {
    for (const kind of ['square', 'hex-flat', 'hex-pointy'] as const) {
      const grid = placeGrid({ kind, size: 23.37, x: 3.3, y: 7.1 });
      const w = 260;
      const h = 220;
      const sum = new Uint8Array(w * h);
      const seen = new Set<string>();
      for (let y = -40; y < h + 40; y += 4)
        for (let x = -40; x < w + 40; x += 4) {
          const c = grid.cellAt({ x, y });
          if (seen.has(cellKey(c))) continue;
          seen.add(cellKey(c));
          const m = blank(w, h);
          paintLoops(m, w, h, [grid.corners(c)], 1);
          for (let i = 0; i < m.length; i++) sum[i] += m[i];
        }
      expect(new Set(sum), kind).toEqual(new Set([1]));
    }
  });

  it('格線剛好落在像素中心（12.5）時也只算一邊', () => {
    const m = blank(40, 4);
    paintRect(m, 40, 4, { x: 0, y: 0, width: 12.5, height: 4 }, 1);
    const left = count(m);
    paintRect(m, 40, 4, { x: 12.5, y: 0, width: 12.5, height: 4 }, 1);
    expect(count(m)).toBe(25 * 4);
    expect([48, 52]).toContain(left);
  });

  it('蓋回去、回傳改到的範圍、圖外的部分裁掉', () => {
    const m = blank(20, 20);
    expect(paintRect(m, 20, 20, { x: -5, y: 5, width: 10, height: 4 }, 1)).toEqual({
      x0: 0,
      y0: 5,
      x1: 5,
      y1: 9,
    });
    expect(count(m)).toBe(20);
    paintRect(m, 20, 20, { x: 0, y: 5, width: 5, height: 2 }, 0);
    expect(count(m)).toBe(10);
    expect(paintRect(m, 20, 20, { x: 30, y: 30, width: 5, height: 5 }, 1)).toBeNull();
  });

  it('圓刷：一個圓的面積、拖曳的一段兩端是圓的', () => {
    const m = blank(100, 100);
    paintStroke(m, 100, 100, [50, 50], [50, 50], 20, 1);
    expect(count(m)).toBeGreaterThan(1220);
    expect(count(m)).toBeLessThan(1290);
    const n = blank(200, 100);
    paintStroke(n, 200, 100, [40, 50], [160, 50], 10, 1);
    expect(n[50 * 200 + 31]).toBe(1);
    expect(n[50 * 200 + 28]).toBe(0);
    expect(n[41 * 200 + 100]).toBe(1);
    expect(n[41 * 200 + 31]).toBe(0);
  });
});

describe('存成文字', () => {
  it('來回一樣；全部蓋著是空字串；全部揭開也讀得回來', () => {
    const m = blank(300, 200);
    expect(encodeFog(m)).toBe('');
    expect(count(decodeFog('', 300, 200) as Mask)).toBe(0);
    m.fill(1);
    expect(decodeFog(encodeFog(m), 300, 200)).toEqual(m);
    m.fill(0);
    paintStroke(m, 300, 200, [0, 0], [299, 199], 25, 1);
    paintStroke(m, 300, 200, [150, 100], [150, 100], 9, 0);
    const text = encodeFog(m);
    expect(decodeFog(text, 300, 200)).toEqual(m);
    expect(text.length).toBeLessThan(1500);
    expect(revealedRatio(m)).toBeCloseTo(count(m) / 60_000, 9);
  });

  it('大小不合、亂寫的、灌大的檔都不收', () => {
    const m = blank(50, 40);
    paintRect(m, 50, 40, { x: 5, y: 5, width: 9, height: 9 }, 1);
    const text = encodeFog(m);
    expect(decodeFog(text, 50, 41)).toBeNull();
    expect(decodeFog(text, 40, 40)).toBeNull();
    expect(decodeFog('不是', 50, 40)).toBeNull();
    expect(decodeFog('AAAA', 50, 40)).toBeNull();
    expect(decodeFog(text.slice(0, 8), 50, 40)).toBeNull();
    /* 亂數雜訊（最壞的情況）也來回一樣 */
    let s = 7;
    for (let i = 0; i < m.length; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      m[i] = (s >> 16) & 1;
    }
    expect(decodeFog(encodeFog(m), 50, 40)).toEqual(m);
  });

  it('不一樣的範圍', () => {
    const a = blank(30, 30);
    const b = a.slice() as Mask;
    expect(diffArea(a, b, 30, 30)).toBeNull();
    b[5 * 30 + 7] = 1;
    b[9 * 30 + 3] = 1;
    expect(diffArea(a, b, 30, 30)).toEqual({ x0: 3, y0: 5, x1: 8, y1: 10 });
    expect(growArea({ x0: 3, y0: 5, x1: 8, y1: 10 }, 4, 30, 12)).toEqual({
      x0: 0,
      y0: 1,
      x1: 12,
      y1: 12,
    });
  });
});

describe('透明度：沒揭開的地方一律是 0', () => {
  const w = 120;
  const h = 90;
  const all = { x0: 0, y0: 0, x1: w, y1: h };
  const shape = () => {
    const m = blank(w, h);
    paintStroke(m, w, h, [30, 40], [80, 60], 18, 1);
    paintRect(m, w, h, { x: 90, y: 0, width: 30, height: 30 }, 1);
    return m;
  };

  it('蓋著的是 0，貼著蓋著的揭開像素（含斜的）也是 0', () => {
    const m = shape();
    for (const soft of [0, 1, 6, 20]) {
      const a = alphaOf(m, w, h, all, soft);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let near = false;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && ny >= 0 && nx < w && ny < h && !m[ny * w + nx]) near = true;
            }
          if (near) expect(a[y * w + x], `${soft}@${x},${y}`).toBe(0);
        }
    }
  });

  it('放大（雙線性）之後，落在蓋著的格子裡的點全部是 0', () => {
    const m = shape();
    const a = alphaOf(m, w, h, all, 0);
    const k = 3.37;
    let checked = 0;
    for (let Y = 0; Y < h * k; Y++)
      for (let X = 0; X < w * k; X++) {
        const u = (X + 0.5) / k;
        const v = (Y + 0.5) / k;
        if (m[Math.min(h - 1, Math.floor(v)) * w + Math.min(w - 1, Math.floor(u))]) continue;
        checked++;
        const x0 = Math.floor(u - 0.5);
        const y0 = Math.floor(v - 0.5);
        for (const x of [x0, x0 + 1])
          for (const y of [y0, y0 + 1])
            if (x >= 0 && y >= 0 && x < w && y < h) expect(a[y * w + x]).toBe(0);
      }
    expect(checked).toBeGreaterThan(50_000);
  });

  it('柔化越寬越慢變清楚；圖的邊緣不算蓋著', () => {
    const m = shape();
    const sharp = alphaOf(m, w, h, all, 0);
    const wide = alphaOf(m, w, h, all, 10);
    const at = 50 * w + 55;
    expect(sharp[at]).toBe(255);
    expect(sharp.reduce((n, v) => n + v, 0)).toBeGreaterThan(wide.reduce((n, v) => n + v, 0));
    /* 右上角的方塊貼著圖的右邊與上邊：角落是清楚的 */
    expect(sharp[w - 1]).toBe(255);
    expect(wide[w - 1]).toBe(255);
    m.fill(1);
    expect(new Set(alphaOf(m, w, h, all, 10))).toEqual(new Set([255]));
    m.fill(0);
    expect(new Set(alphaOf(m, w, h, all, 10))).toEqual(new Set([0]));
  });

  it('只算一塊和算整張的那一塊一樣', () => {
    const m = shape();
    const full = alphaOf(m, w, h, all, 7);
    const area = { x0: 20, y0: 30, x1: 77, y1: 71 };
    const part = alphaOf(m, w, h, area, 7);
    for (let y = area.y0; y < area.y1; y++)
      for (let x = area.x0; x < area.x1; x++)
        expect(part[(y - area.y0) * 57 + x - area.x0]).toBe(full[y * w + x]);
  });
});

describe('格子', () => {
  const g = (kind: GridSettings['kind'], more: Partial<GridSettings> = {}): GridSettings => ({
    kind,
    size: 40,
    x: 11,
    y: -6,
    ...more,
  });

  it('位移：中心換回同一格；移動一個週期格線不變', () => {
    for (const kind of ['square', 'hex-flat', 'hex-pointy'] as const) {
      const grid = placeGrid(g(kind));
      for (const c of [
        { col: 0, row: 0 },
        { col: 5, row: -3 },
        { col: -4, row: 7 },
      ])
        expect(grid.cellAt(grid.center(c))).toEqual(c);
      const p = gridPeriod(g(kind));
      const moved = placeGrid(g(kind, { x: 11 + p.x, y: -6 + p.y }));
      const at = { x: 200, y: 160 };
      const a = grid.center(grid.cellAt(at));
      const b = moved.center(moved.cellAt(at));
      expect(b.x).toBeCloseTo(a.x, 6);
      expect(b.y).toBeCloseTo(a.y, 6);
      const tidy = tidyGrid(g(kind, { x: 11 - 3 * p.x, y: 500 }));
      expect(tidy.x).toBeGreaterThanOrEqual(0);
      expect(tidy.x).toBeLessThan(p.x);
      expect(tidy.y).toBeLessThan(p.y);
    }
  });

  it('周圍幾格：方格 1 圈 9 格、2 圈去掉四個角；六角格 7、19', () => {
    const c = { col: 3, row: 3 };
    expect(cellsAround(g('square'), c, 0)).toEqual([c]);
    expect(cellsAround(g('square'), c, 1)).toHaveLength(9);
    expect(cellsAround(g('square'), c, 2)).toHaveLength(21);
    expect(cellsAround(g('hex-flat'), c, 1)).toHaveLength(7);
    expect(cellsAround(g('hex-pointy'), c, 2)).toHaveLength(19);
  });

  it('距離：六角格是步數，方格照選的算法', () => {
    const a = { col: 0, row: 0 };
    const b = { col: 3, row: 4 };
    expect(cellDistance(g('hex-flat'), a, b, 'round')).toBe(7);
    expect(cellDistance(g('hex-flat'), a, { col: 3, row: -4 }, 'round')).toBe(4);
    expect(cellDistance(g('square'), a, b, 'chebyshev')).toBe(4);
    expect(cellDistance(g('square'), a, b, 'manhattan')).toBe(7);
    expect(cellDistance(g('square'), a, b, 'round')).toBe(5);
    expect(distanceText(6, { unit: 1, unitName: '格' })).toBe('6 格');
    expect(distanceText(6, { unit: 5, unitName: '呎' })).toBe('6 格（30 呎）');
    expect(distanceText(3, { unit: 1.5, unitName: '' })).toBe('3 格');
  });

  it('方向鍵：走過去再走回來是同一格；六角格一直往右維持在同一條水平線', () => {
    for (const kind of ['square', 'hex-flat', 'hex-pointy'] as const) {
      const grid = placeGrid(g(kind));
      for (const start of [
        { col: 2, row: 2 },
        { col: 3, row: 1 },
      ]) {
        for (const [go, back] of [
          ['right', 'left'],
          ['up', 'down'],
        ] as const)
          expect(stepCell(kind, stepCell(kind, start, go), back)).toEqual(start);
        const from = grid.center(start);
        for (const [dir, main, cross, sign] of [
          ['right', 'x', 'y', 1],
          ['left', 'x', 'y', -1],
          ['up', 'y', 'x', -1],
          ['down', 'y', 'x', 1],
        ] as const) {
          let c = start;
          for (let i = 0; i < 6; i++) c = stepCell(kind, c, dir);
          const to = grid.center(c);
          expect((to[main] - from[main]) * sign, `${kind} ${dir}`).toBeGreaterThan(150);
          expect(Math.abs(to[cross] - from[cross]), `${kind} ${dir}`).toBeLessThan(1e-6);
        }
      }
    }
  });

  it('拖得快時中間的格子不漏；相鄰兩格的距離都是 1', () => {
    for (const kind of ['square', 'hex-flat', 'hex-pointy'] as const) {
      const s = g(kind);
      const path = cellsBetween(placeGrid(s), { col: 0, row: 0 }, { col: 7, row: 3 });
      expect(path[0]).toEqual({ col: 0, row: 0 });
      expect(path.at(-1)).toEqual({ col: 7, row: 3 });
      for (let i = 1; i < path.length; i++)
        expect(cellDistance(s, path[i - 1], path[i], 'chebyshev'), kind).toBe(1);
    }
  });

  it('貼齊：中心、交點；中心在圖外時留在原位', () => {
    const grid = placeGrid(g('square', { x: 10, y: 10 }));
    expect(snapCenter(grid, { x: 55, y: 20 }, 400, 400)).toEqual({ x: 70, y: 30 });
    expect(snapCenter(grid, { x: 2, y: 2 }, 400, 400)).toEqual({ x: 2, y: 2 });
    expect(snapCorner(grid, { x: 55, y: 20 })).toEqual({ x: 50, y: 10 });
  });

  it('框 n × n 格對齊', () => {
    const r = gridFromBox(g('square'), { x: 130, y: 90, width: 200, height: 200 }, 4);
    expect(r).toEqual({ kind: 'square', size: 50, x: 30, y: 40 });
  });
});

describe('房間', () => {
  const base = { name: '', x: 10, y: 20, w: 100, h: 60 };
  const size = (p: readonly (readonly [number, number])[]) => {
    let s = 0;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++)
      s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
    return s / 2;
  };

  it('L 形：四個角各缺一塊，面積對、都是順時針；曲線照外形', () => {
    expect(size(roomOutline(base))).toBe(6000);
    for (const c of ['nw', 'ne', 'se', 'sw'] as const) {
      const p = roomOutline({ ...base, cut: { c, w: 30, h: 20 } });
      expect(p).toHaveLength(6);
      expect(size(p), c).toBe(5400);
    }
    const poly: [number, number][] = [
      [10, 20],
      [60, 20],
      [35, 80],
    ];
    expect(roomOutline({ ...base, poly })).toEqual(poly);
  });

  it('換算到存下來的圖的大小、點在哪一間（疊著時取小的）、格線的起點', () => {
    const rooms = roomsFromHandoff(
      {
        width: 400,
        height: 200,
        list: [
          { ...base, name: '大廳', w: 200, h: 100 },
          { ...base, name: '櫃子', x: 40, y: 40, w: 20, h: 20, gm: true },
        ],
      },
      200,
      100,
    );
    expect(rooms[0].pts[2]).toEqual([105, 60]);
    expect(roomAt(rooms, 25, 25)?.name).toBe('櫃子');
    expect(roomAt(rooms, 90, 50)?.name).toBe('大廳');
    expect(roomAt(rooms, 150, 90)).toBeNull();
    expect(rooms[1].gm).toBe(true);
    expect(gridOriginOf(rooms, 4)).toEqual({ x: 1, y: 2 });
    expect(new Set(rooms.map((r) => r.id)).size).toBe(2);
  });

  it('往外擴：每條邊往外移一樣多；往內縮也一樣（順時針、逆時針都對）', () => {
    const p = roomOutline(base);
    const grown = growRoom(p, 5);
    expect(grown[0][0]).toBeCloseTo(5, 6);
    expect(grown[0][1]).toBeCloseTo(15, 6);
    expect(size(grown)).toBeCloseTo(110 * 70, 6);
    expect(size(growRoom(p, -5))).toBeCloseTo(90 * 50, 6);
    expect(Math.abs(size(growRoom([...p].reverse(), 5)))).toBeCloseTo(110 * 70, 6);
    const l = roomOutline({ ...base, cut: { c: 'ne', w: 30, h: 20 } });
    /* L 形往外 5：外框大一圈、缺口小一圈 */
    expect(size(growRoom(l, 5))).toBeCloseTo(110 * 70 - 30 * 20, 6);
  });

  it('揭開了沒有：一半以上揭開才算', () => {
    const s = maskSizeOf(200, 100);
    const m = blank(200, 100);
    const [room] = roomsFromHandoff({ width: 200, height: 100, list: [base] }, 200, 100);
    expect(roomShown(room, m, s)).toBe(false);
    paintRect(m, 200, 100, { x: 10, y: 20, width: 40, height: 60 }, 1);
    expect(roomShown(room, m, s)).toBe(false);
    paintRect(m, 200, 100, { x: 10, y: 20, width: 70, height: 60 }, 1);
    expect(roomShown(room, m, s)).toBe(true);
  });
});
