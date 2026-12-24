import { describe, expect, it } from 'vitest';
import {
  ball,
  box,
  drum,
  egg,
  HERE,
  meshSolids,
  moved,
  openEdges,
  place,
  plate,
  ring,
  type Shape,
  type Solid,
  shell,
  spin,
  stick,
  stlOf,
  toLocal,
  toWorld,
  tube,
} from '@/core/sdf';

const solid = (s: Shape, over: Partial<Solid> = {}): Solid => ({
  ...s,
  tone: 0,
  group: 0,
  k: 0,
  ...over,
});

describe('立體形狀融成網格', () => {
  it('球的體積、範圍、法線', () => {
    const { mesh, stats } = meshSolids([solid(ball([1, 2, 3], 5))], { cell: 0.4 });
    expect(stats.volume).toBeCloseTo((4 / 3) * Math.PI * 125, -0.5);
    expect(stats.pieces).toBe(1);
    expect(stats.high[1]).toBeCloseTo(7, 1);
    expect(openEdges(mesh)).toBe(0);
    for (let i = 0; i < 40; i++) {
      const p = mesh.position.subarray(i * 3, i * 3 + 3);
      const n = mesh.normal.subarray(i * 3, i * 3 + 3);
      expect(((p[0]! - 1) * n[0]! + (p[1]! - 2) * n[1]! + (p[2]! - 3) * n[2]!) / 5).toBeCloseTo(
        1,
        1,
      );
    }
  });
  it('每一種形狀都封閉；體積都是正的（面朝外）', () => {
    const shapes: Shape[] = [
      egg([0, 0, 0], [3, 5, 2]),
      stick([0, 0, 0], [6, 4, 2], 2, 0.6),
      box([0, 0, 0], [4, 2, 3], 0.5),
      drum([0, 0, 0], 4, 6, 5),
      drum([0, 0, 0], 4, 6, 6, { sides: 6 }),
      ring([0, 0, 0], 5, 1),
      plate(
        [
          [0, 0],
          [6, 0],
          [3, 8],
        ],
        1,
        { edge: 1.5 },
      ),
      tube(
        [
          [0, 3, 3, -3],
          [5, 5, 4, -3],
          [9, 2, 2, -2],
        ],
        { wave: (a) => Math.sin(a * 8) * 0.3 },
      ),
      moved(shell(ball([0, 0, 0], 4), 0.8), [3, 0, 0], spin(20, 30, 40)),
    ];
    for (const s of shapes) {
      const { mesh, stats } = meshSolids([solid(s)], { cell: 0.3 });
      expect(openEdges(mesh)).toBe(0);
      expect(stats.volume).toBeGreaterThan(1);
      expect(stats.pieces).toBe(1);
    }
  });
  it('裡面的空洞填起來、分開的兩塊會數出來、挖洞、只上色', () => {
    const at = (list: Solid[]) => meshSolids(list, { cell: 0.3 });
    expect(at([solid(shell(ball([0, 0, 0], 4), 1))]).stats.volume).toBeCloseTo(268, -1);
    expect(at([solid(ball([0, 0, 0], 2)), solid(ball([6, 0, 0], 2))]).stats.pieces).toBe(2);
    const holed = at([
      solid(drum([0, 0, 0], 3, 8)),
      solid(drum([0, -1, 0], 2, 3), { mode: 'bore' }),
    ]);
    expect(holed.stats.volume).toBeCloseTo(Math.PI * (64 * 3 - 9 * 2), -1);
    expect(openEdges(holed.mesh)).toBe(0);
    const painted = at([
      solid(ball([0, 0, 0], 4)),
      solid(ball([0, 4, 0], 2), { mode: 'paint', tone: 3 }),
    ]);
    expect(painted.stats.volume).toBeCloseTo(268, -1);
    expect(new Set(painted.mesh.tone)).toEqual(new Set([0, 3]));
  });
  it('細又交錯的形狀也封閉', () => {
    let seed = 7;
    const r = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647 - 0.5;
    };
    const list = Array.from({ length: 60 }, (_, i) =>
      solid(stick([r() * 12, r() * 12, r() * 12], [r() * 12, r() * 12, r() * 12], 0.35), {
        group: i % 7,
        k: 0.4,
      }),
    );
    expect(openEdges(meshSolids(list, { cell: 0.3 }).mesh)).toBe(0);
  });
  it('座標來回；STL 的三角形數與底', () => {
    const f = { p: [1, 2, 3] as const, q: spin(30, 50, 70), s: 2 };
    const back = toLocal(f, toWorld(f, [4, -5, 6]));
    [4, -5, 6].forEach((v, i) => {
      expect(back[i]).toBeCloseTo(v);
    });
    expect(place(HERE, ball([1, 0, 0], 1)).f(3, 0, 0)).toBeCloseTo(1);
    const { mesh } = meshSolids([solid(box([0, 0, 0], [2, 3, 4]))], { cell: 0.5 });
    const v = new DataView(stlOf(mesh, 'x').buffer);
    expect(v.getUint32(80, true)).toBe(mesh.index.length / 3);
    let low = 9;
    for (let t = 0; t < mesh.index.length / 3; t++)
      for (let k = 0; k < 3; k++)
        low = Math.min(low, v.getFloat32(84 + t * 50 + 12 + k * 12 + 8, true));
    expect(low).toBeCloseTo(0);
  });
});
