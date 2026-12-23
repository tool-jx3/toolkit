/**
 * 臉、耳朵、眼睛、眉毛、嘴巴、臉紅與臉上的東西。
 * 座標：臉的中心是 (0, 0)、寬約 500，眼睛在 (±126, 44)、嘴在 (0, 130)、下巴約 206。
 */
import type { Shape } from '@/core/vector';
import { mix } from '@/core/vector/kit';
import {
  cel,
  dark,
  ell,
  fill,
  group,
  heartPath,
  ink,
  line,
  type Pen,
  pair,
  starPath,
  WHITE,
} from './brush';
import type { Look, Mood } from './parts';

const FACE_PATH: Record<Look['face'], string> = {
  round:
    'M-240 -60C-252 40 -256 108 -208 158C-164 200 -74 207 0 207C74 207 164 200 208 158C256 108 252 40 240 -60C224 -236 104 -282 0 -282C-104 -282 -224 -236 -240 -60Z',
  mochi:
    'M-238 -60C-254 20 -280 84 -254 138C-222 204 -90 212 0 212C90 212 222 204 254 138C280 84 254 20 238 -60C224 -236 104 -282 0 -282C-104 -282 -224 -236 -238 -60Z',
  slim: 'M-236 -60C-244 40 -238 100 -188 152C-134 204 -64 220 0 220C64 220 134 204 188 152C238 100 244 40 236 -60C224 -236 104 -282 0 -282C-104 -282 -224 -236 -236 -60Z',
  boxy: 'M-240 -60C-248 30 -250 80 -244 120C-236 190 -180 206 0 206C180 206 236 190 244 120C250 80 248 30 240 -60C224 -236 104 -282 0 -282C-104 -282 -224 -236 -240 -60Z',
  chin: 'M-240 -60C-250 40 -240 92 -182 146C-124 194 -54 222 0 226C54 222 124 194 182 146C240 92 250 40 240 -60C224 -236 104 -282 0 -282C-104 -282 -224 -236 -240 -60Z',
};

export function ears(k: Pen, look: Look): Shape[] {
  const skin = k.c.skin;
  switch (look.ear) {
    case 'human':
      return pair([
        ...cel(k, 'M236 -10C262 -40 306 -30 304 18C302 66 262 92 234 78Z', skin),
        line(k, 'M262 12C274 4 282 16 272 34', 0.6),
      ]);
    case 'elf':
      return pair([
        ...cel(k, 'M230 -14C272 -58 352 -92 420 -92C404 -14 326 78 232 80Z', skin),
        line(k, 'M262 22C296 -4 326 -28 356 -44', 0.65),
      ]);
    case 'fin':
      return pair([
        ...cel(
          k,
          'M228 -24C284 -74 340 -104 400 -110C388 -84 384 -66 390 -46C368 -34 362 -16 368 8C340 14 330 34 332 58C290 56 254 70 228 86Z',
          k.c.accent,
        ),
        line(k, 'M262 8L348 -66M262 24L336 -8M260 40L302 36', 0.6),
      ]);
    default:
      return [];
  }
}

/* ---------- 眼睛 ---------- */

