/** 頭：臉、五官、頭髮、耳朵與角、帽子、臉上戴的。臉稍微朝左（看著游標的尖端） */
import type { Colors, FaceId, Look } from './parts';
import {
  and,
  blend,
  blob,
  chain,
  ell,
  flipX,
  from,
  grow,
  lightOf,
  limb,
  line,
  lineOf,
  type Mask,
  N,
  or,
  type Pix,
  poly,
  rect,
  shadeOf,
  shift,
  stamp,
  sub,
} from './pix';

/** 頭的中心 */
export const HX = 39;
const SKULL = () => ell(38, 33.5, 12, 10.3);
/** 頭髮的外形（帽子也照著它蓋） */
export const CAP = () => ell(HX, 28.5, 14.6, 13.6);
/** 某一條折線的上面（x 從左到右） */
const above = (...p: number[]): Mask =>
  from((x, y) => {
    for (let i = 0; i + 3 < p.length; i += 2) {
      const [x0, y0, x1, y1] = [p[i]!, p[i + 1]!, p[i + 2]!, p[i + 3]!];
      if (x >= x0 && x <= x1) return y <= y0 + ((y1 - y0) * (x - x0)) / Math.max(0.001, x1 - x0);
    }
    return false;
  });
/** 頭髮上的一道亮光 */
const shine = (m: Mask, cy = 24): Mask =>
  and(m, sub(ell(HX, cy + 7, 11.5, 9), ell(HX, cy + 9, 12, 9), rect(38, 0, 3, N)));

/* ---------- 後面的頭髮 ---------- */
export function backHair(p: Pix, look: Look, c: Colors): void {
  const h = c.hair;
  const dark = blend(h, '#2b1f4d', 0.16);
  const o = { shade: 2, light: 0 };
  const both = (m: Mask) => or(m, flipX(m, HX));
  const base = or(CAP(), ell(HX, 33, 14.4, 10));
  const draw = (m: Mask, color = dark) => p.part(m, color, o);
  switch (look.back) {
    case 'none':
      return;
    case 'short':
      draw(or(CAP(), ell(HX, 34, 13.6, 8)));
      return;
    case 'bob':
      draw(or(base, blob(24, 28, 54, 28, 55, 40, 51, 45, 27, 45, 23, 40)));
      return;
    case 'long':
      draw(or(base, blob(24, 28, 54, 28, 56, 44, 54, 54, 46, 55, 32, 55, 24, 54, 22, 44)));
      p.paint(line(27, 44, 26, 53), shadeOf(dark)).paint(line(51, 42, 52, 53), shadeOf(dark));
      return;
    case 'very-long':
      draw(or(base, blob(24, 28, 54, 28, 57, 46, 58, 59, 50, 60, 28, 60, 20, 59, 21, 46)));
      p.paint(line(26, 44, 24, 57), shadeOf(dark)).paint(line(53, 42, 54, 57), shadeOf(dark));
      return;
    case 'twin':
      draw(or(CAP(), ell(HX, 33, 13.4, 8)));
      draw(chain([24, 22, 2.2], [20, 29, 4.2], [18.5, 39, 4.2], [20.5, 49, 1.2]), h);
      draw(chain([54, 22, 2.2], [58, 29, 4], [59, 39, 4], [57, 50, 1.2]), h);
      p.part(both(rect(23, 20, 3, 4)), c.accent, { shade: 1 });
      return;
    case 'low-twin':
      draw(base);
      draw(chain([26, 40, 2.4], [22, 46, 3.4], [22, 54, 3], [24, 60, 0.9]), h);
      draw(chain([52, 40, 2.4], [56, 46, 3.4], [56.5, 54, 3], [54, 60, 0.9]), h);
      p.part(or(rect(23, 41, 4, 2), rect(52, 41, 4, 2)), c.accent, { shade: 0 });
      return;
    case 'pony':
      draw(chain([48, 16, 3], [55, 18, 4.4], [58, 28, 4.6], [58, 40, 3.8], [55, 49, 1]), h);
      draw(or(CAP(), ell(HX, 33, 13.4, 8)));
      p.part(ell(49, 17, 2.1), c.accent, { shade: 1 });
      return;
    case 'side-pony':
      draw(or(CAP(), ell(HX, 33, 13.6, 9)));
      draw(chain([52, 28, 3], [57, 34, 4.4], [58, 44, 4], [55, 54, 1]), h);
      p.part(ell(53, 28, 2.1), c.accent, { shade: 1 });
      return;
    case 'braids':
    case 'one-braid': {
      draw(base);
      const braid = (x: number, dx: number) => {
        for (let i = 0; i < 5; i++)
          draw(ell(x + (i % 2) * dx, 41 + i * 3.6, 2.9 - i * 0.12, 2.5), h);
        p.part(rect(x - 1, 58, 3, 1), c.accent, { shade: 0 });
        draw(poly(x - 1.6, 60, x + 1.8, 60, x + 0.1, 63), h);
      };
      if (look.back === 'braids') braid(23, -1);
      braid(55, 1);
      return;
    }
    case 'buns':
      draw(or(CAP(), ell(HX, 33, 13.4, 8)));
      for (const x of [27.5, 50.5]) {
        p.part(ell(x, 15.5, 4.8), h, { shade: 2, light: 1 });
        p.paint(line(x - 2, 16, x, 14, x + 2, 16), shadeOf(h));
      }
      return;
    case 'drills': {
      draw(or(CAP(), ell(HX, 33, 13.4, 8)));
      for (const x of [22.5, 55.5]) {
        const drill = or(...[0, 1, 2, 3, 4].map((i) => ell(x, 30 + i * 5, 4.4 - i * 0.65, 3)));
        draw(drill, h);
        for (let i = 0; i < 5; i++)
          p.paint(and(drill, line(x - 5, 33 + i * 5, x + 5, 30 + i * 5)), shadeOf(h));
        p.part(rect(x - 2, 25, 4, 2), c.accent, { shade: 0 });
      }
      return;
    }
    case 'curly':
      draw(
        or(
          ell(HX, 28, 15.5, 14),
          ...[
            [24, 26],
            [22.5, 33],
            [23, 40],
            [26, 46],
            [54, 26],
            [55.5, 33],
            [55, 40],
            [52, 46],
            [28, 18],
            [50, 18],
            [39, 14],
          ].map(([x, y]) => ell(x!, y!, 4.6)),
        ),
      );
      return;
    case 'wolf':
      draw(
        or(
          base,
          poly(
            24,
            34,
            20,
            42,
            25,
            41,
            22,
            49,
            28,
            46,
            29,
            51,
            50,
            51,
            50,
            46,
            56,
            49,
            53,
            41,
            58,
            42,
            54,
            34,
          ),
        ),
      );
      return;
    case 'flip':
      draw(
        or(
          base,
          blob(24, 28, 54, 28, 55, 39, 60, 45, 53, 47, 46, 44, 32, 44, 25, 47, 18, 45, 23, 39),
        ),
      );
  }
}

