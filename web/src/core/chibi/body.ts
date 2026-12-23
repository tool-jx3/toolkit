/** 身體：衣服、腳、脖子上的東西、背後、手勢。座標和 face.ts 相同；肩膀約 y＝230、腳底約 y＝570 */
import type { Shape } from '@/core/vector';
import {
  bow,
  cel,
  dark,
  ell,
  fill,
  group,
  heartPath,
  light,
  line,
  type Pen,
  pair,
  starPath,
  tube,
  WHITE,
} from './brush';
import type { Look, PoseId } from './parts';

const TORSO =
  'M-84 190C-122 206 -138 250 -144 300L-154 420Q0 448 154 420L144 300C138 250 122 206 84 190Z';
const LONG =
  'M-84 190C-122 206 -140 260 -150 320L-214 536Q0 580 214 536L150 320C140 260 122 206 84 190Z';
const SKIRT = 'M-146 360C-160 410 -186 446 -206 480Q0 526 206 480C186 446 160 410 146 360Z';
const collar = (k: Pen, color: string): Shape[] =>
  pair(cel(k, 'M0 236L36 196H104C112 226 104 256 78 272Z', color));

interface Outfit {
  body: Shape[];
  /** 袖子、袖口（沒有袖口＝和袖子同色） */
  sleeve: string;
  cuff?: string;
  /** 袖子的粗細 */
  wide?: number;
  legs?: 'skin' | 'pants' | 'socks' | 'none';
  pants?: string;
  skirt?: Shape[];
}
export function outfit(k: Pen, look: Look): Outfit {
  const { c } = k;
  const [a, b, w] = [c.cloth, c.cloth2, c.cloth3];
  const thin = { ...k, o: k.o * 0.7 };
  const btn = (x: number, ys: readonly number[], color = b): Shape[] =>
    ys.flatMap((y) => cel(thin, ell(x, y, 9), color));
  const mid = line(k, 'M0 230V460', 0.8);
  switch (look.clothes) {
    case 'vest':
      return {
        body: [
          ...cel(k, TORSO, w, [
            fill('M-170 180H-62L-30 440H-170ZM170 180H62L30 440H170Z', a),
            line(k, 'M-62 180L-30 450M62 180L30 450', 0.9),
          ]),
          ...collar(k, w),
          group(bow(k, a, b), { y: 262, scale: 0.92 }),
        ],
        sleeve: w,
        cuff: a,
        skirt: cel(k, SKIRT, a, [line(k, 'M-80 380L-108 510M0 380V520M80 380L108 510', 0.8)]),
        legs: 'socks',
      };
    case 'tee':
      return {
        body: [
          ...cel(k, TORSO, a, [fill(starPath(48, 5, 0.52, 0, 326), b)]),
          ...cel(k, 'M-60 186Q0 246 60 186L78 196Q0 278 -78 196Z', b),
        ],
        sleeve: a,
        cuff: c.skin,
        legs: 'pants',
        pants: b,
      };
    case 'hoodie':
      return {
        body: [
          ...cel(k, TORSO, a, [
            {
              type: 'path',
              d: 'M-74 440L-54 352H54L74 440Z',
              fill: dark(a, 0.1),
              stroke: c.line,
              width: k.o * 0.8,
            },
          ]),
          ...cel(
            k,
            'M-130 226C-120 176 120 176 130 226C96 270 40 262 0 288C-40 262 -96 270 -130 226Z',
            dark(a, 0.16),
          ),
          line(k, 'M-28 272V326M28 272V318', 0.85, b),
        ],
        sleeve: a,
        wide: 66,
        legs: 'pants',
        pants: b,
      };
    case 'shirt':
      return {
        body: [
          ...cel(k, TORSO, w, [mid]),
          ...collar(k, w),
          ...cel(k, 'M-18 236H18L26 262L38 376L0 412L-38 376L-26 262Z', a),
          line(k, 'M-28 266H28', 0.7),
        ],
        sleeve: w,
        legs: 'pants',
        pants: b,
      };
    case 'suit':
      return {
        body: [
          ...cel(k, TORSO, a, [fill('M-70 180L0 340L70 180Z', w), mid]),
          ...cel(k, 'M-14 226H14L20 246L26 316L0 338L-26 316L-20 246Z', b),
          ...pair([...cel(k, 'M40 190L92 196L104 250L78 256L86 276L0 350Z', a)]),
          ...btn(-22, [384], b),
        ],
        sleeve: a,
        legs: 'pants',
        pants: a,
      };
    case 'sailor':
      return {
        body: [
          ...cel(k, TORSO, w),
          ...cel(
            k,
            'M-92 188C-150 210 -156 256 -140 284C-90 290 -40 290 0 336C40 290 90 290 140 284C156 256 150 210 92 188L0 280Z',
            a,
            [line(k, 'M-160 262C-90 268 -30 270 0 312C30 270 90 268 160 262', 0.5, b)],
          ),
          group(bow(k, b, b), { y: 318, scale: 0.72 }),
        ],
        sleeve: w,
        cuff: a,
        skirt: cel(k, SKIRT, a, [line(k, 'M-80 380L-108 510M0 380V520M80 380L108 510', 0.8)]),
        legs: 'socks',
      };
    case 'blazer':
      return {
        body: [
          ...cel(k, TORSO, a, [fill('M-66 180L0 350L66 180Z', w), mid, line(k, 'M44 350H96', 0.8)]),
          group(bow(k, b, b), { y: 252, scale: 0.62 }),
          ...pair(cel(k, 'M44 190L96 198L98 262L0 360Z', a)),
          ...btn(-24, [388], '#ffd84d'),
        ],
        sleeve: a,
        cuff: w,
        skirt: cel(k, SKIRT, b, [
          line(
            k,
            'M-240 420H240M-240 456H240M-90 360V540M0 360V540M90 360V540',
            0.5,
            light(b, 0.4),
          ),
        ]),
        legs: 'socks',
      };
    case 'knit':
      return {
        body: [
          ...cel(k, TORSO, a, [
            fill('M-200 384H200V470H-200Z', b),
            line(k, 'M-200 384H200', 0.7),
            line(k, 'M-60 290L-40 310L-20 290L0 310L20 290L40 310L60 290', 0.8, b),
          ]),
          ...cel(
            k,
            'M-96 190C-96 160 96 160 96 190C110 236 96 254 80 258C30 272 -30 272 -80 258C-96 254 -110 236 -96 190Z',
            a,
            [line(k, 'M-50 180V280M0 180V280M50 180V280', 0.5, dark(a, 0.2))],
          ),
        ],
        sleeve: a,
        cuff: b,
        wide: 66,
        legs: 'pants',
        pants: c.cloth3,
      };
    case 'trench':
      return {
        body: [
          ...cel(k, LONG, a, [
            fill('M-60 180L0 300L60 180Z', w),
            line(k, 'M10 300L18 580', 0.8),
            ...btn(-44, [326, 430], b),
            ...btn(56, [326, 430], b),
          ]),
          ...cel(k, 'M-160 366H160V400H-160Z', dark(a, 0.18)),
          ...cel(k, 'M-26 358H26V408H-26Z', b),
          ...pair(cel(k, 'M8 306L34 186L110 194C136 224 134 262 112 280L84 268L70 296Z', a)),
        ],
        sleeve: a,
        wide: 64,
        legs: 'pants',
        pants: c.line === '#000000' ? '#3a3846' : dark(b, 0.4),
      };
    case 'kimono':
      return {
        body: [
          ...cel(k, LONG, a, [
            fill(ell(-120, 470, 34), b),
            fill(ell(110, 500, 26), b),
            fill(ell(90, 260, 22), b),
            line(k, 'M20 400L40 580', 0.8),
          ]),
          ...cel(k, 'M-60 188L-96 200L10 344L46 330ZM60 188L96 200L-34 352L-62 320Z', w),
          ...cel(k, 'M-162 330Q0 356 162 330V406Q0 432 -162 406Z', b, [
            line(k, 'M-170 372Q0 398 170 372', 0.8, c.accent),
          ]),
        ],
        sleeve: a,
        wide: 88,
        legs: 'socks',
      };
    case 'miko':
      return {
        body: [
          ...cel(k, LONG, b, [line(k, 'M-60 380L-90 580M0 380V580M60 380L90 580', 0.8)]),
          ...cel(k, TORSO.replace('L-154 420Q0 448 154 420', 'L-150 352Q0 378 150 352'), w),
          ...cel(k, 'M-52 188L-90 200L10 338L42 322ZM52 188L90 200L-30 346L-56 314Z', a),
          group(bow(k, b, b), { y: 366, scale: 0.7 }),
        ],
        sleeve: w,
        wide: 88,
        legs: 'socks',
      };
    case 'maid':
      return {
        body: [
          ...cel(k, TORSO, a),
          ...cel(
            k,
            'M-74 250C-90 240 -96 270 -84 286L-70 450H70L84 286C96 270 90 240 74 250Q0 276 -74 250Z',
            w,
          ),
          ...collar(k, w),
          group(bow(k, b, b), { y: 258, scale: 0.66 }),
        ],
        sleeve: a,
        cuff: w,
        skirt: [
          ...cel(
            k,
            'M-146 372C-170 420 -206 456 -226 492Q0 544 226 492C206 456 170 420 146 372Z',
            a,
          ),
          ...cel(
            k,
            'M-92 380C-116 420 -132 446 -138 470C-120 500 -90 486 -84 474C-66 502 -34 500 -28 482C-14 506 14 506 28 482C34 500 66 502 84 474C90 486 120 500 138 470C132 446 116 420 92 380Z',
            w,
          ),
        ],
        legs: 'socks',
      };
    case 'dress':
      return {
        body: [
          ...cel(k, TORSO, a, [
            fill('M-60 180Q0 280 60 180Z', c.skin),
            line(k, 'M-60 180Q0 280 60 180', 0.9),
          ]),
          group(bow(k, b, c.accent), { y: 340, scale: 0.7 }),
        ],
        sleeve: a,
        cuff: c.skin,
        skirt: cel(
          k,
          'M-146 372C-190 420 -240 470 -256 516C-226 548 -190 536 -170 520C-140 552 -90 548 -66 528C-36 556 36 556 66 528C90 548 140 552 170 520C190 536 226 548 256 516C240 470 190 420 146 372Z',
          a,
          [fill('M-300 476Q0 536 300 476V600H-300Z', b), line(k, 'M-300 476Q0 536 300 476', 0.7)],
        ),
        legs: 'skin',
      };
    case 'robe':
      return {
        body: [
          ...cel(k, LONG, a, [
            mid,
            line(k, 'M-70 420L-110 580M70 420L110 580', 0.7),
            fill('M-300 500Q0 556 300 500V640H-300Z', b),
            line(k, 'M-300 500Q0 556 300 500', 0.7),
          ]),
          ...cel(
            k,
            'M-120 210C-100 176 100 176 120 210C90 270 30 268 0 320C-30 268 -90 270 -120 210Z',
            b,
          ),
          ...cel(k, 'M0 296L22 326L0 356L-22 326Z', c.accent),
        ],
        sleeve: a,
        wide: 84,
        legs: 'none',
      };
    case 'armor':
      return {
        body: [
          ...cel(k, TORSO, a, [
            fill('M-200 372H200V470H-200Z', b),
            line(k, 'M-200 372H200M0 220V372', 0.8),
            fill('M-90 220L-20 240L-60 340L-110 320Z', light(a, 0.45)),
          ]),
          ...pair(
            cel(
              k,
              'M70 206C110 168 188 190 200 250C196 280 170 292 140 288C116 270 90 250 70 206Z',
              a,
              [line(k, 'M84 236C120 240 160 256 200 290', 0.7)],
            ),
          ),
          ...cel(k, 'M-90 196C-80 176 80 176 90 196V226C40 246 -40 246 -90 226Z', b),
        ],
        sleeve: b,
        cuff: a,
        legs: 'pants',
        pants: b,
      };
    case 'lab':
      return {
        body: [
          ...cel(k, LONG, WHITE, [
            fill('M-54 180L-16 600H16L54 180Z', a),
            line(k, 'M-54 180L-18 600M54 180L18 600', 0.9),
            line(k, 'M66 424H126M-126 424H-66', 0.7),
          ]),
          ...pair(cel(k, 'M44 190L98 196L112 256L82 260L90 286L36 338Z', WHITE)),
          line(k, 'M84 408V436', 1, b),
        ],
        sleeve: WHITE,
        wide: 64,
        legs: 'pants',
        pants: b,
      };
    case 'jersey':
      return {
        body: [
          ...cel(k, TORSO, a, [mid, fill('M-200 372H200V392H-200Z', b)]),
          ...cel(
            k,
            'M-86 192C-84 166 84 166 86 192C96 226 60 250 0 268C-60 250 -96 226 -86 192Z',
            b,
          ),
          ...cel(thin, 'M-9 270H9V296H-9Z', '#dfe3ea'),
        ],
        sleeve: a,
        cuff: b,
        wide: 62,
        legs: 'pants',
        pants: a,
      };
    case 'cape':
      return {
        body: [
          ...cel(k, TORSO, w, [
            fill('M-200 366H200V400H-200Z', b),
            line(k, 'M-200 366H200M-200 400H200', 0.7),
          ]),
          ...cel({ ...k }, 'M-24 356H24V408H-24Z', '#ffd84d'),
          ...cel(
            k,
            'M-110 196C-170 230 -210 330 -226 470C-190 494 -150 486 -126 470C-140 370 -90 290 0 256C90 290 140 370 126 470C150 486 190 494 226 470C210 330 170 230 110 196Q0 246 -110 196Z',
            a,
          ),
          ...cel(k, ell(0, 252, 21), c.accent),
        ],
        sleeve: w,
        legs: 'pants',
        pants: b,
      };
    case 'overalls':
      return {
        body: [
          ...cel(k, TORSO, w, [
            line(k, 'M-200 250H200M-200 290H200M-200 330H200M-200 370H200', 0.7, light(a, 0.3)),
            fill('M-170 372H170V470H-170Z', a),
            line(k, 'M-170 372H170', 0.9),
          ]),
          ...cel(k, 'M-86 280H86V430H-86Z', a, [line(k, 'M-44 342H44V390H-44Z', 0.7)]),
          ...pair([
            ...tube({ ...k, o: k.o * 0.9 }, 'M66 296L90 206', a, 24),
            ...cel(thin, ell(66, 300, 12), '#ffd84d'),
          ]),
        ],
        sleeve: w,
        legs: 'pants',
        pants: a,
      };
    case 'qipao':
      return {
        body: [
          ...cel(k, LONG, a, [
            line(k, 'M120 420L150 600', 0.9, b),
            fill(ell(-60, 460, 28), b),
            fill(ell(-92, 430, 16), b),
          ]),
          ...cel(k, 'M-70 186C-60 170 60 170 70 186V220C30 238 -30 238 -70 220Z', a),
          line(k, 'M0 232C20 270 60 280 120 268', 0.8, b),
          ...cel(thin, ell(4, 244, 10), b),
          ...cel(thin, ell(70, 278, 10), b),
        ],
        sleeve: a,
        cuff: b,
        legs: 'skin',
      };
    case 'priest':
      return {
        body: [
          ...cel(k, LONG, a, [mid, ...btn(0, [330, 380, 430, 480], b)]),
          ...cel(k, 'M-84 190C-60 176 60 176 84 190V222C40 240 -40 240 -84 222Z', a),
          ...cel(thin, 'M-20 200H20V230H-20Z', WHITE),
          ...cel(thin, 'M-7 262H7V282H26V296H7V332H-7V296H-26V282H-7Z', '#ffd84d'),
        ],
        sleeve: a,
        cuff: w,
        wide: 68,
        legs: 'none',
      };
    case 'bandages':
      return {
        body: cel(k, TORSO, WHITE, [
          line(
            k,
            'M-180 240L180 280M-180 300L180 270M-180 330L180 350M-180 390L180 350M-180 410L180 440',
            0.6,
            dark(WHITE, 0.4),
          ),
          fill(ell(60, 330, 34, 24), '#e65a68'),
        ]),
        sleeve: WHITE,
        cuff: c.skin,
        legs: 'pants',
        pants: a,
      };
  }
}
export function legs(k: Pen, look: Look, o: Outfit): Shape[] {
  const { c } = k;
  const boots = look.clothes === 'armor' ? c.cloth : c.cloth2;
  if (o.legs === 'none')
    return pair(
      cel(k, 'M20 540C20 516 104 516 116 548C120 574 96 580 68 580C36 580 18 572 20 540Z', boots),
    );
  const color = o.legs === 'pants' ? (o.pants ?? c.cloth2) : c.skin;
  const shoe = 'M22 536C24 520 90 520 104 540C126 552 124 580 96 582H40C20 580 18 556 22 536Z';
  const shoes =
    o.legs === 'pants' && (o.pants === c.cloth2 || look.clothes === 'jersey') ? c.cloth3 : boots;
  return [
    ...pair([
      ...cel(
        k,
        'M4 396H114L102 548H26Z',
        color,
        o.legs === 'socks' ? [fill('M0 470H200V600H0Z', c.cloth3), line(k, 'M0 470H200', 0.7)] : [],
      ),
      ...cel(k, shoe, shoes),
    ]),
    ...(o.legs === 'pants' ? [fill('M-14 392H14V430H-14Z', color)] : []),
  ];
}