/** 眼眶（右眼；左眼左右相反） */
const EYE_PATH: Record<Look['shape'], string> = {
  round: ell(0, 0, 70, 78),
  tall: ell(0, 0, 60, 88),
  wide: ell(0, 4, 82, 72),
  droop:
    'M-68 -20C-60 -72 -10 -80 28 -62C66 -42 80 4 70 36C58 76 14 84 -20 74C-62 60 -76 22 -68 -20Z',
  cat: 'M-70 14C-72 -26 -40 -58 -6 -66C30 -76 66 -82 76 -64C82 -26 78 30 46 60C16 84 -28 80 -50 60C-64 46 -70 32 -70 14Z',
  lid: 'M-74 -40C-40 -48 40 -48 74 -40C80 4 66 78 0 78C-66 78 -80 4 -74 -40Z',
  bean: ell(0, 10, 52, 60),
  square: 'M-46 -70H46Q68 -70 68 -44V44Q68 74 40 74H-40Q-68 74 -68 44V-44Q-68 -70 -46 -70Z',
};
const swirl = (r: number): string => {
  let d = 'M0 0';
  for (let i = 1; i <= 30; i++) {
    const a = i * 0.58;
    const q = (r * i) / 30;
    d += `L${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`;
  }
  return d;
};
/** 眼睛裡面（flip：畫在左邊，打亮的點要留在同一側） */
function iris(k: Pen, look: Look, top: string, low: string, flip: boolean): Shape[] {
  const { line: ln } = k.c;
  const s = flip ? -1 : 1;
  const band = fill('M-90 -100H90V-58C50 -44 -50 -44 -90 -58Z', WHITE);
  const base = [fill('M-100 -100H100V100H-100Z', top), fill(ell(0, 74, 84, 54), low)];
  switch (look.iris) {
    case 'plain':
      return [fill('M-100 -100H100V100H-100Z', top), fill(ell(-28 * s, -34, 20, 24), WHITE)];
    case 'layers':
      return [
        fill('M-100 -100H100V100H-100Z', dark(top, 0.45)),
        fill(ell(0, 58, 96, 78), top),
        fill(ell(0, 84, 80, 52), low),
        band,
      ];
    case 'shiny':
      return [
        ...base,
        fill(ell(-24 * s, -34, 25, 28), WHITE),
        fill(ell(28 * s, 26, 12, 14), WHITE),
        fill(ell(-34 * s, 20, 7, 8), WHITE),
      ];
    case 'pupil':
      return [...base, fill(ell(0, 4, 22, 32), ln), band];
    case 'slit':
      return [...base, fill('M0 -52C16 -20 16 28 0 60C-16 28 -16 -20 0 -52Z', ln), band];
    case 'ring':
      return [...base, line(k, ell(0, 6, 28, 32), 0.75, dark(top, 0.5)), band];
    case 'star':
      return [...base, fill(starPath(40, 5, 0.46, 0, 6), WHITE)];
    case 'heart':
      return [...base, fill(heartPath(32, 0, 8), WHITE)];
    case 'flower':
      return [
        ...base,
        ...[0, 72, 144, 216, 288].map((r) =>
          group([fill(ell(0, -21, 12, 16), WHITE)], { rotate: r, y: 6 }),
        ),
        fill(ell(0, 6, 9), low),
      ];
    case 'cross':
      return [...base, fill('M-10 -34H10V-4H38V16H10V46H-10V16H-38V-4H-10Z', WHITE)];
    case 'button':
      return [
        fill('M-100 -100H100V100H-100Z', ln),
        fill(ell(0, 84, 70, 40), top),
        fill(ell(-22 * s, -32, 21, 24), WHITE),
        fill(ell(24 * s, 20, 9), WHITE),
      ];
    default:
      return [...base, band];
  }
}
/** 睫毛與雙眼皮（右眼；往 +x 是外側） */
function lashes(k: Pen, look: Look): Shape[] {
  switch (look.lash) {
    case 'crease':
      return [
        ink(k, [
          [-62, -88, 0.8],
          [-10, -112, 1],
          [44, -100, 1],
          [92, -58, 0.7],
        ]),
      ];
    case 'wing':
      return [
        ink(k, [
          [34, -72, 0.6],
          [70, -58, 1.5],
          [104, -62, 0.4],
        ]),
      ];
    case 'three':
      return [
        ink(k, [
          [52, -54, 1.2],
          [92, -74, 0.4],
        ]),
        ink(k, [
          [64, -34, 1.2],
          [104, -44, 0.4],
        ]),
        ink(k, [
          [30, -70, 1.2],
          [58, -98, 0.4],
        ]),
      ];
    case 'under':
      return [
        ink(k, [
          [-62, -88, 0.8],
          [-10, -112, 1],
          [44, -100, 1],
          [92, -58, 0.7],
        ]),
        ink(k, [
          [36, 70, 1],
          [54, 96, 0.4],
        ]),
        ink(k, [
          [58, 50, 1],
          [82, 70, 0.4],
        ]),
      ];
    case 'bold':
      return [
        ink(k, [
          [-64, -46, 1],
          [-20, -80, 2],
          [34, -76, 2.3],
          [86, -40, 1.6],
          [106, -34, 0.5],
        ]),
      ];
    default:
      return [];
  }
}
/** 一隻眼睛（右眼的座標；flip 是左眼，外面會左右相反） */
function eye(k: Pen, look: Look, kind: Mood['eyeL'], flip: boolean): Shape[] {
  const { c } = k;
  /* 左邊畫面上的眼睛用 eye，右邊用 eyeR */
  const [top, low] = flip ? [c.eye, c.eye2] : [c.eyeR, c.eyeR2];
  const d = EYE_PATH[look.shape];
  const lash = lashes(k, look);
  const whole = (inside: Shape[]): Shape[] => cel(k, d, WHITE, inside);
  const lid = (cut: string, stroke: string): Shape[] => [
    group([...whole(iris(k, look, top, low, flip))], { clip: cut }),
    line(k, stroke, 1.25),
  ];
  switch (kind) {
    case 'half':
      return [
        ...lid('M-140 -14Q0 -26 140 -14V140H-140Z', 'M-78 -12Q0 -26 82 -12'),
        ink(k, [
          [-54, -62, 0.6],
          [0, -76, 0.9],
          [58, -62, 0.6],
        ]),
      ];
    case 'glare':
      return lid('M-140 26L140 -58V140H-140Z', 'M-80 8L86 -42');
    case 'sleepy':
      return lid('M-140 -46Q0 -20 140 30V140H-140Z', 'M-78 -34Q0 -20 82 10');
    case 'wide':
      return [...whole([fill(ell(0, 0, 26, 30), top), fill(ell(0, 0, 11, 13), c.line)]), ...lash];
    case 'teary':
      return [
        ...whole([
          fill('M-100 -100H100V100H-100Z', top),
          fill(ell(0, 80, 92, 52), low),
          fill(ell(-22, -30, 28, 30), WHITE),
          fill(ell(30, 6, 13, 15), WHITE),
          fill(
            'M-90 46C-66 30 -52 60 -28 46C-6 32 8 62 32 46C52 34 66 56 90 44V100H-90Z',
            '#dff2ff',
          ),
        ]),
        ...lash,
      ];
    case 'dead':
      return [
        ...whole([
          fill('M-100 -100H100V100H-100Z', mix(top, '#4a4a5e', 0.55)),
          fill(ell(0, 74, 84, 54), mix(low, '#6a6a80', 0.6)),
        ]),
        ...lash,
      ];
    case 'sparkle':
      return [
        ...whole([
          fill('M-100 -100H100V100H-100Z', top),
          fill(ell(0, 74, 84, 54), low),
          group(
            [
              fill(
                'M0 -46C5 -14 14 -5 44 0C14 5 5 14 0 46C-5 14 -14 5 -44 0C-14 -5 -5 -14 0 -46Z',
                WHITE,
              ),
            ],
            { x: flip ? 14 : -14, y: -18 },
          ),
          fill(ell(flip ? -30 : 30, 30, 13), WHITE),
        ]),
        ...lash,
      ];
    case 'closed':
      return [
        ink(k, [
          [-66, 4, 1],
          [-30, 32, 1.3],
          [24, 34, 1.3],
          [66, 6, 1],
        ]),
        ...(look.lash === 'none'
          ? []
          : [
              ink(k, [
                [54, 18, 1],
                [80, 34, 0.4],
              ]),
              ink(k, [
                [28, 34, 1],
                [44, 56, 0.4],
              ]),
            ]),
      ];
    case 'happy':
      return [
        ink(k, [
          [-66, 36, 1],
          [-34, -8, 1.35],
          [0, -22, 1.4],
          [34, -8, 1.35],
          [66, 36, 1],
        ]),
      ];
    case 'squeeze':
      return [line(k, 'M54 -40L-44 4L54 46', 1.25)];
    case 'line':
      return [line(k, 'M-58 10H58', 1.3)];
    case 'white':
      return whole([]);
    case 'dot':
      return [fill(ell(0, 14, 22, 26), c.line)];
    case 'spiral':
      return [line(k, swirl(68), 0.8)];
    case 'heart':
      return cel(k, heartPath(74, 0, 2), '#ff5f86', [fill(ell(-32, -30, 17, 13), '#ffd3de')]);
    case 'star':
      return cel(k, starPath(86, 5, 0.52, 0, 6), '#ffd84d', [
        fill(ell(-14, -22, 16, 12), '#fff6cf'),
      ]);
    case 'x':
      return [line(k, 'M-42 -36L42 48M42 -36L-42 48', 1.25)];
    default:
      return [...whole(iris(k, look, top, low, flip)), ...lash];
  }
}
/** 兩隻眼睛；t 是轉頭（-1～1），往那邊看時近的那隻大一點 */
export function eyes(k: Pen, look: Look, mood: Mood, t: number, size: number): Shape[] {
  const at = (side: -1 | 1): Shape =>
    group(eye(k, look, side < 0 ? mood.eyeL : mood.eyeR, side < 0), {
      x: side * 126 + t * 34,
      y: 44,
      mirror: side < 0,
      scale: size * (1 - side * t * 0.09),
    });
  return [at(-1), at(1)];
}