/* ---------- 前面的頭髮 ---------- */
const BANG_LINE: Record<Look['bangs'], number[] | null> = {
  bald: null,
  straight: [
    23, 34, 26, 31, 29, 31.5, 30, 30, 33, 31.5, 34, 30, 38, 31.5, 39, 30, 43, 31.5, 44, 30, 48,
    31.5, 51, 32, 55, 35,
  ],
  hime: [23, 36, 27, 30.6, 50, 30.6, 55, 36],
  part: [23, 37, 26, 33, 29, 31, 32, 27, 34, 24, 37, 28, 42, 30.5, 46, 31, 50, 33, 55, 37],
  side: [23, 36, 26, 30, 30, 26, 33, 24, 37, 28, 42, 30, 47, 31.5, 51, 32, 55, 36],
  swept: [23, 33, 27, 32.5, 32, 32.5, 38, 30.5, 43, 27.5, 46, 25, 50, 30, 55, 36],
  spiky: [
    23, 37, 26, 29, 28, 34.5, 31, 28, 33.5, 34, 36.5, 27.5, 39, 33.5, 43, 28, 46, 34, 49, 29, 51,
    36, 55, 32,
  ],
  messy: [
    23, 38, 26, 31, 28, 33, 30, 28, 34, 35.5, 37, 29, 40, 32.5, 43, 29.5, 47, 34.5, 50, 30, 52, 37,
    55, 34,
  ],
  center: [23, 39, 26, 36, 29, 31, 33, 25, 35, 22, 37, 25, 43, 31, 48, 35, 51, 38, 55, 39],
  curtain: [23, 41, 27, 37, 29, 32, 33, 27, 35, 25, 38, 27, 44, 32, 49, 36, 52, 40, 55, 41],
  'one-eye': [23, 36, 27, 30, 30, 26, 32, 25, 35, 30, 37, 37, 41, 40, 45, 39.5, 50, 40, 55, 40],
  short: [23, 32, 27, 28, 30, 29, 34, 27, 38, 29, 43, 27.5, 47, 29, 51, 30, 55, 33],
  wavy: [
    23, 35, 26, 32, 28, 31, 30, 32, 32, 30, 35, 31.8, 38, 32, 40, 30, 43, 32, 46, 32.5, 49, 31, 51,
    33, 55, 36,
  ],
  peak: [23, 36, 26, 28, 30, 24, 33, 25, 35, 28, 37, 25, 43, 23, 49, 27, 52, 33, 55, 36],
};
/** 瀏海裡的髮絲：往上接的短線 */
const STRANDS: Partial<Record<Look['bangs'], readonly number[][]>> = {
  straight: [
    [30, 30, 31, 27],
    [34, 30, 35, 26],
    [39, 30, 39, 26],
    [44, 30, 43, 27],
  ],
  part: [
    [34, 23, 38, 17],
    [42, 30, 41, 25],
    [29, 31, 31, 26],
  ],
  side: [
    [33, 23, 38, 17],
    [42, 31, 39, 25],
    [47, 33, 44, 27],
  ],
  swept: [
    [46, 24, 41, 17],
    [32, 32, 36, 27],
    [38, 30, 40, 25],
  ],
  spiky: [
    [31, 28, 33, 24],
    [36, 27, 37, 22],
    [43, 28, 42, 23],
  ],
  messy: [
    [30, 28, 32, 24],
    [37, 29, 38, 24],
    [43, 29, 42, 24],
  ],
  center: [
    [35, 21, 37, 15],
    [31, 27, 34, 21],
    [41, 29, 39, 23],
  ],
  curtain: [
    [35, 24, 37, 16],
    [30, 31, 33, 24],
    [43, 31, 40, 24],
  ],
  'one-eye': [
    [32, 24, 37, 17],
    [38, 36, 37, 28],
    [44, 38, 42, 29],
  ],
  wavy: [
    [32, 30, 33, 26],
    [40, 30, 40, 25],
    [28, 31, 29, 28],
  ],
  hime: [
    [32, 30, 32, 27],
    [38, 30, 38, 26],
    [44, 30, 44, 27],
  ],
  short: [
    [34, 27, 35, 24],
    [43, 27, 42, 24],
  ],
  peak: [
    [35, 27, 37, 18],
    [41, 23, 40, 18],
    [30, 24, 33, 19],
  ],
};
function frontHair(p: Pix, look: Look, c: Colors): void {
  const h = c.hair;
  const edge = lineOf(h);
  const cap = CAP();
  const dark = shadeOf(h);
  if (look.back !== 'none' || look.bangs !== 'bald') {
    const lock = (l: Mask, r: Mask) => p.part(l, h, { shade: 1 }).part(r, h, { shade: 1 });
    if (look.side === 'short')
      lock(
        poly(24, 27, 28.5, 27, 27.4, 38, 25, 41.5, 23.4, 36),
        poly(49.5, 27, 54, 27, 54.6, 36, 52.6, 41.5, 50.4, 38),
      );
    if (look.side === 'long')
      lock(
        poly(23.6, 27, 28, 27, 28, 42, 27, 51, 24, 52, 23, 40),
        poly(50, 27, 54.4, 27, 55, 40, 54, 52, 51, 51, 50, 42),
      );
    if (look.side === 'jaw')
      lock(
        poly(24, 27, 28, 27, 29.4, 41, 31.5, 44, 26, 43, 23.6, 38),
        poly(50, 27, 54, 27, 54.4, 38, 52, 43, 46.8, 44, 49, 41),
      );
    if (look.side === 'curl')
      lock(
        chain([26, 28, 2], [24.8, 36, 2], [26, 42, 2.2], [24, 46, 1.6], [26.5, 48, 0.8]),
        chain([52, 28, 2], [53.2, 36, 2], [52, 42, 2.2], [54, 46, 1.6], [51.5, 48, 0.8]),
      );
    if (look.side === 'braid') {
      for (const [x, d] of [
        [25.4, -0.7],
        [52.8, 0.7],
      ] as const)
        for (let i = 0; i < 5; i++)
          p.part(ell(x + (i % 2) * d, 34 + i * 3.4, 2, 1.9), h, { shade: 1 });
      p.part(or(rect(24, 50, 3, 1), rect(52, 50, 3, 1)), c.accent, { shade: 0 });
    }
  }
  const bang = BANG_LINE[look.bangs];
  if (!bang) return;
  const m = and(cap, above(...bang));
  p.part(m, h, { shade: 0 });
  p.paint(sub(m, shift(m, -2, -1), shift(m, 0, -2)), dark);
  p.paint(and(m, sub(cap, ell(HX - 1.5, 27.5, 14.4, 13.4))), dark);
  for (const s of STRANDS[look.bangs] ?? []) p.paint(and(m, line(...s)), blend(h, edge, 0.5));
  p.paint(sub(shine(m), line(34, 10, 34, 40), line(44, 10, 44, 40)), lightOf(h, 0.42));
}

