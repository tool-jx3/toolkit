/** 穿戴：耳朵與角、帽子、頭飾、眼鏡與口罩、衣服、脖子、手。座標和 face.ts、hair.ts 相同 */
import type { Shape } from '@/core/vector';
import { circle, mix, polygon, rect, star } from '@/core/vector/kit';
import { bar, dots, fill, group, pair, strand } from './draw';
import type { Colors, HandId, Look } from './parts';

const WHITE = '#fffdfb';
const dark = (c: string, t = 0.24): string => mix(c, '#1c1a2e', t);
const light = (c: string, t = 0.4): string => mix(c, '#ffffff', t);

/* ---------- 耳朵與角（畫在帽子與瀏海後面） ---------- */

export function horns(look: Look, c: Colors): Shape[] {
  const inner = mix(c.accent, '#ffffff', 0.35);
  switch (look.horn) {
    case 'cat':
      return pair([
        fill('M76 -262C108 -334 158 -396 210 -424C238 -356 252 -270 234 -176Z', c.hair, 8),
        fill('M122 -276C146 -326 172 -358 198 -378C212 -332 216 -276 206 -226Z', inner, 4),
      ]);
    case 'fox':
      return pair([
        fill('M70 -266C92 -372 150 -454 226 -492C264 -400 272 -290 236 -170Z', c.hair, 8),
        fill(
          'M170 -428C186 -450 206 -474 226 -492C240 -458 250 -424 254 -388C226 -384 196 -398 170 -428Z',
          c.shade,
          6,
        ),
        fill('M122 -276C136 -334 160 -376 186 -400C206 -344 212 -284 204 -224Z', inner, 4),
      ]);
    case 'rabbit':
      return pair([
        fill('M58 -270C30 -400 48 -548 112 -566C178 -560 190 -400 158 -250Z', c.hair, 8),
        fill('M88 -290C70 -400 82 -510 112 -526C146 -510 150 -400 132 -280Z', inner, 4),
      ]);
    case 'dog':
      return pair([
        fill(
          'M96 -274C176 -334 268 -302 296 -200C312 -130 296 -76 262 -60C226 -80 208 -150 176 -196Z',
          c.shade,
          8,
        ),
        fill(
          'M150 -262C204 -284 256 -252 272 -190C280 -148 274 -116 260 -98C240 -136 226 -190 150 -262Z',
          c.hair,
          4,
        ),
      ]);
    case 'bear':
      return pair([
        circle(182, -262, 74, { fill: c.hair }),
        circle(186, -266, 42, { fill: inner }),
      ]);
    case 'horns':
      return pair([
        fill('M106 -258C118 -330 178 -352 196 -432C246 -350 238 -268 184 -214Z', c.gear2, 6),
        bar(
          'M136 -292C160 -290 188 -276 204 -258M166 -334C188 -334 208 -326 222 -312',
          dark(c.gear2),
          9,
        ),
      ]);
    case 'ram':
      return pair([
        fill(
          'M130 -240C190 -330 330 -314 340 -190C346 -96 258 -58 208 -104C184 -130 200 -170 232 -166C228 -140 262 -132 276 -162C288 -216 230 -248 180 -190Z',
          c.gear2,
          6,
        ),
        bar(
          'M192 -274L212 -226M254 -290L252 -238M314 -250L286 -210M332 -178L286 -172M296 -106L266 -138',
          dark(c.gear2),
          8,
        ),
      ]);
    case 'antlers':
      return pair([
        bar(
          'M96 -262C116 -340 142 -372 214 -416C246 -438 256 -472 252 -506M150 -368C140 -410 146 -444 164 -472M214 -416C250 -414 284 -424 306 -448',
          c.gear2,
          26,
        ),
      ]);
    default:
      return [];
  }
}
/** 光環（最上面） */
export const halo = (look: Look, c: Colors): Shape[] =>
  look.horn === 'halo'
    ? [group([circle(0, 0, 150, { stroke: c.accent, width: 30 })], { y: -372, stretch: 0.3 })]
    : [];

/* ---------- 帽子 ---------- */

