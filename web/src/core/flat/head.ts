/** 頭上的東西：動物耳朵與角、頭飾、耳環。座標和 face.ts、hair.ts 相同 */
import type { Shape } from '@/core/vector';
import { circle, mix, polygon, rect, star } from '@/core/vector/kit';
import { bar, bowShape, dark, fill, group, light, pair, WHITE } from './draw';
import type { Colors, Look } from './parts';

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
    case 'mouse':
      return pair([
        circle(196, -270, 100, { fill: c.hair }),
        circle(202, -274, 66, { fill: inner }),
      ]);
    case 'lop':
      return pair([
        fill(
          'M70 -286C150 -372 290 -330 330 -200C364 -80 356 60 316 130C278 160 244 120 246 60C250 -40 224 -150 150 -214Z',
          c.hair,
          8,
        ),
        fill(
          'M206 -262C272 -246 306 -170 318 -90C328 -10 322 60 304 104C284 110 276 80 278 44C284 -60 262 -180 206 -262Z',
          inner,
          4,
        ),
      ]);
    case 'cow':
      return pair([
        fill('M190 -192C250 -232 330 -226 372 -176C340 -126 262 -112 204 -132Z', c.hair, 8),
        fill('M230 -184C272 -204 320 -200 346 -174C316 -148 268 -142 232 -152Z', inner, 4),
        fill(
          'M96 -274C130 -288 176 -290 194 -316C208 -342 206 -372 196 -396C246 -366 262 -304 232 -262C206 -230 150 -222 118 -236Z',
          c.gear2,
          6,
        ),
        fill(
          'M196 -396C222 -380 240 -354 244 -326C228 -318 214 -320 204 -326C208 -350 206 -374 196 -396Z',
          dark(c.gear2),
          4,
        ),
      ]);
    case 'oni':
      return pair([
        fill('M66 -270C72 -330 88 -386 120 -436C146 -384 158 -322 152 -252Z', c.gear2, 7),
        bar(
          'M80 -312C102 -302 128 -300 148 -304M92 -352C108 -344 126 -342 142 -346',
          dark(c.gear2),
          8,
        ),
      ]);
    case 'unicorn':
      return [
        fill('M-34 -268L6 -520L42 -268Z', c.gear2, 8),
        bar('M-26 -310L36 -330M-18 -364L28 -382M-8 -418L20 -430', dark(c.gear2, 0.18), 9),
      ];
    case 'dragon':
      return pair([
        fill(
          'M110 -262C150 -300 210 -320 262 -372C292 -404 304 -440 306 -476C346 -420 344 -340 296 -286C260 -244 212 -222 170 -208Z',
          c.gear2,
          6,
        ),
        fill('M206 -330C204 -366 216 -392 238 -416C250 -386 252 -366 246 -346Z', c.gear2, 6),
        bar(
          'M150 -286C168 -278 184 -262 192 -246M200 -318C220 -310 238 -292 246 -276M256 -366C276 -360 296 -344 304 -330',
          dark(c.gear2),
          9,
        ),
      ]);
    case 'antenna':
      return pair([
        bar('M44 -280C48 -360 96 -430 176 -438', c.line, 13),
        circle(188, -438, 28, { fill: c.accent }),
      ]);
    case 'headwings':
      return pair([
        fill(
          'M176 -214C230 -300 320 -350 416 -350C404 -318 384 -298 360 -284C380 -282 396 -284 410 -290C394 -256 366 -238 336 -230C352 -224 368 -224 380 -228C346 -180 262 -160 190 -166Z',
          WHITE,
          7,
        ),
        bar(
          'M212 -202C262 -236 306 -262 352 -276M222 -184C264 -204 300 -220 332 -228',
          mix(c.back, '#ffffff', 0.4),
          8,
        ),
      ]);
    case 'mech':
      return pair([
        fill('M96 -270L132 -420L250 -330L238 -180Z', c.gear, 12),
        fill('M134 -290L152 -376L220 -322L212 -232Z', c.accent, 6),
        bar('M118 -262L230 -198', c.gear2, 18),
      ]);
    default:
      return [];
  }
}
/** 光環（最上面） */
export function halo(look: Look, c: Colors): Shape[] {
  if (look.horn === 'halo')
    return [group([circle(0, 0, 150, { stroke: c.accent, width: 30 })], { y: -372, stretch: 0.3 })];
  if (look.horn === 'brokenhalo')
    return [
      group(
        [
          bar(
            'M-150 -8C-150 -30 -92 -46 -20 -46L6 -34M52 -42C112 -36 150 -22 150 0C150 24 84 45 0 45C-40 45 -76 40 -104 32',
            c.accent,
            20,
          ),
          fill('M22 -74L38 -62L26 -48ZM-140 40L-122 46L-134 60Z', c.accent, 6),
        ],
        { y: -376, rotate: -9 },
      ),
    ];
  return [];
}

