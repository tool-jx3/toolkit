/** 衣服與脖子上的東西 */
import type { Shape } from '@/core/vector';
import { circle, mix, rect } from '@/core/vector/kit';
import { bar, bowShape, dark, dots, fill, group, light, pair, WHITE } from './draw';
import type { Colors, Look } from './parts';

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
    case 'gakuran':
      return [
        body,
        ...neck,
        fill('M-80 188C-40 226 40 226 80 188L92 280C40 312 -40 312 -92 280Z', a, 10),
        bar('M-78 200C-40 236 40 236 78 200M0 232V880', dark(a, 0.3), 7),
        ...[340, 430, 520].map((y) => circle(22, y, 14, { fill: c.accent })),
        circle(-62, 252, 10, { fill: c.accent }),
      ];
    case 'blazer':
      return [
        fill(BODY, WHITE, 4),
        ...neck,
        ...pair([
          fill('M72 234C124 268 230 290 292 350C340 410 352 600 356 900H8L4 600Z', a, 4),
          fill('M72 232L120 276L132 400L92 412L6 600C20 440 30 340 72 232Z', light(a, 0.16), 5),
          fill('M60 222L2 290L52 334L98 256Z', WHITE, 6),
        ]),
        fill('M0 304L-58 276V338ZM0 304L58 276V338Z', b, 9),
        rect(-12, 290, 24, 28, { fill: dark(b), radius: 7 }),
        rect(176, 450, 76, 12, { fill: light(a, 0.16), radius: 5 }),
        group([fill('M-22 -26H22V6C22 22 8 30 0 34C-8 30 -22 22 -22 6Z', c.accent, 5)], {
          x: 214,
          y: 420,
          scale: 0.8,
        }),
      ];
    case 'vest':
      return [
        fill(BODY, WHITE, 4),
        ...neck,
        fill(
          'M-196 288L-104 262L0 440L104 262L196 288C214 460 220 700 220 900H-220C-220 700 -214 460 -196 288Z',
          a,
          6,
        ),
        bar('M-104 268L0 446L104 268', b, 20),
        bar('M-150 520H150M-150 560H150', b, 8),
        ...pair([
          fill('M62 222L2 292L52 338L98 256Z', WHITE, 6),
          bar('M4 294L52 338', mix(c.back, '#ffffff', 0.5), 6),
        ]),
        fill('M-16 294H16L12 322H-12ZM-12 322H12L18 400L0 430L-18 400Z', c.accent, 4),
      ];
    case 'jersey':
      return [
        body,
        ...neck,
        fill(
          'M-84 200C-40 236 40 236 84 200L98 288C60 316 24 320 0 352C-24 320 -60 316 -98 288Z',
          a,
          10,
        ),
        bar('M0 330V880', light(a, 0.6), 12),
        rect(-9, 344, 18, 34, { fill: c.accent, radius: 6 }),
        ...pair([
          bar('M190 288C262 320 296 380 306 480L316 880M222 286C300 316 330 380 340 480', b, 14),
          bar('M92 214L102 280', b, 9),
        ]),
      ];
    case 'overalls':
      return [
        fill(BODY, b, 4),
        ...net(light(b, 0.35)),
        ...neck,
        bar('M-70 238C-46 300 46 300 70 238', dark(b, 0.16), 14),
        fill('M-134 430H134L170 560V900H-170V560Z', a, 10),
        bar('M-112 452H112', light(a, 0.4), 6),
        rect(-54, 494, 108, 80, { fill: dark(a, 0.14), radius: 12 }),
        ...pair([bar('M170 280L112 446', a, 40), circle(116, 448, 18, { fill: c.accent })]),
      ];
    case 'leather':
      return [
        fill(BODY, b, 4),
        ...neck,
        bar('M-66 240C-40 286 40 286 66 240', dark(b), 12),
        ...pair([
          fill('M70 226C120 266 230 290 292 350C340 410 352 600 356 900H30L20 460Z', a, 5),
          fill(
            'M70 218C120 236 176 262 206 304L132 344L166 380L34 520C36 420 40 300 70 218Z',
            light(a, 0.14),
            8,
          ),
          bar('M214 330C262 350 300 400 306 470', light(a, 0.3), 8),
          circle(170, 306, 8, { fill: '#c9d0dc' }),
          circle(136, 376, 8, { fill: '#c9d0dc' }),
        ]),
        bar('M30 540L36 880', '#c9d0dc', 9),
        bar('M190 520L256 500', '#c9d0dc', 9),
      ];
    case 'labcoat':
      return [
        fill(BODY, b, 4),
        ...neck,
        fill('M-20 296H20L15 330H-15ZM-15 330H15L28 500L0 540L-28 500Z', c.accent, 4),
        ...pair([
          fill('M62 222L2 292L52 338L98 256Z', light(b, 0.5), 6),
          fill('M94 226C130 266 230 290 292 350C340 410 352 600 356 900H40L24 560Z', WHITE, 5),
          fill(
            'M94 224C134 250 160 280 170 330L128 366L150 396L28 580C40 440 56 320 94 224Z',
            mix(c.back, '#ffffff', 0.74),
            6,
          ),
        ]),
        bar('M176 470H256V560M176 470V560', mix(c.back, '#ffffff', 0.5), 7),
        bar('M202 440V486', c.accent, 11),
        bar('M224 446V486', c.gear2, 11),
      ];
    case 'maid':
      return [
        body,
        ...neck,
        fill('M-122 380C-60 356 60 356 122 380L150 900H-150Z', WHITE, 8),
        ...pair([
          ...[
            [138, 386],
            [172, 342],
            [204, 300],
          ].map(([x, y]) => circle(x!, y!, 38, { fill: WHITE })),
          bar('M128 400L196 296', mix(c.back, '#ffffff', 0.6), 6),
          fill('M58 216C92 226 116 250 120 282C92 312 40 312 2 290Z', WHITE, 7),
        ]),
        group(bowShape(c.accent, dark(c.accent)), { y: 306, scale: 0.72 }),
      ];
    case 'qipao':
      return [
        body,
        ...net(),
        ...neck,
        fill('M-76 186C-40 220 40 220 76 186L84 272C40 300 -40 300 -84 272Z', a, 10),
        bar(
          'M-78 196C-40 230 40 230 78 196M0 244V292C40 330 130 340 190 420C214 460 222 520 226 600',
          b,
          11,
        ),
        ...[
          [0, 270, 0],
          [96, 334, 28],
          [186, 424, 58],
        ].map(([x, y, r]) =>
          group([bar('M-26 0H26', c.accent, 11), circle(0, 0, 11, { fill: c.accent })], {
            x: x!,
            y: y!,
            rotate: r!,
          }),
        ),
        ...[0, 72, 144, 216, 288].map((r) =>
          group([group([circle(0, 0, 22, { fill: b })], { y: -26, stretch: 1.3 })], {
            x: -170,
            y: 420,
            rotate: r,
          }),
        ),
        circle(-170, 420, 14, { fill: c.accent }),
      ];
    case 'priest':
      return [
        body,
        ...neck,
        fill('M-78 190C-40 222 40 222 78 190L88 278C40 306 -40 306 -88 278Z', a, 10),
        fill('M-26 224C-8 230 8 230 26 224V286C8 292 -8 292 -26 286Z', WHITE, 5),
        ...pair([fill('M86 254C126 268 150 276 176 288L166 900H70L62 320Z', b, 6)]),
        ...pair([bar('M118 470V550M92 498H144', c.accent, 12)]),
        bar('M0 320V880', dark(a, 0.3), 6),
        ...[370, 450, 530].map((y) => circle(0, y, 9, { fill: dark(a, 0.4) })),
      ];
    case 'uniform':
      return [
        body,
        ...neck,
        fill('M-80 190C-40 226 40 226 80 190L92 282C40 312 -40 312 -92 282Z', b, 10),
        bar('M0 300V880', dark(a), 8),
        ...pair([
          fill('M150 276C220 280 300 312 336 372C300 400 220 380 160 330Z', c.accent, 8),
          ...[196, 236, 276, 316].map((x) =>
            bar(`M${x} ${356 + (x - 196) * 0.12}V${402 + (x - 196) * 0.1}`, c.accent, 11),
          ),
          bar('M44 360H112M44 440H112M44 520H112', c.accent, 11),
          circle(120, 360, 13, { fill: c.accent }),
          circle(120, 440, 13, { fill: c.accent }),
          circle(120, 520, 13, { fill: c.accent }),
          fill('M50 220L86 212L92 256L62 266Z', c.accent, 4),
        ]),
        bar('M-176 330C-190 420 -110 470 -20 440', c.accent, 11),
      ];
    case 'poncho': {
      const d =
        'M-84 226C-230 260 -340 350 -392 620C-240 700 240 700 392 620C340 350 230 260 84 226Z';
      return [
        fill(BODY, dark(b), 4),
        fill(d, a, 6),
        group(
          [
            bar('M-420 432C-240 512 240 512 420 432', b, 34),
            bar('M-420 372C-240 452 240 452 420 372', c.accent, 14),
            ...Array.from({ length: 13 }, (_, i) =>
              fill(
                `M${-390 + i * 60} ${556 - Math.abs(i - 6) * 11}l30 -36l30 36l-30 36Z`,
                c.accent,
                3,
              ),
            ),
          ],
          { clip: d },
        ),
        ...neck,
        fill(
          'M-88 210C-124 246 -116 296 -66 318C-30 332 30 332 66 318C116 296 124 246 88 210C66 256 34 276 0 276C-34 276 -66 256 -88 210Z',
          b,
          8,
        ),
      ];
    }
    case 'spacesuit':
      return [
        fill(BODY, WHITE, 4),
        ...(dotted
          ? [
              dots(
                BODY,
                [-360, 280, 720, 360],
                [-60, 300],
                [260, 560],
                mix(c.back, '#ffffff', 0.6),
                21,
              ),
            ]
          : []),
        ...neck,
        fill(
          'M-134 210C-170 260 -150 318 -92 338C-40 354 40 354 92 338C150 318 170 260 134 210C96 268 48 290 0 290C-48 290 -96 268 -134 210Z',
          a,
          12,
        ),
        bar('M-126 254C-70 326 70 326 126 254', light(a, 0.4), 9),
        rect(-92, 410, 184, 124, { fill: a, radius: 20 }),
        circle(-46, 460, 20, { fill: c.accent }),
        bar('M0 446H60M0 480H60M-60 508H60', light(a, 0.6), 9),
        ...pair([bar('M196 300C260 330 300 380 312 470', b, 20)]),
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
    case 'tie':
      return [
        bar('M-62 236C-40 286 -16 306 0 312C16 306 40 286 62 236', c.accent, 15),
        fill('M-22 298H24L16 336H-12ZM-12 336H16L44 508L14 548L-22 512Z', c.accent, 6),
        bar('M-16 400L26 372M-20 452L32 418M-20 500L38 464', dark(c.accent), 8),
      ];
    case 'bowtie':
      return [
        bar('M-58 230C-30 256 30 256 58 230', c.accent, 14),
        fill(
          'M0 270L-82 226C-94 252 -94 290 -82 316ZM0 270L82 226C94 252 94 290 82 316Z',
          c.accent,
          10,
        ),
        rect(-17, 250, 34, 40, { fill: dark(c.accent), radius: 9 }),
      ];
    case 'kerchief':
      return [
        fill(
          'M-92 214C-50 262 50 262 92 214C112 250 92 292 0 410C-92 292 -112 250 -92 214Z',
          c.accent,
          10,
        ),
        bar('M-88 232C-40 280 40 280 88 232', dark(c.accent), 8),
        ...[
          [-40, 300],
          [0, 324],
          [40, 300],
          [0, 370],
        ].map(([x, y]) => circle(x!, y!, 8, { fill: WHITE })),
      ];
    case 'cross':
      return [
        bar('M-72 236C-54 330 -22 376 0 392C22 376 54 330 72 236', c.gear2, 7),
        bar('M0 398V494M-30 428H30', c.accent, 19),
      ];
    case 'key':
      return [
        bar('M-72 236C-54 320 -22 356 0 370C22 356 54 320 72 236', c.gear2, 7),
        circle(0, 398, 24, { stroke: c.accent, width: 13 }),
        bar('M0 424V506M2 480H26M2 504H22', c.accent, 13),
      ];
    case 'headphones':
      return [
        bar('M-150 330C-190 230 -120 208 -70 220M150 330C190 230 120 208 70 220', c.gear, 30),
        ...pair([
          group(
            [
              rect(-42, -58, 84, 116, { fill: c.gear, radius: 34 }),
              rect(-24, -38, 48, 76, { fill: c.accent, radius: 22 }),
            ],
            { x: 142, y: 338, rotate: 24 },
          ),
        ]),
      ];
    case 'bandage':
      return [
        fill('M-64 172C-30 206 30 206 64 172L68 258C34 290 -34 290 -68 258Z', WHITE, 8),
        bar(
          'M-62 200C-20 232 30 226 62 196M-64 232C-20 264 30 256 64 226M-40 266C-10 280 30 278 58 252',
          mix(c.back, '#ffffff', 0.42),
          6,
        ),
      ];
    case 'lei':
      return Array.from({ length: 13 }, (_, i) => {
        const x = -144 + i * 24;
        const color = [c.accent, WHITE, c.gear2][i % 3]!;
        return group(
          [
            ...[0, 72, 144, 216, 288].map((r) =>
              group([circle(0, -17, 15, { fill: color })], { rotate: r }),
            ),
            circle(0, 0, 9, { fill: i % 3 === 1 ? c.accent : WHITE }),
          ],
          { x, y: 372 - (x * x) / 165, rotate: i * 31 },
        );
      });
    default:
      return [];
  }
}
