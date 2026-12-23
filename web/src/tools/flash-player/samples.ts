/**
 * 示範用的 Flash 動畫：在瀏覽器裡現做，不收任何別人的 .swf。
 * 圖形全部是折線，swf/build.ts 寫成 SWF；選單上的縮圖用同一份資料畫成 SVG。
 */
import { createRandom } from '@/core/timeline';
import {
  buildSwf,
  type Outline,
  SWF_SOUND_RATE,
  type SwfPlace,
  type SwfScene,
  type SwfShape,
} from './swf/build';

type Rgba = SwfShape['color'];
type Point = readonly [number, number];
const TAU = Math.PI * 2;

const polar = (r: number, turns: number): Point => [
  r * Math.sin(turns * TAU),
  -r * Math.cos(turns * TAU),
];
const circle = (r: number, n = 48): Outline => Array.from({ length: n }, (_, i) => polar(r, i / n));
const ring = (r: number, w: number, n = 72): Outline[] => [circle(r, n), circle(r - w, n)];
const polygon = (r: number, n: number, turn = 0): Outline =>
  Array.from({ length: n }, (_, i) => polar(r, i / n + turn));
const box = (x: number, y: number, w: number, h: number): Outline => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
const move = (o: Outline, x: number, y: number): Outline => o.map(([a, b]) => [a + x, b + y]);
const spin = (o: Outline, turns: number): Outline => {
  const [s, c] = [Math.sin(turns * TAU), Math.cos(turns * TAU)];
  return o.map(([x, y]) => [x * c - y * s, x * s + y * c]);
};
const roundBox = (size: number, r: number): Outline => {
  const e = size / 2 - r;
  return [
    [e, -e],
    [e, e],
    [-e, e],
    [-e, -e],
  ].flatMap(([x = 0, y = 0], q) =>
    Array.from({ length: 7 }, (_, i) => {
      const [a, b] = polar(r, (q + i / 6) / 4);
      return [x + a, y + b] as const;
    }),
  );
};
const shape = (outlines: readonly Outline[], color: Rgba): SwfShape => ({ outlines, color });
const loop = (n: number, frame: (t: number) => SwfPlace[]): SwfPlace[][] =>
  Array.from({ length: n }, (_, i) => frame(i / n));
const wave = (t: number, times = 1, shift = 0) => Math.sin((t * times + shift) * TAU);

/* ---------- 召喚陣：慢慢轉的透明圖案 ---------- */

function summonScene(): SwfScene {
  const gold: Rgba = [255, 214, 120, 1];
  const pale: Rgba = [255, 244, 214, 0.9];
  const C = 240;
  const triangle = (turn: number): Outline[] => [polygon(150, 3, turn), polygon(136, 3, turn)];
  const outer = shape([...ring(222, 5), ...ring(188, 3)], gold);
  const ticks = shape(
    Array.from({ length: 48 }, (_, i) =>
      spin(box(-1.6, -212, 3.2, i % 4 ? 10 : 20), (i + 0.5) / 48),
    ),
    pale,
  );
  const star = [shape(triangle(0), gold), shape(triangle(0.5), gold)];
  const beads = shape(
    Array.from({ length: 6 }, (_, i) => move(circle(11, 20), ...polar(150, i / 6))),
    pale,
  );
  const inner = shape(ring(70, 3), gold);
  const petals = shape(
    Array.from({ length: 8 }, (_, i) =>
      spin(
        [
          [0, -62],
          [9, -40],
          [0, -16],
          [-9, -40],
        ],
        i / 8,
      ),
    ),
    pale,
  );
  const glow = shape([circle(178)], [255, 176, 64, 0.28]);
  const core = shape([circle(9, 24)], [255, 255, 255, 1]);
  const at = { x: C, y: C };
  return {
    width: 480,
    height: 480,
    fps: 24,
    background: [24, 18, 44],
    frames: loop(96, (t) => [
      { ...at, shape: glow, alpha: 0.6 + 0.4 * wave(t, 2) },
      { ...at, shape: outer },
      { ...at, shape: ticks, turn: t * 30 },
      ...star.map((s) => ({ ...at, shape: s, turn: -t * 120 })),
      { ...at, shape: beads, turn: -t * 120 },
      { ...at, shape: inner },
      { ...at, shape: petals, turn: t * 90 },
      { ...at, shape: core, scale: 1 + 0.35 * wave(t, 4) },
    ]),
  };
}

/* ---------- 警告：有聲音 ---------- */

function tone(seconds: number, at: (t: number) => number): Float32Array {
  return Float32Array.from({ length: Math.round(seconds * SWF_SOUND_RATE) }, (_, i) =>
    at(i / SWF_SOUND_RATE),
  );
}