/* ---------- 脖子上（在衣服上面） ---------- */
export function neckwear(k: Pen, look: Look): Shape[] {
  const { c } = k;
  const a = c.accent;
  switch (look.neck) {
    case 'scarf':
      return [
        ...cel(k, 'M60 250L124 390L72 408L28 268Z', a, [
          line(k, 'M90 370L140 350M80 350L130 330', 0.6, light(a, 0.5)),
        ]),
        ...cel(
          k,
          'M-126 206C-130 176 130 176 126 206C138 250 110 276 0 280C-110 276 -138 250 -126 206Z',
          a,
          [line(k, 'M-110 232C-60 256 40 258 110 230', 0.8)],
        ),
      ];
    case 'muffler':
      return [
        ...cel(
          k,
          'M-60 250C-180 260 -260 220 -340 252C-326 280 -330 300 -350 322C-250 330 -140 330 -40 280Z',
          a,
        ),
        ...cel(
          k,
          'M-136 200C-140 160 140 160 136 200C150 262 110 290 0 292C-110 290 -150 262 -136 200Z',
          a,
          [line(k, 'M-120 224C-60 256 50 250 120 218', 0.8)],
        ),
      ];
    case 'choker':
      return [
        ...tube(
          k,
          'M-70 206Q0 240 70 206',
          c.line === '#000000' ? '#2b2836' : dark(c.line, 0.1),
          14,
        ),
        ...cel({ ...k, o: k.o * 0.7 }, heartPath(17, 0, 244), a),
      ];
    case 'bell':
      return [
        ...tube(k, 'M-84 204Q0 246 84 204', a, 20),
        ...cel(k, ell(0, 254, 30), '#ffd84d', [line(k, 'M-40 250H40M0 262V290', 0.7)]),
      ];
    case 'necklace':
      return [
        line(k, 'M-72 206C-60 280 -20 308 0 314C20 308 60 280 72 206', 0.75, '#e8b63a'),
        ...cel(k, 'M0 300L22 326L0 358L-22 326Z', a),
      ];
    case 'tie':
      return [
        ...cel(k, 'M-20 226H20L28 256L40 372L0 408L-40 372L-28 256Z', a, [
          line(k, 'M-50 320L50 280M-50 370L50 330', 0.7, light(a, 0.5)),
        ]),
        line(k, 'M-26 258H26', 0.7),
      ];
    case 'ribbon':
      return [
        ...cel(k, 'M-14 262L-52 380L-18 366L4 268ZM14 262L52 380L18 366L-4 268Z', a),
        group(bow(k, a, dark(a)), { y: 252, scale: 0.86 }),
      ];
    default:
      return [];
  }
}

