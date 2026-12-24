/** 頭：臉、耳朵、頭髮、鬍子、角。頭的座標：原點在下巴後面、臉朝 +z、頭頂約 y＝22。 */
import {
  ball,
  both,
  box,
  chain,
  clip,
  egg,
  type Frame,
  half,
  minus,
  moved,
  type P3,
  type Shape,
  spin,
  stick,
  union,
} from '@/core/sdf';
import type { Form } from './body';
import { dice, type Kit, type Tone } from './kit';
import type { Rig } from './rig';

export const EARS = ['round', 'long', 'side', 'cat', 'none'] as const;
export type Ears = (typeof EARS)[number];
export const FACES = ['human', 'orc', 'goblin', 'dragon', 'cat', 'skull'] as const;
export type Face = (typeof FACES)[number];
export const HORNS = ['none', 'curved', 'ram', 'straight', 'dragon'] as const;
export type Horns = (typeof HORNS)[number];
export const HAIRS = [
  'short',
  'swept',
  'bob',
  'long',
  'wavy',
  'ponytail',
  'braid',
  'twin',
  'bun',
  'mohawk',
  'spiky',
  'topknot',
  'side',
  'bald',
] as const;
export type Hair = (typeof HAIRS)[number];
export const BEARDS = ['none', 'stubble', 'mustache', 'goatee', 'full', 'long', 'braided'] as const;
export type Beard = (typeof BEARDS)[number];

/** 放大過的頭 */
export const headFrame = (r: Rig): Frame => {
  const f = r.frame('head', r.body.head / 100);
  /* 脖子短一點，頭大才不會像火柴棒 */
  return { ...f, p: r.at('head', [0, -2.6, 0.6]) };
};

const pair = (f: (s: 1 | -1) => Shape): Shape[] => [f(1), f(-1)];

