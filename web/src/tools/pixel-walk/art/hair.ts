/** 頭髮：瀏海（臉的前面）、後面的頭髮（身體的後面）。髮絲、亮帶、髮尾漸層由 paintHair 一起處理 */
import type { BackHairId, BangsId, Colors, HairTipId } from '../parts';
import {
  and,
  blob,
  chain,
  dither,
  ell,
  from,
  grow,
  H,
  has,
  hash,
  limb,
  type Mask,
  OX,
  OY,
  or,
  poly,
  ramp,
  rect,
  type Sprite,
  shift,
  sub,
  W,
} from './pen';

/** 頭的外形（頭髮貼著它長） */
export const CAP = ell(32.5, 18.5, 14, 13.5);
/** 髮旋 */
const TOP = [31, 4] as const;

interface HairStyle {
  /** cap：從髮旋散開；fall：往下垂；band：從一個點拉過去（馬尾、丸子） */
  flow: 'cap' | 'fall';
  /** 髮尾漸層從哪一列開始、到哪一列完全變成髮尾的顏色 */
  tip?: readonly [number, number];
  /** 整片都在影子裡（頭後面的內側） */
  dark?: boolean;
  /** 有沒有亮帶 */
  gloss?: boolean;
  /** 髮絲錯開 */
  seed?: number;
}
export function paintHair(s: Sprite, m: Mask, c: Colors, o: HairStyle): void {
  const a = ramp(c.hair);
  const b = ramp(c.tip);
  const tipAt = (x: number, y: number): boolean => {
    if (!o.tip) return false;
    const k = (y - o.tip[0]) / Math.max(1, o.tip[1] - o.tip[0]);
    return k > 0 && (k >= 1 || dither(x, y, k));
  };
  const seed = o.seed ?? 0;
  s.paint(sub(grow(m), m), a.line);
  const rimL = sub(m, shift(m, 2, 0));
  const rimB = sub(m, shift(m, 0, -1));
  for (let i = 0; i < m.length; i++) {
    if (!m[i]) continue;
    const x = (i % W) - OX;
    const y = Math.floor(i / W) - OY;
    const r = tipAt(x, y) ? b : a;
    let u: number;
    let far: number;
    if (o.flow === 'cap') {
      const dx = x - TOP[0];
      const dy = (y - TOP[1]) * 0.9 + 3;
      far = Math.hypot(dx, dy);
      u = Math.atan2(dx, dy) * 15 + 40;
    } else {
      far = y - 14;
      u = x + 1.3 * Math.sin((y + seed * 3) / 4.6) + 60;
    }
    const idx = Math.floor(u / 4) + seed * 17;
    const f = u - Math.floor(u / 4) * 4;
    const from0 = o.flow === 'cap' ? 5 + hash(idx) * 6 : hash(idx) * 16;
    const strand = f < 1 && far > from0 && far < from0 + 9 + hash(idx + 5) * 14;
    let color = o.dark ? r.shade : r.base;
    if (rimL[i] || rimB[i]) color = o.dark ? r.deep : r.shade;
    if (strand) color = o.dark ? r.deep : r.shade;
    if (o.gloss && !strand) {
      const v = y - (12.6 + (x - 34) ** 2 / 46) - (hash(idx + 2) > 0.5 ? 1 : 0);
      if (v >= 0 && v < 1.4 + hash(idx + 8) * 1.6 && hash(idx + 31) > 0.16) color = r.light;
    }
    s.data[i] = 0;
    s.dot(x, y, color);
  }
}

/* ---------- 瀏海 ---------- */

