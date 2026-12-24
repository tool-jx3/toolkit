/** 布料模擬的共用計算（@/core/cloth）：紙型、縫合、表面細分、模擬。 */
import { BoxGeometry, SphereGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import {
  blockOf,
  type Cloth,
  cutFlat,
  FABRICS,
  finer,
  latheOf,
  Sewing,
  type Side,
  Solver,
} from '@/core/cloth';

const box = (w: number, h: number): Side[] => [
  {
    name: 'low',
    points: [
      [-w / 2, 0],
      [w / 2, 0],
    ],
  },
  {
    name: 'right',
    points: [
      [w / 2, 0],
      [w / 2, h],
    ],
  },
  {
    name: 'high',
    points: [
      [w / 2, h],
      [-w / 2, h],
    ],
  },
  {
    name: 'left',
    points: [
      [-w / 2, h],
      [-w / 2, 0],
    ],
  },
];
const areaOf = (uv: ArrayLike<number>, tris: ArrayLike<number>): number => {
  let s = 0;
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t]! * 2, tris[t + 1]! * 2, tris[t + 2]! * 2];
    s +=
      ((uv[b]! - uv[a]!) * (uv[c + 1]! - uv[a + 1]!) -
        (uv[b + 1]! - uv[a + 1]!) * (uv[c]! - uv[a]!)) /
      2;
  }
  return s;
};
/** 平放在高度 y 的一塊布 */
function sheet(w: number, h: number, step: number, y: number): Cloth {
  const s = new Sewing();
  s.add(cutFlat(box(w, h), step), { place: (u, v) => [u, y, h / 2 - v], face: 1 });
  return s.finish();
}
const spot = (s: Solver, i: number) => [s.x[i * 3]!, s.x[i * 3 + 1]!, s.x[i * 3 + 2]!] as const;