/** 後面的部分（帽簷後半、兜帽） */
export function hatBack(look: Look, c: Colors): Shape[] {
  switch (look.hat) {
    case 'hood':
      return [
        fill(
          'M-292 150C-340 -120 -250 -366 0 -372C250 -366 340 -120 292 150C284 230 250 290 200 330L-200 330C-250 290 -284 230 -292 150Z',
          c.gear,
          6,
        ),
        fill(
          'M-250 150C-292 -110 -220 -322 0 -326C220 -322 292 -110 250 150C240 220 210 270 170 300L-170 300C-210 270 -240 220 -250 150Z',
          dark(c.gear, 0.4),
        ),
      ];
    case 'straw':
      return [group([circle(0, 0, 400, { fill: dark(c.gear, 0.16) })], { y: -150, stretch: 0.36 })];
    case 'witch':
      return [group([circle(0, 0, 410, { fill: dark(c.gear, 0.4) })], { y: -168, stretch: 0.3 })];
    case 'veil':
      return [
        fill(
          'M-262 -40C-300 -250 -160 -346 0 -346C160 -346 300 -250 262 -40C300 160 340 330 372 560L-372 560C-340 330 -300 160 -262 -40Z',
          c.gear,
          6,
        ),
        fill(strand([282, 40], [330, 520], 24, -10), dark(c.gear, 0.12)),
        fill(strand([-282, 40], [-330, 520], 24, 10), dark(c.gear, 0.12)),
      ];
    default:
      return [];
  }
}
export function hatFront(look: Look, c: Colors, dotted: boolean): Shape[] {
  const g = c.gear;
  const net = (
    d: string,
    box: [number, number, number, number],
    a: [number, number],
    b: [number, number],
    color = dark(g, 0.4),
  ): Shape[] => (dotted ? [dots(d, box, a, b, color)] : []);
  switch (look.hat) {
    case 'beanie': {
      const d = 'M-250 -120C-276 -300 -140 -388 0 -388C140 -388 276 -300 250 -120Z';
      return [
        fill(d, g, 4),
        ...net(d, [-260, -390, 520, 280], [-60, -360], [200, -80]),
        bar(
          'M-120 -168C-130 -260 -104 -330 -64 -368M0 -168V-376M120 -168C130 -260 104 -330 64 -368',
          dark(g),
          9,
        ),
        fill(
          'M-262 -176C-90 -226 90 -226 262 -176C272 -146 272 -116 262 -92C90 -142 -90 -142 -262 -92C-272 -116 -272 -146 -262 -176Z',
          light(g, 0.16),
          8,
        ),
        circle(0, -404, 46, { fill: c.gear2 }),
      ];
    }
    case 'cap': {
      const d =
        'M-252 -120C-268 -300 -140 -372 0 -372C140 -372 268 -300 252 -120C100 -176 -100 -176 -252 -120Z';
      return [
        fill(d, g, 4),
        ...net(d, [-260, -380, 520, 280], [60, -340], [-220, -100]),
        bar('M0 -370V-170', dark(g), 8),
        circle(0, -374, 15, { fill: dark(g) }),
        fill(
          'M-244 -132C-120 -196 120 -196 244 -132C268 -100 262 -68 236 -56C120 -120 -120 -120 -236 -56C-262 -68 -268 -100 -244 -132Z',
          c.gear2,
          8,
        ),
        bar('M-222 -84C-110 -140 110 -140 222 -84', dark(c.gear2, 0.18), 7),
        fill(polygon(star(0, -258, 44, 5, 0.46)), c.accent, 8),
      ];
    }
    case 'beret': {
      const d =
        'M-236 -170C-330 -240 -250 -390 -30 -404C190 -414 336 -330 300 -214C286 -176 250 -160 214 -158C70 -214 -90 -212 -236 -170Z';
      return [
        fill(d, g, 6),
        ...net(d, [-60, -410, 370, 260], [0, -300], [280, -160]),
        bar('M20 -402C22 -424 34 -436 50 -442', g, 18),
        bar('M-232 -168C-90 -212 70 -214 214 -158', c.gear2, 24),
      ];
    }
    case 'fedora':
      return [
        fill(
          'M-204 -180C-206 -330 -170 -424 -60 -404C-30 -390 30 -390 60 -404C170 -424 206 -330 204 -180Z',
          g,
          6,
        ),
        bar('M-30 -388C-14 -340 14 -340 30 -388', dark(g), 10),
        fill(
          'M-206 -170C-206 -200 -206 -216 -204 -236C-70 -270 70 -270 204 -236C206 -216 206 -200 206 -170Z',
          c.gear2,
        ),
        fill(
          'M-352 -160C-250 -206 -120 -222 0 -222C120 -222 250 -206 352 -160C330 -122 280 -108 236 -112C90 -166 -90 -166 -236 -112C-280 -108 -330 -122 -352 -160Z',
          g,
          10,
        ),
        bar('M-316 -146C-120 -206 120 -206 316 -146', dark(g), 6),
      ];
    case 'witch':
      return [
        fill(
          'M-196 -180C-180 -330 -110 -450 60 -540C120 -566 190 -540 226 -496C176 -506 146 -492 138 -460C176 -380 194 -290 198 -180Z',
          g,
          6,
        ),
        fill(strand([96, -490], [150, -210], 34, -14), dark(g)),
        fill(
          'M-200 -160C-198 -190 -194 -214 -188 -240C-60 -276 70 -276 190 -240C196 -214 200 -190 202 -160Z',
          c.gear2,
        ),
        fill(
          'M-392 -140C-270 -204 -120 -222 0 -222C120 -222 270 -204 392 -140C340 -106 280 -98 230 -100C80 -160 -80 -160 -230 -100C-280 -98 -340 -106 -392 -140Z',
          g,
          10,
        ),
        rect(-32, -262, 64, 58, { stroke: c.accent, width: 14, radius: 6 }),
      ];
    case 'hood':
      return [
        fill(
          'M-250 40C-286 -160 -214 -320 0 -324C214 -320 286 -160 250 40C276 -20 306 -40 304 -100C300 -290 170 -384 0 -384C-170 -384 -300 -290 -304 -100C-306 -40 -276 -20 -250 40Z',
          g,
          6,
        ),
        bar('M-256 0C-284 -170 -206 -312 0 -318C206 -312 284 -170 256 0', light(g, 0.18), 16),
      ];
    case 'helmet': {
      const d =
        'M-266 -90C-286 -310 -150 -396 0 -396C150 -396 286 -310 266 -90C250 -110 226 -124 200 -132C70 -170 -70 -170 -200 -132C-226 -124 -250 -110 -266 -90Z';
      return [
        fill(d, g, 8),
        ...net(d, [-280, -400, 560, 320], [40, -360], [260, -90]),
        fill('M-46 -394H46L58 -162H-58Z', dark(g, 0.18)),
        bar('M-262 -96C-150 -166 150 -166 262 -96', c.gear2, 20),
        ...pair([circle(232, -152, 15, { fill: c.accent })]),
      ];
    }
    case 'bonnet': {
      const lace = Array.from({ length: 9 }, (_, i) => {
        const a = ((-168 + i * 19.5) * Math.PI) / 180;
        return circle(Math.cos(a) * 262, -46 + Math.sin(a) * 262, 52, { fill: WHITE });
      });
      return [
        ...lace,
        bar('M-246 -96C-214 -236 -112 -300 0 -300C112 -300 214 -236 246 -96', c.gear, 44),
        ...pair([
          group(bowShape(c.gear2, dark(c.gear2)), { x: 252, y: -88, rotate: 78, scale: 0.62 }),
        ]),
        ...(dotted
          ? [-150, -120, -90, -60, -30].map((deg) => {
              const a = (deg * Math.PI) / 180;
              return circle(Math.cos(a) * 246, -62 + Math.sin(a) * 240, 8, {
                fill: light(c.gear, 0.75),
              });
            })
          : []),
      ];
    }
    case 'tophat':
      return [
        group(
          [
            fill('M-104 -30L-120 -214C-50 -238 50 -238 120 -214L104 -30Z', g, 6),
            fill(
              'M-108 -44L-113 -92C-40 -112 40 -112 113 -92L108 -44C40 -62 -40 -62 -108 -44Z',
              c.gear2,
            ),
            fill(
              'M-176 -26C-110 -62 110 -62 176 -26C186 4 100 18 0 18C-100 18 -186 4 -176 -26Z',
              g,
              8,
            ),
          ],
          { x: 96, y: -274, rotate: 16 },
        ),
      ];
    case 'straw':
      return [
        fill('M-196 -190C-200 -330 -120 -402 0 -402C120 -402 200 -330 196 -190Z', g, 6),
        bar(
          'M-150 -330C-60 -360 60 -360 150 -330M-184 -270C-70 -304 70 -304 184 -270',
          dark(g, 0.16),
          8,
        ),
        fill(
          'M-200 -170C-202 -196 -200 -214 -197 -232C-70 -268 70 -268 197 -232C200 -214 202 -196 200 -170Z',
          c.gear2,
        ),
        fill(
          'M-404 -150C-270 -206 -120 -222 0 -222C120 -222 270 -206 404 -150C360 -104 290 -92 236 -100C80 -160 -80 -160 -236 -100C-290 -92 -360 -104 -404 -150Z',
          light(g, 0.14),
          10,
        ),
      ];
    case 'nurse':
      return [
        fill(
          'M-150 -262C-170 -330 -150 -384 -120 -396C-40 -420 40 -420 120 -396C150 -384 170 -330 150 -262C60 -300 -60 -300 -150 -262Z',
          c.gear,
          10,
        ),
        bar('M0 -388V-326M-31 -357H31', c.accent, 20),
        bar('M-154 -286C-60 -322 60 -322 154 -286', c.gear2, 12),
      ];
    case 'crown':
      return [
        fill(
          'M-134 -250L-160 -384L-84 -330L0 -420L84 -330L160 -384L134 -250C50 -282 -50 -282 -134 -250Z',
          c.gear,
          12,
        ),
        bar('M-132 -262C-50 -294 50 -294 132 -262', dark(c.gear, 0.18), 12),
        circle(0, -334, 19, { fill: c.accent }),
        ...pair([
          circle(84, -308, 13, { fill: c.gear2 }),
          circle(160, -388, 13, { fill: c.gear2 }),
        ]),
        circle(0, -424, 15, { fill: c.gear2 }),
      ];
    case 'veil':
      return [
        fill(
          'M-258 -10C-290 -230 -170 -340 0 -340C170 -340 290 -230 258 -10C244 -150 160 -236 0 -240C-160 -236 -244 -150 -258 -10Z',
          WHITE,
          6,
        ),
        fill(
          'M-276 -10C-316 -250 -170 -372 0 -372C170 -372 316 -250 276 -10C262 -200 160 -296 0 -298C-160 -296 -262 -200 -276 -10Z',
          c.gear,
          6,
        ),
      ];
    default:
      return [];
  }
}