function alarmScene(): SwfScene {
  const [W, H] = [640, 240];
  const red: Rgba = [226, 44, 48, 1];
  const dark: Rgba = [28, 10, 14, 0.88];
  const step = 40;
  const stripes = shape(
    Array.from({ length: W / step + 3 }, (_, i) => {
      const x = (i - 1) * step;
      return [
        [x, 0],
        [x + 20, 0],
        [x, 26],
        [x - 20, 26],
      ] as const;
    }),
    red,
  );
  const plate = shape([box(0, 0, W, H)], dark);
  const sign = shape([polygon(74, 3), polygon(56, 3)], red);
  const mark = shape(
    [
      [
        [-6, -26],
        [6, -26],
        [4, 6],
        [-4, 6],
      ],
      box(-5, 12, 10, 10),
    ],
    red,
  );
  const pulse = shape([box(-190, -9, 380, 18)], red);
  const beep = tone(0.5, (t) => {
    const f = t < 0.25 ? 880 : 660;
    const edge = Math.min(1, (t % 0.25) * 80, (0.25 - (t % 0.25)) * 80);
    return 0.3 * edge * Math.tanh(3 * Math.sin(t * f * TAU));
  });
  return {
    width: W,
    height: H,
    fps: 24,
    background: [10, 6, 10],
    sounds: [{ samples: beep }],
    cues: [
      { frame: 0, sound: 0 },
      { frame: 24, sound: 0 },
    ],
    frames: loop(48, (t) => {
      const beat = (t * 2) % 1;
      return [
        { shape: plate },
        { shape: stripes, x: (t * 4 * step) % step, y: 0 },
        { shape: stripes, x: -((t * 4 * step) % step) + step / 2, y: H - 26 },
        { shape: sign, x: 130, y: 134, scale: 1 + 0.12 * (1 - beat) ** 3 },
        { shape: mark, x: 130, y: 134, alpha: beat < 0.7 ? 1 : 0.25 },
        { shape: pulse, x: 420, y: 92, alpha: beat < 0.7 ? 1 : 0.35 },
        { shape: pulse, x: 400, y: 124, scale: 0.9, alpha: beat < 0.8 ? 0.75 : 0.3 },
        { shape: pulse, x: 360, y: 154, scale: 0.68, alpha: beat < 0.9 ? 0.5 : 0.25 },
      ];
    }),
  };
}

/* ---------- 擲骰子：按一下才會動，結果隨機 ---------- */