/* ---------- 臉 ---------- */
interface Eye {
  rows: readonly string[];
  dy?: number;
}
/* L 睫毛、I 眼珠、D 眼珠上半（深）、W 亮點、S 眼白、G 發光 */
const EYE: Record<Look['eyes'], Eye> = {
  round: { rows: ['.LLL.', 'LDDDL', 'LWDDL', 'DWDDD', '.III.', '.IWI.'] },
  big: { rows: ['LLLLL', 'LDDDL', 'DWWDD', 'DWWID', 'DIIID', 'SIIWS', '.III.'], dy: -1 },
  sharp: { rows: ['LL...', 'LLLL.', '.SDLL', '.WDDL', '.DIIS', '..I..'] },
  droopy: { rows: ['...LL', '.LLLL', 'LLDDL', 'LWDDL', '.DIIL', '.III.'] },
  cat: { rows: ['LLLL.', 'LIDIL', 'IWDIL', 'IIDII', '.IDI.', '..I..'] },
  half: { rows: ['.....', '.....', 'LLLLL', 'LLLLL', 'SWDDS', '.III.'] },
  tall: { rows: ['.LLL.', 'LDDDL', 'LWDDL', '.WDD.', '.DDD.', '.III.', '.IWI.'], dy: -1 },
  dot: { rows: ['.....', '.LLL.', 'LWLLL', 'LLLLL', 'LLLLL', '.LLL.'] },
  glow: { rows: ['LLLLL', 'LIIIL', 'IGGGI', 'IGGGI', 'IGGGI', '.III.'] },
  button: { rows: ['.LLL.', 'LIIIL', 'LILIL', 'LIIIL', 'LILIL', '.LLL.'] },
  lash: { rows: ['LLLLL', '.LLLL', '.WDDL', '.WDD.', 'SDIDS', '.IWI.'] },
  narrow: { rows: ['.....', '.....', 'LLLLL', 'SWDIS', '.DII.', '.....'] },
};
const SHUT: Record<string, readonly string[]> = {
  shut: ['.....', '.....', '.....', 'L...L', '.LLL.'],
  happy: ['.....', '.....', '.LLL.', 'L...L'],
  squeezeL: ['L....', '.LL..', '...LL', '.LL..', 'L....'],
  dizzy: ['L...L', '.L.L.', '..L..', '.L.L.', 'L...L'],
  love: ['HH.HH', 'HHHHH', 'HHHHH', '.HHH.', '..H..'],
  star: ['..Y..', '.YYY.', 'YYYYY', '.YYY.', '.Y.Y.'],
  low: ['.....', '.....', 'LLLLL', '.WDD.', '.III.'],
  blank: ['.LLL.', 'LSSSL', 'LSSSL', 'LSSSL', 'LSSSL', '.LLL.'],
};
type EyeKind = 'open' | keyof typeof SHUT;
interface FaceSpec {
  l: EyeKind;
  r: EyeKind;
  brow: 'none' | 'flat' | 'angry' | 'sad' | 'up';
  mouth: keyof typeof MOUTH;
  tears?: boolean;
  blush?: boolean;
}
/* m 線、r 嘴裡、t 舌頭、w 牙 */
const MOUTH = {
  line: ['.mm.'],
  smile: ['m..m', '.mm.'],
  cat: ['m.m.m', '.m.m.'],
  open: ['mmmm', 'mrrm', '.mm.'],
  grin: ['mmmmm', 'mwwwm', '.mmm.'],
  o: ['.m.', 'mrm', '.m.'],
  frown: ['.mm.', 'm..m'],
  wavy: ['.m.m.', 'm.m.m'],
  big: ['mmmmm', 'mrrrm', 'mrtrm', '.mmm.'],
  smirk: ['...m', 'mmm.'],
  pout: ['.m.', 'm.m'],
  drool: ['mmm.', '.rb.', '..b.'],
} as const;
const FACE: Record<FaceId, FaceSpec> = {
  calm: { l: 'open', r: 'open', brow: 'flat', mouth: 'line' },
  smile: { l: 'open', r: 'open', brow: 'up', mouth: 'smile', blush: true },
  happy: { l: 'happy', r: 'happy', brow: 'up', mouth: 'open', blush: true },
  grin: { l: 'open', r: 'open', brow: 'up', mouth: 'grin', blush: true },
  wink: { l: 'open', r: 'happy', brow: 'up', mouth: 'smile', blush: true },
  surprise: { l: 'open', r: 'open', brow: 'up', mouth: 'o' },
  sleepy: { l: 'low', r: 'low', brow: 'sad', mouth: 'line' },
  sleep: { l: 'shut', r: 'shut', brow: 'none', mouth: 'drool', blush: true },
  angry: { l: 'open', r: 'open', brow: 'angry', mouth: 'frown' },
  sad: { l: 'open', r: 'open', brow: 'sad', mouth: 'frown' },
  cry: { l: 'shut', r: 'shut', brow: 'sad', mouth: 'wavy', tears: true, blush: true },
  smug: { l: 'low', r: 'low', brow: 'angry', mouth: 'smirk' },
  squeeze: { l: 'squeezeL', r: 'squeezeL', brow: 'none', mouth: 'wavy', blush: true },
  dizzy: { l: 'dizzy', r: 'dizzy', brow: 'sad', mouth: 'wavy' },
  love: { l: 'love', r: 'love', brow: 'up', mouth: 'open', blush: true },
  star: { l: 'star', r: 'star', brow: 'up', mouth: 'big', blush: true },
  blank: { l: 'blank', r: 'blank', brow: 'sad', mouth: 'line' },
  shout: { l: 'open', r: 'open', brow: 'angry', mouth: 'big' },
  shy: { l: 'low', r: 'low', brow: 'sad', mouth: 'wavy', blush: true },
  pout: { l: 'open', r: 'open', brow: 'angry', mouth: 'pout', blush: true },
};
const EYE_Y = 32;
const mirror = (rows: readonly string[]) => rows.map((r) => [...r].reverse().join(''));

