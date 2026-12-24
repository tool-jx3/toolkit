/** 配色：皮膚、頭髮、眼睛、每一件衣服與配件的主色（規格 3.6）。設定圖與提示詞都用。純資料。 */
import { EYE_TINTS, HAIR_TINTS, nearest, SKINS, TINTS, type Tint } from './colors';
import { GARMENT_BY_ID, SLOTS } from './figure/clothes';
import { EXTRA_BY_ID } from './figure/extras';
import type { Chara } from './model';
import { ON_SKIN, plain } from './pieces';

export interface Swatch {
  name: string;
  label: string;
  en: string;
  hex: string;
}
export function swatchesOf(c: Chara): Swatch[] {
  const list: Swatch[] = [];
  const put = (name: string, tints: readonly Tint[], hex: string) => {
    const t = nearest(tints, hex);
    list.push({ name, label: t.zh.replace(/的皮膚$/u, ''), en: t.en, hex });
  };
  put('皮膚', SKINS, c.skin);
  if (c.hair !== 'bald') put('頭髮', HAIR_TINTS, c.hairColor);
  if (c.hairTip) put('髮尾', HAIR_TINTS, c.hairTip);
  put(c.eye2 ? '右眼' : '眼睛', EYE_TINTS, c.eye);
  if (c.eye2) put('左眼', EYE_TINTS, c.eye2);
  const seen = new Set<string>();
  const add = (name: string, hex: string) => {
    if (seen.has(hex)) return;
    seen.add(hex);
    put(name, TINTS, hex);
  };
  for (const slot of SLOTS) {
    const w = c.wear[slot];
    if (w) add(plain(GARMENT_BY_ID.get(w.id)!.zh), w.c);
  }
  for (const e of c.extras) if (!ON_SKIN.has(e.id)) add(EXTRA_BY_ID.get(e.id)!.zh, e.c);
  return list.slice(0, 12);
}
