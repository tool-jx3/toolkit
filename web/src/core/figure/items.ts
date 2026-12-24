/**
 * 手上拿的東西。握的地方在 (0, 0)；直的東西往上（劍尖、杖頭在上面），
 * 掛著的（提包、燈籠）從 (0, 0) 往下。
 */
import { light, WHITE } from '@/core/flat/draw';
import type { Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { circle, mix, polygon, rect, star } from '@/core/vector/kit';
import { bar, type Colors, dark, fill, group, pair, rows } from './kit';

export const ITEMS = [
  'none',
  'sword',
  'greatsword',
  'katana',
  'rapier',
  'dagger',
  'axe',
  'hammer',
  'spear',
  'scythe',
  'staff',
  'wand',
  'magicwand',
  'bow',
  'gun',
  'rifle',
  'shield',
  'book',
  'grimoire',
  'lantern',
  'candle',
  'umbrella',
  'parasol',
  'bag',
  'briefcase',
  'basket',
  'bouquet',
  'rose',
  'phone',
  'cup',
  'glass',
  'fan',
  'mic',
  'guitar',
  'camera',
  'flag',
  'balloon',
  'plush',
  'crystal',
  'd20',
  'cards',
  'clipboard',
  'broom',
  'key',
  'magnifier',
  'flame',
  'skull',
  'potion',
] as const;
export type ItemId = (typeof ITEMS)[number];

const WOOD = '#8a5f42';
const PAPER = '#f6efdd';
const FIRE = '#ff9c4a';

export interface ItemArt {
  shapes: Shape[];
  /** up＝直立（不跟著手轉）、swing＝稍微往外斜、aim＝順著前臂 */
  hang: 'up' | 'swing' | 'aim';
  /** 在手的前面（書、手機的後面有手指） */
  over?: boolean;
}
/** 小東西畫大一點，縮小看的時候才看得出來 */
const BIGGER = new Set<ItemId>([
  'dagger',
  'wand',
  'gun',
  'book',
  'lantern',
  'candle',
  'rose',
  'phone',
  'cup',
  'glass',
  'mic',
  'camera',
  'd20',
  'cards',
  'magnifier',
  'skull',
  'potion',
  'crystal',
  'key',
]);
export const itemScale = (id: ItemId): number => (BIGGER.has(id) ? 1.3 : 1.08);

export function item(id: ItemId, c: Colors): ItemArt | null {
  const a = c.item;
  const m = c.metal;
  const md = dark(m, 0.24);
  const up = (shapes: Shape[], over = false): ItemArt => ({ shapes, hang: 'up', over });
  const swing = (shapes: Shape[], over = false): ItemArt => ({ shapes, hang: 'swing', over });
  const aim = (shapes: Shape[]): ItemArt => ({ shapes, hang: 'aim' });
  const blade = (w: number, y0: number, y1: number, tip = w * 1.6): Shape[] => [
    fill(
      `M${num(-w)} ${num(y0)}L${num(-w * 0.9)} ${num(y1 + tip)}L0 ${num(y1)}L${num(w * 0.9)} ${num(y1 + tip)}L${num(w)} ${num(y0)}Z`,
      light(m, 0.45),
      3,
    ),
    fill(`M0 ${num(y0)}V${num(y1)}L${num(w * 0.9)} ${num(y1 + tip)}L${num(w)} ${num(y0)}Z`, m, 2),
  ];
  const grip = (y0: number, y1: number, w = 20, color = dark(a, 0.25)): Shape[] => [
    bar(`M0 ${num(y0)}V${num(y1)}`, color, w),
    ...rows(y0 + 12, y1 - 12, Math.max(2, Math.round(Math.abs(y1 - y0) / 24))).map((y) =>
      bar(`M${num(-w / 2)} ${num(y - 5)}L${num(w / 2)} ${num(y + 5)}`, light(color, 0.25), 4),
    ),
  ];
  const stick = (y0: number, y1: number, w = 20, color = WOOD): Shape[] => [
    bar(`M0 ${num(y0)}V${num(y1)}`, color, w),
    bar(`M${num(w * 0.24)} ${num(y0)}V${num(y1)}`, dark(color, 0.2), w * 0.36),
  ];
  const gem = (x: number, y: number, r: number, color = c.accent): Shape[] => [
    fill(
      `M${num(x)} ${num(y - r * 1.3)}L${num(x + r)} ${num(y)}L${num(x)} ${num(y + r * 1.3)}L${num(x - r)} ${num(y)}Z`,
      color,
      4,
    ),
    fill(
      `M${num(x)} ${num(y - r * 1.1)}L${num(x + r * 0.4)} ${num(y)}L${num(x)} ${num(y + r * 0.2)}L${num(x - r * 0.7)} ${num(y)}Z`,
      light(color, 0.55),
    ),
  ];
  switch (id) {
    case 'none':
      return null;
    case 'sword':
      return swing([
        ...blade(26, -50, -640),
        bar('M0 -60V-560', md, 6),
        ...grip(-40, 60),
        fill('M-92 -62Q0 -34 92 -62L86 -32Q0 -8 -86 -32Z', a, 6),
        circle(0, 74, 20, { fill: a }),
        circle(0, -46, 13, { fill: c.accent }),
      ]);
    case 'greatsword':
      return swing([
        ...blade(58, -80, -900, 110),
        fill('M-16 -90H16V-640L0 -700L-16 -640Z', md),
        ...grip(-60, 130, 26),
        fill('M-140 -96L-120 -46H120L140 -96L70 -74H-70Z', a, 8),
        circle(0, 146, 26, { fill: a }),
        ...gem(0, -72, 22),
      ]);
    case 'katana':
      return swing([
        fill('M-13 -40C-18 -300 -4 -500 48 -700C46 -480 30 -280 17 -40Z', light(m, 0.5), 3),
        fill('M4 -40C4 -300 18 -500 48 -700C46 -480 30 -280 17 -40Z', m),
        ...grip(-24, 130, 24, a),
        fill('M-40 -40Q0 -58 40 -40Q0 -18 -40 -40Z', c.accent, 8),
      ]);
    case 'rapier':
      return swing([
        ...blade(9, -40, -660, 60),
        ...grip(-20, 70, 17),
        bar('M-60 -40Q0 -66 60 -40M-54 -40Q-76 40 0 74', a, 11),
        circle(0, 82, 14, { fill: a }),
      ]);
    case 'dagger':
      return swing([
        ...blade(22, -40, -270, 60),
        ...grip(-26, 54, 20),
        fill('M-50 -48H50L42 -26H-42Z', a, 6),
        circle(0, 64, 14, { fill: c.accent }),
      ]);
    case 'axe':
      return swing([
        ...stick(-520, 180, 24),
        fill(
          'M10 -500C70 -560 150 -560 190 -600C214 -500 214 -400 184 -300C140 -350 70 -360 10 -390Z',
          light(m, 0.35),
          5,
        ),
        fill(
          'M140 -566C176 -580 186 -600 190 -600C214 -500 214 -400 184 -300C176 -320 160 -334 140 -340C164 -420 164 -500 140 -566Z',
          m,
          3,
        ),
        fill('M-10 -480L-70 -500V-390L-10 -410Z', md, 5),
        rect(-22, -506, 44, 124, { fill: a, radius: 8 }),
      ]);
    case 'hammer':
      return swing([
        ...stick(-430, 190, 26),
        rect(-150, -600, 300, 180, { fill: m, radius: 22 }),
        rect(20, -600, 130, 180, { fill: md, radius: 22 }),
        rect(-164, -616, 44, 212, { fill: light(m, 0.4), radius: 14 }),
        rect(120, -616, 44, 212, { fill: dark(m, 0.34), radius: 14 }),
        ...gem(0, -510, 34),
        rect(-24, -424, 48, 40, { fill: a, radius: 8 }),
      ]);
    case 'spear':
      return swing([
        ...stick(-620, 760, 20),
        ...blade(34, -630, -850, 100),
        rect(-18, -644, 36, 54, { fill: a, radius: 8 }),
        fill(
          'M-14 -596C-60 -560 -60 -500 -40 -450C-20 -490 -10 -540 0 -590ZM14 -596C60 -560 60 -500 40 -450C20 -490 10 -540 0 -590Z',
          c.accent,
          4,
        ),
      ]);
    case 'scythe':
      return swing([
        ...stick(-760, 640, 22, dark(WOOD, 0.4)),
        fill(
          'M-6 -790C-180 -820 -400 -740 -500 -540C-380 -660 -200 -700 -4 -690Z',
          light(m, 0.45),
          4,
        ),
        fill('M-6 -720C-200 -740 -380 -680 -500 -540C-380 -660 -200 -700 -4 -690Z', md, 2),
        rect(-24, -800, 48, 124, { fill: a, radius: 10 }),
        ...gem(0, -740, 18),
        bar('M0 -200H60', dark(WOOD, 0.4), 18),
      ]);
    case 'staff':
      return swing([
        ...stick(-600, 760, 22, a),
        bar('M0 -600C-110 -640 -120 -790 0 -830C90 -850 130 -770 90 -720', a, 24),
        circle(4, -712, 52, { fill: c.accent }),
        circle(-12, -730, 17, { fill: light(c.accent, 0.7) }),
        rect(-20, -600, 40, 50, { fill: m, radius: 8 }),
      ]);
    case 'wand':
      return swing([
        bar('M0 50V-190', WOOD, 15),
        bar('M0 50V-20', dark(WOOD, 0.35), 21),
        fill(polygon(star(0, -230, 38, 4, 0.34)), light(c.accent, 0.4), 4),
        circle(44, -270, 7, { fill: c.accent }),
        circle(-40, -190, 6, { fill: c.accent }),
      ]);
    case 'magicwand':
      return swing([
        bar('M0 90V-220', a, 20),
        ...rows(-170, 60, 4).map((y) => bar(`M-9 ${num(y + 8)}L9 ${num(y - 8)}`, WHITE, 6)),
        circle(0, 100, 17, { fill: m }),
        circle(0, -310, 98, { fill: a }),
        circle(0, -310, 76, { fill: light(a, 0.72) }),
        fill(polygon(star(0, -308, 62, 5, 0.48)), c.accent, 8),
        ...pair([
          fill(
            'M92 -330C140 -390 200 -390 220 -370C190 -360 200 -340 176 -330C186 -310 150 -296 96 -300Z',
            WHITE,
            5,
          ),
        ]),
        group(
          [
            fill(
              'M0 0C-20 -34 -60 -38 -66 -24C-72 -4 -70 14 -62 24C-50 34 -20 26 0 0ZM0 0C20 -34 60 -38 66 -24C72 -4 70 14 62 24C50 34 20 26 0 0Z',
              c.accent,
              5,
            ),
            circle(0, 0, 12, { fill: WHITE }),
          ],
          { y: -206 },
        ),
      ]);
    case 'bow':
      return swing([
        bar('M-10 -560L60 0L-10 560', light(m, 0.6), 4),
        bar('M-10 -560C60 -480 -80 -260 -10 -60M-10 560C60 480 -80 260 -10 60', a, 26),
        bar('M-10 -70V70', dark(a, 0.35), 34),
        circle(-10, -560, 14, { fill: m }),
        circle(-10, 560, 14, { fill: m }),
      ]);
    case 'gun':
      return aim([
        group(
          [
            fill('M-20 44L-34 -36H26L10 44Z', dark(a, 0.4), 8),
            rect(-44, -84, 236, 52, { fill: m, radius: 8 }),
            rect(-44, -60, 236, 28, { fill: md, radius: 8 }),
            bar('M30 -30Q34 4 4 6', md, 8),
            rect(178, -92, 10, 12, { fill: md }),
          ],
          { rotate: 90, x: 0, y: 0 },
        ),
      ]);
    case 'rifle':
      return up([
        group(
          [
            fill('M-250 -10L-240 90L-110 40L-60 30V-22H-230Z', WOOD, 8),
            rect(-80, -44, 260, 70, { fill: dark(m, 0.35), radius: 10 }),
            rect(170, -34, 340, 22, { fill: dark(m, 0.5), radius: 6 }),
            rect(140, -20, 180, 40, { fill: WOOD, radius: 10 }),
            fill('M-20 26L-36 100H10L26 26Z', dark(m, 0.5), 6),
            rect(20, 20, 52, 90, { fill: dark(m, 0.42), radius: 8 }),
            rect(-30, -84, 150, 30, { fill: dark(m, 0.55), radius: 12 }),
          ],
          { rotate: -64, x: 20, y: -20 },
        ),
      ]);
    case 'shield':
      return up(
        [
          fill(
            'M-190 -230Q0 -290 190 -230V20C180 180 90 270 0 320C-90 270 -180 180 -190 20Z',
            m,
            12,
          ),
          fill(
            'M-150 -194Q0 -242 150 -194V16C142 140 74 218 0 262C-74 218 -142 140 -150 16Z',
            a,
            4,
          ),
          fill('M0 -230Q90 -222 150 -194V16C142 140 74 218 0 262Z', dark(a, 0.17)),
          bar('M0 -210V240M-140 -20H140', light(m, 0.35), 24),
          circle(0, -20, 48, { fill: m }),
          circle(0, -20, 26, { fill: c.accent }),
        ],
        true,
      );
    case 'book':
      return up([
        fill('M-116 -156H100V22H-116Z', dark(a, 0.3), 8),
        rect(-104, -148, 200, 160, { fill: PAPER, radius: 4 }),
        fill('M-124 -166H92V12H-124Z', a, 8),
        rect(-124, -168, 26, 182, { fill: dark(a, 0.24), radius: 4 }),
        rect(-68, -128, 128, 62, { fill: light(a, 0.6), radius: 6 }),
        bar('M-50 -106H42M-50 -86H20', dark(a, 0.2), 6),
        fill('M56 6V60L70 44L84 60V6Z', c.accent),
      ]);
    case 'grimoire':
      return up([
        group(
          [
            fill(
              'M0 24C-60 -20 -150 -20 -210 6V-150C-150 -180 -60 -176 0 -136C60 -176 150 -180 210 -150V6C150 -20 60 -20 0 24Z',
              a,
              14,
            ),
            fill(
              'M0 6C-60 -34 -140 -34 -196 -14V-154C-140 -180 -60 -176 0 -140C60 -176 140 -180 196 -154V-14C140 -34 60 -34 0 6Z',
              PAPER,
              4,
            ),
            fill('M0 6V-140C60 -176 140 -180 196 -154V-14C140 -34 60 -34 0 6Z', dark(PAPER, 0.08)),
            bar(
              'M-166 -132Q-90 -146 -34 -120M-166 -104Q-90 -118 -34 -92M-166 -76Q-90 -90 -34 -64M34 -64Q90 -90 166 -76',
              dark(PAPER, 0.4),
              6,
            ),
            circle(100, -124, 26, { stroke: c.accent, width: 6 }),
            fill(polygon(star(100, -124, 20, 5, 0.48)), c.accent),
          ],
          { y: -40 },
        ),
        ...[
          [-120, -270, 16],
          [-40, -310, 12],
          [60, -290, 18],
          [150, -250, 12],
        ].map(([x, y, r]) => fill(polygon(star(x!, y!, r! * 1.4, 4, 0.34)), c.accent, 2)),
      ]);
    case 'lantern':
      return up([
        bar('M-40 60Q0 -26 40 60', m, 10),
        fill('M-60 64H60L46 30H-46Z', m, 8),
        rect(-54, 66, 108, 146, { fill: mix('#ffe9a6', FIRE, 0.2), radius: 12 }),
        fill('M0 90C30 126 34 150 26 172C18 192 -18 192 -26 172C-34 150 -14 132 0 90Z', FIRE, 3),
        fill('M0 130C14 148 16 160 12 172C6 182 -6 182 -12 172C-16 160 -6 148 0 130Z', '#fff3c4'),
        bar('M-54 66V212M54 66V212M0 66V84', m, 10),
        fill('M-64 212H64L54 240H-54Z', m, 8),
      ]);
    case 'candle':
      return up([
        fill('M-70 -6Q0 24 70 -6L50 26H-50Z', m, 8),
        bar('M70 0Q110 0 96 30', m, 10),
        rect(-22, -150, 44, 150, { fill: PAPER, radius: 8 }),
        bar('M-14 -146V-100M12 -146V-116', WHITE, 12),
        bar('M0 -150V-168', '#4a4038', 6),
        fill(
          'M0 -248C30 -208 28 -188 20 -172C10 -160 -10 -160 -20 -172C-28 -188 -14 -204 0 -248Z',
          FIRE,
          4,
        ),
        fill(
          'M0 -204C12 -186 12 -178 8 -170C4 -166 -4 -166 -8 -170C-12 -178 -6 -186 0 -204Z',
          '#fff3c4',
        ),
      ]);
    case 'umbrella':
      return swing([
        bar('M0 -90V560', dark(a, 0.5), 12),
        fill('M-6 60C-46 200 -34 400 -8 500H8C34 400 46 200 6 60Z', a, 6),
        fill('M0 60C22 200 20 400 0 500H8C34 400 46 200 6 60Z', dark(a, 0.18)),
        bar('M-34 220Q0 240 34 220', c.accent, 11),
        bar('M0 -80C0 -150 -76 -150 -76 -90', WOOD, 20),
        bar('M0 -80V-10', WOOD, 20),
      ]);
    case 'parasol':
      return up([
        bar('M0 180V-720', dark(a, 0.5), 13),
        bar('M0 180V120', WOOD, 22),
        fill(
          'M-420 -480C-380 -720 -180 -820 0 -826C180 -820 380 -720 420 -480Q350 -530 280 -480Q210 -530 140 -480Q70 -530 0 -480Q-70 -530 -140 -480Q-210 -530 -280 -480Q-350 -530 -420 -480Z',
          a,
          6,
        ),
        fill(
          'M140 -480C150 -640 90 -780 0 -826C180 -820 380 -720 420 -480Q350 -530 280 -480Q210 -530 140 -480Z',
          dark(a, 0.15),
        ),
        bar(
          'M-140 -480C-150 -640 -90 -780 0 -826M140 -480C150 -640 90 -780 0 -826M-280 -480C-270 -640 -130 -790 0 -826M280 -480C270 -640 130 -790 0 -826',
          dark(a, 0.24),
          5,
        ),
        bar('M0 -830V-860', c.accent, 12),
        bar(
          'M-420 -470Q-350 -520 -280 -470Q-210 -520 -140 -470Q-70 -520 0 -470Q70 -520 140 -470Q210 -520 280 -470Q350 -520 420 -470',
          light(a, 0.6),
          10,
        ),
      ]);
    case 'bag':
      return up([
        bar('M-54 90C-60 -10 60 -10 54 90', dark(a, 0.25), 15),
        fill('M-116 86H116L132 270Q0 296 -132 270Z', a, 10),
        fill('M20 86H116L132 270Q80 284 26 284Z', dark(a, 0.17)),
        fill('M-116 86H116L84 180Q0 206 -84 180Z', light(a, 0.18), 6),
        circle(0, 188, 15, { fill: m }),
      ]);
    case 'briefcase':
      return up([
        bar('M-40 66V24H40V66', dark(a, 0.35), 16),
        rect(-160, 60, 320, 210, { fill: a, radius: 16 }),
        rect(20, 60, 140, 210, { fill: dark(a, 0.15), radius: 16 }),
        bar('M-160 140H160', dark(a, 0.35), 9),
        rect(-100, 122, 34, 40, { fill: m, radius: 6 }),
        rect(66, 122, 34, 40, { fill: m, radius: 6 }),
      ]);
    case 'basket':
      return up([
        bar('M-110 130C-100 -50 100 -50 110 130', WOOD, 17),
        ...[
          [-70, 116, c.accent],
          [-20, 100, '#f5b84b'],
          [40, 108, c.accent],
          [84, 122, '#8cc46a'],
        ].map(([x, y, col]) => circle(x as number, y as number, 36, { fill: col as string })),
        fill('M-134 130H134L106 270Q0 290 -106 270Z', '#c89a62', 8),
        bar(
          'M-122 168H122M-116 206H116M-110 242H110M-70 134L-56 276M0 134V282M70 134L56 276',
          dark('#c89a62', 0.24),
          6,
        ),
        bar('M-138 132H138', dark('#c89a62', 0.1), 22),
      ]);
    case 'bouquet': {
      const fl = (x: number, y: number, color: string, r = 1): Shape =>
        group(
          [
            ...[0, 72, 144, 216, 288].map((q) =>
              group([circle(0, -21, 20, { fill: color })], { rotate: q }),
            ),
            circle(0, 0, 12, { fill: '#ffe08a' }),
          ],
          { x, y, scale: r },
        );
      return up([
        fill(
          'M-100 -120C-160 -160 -130 -220 -80 -200C-60 -260 60 -260 80 -200C130 -220 160 -160 100 -120Z',
          '#7fa86a',
          10,
        ),
        fl(-76, -168, c.accent),
        fl(74, -164, light(c.accent, 0.4)),
        fl(0, -216, a),
        fl(-28, -140, WHITE, 1.1),
        fl(34, -136, c.accent, 1.1),
        fill('M-120 -116Q0 -70 120 -116L34 84H-34Z', light(a, 0.7), 8),
        fill('M20 -90L120 -116L34 84H4Z', light(a, 0.5)),
        group(
          [
            fill(
              'M0 0C-20 -34 -60 -38 -66 -24C-72 -4 -70 14 -62 24C-50 34 -20 26 0 0ZM0 0C20 -34 60 -38 66 -24C72 -4 70 14 62 24C50 34 20 26 0 0Z',
              a,
              5,
            ),
            circle(0, 0, 12, { fill: dark(a) }),
          ],
          { y: 30 },
        ),
      ]);
    }
    case 'rose':
      return up([
        bar('M0 90C-8 0 6 -80 0 -170', '#5d8a56', 10),
        fill(
          'M0 -40C40 -80 80 -76 96 -60C70 -30 30 -24 0 -40ZM-2 10C-40 -30 -76 -26 -90 -12C-66 16 -30 24 -2 10Z',
          '#5d8a56',
          4,
        ),
        circle(0, -206, 52, { fill: c.accent }),
        fill(
          'M-52 -214C-40 -270 40 -270 52 -214C30 -180 -30 -180 -52 -214Z',
          light(c.accent, 0.22),
          5,
        ),
        bar(
          'M-24 -226C-10 -250 24 -246 26 -222C24 -204 -6 -204 -4 -222C0 -232 12 -230 12 -222',
          dark(c.accent),
          7,
        ),
      ]);
    case 'phone':
      return up([
        rect(-50, -140, 100, 186, { fill: a, radius: 18 }),
        rect(-42, -130, 84, 166, { fill: mix(a, '#1c1a2e', 0.7), radius: 12 }),
        rect(-32, -112, 64, 60, { fill: light(c.accent, 0.4), radius: 8 }),
        bar('M-28 -34H28M-28 -14H12', WHITE, 7),
      ]);
    case 'cup':
      return up([
        rect(-52, -64, 104, 100, { fill: WHITE, radius: 18 }),
        bar('M52 -44C100 -44 100 18 52 18', WHITE, 16),
        rect(-52, -30, 104, 24, { fill: a }),
        bar(
          'M-20 -92C-30 -112 -8 -124 -20 -146M16 -92C6 -112 28 -124 16 -146',
          light(c.line, 0.7),
          8,
        ),
      ]);
    case 'glass':
      return up([
        fill('M-60 -196H60C62 -110 30 -80 0 -76C-30 -80 -62 -110 -60 -196Z', '#e8f4fa', 6),
        fill('M-56 -150H56C50 -104 26 -88 0 -84C-26 -88 -50 -104 -56 -150Z', c.accent, 2),
        bar('M0 -78V40', '#d5e8f2', 11),
        bar('M-42 44H42', '#d5e8f2', 13),
        bar('M-38 -180V-130', WHITE, 8),
      ]);
    case 'fan': {
      const pt = (d: number, r: number) =>
        `${num(Math.sin((d * Math.PI) / 180) * r)} ${num(-Math.cos((d * Math.PI) / 180) * r)}`;
      return swing([
        fill(
          `M${pt(-66, 110)}L${pt(-66, 290)}A290 290 0 0 1 ${pt(66, 290)}L${pt(66, 110)}A110 110 0 0 0 ${pt(-66, 110)}Z`,
          a,
          6,
        ),
        ...[-55, -33, -11, 11, 33, 55].map((d) =>
          fill(
            `M${pt(d, 110)}L${pt(d, 288)}L${pt(d + 11, 288)}L${pt(d + 11, 110)}Z`,
            dark(a, 0.12),
          ),
        ),
        bar([-66, -44, -22, 0, 22, 44, 66].map((d) => `M0 0L${pt(d, 116)}`).join(''), WOOD, 9),
        circle(...([-60, -196] as const), 26, { fill: light(c.accent, 0.2) }),
        circle(66, -216, 34, { fill: light(c.accent, 0.2) }),
        circle(0, 0, 12, { fill: c.accent }),
        bar('M0 0C-20 50 10 80 -6 130', c.accent, 6),
      ]);
    }
    case 'mic':
      return swing([
        fill('M-20 -60L-14 100H14L20 -60Z', mix(c.line, '#1c1a2e', 0.3), 6),
        rect(-26, -80, 52, 24, { fill: a, radius: 8 }),
        circle(0, -112, 44, { fill: m }),
        bar(
          'M-34 -132L34 -92M-40 -106L20 -74M-16 -152L42 -116M-34 -92L34 -132M-20 -74L40 -106M-42 -116L16 -152',
          md,
          4,
        ),
      ]);
    case 'guitar':
      return up([
        group(
          [
            rect(-19, -440, 38, 330, { fill: dark(WOOD, 0.3), radius: 6 }),
            fill('M-32 -520H32L26 -430H-26Z', a, 6),
            ...rows(-500, -450, 3).flatMap((y) => [
              circle(-38, y, 8, { fill: m }),
              circle(38, y, 8, { fill: m }),
            ]),
            fill(
              'M0 -140C-60 -170 -120 -140 -110 -80C-104 -40 -90 -20 -110 20C-160 60 -160 190 0 196C160 190 160 60 110 20C90 -20 104 -40 110 -80C120 -140 60 -170 0 -140Z',
              a,
              8,
            ),
            fill(
              'M0 -140C60 -170 120 -140 110 -80C104 -40 90 -20 110 20C160 60 160 190 0 196Z',
              dark(a, 0.14),
            ),
            circle(0, 0, 46, { fill: dark(WOOD, 0.6) }),
            circle(0, 0, 52, { stroke: light(a, 0.5), width: 7 }),
            rect(-46, 104, 92, 20, { fill: dark(WOOD, 0.4), radius: 5 }),
            bar('M-10 -430V108M-3 -430V108M4 -430V108M11 -430V108', light(m, 0.5), 2.4),
          ],
          { rotate: 58, x: -40, y: -60 },
        ),
      ]);
    case 'camera':
      return up(
        [
          rect(-100, -110, 200, 140, { fill: dark(a, 0.3), radius: 18 }),
          rect(-100, -74, 200, 68, { fill: a, radius: 0 }),
          rect(-44, -134, 88, 34, { fill: dark(a, 0.3), radius: 8 }),
          circle(0, -38, 54, { fill: m }),
          circle(0, -38, 40, { fill: '#2b3247' }),
          circle(-12, -52, 12, { fill: '#a9c7ee' }),
          rect(58, -100, 26, 16, { fill: WHITE, radius: 4 }),
        ],
        true,
      );
    case 'flag':
      return swing([
        ...stick(-860, 560, 18),
        circle(0, -876, 22, { fill: m }),
        fill('M8 -850C120 -890 220 -800 370 -850V-600C220 -550 120 -640 8 -600Z', a, 6),
        fill(
          'M220 -820C270 -822 310 -830 370 -850V-600C310 -580 270 -574 220 -584Z',
          dark(a, 0.15),
        ),
        fill(polygon(star(160, -724, 62, 5, 0.48)), c.accent, 6),
      ]);
    case 'balloon':
      return up([
        bar('M0 30C-16 -120 24 -240 6 -400', light(c.line, 0.5), 4),
        bar(
          'M0 30C-60 -120 -110 -200 -116 -300M0 30C60 -100 120 -200 130 -330',
          light(c.line, 0.5),
          4,
        ),
        ...(
          [
            [-116, -400, a],
            [132, -430, light(c.accent, 0.35)],
            [6, -510, c.accent],
          ] as const
        ).flatMap(([x, y, col]) => [
          fill(
            `M${x} ${y + 116}C${x - 70} ${y + 70} ${x - 100} ${y - 110} ${x} ${y - 116}C${x + 100} ${y - 110} ${x + 70} ${y + 70} ${x} ${y + 116}Z`,
            col,
            4,
          ),
          fill(`M${x - 12} ${y + 130}L${x} ${y + 112}L${x + 12} ${y + 130}Z`, dark(col), 5),
          bar(`M${x - 46} ${y - 40}Q${x - 44} ${y - 76} ${x - 18} ${y - 88}`, light(col, 0.6), 12),
        ]),
      ]);
    case 'plush':
      return up(
        [
          ...pair([
            circle(66, -150, 34, { fill: a }),
            circle(66, -150, 18, { fill: light(a, 0.5) }),
            fill('M60 -10C110 -20 130 20 110 40C90 50 66 30 50 20Z', a, 6),
            fill('M34 90C90 80 110 130 80 150C50 160 26 140 20 110Z', a, 6),
          ]),
          fill('M-70 20C-80 -40 80 -40 70 20C90 110 40 136 0 136C-40 136 -90 110 -70 20Z', a, 6),
          circle(0, 54, 44, { fill: light(a, 0.5) }),
          circle(0, -92, 92, { fill: a }),
          fill('M-36 -66C-30 -92 30 -92 36 -66C34 -40 -34 -40 -36 -66Z', light(a, 0.5), 6),
          circle(-34, -104, 9, { fill: c.line }),
          circle(34, -104, 9, { fill: c.line }),
          fill('M-10 -80H10L0 -68Z', c.line, 5),
          group(
            [
              fill(
                'M0 0C-20 -34 -60 -38 -66 -24C-72 -4 -70 14 -62 24C-50 34 -20 26 0 0ZM0 0C20 -34 60 -38 66 -24C72 -4 70 14 62 24C50 34 20 26 0 0Z',
                c.accent,
                5,
              ),
              circle(0, 0, 11, { fill: dark(c.accent) }),
            ],
            { y: 2, scale: 0.8 },
          ),
        ],
        true,
      );
    case 'crystal':
      return up([
        fill('M-70 26H70L56 60H-56Z', m, 10),
        fill('M-40 26Q0 -6 40 26Z', md, 6),
        circle(0, -76, 100, { fill: light(a, 0.35) }),
        circle(18, -58, 74, { fill: a }),
        circle(26, -50, 46, { fill: dark(a, 0.2) }),
        fill(polygon(star(10, -70, 34, 4, 0.3)), WHITE, 2),
        bar('M-66 -96C-60 -130 -34 -150 -10 -154', WHITE, 12),
      ]);
    case 'd20': {
      const p = (d: number, r: number) =>
        [Math.cos((d * Math.PI) / 180) * r, -90 + Math.sin((d * Math.PI) / 180) * r] as const;
      const o = [-90, -30, 30, 90, 150, 210].map((d) => p(d, 96));
      const i = [-90, 30, 150].map((d) => p(d, 54));
      return up([
        fill(polygon(o), a, 8),
        fill(polygon([o[1]!, o[2]!, i[1]!]), dark(a, 0.24)),
        fill(polygon([o[2]!, o[3]!, i[1]!]), dark(a, 0.32)),
        fill(polygon([o[3]!, i[1]!, i[2]!]), dark(a, 0.2)),
        fill(polygon([o[0]!, o[1]!, i[1]!, i[0]!]), dark(a, 0.1)),
        fill(polygon([o[0]!, o[5]!, i[2]!, i[0]!]), light(a, 0.24)),
        fill(polygon(i), light(a, 0.1)),
        bar(
          'M-18 -98C-14 -112 2 -110 0 -96C-2 -86 -18 -78 -18 -70H2M20 -108C8 -108 8 -70 20 -70C32 -70 32 -108 20 -108Z',
          WHITE,
          6,
        ),
      ]);
    }
    case 'cards':
      return up(
        [-26, -8, 10, 28].map((r, i) =>
          group(
            [
              rect(-46, -190, 92, 136, { fill: WHITE, radius: 10 }),
              rect(-46, -190, 92, 136, { stroke: dark(WHITE, 0.16), width: 4, radius: 10 }),
              fill(
                i % 2
                  ? 'M0 -160L22 -126L0 -92L-22 -126Z'
                  : 'M0 -88C-60 -126 -30 -166 0 -142C30 -166 60 -126 0 -88Z',
                i % 2 ? c.line : c.accent,
                3,
              ),
            ],
            { rotate: r },
          ),
        ),
      );
    case 'clipboard':
      return up([
        rect(-90, -200, 180, 236, { fill: a, radius: 12 }),
        rect(-76, -178, 152, 200, { fill: WHITE, radius: 4 }),
        rect(-34, -214, 68, 34, { fill: m, radius: 8 }),
        bar('M-56 -140H56M-56 -108H56M-56 -76H30M-56 -44H46M-56 -12H10', dark(WHITE, 0.34), 7),
      ]);
    case 'broom':
      return swing([
        ...stick(-560, 380, 20),
        fill(
          'M-34 -560H34C70 -640 90 -760 78 -850Q40 -826 20 -856Q0 -828 -24 -856Q-46 -828 -78 -850C-90 -760 -70 -640 -34 -560Z',
          '#d9ac62',
          6,
        ),
        bar(
          'M-20 -600C-34 -680 -40 -750 -38 -810M0 -600V-820M20 -600C34 -680 40 -750 40 -810',
          dark('#d9ac62', 0.24),
          6,
        ),
        bar('M-38 -580H38M-44 -610H44', a, 15),
      ]);
    case 'key':
      return swing([
        circle(0, -210, 62, { stroke: m, width: 26 }),
        ...gem(0, -210, 18),
        bar('M0 -146V210', m, 26),
        bar('M8 130H66M8 190H80', m, 24),
        bar('M7 -140V210', md, 8),
      ]);
    case 'magnifier':
      return swing([
        bar('M0 60V-60', WOOD, 26),
        bar('M0 -60V-90', m, 20),
        circle(0, -172, 80, { fill: '#dff1fa' }),
        circle(0, -172, 80, { stroke: m, width: 20 }),
        bar('M-44 -188C-40 -214 -20 -226 0 -228', WHITE, 13),
      ]);
    case 'flame':
      return up([
        fill(
          'M0 -330C90 -220 130 -150 100 -70C80 -10 -80 -10 -100 -70C-124 -140 -60 -170 -50 -240C-20 -220 -14 -190 -14 -170C10 -210 14 -270 0 -330Z',
          a,
          6,
        ),
        fill(
          'M4 -220C56 -150 74 -110 56 -64C40 -30 -44 -30 -58 -64C-72 -104 -34 -124 -26 -164C-8 -150 -4 -134 -4 -120C6 -150 8 -180 4 -220Z',
          light(a, 0.45),
          4,
        ),
        fill('M0 -130C26 -96 34 -78 26 -56C18 -40 -20 -40 -28 -56C-34 -76 -12 -96 0 -130Z', WHITE),
        circle(-104, -200, 9, { fill: a }),
        circle(112, -230, 11, { fill: a }),
        circle(70, -300, 7, { fill: light(a, 0.4) }),
      ]);
    case 'skull':
      return up([
        fill(
          'M-86 -120C-94 -220 94 -220 86 -120C88 -80 66 -66 54 -56V-20H-54V-56C-66 -66 -88 -80 -86 -120Z',
          PAPER,
          8,
        ),
        fill('M30 -190C80 -180 90 -140 86 -120C88 -80 66 -66 54 -56V-20H20Z', dark(PAPER, 0.1)),
        circle(-36, -112, 24, { fill: '#33303f' }),
        circle(36, -112, 24, { fill: '#33303f' }),
        fill('M0 -84L-12 -64H12Z', '#33303f', 4),
        bar('M-26 -44V-22M0 -44V-22M26 -44V-22', dark(PAPER, 0.4), 6),
        circle(-36, -112, 7, { fill: c.accent }),
        circle(36, -112, 7, { fill: c.accent }),
      ]);
    case 'potion':
      return up([
        fill('M-24 -196H24V-130C90 -100 96 10 50 34H-50C-96 10 -90 -100 -24 -130Z', '#e4f2f8', 8),
        fill(
          'M-76 -50Q-30 -66 0 -50Q40 -34 77 -54C84 -10 66 24 46 28H-46C-66 24 -82 -10 -76 -50Z',
          a,
          2,
        ),
        rect(-30, -232, 60, 40, { fill: WOOD, radius: 8 }),
        circle(-20, -10, 11, { fill: light(a, 0.6) }),
        circle(22, -26, 7, { fill: light(a, 0.6) }),
        circle(6, 8, 6, { fill: light(a, 0.6) }),
        bar('M-50 -76C-40 -100 -26 -106 -20 -110', WHITE, 11),
      ]);
  }
}