/* ---------- 頭飾 ---------- */

const bowShape = (color: string, knot: string): Shape[] => [
  fill(
    'M0 0C-34 -54 -96 -62 -108 -40C-118 -10 -116 24 -104 40C-84 54 -34 40 0 0ZM0 0C34 -54 96 -62 108 -40C118 -10 116 24 104 40C84 54 34 40 0 0Z',
    color,
    8,
  ),
  bar('M-30 -6L-74 -14M-28 10L-66 18M30 -6L74 -14M28 10L66 18', dark(color), 7),
  rect(-20, -23, 40, 46, { fill: knot, radius: 13 }),
];
export function gear(look: Look, c: Colors): Shape[] {
  switch (look.gear) {
    case 'headphones':
      return [
        bar('M-262 -20C-292 -250 -160 -340 0 -340C160 -340 292 -250 262 -20', c.gear, 34),
        ...pair([
          rect(224, -66, 74, 148, { fill: c.gear, radius: 32 }),
          rect(210, -50, 30, 116, { fill: c.gear2, radius: 14 }),
          circle(270, 8, 17, { fill: c.accent }),
        ]),
      ];
    case 'bow':
      return [group(bowShape(c.accent, dark(c.accent)), { x: 0, y: -306, scale: 1.25 })];
    case 'sidebow':
      return [
        group(bowShape(c.accent, dark(c.accent)), { x: 196, y: -200, rotate: 40, scale: 0.95 }),
      ];
    case 'clips':
      return [
        bar('M120 -196L188 -150M108 -160L176 -114', c.accent, 19),
        bar('M150 -226L212 -186', c.gear2, 19),
      ];
    case 'flower':
      return [
        group(
          [
            ...[0, 72, 144, 216, 288].map((r) =>
              group([fill('M0 -8C-40 -30 -36 -78 0 -84C36 -78 40 -30 0 -8Z', c.accent, 4)], {
                rotate: r,
              }),
            ),
            circle(0, 0, 20, { fill: c.gear2 }),
          ],
          { x: 190, y: -178, rotate: 12 },
        ),
      ];
    case 'headband':
      return [
        bar('M-248 -104C-216 -254 -110 -312 0 -312C110 -312 216 -254 248 -104', c.gear, 30),
        bar(
          'M-248 -104C-216 -254 -110 -312 0 -312C110 -312 216 -254 248 -104',
          light(c.gear, 0.3),
          7,
        ),
      ];
    case 'goggles':
      return [
        bar('M-254 -150C-120 -206 120 -206 254 -150', c.gear2, 32),
        ...pair([
          group(
            [
              circle(0, 0, 70, { fill: c.gear }),
              circle(0, 0, 48, { fill: c.accent }),
              fill('M-30 6C-26 -18 -6 -32 16 -32C-2 -20 -14 0 -16 24Z', WHITE),
            ],
            { x: 82, y: -196, stretch: 0.86 },
          ),
        ]),
        bar('M-14 -198H14', c.gear, 20),
      ];
    case 'pins':
      return [
        circle(-150, -196, 31, { fill: c.accent }),
        circle(-150, -196, 15, { stroke: WHITE, width: 7 }),
        fill(polygon(star(-206, -132, 34, 5, 0.48)), c.gear2, 7),
        circle(-86, -244, 24, { fill: c.gear }),
        bar('M-95 -244H-77M-86 -253V-235', WHITE, 6),
      ];
    default:
      return [];
  }
}