/* ---------- 眉毛 ---------- */
export function brows(k: Pen, mood: Mood, t: number): Shape[] {
  const both = (r: Shape[], l = r): Shape[] => [
    group([group(l, { x: 146, y: -132, mirror: false })], { mirror: true, x: t * 28 }),
    group([group(r, { x: 146, y: -132 })], { x: t * 28 }),
  ];
  const soft = [
    ink(k, [
      [-36, -8, 1.1],
      [0, -4, 1.1],
      [38, 18, 0.8],
    ]),
  ];
  switch (mood.brow) {
    case 'soft':
      return both(soft);
    case 'arc':
      return both([
        ink(k, [
          [-40, 10, 0.8],
          [0, -10, 1.1],
          [42, 6, 0.8],
        ]),
      ]);
    case 'worried':
      return both([
        ink(k, [
          [-42, -26, 1.2],
          [-4, -2, 1.2],
          [42, 20, 0.7],
        ]),
      ]);
    case 'angry':
      return both([
        ink(k, [
          [-54, 36, 1.4],
          [-10, 12, 1.4],
          [46, -14, 0.8],
        ]),
      ]);
    case 'flat':
      return both([line(k, 'M-40 6H42', 1.1)]);
    case 'up':
      return both(
        [
          ink(k, [
            [-40, -12, 0.8],
            [0, -36, 1.2],
            [44, -18, 0.8],
          ]),
        ],
        [
          ink(k, [
            [-42, 24, 1.2],
            [0, 14, 1.2],
            [44, 16, 0.8],
          ]),
        ],
      );
    case 'thick':
      return both([
        ink(k, [
          [-46, 8, 1.6],
          [0, -4, 2.1],
          [48, 8, 0.8],
        ]),
      ]);
    case 'dots':
      return both([fill(ell(-4, 0, 19, 13), k.c.line)]);
    case 'wavy':
      return both([
        ink(k, [
          [-48, 2, 0.8],
          [-22, -12, 1.1],
          [2, 4, 1.1],
          [26, -8, 1.1],
          [48, 4, 0.8],
        ]),
      ]);
    default:
      return [];
  }
}