export function putHead(k: Kit, r: Rig, face: Face, form: Form, ears: Ears): void {
  const fr = headFrame(r);
  const g = 'head';
  const add = (s: Shape, tone: Tone = 'skin', b = 1) => k.put(fr, s, tone, { g, k: b });
  const cut = (s: Shape, b = 0.6) => k.put(fr, s, 'skin', { g, k: b, mode: 'cut' });
  const f = form === 'f';
  if (face === 'skull') {
    add(egg([0, 13.4, -1], [8, 8.8, 9.4]), 'light');
    add(egg([0, 6.4, 4.6], [5.4, 4.6, 4.6]), 'light', 2);
    add(box([0, 1, 5], [3.9, 2, 4], 1.4), 'light', 0.5);
    for (const s of pair((v) => egg([4.4 * v, 7.4, 6], [2, 1.4, 3]))) add(s, 'light');
    for (const s of pair((v) => ball([3.3 * v, 10.3, 8.8], 2.3))) cut(s, 0.3);
    cut(egg([0, 6.7, 10], [1, 1.5, 2]), 0.2);
    cut(box([0, 3, 9.6], [3.6, 0.35, 2]), 0.2);
    for (let i = -2; i <= 2; i++) cut(box([i * 1.3, 3, 9.8], [0.2, 1.5, 1.4]), 0.1);
    for (const s of pair((v) => ball([3.3 * v, 10.2, 7.4], 1.1)))
      k.put(fr, s, 'glow', { g: 'eyes' });
    return;
  }
  const wide = face === 'orc' ? 1.12 : face === 'goblin' ? 1.06 : 1;
  add(egg([0, 13, -1], [7.8 * (face === 'orc' ? 1.03 : 1), 9, 9.6]));
  const jaw = f ? 0.88 : 1;
  if (face === 'dragon') {
    add(egg([0, 8.5, 4], [6.2, 5.6, 6]), 'skin', 2);
    add(stick([0, 7.6, 7], [0, 6.4, 16], 4.6, 3), 'skin', 2);
    add(stick([0, 3.4, 5], [0, 3.6, 14.6], 3.4, 2.1), 'second', 0.4);
    cut(box([0, 4.9, 13], [5, 0.35, 7]), 0.2);
    for (const s of pair((v) => stick([4.4 * v, 12.4, 6.6], [1.8 * v, 9.6, 14.4], 1.5, 0.9)))
      add(s);
    for (const s of pair((v) => ball([1.3 * v, 8, 18.4], 0.6))) cut(s, 0.2);
    for (const s of pair((v) => egg([4.3 * v, 10.4, 8.2], [1.5, 1.2, 1.6])))
      k.put(fr, s, 'eye', { g: 'eyes' });
    for (let i = 0; i < 4; i++)
      add(
        stick([0, 21 - i * 1.6, 2 - i * 4], [0, 24.4 - i * 2.4, -1 - i * 4.6], 1.5, 0.5),
        'second',
        0.4,
      );
    return;
  }
  const rough = face === 'orc' || face === 'goblin';
  /* 臉頰與下巴：連得很順，不要有一顆一顆的 */
  add(egg([0, 8, 2.4], [6.9 * wide * (f ? 0.97 : 1), 6.8, 6.9]), 'skin', 3);
  add(egg([0, 3.4, 3.8], [4.7 * wide * jaw, 3.6, 4.9 * jaw]), 'skin', 3);
  add(ball([0, 1.2, 6.6 * (f ? 0.94 : 1)], (f ? 1.5 : 2) * wide), 'skin', 2.6);
  if (rough) {
    for (const s of pair((v) => egg([4.4 * v * wide, 6.4, 6.2], [2, 1.7, 2]))) add(s, 'skin', 1.6);
    for (const s of pair((v) =>
      stick([5.2 * v, 12.6, 6.6], [1.4 * v, 11.9, 8.8], face === 'orc' ? 1.5 : 1.1, 1.2),
    ))
      add(s, 'skin', 1);
  } else if (!f)
    for (const s of pair((v) => stick([5 * v, 13, 6.6], [1.6 * v, 12.7, 8], 0.8)))
      add(s, 'skin', 1.6);
  /* 眼睛：淺淺的眼窩，眼球大一點，縮小了才看得到 */
  const eye = f && !rough ? 1.12 : 1;
  const ey = 9.2;
  for (const s of pair((v) => egg([3.45 * v * wide, ey, 10], [2.5, 2 * eye, 1.5]))) cut(s, 1);
  for (const s of pair((v) => egg([3.35 * v * wide, ey, 6.5], [2.15, 1.9 * eye, 2.35])))
    k.put(fr, s, 'light', { g: 'eyes' });
  for (const s of pair((v) => egg([3.2 * v * wide, ey + 0.05, 9], [1.05, 1.3 * eye, 1.4])))
    k.put(fr, s, 'eye', { mode: 'paint' });
  for (const s of pair((v) => ball([3.15 * v * wide, ey, 9.1], 0.68)))
    k.put(fr, s, 'dark', { mode: 'paint' });
  /* 上眼皮蓋住眼球上緣；女生的塗深色當睫毛 */
  for (const s of pair((v) =>
    chain(
      [
        [5.6 * v * wide, ey + 0.5, 6.7],
        [4.6 * v * wide, ey + 1.6 * eye, 7.9],
        [3 * v * wide, ey + 1.85 * eye, 8.7],
        [1.6 * v * wide, ey + 1, 8.6],
      ],
      f ? [0.5, 0.52, 0.45, 0.25] : [0.35, 0.45, 0.45, 0.3],
    ),
  ))
    k.put(fr, s, f && face !== 'cat' ? 'dark' : 'skin', { g: 'lids', k: 0.3 });
  /* 眉毛貼著額頭 */
  if (face !== 'cat')
    for (const s of pair((v) =>
      chain(
        [
          [5.5 * v * wide, 13.3, 6.5],
          [3.9 * v * wide, rough ? 14.2 : 14, 7.7],
          [1.6 * v * wide, rough ? 12.6 : 13.6, rough ? 9.4 : 8.5],
        ],
        f ? [0.35, 0.5, 0.5] : [0.45, 0.72, 0.75],
      ),
    ))
      k.put(fr, s, 'hair', { g: 'brows' });
  if (face === 'cat') {
    add(egg([0, 5.4, 8.6], [2.7, 2, 2.4]), 'light', 0.8);
    add(egg([0, 7, 10.4], [1.1, 0.7, 0.9]), 'lips', 0.2);
    cut(stick([0, 5.8, 11.2], [0, 4.6, 11], 0.25), 0.1);
  } else {
    const n = face === 'goblin' ? 1.9 : face === 'orc' ? 1.7 : f ? 0.85 : 1.1;
    const long = face === 'goblin' ? 15.6 : face === 'orc' ? 11 : f ? 10.1 : 10.8;
    const tip = rough ? 7 : f ? 7.3 : 7.1;
    add(stick([0, 10.8, 7.9], [0, tip, long], n * 0.55, n), 'skin', 1);
    for (const s of pair((v) => ball([n * 0.9 * v, tip - 0.3, long - 1.2], n * 0.62)))
      add(s, 'skin', 0.6);
    const y = 4;
    cut(
      chain(
        [
          [-2.2 * wide, y + 0.6, 8],
          [0, y, 9.1],
          [2.2 * wide, y + 0.6, 8],
        ],
        [0.12, 0.3, 0.12],
      ),
      0.4,
    );
    add(egg([0, y - 1, 7.7], [f ? 1.5 : 1.8, 0.7, 1.1]), 'skin', 1);
    k.put(fr, egg([0, y - 0.2, 8.8], [f ? 1.7 : 1.9, f ? 0.9 : 0.45, 1.6]), 'lips', {
      mode: 'paint',
    });
    if (face === 'orc')
      for (const s of pair((v) => stick([2.6 * v, 2.8, 8.4], [3.1 * v, 6, 9.4], 0.85, 0.35)))
        k.put(fr, s, 'light');
    if (face === 'goblin')
      for (const s of pair((v) => stick([1.4 * v, 3.9, 8.6], [1.5 * v, 2.4, 9], 0.5, 0.25)))
        k.put(fr, s, 'light');
  }
  /* 耳朵 */
  const put = (s: Shape) => k.put(fr, s, 'skin', { g, k: 0.8 });
  if (ears === 'round')
    for (const s of pair((v) =>
      minus(
        moved(egg([0, 0, 0], [1.3, 2.9, 1.9]), [7.9 * v, 8, -0.6], spin(0, 18 * v, 0)),
        ball([9.6 * v, 8.2, 0.4], 1.3),
        0.4,
      ),
    ))
      put(s);
  if (ears === 'long')
    for (const s of pair((v) =>
      union(
        [
          stick([7.4 * v, 7.6, 0], [10 * v, 10.6, -3.6], 1.9, 1.5),
          stick([10 * v, 10.6, -3.6], [13.4 * v, 15.4, -7.6], 1.5, 0.6),
        ],
        0.6,
      ),
    ))
      put(s);
  if (ears === 'side')
    for (const s of pair((v) =>
      union(
        [
          stick([7.4 * v, 8, 0], [13 * v, 9.6, -2], 2.6, 2.2),
          stick([13 * v, 9.6, -2], [20 * v, 12, -4.6], 2.2, 0.7),
        ],
        0.8,
      ),
    ))
      put(s);
  if (ears === 'cat')
    for (const s of pair((v) =>
      minus(
        stick([4.8 * v, 19, 0], [7.4 * v, 26.4, -0.4], 3.4, 0.6),
        stick([4.8 * v, 19.6, 2.6], [7.2 * v, 25.4, 1.6], 2, 0.3),
        0.3,
      ),
    ))
      put(s);
}

