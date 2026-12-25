/** 剪紙以外的東西自動排在哪裡（純計算）：花紋紙、蠟筆塗鴉、魔女文字的紙條 */
import { mix, type Pt, polygon, type Random, shuffled, star } from '@/core/vector/kit';
import { witchGlyph } from '@/core/vector/witchGlyphs';
import { arrange } from './layout';
import {
  type BarrierDoc,
  type Doodle,
  type DoodleId,
  fixList,
  type Items,
  type Kind,
  type LayerId,
  type Palette,
  type Shape,
  type Sheet,
  type Strip,
} from './model';

const TAU = Math.PI * 2;

/* ---------- 手剪、手畫的誤差：第一次抽的記下來，之後照著重現 ---------- */
export type Rough = Pick<Random, 'range' | 'int'>;
/** 照記下來的數字；沒有的用中間值 */
export function replay(rough: readonly number[]): Rough {
  let i = 0;
  const at = (min: number, max: number) =>
    Math.min(max, Math.max(min, rough[i++] ?? (min + max) / 2));
  return { range: at, int: (min, max) => Math.round(at(min, max)) };
}
/** 用亂數跑一次 `use`，回傳抽到的數字 */
export function roll(r: Rough, use: (q: Rough) => unknown): number[] {
  const got: number[] = [];
  const keep = (v: number) => {
    got.push(v);
    return v;
  };
  use({ range: (a, b) => keep(r.range(a, b)), int: (a, b) => keep(r.int(a, b)) });
  return got;
}

/** 花紋紙的外形，在 ±1（長條的高是 ±ratio）裡 */
export const SHAPE_PATH: Record<Shape, (r: Rough, ratio: number) => string> = {
  scallop: (r) => {
    const n = r.int(14, 22);
    const half = Math.sin(Math.PI / n);
    let d = '';
    for (let i = 0; i <= n; i++) {
      const [x, y] = [Math.cos((TAU * i) / n), Math.sin((TAU * i) / n)];
      d += i ? `A${half} ${half} 0 0 1 ${x} ${y}` : `M${x} ${y}`;
    }
    return `${d}Z`;
  },
  burst: (r) => polygon(star(0, 0, 1.08, r.int(16, 26), 0.86)),
  jag: (r) => {
    const n = r.int(7, 10);
    return polygon(
      Array.from({ length: n }, (_, i): Pt => {
        const q = r.range(0.92, 1.12);
        return [Math.cos((TAU * i) / n) * q, Math.sin((TAU * i) / n) * q];
      }),
    );
  },
  scrap: (r) => {
    const n = r.int(4, 6);
    return polygon(
      Array.from({ length: n * 3 }, (_, q): Pt => {
        const t = (TAU * q) / (n * 3);
        const e =
          r.range(0.96, 1.04) /
          Math.max(0.55, Math.abs(Math.cos(((t * n) / 2) % Math.PI)) ** 0.4 + 0.3);
        return [Math.cos(t) * e, Math.sin(t) * e * 0.8];
      }),
    );
  },
  panel: (_, ratio) => `M-1 ${-ratio}H1V${ratio}H-1Z`,
};
/** 花紋紙輪流用的顏色 */
export const sheetTones = ([base, a, b, c, dark]: Palette): string[] => [
  a,
  b,
  c,
  mix(a, base, 0.5),
  mix(b, base, 0.5),
  mix(c, base, 0.45),
  mix(base, dark, 0.12),
  base,
];
const TONE_IDS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

