/** 星域圖：六角格的距離與相鄰、產生的星域、玩家版不洩漏、航程、編輯、讀回壞資料 */
import { describe, expect, it } from 'vitest';
import { DENSITIES, generateSector, NAMES, type SectorOptions } from '@/tools/star-map/generate';
import { centre, coord, corner, distance, neighbor, shortest } from '@/tools/star-map/hex';
import {
  addSystem,
  initialDoc,
  laneDays,
  normalize,
  removeSystem,
  rerollSystem,
  resize,
  territory,
  toggleRoute,
  visible,
} from '@/tools/star-map/model';
import { cardPicture, findPath, handbook, mapPicture } from '@/tools/star-map/picture';

const O: SectorOptions = {
  cols: 10,
  rows: 8,
  seed: 1,
  density: 'normal',
  factions: 3,
  names: 'mix',
  unknown: 30,
};

describe('六角格', () => {
  it('相鄰的格距離 1、共用一條邊，倒回來是同一格', () => {
    for (const c of [
      { x: 4, y: 3 },
      { x: 5, y: 3 },
    ])
      for (let i = 0; i < 6; i++) {
        const n = neighbor(c, i);
        expect(distance(c, n)).toBe(1);
        expect(neighbor(n, i + 3)).toEqual(c);
        const near = (a: { x: number; y: number }, b: { x: number; y: number }) =>
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(1e-6);
        near(corner(c, i), corner(n, i + 4));
        near(corner(c, i + 1), corner(n, i + 3));
      }
  });
  it('距離和一格一格走的步數一樣', () => {
    const from = { x: 3, y: 4 };
    const seen = new Map([['3,4', 0]]);
    let edge = [from];
    for (let n = 1; n <= 4; n++) {
      const next: typeof edge = [];
      for (const c of edge)
        for (let i = 0; i < 6; i++) {
          const m = neighbor(c, i);
          const k = `${m.x},${m.y}`;
          if (m.x < 0 || seen.has(k)) continue;
          seen.set(k, n);
          next.push(m);
          expect(distance(from, m)).toBe(n);
        }
      edge = next;
    }
    expect(coord(from)).toBe('0405');
    expect(centre({ x: 1, y: 0 }).y).toBeGreaterThan(centre({ x: 0, y: 0 }).y);
  });
});

describe('產生', () => {
  it('星系不重疊、名字不重複、航線的兩頭都在、沒有重複的航線', () => {
    for (const density of DENSITIES)
      for (const names of NAMES)
        for (const seed of [1, 2, 3]) {
          const s = generateSector({ ...O, density, names, seed });
          expect(s.systems.length).toBeGreaterThan(5);
          expect(new Set(s.systems.map(coord)).size).toBe(s.systems.length);
          expect(new Set(s.systems.map((v) => v.name)).size).toBe(s.systems.length);
          expect(s.factions).toHaveLength(3);
          const ids = new Set(s.systems.map((v) => v.id));
          const keys = s.routes.map((r) => [r.a, r.b].sort().join('|'));
          expect(new Set(keys).size).toBe(keys.length);
          for (const r of s.routes) expect(ids.has(r.a) && ids.has(r.b) && r.a !== r.b).toBe(true);
          for (const v of s.systems) {
            expect(v.worlds.length).toBeGreaterThan(0);
            for (const w of v.worlds) if (!w.people) expect(w.level).toBe(0);
          }
        }
  });
  it('普通與密集的星域：不走秘密航線也全部連得到', () => {
    for (const density of ['normal', 'many'] as const)
      for (const seed of [1, 2, 3, 4]) {
        const s = generateSector({ ...O, density, seed });
        const lanes = s.routes
          .filter((r) => r.kind !== 'secret')
          .map((r) => ({ a: r.a, b: r.b, days: 1 }));
        for (const v of s.systems)
          expect(shortest(lanes, s.systems[0]!.id, v.id), `${density} ${seed}`).not.toBeNull();
      }
  });
  it('同樣的設定與種子得到同一張；勢力 0 個時沒有領土', () => {
    expect(generateSector(O)).toEqual(generateSector({ ...O }));
    const d = { ...initialDoc(), ...generateSector({ ...O, factions: 0 }) };
    expect(territory(d, 'gm').size).toBe(0);
  });
});

