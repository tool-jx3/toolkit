import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Ragdoll } from '@/tools/figure-viewer/ragdoll';
import { type Pose, placesOf, worldPose } from '@/tools/figure-viewer/rig';
import { humanPose, STANDARD_REST } from '@/tools/motion-capture/humanoid';
import { momentAt } from '@/tools/motion-capture/motion';
import { sampleClip } from '@/tools/motion-capture/samples';

const idle = (): Pose =>
  worldPose(humanPose(momentAt(sampleClip('idle'), 0, true), STANDARD_REST), STANDARD_REST);
const run = (muscle: number, seconds: number, before: (d: Ragdoll) => void = () => undefined) => {
  const d = new Ragdoll(STANDARD_REST);
  d.muscle = muscle;
  d.start(idle());
  before(d);
  for (let i = 0; i < seconds * 60; i++) d.step(1 / 60);
  return d;
};
const at = (d: Ragdoll) => placesOf({ rest: STANDARD_REST }, d.pose());

describe('F09：肌力', () => {
  it('100：站得住，和原本的姿勢差不到 3 公分', () => {
    const now = at(run(1, 3));
    const want = placesOf({ rest: STANDARD_REST }, idle());
    for (const b of ['head', 'hips', 'leftHand', 'rightHand', 'leftFoot', 'rightFoot'])
      expect(now.get(b)!.distanceTo(want.get(b)!), b).toBeLessThan(0.03);
  });
  it('0：倒在地上，停得下來，沒有掉到地板底下', () => {
    const d = run(0, 6);
    const now = at(d);
    expect(now.get('head')!.y).toBeLessThan(0.45);
    expect(now.get('hips')!.y).toBeLessThan(0.3);
    for (const [b, p] of now) expect(p.y, b).toBeGreaterThan(-0.06);
    const before = now.get('head')!.clone();
    for (let i = 0; i < 60; i++) d.step(1 / 60);
    expect(at(d).get('head')!.distanceTo(before)).toBeLessThan(0.02);
  });
  it('中間：越小越低', () => {
    const y = [0.8, 0.5, 0.2].map((m) => at(run(m, 4)).get('head')!.y);
    expect(y[0]).toBeGreaterThan(y[1]!);
    expect(y[1]).toBeGreaterThan(y[2]!);
  });
  it('倒下來手肘、膝蓋不會反折', () => {
    const d = run(0, 4, (x) => x.push(new Vector3(0, 0, 3)));
    const { world } = d.pose();
    for (const s of ['left', 'right']) {
      const knee = world
        .get(`${s}UpperLeg`)!
        .clone()
        .invert()
        .multiply(world.get(`${s}LowerLeg`)!);
      const shin = new Vector3(0, -1, 0).applyQuaternion(knee);
      expect(shin.z, `${s} 膝蓋`).toBeLessThan(0.15);
      const elbow = world
        .get(`${s}UpperArm`)!
        .clone()
        .invert()
        .multiply(world.get(`${s}LowerArm`)!);
      const fore = new Vector3(s === 'left' ? 1 : -1, 0, 0).applyQuaternion(elbow);
      expect(fore.z, `${s} 手肘`).toBeGreaterThan(-0.2);
    }
  });
  it('推一下：晃過去，力氣大的會站回來', () => {
    const d = run(0.95, 0, (x) => x.push(new Vector3(2, 0, 0)));
    let far = 0;
    for (let i = 0; i < 240; i++) {
      d.step(1 / 60);
      far = Math.max(far, at(d).get('head')!.x);
    }
    expect(far).toBeGreaterThan(0.04);
    expect(Math.abs(at(d).get('head')!.x)).toBeLessThan(0.05);
  });
  it('抓得到手，拉著走', () => {
    const d = run(0.3, 0.1);
    const hand = at(d).get('leftHand')!;
    const g = d.hit(new Vector3(hand.x, hand.y - 0.03, 5), new Vector3(0, 0, -1));
    expect(g).not.toBeNull();
    g!.to = new Vector3(0.6, 1.5, 0.3);
    d.grab = g;
    const was = hand.distanceTo(g!.to);
    for (let i = 0; i < 90; i++) d.step(1 / 60);
    expect(at(d).get('leftHand')!.distanceTo(g!.to)).toBeLessThan(was * 0.6);
  });
  it('一秒算完的時間夠快', () => {
    const t = performance.now();
    run(0, 1);
    expect(performance.now() - t).toBeLessThan(900);
  });
});