/** 塗鴉：一條線的點，中心 (0, 0)、大約 ±1 */
const ring = (n: number, at: (t: number) => Pt): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => at((TAU * i) / n));
export const DOODLES: Record<DoodleId, { soft: boolean; pts: (r: Rough) => Pt[] }> = {
  swirl: {
    soft: true,
    pts: (r) =>
      Array.from(
        { length: 34 },
        (_, i): Pt => [
          Math.cos(i * 0.62) * (i / 34),
          Math.sin(i * 0.62) * (i / 34) * r.range(0.92, 1.08),
        ],
      ),
  },
  zigzag: {
    soft: false,
    pts: (r) =>
      Array.from(
        { length: 9 },
        (_, i): Pt => [i / 4 - 1, (i % 2 ? -0.35 : 0.35) * r.range(0.7, 1.2)],
      ),
  },
  star: {
    soft: false,
    pts: () => ring(5, (t) => [Math.cos(t * 2 - Math.PI / 2), Math.sin(t * 2 - Math.PI / 2)]),
  },
  heart: {
    soft: true,
    pts: () =>
      ring(24, (t) => [
        Math.sin(t) ** 3,
        -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17,
      ]),
  },
  loops: {
    soft: true,
    pts: () =>
      Array.from(
        { length: 30 },
        (_, i): Pt => [i / 14.5 - 1 + Math.cos(i * 1.1) * 0.16, Math.sin(i * 1.1) * 0.26],
      ),
  },
  crown: {
    soft: false,
    pts: () => [
      [-0.8, 0.55],
      [-1, -0.5],
      [-0.45, 0.05],
      [0, -0.75],
      [0.45, 0.05],
      [1, -0.5],
      [0.8, 0.55],
      [-0.8, 0.55],
    ],
  },
  flower: {
    soft: true,
    pts: () =>
      ring(50, (t) => {
        const q = 0.62 + 0.38 * Math.cos(5 * t);
        return [Math.cos(t) * q, Math.sin(t) * q];
      }),
  },
  house: {
    soft: false,
    pts: () => [
      [-0.65, 0.8],
      [-0.65, -0.1],
      [0.65, -0.1],
      [0.65, 0.8],
      [-0.65, 0.8],
      [0.65, -0.1],
      [0, -0.85],
      [-0.65, -0.1],
      [0.65, 0.8],
    ],
  },
  moon: {
    soft: true,
    pts: () => [
      ...Array.from({ length: 13 }, (_, i): Pt => {
        const t = -1.2 - ((TAU - 2.4) * i) / 12;
        return [Math.cos(t), Math.sin(t)];
      }),
      ...Array.from({ length: 9 }, (_, i): Pt => {
        const t = 1.75 + ((TAU - 3.5) * i) / 8;
        return [0.55 + Math.cos(t) * 0.95, Math.sin(t) * 0.95];
      }),
    ],
  },
  ghost: {
    soft: true,
    pts: () => [
      [-0.7, 0.9],
      [-0.7, -0.2],
      [-0.4, -0.85],
      [0, -1],
      [0.4, -0.85],
      [0.7, -0.2],
      [0.7, 0.9],
      [0.45, 0.6],
      [0.22, 0.9],
      [0, 0.6],
      [-0.22, 0.9],
      [-0.45, 0.6],
      [-0.7, 0.9],
    ],
  },
  infinity: {
    soft: true,
    pts: () => ring(32, (t) => [Math.sin(t), Math.sin(t) * Math.cos(t) * 0.9]),
  },
  arrow: {
    soft: false,
    pts: () => [
      [-1, 0.3],
      [-0.3, -0.15],
      [0.9, -0.1],
      [0.45, -0.5],
      [0.95, -0.1],
      [0.5, 0.35],
    ],
  },
};

/** 寫得出來的字（null＝空格；連續的空格只留一個） */
export const runeGlyphs = (text: string) =>
  [...text.toUpperCase()]
    .map((ch) => (ch === ' ' ? null : witchGlyph('archaic', ch)))
    .filter((g, i, all) => g || (i > 0 && all[i - 1]));

