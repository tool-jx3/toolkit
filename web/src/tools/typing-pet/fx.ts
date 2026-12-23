/**
 * 反應的特效：畫在人物後面（back）或最前面（front）。p 是一輪的進度 0～1，頭尾接得起來；同樣的 p 一定畫出同樣的圖。
 * 座標和人物一樣；看得到的範圍大約 x ±720、y −430～480。
 */
import {
  blossom,
  cel,
  dark,
  ell,
  fill,
  group,
  heartPath,
  light,
  line,
  type Pen,
  pair,
  starPath,
  tube,
  WHITE,
} from '@/core/chibi/brush';
import { prop } from '@/core/chibi/props';
import { createRandom } from '@/core/timeline/random';
import { num, type Shape } from '@/core/vector';
import type { FxId } from './parts';

export const FX_COLOR: Record<FxId, string> = {
  none: '#ffd84d',
  tap: '#ffd84d',
  smash: '#ffd84d',
  keys: '#ffffff',
  letters: '#5b8def',
  speed: '#3a3f55',
  rays: '#ffe58a',
  fire: '#ff7a3c',
  thunder: '#ffe066',
  steam: '#ffffff',
  gloom: '#6a62a8',
  rain: '#8fa3c8',
  stars: '#ffd84d',
  hearts: '#ff5f86',
  notes: '#ff8fb3',
  confetti: '#ff6b81',
  petals: '#ffb7cf',
  snow: '#ffffff',
  bubbles: '#a9e3ff',
  sweat: '#a9dcff',
  question: '#58a6ff',
  dice: '#9b7bff',
  magic: '#b08cff',
  spotlight: '#fff3a8',
  eyes: '#e2475a',
  tentacles: '#5d8f7a',
  souls: '#ffffff',
  crack: '#8d93a8',
};
interface Layers {
  back?: Shape[];
  front?: Shape[];
}
type Pt = readonly [number, number];
const wave = (p: number, n = 1, at = 0): number => Math.sin((p * n + at) * Math.PI * 2);
const frac = (v: number): number => ((v % 1) + 1) % 1;

/** 一直往上飄（或往下掉）的東西：每一個錯開，出現和消失時縮小 */
function drift(
  p: number,
  o: {
    n: number;
    seed: string;
    from: number;
    to: number;
    spread: number;
    /** 中間這麼寬不放（不要擋住臉） */
    gap?: number;
    sway?: number;
    spin?: number;
    size?: readonly [number, number];
  },
  make: (i: number) => Shape[],
): Shape[] {
  const r = createRandom(`pet-${o.seed}`);
  const [lo, hi] = o.size ?? [0.7, 1.1];
  return Array.from({ length: o.n }, (_, i) => {
    const t = frac(p + (i + r.next() * 0.6) / o.n);
    const side = i % 2 ? 1 : -1;
    const gap = o.gap ?? 0;
    const x =
      side * (gap + (o.spread - gap) * ((Math.floor(i / 2) + r.next()) / Math.ceil(o.n / 2)));
    const s = lo + (hi - lo) * r.next();
    const phase = r.next();
    const turn = (r.next() - 0.5) * 50;
    const fade = Math.min(1, t / 0.14, (1 - t) / 0.18);
    return group(make(i), {
      x: x + wave(t, 1, phase) * (o.sway ?? 24),
      y: o.from + (o.to - o.from) * t,
      rotate: turn + (o.spin ?? 0) * t,
      scale: s * Math.max(0.02, fade),
    });
  });
}
/** 從中心往外的尖刺 */
function spikes(
  at: Pt,
  n: number,
  r0: number,
  r1: number,
  from: number,
  to: number,
  w = 7,
): string {
  return Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / Math.max(1, n - 1)) * Math.PI) / 180;
    const far = r1 * (i % 2 ? 0.72 : 1);
    const p = (q: number, off: number) =>
      `${num(at[0] + Math.cos(a) * q - Math.sin(a) * off)} ${num(at[1] + Math.sin(a) * q * 0.8 + Math.cos(a) * off)}`;
    return `M${p(r0, -w)}L${p(far, 0)}L${p(r0, w)}Z`;
  }).join('');
}
const CONFETTI = ['#ff6b81', '#ffd84d', '#5fd4a0', '#58a6ff', '#b08cff'];
const LETTERS = ['A', 'あ', '字', '!', 'K', '?', '哈', 'Z', '#', '打'];