/** blink：0 睜開、1 半閉、2 閉上 */
function features(p: Pix, look: Look, c: Colors, face: FaceId, blink: 0 | 1 | 2): void {
  const f = FACE[face];
  const lash = blend(lineOf(c.hair), '#1a1020', 0.6);
  const colors: Record<string, string> = {
    L: lash,
    I: blend(c.eye, '#ffffff', 0.12),
    D: blend(c.eye, '#1c1030', 0.5),
    W: '#ffffff',
    S: blend('#ffffff', c.skin, 0.25),
    G: lightOf(c.eye, 0.7),
    H: '#ff4f7b',
    Y: '#ffc83d',
  };
  const eye = (kind: EyeKind, x: number, left: boolean) => {
    let k = kind;
    if (blink && (k === 'open' || k === 'blank')) k = blink === 2 ? 'shut' : 'low';
    if (blink && k === 'low') k = 'shut';
    const spec = k === 'open' ? EYE[look.eyes] : { rows: SHUT[k]! };
    const turn = k === 'open' ? left : k === 'squeezeL' ? !left : false;
    /* 遠的那一隻窄一點：少一欄 */
    let rows = turn ? mirror(spec.rows) : spec.rows;
    if (k === 'squeezeL') rows = left ? spec.rows : mirror(spec.rows);
    if (left && k === 'open') rows = rows.map((r) => r.slice(0, 1) + r.slice(2));
    p.sprite(x, EYE_Y + ((spec as Eye).dy ?? 0), rows, colors);
  };
  if (f.blush) {
    const pink = blend(c.skin, '#ff5f7e', 0.42);
    p.paint(
      or(rect(29, 39, 3, 1), rect(45, 39, 4, 1), rect(29, 40, 2, 1), rect(45, 40, 3, 1)),
      pink,
    );
  }
  eye(f.l, 31, true);
  eye(f.r, 40, false);
  const y = EYE_Y - 2;
  const brow = blend(lineOf(c.hair), c.hair, 0.35);
  const at = {
    none: [],
    flat: [
      [31, y, 34, y],
      [41, y, 44, y],
    ],
    up: [
      [31, y, 32, y - 1, 34, y - 1],
      [41, y - 1, 43, y - 1, 44, y],
    ],
    angry: [
      [31, y - 1, 34, y + 1],
      [40, y + 1, 44, y - 1],
    ],
    sad: [
      [31, y + 1, 34, y - 1],
      [40, y - 1, 44, y + 1],
    ],
  }[f.brow];
  for (const l of at) p.paint(line(...(l as number[])), brow);
  const m = MOUTH[f.mouth];
  p.sprite(37 - Math.floor(m[0].length / 2), m.length > 2 ? 40 : 41, m, {
    m: blend(c.skin, '#5a1626', 0.75),
    r: '#b3344b',
    t: '#ff8d95',
    w: '#ffffff',
    b: '#a9dcff',
  });
  if (f.tears)
    p.paint(or(rect(31, 37, 1, 5), rect(43, 37, 1, 5)), '#8fd3ff').paint(
      or(rect(32, 38, 1, 4), rect(44, 38, 1, 4)),
      '#d6f1ff',
    );
}