/* ---------- 頭髮 ---------- */

/** 頭皮上的點：a＝繞一圈的角度（0＝前面、90＝左邊、180＝後面）、t＝從頭頂往下 0～1；out：離頭皮多遠 */
function scalp(a: number, t: number, out: number): P3 {
  const r = (a * Math.PI) / 180;
  const v = t * 1.75;
  const s = Math.sin(v);
  return [
    Math.sin(r) * s * (7.9 + out),
    13.4 + Math.cos(v) * (8.9 + out),
    -1.2 + Math.cos(r) * s * (9.7 + out),
  ];
}
export interface HairRoom {
  /** 帽子、頭盔：這個高度以上不要有頭髮 */
  under?: 'none' | 'hat' | 'helm';
}
interface Lock {
  a: number;
  /** 從頭皮的哪裡到哪裡 */
  from?: number;
  to: number;
  /** 再往下垂到的高度（頭的座標）；不給就停在頭皮上 */
  drop?: number;
  r?: number;
  wave?: number;
  /** 垂下來時往外、往前多少 */
  out?: number;
  ahead?: number;
}
function lockOf(l: Lock, n: number): Shape {
  const pts: P3[] = [];
  const rad: number[] = [];
  const r = l.r ?? 2;
  const from = l.from ?? 0.12;
  for (let i = 0; i <= 4; i++) {
    const t = from + ((l.to - from) * i) / 4;
    pts.push(scalp(l.a, t, r * 0.35));
    rad.push(r * (0.75 + 0.25 * Math.sin((Math.PI * (i + 1)) / 5)));
  }
  if (l.drop !== undefined) {
    const e = pts.at(-1) as P3;
    const steps = 5;
    const w = l.wave ?? 0.5;
    const rad0 = (l.a * Math.PI) / 180;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const sway = Math.sin(t * 5 + n * 1.7) * w;
      pts.push([
        e[0] + Math.sin(rad0) * (l.out ?? 1) * t + sway * Math.cos(rad0),
        e[1] + (l.drop - e[1]) * t,
        e[2] + Math.cos(rad0) * (l.out ?? 1) * t + (l.ahead ?? 0) * t + sway * Math.sin(rad0),
      ]);
      rad.push(r * (1.05 - 0.75 * t ** 2));
    }
  } else rad[4] = r * 0.35;
  return chain(pts, rad);
}
const range = (a: number, b: number, n: number) =>
  Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

