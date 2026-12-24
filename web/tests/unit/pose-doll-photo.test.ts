/** 人物姿勢參考：從照片做姿勢（規格 3.10）——把姿勢庫的人偶「拍」成關節點，再還原回來。 */
import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { type Figure, plainFigure } from '@/core/doll/doc';
import { stageSpheres, standing } from '@/core/doll/figures';
import { HANDS } from '@/core/doll/hands';
import { castEntry, POSES } from '@/core/doll/library';
import { skeletonOf } from '@/core/doll/openpose';
import {
  cameraAxes,
  distinct,
  facingYaw,
  fingersFrom,
  firm,
  guessPitch,
  type Person,
  poseFromPerson,
  type Spot,
} from '@/core/doll/photo';
import { matchCamera, photoRect } from '@/core/doll/photoView';
import { type Joint, type Side, STANDARD } from '@/core/doll/skeleton';
import { eyeOf, fitLook, type Look } from '@/core/doll/stage';

/** 人偶 → 照片：33 個關節點與手的 21 點 */
function shoot(f: Figure, look: Look, aspect: number): Person {
  const [r, u, b] = cameraAxes(look.yaw, look.pitch);
  const eye = eyeOf(look);
  const t = Math.tan((look.fov * Math.PI) / 360);
  const { place, matrix } = standing(f);
  const at = (j: Joint, v: [number, number, number] = [0, 0, 0]) =>
    new Vector3(...v).applyQuaternion(place[j].q).add(place[j].p).applyMatrix4(matrix);
  const s = skeletonOf(f, eye, true);
  const k = (i: number) => s.body[i]!;
  const both = (fn: (s: Side) => Vector3) => [fn('L'), fn('R')];
  const face = [k(0), k(15), k(15), k(15), k(14), k(14), k(14), k(17), k(16), k(0), k(0)];
  const points = [
    ...face,
    ...both((v) => at(`arm${v}`)),
    ...both((v) => at(`fore${v}`)),
    ...both((v) => at(`hand${v}`)),
    ...both((v) => s.hands[v][17]!),
    ...both((v) => s.hands[v][5]!),
    ...both((v) => s.hands[v][2]!),
    ...both((v) => at(`thigh${v}`)),
    ...both((v) => at(`shin${v}`)),
    ...both((v) => at(`foot${v}`)),
    ...both((v) => at(`foot${v}`, [0, -5.6, -5])),
    ...both((v) => at(`foot${v}`, [0, -5.6, 15])),
  ];
  const middle = at('hips');
  const world = (p: Vector3): Spot => {
    const d = p.clone().sub(middle).divideScalar(100);
    return { x: d.dot(r), y: -d.dot(u), z: -d.dot(b), v: 1 };
  };
  const image = (p: Vector3): Spot => {
    const d = p.clone().sub(eye);
    const far = -d.dot(b) * t;
    return { x: 0.5 + d.dot(r) / far / aspect / 2, y: 0.5 - d.dot(u) / far / 2, z: 0, v: 1 };
  };
  return {
    image: points.map(image),
    world: points.map(world),
    hands: { L: s.hands.L.map(world), R: s.hands.R.map(world) },
  };
}
const solo = POSES.filter((p) => p.actors.length === 1);
const figureOfPose = (i: number): Figure => ({
  ...castEntry(solo[i]!, [plainFigure('f1')])[0]!,
  x: 0,
  z: 0,
  turn: 0,
});
const LINKS: [Joint, Joint][] = (['L', 'R'] as const).flatMap((s): [Joint, Joint][] => [
  [`arm${s}`, `fore${s}`],
  [`fore${s}`, `hand${s}`],
  [`thigh${s}`, `shin${s}`],
  [`shin${s}`, `foot${s}`],
]);
/** 每一節在鏡頭裡的方向 */
const dirs = (f: Figure) => {
  const { place } = standing(f);
  const turn = new Vector3(0, 1, 0);
  return LINKS.map(([x, y]) =>
    place[y].p
      .clone()
      .sub(place[x].p)
      .normalize()
      .applyAxisAngle(turn, (f.turn * Math.PI) / 180),
  );
};
/** 每一節差幾度 */
function gaps(a: Figure, b: Figure): number[] {
  const u = dirs(a);
  const v = dirs(b);
  return u.map((d, i) => (d.angleTo(v[i]!) * 180) / Math.PI);
}