/* ---------- 臉上戴的 ---------- */
function gear(p: Pix, look: Look, c: Colors): void {
  const metal = c.accent;
  const edge = lineOf(metal);
  switch (look.gear) {
    case 'glasses':
    case 'round-glasses': {
      const square = look.gear === 'glasses';
      const l = square ? rect(30, 32, 6, 6) : ell(32.6, 34.8, 3.9);
      const r = square ? rect(39, 32, 7, 6) : ell(42.2, 34.8, 4.2);
      const rim = (m: Mask) => sub(grow(m), m);
      p.paint(or(l, r), '#e9f6ff', 50);
      p.paint(or(rim(l), rim(r), rect(36, 34, 3, 1), rect(46, 33, 5, 1)), blend(metal, edge, 0.35));
      return;
    }
    case 'monocle': {
      const r = ell(42.2, 34.8, 4.2);
      p.paint(r, '#e9f6ff', 50).paint(sub(grow(r), r), blend(metal, edge, 0.2));
      p.paint(line(46, 37, 48, 41, 47, 45), metal);
      return;
    }
    case 'patch':
      p.paint(line(25, 28, 38, 32, 53, 30), lineOf(c.cloth));
      p.part(blob(39, 31, 45, 31, 46, 35, 42.5, 38.6, 39, 36), blend(c.cloth, '#15101c', 0.4), {
        light: 1,
      });
      return;
    case 'mask':
      p.part(
        blob(27.6, 38.5, 37, 37.5, 49, 38.5, 47, 43, 38, 45, 29, 43),
        blend(c.cloth2, '#ffffff', 0.1),
        { shade: 1 },
      );
      p.paint(or(line(32, 40, 45, 40), line(33, 42, 44, 42)), shadeOf(c.cloth2, 0.2));
      return;
    case 'gauze':
      p.part(rect(44, 38, 5, 4), '#fffaf0', { shade: 1 });
      p.paint(or(rect(43, 38, 1, 1), rect(49, 41, 1, 1)), '#e2b98f');
      p.part(rect(29, 39, 3, 2), '#ffe0b8', { shade: 0 });
      return;
    case 'shades': {
      const dark = blend(c.accent, '#120d1c', 0.78);
      const m = or(rect(30, 32, 6, 5), rect(39, 32, 7, 5), rect(36, 32, 3, 2), rect(46, 32, 5, 1));
      p.paint(m, dark).paint(or(line(31, 35, 33, 33), line(41, 35, 43, 33)), lightOf(dark, 0.5));
      return;
    }
    case 'visor': {
      const m = blob(27, 32, 37, 31, 51, 32, 51, 37, 38, 38.4, 28, 37.4);
      p.part(m, c.accent, { shade: 0 }).paint(and(m, rect(26, 33, 26, 2)), lightOf(c.accent, 0.6));
      return;
    }
    case 'scar':
      p.paint(line(45, 30, 47, 40), '#b0566a').paint(
        or(rect(45, 38, 3, 1), rect(45, 40, 3, 1)),
        '#b0566a',
      );
      return;
    case 'freckles':
      p.paint(
        or(stamp(30, 39, ['#.#', '.#.']), stamp(45, 39, ['#.#', '.#.'])),
        blend(c.skin, '#8a4a2a', 0.45),
      );
      return;
    case 'fangs':
      p.paint(or(rect(36, 42, 1, 2), rect(39, 42, 1, 2)), '#ffffff');
  }
}

