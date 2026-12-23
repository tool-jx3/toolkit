/**
 * 放在桌上、按鍵盤的手（畫在桌子前面）。座標和人物一樣：肩膀 (±112, 238)、鍵盤上的手 (±128, 372)。
 * 站在看圖的人這邊算左右：left 是畫面左邊那隻手。
 */
import { cel, dark, ell, fill, group, light, line, type Pen, tube } from '@/core/chibi/brush';
import { num, type Shape } from '@/core/vector';
import type { DeskPose, HandId } from './parts';

export interface HandLook {
  kind: Exclude<HandId, 'auto'>;
  hand: string;
  sleeve: string;
  /** 袖口；不給＝和袖子同色 */
  cuff?: string;
  /** 袖子的粗細 */
  wide: number;
  /** 肩膀離中間多遠、在多高（自己的圖要對位置） */
  shoulder: readonly [number, number];
}
/** 手本身：手腕在下、往上伸 */
function hand(k: Pen, h: HandLook): Shape[] {
  const c = h.hand;
  const t = { ...k, o: k.o * 0.9 };
  switch (h.kind) {
    case 'none':
      return [];
    case 'round':
      return cel(t, 'M-36 6C-42 -34 -20 -50 2 -50C28 -50 42 -30 36 6C30 30 -30 30 -36 6Z', c, []);
    case 'flat':
      return [
        ...cel(
          t,
          'M-30 24C-44 4 -46 -18 -40 -34C-36 -46 -26 -44 -24 -34C-24 -54 -8 -58 -6 -42C-4 -60 14 -58 14 -42C18 -54 32 -48 30 -30C36 -8 34 14 26 26Z',
          c,
        ),
        line(t, 'M-22 -30V-18M-5 -38V-22M14 -38V-20', 0.5),
      ];
    case 'paw':
      return cel(t, 'M-38 14C-46 -26 -30 -52 0 -52C30 -52 46 -26 38 14C30 32 -30 32 -38 14Z', c, [
        fill(ell(0, -6, 17, 13), '#ffb3c0'),
        fill(ell(-22, -26, 7, 9), '#ffb3c0'),
        fill(ell(0, -34, 7, 9), '#ffb3c0'),
        fill(ell(22, -26, 7, 9), '#ffb3c0'),
      ]);
    case 'glove':
      return [
        ...cel(
          t,
          'M-34 14C-58 -6 -52 -34 -34 -26C-36 -56 -10 -62 0 -48C14 -62 44 -48 38 -16C40 4 36 16 30 22Z',
          '#ffffff',
        ),
        line(t, 'M-8 -30V-14M10 -30V-14', 0.6),
        ...tube(t, 'M-30 22H28', '#ffffff', 12),
      ];
    case 'claw':
      return [
        ...[-26, 0, 26].flatMap((x) => cel(t, `M${x - 11} -34L${x} -70L${x + 11} -34Z`, '#fff6dc')),
        ...cel(t, 'M-38 14C-46 -26 -30 -46 0 -46C30 -46 46 -26 38 14C30 32 -30 32 -38 14Z', c),
      ];
    case 'bone':
      return [
        ...[-24, 0, 24].flatMap((x) => tube(t, `M${x * 0.7} -8L${x} -48`, c, 11)),
        ...cel(t, 'M-28 18C-36 -14 -16 -24 0 -24C16 -24 36 -14 28 18Z', c),
      ];
    case 'wing':
      return cel(t, 'M-36 24C-52 -20 -30 -70 0 -76C30 -70 52 -20 36 24C24 34 -24 34 -36 24Z', c, [
        line(t, 'M-14 -76V-40M14 -76V-40', 0.6, dark(c, 0.2)),
      ]);
    case 'tentacle':
      return [
        ...tube(t, 'M0 24C-2 -20 -30 -40 -16 -62C0 -80 26 -62 14 -44', c, 38),
        fill(ell(-4, 4, 6), light(c, 0.5)),
        fill(ell(-10, -20, 5), light(c, 0.5)),
      ];
  }
}