/* ---------- 嘴巴（中心在 (0, 0)） ---------- */
const TONGUE = '#ff9aa8';
function mouthShapes(k: Pen, m: Mood['mouth']): Shape[] {
  const { c } = k;
  const tongue = (y: number, rx = 40): Shape => fill(ell(0, y, rx, 26), TONGUE);
  switch (m) {
    case 'cat':
      return [
        ink(k, [
          [-60, -10, 1],
          [-50, 14, 1.1],
          [-26, 12, 1.1],
          [0, -4, 1.15],
          [26, 12, 1.1],
          [50, 12, 1.1],
          [62, -4, 1],
        ]),
      ];
    case 'smile':
      return [
        ink(k, [
          [-46, -8, 0.9],
          [-20, 12, 1.2],
          [20, 12, 1.2],
          [46, -8, 0.9],
        ]),
      ];
    case 'flat':
      return [line(k, 'M-32 2H32', 1.05)];
    case 'frown':
      return [
        ink(k, [
          [-42, 14, 0.9],
          [-18, -6, 1.2],
          [18, -6, 1.2],
          [42, 14, 0.9],
        ]),
      ];
    case 'open':
      return cel(
        k,
        'M-46 -18C-16 -10 16 -10 46 -18C50 22 26 46 0 46C-26 46 -50 22 -46 -18Z',
        c.mouth,
        [tongue(46)],
      );
    case 'laugh':
      return cel(
        k,
        'M-78 -28C-30 -16 30 -16 78 -28C86 30 46 62 0 62C-46 62 -86 30 -78 -28Z',
        c.mouth,
        [fill('M-90 -40H90V-14C40 -4 -40 -4 -90 -14Z', WHITE), tongue(60, 50)],
      );
    case 'grin':
      return cel(
        k,
        'M-70 -20C-24 -10 24 -10 70 -20C72 14 44 38 0 38C-44 38 -72 14 -70 -20Z',
        WHITE,
        [line(k, 'M-76 8Q0 18 76 8M-24 -20V44M24 -20V44', 0.45)],
      );
    case 'smirk':
      return [
        ink(k, [
          [-38, 8, 0.9],
          [-6, 14, 1.2],
          [28, 4, 1.2],
          [52, -22, 0.8],
        ]),
      ];
    case 'fang':
      return [
        ...cel(k, 'M-50 -16C-18 -6 18 -6 50 -16C52 22 26 42 0 42C-26 42 -52 22 -50 -16Z', c.mouth, [
          tongue(44),
          fill('M14 -20L42 -20L30 14Z', WHITE),
        ]),
      ];
    case 'tongue':
      return [
        ...cel(k, 'M-2 6H40V26C40 50 -2 50 -2 26Z', TONGUE, [
          line(k, 'M19 8V28', 0.4, dark(TONGUE, 0.2)),
        ]),
        ink(k, [
          [-50, -10, 0.9],
          [-22, 8, 1.2],
          [20, 8, 1.2],
          [52, -10, 0.9],
        ]),
      ];
    case 'o':
      return cel(k, ell(0, 6, 20, 24), c.mouth);
    case 'pout':
      return [
        ink(k, [
          [-16, -18, 0.9],
          [16, -8, 1.2],
          [-6, 4, 1.2],
          [18, 14, 1.2],
          [-16, 28, 0.9],
        ]),
      ];
    case 'wavy':
      return [
        ink(k, [
          [-58, 4, 0.8],
          [-38, -10, 1.1],
          [-14, 10, 1.1],
          [12, -8, 1.1],
          [36, 10, 1.1],
          [58, -4, 0.8],
        ]),
      ];
    case 'zigzag':
      return [line(k, 'M-60 8L-36 -10L-12 10L12 -10L36 10L60 -8', 1)];
    case 'shout':
      return cel(
        k,
        'M-52 -26C-20 -34 20 -34 52 -26C66 8 64 44 54 58C20 66 -20 66 -54 58C-64 44 -66 8 -52 -26Z',
        c.mouth,
        [fill('M-70 -44H70V-14H-70Z', WHITE), tongue(62, 46)],
      );
    case 'gasp':
      return cel(
        k,
        'M0 -26C28 -26 38 4 38 26C38 48 20 56 0 56C-20 56 -38 48 -38 26C-38 4 -28 -26 0 -26Z',
        c.mouth,
        [tongue(56, 34)],
      );
    case 'cry':
      return cel(
        k,
        'M-60 30C-54 -10 -26 -26 0 -26C26 -26 54 -10 60 30C44 44 24 30 0 30C-24 30 -44 44 -60 30Z',
        c.mouth,
        [tongue(38, 38)],
      );
    case 'drool':
      return [
        ...cel(k, 'M-46 -14C-16 -6 16 -6 46 -14C48 20 26 38 0 38C-26 38 -48 20 -46 -14Z', c.mouth, [
          tongue(40),
        ]),
        ...cel(
          { ...k, o: k.o * 0.7 },
          'M34 12C30 30 26 44 28 56C32 70 50 68 50 54C50 40 44 26 42 6Z',
          '#cdeaff',
        ),
      ];
    case 'puff':
      return [
        line(k, 'M-12 2H12', 1.1),
        ink(k, [
          [-86, -22, 0.5],
          [-104, 4, 0.9],
          [-90, 30, 0.5],
        ]),
        ink(k, [
          [86, -22, 0.5],
          [104, 4, 0.9],
          [90, 30, 0.5],
        ]),
      ];
    case 'kiss':
      return [
        ink(k, [
          [-10, -16, 0.9],
          [14, -8, 1.2],
          [-2, 4, 1.1],
          [14, 14, 1.2],
          [-10, 24, 0.9],
        ]),
        fill(heartPath(17, 52, -8), '#ff5f86'),
      ];
    case 'teeth':
      return cel(k, 'M-60 -16C-66 0 -66 14 -60 30H60C66 14 66 0 60 -16Z', WHITE, [
        line(k, 'M-70 7H70M-36 -20V34M-12 -20V34M12 -20V34M36 -20V34', 0.45),
      ]);
    case 'chew':
      return [
        ink(k, [
          [-34, 4, 0.9],
          [-12, -6, 1.2],
          [8, 8, 1.2],
          [34, -2, 0.9],
        ]),
        fill(ell(52, 14, 6), dark(c.skin, 0.4)),
        fill(ell(-50, 20, 5), dark(c.skin, 0.4)),
      ];
    case 'triangle':
      return cel(k, 'M-34 26L0 -20L34 26Z', c.mouth);
    default:
      return [];
  }
}
export const mouth = (k: Pen, mood: Mood, t: number): Shape[] => [
  group(mouthShapes(k, mood.mouth), { x: t * 40, y: 134 }),
];

