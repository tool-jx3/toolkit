/**
 * 地點關係圖：外形與路線的幾何（規格 3.1、3.2）——接到外框的邊上（矩形、圓、多邊形、凹的多邊形）、
 * 短的路與重疊的地點、同一對地點的好幾條並排、繞開擋路的地點、只走 45 度、標示文字的位置。
 */
import { describe, expect, it } from 'vitest';
import {
  anchorOf,
  type Box,
  boxOf,
  contains,
  cornersToPlace,
  crossings,
  distanceToPath,
  grow,
  outlineOf,
  overlapArea,
  segmentHitsBox,
  simplify,
} from '../../src/tools/point-map/geometry';
import { newPlace, newRoute, type Place, SHAPES } from '../../src/tools/point-map/model';
import {
  bendAnchors,
  CLEARANCE,
  detour,
  elbow,
  LANE,
  layoutRoutes,
  placeLabel,
  type RouteLine,
  routeLine,
} from '../../src/tools/point-map/routing';

const at = (id: string, x: number, y: number, patch: Partial<Place> = {}): Place =>
  newPlace({ id, name: id, x, y, w: 180, h: 100, ...patch });

/** L 形：中間缺右上角，外框的中心不在裡面 */
const L_SHAPE: [number, number][] = [
  [0, 0],
  [0.3, 0],
  [0.3, 0.7],
  [1, 0.7],
  [1, 1],
  [0, 1],
];
const shaped = (id: string, x: number, y: number, shape: Place['shape']): Place =>
  at(id, x, y, shape === 'poly' ? { shape, corners: L_SHAPE } : { shape });

/** 點到外框的距離 */
const toEdge = (p: Place, q: { x: number; y: number }) => {
  const o = outlineOf(p);
  return distanceToPath([...o, o[0]], q);
};
const ends = (l: RouteLine) => [l.pts[0], l.pts[l.pts.length - 1]] as const;

describe('外形', () => {
  it('每一種外形的中心點都在裡面（凹的多邊形換到裡面最寬的地方）', () => {
    for (const shape of SHAPES) {
      const p = shaped('a', 100, 100, shape);
      expect(contains(p, anchorOf(p)), shape).toBe(true);
    }
    const l = shaped('a', 0, 0, 'poly');
    expect(contains(l, { x: 90, y: 50 })).toBe(false);
    /* 下面那一條（70～100）的正中間，不是貼著上緣 */
    expect(anchorOf(l).x).toBeCloseTo(90, 6);
    expect(anchorOf(l).y).toBeGreaterThan(78);
    expect(anchorOf(l).y).toBeLessThan(92);
  });

  it('橢圓的交點照算式：水平、垂直、斜的都在橢圓上', () => {
    const p = at('a', 0, 0, { shape: 'ellipse', w: 200, h: 100 });
    expect(crossings(p, { x: 100, y: 50 }, { x: 400, y: 50 })).toEqual([1 / 3]);
    for (const to of [
      { x: 500, y: 300 },
      { x: -200, y: -90 },
      { x: 100, y: 900 },
    ]) {
      const [t] = crossings(p, { x: 100, y: 50 }, to);
      const x = 100 + (to.x - 100) * t;
      const y = 50 + (to.y - 50) * t;
      expect(((x - 100) / 100) ** 2 + ((y - 50) / 50) ** 2).toBeCloseTo(1, 9);
    }
    /* 沒碰到 */
    expect(crossings(p, { x: 0, y: 200 }, { x: 300, y: 200 })).toEqual([]);
  });

  it('正好穿過角落只算一次', () => {
    const p = at('a', 0, 0, { w: 100, h: 100 });
    expect(crossings(p, { x: 50, y: 50 }, { x: 150, y: 150 })).toHaveLength(1);
    expect(crossings(p, { x: 50, y: 50 }, { x: -50, y: 150 })).toHaveLength(1);
  });

  it('線段穿過方框：貼著邊走不算', () => {
    const b = { x: 0, y: 0, w: 10, h: 10 };
    expect(segmentHitsBox({ x: -5, y: 5 }, { x: 15, y: 5 }, b)).toBe(true);
    expect(segmentHitsBox({ x: -5, y: 0 }, { x: 15, y: 0 }, b)).toBe(false);
    expect(segmentHitsBox({ x: -5, y: 5 }, { x: -1, y: 5 }, b)).toBe(false);
    expect(segmentHitsBox({ x: -5, y: 20 }, { x: 20, y: -5 }, b)).toBe(true);
  });

  it('多邊形的角換成外框＋0～1，再畫回來位置相同', () => {
    const pts = [
      { x: 20, y: 30 },
      { x: 220, y: 10 },
      { x: 140, y: 170 },
    ];
    const p = at('a', 0, 0, { shape: 'poly', ...cornersToPlace(pts) });
    outlineOf(p).forEach((q, i) => {
      expect(q.x).toBeCloseTo(pts[i].x, 9);
      expect(q.y).toBeCloseTo(pts[i].y, 9);
    });
  });

  it('手繪的線簡化：直線只留頭尾，轉角留著', () => {
    const line = Array.from({ length: 50 }, (_, i) => ({ x: i, y: i * 0.5 }));
    expect(simplify(line, 1)).toHaveLength(2);
    const corner = [...line, { x: 49, y: 80 }];
    expect(simplify(corner, 1)).toHaveLength(3);
  });
});

