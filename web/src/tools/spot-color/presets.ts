/** 範本：配色、分色的設定與一套裝飾的擺法（位置是畫面的比例，所以換尺寸也能套） */
import { createDocTool } from '@/core/storage';
import { createRandom, type Random } from '@/core/vector/kit';
import { type Item, type KindId, stylesOf } from './items';
import {
  BASE_TONE,
  blankDoc,
  makeItem,
  normalize,
  type SampleId,
  type SpotDoc,
  sizeOf,
  starter,
  TOOL_ID,
} from './model';
import { PALETTES } from './palettes';
import { PATTERN_IDS, type PatternId } from './patterns';
import type { ToneParams } from './tone';

/** 種類、樣子、中心 x、y（畫面寬、高的比例）、寬、高（短邊的比例）、其他 */
type Put = readonly [KindId, string, number, number, number, number, Partial<Item>?];
interface Preset {
  id: string;
  name: string;
  palette: string;
  sample: SampleId;
  pattern: PatternId;
  tone?: Partial<ToneParams>;
  items: readonly Put[];
}
const back = { layer: 'back' } as const;
export const PRESETS: readonly Preset[] = [
  {
    id: 'rain',
    name: '群青的雨',
    palette: '群青',
    sample: 'ribbon',
    pattern: 'scroll',
    items: [
      ['slab', 'petal', 0.75, 0.25, 0.7, 0.44, { ...back, turn: -8 }],
      ['brush', 'arc', 0.86, 0.72, 0.42, 0.34, { ...back, turn: 78, ink: 'soft' }],
      ['scribble', 'zig', 0.1, 0.62, 0.2, 0.26, { ...back, ink: 'soft', thick: 80 }],
      ['drips', 'round', 0.78, 0.24, 0.52, 0.62, { ink: 'auto', amount: 50, seed: 4 }],
      ['drips', 'round', 0.16, 0.3, 0.24, 0.5, { ink: 'auto', amount: 30, seed: 2 }],
      ['wire', 'pair', 0.84, 0.5, 0.2, 0.2],
      ['squares', 'torn', 0.5, 0.74, 0.96, 0.62, { ink: 'gold', amount: 40, seed: 5 }],
      ['marks', 'cross', 0.592, 0.505, 0.04, 0.04, { ink: 'main', amount: 0 }],
    ],
  },
  {
    id: 'detective',
    name: '藍圖上的偵探',
    palette: '灰藍',
    sample: 'coat',
    pattern: 'hex',
    tone: { fade: 'downRight', fadeAmount: 40, line: 70 },
    items: [
      ['net', 'grid', 0.3, 0.3, 0.8, 0.8, { ...back, ink: 'soft', amount: 80, thick: 60 }],
      ['slab', 'slant', 0.7, 0.38, 0.5, 0.92, { ...back, turn: -24 }],
      ['rings', 'gear', 0.24, 0.24, 0.42, 0.42, { ...back, ink: 'main', amount: 40 }],
      ['drips', 'dash', 0.8, 0.5, 0.36, 0.8, { ink: 'auto', amount: 50 }],
      ['wire', 'cube', 0.16, 0.66, 0.2, 0.2],
      ['text', 'vertical', 0.94, 0.7, 0.06, 0.6, { text: 'CASE FILE 07', ink: 'deep' }],
      ['marks', 'plus', 0.5, 0.5, 0.94, 1.3, { ink: 'hot', amount: 30 }],
    ],
  },
  {
    id: 'demon',
    name: '朱紅的訪客',
    palette: '朱紅',
    sample: 'fur',
    pattern: 'damask',
    tone: { dark: 40, fadeAmount: 30 },
    items: [
      ['slab', 'disc', 0.5, 0.34, 0.76, 0.76, { ...back }],
      ['shards', 'glass', 0.5, 0.42, 0.98, 0.9, { ...back, ink: 'soft', amount: 34 }],
      ['drips', 'round', 0.5, 0.2, 0.8, 0.5, { ink: 'auto', amount: 40, seed: 7 }],
      ['flora', 'spider', 0.14, 0.76, 0.34, 0.34, { ink: 'main', turn: -14 }],
      ['flora', 'spider', 0.88, 0.82, 0.3, 0.3, { ink: 'main', turn: 16, flip: true }],
      ['wire', 'octa', 0.88, 0.36, 0.18, 0.22],
      ['squares', 'diamond', 0.5, 0.6, 0.9, 1, { ink: 'gold', amount: 30, seed: 3 }],
    ],
  },
  {
    id: 'prayer',
    name: '薰衣草的祈禱',
    palette: '薰衣草',
    sample: 'nun',
    pattern: 'lace',
    tone: { fade: 'around', fadeAmount: 34, white: 46 },
    items: [
      ['slab', 'arch', 0.5, 0.36, 0.72, 0.94, { ...back, ink: 'pale' }],
      ['net', 'radial', 0.5, 0.22, 0.98, 0.98, { ...back, ink: 'soft', amount: 70, thick: 120 }],
      ['flora', 'lily', 0.17, 0.74, 0.38, 0.38, { turn: -20 }],
      ['flora', 'lily', 0.84, 0.8, 0.34, 0.34, { turn: 24, flip: true }],
      ['drips', 'bead', 0.5, 0.18, 0.9, 0.46, { ink: 'auto', amount: 34, seed: 6 }],
      ['marks', 'star', 0.5, 0.5, 0.96, 1.2, { ink: 'gold', amount: 36 }],
    ],
  },
  {
    id: 'soda',
    name: '汽水放學後',
    palette: '薄荷汽水',
    sample: 'sailor',
    pattern: 'dots',
    tone: { white: 48, stroke: 30, fadeAmount: 26, fill: 'mid' },
    items: [
      ['slab', 'blob', 0.66, 0.38, 0.8, 0.8, { ...back, seed: 3 }],
      ['screen', 'dots', 0.24, 0.24, 0.5, 0.5, { ...back, ink: 'soft' }],
      ['threads', 'wave', 0.5, 0.86, 1, 0.24, { ...back, ink: 'soft', amount: 40 }],
      ['shards', 'confetti', 0.5, 0.46, 0.96, 1.2, { ink: 'main', amount: 60 }],
      ['drips', 'round', 0.8, 0.3, 0.36, 0.56, { ink: 'auto', amount: 40 }],
      ['wire', 'ring', 0.14, 0.54, 0.2, 0.2],
      ['text', 'black', 0.32, 0.945, 0.56, 0.1, { text: 'AFTER SCHOOL', ink: 'deep' }],
    ],
  },
  {
    id: 'traveler',
    name: '橘子色的旅人',
    palette: '橘子',
    sample: 'hood',
    pattern: 'hemp',
    tone: { fade: 'downLeft', fadeAmount: 38 },
    items: [
      ['slab', 'half', 0.5, 0.42, 0.94, 0.7, { ...back, turn: -24 }],
      ['brush', 'swipe', 0.5, 0.84, 0.96, 0.2, { ...back, turn: -8, ink: 'soft' }],
      ['threads', 'fall', 0.86, 0.6, 0.3, 0.7, { ink: 'main', amount: 40 }],
      ['drips', 'bars', 0.3, 0.26, 0.5, 0.5, { ink: 'auto', amount: 50, seed: 3 }],
      ['flora', 'feather', 0.12, 0.6, 0.34, 0.34, { turn: 24 }],
      ['wire', 'tri', 0.86, 0.3, 0.17, 0.17],
      ['squares', 'slip', 0.5, 0.6, 0.96, 1, { ink: 'gold', amount: 36, seed: 8 }],
    ],
  },
  {
    id: 'veil',
    name: '戴面紗的雕像',
    palette: '黑白藍',
    sample: 'art:veiled',
    pattern: 'net',
    tone: { white: 44, dark: 40, broken: 30, grain: 45 },
    items: [
      ['slab', 'block', 0.68, 0.4, 0.46, 1, { ...back, turn: -24 }],
      ['drips', 'bars', 0.68, 0.36, 0.5, 0.9, { ink: 'auto', amount: 46, seed: 5 }],
      ['flora', 'camellia', 0.2, 0.78, 0.46, 0.46, {}],
      ['net', 'points', 0.26, 0.24, 0.46, 0.5, { ink: 'main', amount: 60 }],
      ['marks', 'cross', 0.5, 0.5, 0.94, 1.3, { ink: 'main', amount: 20 }],
      ['text', 'serifV', 0.95, 0.76, 0.05, 0.5, { text: '不要回頭看', ink: 'deep' }],
    ],
  },
  {
    id: 'glass',
    name: '玫瑰與玻璃',
    palette: '玫瑰',
    sample: 'ribbon',
    pattern: 'petals',
    tone: { fade: 'right', fadeAmount: 36, white: 46 },
    items: [
      ['slab', 'drop', 0.3, 0.3, 0.62, 0.8, { ...back, turn: 20 }],
      ['shards', 'crystal', 0.6, 0.5, 0.8, 1.2, { ink: 'main', amount: 32, thick: 130 }],
      ['flora', 'bouquet', 0.78, 0.82, 0.52, 0.52, {}],
      ['drips', 'round', 0.3, 0.28, 0.5, 0.6, { ink: 'auto', amount: 44, seed: 9 }],
      ['flora', 'butterfly', 0.84, 0.24, 0.24, 0.24, { turn: 18 }],
      ['squares', 'open', 0.5, 0.5, 0.96, 1.2, { ink: 'gold', amount: 30 }],
    ],
  },
  {
    id: 'inkgold',
    name: '墨與金',
    palette: '墨與金',
    sample: 'art:maskwoman',
    pattern: 'seigaiha',
    tone: { flat: 60, dark: 50, gild: 45, fade: 'bottom', fadeAmount: 22 },
    items: [
      ['splash', 'ink', 0.68, 0.32, 0.9, 0.9, { ...back, ink: 'main', seed: 4 }],
      ['brush', 'dry', 0.4, 0.86, 0.9, 0.22, { ...back, ink: 'soft', turn: -6 }],
      ['rings', 'ripple', 0.24, 0.24, 0.36, 0.36, { ink: 'gold', amount: 50 }],
      ['flora', 'thorn', 0.5, 0.92, 0.9, 0.9, { ink: 'main' }],
      ['splash', 'spray', 0.5, 0.5, 0.96, 1.3, { ink: 'gold', amount: 50 }],
      ['drips', 'round', 0.8, 0.26, 0.3, 0.6, { ink: 'auto', amount: 40 }],
    ],
  },
  {
    id: 'neon',
    name: '夜光',
    palette: '夜光',
    sample: 'coat',
    pattern: 'circuit',
    tone: { line: 80, lineWidth: 120, gild: 40, fadeAmount: 26 },
    items: [
      ['screen', 'slash', 0.7, 0.34, 0.6, 0.8, { ...back, ink: 'soft', amount: 60 }],
      ['slab', 'bolt', 0.26, 0.32, 0.46, 0.8, { ...back, turn: -10 }],
      ['drips', 'dash', 0.6, 0.3, 0.8, 0.7, { ink: 'auto', amount: 60 }],
      ['wire', 'hex', 0.84, 0.64, 0.2, 0.2],
      ['squares', 'pixel', 0.5, 0.6, 0.98, 1.1, { ink: 'gold', amount: 50, seed: 2 }],
      ['text', 'outline', 0.5, 0.94, 0.86, 0.12, { text: 'NO SIGNAL', ink: 'gold' }],
    ],
  },
  {
    id: 'letter',
    name: '舊信紙',
    palette: '舊信紙',
    sample: 'nun',
    pattern: 'script',
    tone: { stroke: 60, broken: 40, fade: 'around', fadeAmount: 36 },
    items: [
      ['brush', 'wash', 0.5, 0.42, 0.96, 0.9, { ...back, ink: 'soft' }],
      ['flora', 'sprig', 0.16, 0.7, 0.42, 0.42, { turn: -10 }],
      ['flora', 'feather', 0.86, 0.3, 0.42, 0.42, { turn: 20 }],
      ['scribble', 'under', 0.7, 0.92, 0.5, 0.1, { ink: 'hot' }],
      ['shards', 'paper', 0.5, 0.5, 0.96, 1.2, { ink: 'pale', amount: 20 }],
      ['drips', 'round', 0.7, 0.2, 0.5, 0.4, { ink: 'auto', amount: 30 }],
      ['rings', 'orbit', 0.16, 0.2, 0.24, 0.24, { ink: 'main' }],
    ],
  },
  {
    id: 'blood',
    name: '血月',
    palette: '血月',
    sample: 'fur',
    pattern: 'web',
    tone: { line: 80, white: 36, gild: 15 },
    items: [
      ['slab', 'disc', 0.66, 0.28, 0.66, 0.66, { ...back }],
      ['melt', 'edge', 0.5, 0.09, 1.02, 0.32, { ...back, ink: 'soft', amount: 60 }],
      ['emblem', 'raven', 0.2, 0.3, 0.26, 0.26, { ...back, ink: 'main' }],
      ['drips', 'round', 0.7, 0.3, 0.6, 0.6, { ink: 'auto', amount: 40 }],
      ['flora', 'rose', 0.14, 0.86, 0.38, 0.38, {}],
      ['flora', 'rose', 0.9, 0.9, 0.3, 0.3, { flip: true, turn: 30 }],
    ],
  },
  {
    id: 'forest',
    name: '森林的呢喃',
    palette: '森林',
    sample: 'hood',
    pattern: 'vine',
    tone: { fade: 'top', fadeAmount: 18, fill: 'all', pattern: 45 },
    items: [
      ['net', 'wave', 0.34, 0.3, 0.8, 0.8, { ...back, ink: 'soft', amount: 80 }],
      ['brush', 'cross', 0.74, 0.36, 0.7, 0.6, { ...back, ink: 'pale' }],
      ['flora', 'sprig', 0.12, 0.28, 0.4, 0.4, { ...back, turn: 30 }],
      ['flora', 'sprig', 0.88, 0.74, 0.5, 0.5, { flip: true }],
      ['flora', 'butterfly', 0.82, 0.24, 0.26, 0.26, { turn: 22 }],
      ['drips', 'round', 0.3, 0.2, 0.44, 0.42, { ink: 'auto', amount: 36 }],
      ['marks', 'dot', 0.5, 0.5, 0.94, 1.3, { ink: 'gold', amount: 46 }],
    ],
  },
  {
    id: 'dive',
    name: '珊瑚海',
    palette: '珊瑚海',
    sample: 'sailor',
    pattern: 'waves',
    tone: { fade: 'bottom', fadeAmount: 42, fill: 'dark' },
    items: [
      ['threads', 'wave', 0.5, 0.3, 1.04, 0.6, { ...back, ink: 'soft', amount: 60, turn: -12 }],
      ['slab', 'oval', 0.7, 0.36, 0.72, 0.56, { ...back, turn: -20 }],
      ['splash', 'spray', 0.4, 0.6, 0.9, 1, { ink: 'soft', amount: 80 }],
      ['drips', 'stairs', 0.84, 0.16, 0.3, 0.36, { ink: 'auto', amount: 20 }],
      ['flora', 'peony', 0.16, 0.8, 0.44, 0.44, {}],
      ['squares', 'mix', 0.6, 0.7, 0.76, 0.7, { ink: 'gold', amount: 36 }],
      ['rings', 'target', 0.88, 0.62, 0.12, 0.12, { ink: 'main', amount: 20 }],
    ],
  },
  {
    id: 'grape',
    name: '葡萄氣泡',
    palette: '葡萄氣泡',
    sample: 'art:buddha',
    pattern: 'stars',
    tone: { white: 44, gild: 50, fadeAmount: 26 },
    items: [
      ['slab', 'blob', 0.34, 0.34, 0.8, 0.7, { ...back, seed: 6 }],
      ['screen', 'check', 0.82, 0.3, 0.36, 0.5, { ...back, ink: 'soft', turn: 12 }],
      ['melt', 'pool', 0.5, 0.5, 0.94, 1.2, { ink: 'soft', amount: 50 }],
      ['marks', 'mix', 0.5, 0.5, 0.94, 1.3, { ink: 'hot', amount: 30 }],
      ['wire', 'star', 0.84, 0.68, 0.2, 0.2],
      ['drips', 'bead', 0.34, 0.22, 0.6, 0.5, { ink: 'auto', amount: 40 }],
    ],
  },
  {
    id: 'plain',
    name: '只有分色',
    palette: '群青',
    sample: 'ribbon',
    pattern: 'none',
    tone: { fade: 'none', hot: 0, broken: 0 },
    items: [],
  },
];

