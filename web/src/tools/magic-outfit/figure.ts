/**
 * 穿著服裝的人台：正面與背面，兩面的位置一樣。中心 x＝0，頭頂 y＝-505、腳底 y＝490，寬約 ±250。純資料。
 * 比例和內建的小人（`core/vector/heroine`）是同一套：約三頭多身，肩、胸、腰、裙子有轉折，手腳看得出關節。
 * 疊的順序：背後的東西 → 腿 → 裙子 → 手臂 → 上身 → 袖子 → 領子 → 頭；背面時背後的東西改疊在最上面。
 */
import { num, type Shape } from '@/core/vector';
import { charm } from '@/core/vector/charms';
import { headShapes, rearHair } from '@/core/vector/heroine';
import { FLESH, palm } from '@/core/vector/heroine/body';
import { cuff, frillRing, layer, NECKLINE, puff, shoe } from '@/core/vector/heroine/dress';
import {
  cel,
  group,
  jointed,
  type Knot,
  lace,
  limbShape,
  ribbon,
  type Skirt,
  streamer,
  strip,
  stroke,
  type Tone,
  tone,
  widths,
} from '@/core/vector/heroine/kit';
import { circle, lightness, mix, type Pt, path, smooth } from '@/core/vector/kit';
import { wingShapes } from '@/core/vector/magicItems';
import type { OutfitLook } from './model';

const INK = '#4a3450';
/** 頭放大的倍率與位置（headShapes 的下巴 -157 → 這裡的 -240） */
const HEAD_SCALE = 1.85;
const HEAD_Y = 50;
/** 上身與裙子照自己的座標畫（肩膀 -276、腰 -112），整組往下移多少 */
const DOWN = 68;

/** 一排荷葉邊：由左到右 n 個，往下 depth */
const hem = (x0: number, x1: number, y: number, n: number, depth: number): string => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n;
    const b = x0 + ((x1 - x0) * (i + 1)) / n;
    d += `Q${num((a + b) / 2)} ${num(y + depth * 2)} ${num(b)} ${num(y)}`;
  }
  return d;
};

/* ---------- 手臂：從肩膀、手肘到手腕的中線 ---------- */
const ARM_LINE = jointed([
  [68, -266],
  [116, -146],
  [146, -36],
]);
const ARM = widths([18, 18, 16.5, 15, 15, 13.5, 11]);
const cutArm = (from: number, to: number): Knot[] => {
  const last = ARM_LINE.length - 1;
  return ARM_LINE.slice(Math.round(from * last), Math.round(to * last) + 1).filter(
    (_, i, all) => i % 2 === 0 || i === all.length - 1,
  );
};
/** 手臂或袖子的一段；more 是比皮膚寬多少 */
const armPart = (
  t: Tone,
  from: number,
  to: number,
  more: (t: number) => number = () => 0,
): Shape[] => {
  const k = cutArm(from, to);
  /* 肩膀那一端收圓 */
  const w = (v: number): number => (ARM(v) + more(v)) * Math.sqrt(Math.min(1, (v + 0.004) / 0.1));
  return cel(
    limbShape(k, w, (v) => -w(v)),
    t,
    [
      path(
        strip(
          k,
          (v) => -w(v) * 0.4,
          (v) => -w(v) * 1.2,
        ),
        { fill: t.shade, opacity: 0.6 },
      ),
    ],
    2.6,
  );
};
/** 繞著手臂的一圈 */
const armRing = (at: number, items: (w: number) => Shape[]): Shape => {
  const k = ARM_LINE[Math.round(at * (ARM_LINE.length - 1))]!;
  return group(items(ARM(at) / 1.4), {
    x: k.p[0],
    y: k.p[1],
    rotate: (Math.atan2(k.n[1], k.n[0]) * 180) / Math.PI,
    scale: 1.4,
  });
};

