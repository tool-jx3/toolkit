/**
 * 桌子、桌上正在打的東西。座標和人物一樣（臉的中心 (0, 0)）：桌面從 y＝318（靠人物那邊）到 452（靠看的人這邊）。
 */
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
} from '@/core/chibi/brush';
import { num, type Shape } from '@/core/vector';
import type { DeskId, DeviceId } from './parts';

export const DESK = { back: 318, front: 452, bottom: 476 } as const;
/** 哪一隻手正在按（畫面的左右） */
export type Press = 'left' | 'right' | 'both' | null;

/* ---------- 桌子 ---------- */
/** w：前緣的半寬 */
export function desk(k: Pen, id: DeskId, w: number, color: string, trim: string): Shape[] {
  const { back, front, bottom } = DESK;
  const b = w - 64;
  const top = `M${-b} ${back}H${b}L${w} ${front}H${-w}Z`;
  const edge = `M${-w} ${front}H${w}V${bottom}H${-w}Z`;
  const round = `M${-b + 30} ${back}H${b - 30}Q${b} ${back} ${b + 8} ${back + 24}L${w} ${front - 20}Q${w + 4} ${front} ${w - 30} ${front}H${-w + 30}Q${-w - 4} ${front} ${-w} ${front - 20}L${-b - 8} ${back + 24}Q${-b} ${back} ${-b + 30} ${back}Z`;
  const side = `M${-w} ${front - 14}V${bottom - 16}Q${-w} ${bottom} ${-w + 30} ${bottom}H${w - 30}Q${w} ${bottom} ${w} ${bottom - 16}V${front - 14}Z`;
  const deep = dark(color, 0.16);
  const soft = (n: number, y = front): string => {
    const step = (w * 2) / n;
    let d = `M${-w} ${y}`;
    for (let i = 0; i < n; i++)
      d += `Q${num(-w + step * (i + 0.5))} ${y + 46} ${num(-w + step * (i + 1))} ${y}`;
    return `${d}Z`;
  };
  switch (id) {
    case 'none':
      return [];
    case 'plain':
      return [...cel(k, side, deep), ...cel(k, round, color)];
    case 'wood':
      return [
        ...cel(k, edge, deep),
        ...cel(k, top, color, [
          line(
            k,
            `M${-w} 352H${w}M${-w} 396H${w}M${-b * 0.4} 318L${-w * 0.42} 352M${b * 0.5} 352L${w * 0.54} 396M${-b * 0.62} 396L${-w * 0.62} 452M${b * 0.1} 396L${w * 0.1} 452`,
            0.55,
            deep,
          ),
          line(k, `M${b * 0.62} 334q26 -8 48 0M${-w * 0.86} 424q30 -10 60 0`, 0.5, deep),
        ]),
      ];
    case 'school':
      return [
        ...cel(k, edge, trim, [line(k, `M${-w * 0.5} ${front + 12}H${w * 0.5}`, 0.8, dark(trim))]),
        ...cel(k, round, color, [
          line(k, `M${-w} 340H${w}`, 0.6, deep),
          fill(`M${-60} 324H60V334H-60Z`, deep),
        ]),
        ...pair(cel(k, ell(w - 34, front + 2, 12), '#c9d0da')),
      ];
    case 'cloth':
      return [
        ...cel(k, soft(12), color),
        ...cel(k, top, color, [
          line(k, `M${-w} 434H${w}`, 0.9, trim),
          ...Array.from({ length: 9 }, (_, i) =>
            fill(ell(-w * 0.9 + (i * w * 1.8) / 8, i % 2 ? 350 : 398, 12, 8), trim),
          ),
        ]),
      ];
    case 'velvet':
      return [
        ...cel(k, side, trim),
        ...cel(k, round, trim),
        ...cel(
          { ...k, o: k.o * 0.7 },
          `M${-b + 40} ${back + 14}H${b - 40}L${w - 46} ${front - 18}H${-w + 46}Z`,
          color,
          [fill(`M${-b} ${back}H${b}V${back + 34}H${-b}Z`, light(color, 0.12))],
        ),
      ];
    case 'stone':
      return [
        ...cel(k, edge, deep, [line(k, `M${-w * 0.5} 452V480M${w * 0.24} 452V480`, 0.7)]),
        ...cel(k, top, color, [
          line(k, `M${-b * 0.8} 330l40 30l-20 26l36 30M${b * 0.6} 318l-20 34l30 24`, 0.6, deep),
          fill(ell(-w * 0.55, 420, 30, 9), light(color, 0.2)),
          fill(ell(w * 0.7, 400, 40, 10), light(color, 0.2)),
        ]),
      ];
    case 'kotatsu':
      return [
        ...cel(
          k,
          `M${-b + 20} 400C${-w - 30} 420 ${-w - 90} 450 ${-w - 70} 480Q0 500 ${w + 70} 480C${w + 90} 450 ${w + 30} 420 ${b - 20} 400Z`,
          color,
          [
            line(
              k,
              `M${-w * 0.7} 400L${-w * 0.9} 490M0 400V500M${w * 0.7} 400L${w * 0.9} 490`,
              0.7,
              deep,
            ),
            ...[-0.42, 0.42].map((t) => fill(starPath(26, 6, 0.6, w * t, 462), trim)),
          ],
        ),
        ...cel(k, `M${-b} ${back}H${b}L${w - 20} 418H${-w + 20}Z`, '#c98f5a', [
          line(k, `M${-w} 346H${w}M${-w} 382H${w}`, 0.5, dark('#c98f5a', 0.16)),
        ]),
        ...cel(k, `M${-w + 20} 418H${w - 20}V436H${-w + 20}Z`, dark('#c98f5a', 0.16)),
      ];
    case 'bar':
      return [
        ...cel(k, edge, dark(color, 0.3), [line(k, `M${-w} 464H${w}`, 0.7, trim)]),
        ...cel(k, top, color, [
          fill(`M${-w * 0.7} 318H${-w * 0.5}L${-w * 0.62} 452H${-w * 0.86}Z`, light(color, 0.2)),
          fill(`M${w * 0.3} 318H${w * 0.36}L${w * 0.32} 452H${w * 0.24}Z`, light(color, 0.2)),
          line(k, `M${-w} 440H${w}`, 0.9, trim),
        ]),
      ];
    case 'box':
      return [
        ...cel(k, `M${-w} ${front}H${w}V${bottom + 12}H${-w}Z`, deep),
        ...cel(k, top, color, [
          fill(`M-60 318H60L74 452H-74Z`, light(color, 0.35)),
          line(k, 'M-60 318L-74 452M60 318L74 452', 0.5, deep),
        ]),
        ...pair(
          cel(
            k,
            `M${b} ${back}L${b + 90} ${back + 36}L${w + 76} ${front - 20}L${w} ${front}Z`,
            light(color, 0.15),
          ),
        ),
      ];
    case 'books': {
      const row = (y: number, h: number, ink: string, x: number, half: number): Shape[] =>
        cel(k, `M${x - half} ${y}H${x + half}V${y + h}H${x - half}Z`, ink, [
          fill(
            `M${x + half - 26} ${y + 6}H${x + half + 10}V${y + h - 6}H${x + half - 26}Z`,
            '#fff7e4',
          ),
          line(
            k,
            `M${x - half + 60} ${y}V${y + h}M${x - half + 80} ${y}V${y + h}`,
            0.5,
            light(ink, 0.5),
          ),
        ]);
      return [
        ...cel(k, top, color, [
          line(k, `M${-b} 330H${b}`, 0.6, deep),
          fill(starPath(30, 5, 0.5, w * 0.82, 392), trim),
        ]),
        ...row(front, 22, color, 0, w),
        ...row(front + 22, 22, trim, 14, w - 30),
      ];
    }
    case 'glass':
      return [
        { type: 'path', d: top, fill: color, opacity: 0.55 },
        fill(`M${-w * 0.62} 318H${-w * 0.42}L${-w * 0.54} 452H${-w * 0.8}Z`, `${WHITE}66`),
        { type: 'path', d: top, stroke: k.c.line, width: k.o, join: 'round' },
        ...cel(k, `M${-w} ${front}H${w}V${front + 14}H${-w}Z`, light(color, 0.3)),
      ];
    case 'magic':
      return [
        ...cel(k, side, deep),
        ...cel(k, round, color, [
          line(k, ell(0, 386, 420, 58), 0.7, trim),
          line(k, ell(0, 386, 372, 48), 0.4, trim),
          line(k, 'M-372 386L186 344L186 428ZM372 386L-186 344L-186 428Z', 0.4, trim),
        ]),
      ];
    case 'cloud':
      return cel(
        k,
        `M${-w + 40} 470C${-w - 60} 470 ${-w - 50} 380 ${-w + 40} 376C${-w + 40} 318 ${-w + 170} 300 ${-w + 210} 336C${-w * 0.36} 300 ${-w * 0.1} 306 0 330C${w * 0.1} 300 ${w * 0.4} 300 ${w * 0.5} 334C${w * 0.6} 306 ${w - 50} 316 ${w - 40} 372C${w + 56} 376 ${w + 60} 470 ${w - 40} 470Q${w * 0.7} 494 ${w * 0.45} 474Q${w * 0.2} 496 0 476Q${-w * 0.3} 498 ${-w * 0.5} 474Q${-w * 0.7} 492 ${-w + 40} 470Z`,
        color,
        [
          fill(
            `M${-w - 80} 440C${-w * 0.5} 400 ${w * 0.5} 470 ${w + 80} 420V510H${-w - 80}Z`,
            trim,
          ),
        ],
      );
    case 'grass':
      return [
        ...cel(
          k,
          `M${-w} 372C${-w * 0.6} 310 ${w * 0.6} 310 ${w} 372L${w + 20} 480H${-w - 20}Z`,
          color,
        ),
        ...[-0.86, -0.6, -0.3, 0.34, 0.62, 0.88].flatMap((t, i) => [
          line(
            k,
            `M${num(w * t - 14)} 452l-8 -26M${num(w * t)} 452v-34M${num(w * t + 14)} 452l8 -26`,
            0.7,
            deep,
          ),
          ...(i % 2
            ? [
                fill(starPath(16, 5, 0.6, w * t + 40, 420), trim),
                fill(ell(w * t + 40, 420, 5), WHITE),
              ]
            : []),
        ]),
      ];
  }
}

