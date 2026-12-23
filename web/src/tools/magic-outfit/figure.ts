/**
 * 穿著服裝的人台：正面與背面，兩面的位置一樣。中心 x＝0，頭頂 y＝-505、腳底 y＝490，寬約 ±250。純資料。
 * 疊的順序：背後的東西 → 腿 → 裙子 → 手臂 → 上身 → 袖子 → 領子 → 頭；背面時背後的東西改疊在最上面。
 */
import { num, type Shape } from '@/core/vector';
import { bow, charm } from '@/core/vector/charms';
import { heroineHead, SKIN } from '@/core/vector/heroine';
import { circle, lightness, mix, type Pt, path } from '@/core/vector/kit';
import { wingShapes } from '@/core/vector/magicItems';
import type { OutfitLook } from './model';

const INK = '#4a3450';
/** 頭放大的倍率與位置（heroineHead 的下巴 -168 → 這裡的 -315） */
const HEAD_SCALE = 1.45;
const HEAD_Y = -71;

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

export function figure(l: OutfitLook, rear: boolean): Shape[] {
  const { main, sub, base, trim } = l;
  const deep = (c: string, t = 0.22) => mix(c, '#2a1038', lightness(c) < 0.25 ? -0 : t);
  const pale = (c: string, t = 0.4) => mix(c, '#ffffff', t);
  const cloth = (d: string, fill: string): Shape =>
    path(d, { fill, stroke: INK, width: 3, join: 'round' });
  const fold = (d: string, w = 3, o = 0.32): Shape =>
    path(d, { stroke: INK, width: w, cap: 'round', opacity: o });
  const seam = (d: string, color: string, w = 7): Shape =>
    path(d, { stroke: color, width: w, cap: 'round', join: 'round' });
  const skinDark = mix(SKIN, '#d98a78', 0.4);
  const both = (draw: (s: 1 | -1) => Shape[]): Shape[] => [...draw(-1), ...draw(1)];
  const at = (
    x: number,
    y: number,
    items: Shape[],
    more: { rotate?: number; mirror?: boolean; scale?: number } = {},
  ): Shape => ({
    type: 'group',
    x,
    y,
    items,
    ...more,
  });
  /** 只寫右邊，左邊鏡像 */
  const pair = (items: Shape[]): Shape[] => [at(0, 0, items, { mirror: true }), at(0, 0, items)];

  /* ---- 背後 ---- */
  const wide = l.bottom === 'long' ? 1.12 : 1;
  const behind = (): Shape[] => {
    switch (l.back) {
      case 'none':
        return [];
      case 'bow':
        return rear
          ? [
              bow(0, -92, 300, sub, { tails: 128 }),
              charm(l.charm, 0, -92, 44, { fill: trim, stroke: INK, width: 5 }),
            ]
          : pair([
              cloth('M20 -110C70 -168 160 -176 172 -132C180 -92 120 -72 20 -84Z', sub),
              cloth(
                'M40 -80C90 -20 130 60 168 150L192 124L214 150C176 40 120 -50 60 -96Z',
                deep(sub, 0.16),
              ),
            ]);
      case 'cape': {
        const d = `M-70 -276C-140 -120 -${num(206 * wide)} 120 -${num(216 * wide)} 316${hem(-216 * wide, 216 * wide, 316, 8, 12)}C${num(206 * wide)} 120 140 -120 70 -276Z`;
        return [
          cloth(d, rear ? main : deep(main, 0.35)),
          ...(rear
            ? [
                fold(
                  'M-40 -250C-80 -60 -112 140 -122 320M40 -250C80 -60 112 140 122 320M0 -250V322',
                ),
                seam(`M-${num(208 * wide)} 288Q0 330 ${num(208 * wide)} 288`, trim),
                charm(l.charm, 0, 30, 150, { fill: pale(sub, 0.1), stroke: trim, width: 5 }),
                cloth('M-78 -282C-40 -258 40 -258 78 -282L84 -256C44 -230 -44 -230 -84 -256Z', sub),
              ]
            : []),
        ];
      }
      case 'wings':
        return [
          at(-26, -196, wingShapes('feather', 270, { main, sub }), { mirror: true }),
          at(26, -196, wingShapes('feather', 270, { main, sub })),
          ...(rear ? [charm(l.charm, 0, -186, 62, { fill: trim, stroke: INK, width: 5 })] : []),
        ];
      case 'tails':
        return rear
          ? [
              ...pair([
                cloth('M2 -118L58 -118C92 -20 118 90 116 218L70 262C64 130 40 40 2 -20Z', main),
                seam('M110 210L70 248C62 130 42 48 8 -14', trim, 5),
              ]),
              cloth('M-58 -134H58V-104H-58Z', sub),
              circle(-26, -119, 8, { fill: trim, stroke: INK, width: 2 }),
              circle(26, -119, 8, { fill: trim, stroke: INK, width: 2 }),
            ]
          : pair([
              cloth(
                'M34 -110C110 -20 168 90 176 220L128 250C124 130 90 30 34 -40Z',
                deep(main, 0.35),
              ),
            ]);
    }
  };
  /* ---- 腿 ---- */
  const LEG =
    'M6 -30L66 -40C68 40 58 130 50 204C56 270 50 340 40 420L18 420C12 340 8 270 14 204C10 130 6 60 6 -30Z';
  const shoe = (fill: string, heel = 14): Shape[] =>
    rear
      ? [
          cloth('M14 410L44 410C48 440 48 460 46 476L16 476C12 456 12 436 14 410Z', fill),
          cloth(`M20 476H44V${476 + heel}H20Z`, deep(fill)),
        ]
      : [
          cloth(
            'M14 408L44 408C46 436 58 456 62 472C62 486 14 488 10 474C8 456 12 434 14 408Z',
            fill,
          ),
          cloth(
            `M10 474C14 486 58 486 62 472L62 ${474 + heel}C44 ${480 + heel} 20 ${480 + heel} 10 ${474 + heel}Z`,
            deep(fill),
          ),
        ];
  const legs = (): Shape[] => {
    const skin = cloth(
      LEG,
      l.legs === 'tights' ? mix(base, INK, lightness(base) > 0.6 ? 0.72 : 0) : SKIN,
    );
    const wear: Shape[] = (() => {
      switch (l.legs) {
        case 'boots':
          return [
            cloth('M10 224L56 218C58 280 52 350 46 412L14 412C10 350 6 284 10 224Z', main),
            ...shoe(main, 18),
            cloth('M4 210L62 202C64 218 64 232 62 244L6 252C2 238 2 224 4 210Z', base),
            seam('M6 246L62 238', trim, 5),
            ...(rear
              ? [fold('M31 256V408', 3, 0.4)]
              : [
                  charm(l.charm, 34, 226, 27, { fill: sub }),
                  seam(
                    'M18 300L44 316M44 300L18 316M18 330L43 346M43 330L18 346M19 360L42 376M42 360L19 376',
                    trim,
                    3.5,
                  ),
                ]),
          ];
        case 'socks':
          return [
            cloth(
              'M8 96L62 90C60 130 54 170 50 204C56 270 50 340 42 416L16 416C12 340 8 270 14 204C12 170 10 130 8 96Z',
              base,
            ),
            seam('M10 106L61 100', sub, 10),
            ...(rear ? [] : [bow(36, 108, 40, sub, { tails: 34 })]),
            ...shoe(main),
          ];
        case 'tights':
          return [...shoe(main), ...(rear ? [] : [bow(36, 424, 34, sub, { tails: 0 })])];
        case 'ballet':
          return [
            seam(
              'M14 236L52 262M52 236L13 262M13 288L51 314M51 288L14 314M15 340L47 366M47 340L15 366M17 386L43 408M43 386L17 408',
              sub,
              7,
            ),
            seam('M13 226L53 222', sub, 9),
            ...(rear ? [bow(33, 226, 46, sub, { tails: 40 })] : []),
            ...shoe(main, 5),
          ];
        case 'short':
          return [
            cloth(`M16 356L46 354L44 414L16 414Z`, base),
            cloth(`M10 350L52 346${hem(52, 10, 350, 3, 9)}Z`, base),
            ...shoe(main),
            ...(rear
              ? []
              : [seam('M16 420L46 420', deep(main, 0.4), 6), circle(45, 420, 5, { fill: trim })]),
          ];
      }
    })();
    return pair([skin, ...wear]);
  };
  /* ---- 裙子 ---- */
  const waist = -116;
  const tier = (y: number, half: number, fill: string, n: number, depth: number): Shape =>
    cloth(
      `M-44 ${waist}C-${num(half * 0.62)} ${num(waist + (y - waist) * 0.3)} -${num(half * 0.86)} ${num(waist + (y - waist) * 0.62)} -${half} ${y}${hem(-half, half, y, n, depth)}C${num(half * 0.86)} ${num(waist + (y - waist) * 0.62)} ${num(half * 0.62)} ${num(waist + (y - waist) * 0.3)} 44 ${waist}Z`,
      fill,
    );
  const skirt = (): Shape[] => {
    switch (l.bottom) {
      case 'tier':
        return [
          tier(104, 178, base, 9, 15),
          tier(68, 166, pale(sub, 0.3), 8, 15),
          tier(26, 146, main, 7, 16),
          fold(
            'M-22 -104C-40 -60 -66 -20 -92 24M-6 -104C-10 -50 -20 -10 -28 34M22 -104C40 -60 66 -20 92 24M6 -104C10 -50 20 -10 28 34',
          ),
        ];
      case 'pleat': {
        const [y, half] = [62, 160];
        const n = 9;
        const pts: Pt[] = Array.from({ length: n * 2 + 1 }, (_, i) => [
          -half + (half * 2 * i) / (n * 2),
          y + (i % 2 ? 14 : 0) + (1 - (i / n - 1) ** 2) * 12,
        ]);
        const body = `M-44 ${waist}L${pts.map(([a, b]) => `${num(a)} ${num(b)}`).join('L')}L44 ${waist}Z`;
        return [
          tier(76, 150, base, 9, 12),
          cloth(body, main),
          {
            type: 'group',
            clip: body,
            items: [
              path(
                Array.from({ length: n }, (_, i) => {
                  const a = -1 + (2 * i) / n;
                  const b = -1 + (2 * (i + 0.5)) / n;
                  return `M${num(a * 44)} ${waist}L${num(b * 44)} ${waist}L${num(b * half)} 100L${num(a * half)} 100Z`;
                }).join(''),
                { fill: deep(main, 0.16) },
              ),
              seam(`M-${half + 10} 36Q0 60 ${half + 10} 36`, trim, 7),
              seam(`M-${half + 10} 18Q0 42 ${half + 10} 18`, sub, 5),
            ],
          },
        ];
      }
      case 'petal': {
        const petal = (x: number, turn: number, fill: string, k = 1): Shape =>
          at(
            x,
            waist + 4,
            [
              cloth('M-20 0C-74 60 -78 150 0 214C78 150 74 60 20 0Z', fill),
              fold('M0 24V178M-12 40C-30 80 -34 120 -20 160M12 40C30 80 34 120 20 160', 3, 0.22),
            ],
            { rotate: turn, scale: k },
          );
        return [
          tier(56, 158, base, 9, 15),
          petal(-26, 46, pale(sub, 0.25), 0.94),
          petal(26, -46, pale(sub, 0.25), 0.94),
          petal(-14, 23, main),
          petal(14, -23, main),
          petal(0, 0, rear ? main : pale(main, 0.28), 1.02),
        ];
      }
      case 'long':
        return [
          tier(400, 214, base, 11, 13),
          tier(372, 204, main, 9, 14),
          fold(
            'M-24 -100C-60 60 -96 220 -120 376M24 -100C60 60 96 220 120 376M-8 -100C-16 80 -26 240 -34 382M8 -100C16 80 26 240 34 382',
          ),
          ...(rear
            ? []
            : [
                cloth('M-14 -114C-26 60 -50 230 -72 380Q0 412 72 380C50 230 26 60 14 -114Z', base),
                seam('M-14 -110C-26 60 -50 230 -72 378M14 -110C26 60 50 230 72 378', trim, 6),
                ...[60, 160, 260].map((y, i) =>
                  charm(l.charm, 0, y, 34 + i * 10, { fill: pale(sub, 0.2) }),
                ),
              ]),
        ];
      case 'shorts':
        return [
          ...pair([
            cloth('M0 -110H52C92 -80 100 -10 80 40L12 44C4 10 0 -40 0 -110Z', sub),
            cloth(`M10 36L84 30${hem(84, 10, 38, 4, 10)}Z`, base),
            seam('M12 36L82 31', trim, 5),
          ]),
          tier(-42, 112, main, 6, 14),
        ];
    }
  };
  /* ---- 手臂 ---- */
  const ARM =
    'M58 -270C84 -270 92 -246 100 -222C116 -180 132 -150 142 -122C154 -84 164 -44 170 -8L146 -2C136 -40 124 -76 112 -108C98 -140 78 -180 64 -214Z';
  const arms = (): Shape[] =>
    pair([
      cloth(
        'M147 -8L170 -14C180 4 184 22 178 38C172 50 158 48 152 36C146 24 146 8 147 -8Z',
        l.gloves === 'none' ? SKIN : base,
      ),
      cloth(ARM, SKIN),
      ...(l.gloves === 'none'
        ? []
        : l.gloves === 'short'
          ? [
              cloth('M140 -34L166 -42L172 -4L146 2Z', base),
              cloth('M132 -46L166 -58L174 -36L140 -24Z', main),
              circle(153, -41, 6, { fill: trim, stroke: INK, width: 2 }),
            ]
          : [
              cloth(
                'M110 -112L144 -124C154 -84 164 -44 171 -6L146 2C136 -40 124 -76 110 -112Z',
                base,
              ),
              seam('M112 -108L144 -120', sub, 9),
              ...(rear ? [] : [charm(l.charm, 152, -34, 20, { fill: main })]),
            ]),
    ]);
  const sleeves = (): Shape[] => {
    switch (l.sleeve) {
      case 'none':
        return l.collar === 'off'
          ? []
          : pair([cloth('M50 -284C74 -280 84 -262 84 -240C74 -248 62 -250 54 -246Z', main)]);
      case 'puff':
        return pair([
          cloth(
            'M52 -286C96 -306 136 -268 126 -216C116 -192 84 -192 68 -206C58 -230 52 -256 52 -286Z',
            pale(main, 0.3),
          ),
          fold('M66 -284C84 -266 94 -240 92 -206M92 -286C108 -266 114 -240 110 -204'),
          cloth('M66 -214C84 -198 112 -198 128 -216L128 -196C112 -182 84 -182 70 -196Z', sub),
        ]);
      case 'tight':
        return pair([
          cloth(
            'M54 -284C86 -284 94 -252 102 -226C118 -184 134 -154 144 -126C156 -88 164 -56 168 -26L144 -18C134 -50 122 -78 110 -106C96 -138 76 -180 62 -212Z',
            main,
          ),
          cloth('M136 -44L168 -54L174 -26L144 -16Z', base),
          fold('M112 -120L134 -132M108 -134L128 -144'),
        ]);
      case 'bell':
        return pair([
          cloth(
            'M54 -284C86 -284 94 -252 102 -226C122 -180 160 -110 222 -40C196 -8 156 14 110 14C116 -40 100 -110 62 -212Z',
            main,
          ),
          cloth(`M222 -40C196 -8 156 14 110 14L112 -8C150 -10 184 -28 208 -56Z`, base),
          fold('M84 -220C110 -150 140 -90 160 -20M78 -200C100 -140 116 -80 124 -10'),
          seam('M211 -52C186 -26 150 -8 112 -6', trim, 5),
        ]);
      case 'wide':
        return pair([
          cloth(
            'M54 -284C84 -286 96 -256 106 -230L190 -62C204 20 208 90 200 158C166 170 122 168 98 152C106 80 104 -20 92 -90C80 -140 70 -180 62 -212Z',
            main,
          ),
          cloth('M186 -70L200 -40C206 30 208 90 200 158L176 164C184 90 184 10 170 -62Z', base),
          fold('M108 -120C124 -40 130 60 124 156M134 -110C152 -30 158 70 152 160'),
          charm(l.charm, 146, 96, 44, { fill: pale(sub, 0.15) }),
        ]);
    }
  };
  /* ---- 上身 ---- */
  const TOP =
    'M-68 -272C-40 -288 40 -288 68 -272C72 -232 64 -192 56 -164C50 -144 48 -128 48 -108L-48 -108C-48 -128 -50 -144 -56 -164C-64 -192 -72 -232 -68 -272Z';
  const chest = (): Shape[] => {
    const bare = l.collar === 'off';
    const line0 = bare ? -238 : -300;
    const shell = bare
      ? 'M-66 -238Q0 -250 66 -238C70 -210 62 -186 56 -164C50 -144 48 -128 48 -108L-48 -108C-48 -128 -50 -144 -56 -164C-62 -186 -70 -210 -66 -238Z'
      : TOP;
    const detail: Shape[] = (() => {
      if (rear)
        return l.top === 'corset'
          ? [
              seam(
                'M-14 -226L14 -208M14 -226L-14 -208M-14 -196L14 -178M14 -196L-14 -178M-14 -166L14 -148M14 -166L-14 -148',
                sub,
                5,
              ),
            ]
          : [
              fold('M0 -270V-112', 3, 0.5),
              fold('M-34 -266C-30 -220 -30 -160 -28 -112M34 -266C30 -220 30 -160 28 -112', 3, 0.22),
            ];
      switch (l.top) {
        case 'panel':
          return [
            path('M-24 -300L24 -300C22 -230 18 -160 14 -108L-14 -108C-18 -160 -22 -230 -24 -300Z', {
              fill: base,
              stroke: INK,
              width: 2.5,
            }),
            ...[-214, -182, -150].map((y) =>
              circle(0, y, 6.5, { fill: trim, stroke: INK, width: 2 }),
            ),
          ];
        case 'corset':
          return [
            path('M-76 -200C-40 -222 -14 -214 0 -190C14 -214 40 -222 76 -200V-90H-76Z', {
              fill: deep(main, 0.3),
              stroke: INK,
              width: 3,
            }),
            fold('M-34 -206V-108M34 -206V-108', 3, 0.5),
            seam('M-13 -180L13 -164M13 -180L-13 -164M-13 -152L13 -136M13 -152L-13 -136', sub, 5),
          ];
        case 'button':
          return [
            fold('M22 -270C24 -210 22 -150 22 -110', 3, 0.5),
            ...[-222, -186, -150].flatMap((y) =>
              [-20, 12].map((x) => circle(x - 2, y, 7, { fill: trim, stroke: INK, width: 2 })),
            ),
            seam('M34 -240H52', sub, 6),
          ];
        case 'wrap':
          return [
            path('M-70 -290L-36 -290L44 -108L6 -108Z', { fill: base, stroke: INK, width: 2.5 }),
            path('M70 -290L36 -290L-44 -108L-4 -108Z', { fill: base, stroke: INK, width: 2.5 }),
            path('M70 -290L52 -290L-30 -108L-10 -108Z', { fill: sub }),
          ];
      }
    })();
    return [
      cloth(TOP, SKIN),
      cloth(shell, main),
      { type: 'group', clip: shell, items: detail },
      path(shell, { stroke: INK, width: 3, join: 'round' }),
      ...(l.top === 'wrap'
        ? [
            cloth('M-54 -156C-20 -146 20 -146 54 -156L52 -100C20 -92 -20 -92 -52 -100Z', sub),
            seam('M-52 -128Q0 -118 52 -128', trim, 7),
          ]
        : [
            cloth('M-50 -124Q0 -114 50 -124V-102Q0 -92 -50 -102Z', l.back === 'tails' ? sub : trim),
          ]),
      ...(!rear && l.top !== 'wrap'
        ? [charm(l.charm, 0, -109, 30, { fill: sub, stroke: INK, width: 6 })]
        : []),
      ...(line0 > -300 && !rear
        ? [fold('M-30 -270C-16 -262 -8 -262 0 -258C8 -262 16 -262 30 -270', 2.5, 0.35)]
        : []),
    ];
  };
  /* ---- 領子與脖子 ---- */
  const neck = cloth('M-17 -330H17L20 -284C10 -272 -10 -272 -20 -284Z', skinDark);
  const jewel = (y: number, r = 15): Shape[] => [
    circle(0, y, r * 1.35, { fill: trim, stroke: INK, width: 2.5 }),
    circle(0, y, r, { fill: sub }),
    circle(-r * 0.3, y - r * 0.35, r * 0.28, { fill: '#ffffff' }),
  ];
  const collar = (): Shape[] => {
    switch (l.collar) {
      case 'sailor':
        return rear
          ? [
              cloth(
                'M-66 -286C-30 -276 30 -276 66 -286C80 -256 84 -222 82 -186Q0 -174 -82 -186C-84 -222 -80 -256 -66 -286Z',
                base,
              ),
              seam('M-72 -198Q0 -188 72 -198L68 -250', sub, 6),
              seam('M-72 -198L-68 -250', sub, 6),
            ]
          : [
              ...pair([
                cloth(
                  'M14 -290C40 -290 64 -284 80 -270C80 -242 66 -226 44 -214L0 -196C10 -230 14 -260 14 -290Z',
                  base,
                ),
                seam('M70 -262C66 -244 54 -234 38 -226L10 -214', sub, 5),
              ]),
              bow(0, -206, 116, sub, { tails: 62 }),
              ...jewel(-206),
            ];
      case 'ribbon':
        return [
          cloth('M-26 -300C-10 -288 10 -288 26 -300L30 -272C10 -258 -10 -258 -30 -272Z', base),
          ...(rear ? [] : [bow(0, -254, 150, sub, { tails: 96 }), ...jewel(-254)]),
        ];
      case 'high':
        return [
          cloth('M-24 -318C-10 -308 10 -308 24 -318L32 -268C12 -252 -12 -252 -32 -268Z', main),
          seam('M-23 -312C-10 -302 10 -302 23 -312', trim, 5),
          ...(rear
            ? []
            : [
                cloth(
                  'M0 -262C-22 -250 -30 -216 -22 -192L0 -204L22 -192C30 -216 22 -250 0 -262Z',
                  base,
                ),
                ...jewel(-262),
              ]),
        ];
      case 'off':
        return [
          cloth(
            `M-112 -250Q0 -272 112 -250C116 -236 114 -226 108 -216${hem(108, -108, -214, 7, 12)}C-114 -226 -116 -236 -112 -250Z`,
            base,
          ),
          seam('M-110 -244Q0 -264 110 -244', sub, 6),
          ...(rear ? [] : jewel(-246, 13)),
          cloth('M-18 -312C-8 -304 8 -304 18 -312L18 -300C8 -292 -8 -292 -18 -300Z', sub),
        ];
      case 'shawl':
        return [
          cloth(
            `M-30 -298C-80 -286 -122 -250 -134 -188${hem(-134, rear ? 134 : -18, -188, rear ? 7 : 3, 12)}${rear ? '' : `C-18 -220 -8 -256 0 -270C8 -256 18 -220 18 -188${hem(18, 134, -188, 3, 12)}`}C122 -250 80 -286 30 -298C10 -286 -10 -286 -30 -298Z`,
            sub,
          ),
          fold('M-60 -280C-84 -250 -92 -220 -94 -186M60 -280C84 -250 92 -220 94 -186'),
          ...(rear
            ? [charm(l.charm, 0, -226, 46, { fill: trim })]
            : [bow(0, -272, 84, main, { tails: 60 }), ...jewel(-272, 11)]),
        ];
    }
  };
  /* ---- 頭 ---- */
  const h = heroineHead({ hair: l.hair, hairColor: l.hairColor, main, sub, charm: l.charm });
  const big = (items: Shape[]): Shape => at(0, HEAD_Y, items, { scale: HEAD_SCALE });
  const hairDark = mix(l.hairColor, '#2a1030', 0.28);
  const cap: Shape[] = [
    path(
      'M-55 -196C-68 -262 -46 -296 0 -297C46 -296 68 -262 55 -196C58 -172 44 -156 0 -154C-44 -156 -58 -172 -55 -196Z',
      { fill: l.hairColor },
    ),
    path(
      'M0 -296C-4 -250 -6 -200 -4 -158M-20 -292C-36 -250 -40 -204 -34 -162M20 -292C36 -250 40 -204 34 -162',
      {
        stroke: hairDark,
        width: 2.6,
        cap: 'round',
        opacity: 0.5,
      },
    ),
    path('M-40 -262C-22 -274 22 -274 40 -262', {
      stroke: mix(l.hairColor, '#ffffff', 0.4),
      width: 6,
      cap: 'round',
      opacity: 0.8,
    }),
  ];
  /* 從後面看：雙馬尾與捲髮去掉後腦杓那片、馬尾去掉脖子後那片；短髮換成亮的顏色；長髮可以撥到前面 */
  const rearHair: Shape[] =
    l.hair === 'twin' || l.hair === 'curl'
      ? h.back.slice(1)
      : l.hair === 'pony'
        ? h.back.slice(0, 2)
        : l.hair === 'bob'
          ? h.back.map((s) => (s.type === 'path' ? { ...s, fill: l.hairColor } : s))
          : l.aside
            ? both((s) => [
                path(
                  `M${s * 40} -230C${s * 78} -210 ${s * 82} -150 ${s * 74} -96C${s * 70} -60 ${s * 78} -30 ${s * 70} -4C${s * 58} -20 ${s * 56} -50 ${s * 56} -84C${s * 56} -120 ${s * 52} -150 ${s * 40} -170Z`,
                  { fill: l.hairColor },
                ),
              ])
            : h.back;
  const ties: Shape[] =
    l.head === 'bow'
      ? h.trims.slice(0, rear ? -1 : undefined)
      : l.hair === 'twin' || l.hair === 'curl'
        ? [-60, 60].map((x) => circle(x, -254, 9, { fill: sub, stroke: INK, width: 1.6 }))
        : l.hair === 'pony'
          ? [circle(38, -284, 10, { fill: sub, stroke: INK, width: 1.6 })]
          : [];
  const headwear = (): Shape[] => {
    switch (l.head) {
      case 'none':
      case 'bow':
        return [];
      case 'tiara':
        return rear
          ? [seam('M-50 -264Q0 -282 50 -264', trim, 5)]
          : [
              path(
                'M-46 -262Q0 -290 46 -262L38 -280L26 -276L16 -300L6 -286L0 -322L-6 -286L-16 -300L-26 -276L-38 -280Z',
                { fill: trim, stroke: INK, width: 2, join: 'round' },
              ),
              circle(0, -286, 6, { fill: sub, stroke: INK, width: 1.6 }),
              circle(-22, -278, 3.4, { fill: main }),
              circle(22, -278, 3.4, { fill: main }),
            ];
      case 'hat':
        return [
          at(
            18,
            -294,
            [
              path('M-30 0L-26 -46Q0 -56 26 -46L30 0Z', {
                fill: main,
                stroke: INK,
                width: 2,
                join: 'round',
              }),
              path('M-31 -4Q0 6 31 -4L30 -17Q0 -7 -30 -17Z', {
                fill: sub,
                stroke: INK,
                width: 1.6,
              }),
              path('M-52 0C-40 -10 40 -10 52 0C40 14 -40 14 -52 0Z', {
                fill: deep(main),
                stroke: INK,
                width: 2,
              }),
              path('M-31 -3Q0 7 31 -3L30 -16Q0 -6 -30 -16Z', {
                fill: sub,
                stroke: INK,
                width: 1.6,
              }),
              charm(l.charm, -18, -14, 20, { fill: trim, stroke: INK, width: 7 }),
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
                  { fill: base, stroke: INK, width: 2, opacity: l.aside ? 0.4 : 0.84 },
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
              fill: Math.abs(x) === 22 ? sub : pale(main, 0.3),
              stroke: INK,
              width: 5,
            }),
          ),
        ];
      case 'ears':
        return both((s) => [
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
                fill: mix(main, '#ffffff', 0.5),
              }),
            ],
            { mirror: s < 0 },
          ),
          circle(s * 58, -262, 6, { fill: trim, stroke: INK, width: 1.6 }),
        ]);
    }
  };
  const veilBehind: Shape[] =
    l.head === 'veil' && !rear
      ? [
          big([
            path(
              `M-50 -270C-92 -180 -112 -80 -118 0${hem(-118, 118, 0, 7, 8)}C112 -80 92 -180 50 -270Z`,
              { fill: base, stroke: INK, width: 2, opacity: 0.84 },
            ),
          ]),
        ]
      : [];
  const ground: Shape = path('M-150 490C-150 478 150 478 150 490C150 502 -150 502 -150 490Z', {
    fill: INK,
    opacity: 0.12,
  });
  if (rear)
    return [
      ground,
      ...legs(),
      ...skirt(),
      ...arms(),
      neck,
      ...chest(),
      ...sleeves(),
      ...collar(),
      ...behind(),
      big([...rearHair, ...cap, ...ties, ...headwear()]),
    ];
  return [
    ground,
    ...behind(),
    ...veilBehind,
    big(h.back),
    ...legs(),
    ...skirt(),
    neck,
    ...arms(),
    ...chest(),
    ...sleeves(),
    ...collar(),
    big([...h.face, ...h.bangs, ...ties, ...headwear()]),
  ];
}
