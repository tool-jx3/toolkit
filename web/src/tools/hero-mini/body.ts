/** 身體：軀幹、手腳、手、腳。尺寸照骨架的身材，單位公分。 */
import { HANDS } from '@/core/doll/hands';
import { fingerBones, SIDES, type Side, signOf } from '@/core/doll/skeleton';
import {
  ball,
  box,
  egg,
  grown,
  type Hoop,
  type P3,
  type Shape,
  stick,
  tube,
  union,
} from '@/core/sdf';
import type { Kit, Tone } from './kit';
import type { Rig } from './rig';

export type Form = 'm' | 'f';

const deep = (k: number) => 0.35 + 0.65 * k;
/** 每一節軀幹的橫切面；by：往外多少（衣服） */
export function pelvis(r: Rig, by = 0): Shape {
  const k = r.body.hip / 100;
  const d = deep(k);
  const h = (y: number, w: number, f: number, b: number): Hoop => [
    y,
    w * k + by,
    f * d + by,
    b * d - by,
  ];
  return tube(
    [
      h(-13, 5, 4.6, -5),
      h(-9, 10.5, 7.6, -8.8),
      h(-4, 15.6, 9.2, -11),
      h(1, 16.4, 9.4, -10.6),
      h(5, 15, 9, -9),
      h(9.5, 12.8, 8.2, -7.4),
    ],
    { end: 2.5 },
  );
}
export function belly(r: Rig, by = 0): Shape {
  const k = r.body.waist / 100;
  const d = deep(k);
  const h = (y: number, w: number, f: number, b: number): Hoop => [
    y,
    w * k + by,
    f * d + by,
    b * d - by,
  ];
  return tube(
    [
      h(-5, 12.4, 8, -7.4),
      h(1, 12.2, 8.6, -7.4),
      h(6, 12, 8.7, -7.3),
      h(11, 12.6, 8.8, -7.9),
      h(17, 12.4, 8.4, -7.8),
    ],
    { end: 2 },
  );
}
export function torso(r: Rig, by = 0): Shape {
  const c = r.body.chest / 100;
  const top = 0.45 * c + 0.55 * (r.body.shoulder / 100);
  const d = deep(c);
  return tube(
    [
      [-4, 11.8 * c + by, 7.6 * d + by, -7.6 * d - by],
      [3, 13.9 * c + by, 9.6 * d + by, -9 * d - by],
      [10, 15.6 * c + by, 11 * d + by, -10 * d - by],
      [17, 16.8 * c + by, 11 * d + by, -10.6 * d - by],
      [22.5, 16.8 * top + by, 9.4 * d + by, -10 * d - by],
      [27, 13.6 * top + by, 7 * d + by, -8.8 * d - by],
      [30, 8.4 * top + by, 5 + by, -7.4 - by],
      [33, 6 * top + by, 4 + by, -6.2 - by],
    ],
    { end: 1.5 },
  );
}
/** 女性的胸型（穿著衣服的樣子） */
export const bust = (r: Rig, by = 0): Shape => {
  const c = r.body.chest / 100;
  return union(
    [1, -1].map((s) => egg([6.6 * s * c, 14.6, 8 * deep(c)], [6.6 + by, 6.4 + by, 5.6 + by])),
    2,
  );
};
const thick = (r: Rig) => r.body.limb / 100;