type Pt = readonly [number, number];
interface Arm {
  via: Pt;
  to: Pt;
  rot: number;
  held?: (k: Pen) => Shape[];
}
/** 一隻手臂（右邊的座標，往 +x 是外側）；moved 是身體現在移到哪裡 */
function arm(k: Pen, h: HandLook, a: Arm, moved: Pt): Shape[] {
  if (h.kind === 'none') return a.held ? [group(a.held(k), { x: a.to[0], y: a.to[1] })] : [];
  const [sx, sy] = [h.shoulder[0] + moved[0], h.shoulder[1] + moved[1]];
  const d = `M${num(sx)} ${num(sy)}Q${num(a.via[0])} ${num(a.via[1])} ${num(a.to[0])} ${num(a.to[1])}`;
  const [dx, dy] = [a.to[0] - a.via[0], a.to[1] - a.via[1]];
  const len = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / len, dy / len];
  const at = { x: a.to[0] + ux * 20, y: a.to[1] + uy * 20 };
  const soft = h.kind === 'tentacle';
  return [
    ...(a.held ? [group(a.held(k), at)] : []),
    ...tube(k, d, h.sleeve, soft ? 40 : h.wide),
    ...(h.cuff && !soft
      ? tube(
          k,
          `M${num(a.to[0] - ux * 6)} ${num(a.to[1] - uy * 6)}L${num(a.to[0] + ux * 3)} ${num(a.to[1] + uy * 3)}`,
          h.cuff,
          h.cuff === h.hand ? h.wide - 14 : h.wide,
        )
      : []),
    group(hand(k, h), { ...at, rotate: a.rot }),
  ];
}
const DOWN: Arm = { via: [218, 318], to: [142, 358], rot: -152 };
/** 舉起來；lift 0～1 */
const raised = (lift: number): Arm => ({
  via: [250 + lift * 24, 336 - lift * 20],
  to: [214 + lift * 60, 262 - lift * 170],
  rot: 10 + lift * 12,
});
const pencil = (k: Pen): Shape[] => [
  group(
    [
      ...tube(k, 'M0 34V-128', '#ffd84d', 20),
      ...cel({ ...k, o: k.o * 0.8 }, 'M-14 34H14L0 70Z', '#ffe9c4'),
      ...tube(k, 'M0 -132V-140', '#ff8fa8', 20),
    ],
    { rotate: -28, x: -14, y: -8 },
  ),
];
const mouse = (k: Pen): Shape[] =>
  cel(k, 'M-46 16C-52 -40 -30 -62 0 -62C30 -62 52 -40 46 16C42 58 -42 58 -46 16Z', '#eef1f7', [
    line(k, 'M-44 -14H44', 0.6),
  ]);
type Pair = { l: Arm | null; r: Arm | null };
export function deskArms(pose: DeskPose, lift: number): Pair {
  const both = (a: Arm | null): Pair => ({ l: a, r: a });
  switch (pose) {
    case 'rest':
      return both(DOWN);
    case 'left':
      return { l: raised(lift), r: DOWN };
    case 'right':
      return { l: DOWN, r: raised(lift) };
    case 'both':
      return both(raised(Math.min(1, lift + 0.35)));
    case 'slam':
      return both({ via: [280, 280], to: [112, 374], rot: 200 });
    case 'enter':
      return { l: { via: [230, 326], to: [176, 366], rot: -165 }, r: raised(1) };
    case 'poke':
      return { l: DOWN, r: { via: [190, 330], to: [44, 352], rot: -150 } };
    case 'mouse':
      return { l: DOWN, r: { via: [286, 300], to: [356, 356], rot: 158, held: mouse } };
    case 'write':
      return {
        l: { via: [250, 330], to: [170, 384], rot: -120 },
        r: { via: [240, 336], to: [120, 350], rot: -80, held: pencil },
      };
    case 'chin':
      return {
        l: DOWN,
        r: { via: [262, 372], to: [176, 214], rot: -20 },
      };
    case 'chins':
      return both({ via: [262, 372], to: [168, 212], rot: -20 });
    case 'fold':
      return {
        l: { via: [250, 384], to: [-20, 388], rot: -96 },
        r: { via: [250, 366], to: [-30, 362], rot: -84 },
      };
    case 'flop':
      return {
        l: { via: [290, 372], to: [220, 402], rot: -110 },
        r: { via: [300, 378], to: [236, 408], rot: -110 },
      };
    case 'hide':
      return both({ via: [152, 380], to: [152, 344], rot: 0 });
    case 'flip':
      return both(raised(1));
  }
}
/** 躲起來時只看得到手指，不畫袖子 */
export function deskHands(k: Pen, h: HandLook, pose: DeskPose, lift: number, moved: Pt): Shape[] {
  if (pose === 'hide')
    return h.kind === 'none'
      ? []
      : [-1, 1].map((s) => group(hand(k, h), { x: s * 168, y: 322, mirror: s < 0, scale: 0.86 }));
  const { l, r } = deskArms(pose, lift);
  const [mx, my] = moved;
  return [
    ...(l ? [group(arm(k, h, l, [-mx, my]), { mirror: true })] : []),
    ...(r ? arm(k, h, r, [mx, my]) : []),
  ];
}