/* ---------- 背後 ---------- */
export function behind(k: Pen, look: Look): Shape[] {
  const { c } = k;
  switch (look.behind) {
    case 'angel':
      return pair(
        cel(
          k,
          'M96 300C170 190 320 120 470 130C460 170 440 194 410 206C440 212 456 210 474 206C462 250 430 276 396 284C420 292 436 292 450 288C420 350 340 380 270 374C210 372 140 360 96 330Z',
          WHITE,
          [line(k, 'M230 270C290 230 350 212 410 206M226 312C290 290 340 284 396 284', 0.75)],
        ),
      );
    case 'devil':
      return pair(
        cel(
          k,
          'M100 300C160 200 260 130 400 90C410 120 440 150 480 160C440 190 430 230 440 280C400 270 370 290 356 330C320 300 280 310 262 346C220 320 150 330 100 340Z',
          c.accent,
          [
            line(
              k,
              'M110 310C200 230 300 160 400 90M200 240C280 240 370 250 440 280M180 262C220 290 246 316 262 346',
              0.75,
            ),
          ],
        ),
      );
    case 'fairy':
      return pair([
        ...cel(k, 'M96 310C170 160 340 60 440 110C480 180 380 300 96 330Z', '#d9f1ff', [
          line(k, 'M110 316C220 260 320 190 400 140', 0.5, '#8fc4e6'),
        ]),
        ...cel(k, 'M96 330C220 310 350 350 356 420C320 470 200 430 96 350Z', '#eadcff', [
          line(k, 'M120 344C200 360 270 384 320 410', 0.5, '#b79be0'),
        ]),
      ]);
    case 'cattail':
      return tube(k, 'M80 430C240 470 330 400 310 310C296 250 350 200 400 230', c.hair, 40);
    case 'foxtail':
      return cel(
        k,
        'M70 440C140 500 300 500 380 400C440 320 440 220 410 160C350 180 330 240 290 280C230 330 110 340 70 400Z',
        c.hair,
        [
          fill('M320 60H500V300C450 270 400 290 370 250C350 270 330 250 300 270Z', WHITE),
          line(k, 'M300 262C330 250 350 270 370 250C400 290 440 270 470 296', 0.7),
        ],
      );
    case 'dragontail':
      return [
        ...cel(k, 'M360 250L400 200L420 270L460 240L450 320L486 320L440 400Z', c.hat2),
        ...cel(
          k,
          'M60 400C180 440 300 430 340 350C360 300 350 250 384 200C440 270 460 380 380 460C290 540 140 520 60 470Z',
          c.accent,
          [
            line(
              k,
              'M130 500L140 420M220 520L230 430M310 500L300 410M390 440L346 360M430 350L356 300',
              0.7,
            ),
          ],
        ),
      ];
    case 'sword':
      return [
        group(
          [
            ...cel(k, 'M-24 -40H24V360L0 410L-24 360Z', '#e6ebf2', [
              fill('M0 -60H40V420H0Z', '#c3ccd9'),
            ]),
            ...cel(k, 'M-84 -64H84V-34H-84Z', '#ffd84d'),
            ...cel(k, 'M-16 -160H16V-64H-16Z', c.accent),
            ...cel(k, ell(0, -174, 24), '#ffd84d'),
          ],
          { x: 280, y: 90, rotate: 38 },
        ),
      ];
    case 'staff':
      return [
        group(
          [
            ...tube(k, 'M0 -240V420', '#b07a4a', 22),
            ...cel(k, ell(0, -290, 58), c.accent, [fill(ell(-18, -308, 16, 12), WHITE)]),
            ...tube(k, 'M-70 -330C-90 -240 -40 -210 0 -210C40 -210 90 -240 70 -330', '#ffd84d', 14),
          ],
          { x: 330, y: 150, rotate: 16 },
        ),
      ];
    case 'backpack':
      return [
        ...pair(cel(k, 'M130 240C200 236 236 280 236 340V420C200 440 160 436 130 430Z', c.accent)),
      ];
    default:
      return [];
  }
}
/** 背包的肩帶（在衣服上面） */
export const straps = (k: Pen, look: Look): Shape[] =>
  look.behind === 'backpack'
    ? pair(tube(k, 'M88 214C100 270 100 320 92 372', dark(k.c.accent, 0.15), 18))
    : [];