/* ---------- 桌上的東西 ---------- */
/** 梯形的一塊板子（後面窄、前面寬），厚 t */
function slab(k: Pen, w: number, y0: number, y1: number, t: number, color: string): Shape[] {
  const b = w - (y1 - y0) * 0.42;
  return [
    ...cel(k, `M${num(-w)} ${y1 - 4}H${num(w)}V${y1 + t}H${num(-w)}Z`, dark(color, 0.22)),
    ...cel(k, `M${num(-b)} ${y0}H${num(b)}L${num(w)} ${y1}H${num(-w)}Z`, color),
  ];
}
/** 一排一排的按鍵；lit：按下去的那幾顆 */
function keys(
  k: Pen,
  o: { w: number; y0: number; y1: number; rows: number; cols: number },
  color: (i: number, j: number) => string,
  lit: (x: number, j: number) => boolean,
): Shape[] {
  const out: Shape[] = [];
  const h = (o.y1 - o.y0) / o.rows;
  for (let j = 0; j < o.rows; j++) {
    const y = o.y0 + j * h;
    const half = o.w - (o.y1 - y - h / 2) * 0.42 - 14;
    const cols = o.cols + (j % 2);
    const step = (half * 2) / cols;
    for (let i = 0; i < cols; i++) {
      const x = -half + i * step;
      /* 靠看的人那一排的中間是空白鍵……從人物那邊看才是，所以放在最上面 */
      const down = lit(x + step / 2, j);
      const g = step * 0.1;
      out.push(
        fill(
          `M${num(x + g + 2)} ${num(y + 2 + (down ? 3 : 0))}H${num(x + step - g - 2)}L${num(x + step - g)} ${num(y + h - 3)}H${num(x + g)}Z`,
          down ? light(k.c.accent, 0.2) : color(i, j),
        ),
      );
    }
  }
  return out;
}
const RAINBOW = ['#ff6b81', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'];
const near = (press: Press) => (x: number, j: number) =>
  (press === 'both' || (press === 'left' && x < 0) || (press === 'right' && x > 0)) &&
  Math.abs(Math.abs(x) - 132) < 34 &&
  j < 3;

/** 桌上的東西；press 是正在按的手，那一邊的按鍵會亮 */
export function device(k: Pen, id: DeviceId, color: string, trim: string, press: Press): Shape[] {
  const thin = { ...k, o: k.o * 0.7 };
  const lit = near(press);
  const on = (side: 'left' | 'right') => press === side || press === 'both';
  switch (id) {
    case 'none':
      return [];
    case 'keyboard':
      return [
        ...slab(k, 316, 346, 432, 12, color),
        ...keys(k, { w: 316, y0: 352, y1: 428, rows: 4, cols: 13 }, () => trim, lit),
      ];
    case 'mech':
      return [
        ...slab(k, 316, 344, 432, 16, color),
        ...keys(
          k,
          { w: 316, y0: 350, y1: 428, rows: 4, cols: 13 },
          (i, j) => RAINBOW[(i + j) % 6]!,
          lit,
        ),
        line(k, 'M-296 440H296', 0.45, RAINBOW[4]),
      ];
    case 'mini':
      return [
        ...slab(k, 236, 350, 430, 16, color),
        ...keys(
          k,
          { w: 236, y0: 356, y1: 426, rows: 3, cols: 8 },
          (i, j) => ((i * 7 + j * 3) % 5 === 0 ? k.c.accent : trim),
          lit,
        ),
      ];
    case 'laptop':
      return [
        ...slab(k, 268, 346, 412, 8, color),
        ...keys(k, { w: 262, y0: 350, y1: 394, rows: 3, cols: 12 }, () => dark(color, 0.35), lit),
        ...cel(k, 'M-272 410H272L296 474Q296 484 284 484H-284Q-296 484 -296 474Z', color, [
          fill('M-300 408H300V422H-300Z', dark(color, 0.12)),
        ]),
        ...cel(thin, heartPath(17, 0, 450), trim),
      ];
    case 'typewriter':
      return [
        ...cel(k, 'M-250 356H250L280 456H-280Z', color, [
          fill('M-300 430H300V470H-300Z', dark(color, 0.2)),
        ]),
        ...[362, 382, 402].flatMap((y, j) =>
          Array.from({ length: 9 }, (_, i) => {
            const x = -192 + i * 48 + (j % 2 ? 14 : 0) - (j === 2 ? 4 : 0);
            return cel(
              { ...thin, o: k.o * 0.45 },
              ell(x, y + 6, 13, 8),
              lit(x, j) ? k.c.accent : trim,
            );
          }).flat(),
        ),
        ...cel(k, 'M-306 428H306V456H-306Z', '#4a4d5c'),
        ...cel(k, 'M-160 466V424Q0 414 160 424V466Z', '#fffdf6', [
          line(k, 'M-120 444H60M-120 458H100', 0.4, '#9a9aaa'),
        ]),
        ...pair(cel(k, ell(318, 442, 15, 21), '#4a4d5c')),
      ];
    case 'notebook':
      return [
        ...cel(
          k,
          'M-236 350C-150 336 -60 338 0 354C60 338 150 336 236 350L268 446C160 428 70 430 0 446C-70 430 -160 428 -268 446Z',
          '#fffdf4',
          [
            line(
              k,
              'M-196 372Q-110 358 -30 372M-204 394Q-110 380 -32 394M-212 416Q-110 402 -34 416M196 372Q110 358 30 372M204 394Q110 380 32 394',
              0.45,
              trim,
            ),
          ],
        ),
        line(k, 'M0 354V446', 0.7),
        line(k, 'M-268 446C-160 430 -70 432 0 450C70 432 160 430 268 446', 1.5, color),
      ];
    case 'tablet':
      return [
        ...slab(k, 270, 346, 438, 10, color),
        ...cel(thin, 'M-196 358H214L238 426H-218Z', '#fdfdff', [
          line(k, 'M-120 410C-60 340 0 440 60 386C90 360 120 372 150 400', 0.8, k.c.accent),
          fill(starPath(18, 5, 0.5, 170, 376), trim),
        ]),
        ...[372, 394, 416].map((y) => fill(ell(-232 - (y - 372) * 0.2, y, 7, 5), trim)),
      ];
    case 'piano': {
      const n = 14;
      const half = 316;
      return [
        ...slab(k, 340, 340, 436, 20, color),
        ...cel(thin, `M-288 356H288L${half} 428H${-half}Z`, WHITE, [
          ...(['left', 'right'] as const).flatMap((s) =>
            on(s)
              ? [
                  fill(
                    s === 'left' ? 'M-158 340H-112L-118 440H-166Z' : 'M158 340H112L118 440H166Z',
                    light(k.c.accent, 0.4),
                  ),
                ]
              : [],
          ),
          line(
            k,
            Array.from({ length: n - 1 }, (_, i) => {
              const t = ((i + 1) / n) * 2 - 1;
              return `M${num(t * 288)} 356L${num(t * half)} 428`;
            }).join(''),
            0.5,
          ),
          fill(
            Array.from({ length: n - 1 }, (_, i) => {
              if (i % 7 === 2 || i % 7 === 6) return '';
              const t = ((i + 1) / n) * 2 - 1;
              return `M${num(t * 296 - 11)} 384H${num(t * 296 + 11)}L${num(t * half + 12)} 430H${num(t * half - 12)}Z`;
            }).join(''),
            k.c.line,
          ),
        ]),
      ];
    }
    case 'bongo':
      return pair([
        ...cel(k, 'M14 366L44 470H218L248 366Z', color, [
          line(k, 'M70 380L86 480M130 380V480M192 380L178 480', 0.6, dark(color)),
          fill('M0 366H260V388H0Z', dark(color, 0.2)),
        ]),
        ...cel(k, ell(131, 366, 118, 26), press ? light(trim, 0.3) : trim, [
          line(k, ell(131, 366, 86, 16), 0.45, dark(trim, 0.14)),
        ]),
      ]);
    case 'gamepad':
      return [
        ...cel(
          k,
          'M-120 358C-60 350 60 350 120 358C190 354 226 400 236 440C240 474 190 480 160 446C140 426 -140 426 -160 446C-190 480 -240 474 -236 440C-226 400 -190 354 -120 358Z',
          color,
        ),
        fill(
          'M-138 378H-118V394H-102V412H-118V428H-138V412H-154V394H-138Z',
          on('left') ? k.c.accent : trim,
        ),
        fill(ell(128, 384, 10), RAINBOW[0]!),
        fill(ell(150, 402, 10), RAINBOW[3]!),
        fill(ell(106, 402, 10), RAINBOW[4]!),
        fill(ell(128, 420, 10), on('right') ? WHITE : RAINBOW[2]!),
        ...pair(cel(thin, ell(48, 404, 21, 15), dark(color, 0.35))),
      ];
    case 'dicetray':
      return [
        ...slab(k, 300, 342, 438, 18, color),
        ...cel(thin, 'M-234 354H234L262 426H-262Z', trim),
        ...(
          [
            [-90, 390, RAINBOW[0]!],
            [-30, 404, RAINBOW[4]!],
            [40, 384, RAINBOW[2]!],
            [104, 402, WHITE],
          ] as const
        ).flatMap(([x, y, c], i) =>
          cel(
            thin,
            i % 2
              ? `M${x - 20} ${y - 20}H${x + 20}V${y + 18}H${x - 20}Z`
              : `M${x} ${y - 28}L${x + 25} ${y - 12}V${y + 12}L${x} ${y + 26}L${x - 25} ${y + 12}V${y - 12}Z`,
            c,
            i % 2
              ? [fill(ell(x, y, 6), k.c.line)]
              : [line(k, `M${x} ${y - 16}L${x + 14} ${y + 10}H${x - 14}Z`, 0.4)],
          ),
        ),
      ];
    case 'rulebook':
      return [
        ...cel(
          k,
          'M-240 352C-150 332 -60 336 0 356C60 336 150 332 240 352L280 456C170 432 70 436 0 456C-70 436 -170 432 -280 456Z',
          color,
        ),
        ...cel(
          thin,
          'M-224 346C-140 330 -60 334 0 352C60 334 140 330 224 346L256 440C160 420 70 424 0 442C-70 424 -160 420 -256 440Z',
          '#fff6df',
          [
            line(
              k,
              'M-190 364Q-110 352 -40 366M-196 382Q-110 370 -42 384M60 422Q120 410 214 420M190 366Q150 360 130 360',
              0.45,
              '#b7a78a',
            ),
            fill('M-210 396L-60 392L-56 418L-222 424Z', light(trim, 0.4)),
            fill(starPath(30, 6, 0.5, 78, 384), trim),
          ],
        ),
        line(k, 'M0 352V442', 0.6),
      ];
    case 'tarot':
      return [-220, -74, 74, 220].flatMap((x, i) => {
        const y = i % 3 ? 356 : 366;
        return [
          group(
            [
              ...cel(k, 'M-54 -40H54L62 40H-62Z', i === 1 ? '#fffaf0' : color, [
                ...(i === 1
                  ? [
                      fill(ell(0, 0, 22, 18), '#ffd84d'),
                      line(k, 'M-44 -28H44M-50 28H50', 0.4, trim),
                    ]
                  : [
                      line(k, 'M-42 -30H42L48 30H-48Z', 0.5, trim),
                      fill(starPath(18, 4, 0.36), trim),
                    ]),
              ]),
            ],
            { x, y: y + 36, rotate: (i - 1.5) * -3 },
          ),
        ];
      });
    case 'cauldron':
      return [
        fill(ell(0, 470, 170, 12), '#ff9a3c'),
        ...cel(k, 'M-186 366C-232 480 232 480 186 366Z', color, [
          fill(ell(-120, 420, 16, 26), light(color, 0.35)),
        ]),
        ...cel(k, ell(0, 366, 200, 30), dark(color, 0.1)),
        ...cel(thin, ell(0, 366, 168, 20), trim, [
          fill(ell(-60, 364, 20, 7), light(trim, 0.5)),
          fill(ell(40, 370, 28, 8), light(trim, 0.5)),
        ]),
        ...cel(thin, ell(-30, 344, 16), light(trim, 0.3)),
        ...cel(thin, ell(26, 334, 10), light(trim, 0.3)),
      ];
    case 'calculator':
      return [
        ...slab(k, 200, 342, 446, 14, color),
        ...cel(thin, 'M-172 420H172L178 440H-178Z', '#cfe8c8'),
        ...keys(
          k,
          { w: 190, y0: 350, y1: 416, rows: 3, cols: 5 },
          (i) => (i === 0 ? '#ff9a3c' : trim),
          lit,
        ),
      ];
    case 'button':
      return [
        ...cel(k, 'M-170 384L-190 462H190L170 384Z', color, [
          line(
            k,
            'M-190 440L-150 400M-110 460L-70 390M-20 460L20 390M80 460L110 390M160 456L180 420',
            1.2,
            k.c.line,
          ),
        ]),
        ...cel(k, ell(0, 384, 170, 26), light(color, 0.2)),
        ...cel(
          k,
          press
            ? 'M-116 380C-116 356 116 356 116 380Q0 404 -116 380Z'
            : 'M-116 380C-116 316 116 316 116 380Q0 404 -116 380Z',
          trim,
          [fill(ell(-50, press ? 366 : 346, 26, 8), light(trim, 0.6))],
        ),
      ];
    case 'mixer':
      return [
        ...slab(k, 324, 342, 438, 16, color),
        ...pair([
          ...cel(k, ell(188, 390, 84, 34), '#33343f', [
            line(k, ell(188, 390, 52, 20), 0.4, '#6a6c7c'),
          ]),
          ...cel(thin, ell(188, 390, 24, 10), press ? k.c.accent : trim),
        ]),
        ...[-52, 0, 52].flatMap((x, i) => [
          line(k, `M${x} 362V420`, 0.6, dark(color, 0.4)),
          ...cel(thin, `M${x - 14} ${376 + i * 12}h28v14h-28Z`, RAINBOW[i * 2]!),
        ]),
      ];
    case 'cat':
      return [
        ...tube(k, 'M200 420C290 430 320 390 280 370', color, 30),
        ...cel(
          k,
          'M-250 420C-260 350 -130 340 0 344C140 340 250 360 246 424C230 462 -230 462 -250 420Z',
          color,
          [
            line(k, 'M40 340L30 380M90 340L84 384M140 344L136 386', 1, dark(color, 0.2)),
            fill(ell(20, 460, 180, 24), light(color, 0.5)),
          ],
        ),
        ...cel(
          k,
          'M-252 366L-244 326L-206 344H-172L-136 322L-124 366C-110 420 -150 440 -188 440C-228 440 -266 420 -252 366Z',
          color,
        ),
        line(k, 'M-232 388q14 12 28 0M-176 388q14 12 28 0M-200 406l10 7l10 -7', 0.7),
        fill(ell(-190, 402, 7, 5), trim),
      ];
    case 'cake':
      return [
        ...cel(k, ell(0, 446, 250, 26), '#e9edf5'),
        ...cel(k, 'M-190 372V436Q0 468 190 436V372Z', color, [
          fill('M-200 404Q0 440 200 404V420Q0 456 -200 420Z', trim),
        ]),
        ...cel(
          k,
          'M-190 372C-190 336 190 336 190 372C196 410 160 408 150 392C140 420 100 420 90 398C76 428 30 428 20 402C6 428 -40 428 -52 400C-64 424 -100 420 -110 396C-126 420 -196 412 -190 372Z',
          '#fffdf8',
        ),
        ...[-110, 0, 110].flatMap((x) => [
          ...cel(
            thin,
            `M${x} 340C${x + 28} 340 ${x + 24} 374 ${x} 384C${x - 24} 374 ${x - 28} 340 ${x} 340Z`,
            '#f0475b',
          ),
          fill(`M${x - 14} 342L${x} 332L${x + 14} 342L${x} 350Z`, '#5fae47'),
        ]),
      ];
    case 'crystal':
      return [
        ...cel(k, 'M-90 432L-120 468H120L90 432Z', trim),
        ...cel(k, ell(0, 388, 84, 74), color, [
          fill(ell(20, 420, 74, 50), dark(color, 0.12)),
          fill(starPath(22, 4, 0.34, 10, 398), WHITE),
          fill(starPath(12, 4, 0.34, 44, 366), WHITE),
          fill(ell(-38, 354, 18, 12), WHITE),
        ]),
        group(bow(thin, k.c.accent, k.c.accent), { y: 450, scale: 0.34 }),
      ];
  }
}
