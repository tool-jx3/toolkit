import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, num } from '@/core/vector';
import { bow, charm, twinkle } from '@/core/vector/charms';
import {
  circle,
  fitSize,
  lightness,
  linear,
  mix,
  path,
  radial,
  rect,
  smooth,
  text,
} from '@/core/vector/kit';
import { FACES, type FaceId, type MascotDoc, type MascotLook } from './model';
import { FACE_LABEL, withEnding } from './strings';

export const ROUND_FONT = 'Huninn';
const ROUND = `"${ROUND_FONT}", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;
export const SIZE = { width: 960, height: 1040 };

/** 每種身體的頭、胸口、尾巴與翅膀的位置（中心 x＝0，地面 y＝400） */
interface Frame {
  y: number;
  rx: number;
  ry: number;
  chest: number;
  tail: readonly [number, number];
  wing: readonly [number, number];
}
const FRAME: Record<MascotLook['body'], Frame> = {
  sit: { y: -70, rx: 204, ry: 172, chest: 120, tail: [96, 330], wing: [92, 150] },
  bean: { y: -90, rx: 200, ry: 168, chest: 96, tail: [70, 260], wing: [84, 130] },
  float: { y: -80, rx: 200, ry: 170, chest: 108, tail: [70, 230], wing: [88, 140] },
  round: { y: 110, rx: 270, ry: 246, chest: 270, tail: [220, 250], wing: [226, 90] },
};
const oval = (x: number, y: number, rx: number, ry: number): string =>
  `M${num(x - rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 1 1 ${num(x + rx)} ${num(y)}A${num(rx)} ${num(ry)} 0 1 1 ${num(x - rx)} ${num(y)}Z`;
/** 頭：下面比較寬的橢圓 */
const headPath = (f: Frame): string => {
  const { y, rx, ry } = f;
  return `M0 ${num(y - ry)}C${num(rx * 0.7)} ${num(y - ry)} ${num(rx * 1.02)} ${num(y - ry * 0.42)} ${num(rx)} ${num(y + ry * 0.16)}C${num(rx * 0.97)} ${num(y + ry * 0.78)} ${num(rx * 0.52)} ${num(y + ry)} 0 ${num(y + ry)}C${num(-rx * 0.52)} ${num(y + ry)} ${num(-rx * 0.97)} ${num(y + ry * 0.78)} ${num(-rx)} ${num(y + ry * 0.16)}C${num(-rx * 1.02)} ${num(y - ry * 0.42)} ${num(-rx * 0.7)} ${num(y - ry)} 0 ${num(y - ry)}Z`;
};
const both = (draw: (s: 1 | -1) => Shape[]): Shape[] => [...draw(-1), ...draw(1)];
const at = (x: number, y: number, rotate: number, items: Shape[], mirror = false): Shape => ({
  type: 'group',
  x,
  y,
  rotate,
  mirror,
  items,
});

export function mascot(l: MascotLook, face: FaceId): Shape[] {
  const f = FRAME[l.body];
  const dark = lightness(l.fur) < 0.4;
  const ink = dark ? mix(l.fur, '#0c0714', 0.6) : mix(l.fur, '#4a2436', 0.72);
  const W = 7;
  const shade = mix(l.fur, dark ? '#0c0714' : '#7a4a78', dark ? 0.3 : 0.16);
  const pelt = {
    fill: linear(
      0,
      f.y - f.ry,
      0,
      400,
      [0, mix(l.fur, '#ffffff', dark ? 0.06 : 0.3)],
      [0.6, l.fur],
      [1, shade],
    ),
    stroke: ink,
    width: W,
    join: 'round',
  } as const;
  const soft = { fill: l.second, stroke: ink, width: W, join: 'round' } as const;
  const gold = '#f2c14e';
  const goldInk = '#8a5a14';
  const fillOnly = (d: string, fill: string, opacity = 1): Shape => path(d, { fill, opacity });

  /* ---- 翅膀 ---- */
  const wing = (): Shape[] => {
    if (l.wings === 'none') return [];
    const one: Shape[] =
      l.wings === 'feather'
        ? [
            path(
              'M0 0C30 -90 110 -170 214 -186C226 -150 214 -132 202 -120C222 -118 226 -112 226 -104C212 -74 190 -66 176 -62C190 -58 192 -50 188 -42C160 -10 116 -8 96 -10C100 0 96 8 90 12C56 26 22 18 0 0Z',
              {
                fill: '#ffffff',
                stroke: mix(l.accent, '#4a3a70', 0.3),
                width: W,
                join: 'round',
              },
            ),
            path('M44 -30C90 -70 140 -104 202 -120M56 -14C98 -36 134 -52 176 -62', {
              stroke: mix(l.accent, '#ffffff', 0.45),
              width: 6,
              cap: 'round',
            }),
          ]
        : l.wings === 'bat'
          ? [
              path(
                'M0 0C30 -100 110 -170 226 -178C210 -146 220 -122 250 -100C206 -98 190 -74 192 -40C156 -58 128 -48 114 -14C82 -30 40 -24 0 0Z',
                {
                  fill: mix(l.accent, '#160820', 0.35),
                  stroke: '#160820',
                  width: W,
                  join: 'round',
                },
              ),
              path('M10 -10C60 -90 130 -150 218 -172M30 -26C90 -64 160 -90 240 -100', {
                stroke: mix(l.accent, '#ffffff', 0.35),
                width: 5,
                cap: 'round',
              }),
            ]
          : [
              path('M0 0C20 -110 110 -210 206 -200C246 -190 226 -110 176 -66C130 -26 60 -8 0 0Z', {
                fill: mix(l.accent, '#ffffff', 0.72),
                stroke: mix(l.accent, '#ffffff', 0.1),
                width: W,
                opacity: 0.88,
              }),
              path('M0 4C70 0 170 18 184 74C190 120 120 130 78 96C44 70 18 36 0 4Z', {
                fill: mix(l.accent, '#ffffff', 0.82),
                stroke: mix(l.accent, '#ffffff', 0.1),
                width: W,
                opacity: 0.88,
              }),
              path('M16 -16C70 -90 130 -150 196 -176M18 10C70 26 120 52 158 84', {
                stroke: '#ffffff',
                width: 5,
                cap: 'round',
              }),
            ];
    return both((s) => [at(s * f.wing[0], f.wing[1], 0, one, s < 0)]);
  };
  /* ---- 尾巴（往右邊翹起來） ---- */
  const tail = (): Shape[] => {
    const [x, y] = f.tail;
    switch (l.tail) {
      case 'none':
        return [];
      case 'cat':
        return [
          path(`M${x} ${y}C${x + 130} ${y + 30} ${x + 190} ${y - 60} ${x + 150} ${y - 150}`, {
            stroke: ink,
            width: 52,
            cap: 'round',
          }),
          path(`M${x} ${y}C${x + 130} ${y + 30} ${x + 190} ${y - 60} ${x + 150} ${y - 150}`, {
            stroke: l.fur,
            width: 38,
            cap: 'round',
          }),
          path(
            `M${x + 164} ${y - 104}C${x + 162} ${y - 122} ${x + 156} ${y - 138} ${x + 150} ${y - 150}`,
            {
              stroke: l.second,
              width: 38,
              cap: 'round',
            },
          ),
        ];
      case 'fox':
        return [
          at(x, y, 0, [
            path(
              'M-20 10C70 50 190 20 224 -80C250 -160 214 -240 160 -284C166 -236 140 -206 104 -180C50 -140 10 -80 -20 10Z',
              pelt,
            ),
            path(
              'M224 -80C250 -160 214 -240 160 -284C166 -236 140 -206 104 -180C122 -176 128 -164 124 -150C146 -152 156 -138 152 -120C172 -120 180 -104 176 -88C196 -92 214 -88 224 -80Z',
              soft,
            ),
          ]),
        ];
      case 'puff':
        return [
          path(
            smooth(
              Array.from({ length: 18 }, (_, i) => {
                const a = (Math.PI * 2 * i) / 18;
                const r = i % 2 ? 62 : 78;
                return [x + 66 + Math.cos(a) * r, y - 20 + Math.sin(a) * r] as const;
              }),
              true,
            ),
            { ...soft, fill: mix(l.second, '#ffffff', 0.3) },
          ),
        ];
      case 'dragon':
        return [
          at(x, y, 0, [
            path(
              'M-30 30C60 70 170 50 206 -40C222 -90 206 -140 176 -166C182 -120 160 -84 120 -70C70 -52 10 -50 -30 -20Z',
              pelt,
            ),
            path('M176 -166L142 -206L196 -196L230 -236L228 -182C216 -164 198 -158 176 -166Z', soft),
            path('M96 48L122 78L134 34ZM150 22L186 40L182 -4ZM190 -24L226 -26L208 -62Z', soft),
          ]),
        ];
      case 'ribbon':
        return [
          at(x, y, 0, [
            path(
              'M-10 0C70 -10 90 70 160 40C220 14 190 -60 246 -100L262 -46C226 -20 246 50 190 86C110 130 70 50 -10 40Z',
              {
                fill: l.accent,
                stroke: mix(l.accent, '#241030', 0.45),
                width: W,
                join: 'round',
              },
            ),
          ]),
        ];
    }
  };
  /* ---- 耳朵 ---- */
  const ear = (): Shape[] => {
    if (l.ears === 'none' || l.ears === 'lop') return [];
    const pink = mix(l.second, '#ffffff', 0.12);
    const local: Record<'cat' | 'rabbit' | 'fox' | 'bear' | 'horn' | 'leaf', Shape[]> = {
      cat: [
        path('M-78 40C-70 -40 -40 -106 -8 -138C-2 -144 8 -144 14 -138C46 -104 72 -30 78 40Z', pelt),
        fillOnly('M-42 26C-38 -26 -18 -74 2 -98C22 -72 40 -24 42 26Z', pink),
      ],
      fox: [
        path('M-84 44C-90 -50 -56 -150 -2 -206C6 -212 12 -210 16 -202C58 -140 84 -50 84 44Z', pelt),
        fillOnly('M-44 30C-46 -40 -24 -110 4 -150C30 -108 46 -40 44 30Z', pink),
        path(
          'M-46 -138C-34 -164 -20 -188 -2 -206C6 -212 12 -210 16 -202C30 -182 42 -160 52 -138C34 -146 26 -128 6 -142C-10 -126 -26 -146 -46 -138Z',
          {
            ...soft,
            fill: mix(l.second, ink, dark ? 0.1 : 0.35),
          },
        ),
      ],
      rabbit: [
        path(
          'M-46 40C-74 -80 -70 -220 -18 -262C-6 -270 8 -270 20 -262C70 -220 74 -80 46 40Z',
          pelt,
        ),
        fillOnly('M-20 20C-40 -80 -36 -180 0 -224C36 -180 40 -80 20 20Z', pink),
      ],
      bear: [circle(0, -26, 72, pelt), circle(0, -18, 42, { fill: pink })],
      horn: [
        path('M-40 30C-44 -40 -20 -110 50 -150C34 -100 44 -50 40 30Z', {
          fill: linear(0, -150, 0, 30, [0, '#fff6d8'], [1, gold]),
          stroke: goldInk,
          width: W,
          join: 'round',
        }),
        path('M-36 -30C-14 -20 12 -20 38 -32M-22 -72C-6 -62 12 -62 32 -74', {
          stroke: goldInk,
          width: 5,
          cap: 'round',
          opacity: 0.6,
        }),
      ],
      leaf: [
        path('M0 40C-90 -10 -84 -130 10 -196C84 -120 84 -10 0 40Z', soft),
        path('M0 30C4 -40 6 -100 10 -160M2 -30L-38 -66M4 -60L42 -96M2 -6L38 -36', {
          stroke: mix(l.second, ink, 0.45),
          width: 6,
          cap: 'round',
        }),
      ],
    };
    const tilt = l.ears === 'rabbit' ? 12 : l.ears === 'bear' ? 0 : 22;
    const k = l.body === 'round' ? 0.68 : 0.62;
    return both((s) => [
      at(s * f.rx * k, f.y - f.ry * 0.7, s * tilt, local[l.ears as keyof typeof local], s < 0),
    ]);
  };
  const lop = (): Shape[] =>
    l.ears !== 'lop'
      ? []
      : both((s) => [
          at(
            s * f.rx * 0.7,
            f.y - f.ry * 0.66,
            0,
            [
              path(
                'M-46 6C-20 -46 60 -40 104 20C150 84 150 190 104 216C60 234 22 180 20 110C18 70 -10 40 -46 6Z',
                pelt,
              ),
              fillOnly(
                'M34 24C74 50 108 110 96 168C78 190 52 150 50 108C48 74 42 48 34 24Z',
                mix(l.second, '#ffffff', 0.1),
              ),
            ],
            s < 0,
          ),
        ]);
  /* ---- 身體 ---- */
  const trunk =
    l.body === 'sit'
      ? 'M-96 60C-150 150 -172 260 -150 340C-140 384 -70 396 0 396C70 396 140 384 150 340C172 260 150 150 96 60Z'
      : l.body === 'bean'
        ? 'M-92 40C-118 120 -124 220 -104 296C-90 330 90 330 104 296C124 220 118 120 92 40Z'
        : 'M-94 50C-124 140 -134 230 -112 300C-96 350 -80 392 -44 380C-22 372 -14 340 0 344C22 350 16 400 54 396C96 390 112 340 118 290C130 220 120 130 94 50Z';
  const paw = (x: number, y: number, rx: number, ry: number): Shape[] => [
    path(oval(x, y, rx, ry), l.pattern === 'socks' ? soft : pelt),
    path(
      `M${num(x - rx * 0.3)} ${num(y + ry * 0.25)}v${num(ry * 0.55)}M${num(x + rx * 0.3)} ${num(y + ry * 0.25)}v${num(ry * 0.55)}`,
      { stroke: ink, width: 5, cap: 'round' },
    ),
  ];
  const body = (): Shape[] => {
    if (l.body === 'round') return both((s) => paw(s * 100, 366, 62, 40));
    const belly = `M0 ${f.chest - 40}C70 ${f.chest - 30} 92 ${f.chest + 90} 84 ${f.chest + 170}C76 ${f.chest + 230} -76 ${f.chest + 230} -84 ${f.chest + 170}C-92 ${f.chest + 90} -70 ${f.chest - 30} 0 ${f.chest - 40}Z`;
    const inside: Shape[] = [
      ...(l.pattern === 'belly' || l.pattern === 'mask'
        ? [fillOnly(belly, mix(l.second, '#ffffff', 0.35))]
        : []),
      ...(l.pattern === 'stripes'
        ? [
            path(
              'M-170 170C-130 176 -110 190 -96 206M-176 240C-134 242 -112 254 -98 268M170 170C130 176 110 190 96 206M176 240C134 242 112 254 98 268',
              {
                stroke: l.second,
                width: 24,
                cap: 'round',
              },
            ),
          ]
        : []),
      ...(l.pattern === 'spots'
        ? [
            fillOnly(oval(86, 190, 40, 32), l.second),
            fillOnly(oval(-98, 270, 48, 38), l.second),
            fillOnly(oval(58, 320, 26, 20), l.second),
          ]
        : []),
    ];
    return [
      ...(l.body === 'bean' ? both((s) => paw(s * 56, 352, 54, 42)) : []),
      path(trunk, pelt),
      { type: 'group', clip: trunk, items: inside },
      ...(l.body === 'sit'
        ? [...both((s) => paw(s * 118, 372, 62, 34)), ...both((s) => paw(s * 40, 358, 38, 46))]
        : l.body === 'bean'
          ? [
              at(-104, 130, 28, [path(oval(0, 44, 34, 60), l.pattern === 'socks' ? soft : pelt)]),
              at(108, 110, -138, [path(oval(0, 48, 34, 62), l.pattern === 'socks' ? soft : pelt)]),
            ]
          : both((s) => [
              at(s * 104, 150, s * -34, [
                path(oval(0, 34, 32, 50), l.pattern === 'socks' ? soft : pelt),
              ]),
            ])),
    ];
  };
  /* ---- 頭上的花紋 ---- */
  const head = headPath(f);
  const { y, rx, ry } = f;
  const markings: Shape[] =
    l.pattern === 'mask'
      ? [
          fillOnly(
            `M0 ${num(y - ry * 0.34)}C${num(rx * 0.2)} ${num(y - ry * 0.7)} ${num(rx * 0.86)} ${num(y - ry * 0.5)} ${num(rx * 0.86)} ${num(y + ry * 0.14)}C${num(rx * 0.8)} ${num(y + ry * 0.8)} ${num(rx * 0.3)} ${num(y + ry * 1.2)} 0 ${num(y + ry * 1.2)}C${num(-rx * 0.3)} ${num(y + ry * 1.2)} ${num(-rx * 0.8)} ${num(y + ry * 0.8)} ${num(-rx * 0.86)} ${num(y + ry * 0.14)}C${num(-rx * 0.86)} ${num(y - ry * 0.5)} ${num(-rx * 0.2)} ${num(y - ry * 0.7)} 0 ${num(y - ry * 0.34)}Z`,
            mix(l.second, '#ffffff', 0.35),
          ),
        ]
      : l.pattern === 'stripes'
        ? [
            path(
              `M0 ${num(y - ry - 10)}V${num(y - ry * 0.58)}M${num(-rx * 0.26)} ${num(y - ry - 10)}V${num(y - ry * 0.66)}M${num(rx * 0.26)} ${num(y - ry - 10)}V${num(y - ry * 0.66)}M${num(-rx - 10)} ${num(y + ry * 0.2)}H${num(-rx * 0.76)}M${num(rx + 10)} ${num(y + ry * 0.2)}H${num(rx * 0.76)}M${num(-rx - 10)} ${num(y + ry * 0.46)}H${num(-rx * 0.74)}M${num(rx + 10)} ${num(y + ry * 0.46)}H${num(rx * 0.74)}`,
              { stroke: l.second, width: 22, cap: 'round' },
            ),
          ]
        : l.pattern === 'spots'
          ? [
              fillOnly(oval(rx * 0.5, y + ry * 0.02, rx * 0.36, ry * 0.42), l.second),
              fillOnly(oval(-rx * 0.62, y - ry * 0.7, rx * 0.34, ry * 0.3), l.second),
            ]
          : l.pattern === 'belly' && l.body === 'round'
            ? [
                fillOnly(
                  oval(0, y + ry * 0.72, rx * 0.66, ry * 0.5),
                  mix(l.second, '#ffffff', 0.35),
                ),
              ]
            : l.pattern === 'socks'
              ? [
                  fillOnly(
                    oval(0, y + ry * 0.62, rx * 0.32, ry * 0.34),
                    mix(l.second, '#ffffff', 0.45),
                  ),
                ]
              : [];
  /* ---- 臉 ---- */
  const ex = rx * 0.44;
  const ey = y + ry * 0.14;
  const eye = (s: 1 | -1): Shape[] => {
    const x = s * ex;
    const [w, h] = l.eyes === 'button' ? [21, 24] : [34, 42];
    const curve = (up: number): Shape =>
      path(
        `M${num(x - 34)} ${num(ey + up * 6)}Q${num(x)} ${num(ey - up * 34)} ${num(x + 34)} ${num(ey + up * 6)}`,
        {
          stroke: dark ? '#fff4e0' : ink,
          width: 10,
          cap: 'round',
        },
      );
    if (face === 'joy') return [curve(1)];
    if (face === 'wink' && s > 0) return [curve(1)];
    const big = face === 'shock' ? 1.18 : 1;
    const lid = face === 'smug' ? 0.42 : face === 'sad' ? 0.18 : 0;
    const clip = `M${num(x - 60)} ${num(ey - h * big + h * 2 * big * lid)}H${num(x + 60)}V${num(ey + 90)}H${num(x - 60)}Z`;
    const rim = dark ? '#fff4e0' : ink;
    const deep = mix(l.iris, '#14060f', 0.6);
    const dead = face === 'blank';
    const ball: Shape[] =
      l.eyes === 'button'
        ? [circle(x, ey, w * big, { fill: dark ? '#fff4e0' : '#2c1826' })]
        : [
            path(oval(x, ey, w * big, h * big), {
              fill: dead
                ? mix(l.iris, '#2a1622', 0.35)
                : linear(
                    0,
                    ey - h,
                    0,
                    ey + h,
                    [0, deep],
                    [0.55, l.iris],
                    [1, mix(l.iris, '#ffffff', 0.45)],
                  ),
              stroke: rim,
              width: 6,
            }),
            ...(l.eyes === 'slit'
              ? [path(oval(x, ey, (face === 'shock' ? 4 : 8) * big, h * 0.82), { fill: '#12060e' })]
              : dead
                ? [path(oval(x, ey, 9, 11), { fill: '#12060e' })]
                : [path(oval(x, ey - 2, w * 0.46, h * 0.5), { fill: deep })]),
          ];
    const light: Shape[] = dead
      ? []
      : l.eyes === 'button'
        ? [circle(x - 6, ey - 8, 7, { fill: dark ? l.fur : '#ffffff' })]
        : l.eyes === 'sparkle'
          ? [
              twinkle(x - 8, ey - 12, 22, '#ffffff'),
              circle(x + 13, ey + 17, 7, { fill: '#ffffff', opacity: 0.9 }),
              charm('star', x + 10, ey - 24, 12, { fill: '#ffffff' }),
            ]
          : [
              circle(x - 11, ey - 16, 11, { fill: '#ffffff' }),
              circle(x + 12, ey + 15, 6, { fill: '#ffffff', opacity: 0.85 }),
            ];
    return [
      { type: 'group', clip, items: [...ball, ...light] },
      ...(lid
        ? [
            path(`M${num(x - w * 0.98)} ${num(ey - h * big + h * 2 * lid)}H${num(x + w * 0.98)}`, {
              stroke: rim,
              width: 10,
              cap: 'round',
            }),
          ]
        : []),
      ...(face === 'angry'
        ? [
            path(`M${num(x - s * 40)} ${num(ey - h + 4)}L${num(x + s * 34)} ${num(ey - h - 24)}`, {
              stroke: rim,
              width: 12,
              cap: 'round',
            }),
          ]
        : face === 'sad'
          ? [
              path(
                `M${num(x - s * 30)} ${num(ey - h - 26)}L${num(x + s * 32)} ${num(ey - h - 8)}`,
                {
                  stroke: rim,
                  width: 9,
                  cap: 'round',
                },
              ),
            ]
          : []),
    ];
  };
  const my = ey + ry * 0.36;
  const rim = dark ? '#fff4e0' : ink;
  const lineOf = (d: string): Shape =>
    path(d, { stroke: rim, width: 8, cap: 'round', join: 'round' });
  const mouth: Shape[] = (() => {
    switch (face) {
      case 'joy':
        return [
          path(
            `M-34 ${my}Q0 ${my + 14} 34 ${my}Q30 ${my + 56} 0 ${my + 58}Q-30 ${my + 56} -34 ${my}Z`,
            {
              fill: '#a8324a',
              stroke: rim,
              width: 7,
              join: 'round',
            },
          ),
          fillOnly(
            `M-20 ${my + 44}Q0 ${my + 24} 20 ${my + 44}Q10 ${my + 55} 0 ${my + 55}Q-10 ${my + 55} -20 ${my + 44}Z`,
            '#ff9fae',
          ),
        ];
      case 'angry':
        return [lineOf(`M-24 ${my + 22}Q0 ${my - 6} 24 ${my + 22}`)];
      case 'sad':
        return [
          lineOf(`M-20 ${my + 20}Q0 ${my + 2} 20 ${my + 20}`),
          path(
            `M${num(ex + 22)} ${num(ey + 34)}C${num(ex + 40)} ${num(ey + 62)} ${num(ex + 40)} ${num(ey + 82)} ${num(ex + 22)} ${num(ey + 82)}C${num(ex + 4)} ${num(ey + 82)} ${num(ex + 4)} ${num(ey + 62)} ${num(ex + 22)} ${num(ey + 34)}Z`,
            {
              fill: '#a9dcff',
              stroke: '#5a9fd0',
              width: 4,
            },
          ),
        ];
      case 'shock':
        return [path(oval(0, my + 18, 17, 23), { fill: '#a8324a', stroke: rim, width: 7 })];
      case 'smug':
        return [lineOf(`M-26 ${my + 4}Q-10 ${my + 20} 6 ${my + 12}Q22 ${my + 6} 34 ${my - 10}`)];
      case 'plain':
        return [lineOf(`M-15 ${my + 8}H15`)];
      default:
        return [lineOf(`M-30 ${my}Q-15 ${my + 20} 0 ${my + 2}Q15 ${my + 20} 30 ${my}`)];
    }
  })();
  const blush =
    face === 'blank' || face === 'angry' ? 0 : face === 'joy' || face === 'wink' ? 0.75 : 0.5;
  /* ---- 飾品 ---- */
  const cloth = {
    fill: l.accent,
    stroke: mix(l.accent, '#241030', 0.45),
    width: W,
    join: 'round',
  } as const;
  const neck = l.body === 'round' ? 330 : y + ry * 0.96;
  const half = l.body === 'round' ? 150 : 112;
  const band = (h: number): Shape =>
    path(
      `M${-half} ${num(neck - h * 0.7)}Q0 ${num(neck + h * 0.9)} ${half} ${num(neck - h * 0.7)}L${half + 6} ${num(neck + h * 0.2)}Q0 ${num(neck + h * 2)} ${-half - 6} ${num(neck + h * 0.2)}Z`,
      cloth,
    );
  const wearBack: Shape[] =
    l.wear === 'cape' && l.body !== 'round'
      ? [
          path(
            `M${-half + 10} ${num(neck - 20)}C-190 200 -230 300 -236 372C-190 352 -150 392 -100 370C-50 396 50 396 100 370C150 392 190 352 236 372C230 300 190 200 ${half - 10} ${num(neck - 20)}Z`,
            cloth,
          ),
        ]
      : [];
  const wearFront: Shape[] = (() => {
    switch (l.wear) {
      case 'none':
        return [];
      case 'ribbon':
        return [bow(0, neck + 14, 170, l.accent, { tails: 46 })];
      case 'bell':
        return [
          band(18),
          circle(0, neck + 42, 34, { fill: gold, stroke: goldInk, width: W }),
          path(`M-30 ${num(neck + 40)}H30M0 ${num(neck + 50)}V${num(neck + 72)}`, {
            stroke: goldInk,
            width: 6,
            cap: 'round',
          }),
          circle(0, neck + 50, 7, { fill: goldInk }),
        ];
      case 'scarf':
        return [
          path(
            `M44 ${num(neck + 10)}L104 ${num(neck + 150)}L52 ${num(neck + 162)}L10 ${num(neck + 30)}Z`,
            cloth,
          ),
          path(
            `M58 ${num(neck + 162)}L56 ${num(neck + 178)}M76 ${num(neck + 158)}L76 ${num(neck + 174)}M94 ${num(neck + 154)}L97 ${num(neck + 170)}`,
            {
              stroke: cloth.stroke,
              width: 6,
              cap: 'round',
            },
          ),
          band(34),
        ];
      case 'cape':
        return [
          band(14),
          charm(l.charm, 0, neck + 24, 54, { fill: gold, stroke: goldInk, width: 9 }),
        ];
    }
  })();
  const hatY = y - ry;
  const hat: Shape[] = (() => {
    switch (l.hat) {
      case 'none':
        return [];
      case 'crown':
        return [
          at(0, hatY + 16, 0, [
            path('M-62 0L-78 -84L-34 -48L0 -106L34 -48L78 -84L62 0Q0 20 -62 0Z', {
              fill: linear(0, -100, 0, 10, [0, '#fff0b0'], [1, gold]),
              stroke: goldInk,
              width: W,
              join: 'round',
            }),
            circle(0, -28, 13, { fill: l.accent, stroke: goldInk, width: 4 }),
          ]),
        ];
      case 'witch':
        return [
          at(-10, hatY + 34, -6, [
            path(
              'M-96 -4C-60 -60 -46 -150 10 -224C44 -232 84 -196 96 -170C66 -182 54 -172 52 -156C60 -100 76 -46 104 -4Z',
              cloth,
            ),
            path('M-196 6C-120 -42 130 -42 206 6C150 44 -140 44 -196 6Z', cloth),
            path('M-92 -12Q4 -52 100 -12L92 -44Q4 -80 -76 -42Z', {
              fill: gold,
              stroke: goldInk,
              width: 5,
              join: 'round',
            }),
            charm(l.charm, 4, -40, 44, { fill: '#ffffff', stroke: goldInk, width: 9 }),
          ]),
        ];
      case 'flower':
        return [
          charm(
            'flower',
            -rx * 0.56,
            y - ry * 0.74,
            104,
            { fill: l.accent, stroke: mix(l.accent, '#241030', 0.4), width: 7 },
            -14,
          ),
          circle(-rx * 0.56, y - ry * 0.74, 13, { fill: gold }),
        ];
      case 'halo':
        return [
          path(oval(0, hatY - 66, 112, 28), { stroke: goldInk, width: 26 }),
          path(oval(0, hatY - 66, 112, 28), { stroke: '#ffe27a', width: 15 }),
        ];
      case 'bow':
        return [bow(rx * 0.44, y - ry * 0.86, 150, l.accent, { tails: 30, rotate: 18 })];
    }
  })();
  const mark: Shape[] =
    /* 尖帽上已經有象徵；圓滾滾的胸口就是臉，放在額頭 */
    l.mark === 'none' || (l.hat === 'witch' && (l.mark === 'forehead' || l.body === 'round'))
      ? []
      : l.mark === 'forehead' || l.body === 'round'
        ? [charm(l.charm, 0, y - ry * 0.5, 62, { fill: l.accent, stroke: '#ffffff', width: 9 })]
        : [
            charm(l.charm, 0, f.chest + 108, 78, {
              fill: l.accent,
              stroke: '#ffffff',
              width: 9,
            }),
          ];
  const all: Shape[] = [
    ...wing(),
    ...tail(),
    ...wearBack,
    ...ear(),
    ...body(),
    path(head, pelt),
    { type: 'group', clip: head, items: markings },
    path(head, { stroke: ink, width: W }),
    ...lop(),
    circle(-rx * 0.68, ey + ry * 0.3, 30, { fill: '#ff9aa8', opacity: blush }),
    circle(rx * 0.68, ey + ry * 0.3, 30, { fill: '#ff9aa8', opacity: blush }),
    ...eye(-1),
    ...eye(1),
    fillOnly(
      `M-10 ${num(my - 16)}Q0 ${num(my - 22)} 10 ${num(my - 16)}Q6 ${num(my - 4)} 0 ${num(my - 3)}Q-6 ${num(my - 4)} -10 ${num(my - 16)}Z`,
      rim,
    ),
    ...mouth,
    ...wearFront,
    ...mark,
    ...hat,
  ];
  return l.outline ? [...halo(all), ...all] : all;
}
/** 貼紙的白邊：同樣的形狀全部塗白、描粗 */
function halo(list: readonly Shape[]): Shape[] {
  return list.flatMap((s): Shape[] => {
    if (s.type === 'group') return [{ ...s, items: halo(s.items) }];
    if (s.type !== 'path' && s.type !== 'circle') return [];
    const w = (s.stroke ? (s.width ?? 1) : 0) + 40;
    return [
      {
        ...s,
        ...(s.fill ? { fill: '#ffffff' } : {}),
        stroke: '#ffffff',
        width: w,
        opacity: 1,
        join: 'round',
        cap: 'round',
      },
    ];
  });
}

export function onePicture(d: MascotDoc, face: FaceId = d.face): Picture {
  return {
    ...SIZE,
    items: [{ type: 'group', x: SIZE.width / 2, y: 560, items: mascot(d, face) }],
  };
}
/** 九種表情排在一起；下面寫名字與台詞 */
export function sheetPicture(d: MascotDoc): Picture {
  const [cw, ch, cols] = [420, 460, 3];
  const say = d.lines.map((l) => withEnding(l, d.ending)).filter(Boolean);
  const W = cw * cols + 80;
  const top = 150;
  const foot = top + ch * 3 + 20;
  const H = foot + (say.length ? say.length * 62 + 40 : 20);
  const pale = mix(d.accent, '#ffffff', 0.86);
  const ink = mix(d.accent, '#2a1030', 0.6);
  return {
    width: W,
    height: H,
    background: pale,
    items: [
      ...Array.from({ length: 40 }, (_, i) =>
        charm(
          d.charm,
          ((i * 197) % W) + 10,
          ((i * 331) % H) + 10,
          34,
          { fill: '#ffffff', opacity: 0.7 },
          i * 37,
        ),
      ),
      text(d.name.trim() || '？？？', W / 2, 84, fitSize(d.name.trim(), 82, W - 160), {
        anchor: 'middle',
        weight: 700,
        family: ROUND,
        fill: ink,
        stroke: '#ffffff',
        width: 16,
      }),
      ...FACES.flatMap((f, i): Shape[] => {
        const x = 40 + (i % cols) * cw;
        const y = top + Math.floor(i / cols) * ch;
        const now = f === d.face;
        return [
          rect(x + 10, y + 10, cw - 20, ch - 20, {
            fill: f === 'blank' ? mix(d.accent, '#160a20', 0.72) : '#ffffff',
            radius: 34,
            stroke: now ? d.accent : mix(d.accent, '#ffffff', 0.55),
            width: now ? 7 : 3,
          }),
          circle(x + cw / 2, y + 220, 170, {
            fill: radial(
              x + cw / 2,
              y + 220,
              170,
              [0, mix(d.second, '#ffffff', 0.5)],
              [1, '#ffffff'],
            ),
            opacity: f === 'blank' ? 0 : 1,
          }),
          {
            type: 'group',
            x: x + cw / 2,
            y: y + 238,
            scale: 0.43,
            items: mascot({ ...d, outline: false }, f),
          },
          text(FACE_LABEL[f], x + cw / 2, y + ch - 42, 27, {
            anchor: 'middle',
            weight: 700,
            family: ROUND,
            fill: f === 'blank' ? '#ffffff' : ink,
          }),
        ];
      }),
      ...say.flatMap((l, i): Shape[] => {
        const w = Math.min(W - 120, estimateTextWidth(l, 30) + 76);
        const y = foot + 38 + i * 62;
        const x = i % 2 ? W - 60 - w : 60;
        return [
          rect(x, y - 26, w, 52, { fill: '#ffffff', radius: 26 }),
          text(l, x + w / 2, y, fitSize(l, 30, w - 50), { anchor: 'middle', fill: ink }),
        ];
      }),
    ],
  };
}