export function putHair(
  k: Kit,
  r: Rig,
  hair: Hair,
  seed: number,
  under: HairRoom['under'] = 'none',
): void {
  if (hair === 'bald' || under === 'helm') return;
  const fr = headFrame(r);
  const rnd = dice(seed);
  let n = 0;
  const put = (s: Shape, tone: Tone = 'hair', b = 0.35) => {
    k.put(fr, under === 'hat' ? clip(s, half([0, 1, -0.1], 15.6)) : s, tone, { g: 'hair', k: b });
  };
  const add = (l: Lock) => put(lockOf({ ...l, r: (l.r ?? 2) * (0.92 + rnd() * 0.2) }, n++));
  /** 頭皮上薄薄一層，前面照髮際線切掉 */
  const cap = (line = 15.4, back = 0, puff = 0.7) => {
    const shape = egg([0, 13.4, -1.3], [7.9 + puff, 9 + puff, 9.8 + puff]);
    put(
      clip(shape, (_x, y, z) =>
        Math.min(
          /* 前面：髮際線以下、耳朵前面不要 */
          Math.max(z + 0.6, 0) * 0.7 - (y - line) * 0.7 - 1e-3,
          z > -0.6 ? line - y : back - y,
        ),
      ),
    );
  };
  const back = (list: readonly number[], l: Omit<Lock, 'a'>) => {
    for (const a of list) add({ a, ...l });
  };
  const bangs = (to = 0.62, r0 = 1.9, skip = 0) => {
    for (const a of range(-62, 62, 7))
      if (Math.abs(a - skip * 20) > 8 || !skip)
        add({ a: a + rnd() * 6 - 3, from: 0.2, to: to + rnd() * 0.08, r: r0 });
  };
  switch (hair) {
    case 'short':
      cap(15.6, 5.5);
      for (const t of [0.34, 0.62])
        for (const a of range(t > 0.5 ? 70 : 20, t > 0.5 ? 290 : 380, 11))
          add({ a: a + rnd() * 10, from: t - 0.26, to: t + 0.3, r: 1.7 });
      bangs(0.55, 1.6);
      break;
    case 'swept':
      cap(17.4, 5);
      for (const a of range(-66, 66, 8))
        put(
          chain(
            [
              scalp(a, 0.66, -0.3),
              scalp(a, 0.42, 1.8),
              scalp(a * 1.2, 0.12, 2.2),
              scalp(180 - a * 0.8, 0.4, 1.2),
              scalp(180 - a * 0.8, 0.84, 0.3),
            ],
            [1, 2, 2.2, 1.9, 0.7],
          ),
        );
      back(range(80, 280, 9), { from: 0.4, to: 1, r: 1.5 });
      break;
    case 'bob':
      cap();
      back(range(64, 296, 13), { to: 0.9, drop: 2.2, r: 2.3, out: 1.4, wave: 0.3 });
      bangs();
      break;
    case 'long':
      cap();
      back(range(76, 284, 13), { to: 0.88, drop: -19, r: 2.3, out: 1.6 });
      back([58, 302], { to: 0.86, drop: -8, r: 1.8, out: 1.4, ahead: 1 });
      bangs(0.6, 1.8, 1);
      break;
    case 'wavy':
      cap();
      back(range(70, 290, 12), { to: 0.86, drop: -15, r: 2.7, out: 4.4, wave: 2 });
      back([56, 304], { to: 0.8, drop: -5, r: 2.1, out: 2.6, wave: 1.4, ahead: 1 });
      bangs(0.56, 1.9, -1);
      break;
    case 'ponytail':
      cap(17, 6);
      for (const a of range(20, 340, 13))
        put(
          chain(
            [
              scalp(a, 0.95 - 0.35 * Math.cos((a * Math.PI) / 180) ** 2, 0.3),
              scalp(a + (180 - a) * 0.5, 0.62, 0.7),
              [0, 17, -11.4],
            ],
            [0.9, 1.7, 1.5],
          ),
        );
      put(ball([0, 17, -12.2], 2.3), 'trim', 0);
      for (const v of [-1.4, 0, 1.4])
        put(
          chain(
            [
              [v * 0.6, 17.4, -13],
              [v, 16, -17.5],
              [v * 1.4, 7, -18.4],
              [v * 0.8, -5, -16],
              [0, -13, -16.6],
            ],
            [1.8, 2.6, 2.5, 1.9, 0.6],
          ),
        );
      bangs(0.54, 1.6, 1);
      break;
    case 'braid': {
      cap(15.6, 5);
      back(range(30, 330, 13), { from: 0.14, to: 0.9, r: 1.8 });
      const pts = range(0, 1, 8).map((t): P3 => [0, 6 - 27 * t, -12.4 - 2.4 * Math.sin(t * 3)]);
      pts.forEach((p, i) => {
        put(
          egg(
            [p[0] + (i % 2 ? 0.9 : -0.9), p[1], p[2]],
            [2.4 - i * 0.12, 2.7 - i * 0.05, 2.1 - i * 0.08],
          ),
        );
      });
      put(egg([0, -22.5, -13.6], [1.5, 1, 1.5]), 'trim', 0);
      put(stick([0, -23, -13.6], [0, -27, -13.8], 1.4, 0.6));
      bangs(0.56, 1.7, -1);
      break;
    }
    case 'twin':
      cap(15.6, 4.6);
      back(range(40, 320, 13), { from: 0.14, to: 0.86, r: 1.7 });
      for (const v of [1, -1] as const) {
        put(ball([8.8 * v, 16.4, -4.6], 2), 'trim', 0);
        for (const w of [-1.2, 1.2])
          put(
            chain(
              [
                [9.6 * v, 16.8, -5 + w * 0.4],
                [13.4 * v, 15.4, -6 + w],
                [15 * v, 5, -6.4 + w],
                [13.2 * v, -7, -5 + w],
                [12 * v, -13, -4],
              ],
              [1.7, 2.5, 2.6, 1.9, 0.6],
            ),
          );
      }
      bangs();
      break;
    case 'bun':
      cap(17.4, 5);
      for (const a of range(10, 350, 15))
        put(
          chain(
            [
              scalp(a, 0.92 - 0.3 * Math.cos((a * Math.PI) / 180) ** 2, 0.2),
              scalp(a + (180 - a) * 0.35, 0.5, 0.6),
              [0, 20.6, -7.6],
            ],
            [0.8, 1.6, 1.4],
          ),
        );
      put(egg([0, 23.2, -9.4], [4.4, 3.8, 4.2]));
      put(
        chain(
          [
            [-3.6, 22, -6],
            [0, 25.4, -5.4],
            [3.6, 23, -9],
            [0, 21, -13],
          ],
          [1.3, 1.5, 1.5, 1.2],
        ),
      );
      back([62, 298], { to: 0.8, drop: 3, r: 1.1, out: 0.4 });
      break;
    case 'mohawk':
      put(
        clip(egg([0, 13.4, -1.3], [8.2, 9.3, 10.1]), (x, y, z) =>
          Math.max(Math.abs(x) - 1.8, 15 - y - (z < 0 ? 8 : 0)),
        ),
      );
      for (const [i, t] of range(-0.42, 0.95, 8).entries()) {
        const p = scalp(t < 0 ? 0 : 180, Math.abs(t), 0);
        const q = scalp(t < 0 ? 0 : 180, Math.abs(t) * 0.94, 5.4 + Math.sin((i / 7) * 3.1) * 2.4);
        put(stick(p, [q[0], q[1], q[2] - 1.6], 2.1, 0.8));
      }
      break;
    case 'spiky':
      cap(17, 5);
      for (const [t, m, L] of [
        [0.12, 4, 5.4],
        [0.38, 9, 5],
        [0.66, 11, 4.4],
        [0.92, 9, 3.4],
      ] as const)
        for (const a of range(0, 360 - 360 / m, m)) {
          const b = a + t * 60 + rnd() * 16;
          const front = Math.cos((b * Math.PI) / 180);
          if (t > 0.8 && front > 0) continue;
          const p = scalp(b, t, -0.8);
          const q = scalp(
            b,
            t * (front > 0.3 ? 1.1 : 1.24),
            L * (front > 0.3 && t > 0.5 ? 0.5 : 1),
          );
          put(stick(p, [q[0], q[1] + 0.8, q[2] - 1], 2.5, 0.45));
        }
      break;
    case 'topknot':
      cap(17.6, 6.5, 0.4);
      for (const a of range(0, 336, 15))
        put(
          chain(
            [scalp(a, a < 70 || a > 290 ? 0.62 : 0.92, 0), scalp(a, 0.4, 0.4), [0, 22.4, -3.4]],
            [0.7, 1.4, 1.2],
          ),
        );
      put(ball([0, 23.6, -3.8], 1.9), 'trim', 0);
      put(egg([0, 26, -4.6], [2.4, 2.6, 2.4]));
      put(
        chain(
          [
            [0, 27, -5],
            [0, 27, -8.6],
            [0, 22.5, -11.6],
          ],
          [2, 1.8, 0.6],
        ),
      );
      break;
    case 'side':
      cap(15.6, 6);
      for (const a of range(-70, 60, 8))
        put(
          chain(
            [
              scalp(-34, 0.12, 0.4),
              scalp(a * 0.7 + 18, 0.4, 1.1),
              scalp(a + 26, 0.68, 1),
              scalp(a + 34, 0.9 + (a > 20 ? 0.2 : 0), 0.4),
            ],
            [1.4, 1.9, 1.6, 0.6],
          ),
        );
      back(range(70, 290, 10), { from: 0.14, to: 1, r: 1.7 });
      break;
  }
}

