/**
 * 地點關係圖：自動排列（規格 F33、3.6）：不重疊、對齊格線、不超出最大的紙；放不下時不排。
 */
import { describe, expect, it } from 'vitest';
import { arrangePlaces } from '../../src/tools/point-map/arrange';
import { boxesTouch, boxOf } from '../../src/tools/point-map/geometry';
import {
  GRID_STEP,
  newPlace,
  newRoute,
  type Place,
  type Route,
  SHEET_MAX,
} from '../../src/tools/point-map/model';

describe('自動排列', () => {
  const nodes = (n: number, patch: (i: number) => Partial<Place> = () => ({})) =>
    Array.from({ length: n }, (_, i) => newPlace({ id: `p${i}`, ...patch(i) }));
  const link = (...pairs: [number, number][]): Route[] =>
    pairs.map(([a, b], i) => newRoute(`p${a}`, `p${b}`, { id: `r${i}` }));
  const sheet = { w: 1400, h: 900 };
  const arranged = (places: Place[], routes: Route[], head = 0) => {
    const r = arrangePlaces(places, routes, sheet, head);
    if (!r) throw new Error('排不下');
    return r;
  };
  const check = (places: Place[], routes: Route[], head = 0) => {
    const r = arranged(places, routes, head);
    const boxes = places.map((p) => ({ ...boxOf(p), ...r.at.get(p.id) }));
    const bad = boxes.filter(
      (b, i) =>
        b.x % GRID_STEP ||
        b.y % GRID_STEP ||
        b.x < 0 ||
        b.y < head ||
        b.x + b.w > r.w ||
        b.y + b.h > r.h ||
        boxes.some((c, j) => j < i && boxesTouch(b, c)),
    );
    expect(bad).toEqual([]);
    return r;
  };

  it('星形、環、樹、一長串、沒有連線的：都不重疊、對齊格線、在紙裡', () => {
    check(nodes(7), link([0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6]));
    check(nodes(6), link([0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]));
    check(nodes(9), link([0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [6, 7], [6, 8]), 60);
    check(nodes(5), []);
    const long = check(
      nodes(14),
      link(...Array.from({ length: 13 }, (_, i): [number, number] => [i, i + 1])),
    );
    expect(long.w).toBeLessThan(2000);
    check(
      nodes(40, (i) => ({ w: 100 + (i % 5) * 60, h: 60 + (i % 3) * 50 })),
      link(...Array.from({ length: 39 }, (_, i): [number, number] => [Math.floor(i / 3), i + 1])),
    );
  });

  it('同樣的資料每次都一樣；相連的比不相連的近', () => {
    const places = nodes(5);
    const routes = link([0, 1], [1, 2], [2, 3], [3, 4]);
    const a = arranged(places, routes);
    expect([...arranged(places, routes).at]).toEqual([...a.at]);
    const d = (i: number, j: number) => {
      const p = a.at.get(`p${i}`) as { x: number; y: number };
      const q = a.at.get(`p${j}`) as { x: number; y: number };
      return Math.hypot(p.x - q.x, p.y - q.y);
    };
    expect(d(0, 1)).toBeLessThan(d(0, 4));
  });

  it('一長串像蛇一樣來回：前後兩個永遠在隔壁，紙不會變成長條', () => {
    for (const n of [20, 33, 47, 60, 80]) {
      const r = check(nodes(n), chain(n));
      const far = Array.from({ length: n - 1 }, (_, i) => {
        const [p, q] = [r.at.get(`p${i}`), r.at.get(`p${i + 1}`)] as { x: number; y: number }[];
        return Math.abs(p.x - q.x) > 280 || Math.abs(p.y - q.y) > 200;
      });
      expect(far.filter(Boolean), `${n} 個`).toEqual([]);
      expect(r.w / r.h).toBeGreaterThan(0.8);
      expect(Math.max(r.w, r.h)).toBeLessThan(2800);
    }
  });

  /* 一頁最多 80 個；每一種接法、個數、大小都要在最大的紙裡排得下 */
  const chain = (n: number) =>
    link(...Array.from({ length: n - 1 }, (_, i): [number, number] => [i, i + 1]));
  const random = (n: number, seed: number) => {
    let s = seed;
    const upTo = (k: number) => {
      s = (s * 48271) % 2147483647;
      return s % (k + 1);
    };
    const pairs: [number, number][] = [];
    for (let i = 1; i < n; i++) {
      pairs.push([upTo(i - 1), i]);
      const j = upTo(n - 1);
      if (i % 3 === 0 && j !== i) pairs.push([i, j]);
    }
    return link(...pairs);
  };
  const each = (n: number, f: (i: number) => [number, number][]) =>
    link(...Array.from({ length: n }, (_, i) => f(i)).flat());
  const TOPOLOGIES: Record<string, (n: number) => Route[]> = {
    一串: chain,
    樹狀: (n) => each(n, (i) => (i ? [[(i - 1) >> 1, i]] : [])),
    放射狀: (n) => each(n, (i) => (i ? [[0, i]] : [])),
    隨機: (n) => random(n, 11 + n),
    兩個一群: (n) => each(n, (i) => (i % 2 ? [[i - 1, i]] : [])),
    '十三個一群、有岔路': (n) =>
      each(n, (i) => (i % 13 ? [[i - 1 - (i % 3 === 2 ? 1 : 0), i]] : [])),
    沒有連線: () => [],
  };
  const SIZES: Record<string, (i: number) => Partial<Place>> = {
    小: () => ({ w: 100, h: 60 }),
    預設: () => ({}),
    大: () => ({ w: 320, h: 220 }),
    大小混著: (i) => ({ w: 80 + ((i * 97) % 240), h: 60 + ((i * 61) % 160) }),
  };
  for (const [name, routes] of Object.entries(TOPOLOGIES))
    it(`${name}：2～80 個、四種大小都不重疊，紙不超過 ${SHEET_MAX}`, () => {
      for (const size of Object.values(SIZES))
        for (const n of [2, 20, 40, 60, 80]) {
          const r = check(nodes(n, size), routes(n), 60);
          expect(Math.max(r.w, r.h)).toBeLessThanOrEqual(SHEET_MAX);
        }
    });

  it('真的放不下時不排', () => {
    expect(
      arrangePlaces(
        nodes(80, () => ({ w: 700, h: 500 })),
        chain(80),
        sheet,
      ),
    ).toBeNull();
    expect(
      arrangePlaces(
        nodes(2, () => ({ w: 3000, h: 3000 })),
        chain(2),
        sheet,
      ),
    ).toBeNull();
  });
});