export type Scenery = Pick<{ [K in Kind]: Items[K][] }, 'scribbles' | 'strips' | 'sheets'>;
const deg = (v: number) => (v * 180) / Math.PI;
/** 自動排的。每一種空間的亂數都抽，換空間時其他東西才不會跟著變 */
export function autoScenery(d: BarrierDoc, which: LayerId): Scenery {
  const L = d[which];
  const { W, H, M, clear, far, center, r } = arrange(d, which);
  const [cx, cy] = center;
  const pct = (v: number) => (v / M) * 100;
  const at = (x: number, y: number) => ({ x: (x / W) * 100, y: (y / H) * 100 });
  /** 一張紙的花紋與兩個顏色 */
  const look = () => {
    const [a, b] = shuffled(TONE_IDS, r) as [number, number];
    return { paper: r.pick(d.papers), a, b, grain: r.range(16, 42), ratio: 1, pale: 0 };
  };
  const rings = Array.from({ length: 8 }, (_, i): Sheet => {
    const shape = (['scallop', 'burst', 'jag'] as const)[i % 3]!;
    const rough = roll(r, (q) => SHAPE_PATH[shape](q, 1));
    const turn = deg(r.range(0, TAU));
    const x = cx + r.signed() * M * 0.02 * i;
    const y = cy + r.signed() * M * 0.018 * i;
    const size = pct(Math.hypot(W, H) * 0.64 * 0.7 ** i * 2);
    return { shape, rough, ...at(x, y), size, turn, ...look() };
  });
  const scraps = Array.from({ length: 13 }, (_, i): Sheet => {
    const s = M * r.range(0.32, 0.62);
    const rough = roll(r, (q) => SHAPE_PATH.scrap(q, 1));
    const x = ((i % 5) / 4) * W + r.signed() * M * 0.1;
    const y = (Math.floor(i / 5) / 2) * H + r.signed() * M * 0.1;
    const turn = deg(r.signed());
    return { shape: 'scrap', rough, ...at(x, y), size: pct(s * 2), turn, ...look() };
  });
  const w = W / 7;
  const walls = Array.from({ length: 9 }, (_, i): Sheet => {
    const own = look();
    const lean = r.signed() * 0.05;
    /* 從天花板垂下來：繞著上緣歪 */
    const x = (i - 0.5) * w - Math.sin(lean) * H * 0.4;
    const y = Math.cos(lean) * H * 0.4;
    const size = pct(w * 1.24);
    const ratio = H / (w * 1.24);
    return { shape: 'panel', rough: [], ...at(x, y), size, turn: deg(lean), ...own, ratio };
  });
  /* 牆上的大圓窗：三層淡淡的紙 */
  const moon = look();
  const windows = [rings[0]!, rings[1]!, rings[3]!].map(
    (q, n): Sheet => ({
      ...q,
      ...at(cx, cy),
      size: pct(M * 0.34 * 0.76 ** n * 2),
      paper: 'plain',
      a: n === 1 ? 7 : moon.a,
      b: moon.b,
      pale: n === 2 ? 2 : 1,
    }),
  );

  const scribbles = Array.from(
    { length: L.doodles.length ? Math.round((26 * L.scribble) / 100) : 0 },
    (_, i): Doodle => {
      let [x, y] = [0, 0];
      for (let n = 0; n < 30; n++) {
        [x, y] = [r.range(0.02, 0.98) * W, r.range(0.04, 0.96) * H];
        if (far(x, y) > clear + 0.06) break;
      }
      const id = L.doodles[i % L.doodles.length]!;
      const rough = roll(r, DOODLES[id].pts);
      const size = (r.range(24, 74) / 1080) * 200;
      const turn = deg(r.signed() * 0.6);
      const color = r.pick([0, 1, 2, 3, 4, 0]);
      return { id, rough, ...at(x, y), size, turn, color, thick: r.range(2.4, 5) };
    },
  );
  const strip = (y: number, turn: number, dark: boolean): Strip => ({
    x: 50,
    y: y * 100,
    turn: deg(turn),
    from: r.int(0, 40),
    dark,
    size: (58 / 1080) * 100,
    long: 124,
    gap: which === 'front',
  });
  const strips = runeGlyphs(L.runes).some(Boolean)
    ? [
        strip(r.range(0.14, 0.2), r.range(-0.09, -0.04), false),
        strip(r.range(0.78, 0.84), r.range(0.03, 0.08), true),
      ]
    : [];
  const papers = { tunnel: rings, float: scraps, stage: walls }[d.layout];
  const sheets =
    which === 'front'
      ? []
      : [...(d.papers.length ? papers : []), ...(d.layout === 'stage' ? windows : [])];
  return { scribbles, strips, sheets };
}
/** 這一層現在的：自己擺的，或自動排的 */
export function sceneryItems(d: BarrierDoc, which: LayerId): Scenery {
  const { scribbles, strips, sheets } = d[which];
  if (scribbles && strips && sheets) return { scribbles, strips, sheets };
  const auto = autoScenery(d, which);
  return {
    scribbles: scribbles ?? auto.scribbles,
    strips: strips ?? auto.strips,
    sheets: sheets ?? auto.sheets,
  };
}
/** 某一種現在有哪些（整理成可以存的） */
export const itemsOf = <K extends Kind>(d: BarrierDoc, which: LayerId, kind: K): Items[K][] => {
  const own = d[which][kind] as Items[K][] | null;
  if (own) return own;
  const auto =
    kind === 'pieces' ? arrange(d, which).pieces : autoScenery(d, which)[kind as keyof Scenery];
  return fixList(kind, auto) ?? [];
};