/** tapAt：正在按鍵的手在哪裡 */
export function fx(k: Pen, id: FxId, p: number, color: string, tapAt: readonly Pt[]): Layers {
  const thin = { ...k, o: k.o * 0.7 };
  const pop = 0.6 + 0.4 * Math.abs(wave(p, 2, 0.125));
  switch (id) {
    case 'none':
      return {};
    case 'tap':
      return {
        /* 手臂從外側伸進來，短線放在內側 */
        front: tapAt.flatMap(([x, y]) =>
          [172, 218, 264].flatMap((deg) => {
            const a = (deg * Math.PI) / 180;
            const at = (q: number) =>
              `${num(x + Math.cos(a) * q * (x < 0 ? -1 : 1))} ${num(y - 8 + Math.sin(a) * q)}`;
            return tube(thin, `M${at(62)}L${at(78 + 26 * pop)}`, color, 13);
          }),
        ),
      };
    case 'smash':
      return {
        front: [
          ...pair(cel(thin, spikes([90, 390], 5, 200, 400 + 130 * pop, -58, 2, 34), color)),
          ...pair(cel(thin, spikes([112, 384], 4, 70, 128 + 34 * pop, 300, 372, 17), WHITE)),
          ...[-1, 1].flatMap((s) =>
            cel(thin, starPath(38, 4, 0.42, s * (330 + 50 * pop), 120 - 60 * pop), WHITE),
          ),
        ],
      };
    case 'keys':
      return {
        front: Array.from({ length: 9 }, (_, i) => {
          const r = createRandom(`key-${i}`);
          const t = frac(p + i / 9 + r.next() * 0.05);
          const x = (i % 2 ? 1 : -1) * (150 + i * 30) + (r.next() - 0.5) * 40;
          const out = x * (1 + t * 0.7);
          const y = 360 - Math.sin(t * Math.PI) * (300 + r.next() * 130);
          return group(
            cel(
              thin,
              'M-22 -22H22Q28 -22 28 -16V16Q28 24 20 24H-20Q-28 24 -28 16V-16Q-28 -22 -22 -22Z',
              i % 3 ? color : k.c.accent,
              [fill('M-40 12H40V40H-40Z', dark(i % 3 ? color : k.c.accent, 0.14))],
            ),
            { x: out, y, rotate: t * 360 * (i % 2 ? 1 : -1), scale: Math.min(1, (1 - t) * 8) },
          );
        }),
      };
    case 'letters':
      return {
        front: drift(
          p,
          { n: 8, seed: 'letters', from: 330, to: -260, spread: 470, gap: 250, size: [0.9, 1.4] },
          (i) => [
            {
              type: 'text',
              x: 0,
              y: 0,
              text: LETTERS[i % LETTERS.length]!,
              size: 78,
              weight: 900,
              anchor: 'middle',
              fill: i % 3 ? color : k.c.accent,
              stroke: k.c.line,
              width: k.o * 1.3,
            },
          ],
        ),
      };
    case 'speed': {
      const r = createRandom(`speed-${Math.floor(p * 6)}`);
      let d = '';
      for (let i = 0; i < 56; i++) {
        const a = ((i + r.next() * 0.8) / 56) * Math.PI * 2;
        const inner = 500 + r.next() * 130;
        const w = 0.012 + r.next() * 0.018;
        const at = (q: number, b: number) =>
          `${num(Math.cos(b) * q * 1.12)} ${num(20 + Math.sin(b) * q * 0.86)}`;
        d += `M${at(inner, a)}L${at(1100, a - w)}L${at(1100, a + w)}Z`;
      }
      return { back: [fill(d, color)] };
    }
    case 'rays': {
      let d = '';
      for (let i = 0; i < 14; i++) {
        const a = ((i + p) / 14) * Math.PI * 2;
        const at = (b: number) => `${num(Math.cos(b) * 640)} ${num(-10 + Math.sin(b) * 440)}`;
        d += `M0 -10L${at(a)}L${at(a + 0.23)}Z`;
      }
      return { back: [fill(d, color)] };
    }
    case 'fire': {
      const flame = (x: number, s: number, i: number): Shape =>
        group(
          cel(
            k,
            'M0 60C-86 60 -108 -20 -74 -86C-62 -58 -48 -50 -34 -50C-60 -140 -10 -210 24 -260C22 -190 92 -130 92 -40C92 30 56 60 0 60Z',
            i % 2 ? color : light(color, 0.18),
            [fill('M4 66C-46 66 -48 14 -8 -40C0 -4 48 0 42 34C38 56 22 66 4 66Z', '#ffe066')],
          ),
          {
            x,
            y: 320,
            scale: s,
            stretch: 1 + wave(p, 2, i * 0.29) * 0.13,
            mirror: i % 2 === 0,
            rotate: wave(p, 1, i * 0.37) * 4,
          },
        );
      return {
        back: [
          flame(-330, 1.5, 0),
          flame(330, 1.5, 1),
          flame(-190, 1.9, 2),
          flame(190, 1.9, 3),
          flame(-450, 1, 4),
          flame(450, 1, 5),
          flame(0, 2.2, 6),
        ],
      };
    }
    case 'thunder': {
      const on = frac(p * 2) < 0.62;
      const bolt = 'M30 -190L-70 10H-12L-46 170L84 -40H20L74 -190Z';
      return {
        back: on
          ? [
              ...pair([group(cel(k, bolt, color), { x: 450, y: -120, scale: 1.25, rotate: 8 })]),
              ...pair([
                group(cel(k, bolt, light(color, 0.4)), { x: 560, y: 150, scale: 0.8, rotate: -6 }),
              ]),
            ]
          : [...pair([group(cel(k, bolt, light(color, 0.6)), { x: 480, y: -90, scale: 0.9 })])],
      };
    }
    case 'steam': {
      const cloud = (x: number, i: number): Shape[] => {
        const t = frac(p + i * 0.34);
        return [
          group(prop(k, 'puff', color), {
            x: x + Math.sign(x) * t * 130,
            y: -230 - t * 130,
            scale: (1 + t) * Math.min(1, t * 5, (1 - t) * 4 + 0.02),
            mirror: x < 0,
          }),
        ];
      };
      return {
        front: [0, 1, 2].flatMap((i) => [...cloud(-190, i), ...cloud(190, i)]),
      };
    }
    case 'gloom':
      return {
        back: [
          ...cel(
            thin,
            `M-460 ${num(300)}C-600 160 -520 -40 -430 -90C-440 -260 -240 -400 -60 -370C120 -430 380 -330 400 -140C540 -60 560 180 460 300Z`,
            dark(color, 0.3),
            [fill('M-300 300C-420 140 -320 -200 0 -250C320 -200 420 140 300 300Z', color)],
          ),
        ],
        front: [
          line(
            k,
            Array.from({ length: 9 }, (_, i) => {
              const x = -232 + i * 58;
              return `M${x} -330V${num(-220 + (i % 2 ? 40 : 0) + wave(p, 1, i * 0.2) * 10)}`;
            }).join(''),
            0.8,
            dark(color, 0.35),
          ),
        ],
      };
    case 'rain':
      return {
        front: [
          ...Array.from({ length: 12 }, (_, i) => {
            const t = frac(p * 2 + i * 0.37);
            const x = -300 + i * 54;
            return line(k, `M${x} ${num(-230 + t * 460)}v34`, 0.8, '#7db8ee');
          }),
          group(
            cel(
              k,
              'M-250 60C-350 60 -350 -40 -260 -44C-250 -130 -130 -150 -90 -90C-50 -170 100 -170 120 -80C170 -130 270 -100 260 -34C340 -30 340 60 250 60Z',
              color,
              [fill('M-360 26C-160 60 160 0 360 30V90H-360Z', dark(color, 0.16))],
            ),
            { x: wave(p) * 12, y: -300 },
          ),
        ],
      };
    case 'stars':
      return {
        front: [
          [-420, -190, 1.1],
          [400, -240, 1.3],
          [-520, 60, 0.8],
          [510, 20, 0.9],
          [-330, -330, 0.7],
          [310, -340, 0.6],
          [-400, 220, 0.6],
          [420, 210, 0.7],
        ].map(([x, y, s], i) =>
          group(
            cel(
              k,
              'M0 -60C6 -16 16 -6 56 0C16 6 6 16 0 60C-6 16 -16 6 -56 0C-16 -6 -6 -16 0 -60Z',
              i % 3 ? color : WHITE,
            ),
            {
              x,
              y,
              scale: s! * (0.55 + 0.45 * Math.abs(wave(p, 1, i * 0.19))),
            },
          ),
        ),
      };
    case 'hearts':
      return {
        front: drift(
          p,
          { n: 9, seed: 'hearts', from: 320, to: -380, spread: 520, gap: 270, sway: 40 },
          (i) =>
            cel(k, heartPath(50), i % 3 ? color : light(color, 0.35), [
              fill(ell(-24, -20, 12, 9), light(color, 0.75)),
            ]),
        ),
      };
    case 'notes':
      return {
        front: drift(
          p,
          {
            n: 7,
            seed: 'notes',
            from: 300,
            to: -360,
            spread: 500,
            gap: 270,
            sway: 40,
            size: [1, 1.4],
          },
          (i) => prop(k, 'note', i % 2 ? color : k.c.accent),
        ),
      };
    case 'confetti':
      return {
        front: [
          ...drift(
            p,
            {
              n: 30,
              seed: 'confetti',
              from: -480,
              to: 330,
              spread: 700,
              gap: 170,
              sway: 60,
              spin: 720,
              size: [1.3, 2],
            },
            (i) =>
              i % 4
                ? cel(thin, 'M-14 -9H14V9H-14Z', CONFETTI[i % 5]!)
                : cel(thin, ell(0, 0, 11), CONFETTI[i % 5]!),
          ),
        ],
      };
    case 'petals':
      return {
        front: drift(
          p,
          {
            n: 16,
            seed: 'petals',
            from: -470,
            to: 340,
            spread: 690,
            gap: 190,
            sway: 90,
            spin: 300,
            size: [1.1, 1.8],
          },
          (i) =>
            i % 5
              ? cel(thin, 'M0 -24C22 -20 24 14 0 26C-24 14 -22 -20 0 -24Z', color)
              : [group(blossom(k, color, '#ffd84d'), { scale: 0.7 })],
        ),
      };
    case 'snow':
      return {
        front: drift(
          p,
          {
            n: 20,
            seed: 'snow',
            from: -470,
            to: 340,
            spread: 700,
            gap: 170,
            sway: 50,
            size: [0.9, 1.9],
          },
          () => cel(thin, ell(0, 0, 15), color),
        ),
      };
    case 'bubbles':
      return {
        front: drift(
          p,
          {
            n: 12,
            seed: 'bubbles',
            from: 330,
            to: -420,
            spread: 600,
            gap: 220,
            sway: 40,
            size: [0.5, 1.4],
          },
          () => [
            { type: 'path', d: ell(0, 0, 36), fill: color, opacity: 0.45 },
            { type: 'path', d: ell(0, 0, 36), stroke: k.c.line, width: k.o * 0.7 },
            fill(ell(-13, -14, 8, 6), WHITE),
          ],
        ),
      };
    case 'sweat':
      return {
        front: [-1, 1].flatMap((s) =>
          [0, 1, 2].map((i) => {
            const t = frac(p * 2 + i / 3);
            return group(prop(k, 'sweat', color), {
              x: s * (270 + t * 130 + i * 8),
              y: -200 + i * 66 - Math.sin(t * Math.PI) * 70,
              rotate: s * (48 + i * 16),
              scale: Math.min(1, t * 5, (1 - t) * 5) * 0.72 + 0.02,
            });
          }),
        ),
      };
    case 'question':
      return {
        front: [
          [-390, -170, -14],
          [390, -190, 14],
          [-500, 60, -22],
          [500, 40, 20],
          [-270, -340, -6],
          [280, -350, 8],
        ].map(([x, y, a], i) =>
          group(prop(k, 'question', i % 2 ? color : k.c.accent), {
            x,
            y: y! + wave(p, 1, i * 0.23) * 20,
            rotate: a! + wave(p, 1, i * 0.31) * 8,
            scale: i < 2 ? 1.7 : 1.15,
          }),
        ),
      };
    case 'dice':
      return {
        front: drift(
          p,
          {
            n: 9,
            seed: 'dice',
            from: -500,
            to: 340,
            spread: 650,
            gap: 230,
            sway: 16,
            spin: 540,
            size: [0.9, 1.4],
          },
          (i) => prop(k, i % 2 ? 'd6' : 'd20', i % 2 ? WHITE : color),
        ),
      };
    case 'magic': {
      const ring = (r: number, w: number) => line(k, ell(0, 0, r), w, color);
      const tri = (n: number, r: number, turn: number) =>
        `M${Array.from({ length: n }, (_, i) => {
          const a = ((i / n) * 360 + turn - 90) * (Math.PI / 180);
          return `${num(Math.cos(a) * r)} ${num(Math.sin(a) * r)}`;
        }).join('L')}Z`;
      return {
        back: [
          group(
            [
              { type: 'path', d: ell(0, 0, 400), fill: color, opacity: 0.16 },
              ring(400, 1),
              ring(350, 0.6),
              line(k, tri(3, 350, 0) + tri(3, 350, 180), 0.7, color),
              ring(200, 0.6),
              ...Array.from({ length: 12 }, (_, i) =>
                group([line(k, 'M0 -388V-362M-9 -375H9', 0.5, color)], { rotate: i * 30 }),
              ),
            ],
            { y: -20, rotate: p * 60 },
          ),
        ],
        front: drift(p, { n: 6, seed: 'magic', from: 300, to: -340, spread: 480, gap: 280 }, () =>
          cel(thin, starPath(46, 4, 0.4), light(color, 0.4)),
        ),
      };
    }
    case 'spotlight':
      return {
        back: [
          { type: 'path', d: 'M-90 -520H90L420 330H-420Z', fill: color, opacity: 0.62 },
          { type: 'path', d: 'M-50 -520H50L260 330H-260Z', fill: WHITE, opacity: 0.4 },
        ],
      };
    case 'eyes':
      return {
        back: [
          ...cel(
            k,
            'M-560 320C-640 100 -560 -200 -380 -300C-200 -430 200 -430 380 -300C560 -200 640 100 560 320Z',
            '#2a2438',
          ),
          ...(
            [
              [-420, -60, 1],
              [430, -90, 1.15],
              [-470, 140, 0.8],
              [480, 130, 0.75],
              [-330, -240, 0.75],
              [340, -260, 0.7],
            ] as const
          ).map(([x, y, s], i) => {
            const open = Math.abs(wave(p, 1, i * 0.17)) > 0.16 ? 1 : 0.12;
            return group(
              cel(k, 'M-64 0Q0 -58 64 0Q0 58 -64 0Z', WHITE, [
                fill(ell(-Math.sign(x) * 10, 4, 25), color),
                fill(ell(-Math.sign(x) * 10, 4, 8, 20), '#1b1622'),
              ]),
              { x, y, scale: s, stretch: open, rotate: x < 0 ? 10 : -10 },
            );
          }),
        ],
      };
    case 'tentacles':
      return {
        back: pair([
          ...[
            [300, 1.25, 0],
            [440, 1, 0.3],
            [580, 0.8, 0.6],
          ].flatMap(([x, s, at]) => {
            const b = wave(p, 1, at) * 34;
            const d = `M0 60C${num(40 + b)} -80 ${num(-70 + b)} -190 ${num(20 + b)} -290C${num(70 + b)} -350 ${num(130 + b)} -300 ${num(96 + b)} -250`;
            return [
              group(
                [
                  ...tube(k, d, color, 58),
                  ...[0, 1, 2, 3].map((i) =>
                    fill(ell(8 + b * i * 0.28 - i * 8, 0 - i * 66, 9, 12), light(color, 0.5)),
                  ),
                ],
                { x, y: 330, scale: s },
              ),
            ];
          }),
        ]),
      };
    case 'souls':
      return {
        back: drift(
          p,
          {
            n: 6,
            seed: 'souls',
            from: 280,
            to: -400,
            spread: 520,
            gap: 300,
            sway: 50,
            size: [1.1, 1.7],
          },
          () => [group(prop(k, 'ghost', color), { opacity: 0.86 })],
        ),
      };
    case 'crack':
      return {
        front: [
          line(
            k,
            'M-720 -90L-560 -130L-520 -40L-390 -110L-350 -190M-560 -130L-590 -270L-480 -340L-470 -440M-520 -40L-600 90L-500 190M720 40L590 10L560 130L430 90M590 10L640 -130L520 -190L560 -330L480 -440M560 130L640 260',
            0.7,
            color,
          ),
          fill(
            'M-560 -130L-520 -40L-470 -90ZM590 10L560 130L520 60ZM-590 -270L-480 -340L-520 -250Z',
            color,
          ),
        ],
      };
  }
}