describe('玩家版', () => {
  it('不知道的星系、秘密航線、傳聞與主持人筆記都不在玩家的圖上', () => {
    const d = initialDoc();
    const secret = d.systems[0]!;
    secret.seen = 'none';
    secret.name = '絕對機密';
    const dot = d.systems[1]!;
    dot.seen = 'dot';
    dot.name = '只有一點';
    const open = d.systems[2]!;
    open.seen = 'full';
    open.gm = '主持人才知道';
    open.worlds[0]!.hook = '這是傳聞';
    const pl = JSON.stringify([
      mapPicture(d, 'pl').picture,
      ...d.systems.map((s) => cardPicture(d, s.id, 'pl')),
    ]);
    for (const t of ['絕對機密', '只有一點', '主持人才知道', '這是傳聞'])
      expect(pl).not.toContain(t);
    const gm = JSON.stringify([mapPicture(d, 'gm').picture, cardPicture(d, open.id, 'gm')]);
    for (const t of ['絕對機密', '只有一點', '主持人才知道', '這是傳聞']) expect(gm).toContain(t);
    expect(visible(d, 'pl').routes.some((r) => r.kind === 'secret')).toBe(false);
    expect(handbook(d)).toContain('主持人才知道');
    expect(gm).not.toContain('null');
  });
});

describe('編輯與航程', () => {
  it('加、重新抽、刪除、改大小；航線跟著', () => {
    const d = initialDoc();
    const n = d.systems.length;
    const [a, b] = [d.systems[0]!, d.systems[1]!];
    expect(addSystem(d, a)).toBeNull();
    const free = Array.from({ length: 96 }, (_, i) => ({ x: i % 12, y: Math.floor(i / 12) })).find(
      (c) => !d.systems.some((s) => s.x === c.x && s.y === c.y),
    )!;
    const id = addSystem(d, free)!;
    expect(d.systems).toHaveLength(n + 1);
    toggleRoute(d, id, a.id);
    expect(toggleRoute(d, b.id, id)).toBe(true);
    expect(toggleRoute(d, id, b.id)).toBe(false);
    a.faction = 'f1';
    rerollSystem(d, a.id);
    expect(d.systems.find((s) => s.id === a.id)).toMatchObject({ x: a.x, y: a.y, faction: 'f1' });
    removeSystem(d, id);
    expect(d.routes.some((r) => r.a === id || r.b === id)).toBe(false);
    resize(d, 5, 5);
    expect(d.systems.every((s) => s.x < 5 && s.y < 5)).toBe(true);
    const ids = new Set(d.systems.map((s) => s.id));
    expect(d.routes.every((r) => ids.has(r.a) && ids.has(r.b))).toBe(true);
  });
  it('航程：走天數最少的，不是段數最少的；自己填的天數優先', () => {
    const d = initialDoc();
    const [a, b, c] = d.systems.map((s) => s.id) as [string, string, string];
    d.routes = [
      { a, b, kind: 'normal', days: 2 },
      { a: b, b: c, kind: 'normal', days: 2 },
      { a, b: c, kind: 'secret', days: 9 },
    ];
    expect(findPath(d, 'gm', a, c)).toEqual({ stops: [a, b, c], days: 4 });
    d.routes[2]!.days = 3;
    expect(findPath(d, 'gm', a, c)).toEqual({ stops: [a, c], days: 3 });
    d.routes[0]!.days = 0;
    expect(laneDays(d, d.routes[0]!)).toBe(distance(d.systems[0]!, d.systems[1]!) * 3);
    d.routes = [];
    expect(findPath(d, 'gm', a, c)).toBeNull();
  });
  it('存檔讀回一樣；壞的資料修好或換回預設', () => {
    const d = initialDoc();
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    for (const bad of [null, 1, [], {}, { systems: 'x', theme: 9 }])
      expect(normalize(bad).systems.length).toBeGreaterThan(0);
    const s = d.systems[0]!;
    const n = normalize({
      ...d,
      systems: [s, s, { ...s, id: 'z' }, { ...s, id: 'q', x: 99 }, { id: 'ok', x: 0, y: 7 }],
      routes: [
        { a: s.id, b: 'ok' },
        { a: 'ok', b: s.id },
        { a: 'ok', b: 'gone' },
      ],
    });
    expect(n.systems.map((v) => v.id)).toEqual([s.id, 'ok']);
    expect(n.routes).toHaveLength(1);
    expect(normalize({ ...d, systems: [] }).systems).toEqual([]);
  });
});