/* ---------- 腿：外側與內側的弧度（大腿、膝蓋、小腿肚、腳踝） ---------- */
const OUTER: readonly Pt[] = [
  [40, 73],
  [130, 69],
  [205, 60],
  [250, 57],
  [312, 61],
  [375, 53],
  [446, 46],
];
const INNER: readonly Pt[] = [
  [40, 5],
  [130, 11],
  [205, 16],
  [250, 17],
  [312, 14],
  [375, 18],
  [446, 20],
];
const along = (list: readonly Pt[], y: number): number => {
  const after = list.findIndex(([v]) => v > y);
  const i = after < 0 ? list.length - 2 : Math.max(0, after - 1);
  const [a, b] = [list[i]!, list[i + 1]!];
  const t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t);
};
/** 右腿從 y0 到 y1 的一段，比皮膚寬 more */
const legPart = (t: Tone, y0: number, y1: number, more = 0): Shape[] => {
  const n = Math.max(2, Math.round((y1 - y0) / 24));
  const ys = Array.from({ length: n + 1 }, (_, i) => y0 + ((y1 - y0) * i) / n);
  const out = ys.map((y): Pt => [along(OUTER, y) + more, y]);
  const inn = ys.map((y): Pt => [along(INNER, y) - more, y]);
  const [a, b, c] = [inn[0]!, out[0]!, inn[n]!];
  const d = `M${num(a[0])} ${y0}Q${num((a[0] + b[0]) / 2)} ${y0 + 9} ${num(b[0])} ${y0}L${smooth(out).slice(1)}Q${num((c[0] + out[n]![0]) / 2)} ${y1 + 8} ${num(c[0])} ${y1}L${smooth([...inn].reverse()).slice(1)}Z`;
  const mid = ys.map((y): Pt => [along(INNER, y) + (along(OUTER, y) - along(INNER, y)) * 0.28, y]);
  return cel(
    d,
    t,
    [
      path(`M-20 ${y0 - 10}L${smooth(mid).slice(1)}V${y1 + 20}H-20Z`, {
        fill: t.shade,
        opacity: 0.55,
      }),
    ],
    2.6,
  );
};

