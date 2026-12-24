/** 整組配色與「一個顏色算出四階」 */
import { type IconColors, RAMPS, type Ramp, type RampColors } from './ramps';

const parse = (h: string) => {
  const n = Number.parseInt(h.slice(1, 7), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
};
const hex = (c: readonly number[]) =>
  `#${c
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
export const mixHex = (a: string, b: string, k: number): string => {
  const [x, y] = [parse(a), parse(b)];
  return hex(x.map((v, i) => v + (y[i]! - v) * k));
};
const luma = (h: string) => {
  const [r, g, b] = parse(h);
  return (r * 0.299 + g * 0.587 + b * 0.114) / 255;
};
/** 亮的往暖白偏，暗的往外框的顏色偏 */
export function rampFrom(base: string, ink: string): RampColors {
  const bright = luma(base) > 0.86;
  return [
    mixHex(base, bright ? '#ffffff' : '#fff6e6', bright ? 0.85 : 0.5),
    base,
    mixHex(base, ink, bright ? 0.16 : 0.3),
    mixHex(base, ink, bright ? 0.36 : 0.58),
  ];
}

const CANDY: IconColors = {
  ink: '#43233f',
  ramps: {
    pink: ['#ffd3e2', '#ff9cc3', '#f0659c', '#c43c78'],
    red: ['#ffa3a8', '#f4546f', '#cb3059', '#8c2148'],
    orange: ['#ffd3a3', '#ff9d55', '#e2703a', '#a94a2c'],
    yellow: ['#fff4ae', '#ffd552', '#eda434', '#b87227'],
    mint: ['#c6f8e2', '#70dcb6', '#36b28f', '#207d6a'],
    green: ['#d9f2a0', '#92d25f', '#55a44c', '#2e7246'],
    blue: ['#c5edff', '#76c5fb', '#418fe0', '#2d5fae'],
    purple: ['#e6d5ff', '#b48ff5', '#8259d4', '#573a96'],
    brown: ['#eccaa2', '#c58c5e', '#96603f', '#653b32'],
    cream: ['#ffffff', '#fff6ea', '#ecd9e0', '#c8adbd'],
    gray: ['#eff3fb', '#bbc5da', '#8993b3', '#5c6183'],
    dark: ['#8c789a', '#5f4c74', '#433455', '#2e2242'],
  },
};
type Bases = readonly [ink: string, ...colors: string[]];
const from = ([ink, ...colors]: Bases): IconColors => ({
  ink,
  ramps: Object.fromEntries(RAMPS.map((r, i) => [r, rampFrom(colors[i]!, ink)])) as Record<
    Ramp,
    RampColors
  >,
});
/** 只有幾種顏色的：照原本的亮度挑最接近的一階 */
const few = (ink: string, tones: readonly string[]): IconColors => ({
  ink,
  ramps: Object.fromEntries(
    RAMPS.map((r) => [
      r,
      CANDY.ramps[r].map((c) => {
        const v = luma(c);
        const at = Math.min(tones.length - 1, Math.floor(v * tones.length * 0.999));
        return tones[at]!;
      }),
    ]),
  ) as unknown as Record<Ramp, RampColors>,
});
/** 往一個方向染色 */
const tinted = (ink: string, toward: string, k: number): IconColors => ({
  ink,
  ramps: Object.fromEntries(
    RAMPS.map((r) => [r, CANDY.ramps[r].map((c) => mixHex(c, toward, k * (1.15 - luma(c) * 0.6)))]),
  ) as unknown as Record<Ramp, RampColors>,
});

/* 順序：外框、粉紅、莓紅、橘、黃、薄荷、草綠、藍、紫、咖啡、奶白、銀灰、深紫 */
export const PALETTES: readonly (readonly [name: string, colors: IconColors])[] = [
  ['糖果', CANDY],
  [
    '粉彩',
    from([
      '#7a6280',
      '#ffc4d8',
      '#f79aa8',
      '#ffc9a0',
      '#ffe89a',
      '#b4ecd6',
      '#c6e6a6',
      '#b4dcf8',
      '#d2bdf6',
      '#d8b496',
      '#fffaf4',
      '#d2d8e6',
      '#9484a4',
    ]),
  ],
  [
    '鮮豔',
    from([
      '#241238',
      '#ff6fae',
      '#f42a4a',
      '#ff7a1a',
      '#ffd000',
      '#12d6a0',
      '#5fcc2c',
      '#22a2ff',
      '#9a4cff',
      '#a8622e',
      '#ffffff',
      '#a4b4d4',
      '#4a3470',
    ]),
  ],
  [
    '秋天',
    from([
      '#3f2420',
      '#e8a28c',
      '#b8402f',
      '#d9772f',
      '#e8b13d',
      '#93a874',
      '#7f8a3d',
      '#7d9aa6',
      '#8a6479',
      '#96603a',
      '#faeed8',
      '#b5a795',
      '#5c4038',
    ]),
  ],
  [
    '和風',
    from([
      '#2b2a3c',
      '#eaa3b0',
      '#c23b3b',
      '#d8763c',
      '#e5b648',
      '#8fbfa8',
      '#6f8f4e',
      '#4f7fae',
      '#7a5c9c',
      '#8f6248',
      '#f8f1e2',
      '#aab0b8',
      '#3d3f5c',
    ]),
  ],
  [
    '海底',
    from([
      '#0f2447',
      '#f59fb4',
      '#e8647c',
      '#f7a072',
      '#f4dc8c',
      '#66dcd0',
      '#48b89c',
      '#4aa8ec',
      '#7d8df0',
      '#8a8f9c',
      '#effaff',
      '#a6c4dc',
      '#2b4a80',
    ]),
  ],
  [
    '哥德',
    from([
      '#160f1c',
      '#a8647e',
      '#96203a',
      '#a85a36',
      '#c29a4c',
      '#5b8a7c',
      '#5c7446',
      '#54709c',
      '#6e4a94',
      '#6e4a3c',
      '#e8dcd0',
      '#8c8a9a',
      '#3c2e48',
    ]),
  ],
  [
    '霓虹夜',
    from([
      '#140a2e',
      '#ff5fc4',
      '#ff2d6f',
      '#ff8a3c',
      '#fff04a',
      '#2cf5c8',
      '#7dff5a',
      '#38c4ff',
      '#a45cff',
      '#c46a9a',
      '#eafcff',
      '#8a96e0',
      '#3a2478',
    ]),
  ],
  [
    '雪夜',
    from([
      '#24304e',
      '#e4b4cc',
      '#c86880',
      '#dca684',
      '#f0dca0',
      '#a0d8d8',
      '#88b4a4',
      '#92bce8',
      '#a8a4e0',
      '#94849a',
      '#f8fcff',
      '#c0ccde',
      '#4c5a80',
    ]),
  ],
  [
    '掌上遊戲機',
    few('#10301c', ['#10301c', '#2f6636', '#2f6636', '#7fa82c', '#a8c43c', '#d3e27a']),
  ],
  ['黑白', few('#16161a', ['#3c3c44', '#5e5e68', '#86868f', '#adadb6', '#d4d4da', '#ffffff'])],
  ['老照片', tinted('#3b2416', '#c89a62', 0.72)],
  ['藍圖', few('#12386e', ['#12386e', '#1f5296', '#3b74bc', '#6aa0dc', '#a8cdf4', '#eef7ff'])],
  ['血色', few('#1a0608', ['#33090e', '#5c0f18', '#8f1a24', '#c4343a', '#ec8a7c', '#ffe9dc'])],
];