/* ---------- 頭飾 ---------- */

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
    case 'maid':
      return [
        ...Array.from({ length: 11 }, (_, i) => {
          const a = ((-150 + i * 12) * Math.PI) / 180;
          return circle(Math.cos(a) * 262, -58 + Math.sin(a) * 262, 38, { fill: WHITE });
        }),
        bar('M-228 -176C-170 -270 -90 -302 0 -302C90 -302 170 -270 228 -176', c.gear, 26),
      ];
    case 'tiara':
      return [
        fill(
          'M-128 -258C-90 -282 -60 -292 -40 -328C-28 -304 -16 -330 0 -374C16 -330 28 -304 40 -328C60 -292 90 -282 128 -258C50 -282 -50 -282 -128 -258Z',
          c.gear2,
          10,
        ),
        circle(0, -318, 15, { fill: c.accent }),
        ...pair([
          circle(44, -294, 9, { fill: light(c.accent) }),
          circle(0, -382, 9, { fill: c.gear2 }),
        ]),
      ];
    case 'wreath':
      return [
        bar('M-240 -132C-196 -230 -100 -270 0 -270C100 -270 196 -230 240 -132', '#6d9b4e', 18),
        ...Array.from({ length: 9 }, (_, i): Shape => {
          const a = ((-156 + i * 16.5) * Math.PI) / 180;
          const color = [c.accent, WHITE, light(c.accent, 0.5)][i % 3]!;
          return group(
            [
              ...[0, 72, 144, 216, 288].map((r) =>
                group([circle(0, -18, 16, { fill: color })], { rotate: r }),
              ),
              circle(0, 0, 11, { fill: i % 3 === 1 ? c.accent : '#ffdf7a' }),
            ],
            {
              x: Math.cos(a) * 246,
              y: -32 + Math.sin(a) * 240,
              rotate: i * 23,
              scale: i % 2 ? 1.15 : 0.95,
            },
          );
        }),
      ];
    case 'laurel':
      return pair([
        bar('M34 -282C130 -272 214 -206 244 -96', dark(c.accent), 9),
        ...Array.from({ length: 6 }, (_, i): Shape => {
          const a = ((-18 - i * 12) * Math.PI) / 180;
          const leaf = 'M0 0C-17 -14 -18 -42 0 -66C18 -42 17 -14 0 0Z';
          return group(
            [
              group([fill(leaf, c.accent, 4)], { rotate: 38 }),
              group([fill(leaf, light(c.accent, 0.25), 4)], { rotate: -44 }),
            ],
            { x: Math.cos(a) * 252, y: -44 + Math.sin(a) * 246, rotate: -10 - i * 13 },
          );
        }),
      ]);
    case 'kanzashi':
      return [
        bar('M120 -330L262 -180', c.gear2, 12),
        ...[0, 60, 120, 180, 240, 300].map((r) =>
          group([group([circle(0, 0, 23, { fill: c.accent })], { y: -28, stretch: 1.25 })], {
            x: 186,
            y: -252,
            rotate: r,
          }),
        ),
        circle(186, -252, 15, { fill: '#ffdf7a' }),
        bar('M222 -214V-92M244 -196V-60', c.gear2, 5),
        ...[-160, -124, -90].map((y) => circle(222, y, 10, { fill: light(c.accent) })),
        ...[-140, -100, -58].map((y) => circle(244, y, 10, { fill: c.accent })),
      ];
    case 'ribbons':
      return pair([
        fill('M206 -190L276 -20L246 -34L228 4L184 -176Z', c.accent, 6),
        group(bowShape(c.accent, dark(c.accent)), { x: 204, y: -206, rotate: 52, scale: 0.74 }),
      ]);
    case 'feather':
      return [
        group(
          [
            fill('M0 0C-46 -40 -58 -130 4 -216C54 -140 48 -50 0 0Z', c.accent, 6),
            bar(
              'M-2 26L4 -168M2 -60L-24 -86M2 -96L26 -118M3 -124L-16 -142',
              light(c.accent, 0.55),
              7,
            ),
          ],
          { x: 184, y: -196, rotate: 30 },
        ),
        group([fill('M0 0C-30 -30 -36 -90 4 -146C34 -94 30 -36 0 0Z', c.gear2, 6)], {
          x: 200,
          y: -178,
          rotate: 66,
        }),
        circle(192, -188, 19, { fill: c.gear }),
      ];
    case 'bandage':
      return [
        fill(
          'M-250 -150C-110 -220 110 -220 250 -150L250 -96C110 -166 -110 -166 -250 -96Z',
          WHITE,
          8,
        ),
        bar(
          'M-200 -166L-150 -128M-90 -194L-40 -154M40 -196L96 -146M150 -176L206 -120',
          mix(c.back, '#ffffff', 0.45),
          7,
        ),
        fill('M96 -172C116 -178 134 -170 134 -154C132 -140 108 -138 98 -148Z', '#d9606a', 3),
      ];
    case 'forehead':
      return [
        fill(
          'M-250 -146C-110 -214 110 -214 250 -146L250 -88C110 -158 -110 -158 -250 -88Z',
          c.gear2,
          8,
        ),
        group(
          [
            rect(-92, -30, 184, 60, { fill: '#c9d0dc', radius: 12 }),
            bar('M-12 -14L12 14M12 -14L-12 14', c.gear2, 8),
            ...pair([circle(76, 0, 5, { fill: c.gear2 })]),
          ],
          { y: -168 },
        ),
        fill('M244 -140L346 -70L312 -62L326 -24L238 -96Z', c.gear2, 8),
      ];
    case 'earmuffs':
      return [
        bar('M-252 -20C-282 -250 -160 -334 0 -334C160 -334 282 -250 252 -20', c.gear2, 20),
        ...pair([
          ...[0, 60, 120, 180, 240, 300].map((d) =>
            circle(
              248 + Math.cos((d * Math.PI) / 180) * 38,
              12 + Math.sin((d * Math.PI) / 180) * 46,
              34,
              {
                fill: c.accent,
              },
            ),
          ),
          circle(248, 12, 44, { fill: light(c.accent, 0.25) }),
        ]),
      ];
    default:
      return [];
  }
}