export function figure(l: OutfitLook, rear: boolean): Shape[] {
  const [main, sub, base, trim] = [tone(l.main), tone(l.sub), tone(l.base), tone(l.trim)];
  const deep = (c: string, t = 0.22) => mix(c, '#2a1038', lightness(c) < 0.25 ? 0 : t);
  const pale = (c: string, t = 0.4) => mix(c, '#ffffff', t);
  /** 有陰影的一塊布；右側的陰影用 `dark`（不給就平塗） */
  const cloth = (d: string, t: Tone, dark?: string, extra: Shape[] = []): Shape =>
    group(
      cel(d, t, [...(dark ? [path(dark, { fill: t.shade, opacity: 0.7 })] : []), ...extra], 2.8),
    );
  const fold = (d: string, t: Tone, w = 2.4, o = 0.5): Shape => stroke(d, t.ink, w, o);
  const seam = (d: string, t: Tone, w = 6): Shape =>
    group([stroke(d, t.ink, w + 2.8), stroke(d, t.base, w)]);
  const at = (
    x: number,
    y: number,
    items: Shape[],
    more: { rotate?: number; mirror?: boolean; scale?: number } = {},
  ): Shape => group(items, { x, y, ...more });
  /** 只寫右邊，左邊鏡像 */
  const pair = (items: Shape[]): Shape[] => [at(0, 0, items, { mirror: true }), at(0, 0, items)];
  /** 緞帶做的蝴蝶結：size 是整個寬 */
  const tie = (x: number, y: number, size: number, t: Tone): Shape =>
    at(x, y, ribbon(t), { scale: size / 104 });
  const badge = (x: number, y: number, size: number, t: Tone, line = trim.ink): Shape =>
    charm(l.charm, x, y, size, { fill: t.base, stroke: line, width: 200 / size });

  /* ---- 背後 ---- */
  const wide = l.bottom === 'long' ? 1.08 : 1;
  const behind = (): Shape[] => {
    switch (l.back) {
      case 'none':
        return [];
      case 'bow': {
        const tails = (long: number, back: boolean): Shape[] =>
          ([-1, 1] as const).flatMap((s) =>
            streamer(
              [
                [s * 10, -96],
                [s * 46, -20 + long * 0.1],
                [s * 58, 70 + long * 0.4],
                [s * 98, 120 + long],
              ],
              13,
              27,
              sub,
              back,
            ),
          );
        return rear
          ? [...tails(80, false), tie(0, -98, 262, sub), badge(0, -98, 40, trim)]
          : [
              ...pair(
                streamer(
                  [
                    [30, -100],
                    [104, -30],
                    [140, 60],
                    [192, 132],
                  ],
                  12,
                  25,
                  sub,
                  true,
                ),
              ),
              at(0, -112, ribbon({ ...sub, base: mix(sub.base, sub.shade, 0.6) }), { scale: 3.1 }),
            ];
      }
      case 'cape': {
        const d = `M-62 -272C-128 -170 -${num(186 * wide)} 90 -${num(204 * wide)} 300${hem(-204 * wide, 204 * wide, 300, 8, 12)}C${num(186 * wide)} 90 128 -170 62 -272Z`;
        const t = rear ? main : tone(deep(l.main, 0.32));
        return [
          cloth(d, t, 'M60 -280C100 -120 110 120 104 330H260V-280Z', [
            stroke(
              'M-36 -250C-74 -60 -100 140 -108 320M36 -250C74 -60 100 140 108 320M-10 -240C-22 -40 -34 160 -36 320M10 -240C22 -40 34 160 36 320',
              t.ink,
              2.4,
              0.4,
            ),
            ...(rear
              ? [
                  stroke(`M-${num(214 * wide)} 274Q0 318 ${num(214 * wide)} 274`, trim.base, 8),
                  charm(l.charm, 0, 40, 130, { fill: sub.base, stroke: trim.base, width: 5 }),
                ]
              : []),
          ]),
          ...(rear
            ? [
                cloth(
                  'M-72 -284C-36 -262 36 -262 72 -284L80 -254C42 -230 -42 -230 -80 -254Z',
                  sub,
                  'M24 -300H100V-220H20Z',
                ),
              ]
            : []),
        ];
      }
      case 'wings':
        return [
          at(-26, -196, wingShapes('feather', 262, { main: l.main, sub: l.sub }), { mirror: true }),
          at(26, -196, wingShapes('feather', 262, { main: l.main, sub: l.sub })),
          ...(rear ? [badge(0, -186, 56, trim)] : []),
        ];
      case 'tails':
        return rear
          ? [
              ...pair([
                cloth(
                  'M2 -122L52 -122C84 -40 112 70 116 190C104 210 88 226 70 238C66 120 42 40 2 -20Z',
                  main,
                  'M2 -130C40 -20 74 90 76 250H-20V-130Z',
                  [stroke('M116 186C104 204 88 220 68 230C64 124 42 44 4 -14', trim.base, 7)],
                ),
              ]),
              cloth('M-54 -136Q0 -124 54 -136L56 -106Q0 -92 -56 -106Z', sub, 'M20 -150H80V-80H20Z'),
              ...[-24, 24].map((x) =>
                circle(x, -116, 7.5, { fill: trim.base, stroke: trim.ink, width: 2 }),
              ),
            ]
          : pair([
              cloth(
                'M34 -110C104 -30 160 80 170 196C158 212 144 224 126 232C122 116 88 24 34 -40Z',
                tone(deep(l.main, 0.32)),
              ),
            ]);
    }
  };
  /* ---- 腿 ---- */
  const step = (t: Tone, strap: Tone | null, boot = false): Shape[] =>
    rear
      ? [
          cloth(
            'M21 432C27 437 39 437 45 432C46 446 50 460 51 470C50 481 16 481 15 470C16 460 20 446 21 432Z',
            t,
            'M10 420H28C24 450 24 470 26 490H10Z',
          ),
          cloth('M16 471C22 478 44 478 50 471L50 484C46 491 20 491 16 484Z', tone(deep(t.base))),
          ...(boot ? [path('M23 426H43V438H23Z', { fill: t.base })] : []),
          ...(strap ? [stroke('M20 446Q33 452 46 446', strap.base, 5)] : []),
        ]
      : [at(33, 444, shoe(t, strap ?? tone(deep(t.base)), !!strap, boot), { scale: 1.1 })];
  const legs = (): Shape[] => {
    const hose = tone(mix(l.base, INK, lightness(l.base) > 0.6 ? 0.72 : 0));
    const skin =
      l.legs === 'tights'
        ? legPart(hose, 40, 446)
        : [
            ...legPart(FLESH, 40, 446),
            rear
              ? stroke('M26 250Q36 255 46 249', FLESH.ink, 1.8, 0.5)
              : stroke('M25 256Q36 266 47 255', FLESH.ink, 1.8, 0.5),
          ];
    const wear: Shape[] = (() => {
      switch (l.legs) {
        case 'boots':
          return [
            ...legPart(main, 262, 446, 3),
            ...step(main, null, true),
            ...legPart(base, 240, 274, 7),
            stroke('M11 268Q36 278 66 268', trim.base, 5),
            ...(rear
              ? [fold('M36 282C38 330 34 390 33 432', main)]
              : [
                  badge(38, 258, 24, sub, sub.ink),
                  stroke(
                    'M25 302L47 316M47 302L25 316M25 330L46 344M46 330L25 344M26 358L45 372M45 358L26 372',
                    trim.base,
                    3.4,
                  ),
                ]),
          ];
        case 'socks':
          return [
            ...legPart(base, 190, 446, 1),
            ...legPart(sub, 190, 206, 4),
            ...(rear ? [] : [tie(40, 200, 38, sub)]),
            ...step(main, sub),
          ];
        case 'tights':
          return [...step(main, null), ...(rear ? [] : [tie(33, 452, 32, sub)])];
        case 'ballet':
          return [
            stroke(
              'M17 300C30 312 44 320 58 324M58 300C44 312 30 320 16 326M18 346C30 356 42 362 54 366M55 346C44 356 32 362 19 368M20 388C30 396 40 402 49 405M50 388C40 396 32 402 21 406',
              sub.ink,
              7.4,
            ),
            stroke(
              'M17 300C30 312 44 320 58 324M58 300C44 312 30 320 16 326M18 346C30 356 42 362 54 366M55 346C44 356 32 362 19 368M20 388C30 396 40 402 49 405M50 388C40 396 32 402 21 406',
              sub.base,
              4.8,
            ),
            seam('M15 292Q38 302 60 292', sub, 6),
            ...(rear ? [tie(37, 294, 44, sub)] : []),
            ...step(main, null),
          ];
        case 'short':
          return [
            ...legPart(base, 384, 446, 1.4),
            at(34, 386, frillRing(base, sub)(12), { scale: 1.35 }),
            ...step(main, sub),
          ];
      }
    })();
    return pair([...skin, ...wear]);
  };
  /* ---- 裙子：腰 y＝-112，和小人的裙子同一套畫法 ---- */
  const K = 1.25;
  const tier = (
    y: number,
    half: number,
    t: Tone,
    folds: number,
    more: Parameters<typeof layer>[2] & { wave?: number; puff?: number } = {},
  ): Shape => {
    const { wave = 7, puff: bulge = 0.4, ...rest } = more;
    const s: Skirt = {
      waist: [0, -112 / K, 47 / K],
      hem: [0, y / K, half / K, 16],
      folds,
      wave,
      puff: bulge,
    };
    return group(layer(s, t, rest), { scale: K });
  };
  const skirt = (): Shape[] => {
    switch (l.bottom) {
      case 'tier':
        return [
          tier(82, 172, base, 9, { lace: [base, 28, 7] }),
          tier(48, 162, tone(pale(l.sub, 0.3)), 8, { lace: [base, 26, 6] }),
          tier(8, 146, main, 7, { trims: [[0.12, trim.base, 3]] }),
        ];
      case 'pleat':
        return [
          tier(56, 150, base, 9, { lace: [base, 26, 6] }),
          tier(42, 154, main, 11, {
            wave: 4.5,
            puff: 0.32,
            trims: [
              [0.09, trim.base, 5],
              [0.2, sub.base, 2.6],
            ],
          }),
        ];
      case 'petal': {
        const petal = (x: number, turn: number, t: Tone, k = 1): Shape =>
          at(
            x,
            -112,
            [
              cloth(
                'M-22 0C-66 52 -74 136 0 200C74 136 66 52 22 0Z',
                t,
                'M6 -10C34 50 38 130 0 210H100V-10Z',
              ),
              fold(
                'M0 30V160M-12 44C-28 78 -32 112 -20 146M12 44C28 78 32 112 20 146',
                t,
                2.2,
                0.35,
              ),
            ],
            { rotate: turn, scale: k },
          );
        const back = tone(pale(l.sub, 0.25));
        return [
          tier(44, 152, base, 9, { lace: [base, 28, 7] }),
          petal(-22, 44, back, 0.92),
          petal(22, -44, back, 0.92),
          petal(-12, 22, main, 0.96),
          petal(12, -22, main, 0.96),
          petal(0, 0, rear ? main : tone(pale(l.main, 0.28))),
        ];
      }
      case 'long':
        return [
          tier(330, 196, base, 11, { lace: [base, 34, 8], puff: 0.2 }),
          tier(300, 188, main, 9, {
            puff: 0.2,
            trims: [
              [0.06, trim.base, 4],
              [0.11, trim.base, 2],
            ],
            extra: rear
              ? []
              : [
                  path('M-10 -96C-20 40 -42 170 -56 290H56C42 170 20 40 10 -96Z', {
                    fill: base.base,
                    stroke: trim.base,
                    width: 5,
                  }),
                ],
          }),
          ...(rear
            ? []
            : [40, 128, 222].map((y, i) =>
                badge(0, y, 32 + i * 9, tone(pale(l.sub, 0.2)), sub.ink),
              )),
        ];
      case 'shorts':
        return [
          ...pair([
            cloth(
              'M0 -112H48C78 -88 88 -30 78 24C56 36 30 38 10 32C4 0 0 -40 0 -112Z',
              sub,
              'M-10 -112H16C20 -60 24 0 26 50H-10Z',
            ),
            cloth(
              lace(
                [
                  [9, 28],
                  [42, 36],
                  [79, 22],
                ],
                5,
                15,
              ),
              base,
            ),
            seam('M10 27Q44 38 78 21', trim, 4),
          ]),
          tier(-46, 104, main, 7, { wave: 6 }),
        ];
    }
  };
  /* ---- 手臂 ---- */
  const hand = (t: Tone): Shape => at(146, -38, palm('rest', t), { rotate: -14, scale: 1.75 });
  const arms = (): Shape[] =>
    pair([
      ...armPart(FLESH, 0, 1),
      ...(l.gloves === 'none'
        ? [hand(FLESH)]
        : l.gloves === 'short'
          ? [
              ...armPart(base, 0.84, 1, () => 1.4),
              hand(base),
              armRing(0.85, cuff(main, trim, 11, 3)),
            ]
          : [
              ...armPart(base, 0.42, 1, () => 1.4),
              hand(base),
              armRing(0.43, frillRing(base, sub, 2)),
              ...(rear ? [] : [badge(136, -72, 18, main, main.ink)]),
            ]),
    ]);
  const sleeves = (): Shape[] => {
    switch (l.sleeve) {
      case 'none':
        return l.collar === 'off'
          ? []
          : pair([
              cloth(
                'M44 -282C70 -286 92 -268 96 -242C86 -238 68 -238 56 -246Z',
                main,
                'M70 -290H110V-230H64Z',
              ),
            ]);
      case 'puff':
        return pair([at(83, -248, puff(tone(pale(l.main, 0.3)), sub, 1.42), { rotate: -20 })]);
      case 'tight':
        return pair([
          ...armPart(main, 0, 0.94, (t) => 3.4 - t),
          armRing(0.9, cuff(base, trim, 13, 4)),
          fold('M104 -156Q116 -150 132 -158M102 -168Q112 -164 124 -170', main),
        ]);
      case 'bell': {
        const flare = widths([4, 4, 3, 4, 14, 32]);
        const k = ARM_LINE[Math.round(0.9 * (ARM_LINE.length - 1))]!;
        const r = ARM(0.9) + flare(0.9);
        return pair([
          at(
            k.p[0],
            k.p[1],
            [
              cloth(
                lace(
                  [
                    [-r - 1, 0],
                    [0, 9],
                    [r + 1, 0],
                  ],
                  8,
                  15,
                ),
                base,
              ),
              path(`M${num(-r)} 0Q0 -12 ${num(r)} 0Q0 15 ${num(-r)} 0Z`, {
                fill: main.ink,
                stroke: main.ink,
                width: 2.4,
              }),
            ],
            { rotate: (Math.atan2(k.n[1], k.n[0]) * 180) / Math.PI },
          ),
          group([hand(l.gloves === 'none' ? FLESH : base)], {}),
          ...armPart(main, 0, 0.9, flare),
          fold('M96 -210C108 -168 124 -120 128 -72M112 -186C126 -146 142 -110 152 -74', main),
        ]);
      }
      case 'wide':
        return pair([
          cloth(
            'M50 -282C84 -288 100 -262 112 -232C134 -182 162 -124 184 -62C200 -10 206 46 200 100C172 118 134 116 108 98C114 40 110 -24 98 -84C88 -134 74 -176 60 -208Z',
            main,
            'M40 -290H70C96 -200 124 -90 130 130H40Z',
            [
              path('M160 -76C178 -16 184 46 176 124H230V-76Z', { fill: base.base }),
              stroke('M160 -76C178 -16 184 46 176 124', trim.base, 6),
              stroke(
                'M114 -150C130 -80 136 20 132 106M96 -200C118 -150 134 -110 144 -66',
                main.ink,
                2.4,
                0.5,
              ),
            ],
          ),
          badge(150, 50, 36, tone(pale(l.sub, 0.15)), sub.ink),
        ]);
    }
  };
  /* ---- 上身：胸廓最寬、腰收一點、再放開接裙子 ---- */
  const SIDE = 'C73 -254 70 -232 69 -214C66 -186 50 -168 49 -146C49 -130 51 -120 55 -108';
  const SIDE_UP =
    'C-51 -120 -49 -130 -49 -146C-50 -168 -66 -186 -69 -214C-70 -232 -73 -254 -72 -262';
  const chest = (): Shape[] => {
    const bare = l.collar === 'off';
    const shell = bare
      ? 'M-70 -234Q0 -250 70 -234C70 -200 50 -170 49 -146C49 -130 51 -120 55 -108Q0 -92 -55 -108C-51 -120 -49 -130 -49 -146C-50 -170 -70 -200 -70 -234Z'
      : `M-40 -284Q0 -${rear ? 272 : 250} 40 -284C56 -280 70 -274 72 -262${SIDE}Q0 -92 -55 -108${SIDE_UP}C-70 -274 -56 -280 -40 -284Z`;
    const dark: Shape = path(
      'M46 -300C52 -230 30 -170 34 -90H110V-300ZM-110 -300H-64C-58 -220 -44 -170 -48 -90H-110Z',
      {
        fill: main.shade,
        opacity: 0.75,
      },
    );
    const line = (d: string, t: Tone): Shape => stroke(d, t.base, 4.4);
    const detail: Shape[] = (() => {
      if (rear)
        return l.top === 'corset'
          ? [
              fold('M-22 -240C-18 -200 -18 -150 -22 -100M22 -240C18 -200 18 -150 22 -100', main),
              line(
                'M-13 -226L13 -208M13 -226L-13 -208M-13 -196L13 -178M13 -196L-13 -178M-13 -166L13 -148M13 -166L-13 -148',
                sub,
              ),
            ]
          : [
              fold('M0 -272V-104', main),
              fold(
                'M-40 -266C-34 -216 -26 -166 -28 -104M40 -266C34 -216 26 -166 28 -104',
                main,
                2.2,
                0.35,
              ),
            ];
      switch (l.top) {
        case 'panel':
          return [
            path('M-26 -300L26 -300C26 -230 17 -170 15 -90H-15C-17 -170 -26 -230 -26 -300Z', {
              fill: base.base,
              stroke: main.ink,
              width: 2.4,
            }),
            path('M7 -300H26C26 -230 17 -170 15 -90H7Z', { fill: base.shade, opacity: 0.7 }),
            ...[-202, -178, -154].map((y) =>
              circle(0, y, 6, { fill: trim.base, stroke: trim.ink, width: 2 }),
            ),
          ];
        case 'corset': {
          const c = tone(deep(l.main, 0.34));
          return [
            path('M-90 -206C-48 -226 -16 -218 0 -198C16 -218 48 -226 90 -206V-80H-90Z', {
              fill: c.base,
              stroke: c.ink,
              width: 2.8,
            }),
            path('M34 -230C44 -190 26 -150 32 -80H90V-230Z', { fill: c.shade, opacity: 0.8 }),
            fold('M-36 -222C-34 -180 -24 -150 -27 -96M36 -222C34 -180 24 -150 27 -96', c, 2.4, 0.8),
            line('M-12 -186L12 -170M12 -186L-12 -170M-12 -158L12 -142M12 -158L-12 -142', trim),
          ];
        }
        case 'button':
          return [
            fold('M22 -280C26 -220 20 -160 22 -96', main),
            fold(
              'M-42 -262C-34 -214 -28 -166 -30 -104M44 -262C36 -214 30 -166 32 -104',
              main,
              2.2,
              0.35,
            ),
            ...[-214, -184, -154].flatMap((y) =>
              [-17, 11].map((x) =>
                circle(x, y, 6.4, { fill: trim.base, stroke: trim.ink, width: 2 }),
              ),
            ),
          ];
        case 'wrap':
          return [
            path('M-74 -300L-34 -300L46 -90L4 -90Z', {
              fill: base.base,
              stroke: base.ink,
              width: 2.4,
            }),
            path('M74 -300L34 -300L-46 -90L-4 -90Z', {
              fill: base.base,
              stroke: base.ink,
              width: 2.4,
            }),
            path('M74 -300L54 -300L-32 -90L-10 -90Z', { fill: sub.base }),
          ];
      }
    })();
    const sash = l.back === 'tails' ? sub : trim;
    return [
      ...(bare
        ? cel(
            'M-40 -284Q0 -262 40 -284C58 -280 72 -272 74 -258L70 -210H-70L-74 -258C-72 -272 -58 -280 -40 -284Z',
            FLESH,
            [],
            2.6,
          )
        : []),
      ...cel(shell, main, [dark, ...detail], 2.8),
      ...(l.top === 'wrap'
        ? [
            cloth('M-52 -160Q0 -148 52 -160L55 -104Q0 -86 -55 -104Z', sub, 'M20 -170H70V-80H22Z'),
            seam('M-51 -132Q0 -118 51 -132', trim, 5),
          ]
        : [cloth('M-50 -132Q0 -118 50 -132L54 -110Q0 -94 -54 -110Z', sash, 'M20 -140H70V-80H22Z')]),
      ...(!rear && l.top !== 'wrap' ? [badge(0, -112, 28, sub)] : []),
      ...(bare && !rear
        ? [stroke('M-28 -266Q-14 -260 -6 -257M28 -266Q14 -260 6 -257', FLESH.ink, 2, 0.45)]
        : []),
    ];
  };
  /* ---- 領子與脖子 ---- */
  const neck = at(0, -70, NECKLINE as Shape[], { scale: 1.5 });
  const jewel = (y: number, r = 12): Shape[] => [
    circle(0, y, r * 1.4, { fill: trim.base, stroke: trim.ink, width: 2.4 }),
    circle(0, y, r, { fill: sub.base, stroke: trim.ink, width: 1.4 }),
    circle(-r * 0.3, y - r * 0.35, r * 0.3, { fill: '#ffffff' }),
  ];
  /** 胸前的蝴蝶結：兩條短尾巴、中間一顆寶石 */
  const chestBow = (y: number, size: number, t: Tone, r = 9): Shape[] => {
    const k = size / 60;
    return [
      ...([-1, 1] as const).flatMap((s) =>
        streamer(
          [
            [s * 4, y + 5],
            [s * 13 * k, y + 22 * k],
            [s * 11 * k, y + 38 * k],
            [s * 22 * k, y + 54 * k],
          ],
          4.4 * k,
          8.6 * k,
          t,
          s < 0,
        ),
      ),
      tie(0, y, size * 1.25, t),
      ...jewel(y, r),
    ];
  };
  const collar = (): Shape[] => {
    switch (l.collar) {
      case 'sailor':
        return rear
          ? [
              cloth(
                'M-44 -288C-22 -276 22 -276 44 -288C66 -284 82 -274 86 -258C86 -236 82 -212 78 -196Q0 -180 -78 -196C-82 -212 -86 -236 -86 -258C-82 -274 -66 -284 -44 -288Z',
                base,
                'M40 -300C48 -260 40 -220 36 -170H100V-300Z',
                [
                  stroke(
                    'M-78 -256C-78 -236 -74 -220 -70 -207Q0 -194 70 -207C74 -220 78 -236 78 -256',
                    sub.base,
                    5,
                  ),
                ],
              ),
            ]
          : [
              ...pair([
                cloth(
                  'M18 -292C46 -290 74 -282 86 -262C86 -238 72 -224 52 -216C32 -210 14 -204 0 -194C10 -224 16 -258 18 -292Z',
                  base,
                  'M0 -200C24 -222 40 -250 40 -300H-20V-190Z',
                  [stroke('M76 -262C76 -244 64 -234 48 -227C32 -221 20 -216 9 -209', sub.base, 5)],
                ),
              ]),
              ...chestBow(-196, 66, sub),
            ];
      case 'ribbon':
        return [
          cloth('M-28 -300Q0 -284 28 -300L36 -274Q0 -250 -36 -274Z', base, 'M10 -310H50V-240H12Z'),
          ...(rear ? [] : chestBow(-250, 80, sub, 10)),
        ];
      case 'high':
        return [
          cloth('M-23 -326Q0 -314 23 -326L31 -278Q0 -260 -31 -278Z', main, 'M8 -330H50V-250H12Z', [
            stroke('M-24 -322Q0 -309 24 -322', trim.base, 6),
          ]),
          ...(rear
            ? []
            : [
                cloth(
                  'M-13 -268C-26 -246 -26 -226 -32 -204C-20 -208 -10 -204 0 -194C10 -204 20 -208 32 -204C26 -226 26 -246 13 -268Z',
                  base,
                  'M4 -270H40V-190H6Z',
                ),
                fold(
                  'M-7 -258C-10 -240 -12 -226 -13 -214M7 -258C10 -240 12 -226 13 -214M0 -258V-206',
                  base,
                ),
                ...jewel(-268, 11),
              ]),
        ];
      case 'off':
        return [
          cloth(
            `M-106 -252Q0 -226 106 -252C112 -238 111 -226 106 -214${hem(106, -106, -214, 7, 13)}C-111 -226 -112 -238 -106 -252Z`,
            base,
            'M40 -260C46 -230 44 -200 40 -180H130V-260Z',
          ),
          seam('M-105 -246Q0 -219 105 -246', sub, 5),
          ...(rear ? [] : jewel(-231, 11)),
          seam('M-17 -306Q0 -298 17 -306', sub, 8),
        ];
      case 'shawl': {
        const half = 'C78 -286 108 -252 116 -202';
        const d = rear
          ? `M-26 -298Q0 -286 26 -298${half}${hem(116, -116, -202, 8, 12)}C-108 -252 -78 -286 -26 -298Z`
          : `M-26 -298Q0 -286 26 -298${half}${hem(116, 0, -202, 4, 12)}${hem(0, -116, -202, 4, 12)}C-108 -252 -78 -286 -26 -298Z`;
        return [
          cloth(
            d,
            sub,
            'M38 -300C62 -260 54 -220 50 -170H140V-300ZM-140 -300H-70C-92 -250 -94 -220 -98 -170H-140Z',
            [stroke('M-116 -210Q-60 -190 0 -192Q60 -190 116 -210', trim.base, 5)],
          ),
          fold('M-56 -284C-76 -256 -80 -230 -80 -204M56 -284C76 -256 80 -230 80 -204', sub),
          ...(rear ? [badge(0, -236, 40, trim)] : chestBow(-276, 62, main, 8)),
        ];
      }
    }
  };
  /* ---- 頭 ---- */
  const look = {
    hair: l.hair,
    hairColor: l.hairColor,
    main: l.main,
    sub: l.sub,
    charm: l.charm,
  };
  const h = headShapes(look);
  const big = (items: readonly Shape[]): Shape => at(0, HEAD_Y, [...items], { scale: HEAD_SCALE });
  const hairDark = mix(l.hairColor, '#2a1030', 0.28);
  const ties: Shape[] =
    l.head === 'bow'
      ? [...h.ties, ...(rear ? [] : h.pin)]
      : l.hair === 'twin' || l.hair === 'curl'
        ? [-63, 63].map((x) => circle(x, -262, 9, { fill: sub.base, stroke: INK, width: 1.6 }))
        : l.hair === 'pony'
          ? [circle(30, -290, 10, { fill: sub.base, stroke: INK, width: 1.6 })]
          : [];
  const headwear = (): Shape[] => {
    switch (l.head) {
      case 'none':
      case 'bow':
        return [];
      case 'tiara':
        return rear
          ? [seam('M-50 -264Q0 -282 50 -264', trim, 4)]
          : [
              path(
                'M-46 -262Q0 -290 46 -262L38 -280L26 -276L16 -300L6 -286L0 -322L-6 -286L-16 -300L-26 -276L-38 -280Z',
                { fill: trim.base, stroke: INK, width: 2, join: 'round' },
              ),
              circle(0, -286, 6, { fill: sub.base, stroke: INK, width: 1.6 }),
              circle(-22, -278, 3.4, { fill: main.base }),
              circle(22, -278, 3.4, { fill: main.base }),
            ];
      case 'hat':
        return [
          at(
            18,
            -294,
            [
              path('M-30 0L-26 -46Q0 -56 26 -46L30 0Z', {
                fill: main.base,
                stroke: INK,
                width: 2,
                join: 'round',
              }),
              path('M-31 -4Q0 6 31 -4L30 -17Q0 -7 -30 -17Z', {
                fill: sub.base,
                stroke: INK,
                width: 1.6,
              }),
              path('M-52 0C-40 -10 40 -10 52 0C40 14 -40 14 -52 0Z', {
                fill: deep(l.main),
                stroke: INK,
                width: 2,
              }),
              path('M-31 -3Q0 7 31 -3L30 -16Q0 -6 -30 -16Z', {
                fill: sub.base,
                stroke: INK,
                width: 1.6,
              }),
              charm(l.charm, -18, -14, 20, { fill: trim.base, stroke: INK, width: 7 }),
            ],
            { rotate: 12 },
          ),
        ];
      case 'veil':
        return [
          ...(rear
            ? [
                path(
                  `M-54 -268C-84 -180 -100 -80 -104 0${hem(-104, 104, 0, 7, 8)}C100 -80 84 -180 54 -268Q0 -300 -54 -268Z`,
                  { fill: base.base, stroke: INK, width: 2, opacity: l.aside ? 0.4 : 0.84 },
                ),
                path('M-20 -270C-34 -180 -40 -80 -40 4M20 -270C34 -180 40 -80 40 4', {
                  stroke: INK,
                  width: 2,
                  opacity: 0.2,
                }),
              ]
            : []),
          ...[-44, -22, 0, 22, 44].map((x) =>
            charm('flower', x, -274 - (1 - (x / 50) ** 2) * 20, 26, {
              fill: Math.abs(x) === 22 ? sub.base : pale(l.main, 0.3),
              stroke: INK,
              width: 5,
            }),
          ),
        ];
      case 'ears':
        return ([-1, 1] as const).flatMap((s) => [
          at(
            s * 36,
            -276,
            [
              path('M-24 8C-24 -26 -8 -52 6 -62C20 -46 28 -20 26 14Z', {
                fill: l.hairColor,
                stroke: hairDark,
                width: 2.4,
                join: 'round',
              }),
              path('M-11 2C-10 -20 -2 -36 6 -44C14 -32 17 -14 16 4Z', {
                fill: mix(l.main, '#ffffff', 0.5),
              }),
            ],
            { mirror: s < 0 },
          ),
          circle(s * 58, -262, 6, { fill: trim.base, stroke: INK, width: 1.6 }),
        ]);
    }
  };
  const veilBehind: Shape[] =
    l.head === 'veil' && !rear
      ? [
          big([
            path(
              `M-50 -270C-92 -180 -112 -80 -118 0${hem(-118, 118, 0, 7, 8)}C112 -80 92 -180 50 -270Z`,
              { fill: base.base, stroke: INK, width: 2, opacity: 0.84 },
            ),
          ]),
        ]
      : [];
  const ground: Shape = path('M-140 486C-140 474 140 474 140 486C140 498 -140 498 -140 486Z', {
    fill: INK,
    opacity: 0.12,
  });
  const low = (items: Shape[]): Shape => at(0, DOWN, items);
  /* 合身的袖子在上身後面，肩膀的線才會順；蓬的、寬的蓋在上身前面 */
  const top =
    l.sleeve === 'tight' || l.sleeve === 'bell'
      ? [...arms(), ...sleeves(), ...chest()]
      : [...arms(), ...chest(), ...sleeves()];
  if (rear)
    return [
      ground,
      ...legs(),
      low([...skirt(), neck, ...top, ...collar(), ...behind()]),
      big([...rearHair(look, l.aside), ...ties, ...headwear()]),
    ];
  return [
    ground,
    low(behind()),
    ...veilBehind,
    big([...h.tails, ...h.nape]),
    ...legs(),
    low([...skirt(), neck, ...top, ...collar()]),
    big([...h.face, ...h.bangs, ...ties, ...headwear()]),
  ];
}