/* ---------- 眼鏡、眼罩、口罩 ---------- */

/** x：跟著臉轉；under 是畫在瀏海下面的 */
export function facewear(look: Look, c: Colors, t: number): Shape[] {
  const line = c.line;
  const at = (items: Shape[], y = 0): Shape[] => [group(items, { x: t * 46, y })];
  switch (look.wear) {
    case 'round':
      return at([
        ...pair([
          circle(98, 54, 74, { stroke: c.gear2, width: 11 }),
          bar('M172 46L206 34', c.gear2, 11),
        ]),
        bar('M-26 46C-10 34 10 34 26 46', c.gear2, 11),
      ]);
    case 'square':
      return at([
        ...pair([
          rect(26, 0, 146, 106, { stroke: c.gear2, width: 13, radius: 26 }),
          bar('M172 34L206 24', c.gear2, 12),
        ]),
        bar('M-24 36H24', c.gear2, 12),
      ]);
    case 'shades':
      return at(
        [
          ...pair([
            fill(
              'M20 -20C70 -34 140 -34 186 -18C188 40 160 88 110 90C58 90 26 44 20 -20Z',
              c.gear2,
              8,
            ),
            fill('M52 -8L88 -12L62 40C54 26 50 10 52 -8Z', light(c.gear2, 0.3)),
            bar('M184 -14L208 -18', c.gear2, 14),
          ]),
          bar('M-24 -12H24', c.gear2, 14),
        ],
        14,
      );
    case 'monocle':
      return at([
        circle(98, 54, 76, { stroke: c.gear2, width: 13 }),
        bar('M160 90C190 150 200 210 186 280', c.gear2, 6),
      ]);
    case 'patch':
      return at(
        [
          bar('M-210 -96C-60 -84 60 -30 214 70', line, 13),
          fill('M34 -34C80 -44 140 -30 168 2C172 60 140 100 96 98C54 94 30 36 34 -34Z', line, 10),
        ],
        14,
      );
    case 'medpatch':
      return at([
        bar('M-206 -70L40 0M160 -10L214 -60M160 70L212 90', light(c.cloth2, 0.6), 9),
        rect(32, -14, 136, 124, { fill: WHITE, radius: 34 }),
        bar('M100 20V76M72 48H128', mix(c.mouth, '#ffffff', 0.2), 13),
      ]);
    case 'mask':
      return at([
        bar('M-206 60L-156 112M206 60L156 112', light(c.cloth2, 0.6), 8),
        fill(
          'M-164 110C-90 92 -40 84 0 84C40 84 90 92 164 110C158 168 116 216 0 220C-116 216 -158 168 -164 110Z',
          WHITE,
          8,
        ),
        bar(
          'M-124 140C-60 126 60 126 124 140M-108 172C-50 162 50 162 108 172',
          mix(c.cloth2, '#ffffff', 0.62),
          7,
        ),
      ]);
    case 'blackmask': {
      const d =
        'M-192 104C-116 102 -52 92 0 48C52 92 116 102 192 104C184 162 130 218 0 224C-130 218 -184 162 -192 104Z';
      return at([
        fill(d, c.gear2, 8),
        fill('M0 48C52 92 116 102 192 104C184 162 130 218 0 224Z', light(c.gear2, 0.09)),
        bar('M-50 146H-96V176H-70M50 146H96V176H70', c.accent, 11),
      ]);
    }
    case 'blindfold':
      return at(
        [
          fill('M-212 -20C-80 -48 80 -48 212 -20L210 82C80 104 -80 104 -210 82Z', c.gear2, 6),
          bar('M-200 14C-80 -10 80 -10 200 14M-200 50C-80 70 80 70 200 50', dark(c.gear2, 0.3), 7),
        ],
        14,
      );
    case 'fox':
      return [
        group(
          [
            fill(
              'M-86 -66L-104 -150L-40 -104C-14 -112 14 -112 40 -104L104 -150L86 -66C92 0 44 74 0 86C-44 74 -92 0 -86 -66Z',
              '#f6ebe4',
              10,
            ),
            ...pair([
              fill('M58 -106L92 -130L84 -84Z', c.accent, 4),
              bar('M22 -22C36 -38 54 -40 66 -34', c.line, 9),
              bar('M34 34L62 24M30 50L54 46', c.accent, 6),
            ]),
            fill('M-11 44H11L0 60Z', c.line, 5),
            fill('M0 -84C-10 -66 -8 -54 0 -40C8 -54 10 -66 0 -84Z', c.accent, 3),
          ],
          { x: 150, y: -196, rotate: 24, scale: 1.05 },
        ),
      ];
    default:
      return [];
  }
}