export function putBeard(k: Kit, r: Rig, beard: Beard, seed: number): void {
  if (beard === 'none') return;
  const fr = headFrame(r);
  const rnd = dice(seed + 9);
  const put = (s: Shape, tone: Tone = 'hair') => k.put(fr, s, tone, { g: 'beard', k: 0.35 });
  const tache = () => {
    for (const v of [1, -1])
      put(
        chain(
          [
            [0.3 * v, 5.2, 10],
            [2.4 * v, 4.8, 9.6],
            [4.4 * v, 2.6, 8],
          ],
          [0.9, 1.15, 0.4],
        ),
      );
  };
  if (beard === 'stubble') {
    k.put(
      fr,
      both(egg([0, 3.4, 3.2], [7.4, 5.6, 8.2]), { f: (_x, y) => y - 4.6, at: [0, 0, 0], r: 99 }),
      'hair',
      { mode: 'paint' },
    );
    return;
  }
  tache();
  if (beard === 'mustache') return;
  if (beard === 'goatee') {
    for (const v of [-0.9, 0, 0.9]) put(stick([v, 1.6, 8.8], [v * 0.4, -4, 9.2], 1.3, 0.4));
    return;
  }
  /* 沿著下巴一圈，一束一束往下 */
  const len = beard === 'full' ? 5.5 : beard === 'long' ? 20 : 11;
  for (const a of range(-80, 80, 11)) {
    const t = (a * Math.PI) / 180;
    const mid = Math.cos(t);
    const x = Math.sin(t) * 6.6;
    const z = 1.4 + mid * 6.4;
    const L = (len * (0.35 + 0.65 * mid ** 1.5) + rnd() * 1.4) * (Math.abs(a) > 60 ? 0.5 : 1);
    put(
      chain(
        [
          [x, 5.6 - mid * 2.6, z],
          [x * 0.98, 1.4 - mid * 1.5, z + 1.2],
          [x * 0.8, 1 - L * 0.55, z + 1.6],
          [x * 0.5, 0.4 - L, z + 0.4],
        ],
        [1.2, 1.9, 1.7, 0.5],
      ),
    );
  }
  if (beard === 'braided')
    for (const v of [1, -1]) {
      for (let i = 0; i < 6; i++)
        put(egg([3 * v + (i % 2 ? 0.5 : -0.5), -4 - i * 2.4, 8.6 - i * 0.1], [1.6, 1.6, 1.5]));
      put(ball([3 * v, -18.6, 8], 1.6), 'trim');
    }
}