/** 髮際線：從左到右的 [x, y]，頭的外形裡這條線以上是頭髮 */
type Edge = readonly (readonly [number, number])[];
function fringe(edge: Edge, side = 0): Mask {
  const at = (x: number): number => {
    const first = edge[0]!;
    if (x <= first[0]) return first[1];
    for (let i = 1; i < edge.length; i++) {
      const [x1, y1] = edge[i]!;
      const [x0, y0] = edge[i - 1]!;
      if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
    }
    return edge.at(-1)![1];
  };
  /* 左邊（靠近這一側）的鬢角可以比頭低 */
  const area = side ? or(CAP, rect(19, 18, 9, side - 18)) : CAP;
  return and(
    area,
    from((x, y) => y <= at(x), [16, 3, 48, 48]),
  );
}
const BANGS: Record<Exclude<BangsId, 'none'>, () => Mask> = {
  /* 中間分出幾撮 */
  spiky: () =>
    fringe(
      [
        [18, 27],
        [22, 30],
        [25.4, 28],
        [27, 20.4],
        [29.6, 22],
        [31.4, 18.6],
        [34.4, 24.6],
        [36.6, 19.4],
        [39.4, 21.8],
        [41.4, 18.6],
        [43.4, 26],
        [47, 24],
      ],
      30,
    ),
  /* 齊瀏海 */
  straight: () =>
    fringe(
      [
        [18, 32],
        [26, 32],
        [26.9, 21.4],
        [42, 21.4],
        [42.9, 29],
        [47, 29],
      ],
      33,
    ),
  /* 往右撥 */
  swept: () =>
    fringe(
      [
        [18, 28],
        [23, 31],
        [26, 27],
        [27, 17.5],
        [31, 18.5],
        [36, 21],
        [40, 24.5],
        [43, 28.5],
        [44, 26],
        [47, 24],
      ],
      31,
    ),
  /* 往左撥，露出額頭 */
  side: () =>
    fringe(
      [
        [18, 30],
        [24, 32],
        [26.4, 27],
        [29, 23.4],
        [33, 20],
        [37, 16.6],
        [41, 16],
        [43, 21],
        [44, 27],
        [47, 25],
      ],
      32,
    ),
  /* 中分 */
  center: () =>
    fringe(
      [
        [18, 32],
        [25, 33],
        [27, 25],
        [30, 20],
        [34.5, 13],
        [39, 18],
        [42, 23],
        [43.4, 30],
        [47, 29],
      ],
      33,
    ),
  /* 中間一撮垂到鼻子 */
  between: () =>
    fringe(
      [
        [18, 31],
        [24, 33],
        [26.4, 25],
        [27.6, 20],
        [31, 20],
        [33, 20.5],
        [35, 26],
        [36, 21],
        [40, 19.5],
        [42.4, 23],
        [43.6, 30],
        [47, 28],
      ],
      33,
    ),
  /* 遮住這一側的眼睛 */
  cover: () =>
    fringe(
      [
        [18, 31],
        [23, 33],
        [27, 28],
        [30, 28.5],
        [34, 25],
        [35.5, 20.5],
        [38, 21.5],
        [41, 19],
        [43.4, 27],
        [47, 26],
      ],
      32,
    ),
  /* 短短的 */
  short: () =>
    fringe(
      [
        [18, 24],
        [23, 26],
        [25, 22],
        [27, 17],
        [30, 19],
        [33, 16.5],
        [36, 19],
        [39, 16.5],
        [42, 18],
        [44, 22],
        [47, 21],
      ],
      26,
    ),
  /* 往後梳 */
  slick: () =>
    fringe(
      [
        [18, 25],
        [23, 26],
        [25.6, 21],
        [28, 15.6],
        [33, 12.4],
        [39, 12.6],
        [43, 16],
        [44.4, 21],
        [47, 21],
      ],
      26,
    ),
  /* 捲捲的 */
  curly: () =>
    or(
      fringe(
        [
          [18, 28],
          [25, 28],
          [26, 20],
          [43, 20],
          [44, 27],
          [47, 27],
        ],
        29,
      ),
      ell(27.4, 20.6, 2.8),
      ell(32, 19.8, 2.8),
      ell(36.8, 19.8, 2.8),
      ell(41, 20.4, 2.6),
      ell(22.4, 28, 2.8),
      ell(21.4, 23, 3),
      ell(44, 25, 2.4),
    ),
  /* 狼剪：鬢角很長，髮尾外翹 */
  wolf: () =>
    or(
      fringe(
        [
          [18, 30],
          [21, 35],
          [24, 32],
          [26.4, 25],
          [27, 19],
          [30, 24],
          [32.4, 18.6],
          [36, 24.6],
          [38, 19],
          [41, 23.4],
          [42.6, 20],
          [44, 31],
          [47, 27],
        ],
        34,
      ),
      poly(18.6, 26, 21, 32, 15.4, 33),
    ),
  /* 公主切：臉頰兩邊剪齊 */
  hime: () =>
    fringe(
      [
        [18, 35],
        [27.6, 35],
        [28, 21],
        [41.4, 21],
        [41.9, 31],
        [47, 31],
      ],
      35,
    ),
  /* 額頭上兩根長長的 */
  strands: () =>
    or(
      fringe(
        [
          [18, 27],
          [23, 29],
          [26, 22],
          [28, 17],
          [33, 13.4],
          [38, 15],
          [42, 19],
          [44, 25],
          [47, 24],
        ],
        29,
      ),
      chain([35, 13, 1.1], [32, 18, 0.9], [31.6, 24, 0.5]),
      chain([37, 13, 1.1], [39.6, 18, 0.9], [40, 23, 0.5]),
    ),
};
/** 呆毛 */
const AHOGE = () =>
  or(chain([32, 7, 1.1], [33, 2, 1], [36.4, -0.4, 0.7]), limb(36, -0.4, 38, 2, 0.6, 0.4));

