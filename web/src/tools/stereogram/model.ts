import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { normalizeSecret, type Secret } from '@/core/vector/secret';
import { asImageRef } from '@/ui/DocImage';
import { PATTERNS, type Pattern, type StereoOptions } from './render';

export const TOOL_ID = 'stereogram';
export const SIZES = { wide: [1200, 750], square: [1000, 1000], tall: [900, 1200] } as const;
export type Size = keyof typeof SIZES;
export interface StereoDoc {
  secret: Secret;
  image: AssetImageRef | null;
  size: Size;
  /** 橫的重複幾次 */
  repeat: number;
  /** 浮起來多少（%） */
  strength: number;
  /** 邊緣是斜坡（%；0＝垂直的一塊） */
  bevel: number;
  cross: boolean;
  pattern: Pattern;
  colors: string[];
  dot: number;
  /** 對眼睛用的兩個點 */
  guide: boolean;
  caption: string;
  seed: number;
}
export const PALETTES: readonly { name: string; colors: readonly string[] }[] = [
  { name: '深海', colors: ['#0b2545', '#13707e', '#4fb0a5', '#e6d9a8'] },
  { name: '森林', colors: ['#1d2b1a', '#3f6b32', '#8fae4b', '#e9e2b8'] },
  { name: '餘燼', colors: ['#2a0f12', '#8e2a1e', '#e0762d', '#f8dc8b'] },
  { name: '紫夜', colors: ['#1a1238', '#59348c', '#b86bb0', '#f4d3dc'] },
  { name: '黑白', colors: ['#161616', '#6f6f6f', '#c4c4c4', '#ffffff'] },
];
export const initialDoc = (): StereoDoc => ({
  secret: { kind: 'text', text: '井底', emblem: 'octopus' },
  image: null,
  size: 'wide',
  repeat: 9,
  strength: 60,
  bevel: 0,
  cross: false,
  pattern: 'color',
  colors: [...PALETTES[0]!.colors],
  dot: 3,
  guide: true,
  caption: '',
  seed: 1,
});
export function normalize(raw: unknown): StereoDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const colors = asArray(d.colors).slice(0, 4);
  return {
    secret: normalizeSecret(d.secret, f.secret),
    image: asImageRef(d.image),
    size: asOneOf(d.size, Object.keys(SIZES) as Size[], f.size),
    repeat: asInt(d.repeat, f.repeat, 6, 14),
    strength: asInt(d.strength, f.strength, 10, 100),
    bevel: asInt(d.bevel, f.bevel, 0, 100),
    cross: asBool(d.cross, f.cross),
    pattern: asOneOf(d.pattern, PATTERNS, f.pattern),
    colors: f.colors.map((c, i) => asHex(colors[i], c)),
    dot: asInt(d.dot, f.dot, 1, 8),
    guide: asBool(d.guide, f.guide),
    caption: asText(d.caption, f.caption, 40),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<StereoDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: StereoDoc) => [d.image?.id];

export const optionsOf = (d: StereoDoc): StereoOptions => {
  const [width, height] = SIZES[d.size];
  return {
    width,
    height,
    period: Math.round(width / d.repeat),
    strength: d.strength / 100,
    cross: d.cross,
    pattern: d.pattern,
    colors: d.colors,
    dot: d.dot,
    seed: d.seed,
  };
};
/** 邊緣做成斜坡：沿著橫、直各糊一次（radius px） */
export function soften(a: Float32Array, w: number, h: number, radius: number): Float32Array {
  if (radius < 1) return a;
  let from = a;
  for (const [len, count, step, jump] of [
    [w, h, 1, w],
    [h, w, w, 1],
  ] as const) {
    const to = new Float32Array(a.length);
    for (let i = 0; i < count; i++) {
      const base = i * jump;
      let sum = 0;
      for (let k = -radius; k <= radius; k++)
        sum += from[base + Math.min(len - 1, Math.max(0, k)) * step]!;
      for (let k = 0; k < len; k++) {
        to[base + k * step] = sum / (radius * 2 + 1);
        sum +=
          from[base + Math.min(len - 1, k + radius + 1) * step]! -
          from[base + Math.max(0, k - radius) * step]!;
      }
    }
    from = to;
  }
  return from;
}