const place = (d: SpotDoc, [kind, style, x, y, w, h, more]: Put): Item => {
  const [W, H] = sizeOf(d);
  const s = Math.min(W, H);
  /* 比直式插圖矮的圖，直的東西跟著變短 */
  const k = Math.min(1, H / s / 1.4167) ** 0.5;
  return makeItem(kind, {
    style,
    x: x * W,
    y: y * H,
    w: w * s,
    h: h * s * (h > w * 1.1 ? k : 1),
    ...more,
  });
};
/** 套範本：尺寸、名字、使用者放的圖和位置不動；沒有放圖時換成範本的人 */
export function applyPreset(d: SpotDoc, id: string): void {
  const p = PRESETS.find((v) => v.id === id);
  if (!p) return;
  const { pattern: amount, ...tone } = { ...BASE_TONE, ...p.tone };
  Object.assign(d, tone, {
    pattern: p.pattern,
    patternAmount: amount,
    patternSize: 100,
    solo: false,
  });
  d.inks = { ...PALETTES.find(([n]) => n === p.palette)![1] };
  if (!d.image) d.sample = p.sample;
  d.items = p.items.map((i) => place(d, i));
}

const pickInks = (r: Random) => ({ ...r.pick(PALETTES)[1] });
/** 隨機擺一套：後面一兩個大色塊、一個筆刷或網點，前面垂直線、花、散落的小東西 */
export function shuffle(d: SpotDoc): void {
  d.seed = (d.seed % 99999) + 1;
  const r = createRandom(`spot-shuffle-${d.seed}`);
  d.inks = pickInks(r);
  const style = (k: KindId) => r.pick(Object.keys(stylesOf(k)));
  const puts: Put[] = [];
  const seed = () => r.int(1, 999);
  const side = r.next() < 0.5 ? 1 : -1;
  const at = (u: number) => 0.5 + side * u;
  puts.push([
    'slab',
    style('slab'),
    at(r.range(0.04, 0.24)),
    r.range(0.24, 0.42),
    r.range(0.5, 0.9),
    r.range(0.5, 0.9),
    { ...back, turn: r.int(-30, 30), seed: seed() },
  ]);
  const second = r.pick(['brush', 'screen', 'net', 'scribble', 'splash', 'threads'] as const);
  puts.push([
    second,
    style(second),
    at(-r.range(0.1, 0.32)),
    r.range(0.24, 0.8),
    r.range(0.4, 0.8),
    r.range(0.3, 0.7),
    { ...back, ink: r.pick(['soft', 'pale', 'soft'] as const), turn: r.int(-24, 24), seed: seed() },
  ]);
  puts.push([
    'drips',
    style('drips'),
    at(r.range(0, 0.28)),
    r.range(0.16, 0.36),
    r.range(0.4, 0.8),
    r.range(0.4, 0.8),
    { ink: 'auto', amount: r.int(28, 60), seed: seed() },
  ]);
  if (r.next() < 0.8)
    puts.push([
      'flora',
      style('flora'),
      at(-r.range(0.26, 0.38)),
      r.range(0.7, 0.86),
      r.range(0.3, 0.5),
      0.45,
      { turn: r.int(-24, 24), flip: r.next() < 0.5 },
    ]);
  if (r.next() < 0.45)
    puts.push([
      'flora',
      style('flora'),
      at(r.range(0.3, 0.4)),
      r.range(0.16, 0.86),
      r.range(0.2, 0.34),
      0.34,
      { turn: r.int(-30, 30), flip: r.next() < 0.5 },
    ]);
  if (r.next() < 0.7)
    puts.push([
      'wire',
      style('wire'),
      at(r.range(0.26, 0.38)),
      r.range(0.4, 0.68),
      0.2,
      0.2,
      { turn: r.int(-14, 14) },
    ]);
  const small = r.pick(['squares', 'marks', 'shards', 'squares'] as const);
  puts.push([
    small,
    style(small),
    0.5,
    r.range(0.5, 0.64),
    0.96,
    1.1,
    { ink: r.pick(['gold', 'gold', 'hot'] as const), amount: r.int(24, 56), seed: seed() },
  ]);
  d.items = puts.map((p) => place(d, p));
  d.pattern = r.pick(PATTERN_IDS.slice(1));
  d.fill = r.pick(['dark', 'dark', 'mid', 'all'] as const);
  d.gild = r.int(0, 50);
  d.fade = r.pick([
    'bottom',
    'bottom',
    'downLeft',
    'downRight',
    'left',
    'right',
    'around',
  ] as const);
  d.fadeAmount = r.int(20, 42);
  d.hot = r.int(0, 22);
  d.white = r.int(38, 50);
}

export const initialDoc = (): SpotDoc => {
  const d = blankDoc();
  applyPreset(d, 'rain');
  return d;
};
starter.make = initialDoc;
/* 放在這裡（不是 model.ts）：建立時就要用到一開始的範本 */
export const tool = createDocTool<SpotDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
