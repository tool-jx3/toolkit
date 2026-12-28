/** 檔案剛載入時怎麼用：戴哪幾塊、脫掉內建的哪幾件。 */
import { CLOTH_SLOTS, type ClothSlot, type OwnHair, type OwnWear, plainPin } from '../avatar';
import { type Covering, covering, type Raw } from './raw';

const OFF: Record<Covering, readonly ClothSlot[]> = {
  top: ['top', 'outer', 'tie'],
  bottom: ['bottom', 'waist'],
  shoes: ['shoes'],
  socks: ['socks'],
  gloves: ['gloves'],
};
/** 可以用的塊；沒有骨架的檔案看不出是什麼，全部都算 */
export const partsFor = (raw: Raw, use: 'hair' | 'wear') =>
  raw.joints.length ? raw.parts.filter((p) => p.kind === use) : raw.parts;
export function offFor(raw: Raw, parts: readonly string[]): ClothSlot[] {
  const off = covering(raw, parts).flatMap((c) => OFF[c]);
  return CLOTH_SLOTS.filter((s) => off.includes(s));
}

export function newHair(raw: Raw, name: string): OwnHair {
  return {
    file: raw.id,
    name,
    parts: partsFor(raw, 'hair').map((p) => p.id),
    size: 100,
    up: 0,
    forward: 0,
    turn: 0,
    /* 沒有臉可以對的髮型，瀏海常常蓋住眼睛 */
    bangs: raw.head?.by === 'eyes' ? 0 : 60,
    dye: false,
    both: false,
  };
}
export function newWear(raw: Raw, name: string): OwnWear {
  const parts = partsFor(raw, 'wear').map((p) => p.id);
  return {
    file: raw.id,
    name,
    parts,
    fit: 100,
    up: 0,
    dye: '',
    off: offFor(raw, parts),
    pin: plainPin(),
  };
}