/* ---------- 手 ---------- */
export type HandKind = 'fist' | 'open' | 'point' | 'peace' | 'thumb' | 'flat' | 'none';
/** 手（手腕在下、往上伸；中心約在 (0, -10)） */
function palm(k: Pen, kind: HandKind, color: string): Shape[] {
  const t = { ...k, o: k.o * 0.9 };
  switch (kind) {
    case 'fist':
      return cel(t, ell(0, -8, 38, 36), color, []);
    case 'open':
      return cel(
        t,
        'M-26 26C-44 10 -62 -4 -66 -18C-64 -34 -46 -30 -36 -20C-40 -44 -44 -64 -30 -70C-16 -72 -12 -56 -8 -46C-8 -66 -2 -82 12 -80C24 -76 22 -58 20 -44C28 -58 40 -66 50 -58C58 -46 44 -26 38 -10C36 10 30 22 22 28Z',
        color,
      );
    case 'point':
      return [
        ...cel(t, 'M-12 -20V-88C-12 -108 18 -108 18 -88V-20Z', color),
        ...cel(t, 'M-36 -14C-36 -40 36 -44 38 -16C42 20 20 32 0 32C-22 32 -38 14 -36 -14Z', color),
        line(t, 'M14 -14C22 -8 22 0 14 6', 0.8),
      ];
    case 'peace':
      return [
        ...cel(t, 'M-26 -20L-46 -84C-50 -104 -24 -110 -18 -92L0 -30Z', color),
        ...cel(t, 'M0 -30L16 -92C22 -110 48 -104 42 -84L26 -20Z', color),
        ...cel(t, 'M-36 -10C-36 -36 36 -40 38 -12C42 20 20 34 0 34C-22 34 -38 16 -36 -10Z', color),
        line(t, 'M-10 -6C4 -12 14 -4 10 8', 0.8),
      ];
    case 'thumb':
      return [
        ...cel(t, 'M-24 -10L-22 -76C-20 -96 12 -94 12 -74L16 -10Z', color),
        ...cel(t, 'M-38 -10C-38 -34 40 -38 42 -10C46 22 22 36 0 36C-24 36 -40 18 -38 -10Z', color),
        line(t, 'M14 -14H36M12 4H36', 0.7),
      ];
    case 'flat':
      return cel(
        t,
        'M-24 28C-34 0 -34 -48 -22 -72C-10 -90 18 -88 26 -68C36 -44 34 0 24 28Z',
        color,
      );
    default:
      return [];
  }
}
interface Arm {
  /** 手肘的控制點、手的位置（右手的座標，往 +x 是外側） */
  via: readonly [number, number];
  to: readonly [number, number];
  hand: HandKind;
  rot?: number;
  /** 蓋在頭上面 */
  over?: boolean;
  /** 從下巴後面伸出來（蓋在頭上面，但不蓋住下巴） */
  tuck?: boolean;
}
interface Pose {
  /** 畫面左邊、右邊；l 不給＝和 r 對稱 */
  r: Arm | null;
  l?: Arm | null;
  /** 拿著的東西（在手的下面） */
  held?: (k: Pen, look: Look) => Shape[];
}
const DOWN: Arm = { via: [176, 300], to: [196, 382], hand: 'fist', rot: 160 };
const HOLD: Arm = { via: [214, 330], to: [96, 356], hand: 'fist', rot: -60 };
const POSE: Record<PoseId, Pose> = {
  down: { r: DOWN },
  behind: { r: { via: [190, 300], to: [150, 380], hand: 'none' } },
  hips: { r: { via: [280, 300], to: [150, 372], hand: 'none' } },
  cheer: { r: { via: [262, 220], to: [300, 70], hand: 'open', rot: 16, over: true, tuck: true } },
  wave: {
    r: { via: [262, 230], to: [304, 80], hand: 'open', rot: 20, over: true, tuck: true },
    l: DOWN,
  },
  point: {
    r: { via: [220, 280], to: [262, 232], hand: 'point', rot: 84, over: true, tuck: true },
    l: DOWN,
  },
  peace: {
    r: { via: [266, 280], to: [262, 168], hand: 'peace', rot: 10, over: true, tuck: true },
    l: DOWN,
  },
  thumb: {
    r: { via: [262, 330], to: [262, 226], hand: 'thumb', rot: 6, over: true, tuck: true },
    l: DOWN,
  },
  fists: { r: { via: [244, 330], to: [178, 232], hand: 'fist', over: true } },
  cheeks: { r: { via: [272, 280], to: [208, 162], hand: 'flat', rot: -14, over: true } },
  think: {
    r: { via: [214, 330], to: [92, 214], hand: 'point', rot: -46, over: true },
    l: { via: [200, 350], to: [40, 340], hand: 'fist', rot: -70, over: true },
  },
  cover: { r: { via: [246, 320], to: [84, 176], hand: 'flat', rot: -64, over: true }, l: DOWN },
  facepalm: { r: { via: [330, 220], to: [150, 60], hand: 'flat', rot: -30, over: true }, l: DOWN },
  crossed: {
    r: { via: [230, 350], to: [-60, 322], hand: 'none' },
    l: { via: [230, 350], to: [-60, 350], hand: 'none' },
  },
  shrug: { r: { via: [190, 360], to: [286, 258], hand: 'open', rot: 62, over: true, tuck: true } },
  salute: {
    r: { via: [440, 150], to: [270, -20], hand: 'flat', rot: -58, over: true, tuck: true },
    l: DOWN,
  },
  pray: { r: { via: [220, 340], to: [48, 264], hand: 'flat', rot: -4, over: true } },
  heart: {
    r: { via: [226, 340], to: [66, 330], hand: 'none', over: true },
    held: (k) => [
      ...cel(k, heartPath(54, 0, 306), '#ff5f86', [fill(ell(-24, 286, 12, 9), '#ffd3de')]),
    ],
  },
  stop: { r: { via: [220, 330], to: [-50, 236], hand: 'flat', rot: -48, over: true } },
  sign: {
    r: { via: [262, 300], to: [240, 340], hand: 'fist', rot: 0, over: true },
    held: (k) =>
      cel(
        k,
        'M-212 262H212Q230 262 230 280V430Q230 448 212 448H-212Q-230 448 -230 430V280Q-230 262 -212 262Z',
        WHITE,
      ),
  },
  dice: {
    r: { via: [250, 320], to: [226, 214], hand: 'fist', rot: 0, over: true, tuck: true },
    l: DOWN,
    held: (k) => [group(d20(k, k.c.accent), { x: 232, y: 126, rotate: 10 })],
  },
  book: {
    r: { ...HOLD, to: [118, 372], over: true },
    held: (k) => [
      ...cel(
        k,
        'M0 276C-40 250 -110 250 -150 266V396C-110 380 -40 380 0 404C40 380 110 380 150 396V266C110 250 40 250 0 276Z',
        k.c.accent,
      ),
      line(k, 'M0 276V404', 0.9),
      ...cel({ ...k, o: k.o * 0.7 }, starPath(30, 5, 0.5, 76, 322), '#ffd84d'),
      ...cel({ ...k, o: k.o * 0.7 }, starPath(30, 5, 0.5, -76, 322), '#ffd84d'),
    ],
  },
  phone: {
    r: { via: [240, 330], to: [136, 268], hand: 'fist', rot: -30, over: true },
    l: DOWN,
    held: (k) => [
      group(
        [
          ...cel(
            k,
            'M-38 -70H38Q50 -70 50 -58V58Q50 70 38 70H-38Q-50 70 -50 58V-58Q-50 -70 -38 -70Z',
            k.c.accent,
          ),
          fill(ell(-24, -46, 10), k.c.line),
        ],
        { x: 112, y: 224, rotate: -10 },
      ),
    ],
  },
  cup: {
    r: { via: [226, 350], to: [100, 330], hand: 'fist', rot: -60, over: true },
    held: (k) => [
      ...cel(k, 'M-70 238H70L58 356Q0 376 -58 356Z', WHITE, [
        fill('M-80 280H80V316H-80Z', k.c.accent),
      ]),
      line({ ...k }, 'M-22 222C-32 208 -12 200 -22 186M22 222C12 208 32 200 22 186', 0.6),
    ],
  },
  loupe: {
    r: { via: [280, 300], to: [250, 200], hand: 'fist', rot: 0, over: true, tuck: true },
    l: DOWN,
    held: (k) => [
      ...tube(k, 'M250 206L204 122', '#b07a4a', 20),
      {
        type: 'path',
        d: ell(160, 46, 104, 104),
        fill: '#e7f6ff55',
        stroke: k.c.line,
        width: k.o * 2.4,
      },
      { type: 'path', d: ell(160, 46, 104, 104), stroke: '#ffd84d', width: k.o * 0.8 },
      line(k, 'M106 10C116 -14 132 -26 150 -32', 0.9, WHITE),
    ],
  },
  light: {
    r: { via: [230, 330], to: [214, 268], hand: 'fist', rot: 0, over: true, tuck: true },
    l: DOWN,
    held: (k) => [
      { type: 'path', d: 'M262 204L520 -30L560 270Z', fill: '#fff3a8', opacity: 0.75 },
      group(
        [
          ...cel(k, 'M-20 -14H70V22H-20Z', k.c.cloth2),
          ...cel(k, 'M70 -28L104 -40V48L70 36Z', '#ffd84d'),
        ],
        { x: 196, y: 256, rotate: -36, scale: 1.25 },
      ),
    ],
  },
  knife: {
    r: { via: [260, 330], to: [240, 216], hand: 'fist', rot: 0, over: true, tuck: true },
    l: DOWN,
    held: (k) => [
      group(
        [
          ...cel(k, 'M-26 -40V-170C-26 -210 14 -236 26 -250V-40Z', '#dfe6ef', [
            fill('M6 -270H60V0H6Z', '#b4c0d0'),
          ]),
          ...cel(k, 'M-44 -44H44V-18H-44Z', '#8a5f45'),
          ...cel(k, 'M-16 -18H16V70H-16Z', '#8a5f45'),
        ],
        { x: 262, y: 172, rotate: 14 },
      ),
    ],
  },
};
/** 二十面骰（半徑約 66） */
export const d20 = (k: Pen, color: string, label = '20'): Shape[] => [
  ...cel(k, 'M0 -68L60 -34V34L0 68L-60 34V-34Z', color, [
    fill('M0 -40L36 24H-36Z', light(color, 0.35)),
    line(
      k,
      'M0 -40L36 24H-36ZM0 -68V-40M60 -34L0 -40L-60 -34M60 34L36 24L60 -34M-60 34L-36 24L-60 -34M0 68L36 24M0 68L-36 24',
      0.5,
    ),
  ]),
  ...(label
    ? [
        {
          type: 'text',
          x: 0,
          y: 6,
          text: label,
          size: 27,
          weight: 900,
          anchor: 'middle',
          fill: k.c.line,
        } as Shape,
      ]
    : []),
];