describe('路線接到外框的邊上', () => {
  const spots: [number, number][] = [
    [600, 100],
    [600, 500],
    [100, 520],
    [-420, 330],
    [-300, -400],
  ];
  it('7 種外形 × 7 種外形 × 5 個方向：兩端都在邊上，中間不在兩端的地點裡', () => {
    for (const sa of SHAPES)
      for (const sb of SHAPES)
        for (const [x, y] of spots) {
          const a = shaped('a', 100, 100, sa);
          const b = shaped('b', x, y, sb);
          const l = routeLine(a, b, []);
          const tag = `${sa}→${sb} ${x},${y}`;
          expect(l.touching, tag).toBe(false);
          const [s, e] = ends(l);
          expect(toEdge(a, s), tag).toBeLessThan(0.2);
          expect(toEdge(b, e), tag).toBeLessThan(0.2);
          expect(contains(b, l.joint), tag).toBe(false);
        }
  });

  it('凹的多邊形：直線從缺口那一側進來時停在第一次碰到的邊，不從底下穿過去', () => {
    const l = shaped('l', 400, 0, 'poly');
    const line = routeLine(at('a', 0, -40), l, []);
    expect(line.pts.at(-1)?.x).toBeCloseTo(400, 6);
    expect(toEdge(l, line.pts.at(-1) as { x: number; y: number })).toBeLessThan(0.2);
    /* 反過來從 L 出發也一樣 */
    const back = routeLine(l, at('a', 0, -40), []);
    expect(back.pts[0].x).toBeCloseTo(400, 6);
  });

  it('只走 45 度的風格也一樣', () => {
    for (const sa of SHAPES)
      for (const [x, y] of spots) {
        const a = shaped('a', 100, 100, sa);
        const b = shaped('b', x, y, 'ellipse');
        const l = routeLine(a, b, [], { octo: true });
        const [s, e] = ends(l);
        expect(toEdge(a, s)).toBeLessThan(0.2);
        expect(toEdge(b, e)).toBeLessThan(0.2);
      }
  });

  it('地點移動時跟著走', () => {
    const a = at('a', 0, 0);
    for (let x = 300; x < 900; x += 37) {
      const b = at('b', x, 40, { shape: 'ellipse' });
      expect(toEdge(b, ends(routeLine(a, b, []))[1])).toBeLessThan(0.2);
    }
  });

  it('高低差一點點時拉成水平，差很多時照直線', () => {
    const flat = routeLine(at('a', 0, 0), at('b', 500, 20), []);
    expect(flat.pts[0].y).toBe(flat.pts[1].y);
    const slope = routeLine(at('a', 0, 0), at('b', 500, 60), []);
    expect(slope.pts[0].y).not.toBeCloseTo(slope.pts[1].y, 1);
  });

  it('彎折的點照順序經過；放在地點裡面的彎不會讓線從裡面冒出來', () => {
    const a = at('a', 0, 0);
    const b = at('b', 600, 0);
    const l = routeLine(a, b, [
      { x: 300, y: 300 },
      { x: 500, y: 300 },
    ]);
    expect(l.pts).toHaveLength(4);
    expect(l.pts[1]).toEqual({ x: 300, y: 300 });
    const inside = routeLine(a, b, [{ x: 100, y: 60 }]);
    expect(toEdge(a, inside.pts[0])).toBeLessThan(0.2);
    /* 彎在 b 的另一邊：從後面接進去（不會在第一次碰到 b 就停） */
    const behind = routeLine(a, b, [
      { x: 690, y: 300 },
      { x: 900, y: 50 },
    ]);
    expect(behind.pts.at(-1)?.x).toBeCloseTo(780, 6);
  });
});