export function frontHair(s: Sprite, bangs: BangsId, ahoge: boolean, c: Colors, tip: HairTipId) {
  if (bangs === 'none') return;
  if (ahoge) paintHair(s, AHOGE(), c, { flow: 'fall', seed: 3 });
  paintHair(s, BANGS[bangs](), c, {
    flow: 'cap',
    gloss: true,
    tip: tip === 'none' ? undefined : tip === 'ends' ? [27, 36] : [16, 30],
  });
}

/* ---------- 後面的頭髮 ---------- */

/** 一塊頭髮：m 的形狀；near 的畫在身體前面（垂到胸前的辮子） */
export interface Lock {
  m: Mask;
  dark?: boolean;
  near?: boolean;
}
const nape = (y: number) =>
  and(
    or(CAP, rect(20, 18, 24, y - 18)),
    from((_, v) => v <= y),
  );
const BACK: Record<Exclude<BackHairId, 'none'>, () => Lock[]> = {
  crop: () => [{ m: nape(27) }],
  short: () => [{ m: or(nape(30), poly(19, 24, 17, 31, 22, 30), poly(21, 28, 20.6, 34, 26, 31)) }],
  bob: () => [{ m: or(blob(20, 14, 17.4, 24, 18, 33, 26, 35, 42, 34, 47, 32, 47, 22, 44, 13)) }],
  shaggy: () => [
    {
      m: or(
        nape(31),
        poly(18, 20, 14, 28, 21, 29),
        poly(18, 26, 14, 34, 24, 32),
        poly(21, 30, 19, 37, 28, 33),
        poly(42, 28, 47, 35, 45, 24),
      ),
    },
  ],
  long: () => [
    { m: blob(19, 14, 16.6, 26, 16, 38, 15, 47, 21, 50, 30, 49, 40, 49, 46, 46, 47, 34, 46, 14) },
  ],
  straight: () => [
    { m: or(blob(19, 14, 17.4, 26, 17, 40, 17.4, 52, 45, 52, 46, 40, 46.6, 26, 46, 14)) },
  ],
  wavy: () => [
    {
      m: or(
        blob(19, 14, 15.6, 24, 17, 31, 13.6, 37, 15, 44, 12.4, 49, 20, 50, 27, 48, 30, 40, 26, 20),
        blob(40, 18, 47, 24, 46, 31, 49, 37, 47, 43, 50, 47, 43, 48, 38, 44, 36, 30),
      ),
    },
    { m: rect(24, 26, 18, 18), dark: true },
  ],
  veryLong: () => [
    {
      m: blob(
        19,
        14,
        15.6,
        26,
        13.6,
        38,
        11,
        50,
        9.6,
        58,
        18,
        57,
        28,
        56,
        40,
        54,
        47,
        46,
        47,
        32,
        46,
        14,
      ),
    },
  ],
  ponytail: () => [
    { m: nape(28) },
    {
      m: blob(23, 10, 15, 9, 10.4, 16, 9, 26, 10, 36, 6.6, 43, 14, 42, 17, 34, 17.6, 24, 20, 17),
    },
  ],
  sidetail: () => [
    { m: nape(28) },
    {
      m: blob(19, 22, 13, 23, 10.6, 30, 11.6, 38, 8.6, 45, 15.6, 44, 18, 36, 19.6, 28),
      near: true,
    },
  ],
  lowtail: () => [
    { m: nape(30) },
    { m: chain([22, 29, 3], [17, 35, 3.2], [14.6, 43, 2.6], [15, 50, 1]) },
  ],
  twintails: () => [
    { m: nape(29) },
    { m: blob(20, 14, 13, 13, 8.6, 21, 8.6, 32, 5.6, 42, 12.6, 43, 15.6, 34, 16.4, 25, 20, 20) },
    { m: blob(45, 14, 51, 14, 54.6, 22, 54, 32, 57, 41, 51, 41, 48.6, 33, 48, 24, 45, 20) },
  ],
  lowtwins: () => [
    { m: nape(30) },
    { m: blob(20, 28, 15, 32, 13, 40, 11, 47, 17, 48, 20, 41, 23, 33), near: true },
    { m: blob(43, 28, 48, 32, 49.4, 39, 51, 46, 46, 46, 43, 39, 41, 33) },
  ],
  braid: () => [
    { m: nape(30) },
    {
      m: or(
        ell(20.6, 32, 3.2, 2.6),
        ell(19.4, 36.4, 3, 2.6),
        ell(18.6, 40.6, 2.7, 2.5),
        ell(18.2, 44.6, 2.3, 2.3),
        poly(16.4, 47, 20, 47, 18, 52),
      ),
      near: true,
    },
  ],
  twinbraids: () => [
    { m: nape(30) },
    {
      m: or(
        ell(20, 31.6, 2.9, 2.5),
        ell(18.8, 35.6, 2.7, 2.5),
        ell(18, 39.6, 2.5, 2.4),
        ell(17.6, 43.2, 2, 2),
        poly(16, 45, 19.4, 45, 17.6, 49),
      ),
      near: true,
    },
    {
      m: or(
        ell(45.6, 31.6, 2.7, 2.5),
        ell(46.6, 35.6, 2.5, 2.5),
        ell(47.2, 39.6, 2.3, 2.4),
        poly(45.4, 42, 49, 42, 47.4, 46.4),
      ),
    },
  ],
  bun: () => [{ m: nape(28) }, { m: ell(19, 8.6, 5.6) }],
  twinbuns: () => [{ m: nape(29) }, { m: ell(20.4, 7, 4.8) }, { m: ell(44.4, 7, 4.8) }],
  drills: () => {
    const spiral = (x: number, y: number, k: number) =>
      or(...[4, 3.8, 3.4, 2.9, 2.2, 1.4].map((r, i) => ell(x + k * i * 0.5, y + i * 3.4, r, 2.3)));
    return [{ m: nape(30) }, { m: spiral(45.6, 27, 1) }, { m: spiral(18, 27, -1), near: true }];
  },
  topknot: () => [
    { m: nape(27) },
    { m: chain([25, 7, 2], [21, 2, 2.6], [15, 2, 2.4], [11.6, 7, 0.8]) },
  ],
  mohawk: () => [
    {
      m: poly(
        18,
        24,
        13,
        20,
        18,
        16,
        12.6,
        11,
        20,
        9,
        18.6,
        1,
        27,
        4,
        30,
        -3,
        35,
        3,
        42,
        -0.6,
        42,
        9,
        32,
        16,
      ),
    },
  ],
  afro: () => [{ m: ell(31.6, 17, 19, 17) }],
};
export const hairLocks = (id: BackHairId): Lock[] => (id === 'none' ? [] : BACK[id]());
export function backHair(s: Sprite, id: BackHairId, c: Colors, tip: HairTipId, near: boolean) {
  const all = hairLocks(id);
  const bottom = all.reduce((v, l) => {
    for (let i = l.m.length - 1; i >= 0; i--)
      if (l.m[i]) return Math.max(v, Math.floor(i / W) - OY);
    return v;
  }, 0);
  const span: readonly [number, number] | undefined =
    tip === 'none'
      ? undefined
      : tip === 'ends'
        ? [Math.max(20, bottom - 14), bottom - 3]
        : [14, Math.max(28, bottom - 8)];
  all.forEach((l, i) => {
    if (!!l.near !== near) return;
    paintHair(s, l.m, c, { flow: 'fall', dark: l.dark, tip: span, seed: i + 1 });
    if (near || id === 'afro' || id === 'mohawk') return;
    /* 頭後面、脖子兩邊的內側比較暗 */
    const inner = and(l.m, rect(24, 24, 19, H));
    const r = ramp(c.hair);
    for (let y = 24; y < H - OY; y++)
      for (let x = 24; x < 43; x++)
        if (has(inner, x, y) && !dither(x, y, x < 26 || x > 40 ? 0.5 : 0)) s.dot(x, y, r.deep);
  });
}
/** 馬尾、丸子綁的地方：[x, y] */
export const TIES: Partial<Record<BackHairId, readonly (readonly [number, number])[]>> = {
  ponytail: [[20, 13]],
  sidetail: [[19, 24]],
  lowtail: [[21, 30]],
  twintails: [
    [20, 16],
    [45, 16],
  ],
  lowtwins: [
    [20, 30],
    [44, 30],
  ],
  braid: [[18, 46]],
  twinbraids: [
    [17, 44],
    [47, 41],
  ],
  bun: [[22, 12]],
  topknot: [[24, 6]],
};

/** 綁頭髮的緞帶、髮圈 */
export function hairTies(s: Sprite, id: BackHairId, c: Colors): void {
  for (const [x, y] of TIES[id] ?? []) s.part(ell(x, y, 1.8), c.accent, { shade: 1 });
}
