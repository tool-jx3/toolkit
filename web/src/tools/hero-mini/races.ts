/** 種族與體格。全部是成年人；身高、頭身比照遊戲棋子的習慣誇張一點（頭與手大）。 */
import { type Body, STANDARD } from '@/core/doll/skeleton';
import type { Form } from './body';
import type { Ears, Face, Horns } from './head';
import type { Tail } from './wear';

export const RACES = [
  'human',
  'elf',
  'dwarf',
  'halfling',
  'gnome',
  'orc',
  'goblin',
  'horned',
  'dragon',
  'cat',
  'giant',
  'bones',
] as const;
export type Race = (typeof RACES)[number];
export const BUILDS = ['slim', 'normal', 'strong', 'stout'] as const;
export type Build = (typeof BUILDS)[number];

interface Kind {
  body: Partial<Body>;
  face: Face;
  ears: Ears;
  horns: Horns;
  tail: Tail;
  hairy: boolean;
  /** 預設的膚色 */
  skin: string;
}
const kind = (body: Partial<Body>, over: Partial<Kind> = {}): Kind => ({
  body,
  face: 'human',
  ears: 'round',
  horns: 'none',
  tail: 'none',
  hairy: true,
  skin: '#e0b090',
  ...over,
});
const KINDS: Record<Race, Kind> = {
  human: kind({}),
  elf: kind({ height: 176, leg: 104, limb: 90, waist: 90 }, { ears: 'long', skin: '#ecc9ac' }),
  dwarf: kind(
    {
      height: 128,
      head: 152,
      shoulder: 122,
      chest: 124,
      waist: 130,
      hip: 116,
      arm: 92,
      leg: 72,
      limb: 142,
      hand: 134,
    },
    { skin: '#d99c78' },
  ),
  halfling: kind(
    {
      height: 112,
      head: 158,
      shoulder: 96,
      chest: 98,
      waist: 108,
      hip: 100,
      leg: 86,
      limb: 108,
      hand: 124,
    },
    { skin: '#dba680' },
  ),
  gnome: kind(
    {
      height: 106,
      head: 178,
      shoulder: 96,
      chest: 100,
      waist: 112,
      hip: 100,
      leg: 78,
      limb: 112,
      hand: 130,
    },
    { ears: 'long', skin: '#d8a98c' },
  ),
  orc: kind(
    {
      height: 192,
      head: 114,
      shoulder: 124,
      chest: 124,
      waist: 112,
      hip: 106,
      limb: 134,
      hand: 134,
    },
    { face: 'orc', ears: 'long', skin: '#7f9a5e' },
  ),
  goblin: kind(
    {
      height: 116,
      head: 172,
      shoulder: 92,
      chest: 90,
      waist: 96,
      hip: 90,
      arm: 106,
      leg: 80,
      limb: 94,
      hand: 146,
    },
    { face: 'goblin', ears: 'side', hairy: true, skin: '#8fae5a' },
  ),
  horned: kind(
    { height: 178, limb: 98 },
    { horns: 'curved', tail: 'devil', ears: 'long', skin: '#b0555a' },
  ),
  dragon: kind(
    { height: 192, head: 118, shoulder: 116, chest: 118, waist: 108, limb: 122, hand: 132 },
    {
      face: 'dragon',
      ears: 'none',
      horns: 'dragon',
      tail: 'dragon',
      hairy: false,
      skin: '#5f8f84',
    },
  ),
  cat: kind({ height: 168, limb: 94 }, { face: 'cat', ears: 'cat', tail: 'cat', skin: '#d8a565' }),
  giant: kind(
    {
      height: 246,
      head: 96,
      shoulder: 122,
      chest: 128,
      waist: 120,
      arm: 106,
      limb: 138,
      hand: 128,
    },
    { skin: '#b9b4b0' },
  ),
  bones: kind(
    { height: 172, waist: 74, chest: 92, limb: 62, hip: 84 },
    { face: 'skull', ears: 'none', hairy: false, skin: '#e6dcc4' },
  ),
};
export const raceOf = (r: Race): Kind => KINDS[r];

const BUILD: Record<Build, Partial<Record<keyof Body, number>>> = {
  slim: { shoulder: 0.94, chest: 0.93, waist: 0.88, hip: 0.95, limb: 0.88 },
  normal: {},
  strong: { shoulder: 1.1, chest: 1.12, waist: 1.04, hip: 1.02, limb: 1.18, hand: 1.04 },
  stout: { shoulder: 1.06, chest: 1.2, waist: 1.42, hip: 1.24, limb: 1.16 },
};
const FEMALE: Partial<Record<keyof Body, number>> = {
  height: 0.96,
  shoulder: 0.9,
  chest: 0.92,
  waist: 0.86,
  hip: 1.01,
  limb: 0.88,
  hand: 0.93,
};
/** 縮到 3 公分還看得清楚：頭與手放大、手腳加粗 */
const HEROIC: Partial<Body> = { head: 124, hand: 128, limb: 114, shoulder: 104, chest: 104 };

export function bodyOf(race: Race, form: Form, build: Build): Body {
  const out = { ...STANDARD, ...HEROIC, ...KINDS[race].body } as Body;
  for (const part of [BUILD[build], form === 'f' ? FEMALE : {}])
    for (const [k, v] of Object.entries(part))
      out[k as keyof Body] = Math.round(out[k as keyof Body] * (v as number));
  return out;
}