/* ---------- 衣服 ---------- */

const BODY =
  'M-64 232C-120 268 -230 290 -292 350C-340 410 -352 600 -356 900L356 900C352 600 340 410 292 350C230 290 120 268 64 232Z';
export function clothes(look: Look, c: Colors, dotted: boolean): Shape[] {
  const a = c.cloth;
  const b = c.cloth2;
  const net = (color = b): Shape[] =>
    dotted ? [dots(BODY, [-360, 280, 720, 360], [-60, 300], [260, 560], color, 21)] : [];
  const neck = [
    fill('M-58 150V250C-40 292 40 292 58 250V150Z', c.skin),
    fill('M-58 176C-30 214 30 214 58 176V214C34 246 -20 240 -58 208Z', mix(c.skin, c.mouth, 0.3)),
  ];
  const body = fill(BODY, a, 4);
  switch (look.clothes) {
    case 'tee':
      return [body, ...net(), ...neck, bar('M-70 238C-46 300 46 300 70 238', b, 18)];
    case 'turtleneck':
      return [
        body,
        ...net(),
        ...neck,
        fill('M-78 184C-40 214 40 214 78 184L88 272C40 304 -40 304 -88 272Z', a, 10),
        bar('M-72 226C-36 250 36 250 72 226', dark(a), 8),
        bar('M-84 276C-40 306 40 306 84 276', dark(a), 8),
      ];
    case 'shirt':
      return [
        body,
        ...neck,
        bar('M0 300V880', dark(a, 0.14), 8),
        ...pair([
          fill('M64 222L2 292L66 348L112 262Z', light(a, 0.3), 8),
          bar('M4 292L66 348', dark(a, 0.14), 6),
        ]),
        fill('M-20 294H20L15 328H-15ZM-15 328H15L30 520L0 556L-30 520Z', b, 4),
      ];
    case 'suit':
      return [
        fill(BODY, WHITE, 4),
        ...neck,
        ...pair([
          fill('M66 230C120 268 230 290 292 350C340 410 352 600 356 900H10L6 560Z', a, 4),
          fill('M66 228L112 262L128 366L88 384L98 410L10 560C30 440 40 330 66 228Z', dark(a), 5),
        ]),
        ...pair([fill('M62 222L2 292L48 336L96 256Z', WHITE, 6)]),
        fill('M-18 294H18L13 326H-13ZM-13 326H13L26 480L0 540L-26 480Z', b, 4),
      ];
    case 'sailor':
      return [
        body,
        ...net(mix(a, b, 0.4)),
        ...neck,
        ...pair([
          fill('M66 226C124 262 190 280 250 316C244 380 200 420 150 430L2 372Z', b, 6),
          bar('M222 326C214 368 180 396 144 402L30 356', WHITE, 8),
        ]),
        group(bowShape(c.accent, dark(c.accent)), { y: 384, scale: 0.85 }),
      ];
    case 'hoodie':
      return [
        body,
        ...net(),
        ...neck,
        fill(
          'M-70 214C-170 240 -210 300 -176 350C-110 396 -30 380 0 340C30 380 110 396 176 350C210 300 170 240 70 214C70 270 40 300 0 308C-40 300 -70 270 -70 214Z',
          dark(a, 0.12),
          8,
        ),
        ...pair([bar('M44 346L52 452', b, 11), circle(53, 462, 10, { fill: b })]),
      ];
    case 'kimono':
      return [
        body,
        ...net(),
        ...neck,
        fill('M88 226L-96 520L-170 520L56 214Z', light(b, 0.55), 6),
        fill('M-88 226L110 540L186 540L-56 214Z', b, 6),
        bar('M-60 232L118 520', WHITE, 14),
        rect(-360, 540, 720, 130, { fill: c.accent }),
      ];
    case 'armor':
      return [
        fill(BODY, b, 4),
        ...neck,
        fill('M-150 300C-60 330 60 330 150 300L196 620C80 670 -80 670 -196 620Z', a, 8),
        bar('M0 326V640', dark(a), 8),
        fill('M-96 220C-40 262 40 262 96 220L112 292C40 340 -40 340 -112 292Z', light(a, 0.2), 8),
        ...pair([
          fill('M150 290C230 262 330 300 356 410C300 440 220 430 172 400Z', a, 10),
          bar('M176 372C226 398 290 402 340 384', dark(a), 9),
          circle(206, 330, 12, { fill: c.accent }),
        ]),
      ];
    case 'cape':
      return [
        fill(
          'M-84 226C-200 262 -310 330 -360 500L-420 900H420L360 500C310 330 200 262 84 226Z',
          a,
          4,
        ),
        ...(dotted
          ? [
              dots(
                'M-84 226C-200 262 -310 330 -360 500L-420 900H420L360 500C310 330 200 262 84 226Z',
                [-380, 260, 760, 380],
                [60, 280],
                [-260, 560],
                b,
                21,
              ),
            ]
          : []),
        ...neck,
        fill(
          'M-96 214C-124 256 -110 312 -60 330C-30 338 30 338 60 330C110 312 124 256 96 214C70 262 36 284 0 284C-36 284 -70 262 -96 214Z',
          b,
          8,
        ),
        circle(0, 334, 26, { fill: c.accent }),
        circle(0, 334, 12, { fill: light(c.accent, 0.5) }),
      ];
    case 'ruffle':
      return [
        body,
        ...net(),
        ...neck,
        ...[-132, -88, -44, 0, 44, 88, 132].map((x) =>
          circle(x, 296 - Math.abs(x) * 0.34, 36, { fill: WHITE }),
        ),
        ...[-110, -66, -22, 22, 66, 110].map((x) =>
          bar(
            `M${x} ${276 - Math.abs(x) * 0.3}L${x * 1.06} ${314 - Math.abs(x) * 0.34}`,
            mix(b, '#ffffff', 0.6),
            5,
          ),
        ),
        group(bowShape(c.accent, dark(c.accent)), { y: 336, scale: 0.8 }),
      ];
    case 'coat':
      return [
        fill(BODY, b, 4),
        ...neck,
        fill('M-78 190C-40 220 40 220 78 190L86 270C40 300 -40 300 -86 270Z', b, 10),
        ...pair([
          fill('M96 196C150 230 240 280 296 350C344 410 356 600 360 900H70L40 420Z', a, 6),
          fill(
            'M96 196C160 222 220 270 236 330L150 420L112 372L44 440C50 350 60 270 96 196Z',
            dark(a),
            7,
          ),
          circle(120, 520, 14, { fill: c.accent }),
          circle(120, 620, 14, { fill: c.accent }),
        ]),
      ];
    case 'fur':
      return [
        body,
        ...net(),
        ...neck,
        fill(
          'M-80 210C-130 216 -160 236 -170 262C-206 262 -232 290 -226 322C-252 344 -240 384 -206 388C-190 416 -146 416 -126 392C-98 412 -60 402 -50 374C-30 388 -10 384 0 366C10 384 30 388 50 374C60 402 98 412 126 392C146 416 190 416 206 388C240 384 252 344 226 322C232 290 206 262 170 262C160 236 130 216 80 210C70 262 40 292 0 296C-40 292 -70 262 -80 210Z',
          b,
          8,
        ),
      ];
  }
}
export function neckwear(look: Look, c: Colors): Shape[] {
  switch (look.neck) {
    case 'choker':
      return [
        bar('M-56 226C-28 252 28 252 56 226', c.gear2, 22),
        circle(0, 252, 12, { fill: c.accent }),
      ];
    case 'bell':
      return [
        bar('M-58 226C-28 254 28 254 58 226', c.gear2, 24),
        circle(0, 268, 30, { fill: '#f0b840' }),
        bar('M-28 264H28', dark('#f0b840', 0.2), 7),
        circle(0, 280, 7, { fill: dark('#f0b840', 0.6) }),
      ];
    case 'pendant':
      return [
        bar('M-70 238C-50 330 -20 366 0 384C20 366 50 330 70 238', c.gear2, 7),
        fill('M0 372L28 410L0 456L-28 410Z', c.accent, 6),
        fill('M0 382L16 408L0 420L-16 408Z', light(c.accent, 0.5)),
      ];
    case 'pearls':
      return Array.from({ length: 11 }, (_, i) => {
        const x = -100 + i * 20;
        return circle(x, 336 - (x * x) / 110, 13, { fill: c.gear2 });
      });
    case 'scarf':
      return [
        fill(
          'M-126 206C-60 256 60 256 126 206C164 236 160 296 118 316C50 352 -50 352 -118 316C-160 296 -164 236 -126 206Z',
          c.accent,
          10,
        ),
        fill('M40 316L130 300L160 520L62 540Z', c.accent, 10),
        bar('M-120 262C-50 306 40 306 104 278M64 482L150 466', dark(c.accent), 10),
      ];
    case 'ribbon':
      return [
        bar('M-56 232C-28 256 28 256 56 232', c.accent, 15),
        group(bowShape(c.accent, dark(c.accent)), { y: 280, scale: 0.82 }),
        fill('M-8 296L-54 420L-18 404L0 440L18 404L54 420L8 296Z', c.accent, 5),
      ];
    default:
      return [];
  }
}