/* ---------- 耳環（蓋在兩側的頭髮上面） ---------- */

export function earrings(look: Look, c: Colors): Shape[] {
  const [x, y] = [206, 78];
  const metal = c.gear2;
  switch (look.earring) {
    case 'stud':
      return pair([circle(x, y, 14, { fill: c.accent }), circle(x - 4, y - 4, 5, { fill: WHITE })]);
    case 'hoop':
      return pair([circle(x + 2, y + 34, 32, { stroke: c.accent, width: 11 })]);
    case 'drop':
      return pair([
        circle(x, y, 9, { fill: metal }),
        bar(`M${x} ${y}V${y + 32}`, metal, 6),
        fill(
          `M${x} ${y + 26}C${x + 26} ${y + 62} ${x + 24} ${y + 92} ${x} ${y + 92}C${x - 24} ${y + 92} ${x - 26} ${y + 62} ${x} ${y + 26}Z`,
          c.accent,
          4,
        ),
        circle(x - 7, y + 70, 6, { fill: light(c.accent, 0.6) }),
      ]);
    case 'star':
      return pair([
        bar(`M${x} ${y - 4}V${y + 34}`, metal, 6),
        fill(polygon(star(x, y + 58, 28, 5, 0.48)), c.accent, 7),
      ]);
    case 'moon':
      return pair([
        bar(`M${x} ${y - 4}V${y + 28}`, metal, 6),
        fill(
          `M${x + 12} ${y + 24}C${x - 20} ${y + 24} ${x - 34} ${y + 44} ${x - 32} ${y + 62}C${x - 30} ${y + 88} ${x} ${y + 100} ${x + 22} ${y + 84}C${x + 2} ${y + 84} ${x - 10} ${y + 72} ${x - 9} ${y + 58}C${x - 8} ${y + 42} ${x} ${y + 32} ${x + 12} ${y + 24}Z`,
          c.accent,
          5,
        ),
      ]);
    case 'cross':
      return pair([
        circle(x, y, 8, { fill: metal }),
        bar(`M${x} ${y + 4}V${y + 96}M${x - 22} ${y + 44}H${x + 22}`, metal, 14),
      ]);
    case 'tassel':
      return pair([
        circle(x, y + 2, 12, { fill: metal }),
        fill(`M${x - 11} ${y + 16}H${x + 11}L${x + 22} ${y + 124}H${x - 22}Z`, c.accent, 5),
        bar(
          `M${x - 6} ${y + 46}L${x - 10} ${y + 120}M${x + 5} ${y + 46}L${x + 9} ${y + 120}`,
          dark(c.accent),
          5,
        ),
        bar(`M${x - 11} ${y + 30}H${x + 11}`, metal, 9),
      ]);
    case 'chain':
      return pair([
        circle(x + 18, y - 58, 9, { fill: metal }),
        circle(x, y, 9, { fill: metal }),
        bar(`M${x + 18} ${y - 58}C${x + 52} ${y - 30} ${x + 40} ${y + 26} ${x} ${y}`, metal, 6),
        bar(`M${x} ${y}V${y + 44}`, metal, 6),
        fill(
          `M${x} ${y + 36}L${x + 11} ${y + 60}L${x} ${y + 86}L${x - 11} ${y + 60}Z`,
          c.accent,
          4,
        ),
      ]);
    default:
      return [];
  }
}