const PIPS: readonly (readonly Point[])[] = [
  [[0, 0]],
  [
    [-1, -1],
    [1, 1],
  ],
  [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
];
const ROLL_FRAMES = 24;

function diceScene(): SwfScene {
  const S = 170;
  const body = shape([roundBox(S, 28)], [250, 246, 236, 1]);
  const edge = shape([roundBox(S + 12, 33)], [58, 44, 74, 1]);
  const shade = shape([circle(80, 40).map(([x, y]) => [x, y * 0.22] as const)], [0, 0, 0, 0.35]);
  const faces = PIPS.map((pips, i) =>
    shape(
      pips.map(([x, y]) => move(circle(i ? 15 : 24, 24), x * 46, y * 46)),
      i ? [58, 44, 74, 1] : [206, 52, 60, 1],
    ),
  );
  const die = (face: number, x: number, y: number, turn: number, scale = 1): SwfPlace[] => [
    { shape: shade, x, y: 312, scale: 0.7 + 0.3 * (y / 210) },
    { shape: edge, x, y, turn, scale },
    { shape: body, x, y, turn, scale },
    { shape: faces[face] as SwfShape, x, y, turn, scale },
  ];
  const random = createRandom(20261223).next;
  const rolls = PIPS.flatMap((_, result) =>
    Array.from({ length: ROLL_FRAMES }, (_, i) => {
      const t = i / (ROLL_FRAMES - 1);
      const bounce = Math.abs(Math.cos(t * Math.PI * 2.5)) * (1 - t) ** 1.4;
      const face = t > 0.72 ? result : (result + 1 + ((i >> 1) % 5)) % 6;
      return die(face, 200, 210 - 130 * bounce, -720 * (1 - t) ** 2, 1);
    }),
  );
  const rattle = tone(0.75, (t) => {
    const hits = [0, 0.2, 0.42, 0.58, 0.68];
    const v = hits.reduce(
      (s, h, i) => (t >= h ? s + Math.exp(-(t - h) * 70) * (1 - i * 0.15) : s),
      0,
    );
    return Math.max(-1, Math.min(1, 0.7 * v * (random() * 2 - 1)));
  });
  return {
    width: 400,
    height: 360,
    fps: 24,
    background: [38, 84, 66],
    sounds: [{ samples: rattle }],
    cues: PIPS.map((_, k) => ({ frame: 1 + k * ROLL_FRAMES, sound: 0 })),
    stops: [0, ...PIPS.map((_, k) => (k + 1) * ROLL_FRAMES)],
    click: { targets: PIPS.map((_, k) => 1 + k * ROLL_FRAMES) },
    frames: [die(4, 200, 210, 0), ...rolls],
  };
}

/* ---------- 營火：每一格的形狀都不一樣 ---------- */

function fireScene(): SwfScene {
  const [cx, base] = [160, 330];
  const flame = (t: number, h: number, w: number, seed: number): Outline => {
    const n = 14;
    const side = (dir: 1 | -1) =>
      Array.from({ length: n }, (_, i): Point => {
        const k = i / n;
        const body = Math.sin(Math.PI * (0.18 + 0.82 * k) ** 0.8) ** 0.9;
        const lick =
          0.16 * wave(t, 2, seed + k * 1.3 + dir * 0.2) + 0.1 * wave(t, 3, seed * 2 - k * 2);
        const sway = w * 0.35 * k * k * wave(t, 1, seed - k * 0.6);
        return [cx + sway + dir * w * body * (1 + lick * (0.4 + k)), base - h * k];
      });
    const tip: Point = [
      cx + w * 0.35 * wave(t, 1, seed - 0.6),
      base - h * (1 + 0.07 * wave(t, 3, seed)),
    ];
    return [...side(1), tip, ...side(-1).reverse()];
  };
  const layers = [
    { h: 250, w: 86, seed: 0.1, color: [226, 74, 34, 0.9] },
    { h: 190, w: 62, seed: 0.45, color: [250, 142, 38, 0.95] },
    { h: 126, w: 40, seed: 0.8, color: [255, 214, 92, 1] },
    { h: 70, w: 22, seed: 0.3, color: [255, 248, 214, 1] },
  ] as const;
  const log = shape([box(-92, -13, 184, 26)], [92, 58, 38, 1]);
  const end = shape([circle(13, 20)], [168, 120, 82, 1]);
  const spark = shape([circle(3.4, 10)], [255, 206, 110, 1]);
  const glow = shape([circle(140)], [255, 130, 40, 0.16]);
  const random = createRandom(7).next;
  const sparks = Array.from({ length: 12 }, () => ({
    x: random() * 120 - 60,
    late: random(),
    drift: random() * 50 - 25,
  }));
  return {
    width: 320,
    height: 400,
    fps: 24,
    background: [22, 20, 34],
    frames: loop(48, (t) => [
      { shape: glow, x: cx, y: 260, scale: 1 + 0.05 * wave(t, 3) },
      ...layers.map((l) => ({ shape: shape([flame(t, l.h, l.w, l.seed)], l.color) })),
      ...[-14, 14].flatMap((turn) => [
        { shape: log, x: cx, y: 346, turn },
        { shape: end, x: cx + (turn < 0 ? 90 : -90), y: 324, turn },
      ]),
      ...sparks.map((s) => {
        const k = (t + s.late) % 1;
        return {
          shape: spark,
          x: cx + s.x * (1 - k * 0.3) + s.drift * Math.sin(k * TAU),
          y: 300 - k * 270,
          scale: 1 - k * 0.6,
          alpha: Math.min(1, k * 8) * (1 - k),
        };
      }),
    ]),
  };
}

/* ---------- 清單 ---------- */

export const SAMPLE_IDS = ['summon', 'fire', 'alarm', 'dice'] as const;
export type SampleId = (typeof SAMPLE_IDS)[number];

const SCENES: Record<SampleId, () => SwfScene> = {
  summon: summonScene,
  fire: fireScene,
  alarm: alarmScene,
  dice: diceScene,
};
/** 縮圖用第幾格 */
const THUMB_FRAME: Record<SampleId, number> = { summon: 10, fire: 8, alarm: 2, dice: 0 };

export const sampleSwf = (id: SampleId): Uint8Array<ArrayBuffer> => buildSwf(SCENES[id]());

export interface SampleThumb {
  viewBox: string;
  background: string;
  parts: { d: string; fill: string; opacity: number; transform: string }[];
}
export function sampleThumb(id: SampleId): SampleThumb {
  const s = SCENES[id]();
  const n = (v: number) => +v.toFixed(1);
  return {
    viewBox: `0 0 ${s.width} ${s.height}`,
    background: `rgb(${s.background.join(' ')})`,
    parts: (s.frames[THUMB_FRAME[id]] ?? []).map((p) => ({
      d: p.shape.outlines
        .map((o) => `M${o.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`)
        .join(''),
      fill: `rgb(${p.shape.color.slice(0, 3).join(' ')})`,
      opacity: +(p.shape.color[3] * (p.alpha ?? 1)).toFixed(3),
      transform: `translate(${n(p.x ?? 0)} ${n(p.y ?? 0)}) rotate(${n(p.turn ?? 0)}) scale(${+(p.scale ?? 1).toFixed(3)})`,
    })),
  };
}