/* ---------- 手（中心在 (0, 0)，約 200 × 260；畫的是手腕朝下的） ---------- */

export function hand(id: HandId, color: string, sleeve: string): Shape[] {
  const line = dark(color, color === sleeve ? 0.4 : 0.2);
  const arm = [
    bar('M6 96L22 300', color, 70),
    bar('M14 200L24 420', sleeve, 104),
    bar('M-40 160L66 146', light(sleeve, 0.25), 22),
  ];
  const finger = (d: string, w = 42): Shape => bar(d, color, w);
  switch (id) {
    case 'none':
      return [];
    case 'point':
      return [
        ...arm,
        finger('M-22 10L-36 -124', 44),
        fill('M-58 0C-60 -34 60 -46 72 -2C78 46 58 96 8 100C-38 100 -62 50 -58 0Z', color, 8),
        finger('M-40 52C-18 34 6 30 30 36', 36),
        bar('M10 -28C14 -6 14 10 8 24M42 -24C46 0 44 16 38 32M-28 72C-6 56 14 54 32 56', line, 7),
      ];
    case 'peace':
      return [
        ...arm,
        finger('M-24 0L-62 -128', 42),
        finger('M18 -4L42 -134', 42),
        fill('M-56 -6C-50 -32 58 -36 70 0C76 46 56 96 6 100C-38 100 -62 50 -56 -6Z', color, 8),
        finger('M-34 50C-10 30 10 28 36 36', 36),
        bar('M44 -14C50 4 48 18 42 30M-20 70C0 56 16 54 34 58', line, 7),
      ];
    case 'fist':
      return [
        ...arm,
        fill(
          'M-64 -24C-60 -66 -20 -70 4 -62C38 -72 74 -54 76 -10C80 46 58 92 8 98C-44 96 -68 40 -64 -24Z',
          color,
          10,
        ),
        bar(
          'M-30 -48C-26 -24 -28 -8 -34 6M4 -54C8 -30 6 -10 0 8M38 -52C44 -28 42 -8 34 10',
          line,
          7,
        ),
        finger('M-54 40C-26 22 2 20 30 30', 34),
        bar('M-44 62C-22 46 4 42 30 50', line, 7),
      ];
    case 'wave':
      return [
        ...arm,
        finger('M-38 0L-74 -92', 38),
        finger('M-12 -10L-26 -132', 38),
        finger('M18 -10L26 -130', 38),
        finger('M46 0L74 -96', 36),
        finger('M-40 60L-104 14', 38),
        fill('M-60 -6C-40 -34 52 -36 68 -4C76 46 54 98 6 100C-42 98 -66 46 -60 -6Z', color, 8),
        bar('M-36 62C-12 40 4 14 8 -4M10 74C34 66 50 50 56 32', line, 6),
      ];
    case 'cover':
      return [
        ...arm,
        finger('M-100 -44L30 -20', 44),
        finger('M-116 -6L30 14', 44),
        finger('M-106 32L30 46', 42),
        finger('M-78 66L30 72', 38),
        fill('M-20 -46C40 -56 82 -24 78 30C76 76 50 102 10 102C-30 90 -40 -20 -20 -46Z', color, 8),
        finger('M34 -20L16 -76', 40),
        bar('M-96 -24L-22 -10M-104 14L-24 26M-88 50L-22 56', line, 6),
      ];
    case 'chin':
      return [
        ...arm,
        finger('M-20 10C-60 -20 -76 -50 -78 -84', 40),
        fill('M-58 -10C-50 -50 50 -52 70 -8C78 42 56 96 8 100C-40 98 -64 44 -58 -10Z', color, 8),
        finger('M10 -20C24 -48 34 -62 52 -74', 40),
        bar('M-26 26C-8 14 14 14 30 22M-22 52C-4 42 14 42 28 48', line, 7),
      ];
  }
}
