/** 七個顏色一組的配色：深、主、中、淡、留白、金、紅 */
import type { Rgb, ToneInks } from './tone';

export const INK_KEYS = ['deep', 'main', 'soft', 'pale', 'paper', 'gold', 'hot'] as const;
export type InkKey = (typeof INK_KEYS)[number];
export type Inks = Record<InkKey, string>;
export const INK_LABEL: Record<InkKey, string> = {
  deep: '深色',
  main: '主色',
  soft: '中間色',
  pale: '淡色',
  paper: '留白',
  gold: '點綴一',
  hot: '點綴二',
};

const make = (name: string, list: string): readonly [string, Inks] => [
  name,
  Object.fromEntries(list.split(' ').map((c, i) => [INK_KEYS[i], `#${c}`])) as Inks,
];
/* 深 主 中 淡 留白 金 紅 */
export const PALETTES: readonly (readonly [name: string, inks: Inks])[] = [
  make('群青', '161a5c 2a35f5 8b98e8 e6e4f0 ffffff f5d534 f2503c'),
  make('晴空', '12355b 1c8cf0 8cc6ee e2eef4 ffffff ffd23f ff6b6b'),
  make('薰衣草', '2b1a5e 7a45e6 b7a4ea ece6f5 ffffff f7d154 ff5c8a'),
  make('朱紅', '3c0d12 e5302a f0a097 f7e6e2 ffffff f3c43a 2450d8'),
  make('玫瑰', '4a0f34 ee2f7b f3a0c0 f9e6ee ffffff f8d24b 3a4fd6'),
  make('翡翠', '0d3a34 0aa57c 8fd3bd e2f1ea ffffff f4cf3e f0603f'),
  make('薄荷汽水', '17404f 18b6c4 98dde0 e6f5f4 ffffff ffcf4a ff7fa5'),
  make('橘子', '4a1f0a f3701c f7b98a fbeee2 ffffff ffd945 2c62e0'),
  make('檸檬', '3b3410 e6b800 f1dc7e faf5dc ffffff 2f6df0 f0503c'),
  make('墨水', '0f1014 3a3d48 9a9ca8 e8e8ea ffffff e0322e e0322e'),
  make('墨與金', '14110c 4a3d28 b09d78 efe9dc fffdf8 dba520 b8322a'),
  make('黑白藍', '0b0c10 2233e6 a9acb8 ececf0 ffffff 2233e6 2233e6'),
  make('夜光', '05060f 1ee3cf 5b6cf0 1b2150 0b0e24 f6f36a ff4f9a'),
  make('午夜', '05070f 4c6bff 2f3f8f 1c2550 0e1330 f5d76e ff6b5e'),
  make('血月', '080304 d41f2d 7a1820 3a0f16 1a070b f0c35a f4ece4'),
  make('舊信紙', '2a2440 3f4fb8 9aa3cf e9dfd0 f8f1e4 d99a2b c8432f'),
  make('櫻與群青', '1c1f66 3a4bf0 f2a9c4 fbe8ef ffffff f7cf4d ff4d73'),
  make('葡萄氣泡', '2a0f4f a02be0 7fb0f5 e9e6fa ffffff fbe04a ff5fae'),
  make('珊瑚海', '123a63 ff5d52 7cc4e8 e8f2f6 ffffff ffd34d 1f6fe0'),
  make('森林', '15261a 2f7d3a a3c48c edf1e2 fffefa e3b52c d8502f'),
  make('可可', '2e1712 9c4a2c d9a988 f5e9de fffcf8 f0bd45 3f79c9'),
  make('灰藍', '1f2a3a 4d6f96 a9bccf e9edf1 ffffff e6bd4f d9685a'),
];
export const paletteOf = (c: Inks): string =>
  PALETTES.find(([, p]) => INK_KEYS.every((k) => p[k] === c[k]))?.[0] ?? 'custom';

export const rgbOf = (hex: string): Rgb => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];
export const toneInks = (c: Inks): ToneInks =>
  Object.fromEntries(INK_KEYS.map((k) => [k, rgbOf(c[k])])) as unknown as ToneInks;
/** 留白是深色的（夜光、午夜） */
export const isNight = (c: Inks): boolean => {
  const [r, g, b] = rgbOf(c.paper);
  return r * 0.299 + g * 0.587 + b * 0.114 < 110;
};