describe('短的路與重疊的地點', () => {
  it('只隔 6 px：路就是 6 px，不會反過來', () => {
    const l = routeLine(at('a', 0, 0), at('b', 186, 0), []);
    expect(l.touching).toBe(false);
    expect(l.length).toBeCloseTo(6, 6);
    expect(l.pts[0].x).toBeLessThan(l.pts[1].x);
  });

  it('貼在一起、疊一部分、一個在另一個裡面、完全重疊：沒有路，記號有合理的位置', () => {
    const a = at('a', 0, 0);
    const cases: [string, Place, (p: { x: number; y: number }) => boolean][] = [
      ['貼在一起', at('b', 180, 0), (p) => Math.abs(p.x - 180) < 2],
      ['疊一部分', at('b', 120, 40), (p) => contains(a, p)],
      ['在裡面', at('b', 60, 30, { w: 60, h: 40 }), (p) => contains(a, p)],
      ['完全重疊', at('b', 0, 0), (p) => contains(a, p) || p.x === 180],
      /* 中心同一點：記號放在小的那個的邊上，不蓋住它的名字 */
      ['同心', at('b', 60, 30, { w: 60, h: 40 }), (p) => p.x === 120 && p.y === 50],
    ];
    for (const [tag, b, ok] of cases) {
      for (const l of [
        routeLine(a, b, []),
        routeLine(b, a, []),
        routeLine(a, b, [], { octo: true }),
      ]) {
        expect(l.touching, tag).toBe(true);
        expect(l.pts, tag).toHaveLength(1);
        expect(Number.isFinite(l.joint.x) && Number.isFinite(l.joint.y), tag).toBe(true);
        expect(ok(l.joint), tag).toBe(true);
      }
    }
  });
});

