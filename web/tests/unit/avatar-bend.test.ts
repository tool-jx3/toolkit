/** 立體捏角色：彎關節時補形狀的算法。 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { bendAmounts, bentMatrix, drapeOf, FULL, lapOf } from '@/tools/avatar-studio/bend';
import { B } from '@/tools/avatar-studio/rig';

const X = new Vector3(1, 0, 0);
/** 繞著（0, 10, 0）這個關節彎幾度，再整個人放大、轉身、移動 */
const joint = (deg: number, whole = new Matrix4()) =>
  whole
    .clone()
    .multiply(new Matrix4().makeTranslation(0, 10, 0))
    .multiply(new Matrix4().makeRotationAxis(X, (deg * Math.PI) / 180))
    .multiply(new Matrix4().makeTranslation(0, -10, 0));
const run = (a: Matrix4, b: Matrix4, w: number, bend: number, p: Vector3) => {
  const e = new Float64Array(16);
  bentMatrix(
    [
      [a.elements, 1 - w],
      [b.elements, w],
    ],
    bend,
    e,
  );
  return p.clone().applyMatrix4(new Matrix4().fromArray(e));
};
const whole = new Matrix4().compose(
  new Vector3(30, 5, -8),
  new Quaternion().setFromAxisAngle(new Vector3(0.2, 0.9, 0.1).normalize(), 3.1),
  new Vector3(0.9, 0.9, 0.9),
);

describe('彎關節', () => {
  it('關節中間的點離關節一樣遠，不會往裡縮', () => {
    for (const deg of [45, 90, 140])
      for (const m of [new Matrix4(), whole]) {
        const o = new Vector3(0, 10, 0).applyMatrix4(m);
        const p = new Vector3(1, 10, 4);
        const want = Math.hypot(1, 4) * m.getMaxScaleOnAxis();
        const plain = run(m, joint(deg, m), 0.5, 0, p).distanceTo(o);
        const bent = run(m, joint(deg, m), 0.5, 1, p).distanceTo(o);
        expect(bent).toBeCloseTo(want, 5);
        expect(plain).toBeLessThan(want);
      }
  });
  it('沒有彎、只跟一根骨頭的點和原本一樣', () => {
    const p = new Vector3(2, 9, 3);
    expect(run(whole, whole, 0.4, 1, p).distanceTo(p.clone().applyMatrix4(whole))).toBeLessThan(
      1e-9,
    );
    const alone = run(whole, joint(80, whole), 0, 1, p);
    expect(alone.distanceTo(p.clone().applyMatrix4(whole))).toBeLessThan(1e-9);
  });
  it('補多少：手肘補滿，大腿根少一點，肩膀只補上面', () => {
    const skin = {
      bones: Uint8Array.of(
        ...[B.armL, B.foreL, 0, 0],
        ...[B.hips, B.thighL, 0, 0],
        ...[B.chest, B.armL, 0, 0],
        ...[B.chest, B.armL, 0, 0],
        ...[B.head, 0, 0, 0],
      ),
      weights: Float32Array.of(
        ...[0.5, 0.5, 0, 0],
        ...[0.5, 0.5, 0, 0],
        ...[0.5, 0.5, 0, 0],
        ...[0.5, 0.5, 0, 0],
        ...[1, 0, 0, 0],
      ),
    };
    const normal = Float32Array.of(0, 1, 0, 0, 0, -1, 0, 1, 0, 0, -1, 0, 0, 1, 0);
    const [elbow, hip, top, pit, head] = bendAmounts(skin, normal) as unknown as number[];
    expect(elbow).toBeCloseTo(FULL);
    expect(hip).toBeGreaterThan(0.1);
    expect(hip).toBeLessThan(0.6);
    expect(top).toBeGreaterThan(0.5);
    expect(pit).toBe(0);
    expect(head).toBe(0);
  });
});

describe('裙子往大腿貼', () => {
  const still = () => Array.from({ length: 40 }, () => new Matrix4());
  it('站著不動；只有抬起來的那隻腿的布會貼，左右之間慢慢接', () => {
    expect(lapOf(still())(8)).toBe(0);
    const m = still();
    m[B.thighL] = new Matrix4().makeRotationAxis(X, (-120 * Math.PI) / 180);
    const lap = lapOf(m);
    expect(lap(8)).toBeCloseTo(1);
    expect(lap(-8)).toBe(0);
    expect(lap(0)).toBeCloseTo(0.5);
  });
  it('只動大腿前面、離大腿太遠的布', () => {
    const at = Float32Array.of(5, 60, 20, 5, 60, 8, 5, 60, -20, 5, 90, 20, 5, 30, 20);
    const [far, close, back, waist, shin] = drapeOf(at, () => 8, 85, 40) as unknown as number[];
    expect(far).toBeCloseTo(8.84);
    expect(shin).toBe(0);
    expect(close).toBe(0);
    expect(back).toBe(0);
    expect(waist).toBe(0);
  });
});