/* ---------- 耳朵與角 ---------- */
/** 頭後面的（先畫） */
export function earsBack(p: Pix, look: Look, c: Colors): void {
  const h = c.hair;
  const pink = blend(h, '#ff9fb0', 0.55);
  const pair = (outer: Mask, inner: Mask | null, color = h) => {
    const both = or(outer, flipX(outer, HX));
    p.part(both, color, { shade: 1, light: 1 });
    if (inner) p.paint(or(inner, flipX(inner, HX)), pink);
  };
  switch (look.ear) {
    case 'cat':
      pair(poly(25, 24, 25.5, 9.5, 36, 18), poly(27, 21, 27.4, 13.6, 32.6, 18.6));
      return;
    case 'fox':
      pair(poly(23, 25, 23.5, 5, 36.5, 18), poly(26, 21, 26, 11, 32.6, 18.6));
      return;
    case 'rabbit':
      pair(limb(32.5, 19, 29, 5, 3.4, 2.6), limb(32, 17, 29.4, 6, 1.4, 0.9));
      return;
    case 'bear':
      pair(ell(27.5, 17.5, 5), ell(27.5, 17.5, 2.6));
      return;
    case 'antenna':
      p.paint(or(line(33, 16, 29, 6), line(45, 16, 49, 6)), lineOf(c.accent));
      p.part(or(ell(29, 5.5, 1.8), ell(49, 5.5, 1.8)), c.accent, { shade: 1 });
      return;
  }
}
/** 頭前面的（畫在頭髮上面） */
function earsFront(p: Pix, look: Look, c: Colors): void {
  const h = c.hair;
  const both = (m: Mask) => or(m, flipX(m, HX));
  switch (look.ear) {
    case 'dog':
      p.part(
        both(blob(25, 18, 30, 17, 29, 25, 25.5, 33, 21.5, 31, 21.5, 23)),
        blend(h, '#3a2418', 0.22),
        { shade: 1, light: 1 },
      );
      return;
    case 'horns':
      p.part(both(chain([31, 19, 2.4], [28.5, 14, 2], [30, 8, 0.7])), c.accent, {
        shade: 1,
        light: 1,
      });
      return;
    case 'ram': {
      const m = both(or(sub(ell(25, 24, 5.6), ell(25.4, 24.8, 1.7)), limb(27, 19, 31, 18, 2)));
      p.part(m, c.accent, { shade: 2, light: 1 });
      p.paint(
        and(m, both(or(line(20, 21, 24, 23), line(20, 27, 24, 26), line(27, 30, 26, 27)))),
        shadeOf(c.accent, 0.5),
      );
      return;
    }
    case 'demon':
      p.part(both(poly(27.6, 21, 25, 11, 33, 17.4)), blend(c.accent, '#1b0f1c', 0.35), {
        shade: 1,
        light: 1,
      });
      return;
    case 'dragon':
      p.part(both(chain([29, 20, 2.6], [23, 15, 2], [21.5, 8.5, 0.7])), c.accent, {
        shade: 1,
        light: 1,
      });
      p.part(both(chain([24, 15.6, 1.4], [20.5, 16, 0.6])), c.accent, { shade: 0 });
      return;
    case 'elf':
      p.part(
        or(poly(26, 32.5, 17.5, 30.5, 25.5, 38), poly(51, 32.5, 59.5, 30.5, 51.5, 38)),
        c.skin,
        { shade: 1 },
      );
      return;
    case 'halo': {
      const m = sub(ell(HX, 9, 9, 3.2), ell(HX, 9, 6.2, 1.3));
      p.part(m, '#ffe27a', { line: '#c98a2b', shade: 1 });
    }
  }
}

