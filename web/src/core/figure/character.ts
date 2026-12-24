/** 一個人：零件、衣服、顏色；`sampleCharacter` 是內建的 18 個人 */
import type * as P from '@/core/flat/parts';
import type { Person, Wear } from './art';
import { fits } from './fits';
import type { Colors } from './kit';
import { HEADS, OUTFITS, SAMPLES, WARDROBES } from './presets';

export interface Character extends Person {
  name: string;
}
export const makeLook = (over: Partial<P.Look> = {}): P.Look => ({
  face: 'round',
  ear: 'none',
  lash: 'soft',
  eyeL: 'open',
  eyeR: 'open',
  pupil: 'oval',
  brow: 'soft',
  mouth: 'smile',
  marks: [],
  bangs: 'full',
  side: 'short',
  backHair: 'bob',
  top: 'none',
  streak: false,
  hat: 'none',
  horn: 'none',
  gear: 'none',
  wear: 'none',
  clothes: 'tee',
  neck: 'none',
  earring: 'none',
  behind: 'none',
  ...over,
});
export const makeWear = (over: Partial<Wear> = {}): Wear => ({
  body: 'woman',
  armL: 'relax',
  armR: 'relax',
  palmL: 'auto',
  palmR: 'auto',
  legs: 'stand',
  top: 'tee',
  tucked: false,
  outer: 'none',
  bottom: 'jeans',
  belt: 'none',
  socks: 'none',
  shoes: 'sneakers',
  gloves: 'none',
  pack: 'none',
  hairLength: 'none',
  itemL: 'none',
  itemR: 'none',
  ...over,
});
export const colorsOf = (head: string, clothes: string): Colors =>
  ({
    ...(HEADS.find((p) => p.id === head) ?? HEADS[0]!).colors,
    ...(WARDROBES.find((p) => p.id === clothes) ?? WARDROBES[0]!).colors,
    /* 頭像才用得到的三個 */
    back: '#dfe5ee',
    ring: '#dfe5ee',
    edge: '#fffbf8',
  }) as Colors;
export function sampleCharacter(index: number): Character {
  const s = SAMPLES[index] ?? SAMPLES[0]!;
  const o = OUTFITS.find((x) => x.id === s.outfit)!;
  return {
    name: s.name,
    look: makeLook(s.look),
    wear: fits(makeWear({ ...o.wear, ...s.wear })),
    colors: { ...colorsOf(s.head, s.clothes), ...s.colors },
    turn: s.turn ?? 0,
    eyeSize: 100,
  };
}