/* ---------- 臉、臉紅、臉上的東西 ---------- */

/** 一個人自己的特徵 */
function details(k: Pen, look: Look, t: number): Shape[] {
  const has = (d: Look['details'][number]): boolean => look.details.includes(d);
  const { c } = k;
  const out: Shape[] = [];
  if (has('beard'))
    out.push(
      fill(
        'M-260 60C-200 84 -120 84 -86 100C-40 92 40 92 86 100C120 84 200 84 260 60V240H-260Z',
        mix(c.skin, c.hair, 0.55),
      ),
    );
  if (has('freckles'))
    for (const s of [-1, 1])
      for (const [x, y] of [
        [150, 118],
        [176, 132],
        [200, 116],
      ] as const)
        out.push(fill(ell(s * x, y, 6), mix(c.skin, '#a8623c', 0.55)));
  if (has('nose'))
    out.push(
      ink(k, [
        [-7, 88, 0.6],
        [0, 94, 0.9],
        [7, 88, 0.6],
      ]),
    );
  if (has('mole')) out.push(fill(ell(62, 132, 6.5), c.line));
  if (has('scar'))
    out.push(
      line(k, 'M-212 84L-160 158', 0.75, '#c96a6a'),
      line(k, 'M-206 122L-178 104M-190 146L-162 128', 0.55, '#c96a6a'),
    );
  if (has('stitch'))
    out.push(
      line(k, 'M150 150L222 104', 0.6),
      line(k, 'M160 128L172 152M182 114L194 138M204 100L216 124', 0.5),
    );
  if (has('whiskers'))
    for (const s of [-1, 1])
      out.push(line(k, `M${s * 164} 112L${s * 226} 100M${s * 164} 132L${s * 226} 134`, 0.65));
  if (has('paintheart')) out.push(fill(heartPath(22, -190, 122), c.accent));
  if (has('paintstar')) out.push(fill(starPath(28, 5, 0.5, 190, 124), c.accent));
  if (has('painttri')) out.push(...pair([fill('M176 104L214 104L195 150Z', c.accent)]));
  if (has('barcode'))
    out.push(
      ...[0, 9, 15, 26, 33, 42].map((x, i) =>
        fill(`M${168 + x} 108h${i % 2 ? 6 : 3}v34h-${i % 2 ? 6 : 3}Z`, c.line),
      ),
    );
  if (has('plaster'))
    out.push(
      group(
        [
          ...cel(
            { ...k, o: k.o * 0.6 },
            'M-34 -14H34Q46 -14 46 0Q46 14 34 14H-34Q-46 14 -46 0Q-46 -14 -34 -14Z',
            '#f3cfa0',
          ),
          fill('M-13 -12H13V12H-13Z', '#fbe7c9'),
        ],
        { x: 186, y: 126, rotate: -24 },
      ),
    );
  return [group(out, { x: t * 20 })];
}
function blush(k: Pen, mood: Mood, t: number): Shape[] {
  const { c } = k;
  const deep = mix(c.blush, '#ff6b7d', 0.45);
  const cheeks = pair([fill(ell(194, 128, 66, 48), c.blush)]);
  const hatch = pair([line(k, 'M164 140L180 108M188 142L204 110M212 144L228 112', 0.5, deep)]);
  const kinds: Record<Mood['blush'], Shape[]> = {
    none: [],
    soft: cheeks,
    lines: hatch,
    both: [...cheeks, ...hatch],
    heavy: [
      fill(
        'M-270 96C-170 66 -90 78 0 88C90 78 170 66 270 96V150C170 184 90 160 0 152C-90 160 -170 184 -270 150Z',
        mix(c.blush, '#ff8f9d', 0.45),
      ),
      line(k, 'M-34 136L-20 106M-6 138L8 108M22 138L36 108', 0.5, deep),
      ...hatch,
    ],
    swirl: pair([group([line({ ...k }, swirl(40), 0.6, deep)], { x: 196, y: 128 })]),
  };
  return [group(kinds[mood.blush], { x: t * 16 })];
}
const TEAR = '#a9dcff';
/** 蓋在臉上、眼睛下面的（臉色發青、陰影、眼淚） */
function under(k: Pen, mood: Mood): Shape[] {
  const has = (m: Mood['marks'][number]): boolean => mood.marks.includes(m);
  const out: Shape[] = [];
  if (has('gloom'))
    out.push(
      fill('M-280 -300H280V24C160 -4 -160 -4 -280 24Z', mix(k.c.skin, '#7f93d6', 0.5)),
      line(k, 'M96 -70V4M128 -70V28M160 -70V10M192 -70V20', 0.4, '#5a68ad'),
    );
  if (has('shadow'))
    out.push(fill('M-280 -300H280V84C160 104 -160 104 -280 84Z', mix(k.c.skin, '#332e48', 0.62)));
  return out;
}
export function over(k: Pen, mood: Mood, t: number): Shape[] {
  const has = (m: Mood['marks'][number]): boolean => mood.marks.includes(m);
  const { c } = k;
  const thin = { ...k, o: k.o * 0.75 };
  const out: Shape[] = [];
  if (has('stream'))
    out.push(
      ...pair(
        cel(
          thin,
          'M84 104C88 150 82 186 88 228C108 240 146 240 166 228C172 186 164 150 170 104C146 122 108 122 84 104Z',
          TEAR,
          [fill('M104 100H120V250H104ZM140 100H148V250H140Z', '#e4f5ff')],
        ),
      ),
    );
  if (has('tear'))
    out.push(
      ...pair(
        cel(
          thin,
          'M196 84C216 112 226 128 220 146C212 164 184 164 178 146C174 128 184 110 196 84Z',
          TEAR,
          [fill(ell(192, 140, 6, 9), WHITE)],
        ),
      ),
    );
  if (has('nosebleed')) out.push(line(k, 'M10 92C12 108 6 116 12 142', 0.95, '#e0394f'));
  if (has('dirt'))
    out.push(
      line(
        k,
        'M-222 116L-190 100M-216 136L-176 116M-200 148L-172 134',
        0.6,
        mix(c.skin, '#4a3d3a', 0.65),
      ),
      line(k, 'M172 -40L206 -56M176 -20L214 -38', 0.6, mix(c.skin, '#4a3d3a', 0.65)),
    );
  if (has('soul'))
    out.push(
      ...cel(
        thin,
        'M20 142C60 150 96 128 112 92C126 56 168 40 196 62C226 88 214 132 178 146C130 164 72 172 20 142Z',
        '#eef6ff',
      ),
      fill(ell(166, 92, 6, 8), c.line),
      fill(ell(190, 98, 6, 8), c.line),
      line(thin, 'M170 114Q178 120 184 116', 0.7),
    );
  return [group(out, { x: t * 24 })];
}
export const facePath = (look: Look): string => FACE_PATH[look.face];
export const face = (k: Pen, look: Look, mood: Mood, t: number): Shape[] =>
  cel(k, facePath(look), k.c.skin, [
    ...blush(k, mood, t),
    ...details(k, look, t),
    ...under(k, mood),
  ]);
