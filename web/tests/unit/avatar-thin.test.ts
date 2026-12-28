/** 立體捏角色：少面數版本。 */
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { beforeAll, describe, expect, it } from 'vitest';
import { type Mesh, thinWith, ZOOM } from '@/tools/avatar-studio/thin';

beforeAll(() => MeshoptSimplifier.ready);

/** 一根直的管子（公尺）：半徑 5 公分、長 60 公分，中間是關節 */
function tube(more: Partial<Mesh> = {}): Mesh {
  const [rings, sides] = [60, 32];
  const n = (rings + 1) * sides;
  const position = new Float32Array(n * 3);
  const normal = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const bones = new Uint16Array(n * 4);
  const weights = new Float32Array(n * 4);
  const pull = new Float32Array(n * 3);
  const index: number[] = [];
  for (let r = 0; r <= rings; r++)
    for (let s = 0; s < sides; s++) {
      const i = r * sides + s;
      const a = (s / sides) * Math.PI * 2;
      const y = (r / rings) * 0.6;
      position.set([Math.cos(a) * 0.05, y, Math.sin(a) * 0.05], i * 3);
      normal.set([Math.cos(a), 0, Math.sin(a)], i * 3);
      uv.set([s / sides, r / rings], i * 2);
      const w = Math.min(1, Math.max(0, (y - 0.25) / 0.1));
      bones.set([0, 1, 0, 0], i * 4);
      weights.set([1 - w, w, 0, 0], i * 4);
      pull.set([0, w * 0.3, 0], i * 3);
      if (r < rings) {
        const [b, c, d] = [r * sides + ((s + 1) % sides), i + sides, 0];
        const e = (r + 1) * sides + ((s + 1) % sides) + d;
        index.push(i, c, b, b, c, e);
      }
    }
  return { index: Uint32Array.from(index), position, normal, uv, bones, weights, pull, ...more };
}
const faces = (list: readonly (Mesh | null)[]) =>
  list.reduce((s, m) => s + (m?.index.length ?? 0) / 3, 0);

describe('少面數', () => {
  it('照原本、本來就夠少的不動', () => {
    const m = tube();
    expect(thinWith(MeshoptSimplifier, [m], 0)[0]).toBe(m);
    expect(thinWith(MeshoptSimplifier, [m], 100_000)[0]).toBe(m);
  });
  it('在要的數量以內；點、貼圖位置、骨頭、表情一起留，編號都對', () => {
    const shifts = [new Float32Array(tube().position.length).fill(0.01)];
    const made = thinWith(MeshoptSimplifier, [tube(), tube({ shifts, zoom: ZOOM.Face })], 2000);
    expect(faces(made)).toBeLessThanOrEqual(2000);
    expect(faces(made)).toBeGreaterThan(300);
    for (const m of made as Mesh[]) {
      const n = m.position.length / 3;
      expect(Math.max(...m.index)).toBe(n - 1);
      expect([m.normal.length, m.uv?.length, m.bones?.length, m.weights?.length]).toEqual([
        n * 3,
        n * 2,
        n * 4,
        n * 4,
      ]);
      for (let i = 0; i < n; i++)
        expect(
          Math.hypot(m.position[i * 3] as number, m.position[i * 3 + 2] as number),
        ).toBeCloseTo(0.05, 5);
    }
    expect((made[1] as Mesh).shifts?.[0]?.length).toBe((made[1] as Mesh).position.length);
    /* 放大來看的那一塊留得比較多 */
    expect((made[1] as Mesh).index.length).toBeGreaterThan((made[0] as Mesh).index.length);
  });
  it('關節附近留著點，彎的時候才不會折成一片', () => {
    const [m] = thinWith(MeshoptSimplifier, [tube()], 400) as [Mesh];
    const near = Array.from(m.position).filter((y, i) => i % 3 === 1 && y > 0.22 && y < 0.38);
    expect(near.length).toBeGreaterThanOrEqual(8);
  });
});