describe('紙型', () => {
  it('切好的三角形剛好鋪滿，邊上的點照順序排', () => {
    const f = cutFlat(box(40, 60), 2.4);
    expect(areaOf(f.uv, f.tris)).toBeCloseTo(2400, 3);
    expect(f.sides.low!.map((i) => f.uv[i * 2]!)).toEqual(
      f.sides.low!.map((i) => f.uv[i * 2]!).sort((a, b) => a - b),
    );
    expect(f.sides.low!.at(-1)).toBe(f.sides.right![0]);
    expect(f.sides.left!.at(-1)).toBe(f.sides.low![0]);
  });
  it('給了分界：沒有三角形跨過分界，也沒有兩個點疊在一起', () => {
    /* 分界剛好在兩排的正中間，最容易把兩排都拉過來 */
    for (const at of [10, 10.8, 12, 13.2, 14.05]) {
      const f = cutFlat(box(40, 60), 2.4, (_u, v) => (v < at ? 1 : 0));
      expect(areaOf(f.uv, f.tris)).toBeCloseTo(2400, 3);
      const seen = new Set<string>();
      for (let i = 0; i < f.uv.length; i += 2) {
        const key = `${f.uv[i]!.toFixed(2)},${f.uv[i + 1]!.toFixed(2)}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
      for (let t = 0; t < f.tris.length; t += 3) {
        const v = [0, 1, 2].map((k) => f.uv[f.tris[t + k]! * 2 + 1]!);
        expect(Math.min(...v) < at - 0.05 && Math.max(...v) > at + 0.05).toBe(false);
      }
    }
  });
});

describe('縫合', () => {
  it('兩片縫起來：邊上的點變成同一個，剩下的邊才是布邊', () => {
    const s = new Sewing();
    const put = (z: number) => (u: number, v: number) => [u, v, z] as const;
    const a = s.add(cutFlat(box(20, 30), 2.5), { place: put(3), face: 1 });
    const b = s.add(cutFlat(box(20, 30), 2.5), { place: put(-3), face: -1 });
    for (const n of ['left', 'right']) s.sew(s.side(a, n), s.side(b, n));
    const c = s.finish();
    expect(c.sides[0]!.left).toEqual(c.sides[1]!.left);
    expect(c.sides[0]!.low![3]).not.toBe(c.sides[1]!.low![3]);
    const rim = new Set(c.rim);
    for (const i of c.sides[0]!.left!.slice(1, -1)) expect(rim.has(i)).toBe(false);
    for (const i of c.sides[0]!.low!) expect(rim.has(i)).toBe(true);
  });
});

describe('表面細分', () => {
  it('一個三角形變四個，平的還是平的', () => {
    const c = sheet(20, 20, 2.5, 7);
    const f = finer(c.rest.length / 3, c.tris);
    expect(f.tris.length).toBe(c.tris.length * 4);
    const out = new Float32Array(f.count * 3);
    f.spread(c.rest, out, 3);
    for (let i = 0; i < f.count; i++) expect(out[i * 3 + 1]).toBeCloseTo(7, 4);
  });
});

describe('模擬', () => {
  it('掉到地板上會停、不會穿過去，也不會越拉越長', () => {
    const c = sheet(40, 40, 3, 12);
    const s = new Solver([{ cloth: c, fabric: FABRICS.cotton }], { step: 3 });
    for (let i = 0; i < 90; i++) s.advance();
    let low = Infinity;
    for (let i = 0; i < s.n; i++) low = Math.min(low, s.x[i * 3 + 1]!);
    expect(low).toBeGreaterThanOrEqual(0);
    expect(low).toBeLessThan(2);
    expect(s.speed).toBeLessThan(4);
    for (let e = 0; e < s.edges.length; e += 2) {
      const [a, b] = [spot(s, s.edges[e]!), spot(s, s.edges[e + 1]!)];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(
        s.length[e / 2]! * 1.15,
      );
    }
  });
  it('蓋在球和箱子上：沒有掉進去', () => {
    const pose = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1]);
    const lathe = latheOf(new SphereGeometry(16, 32, 24).translate(0, 24, 0));
    const c = sheet(60, 60, 3, 44);
    const round = new Solver([{ cloth: c, fabric: FABRICS.silk }], {
      step: 3,
      bones: 1,
      movers: [{ shape: lathe, bone: 0 }],
    });
    const block = blockOf(new BoxGeometry(24, 40, 24).translate(0, 20, 0));
    const square = new Solver([{ cloth: c, fabric: FABRICS.wool }], { step: 3, blocks: [block] });
    round.setPose(pose);
    for (let i = 0; i < 100; i++) {
      round.advance();
      square.advance();
    }
    for (let i = 0; i < c.rest.length / 3; i++) {
      const [x, y, z] = spot(round, i);
      expect(Math.hypot(x, y - 24, z)).toBeGreaterThan(15.4);
      const p = spot(square, i);
      if (p[1] < 39) expect(Math.max(Math.abs(p[0]), Math.abs(p[2]))).toBeGreaterThan(11.4);
    }
    /* 中間被撐住，旁邊垂下來 */
    const height = (s: Solver) => Array.from({ length: s.n }, (_, i) => spot(s, i)[1]);
    expect(Math.max(...height(round))).toBeGreaterThan(39);
    expect(Math.min(...height(round))).toBeLessThan(28);
  });
  it('釘住的不動；拉得過去，放開就掉下來', () => {
    const c = sheet(30, 30, 3, 50);
    const [a, b] = [c.sides[0]!.high![0]!, c.sides[0]!.high!.at(-1)!];
    const pin = (i: number) => ({
      i,
      bone: -1,
      at: [c.rest[i * 3]!, c.rest[i * 3 + 1]!, c.rest[i * 3 + 2]!] as const,
      hold: 1,
    });
    const s = new Solver([{ cloth: c, fabric: FABRICS.cotton, pins: [pin(a), pin(b)] }], {
      step: 3,
    });
    for (let i = 0; i < 60; i++) s.advance();
    expect(spot(s, a)[1]).toBeCloseTo(50, 0);
    const corner = c.sides[0]!.low![0]!;
    expect(spot(s, corner)[1]).toBeLessThan(30);
    s.grab('手', corner);
    s.drag('手', [-15, 48, 26]);
    for (let i = 0; i < 60; i++) s.advance();
    expect(s.held()).toHaveLength(1);
    expect(spot(s, corner)[1]).toBeGreaterThan(42);
    s.release();
    for (let i = 0; i < 60; i++) s.advance();
    expect(s.held()).toHaveLength(0);
    expect(spot(s, corner)[1]).toBeLessThan(35);
  });
  it('風把布吹向下風處', () => {
    const c = sheet(30, 30, 3, 50);
    const pins = c.sides[0]!.high!.map((i) => ({
      i,
      bone: -1,
      at: [c.rest[i * 3]!, c.rest[i * 3 + 1]!, c.rest[i * 3 + 2]!] as const,
      hold: 1,
    }));
    const z = (wind: number) => {
      const s = new Solver([{ cloth: c, fabric: FABRICS.chiffon, pins }], { step: 3 });
      s.wind = { x: 0, y: 0, z: wind, gust: 0 };
      let sum = 0;
      for (let i = 0; i < 120; i++) {
        s.advance();
        if (i >= 60) sum += spot(s, c.sides[0]!.low![5]!)[2];
      }
      return sum / 60;
    };
    expect(z(300)).toBeGreaterThan(z(-300) + 10);
  });
  it('外面那層陷在裡面：剛穿上的時候會推出來', () => {
    const [inner, outer] = [sheet(30, 30, 3, 20), sheet(30, 30, 3, 18)];
    const s = new Solver(
      [
        { cloth: inner, fabric: FABRICS.cotton, layer: 0 },
        { cloth: outer, fabric: FABRICS.cotton, layer: 2 },
      ],
      { step: 3, floor: null },
    );
    s.gravity = 0;
    s.sorting = true;
    for (let i = 0; i < 30; i++) s.advance();
    const n = inner.rest.length / 3;
    const mid = Math.floor(n * 0.7);
    expect(spot(s, n + mid)[1]).toBeGreaterThan(spot(s, mid)[1]);
  });
});
