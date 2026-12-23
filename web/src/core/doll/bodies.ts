/** 體型（規格 3.1）：沒寫的照標準。 */
import { BODY_KEYS, type Body, STANDARD } from './skeleton';

const b = (id: string, name: string, v: Partial<Body>) => ({
  id,
  name,
  body: { ...STANDARD, ...v } as Body,
});
export const BODIES = [
  b('standard', '標準', {}),
  b('slim', '纖細', {
    height: 164,
    shoulder: 91,
    chest: 90,
    waist: 84,
    hip: 96,
    limb: 85,
    hand: 94,
  }),
  b('tall', '高挑', { height: 182, head: 93, waist: 90, leg: 107, limb: 92 }),
  b('strong', '壯碩', {
    height: 188,
    head: 95,
    shoulder: 116,
    chest: 122,
    waist: 114,
    hip: 104,
    limb: 130,
    hand: 110,
  }),
  b('round', '圓潤', { height: 168, shoulder: 104, chest: 122, waist: 158, hip: 134, limb: 128 }),
  b('small', '小個子', {
    height: 142,
    head: 122,
    shoulder: 88,
    chest: 90,
    waist: 96,
    hip: 90,
    leg: 93,
    limb: 92,
  }),
  b('dwarf', '矮人', {
    height: 132,
    head: 130,
    shoulder: 122,
    chest: 124,
    waist: 130,
    hip: 116,
    arm: 92,
    leg: 74,
    limb: 140,
    hand: 118,
  }),
  b('giant', '巨人', {
    height: 236,
    head: 84,
    shoulder: 120,
    chest: 126,
    waist: 118,
    arm: 108,
    limb: 134,
    hand: 118,
  }),
  b('chibi', 'Q 版', {
    height: 96,
    head: 215,
    shoulder: 82,
    chest: 92,
    waist: 104,
    hip: 96,
    arm: 78,
    leg: 62,
    limb: 122,
    hand: 104,
  }),
] as const;
export const bodyId = (v: Body): string | null =>
  BODIES.find((p) => BODY_KEYS.every((k) => p.body[k] === v[k]))?.id ?? null;