/** 每一節所在的手肘或膝蓋彎幾度 */
const bends = (f: Figure): number[] => {
  const d = dirs(f);
  return d.map((_, i) => (d[i - (i % 2)]!.angleTo(d[i - (i % 2) + 1]!) * 180) / Math.PI);
};

describe('從照片做姿勢', () => {
  it('姿勢庫每一個姿勢拍成照片再還原，手腳的方向幾乎一樣', () => {
    const off: { id: string; gap: number; bend: number }[] = [];
    solo.forEach((e, i) => {
      const f = figureOfPose(i);
      const dots = stageSpheres(f);
      const look = fitLook(dots, { yaw: 30, pitch: 12, fov: 30 }, 1);
      const person = shoot(f, look, 1);
      const p = poseFromPerson(person, { pitch: 12, body: STANDARD });
      /* 還原的人面向前面，鏡頭繞過去：轉回一樣的方向再比 */
      const back = { ...f, joints: p.joints, hands: p.hands, turn: look.yaw - p.yaw };
      const bend = bends(f);
      gaps(f, back).forEach((gap, k) => {
        if (gap > 4) off.push({ id: e.id, gap, bend: bend[k]! });
      });
    });
    expect(off.filter((v) => v.gap > 12)).toEqual([]);
    /* 幾乎伸直的手肘、膝蓋看不出朝哪邊，用預設的方向，只有這些可以差多一點 */
    expect(off.filter((v) => v.bend > 25)).toEqual([]);
  });
  it('鏡頭在哪一邊拍都認得出這個人面向哪裡', () => {
    const f = figureOfPose(0);
    for (const yaw of [-150, -60, 0, 45, 120]) {
      const look = fitLook(stageSpheres(f), { yaw, pitch: 5, fov: 30 }, 1);
      const now = facingYaw(shoot(f, look, 1).world, 5);
      const off = ((now - yaw + 540) % 360) - 180;
      expect(Math.abs(off)).toBeLessThan(12);
    }
  });
  it('人偶疊回照片上：鏡頭的遠近、透視與旁邊的人站的位置都還原', () => {
    const a = figureOfPose(0);
    const b = { ...figureOfPose(3), id: 'f2', x: 90, z: -60, turn: 40 };
    const look = fitLook([a, b].flatMap(stageSpheres), { yaw: 20, pitch: 10, fov: 36 }, 1.5);
    const people = [a, b].map((f) => shoot(f, look, 1.5));
    const poses = people.map((p) => poseFromPerson(p, { pitch: 10, body: STANDARD }));
    const yaw = poses[0]!.yaw;
    const figures = poses.map((p, i) => ({
      ...plainFigure(`f${i}`),
      joints: p.joints,
      hands: p.hands,
      turn: yaw - p.yaw,
    }));
    const rect = photoRect(people, 1.5, 1);
    const m = matchCamera(figures, people, rect, 1, { yaw, pitch: 10 })!;
    expect(m.miss).toBeLessThan(0.012);
    const far = Math.hypot(m.places[1]!.x, m.places[1]!.z);
    expect(Math.abs(far - Math.hypot(90, 60))).toBeLessThan(20);
  });
  it('照片放在畫面裡：整張看得到；人很小就放大到人的附近，不露出邊', () => {
    const person = (x: number, y: number, tall: number): Person => ({
      image: Array.from({ length: 33 }, (_, i) => ({
        x: x + (i % 2) * tall * 0.2,
        y: y + (i / 32) * tall,
        z: 0,
        v: 1,
      })),
      world: [],
      hands: { L: null, R: null },
    });
    const whole = photoRect([person(0.4, 0.05, 0.7)], 1.5, 4 / 3);
    expect(whole.w).toBeCloseTo(1);
    expect(whole.h).toBeCloseTo(8 / 9);
    expect(whole.y).toBeCloseTo(1 / 18);
    const small = photoRect([person(0.1, 0.4, 0.2)], 1, 1);
    expect(small.w).toBeGreaterThan(2);
    expect(small.x).toBeLessThanOrEqual(0);
    expect(small.x + small.w).toBeGreaterThanOrEqual(1);
  });
  it('左右、上下照照片，遠近照模型', () => {
    const image = [0, 1, 2, 3].map((i) => ({ x: i * 0.1, y: (i % 2) * 0.2, z: 9, v: 1 }));
    const world = [0, 1, 2, 3].map((i) => ({ x: i * 0.1, y: (i % 2) * 0.1, z: i, v: 0 }));
    const out = firm(image, world, 100, 50);
    expect(out.map((s) => s.z)).toEqual([0, 1, 2, 3]);
    expect(out[1]!.x / out[1]!.y).toBeCloseTo(1);
    expect(out[0]!.v).toBe(1);
  });
  it('同一個人只留一次，站在旁邊的人留著', () => {
    const a = figureOfPose(0);
    const look = fitLook(stageSpheres(a), { yaw: 0, pitch: 0, fov: 30 }, 1);
    const one = shoot(a, look, 1);
    const near = { ...one, image: one.image.map((s) => ({ ...s, x: s.x + 0.01, v: 0.8 })) };
    const beside = { ...one, image: one.image.map((s) => ({ ...s, x: s.x + 0.4 })) };
    const out = distinct([near, one, beside]);
    expect(out).toHaveLength(2);
    expect(out).toContain(one);
    expect(out).toContain(beside);
  });
  it('從高處拍的站姿看得出往下看多少；坐著的當成平平地拍', () => {
    const tilt = (id: string, pitch: number) => {
      const f = figureOfPose(solo.findIndex((p) => p.id === id));
      return guessPitch(shoot(f, fitLook(stageSpheres(f), { yaw: 10, pitch, fov: 30 }, 1), 1));
    };
    expect(Math.abs(tilt('natural', 25) - 25)).toBeLessThan(6);
    expect(Math.abs(tilt('natural', 0))).toBeLessThan(6);
    const sit = solo.find((p) => p.cat === 'sit')!.id;
    expect(tilt(sit, 25)).toBe(0);
  });
  it('只拍到上半身：腳站直，不亂猜', () => {
    const f = figureOfPose(0);
    const person = shoot(f, fitLook(stageSpheres(f), { yaw: 0, pitch: 0, fov: 30 }, 1), 1);
    for (let i = 23; i < 33; i++) person.image[i] = { ...person.image[i]!, y: 1.4, v: 0.02 };
    const p = poseFromPerson(person, { pitch: 0, body: STANDARD });
    expect(p.guessed.legs).toBe(true);
    expect(p.joints.shinL).toEqual([0, 0, 0]);
    const { place } = standing({ ...f, joints: p.joints });
    const leg = place.footL.p.clone().sub(place.thighL.p).normalize();
    expect(leg.y).toBeLessThan(-0.99);
  });
  it('手指：每一種手勢都認得回來', () => {
    for (const side of ['L', 'R'] as const)
      for (const shape of ['open', 'fist', 'point', 'peace', 'thumb'] as const) {
        const f = { ...plainFigure('f'), hands: { L: HANDS[shape], R: HANDS[shape] } };
        const { place, matrix } = standing(f);
        const back = matrix
          .clone()
          .invert()
          .premultiply(new Matrix4().makeTranslation(place[`hand${side}`].p.clone().negate()))
          .premultiply(
            new Matrix4().makeRotationFromQuaternion(place[`hand${side}`].q.clone().invert()),
          );
        const points = skeletonOf(f, new Vector3(), true).hands[side].map((p) =>
          p.clone().applyMatrix4(back),
        );
        const got = fingersFrom(points, side);
        for (const k of ['thumb', 'index', 'middle', 'ring', 'pinky'] as const)
          expect(Math.abs(got[k] - HANDS[shape][k]), `${shape} ${side} ${k}`).toBeLessThan(12);
      }
  });
});