export function putHorns(k: Kit, r: Rig, horns: Horns): void {
  if (horns === 'none') return;
  const fr = headFrame(r);
  const at: Record<Exclude<Horns, 'none'>, readonly [readonly P3[], readonly number[]]> = {
    curved: [
      [
        [4.6, 17, 4.6],
        [7.4, 21, 4],
        [8.6, 26, 1],
        [7, 31, -2.4],
      ],
      [2.1, 1.8, 1.3, 0.4],
    ],
    ram: [
      [
        [5, 17.4, 2],
        [9, 20, -1],
        [12.4, 17, -5],
        [12.4, 11, -5],
        [11.6, 8, 0],
        [12, 10.4, 3.6],
      ],
      [2.4, 2.3, 2.1, 1.8, 1.4, 0.6],
    ],
    straight: [
      [
        [4, 18, 4.4],
        [6, 24, 2.4],
        [7.4, 31, 1],
      ],
      [1.9, 1.3, 0.4],
    ],
    dragon: [
      [
        [4.6, 18, -2],
        [6.4, 21, -8],
        [7.4, 22, -14],
        [7, 25, -20],
      ],
      [2.2, 1.9, 1.3, 0.4],
    ],
  };
  const [pts, rad] = at[horns];
  for (const v of [1, -1]) {
    k.put(
      fr,
      chain(
        pts.map(([x, y, z]): P3 => [x * v, y, z]),
        rad,
      ),
      'dark',
      { g: `horn${v}`, k: 0.4 },
    );
  }
}