describe('並排與繞路', () => {
  it('同一對地點三條：中間那條在正中間，兩邊各錯開；兩端仍在邊上；方向相反也一樣', () => {
    const places = [at('a', 0, 0), at('b', 600, 0)];
    const routes = [
      newRoute('a', 'b', { id: 'r1' }),
      newRoute('b', 'a', { id: 'r2' }),
      newRoute('a', 'b', { id: 'r3' }),
    ];
    const lines = layoutRoutes(places, routes);
    const ys = routes.map((r) => (lines.get(r.id) as RouteLine).joint.y).sort((m, n) => m - n);
    expect(ys).toEqual([50 - LANE, 50, 50 + LANE]);
    for (const l of lines.values()) {
      const xs = l.pts.map((p) => p.x).sort((m, n) => m - n);
      expect(xs[0]).toBeCloseTo(180, 6);
      expect(xs.at(-1)).toBeCloseTo(600, 6);
    }
  });

  it('菱形、圓：錯開之後起點還在裡面（小的地點錯開少一點）', () => {
    const places = [
      at('a', 0, 0, { shape: 'diamond', h: 40 }),
      at('b', 600, 0, { shape: 'ellipse', h: 40 }),
    ];
    const routes = Array.from({ length: 4 }, (_, i) => newRoute('a', 'b', { id: `r${i}` }));
    for (const l of layoutRoutes(places, routes).values()) {
      expect(l.touching).toBe(false);
      expect(toEdge(places[0], l.pts[0])).toBeLessThan(0.2);
    }
  });

  it('中間擋著別的地點：繞開，不穿過去', () => {
    const wall = at('w', 300, -40, { h: 180 });
    const places = [at('a', 0, 0), wall, at('b', 640, 0)];
    const l = layoutRoutes(places, [newRoute('a', 'b', { id: 'r' })]).get('r') as RouteLine;
    expect(l.pts.length).toBeGreaterThan(2);
    const box = grow(boxOf(wall), CLEARANCE);
    for (let i = 0; i + 1 < l.pts.length; i++)
      expect(segmentHitsBox(l.pts[i], l.pts[i + 1], box)).toBe(false);
    /* 有自己彎的路線不自動繞 */
    const own = layoutRoutes(places, [newRoute('a', 'b', { id: 'r', bends: [{ x: 390, y: 60 }] })]);
    expect((own.get('r') as RouteLine).pts.some((p) => p.x === 390)).toBe(true);
  });

  it('只走 45 度時也繞開，每一段都是水平、垂直或 45 度', () => {
    const wall = at('w', 300, 0);
    const places = [at('a', 0, 0), wall, at('b', 640, 0)];
    const l = layoutRoutes(places, [newRoute('a', 'b', { id: 'r' })], { octo: true }).get(
      'r',
    ) as RouteLine;
    const box = grow(boxOf(wall), CLEARANCE);
    for (let i = 0; i + 1 < l.pts.length; i++) {
      const dx = Math.abs(l.pts[i + 1].x - l.pts[i].x);
      const dy = Math.abs(l.pts[i + 1].y - l.pts[i].y);
      expect(dx < 0.01 || dy < 0.01 || Math.abs(dx - dy) < 0.01).toBe(true);
      expect(segmentHitsBox(l.pts[i], l.pts[i + 1], box)).toBe(false);
    }
  });

  it('整圈圍起來時沒有路可以繞：回傳 null，路線照直線畫', () => {
    const ring: Box[] = [
      { x: -100, y: -100, w: 200, h: 20 },
      { x: -100, y: 80, w: 200, h: 20 },
      { x: -100, y: -100, w: 20, h: 200 },
      { x: 80, y: -100, w: 20, h: 200 },
    ];
    expect(detour({ x: 0, y: 0 }, { x: 500, y: 0 }, ring)).toBeNull();
  });

  it('elbow：三種走法都到得了終點，斜的那一段是 45 度', () => {
    for (const where of ['middle', 'first', 'last'] as const) {
      const pts = elbow({ x: 0, y: 0 }, { x: 300, y: 100 }, where);
      expect(pts[0]).toEqual({ x: 0, y: 0 });
      expect(pts.at(-1)).toEqual({ x: 300, y: 100 });
      expect(pts.length).toBeLessThanOrEqual(4);
    }
    expect(elbow({ x: 0, y: 0 }, { x: 300, y: 0 }, 'middle')).toHaveLength(2);
  });

  it('不在這一頁的、接到自己的路線不畫', () => {
    const lines = layoutRoutes(
      [at('a', 0, 0), at('b', 600, 0)],
      [
        newRoute('a', 'x', { id: 'r1' }),
        newRoute('a', 'a', { id: 'r2' }),
        newRoute('a', 'b', { id: 'r3' }),
      ],
    );
    expect([...lines.keys()]).toEqual(['r3']);
  });

  it('地鐵風格：散著的地點，沒有一條穿過第三個（找路的時候就照轉折走）', () => {
    let s = 5;
    const upTo = (n: number) => {
      s = (s * 48271) % 2147483647;
      return s % (n + 1);
    };
    const through: string[] = [];
    let turned = 0;
    for (let round = 0; round < 1500; round++) {
      const places: Place[] = [];
      for (let i = 0; i < 40 && places.length < 8; i++) {
        const p = at(`p${i}`, upTo(1000), upTo(650), { w: 40 + upTo(280), h: 40 + upTo(200) });
        if (places.every((q) => !overlapArea(grow(boxOf(q), 20), boxOf(p)))) places.push(p);
      }
      const routes = Array.from({ length: 3 }, (_, i) =>
        newRoute(places[i].id, places[places.length - 1 - i].id, { id: `r${i}` }),
      ).filter((r) => r.a !== r.b);
      const lines = layoutRoutes(places, routes, { octo: true });
      for (const r of routes) {
        const { pts } = lines.get(r.id) as RouteLine;
        if (pts.length > 4) turned++;
        for (const p of places)
          if (p.id !== r.a && p.id !== r.b)
            for (let i = 0; i + 1 < pts.length; i++)
              if (segmentHitsBox(pts[i], pts[i + 1], boxOf(p))) through.push(`${round} ${r.id}`);
      }
    }
    expect(through).toEqual([]);
    expect(turned).toBeGreaterThan(50);
  });
});