export const upperArm = (r: Rig, side: Side, by = 0): Shape => {
  const t = thick(r);
  const L = r.m.upper;
  const s = signOf(side);
  return union(
    [
      stick([0, 0, 0], [0, -L, 0], 4.9 * t + by, 3.7 * t + by),
      egg([0.4 * s, -0.42 * L, 0.6], [4.5 * t + by, 0.3 * L + by, 4.9 * t + by]),
      egg([0.8 * s, -2, 0], [5.4 * t + by, 6.4 * t + by, 5.6 * t + by]),
    ],
    2,
  );
};
export const foreArm = (r: Rig, by = 0): Shape => {
  const t = thick(r);
  const L = r.m.fore;
  return union(
    [
      stick([0, 0, 0], [0, -L * 0.98, 0], 3.7 * t + by, 2.8 * t + by),
      egg([0, -0.3 * L, 0.2], [4.3 * t + by, 0.27 * L + by, 4.4 * t + by]),
    ],
    2,
  );
};
export const thighOf = (r: Rig, side: Side, by = 0): Shape => {
  const t = thick(r);
  const L = r.m.thigh;
  const s = signOf(side);
  return union(
    [
      stick([0.3 * s, 0.5, 0], [0, -L, 0.4], 8.4 * t + by, 5.4 * t + by),
      egg([0.4 * s, -0.36 * L, 1], [7.8 * t + by, 0.36 * L + by, 8.4 * t + by]),
    ],
    2,
  );
};
export const shinOf = (r: Rig, by = 0): Shape => {
  const t = thick(r);
  const L = r.m.shin;
  return union(
    [
      stick([0, 0, 0.4], [0, -L, -0.4], 5.2 * t + by, 3.7 * t + by),
      egg([0, -0.3 * L, -2], [5.1 * t + by, 0.27 * L + by, 5.2 * t + by]),
    ],
    2,
  );
};
/** 腳掌（鞋子是胖一圈的腳） */
export const footOf = (r: Rig, by = 0): Shape => {
  const w = 0.6 + 0.4 * thick(r);
  return union(
    [
      egg([0, -4.6, -2.6], [3.9 * w + by, 4 + by, 4.6 + by]),
      stick([0, -1, -0.6], [0, -5.2, 7], 3.6 * w + by, 2.6 * w + by),
      box([0, -6.1, 3.6], [3.9 * w + by, 1.4 + by * 0.4, 8.6 + by], 1.4),
      egg([0, -5.6, 10], [4.6 * w + by, 2.3 + by, 5 + by]),
    ],
    1.6,
  );
};
export const toesOf = (r: Rig, by = 0): Shape => {
  const w = 0.6 + 0.4 * thick(r);
  return egg([0, 0.2, 2], [4.4 * w + by, 2 + by, 5 + by]);
};
/** 手：手掌與五根手指；手指粗一點，印出來才不會斷 */
export function handOf(r: Rig, side: Side, by = 0): Shape {
  const s = signOf(side);
  const parts: Shape[] = [
    box([-0.2 * s, -4.8, 0], [1.7 + by, 4.8 + by, 3.9 + by], 1.4),
    stick([0, 0.6, 0], [0, -3, 0], 2.6 + by, 2.7 + by),
  ];
  const v = (p: { x: number; y: number; z: number }): P3 => [p.x, p.y, p.z];
  for (const list of Object.values(fingerBones(HANDS[r.hands[side]], side)))
    for (const b of list) parts.push(stick(v(b.a), v(b.b), b.r + 0.24 + by));
  return union(parts, 0.5);
}

/** 沒有穿衣服也會露出來的部分都先放好；衣服蓋在外面 */
export function putBody(k: Kit, r: Rig, form: Form, tone: Tone = 'skin'): void {
  const g = 'body';
  const hand = r.body.hand / 100;
  k.put(r.frame('hips'), pelvis(r), tone, { g, k: 3 });
  k.put(r.frame('waist'), belly(r), tone, { g, k: 3 });
  k.put(r.frame('chest'), torso(r), tone, { g, k: 3 });
  if (form === 'f') k.put(r.frame('chest'), bust(r), tone, { g, k: 2.5 });
  else
    for (const s of [1, -1])
      k.put(r.frame('chest'), egg([7 * s, 18, 6.4], [7, 5, 4.6]), tone, { g, k: 2 });
  const t = 0.4 + 0.6 * thick(r);
  k.put(r.frame('neck'), stick([0, -5, -0.6], [0, 9, 1.2], 6 * t, 5.2 * t), tone, { g, k: 3 });
  for (const side of SIDES) {
    k.put(
      r.frame(`arm${side}`),
      stick([0, 0.5, 0], [-7 * signOf(side), 3.5, -1], 4.6 * thick(r), 4.4 * thick(r)),
      tone,
      { g, k: 3 },
    );
    k.put(r.frame(`arm${side}`), upperArm(r, side), tone, { g, k: 2.5 });
    k.put(r.frame(`fore${side}`), foreArm(r), tone, { g, k: 2 });
    k.put(r.frame(`hand${side}`, hand), handOf(r, side), tone, { g: `hand${side}`, k: 0.6 });
    k.put(r.frame(`thigh${side}`), thighOf(r, side), tone, { g, k: 3 });
    k.put(r.frame(`shin${side}`), shinOf(r), tone, { g, k: 2.5 });
    k.put(r.frame(`foot${side}`), footOf(r), tone, { g: `foot${side}`, k: 1.5 });
    k.put(r.frame(`toe${side}`), toesOf(r), tone, { g: `foot${side}`, k: 1.5 });
    for (let i = 0; i < 5; i++)
      k.put(
        r.frame(`toe${side}`),
        ball([(-3.2 + i * 1.6) * 1, 0, 5.6 - Math.abs(i - 1.5) * 0.5], 1.25),
        tone,
        { g: `foot${side}`, k: 0.4 },
      );
  }
}
export const fat = grown;