function arm(k: Pen, o: Outfit, a: Arm): Shape[] {
  const [sx, sy] = [112, 238];
  const w = o.wide ?? 56;
  const d = `M${sx} ${sy}Q${a.via[0]} ${a.via[1]} ${a.to[0]} ${a.to[1]}`;
  const [dx, dy] = [a.to[0] - a.via[0], a.to[1] - a.via[1]];
  const len = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / len, dy / len];
  /* 手從袖口再往前一點 */
  const [hx, hy] = [a.to[0] + ux * 26, a.to[1] + uy * 26];
  return [
    ...(a.hand === 'none'
      ? []
      : [group(palm(k, a.hand, k.c.skin), { x: hx, y: hy, rotate: a.rot ?? 0 })]),
    ...tube(k, d, o.sleeve, w),
    ...(o.cuff && a.hand !== 'none'
      ? tube(
          k,
          `M${a.to[0] - ux * 8} ${a.to[1] - uy * 8}L${a.to[0] + ux * 4} ${a.to[1] + uy * 4}`,
          o.cuff,
          o.cuff === k.c.skin ? w - 14 : w,
        )
      : []),
  ];
}
/** 下巴那一塊以外（裡面那圈反方向繞，就是挖掉） */
const BELOW_CHIN = 'M-900 -900H900V900H-900ZM-175 60V197C-120 215 120 215 175 197V60Z';
/** 手臂：low 畫在頭後面、high 畫在頭前面；flip 是左右對調 */
export function arms(
  k: Pen,
  look: Look,
  pose: PoseId,
  flip: boolean,
): { low: Shape[]; high: Shape[] } {
  const o = outfit(k, look);
  const p = POSE[pose];
  const left = p.l === undefined ? p.r : p.l;
  const low: Shape[] = [];
  const high: Shape[] = [];
  if (p.held) (p.r?.over ? high : low).push(...p.held(k, look));
  for (const [a, mirror] of [
    [left, true],
    [p.r, false],
  ] as const)
    if (a) {
      const items = arm(k, o, a);
      if (!a.over || a.tuck) low.push(group(items, { mirror }));
      if (a.over) high.push(group(items, { mirror, clip: a.tuck ? BELOW_CHIN : undefined }));
    }
  const turn = (s: Shape[]): Shape[] => (flip && s.length ? [group(s, { mirror: true })] : s);
  return { low: turn(low), high: turn(high) };
}
/** 有拿牌子的手勢，字寫在牌子上 */
export const SIGN = { x: 0, y: 355, w: 420, h: 160 };