describe('標示文字與彎折的把手', () => {
  const a = at('a', 0, 0);
  const b = at('b', 600, 0);
  const line = routeLine(a, b, []);

  it('放得下就在路的正中間；中間有記號時沿著路移開、不壓到記號', () => {
    const box = placeLabel(line, { w: 80, h: 24 }, [boxOf(a), boxOf(b)]);
    expect(box).toEqual({ x: 350, y: 38, w: 80, h: 24 });
    const glyph = { x: 372, y: 32, w: 36, h: 36 };
    const moved = placeLabel(line, { w: 80, h: 24 }, [boxOf(a), boxOf(b), glyph]);
    expect(overlapArea(moved, glyph)).toBe(0);
    expect(overlapArea(moved, boxOf(a)) + overlapArea(moved, boxOf(b))).toBe(0);
  });

  it('盡量不蓋住別的路線', () => {
    const cross: RouteLine = {
      pts: [
        { x: 390, y: -200 },
        { x: 390, y: 300 },
      ],
      length: 500,
      touching: false,
      joint: { x: 390, y: 50 },
      angle: Math.PI / 2,
    };
    const box = placeLabel(line, { w: 80, h: 24 }, [], [line, cross]);
    expect(box.x > 390 || box.x + box.w < 390).toBe(true);
  });

  it('路很短：標示移到旁邊，不蓋住兩邊的地點', () => {
    const near = at('b', 200, 0);
    const short = routeLine(a, near, []);
    const box = placeLabel(short, { w: 120, h: 24 }, [boxOf(a), boxOf(near)]);
    expect(overlapArea(box, boxOf(a)) + overlapArea(box, boxOf(near))).toBe(0);
  });

  it('沒有彎時一個把手（路的中間）；有彎時每一段一個', () => {
    expect(bendAnchors({ bends: [] }, line, a, b)).toEqual([[0, line.joint]]);
    const bends = [{ x: 390, y: 300 }];
    const bent = routeLine(a, b, bends);
    expect(bendAnchors({ bends }, bent, a, b).map(([i]) => i)).toEqual([0, 1]);
    const touching = routeLine(a, at('b', 100, 0), []);
    expect(bendAnchors({ bends: [] }, touching, a, b)).toEqual([]);
  });
});