/* ---------- 帽子 ---------- */
function hat(p: Pix, look: Look, c: Colors): void {
  const k = c.hat;
  const a = c.accent;
  const o = { shade: 2, light: 1 };
  const trim = (m: Mask, color = a) => p.part(m, color, { shade: 1 });
  const dome = (top: number, bottom: number, rx = 15) =>
    and(ell(HX, bottom, rx, bottom - top), rect(0, 0, N, bottom));
  switch (look.hat) {
    case 'none':
      return;
    case 'beret':
      p.part(blob(22, 22, 27, 13, 40, 9, 54, 12, 59, 20, 54, 25, 40, 22, 27, 26), k, o);
      p.part(limb(44, 10, 45, 7, 0.9), k, { shade: 0 });
      trim(blob(24.4, 24, 38, 21, 53, 23.4, 53, 25.4, 38, 23.4, 25.4, 27));
      return;
    case 'witch':
      p.part(blob(18, 24.5, 28, 20, 50, 20, 61, 25, 52, 28, 28, 27.6), k, { shade: 1, light: 1 });
      p.part(poly(27, 23, 34, 12, 47, 3, 58, 7, 57, 10, 49, 9.5, 51, 23), k, o);
      trim(poly(27.5, 21, 50.6, 20, 51.4, 24, 26, 24.6));
      p.part(sub(rect(36, 20, 5, 5), rect(38, 22, 1, 1)), '#ffd65c', { shade: 0 });
      return;
    case 'hunter': {
      p.part(dome(10, 24), k, o);
      p.paint(
        and(
          dome(10, 24),
          from((x, y) => (x + y) % 6 === 0 || (x - y + 60) % 6 === 0),
        ),
        blend(k, a, 0.4),
      );
      p.part(blob(20, 26, 26, 21.4, 34, 22.4, 33, 25.4, 24, 28.6), k, { shade: 1 });
      p.part(blob(46, 22, 54, 21.4, 58.6, 27, 53, 27.6), k, { shade: 1 });
      trim(or(rect(37, 9, 5, 2), rect(35, 7, 3, 2), rect(41, 7, 3, 2)));
      return;
    }
    case 'fedora':
      p.part(blob(19, 24, 30, 20.6, 48, 20.6, 60, 23, 54, 27, 38, 25, 24, 28), k, {
        shade: 1,
        light: 1,
      });
      p.part(poly(27, 22, 29.6, 10.5, 36, 8.5, 40, 10.5, 45, 8.5, 50, 10.5, 52, 22), k, o);
      trim(poly(27, 19, 51.6, 19, 52, 22.6, 26.6, 22.6));
      return;
    case 'top':
      p.part(blob(22, 21, 30, 19, 48, 19, 57, 21, 52, 24.6, 27, 24.6), k, { shade: 1, light: 1 });
      p.part(poly(29, 21, 27.6, 3, 51, 3, 49.6, 21), k, o);
      trim(rect(29, 16, 21, 4));
      return;
    case 'nun': {
      const veil = sub(
        or(ell(HX, 27, 16.4, 16), rect(23, 27, 6, 18), rect(50, 27, 6, 18)),
        ell(38, 35, 11.4, 11.4),
      );
      p.part(veil, k, o);
      p.part(
        sub(and(ell(38, 33.5, 13.4, 12.4), rect(0, 0, N, 30)), ell(38, 36, 12, 10)),
        '#fffaf2',
        { shade: 1 },
      );
      return;
    }
    case 'hood': {
      const m = sub(or(ell(HX, 27.5, 17, 17), ell(HX, 37, 15.6, 9)), ell(37.4, 35, 12, 11));
      p.part(m, k, o);
      p.paint(and(grow(ell(37.4, 35, 12, 11)), m), a);
      return;
    }
    case 'crown': {
      const m = poly(29, 20, 27, 8, 33.4, 13.4, 39, 6, 44.6, 13.4, 51, 8, 49, 20);
      p.part(m, a, o);
      p.paint(rect(30, 17, 19, 1), shadeOf(a, 0.5));
      p.paint(or(rect(38, 13, 2, 2), rect(32, 15, 2, 2), rect(45, 15, 2, 2)), k);
      p.paint(or(rect(27, 7, 2, 2), rect(38, 5, 3, 2), rect(50, 7, 2, 2)), lightOf(k));
      return;
    }
    case 'tiara':
      p.part(
        or(
          stamp(30, 14, [
            '........#........',
            '...#...###...#...',
            '..###.#####.###..',
            '#################',
            '#################',
          ]),
        ),
        a,
        { shade: 1, light: 1 },
      );
      p.paint(or(rect(37, 17, 3, 1), rect(38, 16, 1, 1)), k);
      return;
    case 'cap':
      p.part(dome(11, 25), k, o);
      p.part(blob(17, 26.6, 26, 21.5, 38, 22, 37, 25.6, 26, 28.6), blend(k, '#1b1020', 0.18), {
        shade: 1,
      });
      p.paint(and(dome(11, 25), or(line(40, 10, 41, 25), line(32, 14, 30, 24))), shadeOf(k, 0.4));
      trim(rect(31, 16, 5, 4));
      return;
    case 'army':
      p.part(blob(22, 20, 27, 10, 39, 7.4, 53, 9.4, 58, 18, 53, 22.6, 38, 20, 26, 24), k, o);
      p.part(poly(26, 21, 38, 18.6, 53, 20.4, 53, 24.6, 38, 23, 26, 26), blend(k, '#120c18', 0.4), {
        shade: 0,
      });
      p.part(blob(22, 28, 27, 24.6, 38, 23.4, 44, 25, 34, 28), '#241c2c', { light: 1 });
      p.part(or(rect(35, 12, 5, 4), rect(36, 11, 3, 6)), a, { shade: 1 });
      return;
    case 'pirate':
      p.part(blob(18, 21, 27, 12, 34, 6, 45, 5, 52, 12, 61, 20, 55, 25, 39, 21.6, 24, 26), k, o);
      p.paint(line(20, 23, 26, 23, 38, 20, 54, 23, 58, 21), a);
      p.sprite(35, 10, ['.WWWWW.', 'WWWWWWW', 'WKKWKKW', '.WWWWW.', '..W.W..'], {
        W: '#fff6e6',
        K: '#1b1020',
      });
      return;
    case 'maid': {
      const m = or(
        ...[27, 31, 35, 39, 43, 47, 51].map((x) =>
          ell(x, 17.4 - (1 - ((x - 39) / 13) ** 2) * 5.6, 3),
        ),
      );
      p.part(m, '#ffffff', { shade: 1, shadeColor: '#d5d3ea', line: lineOf(c.cloth) });
      p.paint(line(26, 20, 32, 16, 39, 15, 46, 16, 52, 20), c.cloth);
      return;
    }
    case 'nurse':
      p.part(poly(28, 20, 27, 10.4, 34, 7.6, 44, 7.6, 51, 10.4, 50, 20), '#ffffff', {
        shade: 2,
        shadeColor: '#d5d9ea',
        line: '#5b5470',
      });
      p.paint(or(rect(38, 10, 3, 7), rect(36, 12, 7, 3)), a);
      return;
    case 'straw':
      p.part(blob(17, 24, 27, 20, 51, 20, 62, 24, 54, 28.4, 25, 28.4), k, { shade: 1, light: 1 });
      p.part(dome(8.4, 22, 12.4), k, o);
      p.paint(
        and(
          or(dome(8.4, 22, 12.4), blob(17, 24, 27, 20, 51, 20, 62, 24, 54, 28.4, 25, 28.4)),
          from((x, y) => (x * 2 + y * 3) % 7 === 0),
        ),
        shadeOf(k, 0.2),
      );
      trim(rect(27, 18, 25, 4));
      return;
    case 'helmet': {
      const m = or(
        and(ell(HX, 28, 16, 17), rect(0, 0, N, 31)),
        rect(23, 28, 5, 13),
        rect(50, 28, 5, 13),
      );
      p.part(sub(m, rect(28, 30, 22, 12)), k, { shade: 3, light: 2 });
      p.paint(and(m, rect(38, 11, 3, 18)), lightOf(k, 0.5));
      trim(rect(24, 27, 31, 3));
      p.part(blob(38, 11, 36, 4, 44, 1.6, 55, 5, 59, 14, 52, 11.6, 44, 9), c.accent, o);
      return;
    }
    case 'santa':
      p.part(poly(26, 22, 31, 11, 43, 5, 56, 10, 61, 22, 57, 23, 53, 15, 51, 22), k, o);
      p.part(ell(59, 24, 3.2), '#ffffff', { line: '#7c7396', shade: 1, shadeColor: '#d8daec' });
      p.part(blob(24, 21.4, 38, 18, 54, 20.6, 54, 25.4, 38, 23, 25, 26.6), '#ffffff', {
        line: '#7c7396',
        shade: 1,
        shadeColor: '#d8daec',
      });
      return;
    case 'headphones':
      p.part(sub(ell(HX, 26, 16.6, 16), ell(HX, 27.4, 14.4, 15), rect(0, 30, N, 30)), k, {
        shade: 1,
      });
      p.part(or(ell(24, 33, 4, 5.2), ell(54, 33, 4, 5.2)), k, { shade: 1, light: 1 });
      p.paint(or(ell(24, 33, 1.8, 2.8), ell(54, 33, 1.8, 2.8)), a);
      return;
    case 'ribbon':
      p.part(
        or(
          blob(39, 14, 30, 6, 25.6, 9, 27, 17.6, 32, 18),
          blob(39, 14, 48, 6, 52.4, 9, 51, 17.6, 46, 18),
        ),
        k,
        o,
      );
      p.part(ell(39, 14, 2.8, 3), k, { shade: 1, light: 1 });
      return;
    case 'flower':
      for (const [x, y, s] of [
        [49, 19, 2.3],
        [44, 14.6, 1.7],
        [53, 25, 1.6],
      ] as const) {
        p.part(
          or(
            ...[0, 1, 2, 3, 4].map((i) =>
              ell(x + Math.sin(i * 1.257) * s * 1.1, y - Math.cos(i * 1.257) * s * 1.1, s * 0.86),
            ),
          ),
          k,
          { shade: 1 },
        );
        p.paint(ell(x, y, s * 0.55), a);
      }
      return;
    case 'band':
      p.part(and(sub(ell(HX, 29, 15.2, 14.4), ell(HX, 32, 15, 13.4)), rect(0, 0, N, 26)), k, {
        shade: 1,
      });
      p.part(or(poly(47, 19, 54, 12, 56, 18), poly(49, 20, 57, 22, 52, 26)), k, { shade: 1 });
      return;
    case 'goggles':
      p.part(
        poly(24, 23, 38, 19.4, 54, 22.4, 54, 25.4, 38, 22.4, 24, 26),
        blend(k, '#1b1020', 0.3),
        { shade: 0 },
      );
      for (const x of [31.4, 42.8]) {
        p.part(ell(x, 21, 5, 4.4), a, { shade: 1 });
        p.paint(ell(x, 21, 3.2, 2.8), k).paint(line(x - 1.4, 22, x + 0.6, 19.6), '#ffffff');
      }
      return;
    case 'chef':
      p.part(
        or(ell(30, 11.4, 6), ell(39, 8, 7), ell(48, 11.4, 6), rect(29, 12, 21, 9)),
        '#ffffff',
        { line: '#6b6480', shade: 2, shadeColor: '#dcdced' },
      );
      trim(rect(29, 19, 21, 3), k);
      return;
    case 'grad':
      p.part(dome(12, 24, 13.6), k, o);
      p.part(poly(20, 12.6, 39, 5, 60, 11.6, 41, 20), k, { shade: 1, light: 1 });
      p.paint(line(40, 12, 55, 15, 55, 23), a).part(ell(55, 25, 1.4, 2.4), a, { shade: 0 });
      return;
    case 'miko':
      p.part(or(poly(44, 17, 54, 9, 57, 16), poly(44, 18, 57, 20, 53, 27)), '#ffffff', {
        line: lineOf(k),
        shade: 1,
        shadeColor: '#dcd6ea',
      });
      p.part(or(line(50, 13, 54, 11), line(51, 21, 54, 23)), k, { line: '', shade: 0 });
      p.part(ell(45, 18, 2.4), k, { shade: 1 });
      p.part(limb(24, 30, 24, 40, 1.4), '#ffffff', { line: lineOf(k), shade: 0 }).part(
        or(rect(23, 30, 3, 2), rect(23, 38, 3, 2)),
        k,
        { line: '', shade: 0 },
      );
  }
}
const WRAPS: readonly Look['hat'][] = ['nun', 'hood', 'helmet'];

/** 頭（不含後面的頭髮、耳朵） */
export function drawHead(p: Pix, look: Look, c: Colors, face: FaceId, blink: 0 | 1 | 2): void {
  const skull = SKULL();
  if (look.ear !== 'elf' && look.ear !== 'cat' && look.ear !== 'fox')
    p.part(or(ell(50, 36, 2, 2.6)), c.skin, { shade: 1 });
  p.part(skull, c.skin, { shade: 0 });
  p.paint(sub(skull, shift(skull, -1, -1), rect(0, 0, N, 36)), shadeOf(c.skin, 0.16));
  /* 瀏海落在臉上的影子 */
  const bang = BANG_LINE[look.bangs];
  if (bang)
    p.paint(and(skull, shift(and(CAP(), above(...bang)), 0, 2)), blend(c.skin, '#b0506a', 0.22));
  features(p, look, c, face, blink);
  if (look.gear !== 'patch') gear(p, look, c);
  frontHair(p, look, c);
  if (look.gear === 'patch') gear(p, look, c);
  if (!WRAPS.includes(look.hat)) earsFront(p, look, c);
  hat(p, look, c);
  if (WRAPS.includes(look.hat)) earsFront(p, look, c);
}
