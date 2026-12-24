import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { CHARM_IDS, type CharmId } from '@/core/vector/charms';
import {
  DRESS_PICKS,
  type DressPick,
  HAIRS,
  type HairId,
  WEAPONS,
  type WeaponId,
} from '@/core/vector/heroine';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'henshin';
export const BACKDROPS = ['ribbon', 'galaxy', 'petal', 'none'] as const;
export type Backdrop = (typeof BACKDROPS)[number];
export const SIZES = ['1280x720', '960x540', '640x360', '720x1280', '800x800'] as const;
export type SizeId = (typeof SIZES)[number];
export interface HenshinDoc {
  image: AssetImageRef | null;
  hair: HairId;
  hairColor: string;
  dress: DressPick;
  weapon: WeaponId;
  main: string;
  sub: string;
  charm: CharmId;
  backdrop: Backdrop;
  /** 開頭的台詞、最後的稱號與名字；空的就不寫 */
  shout: string;
  title: string;
  name: string;
  seconds: number;
  size: SizeId;
  /** 人物的大小（%）與上下（畫面高的 %，正的往下） */
  scale: number;
  offset: number;
  ribbons: number;
  sparkle: number;
  /** 轉圈（剪影的時候） */
  spin: boolean;
  /** 整個畫面閃白 */
  flash: boolean;
  seed: number;
}
export const initialDoc = (): HenshinDoc => ({
  image: null,
  hair: 'twin',
  hairColor: '#f7b6cb',
  dress: 'auto',
  weapon: 'staff',
  main: '#f2719f',
  sub: '#8b5fd6',
  charm: 'star',
  backdrop: 'ribbon',
  shout: '星光啊，回應我的願望！',
  title: '流星的魔法少女',
  name: '史黛拉',
  seconds: 7,
  size: '1280x720',
  scale: 100,
  offset: 0,
  ribbons: 3,
  sparkle: 100,
  spin: true,
  flash: true,
  seed: 1,
});
export function normalize(raw: unknown): HenshinDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    image: asImageRef(d.image),
    hair: asOneOf(d.hair, HAIRS, f.hair),
    hairColor: asHex(d.hairColor, f.hairColor),
    dress: asOneOf(d.dress, DRESS_PICKS, f.dress),
    weapon: asOneOf(d.weapon, WEAPONS, f.weapon),
    main: asHex(d.main, f.main),
    sub: asHex(d.sub, f.sub),
    charm: asOneOf(d.charm, CHARM_IDS, f.charm),
    backdrop: asOneOf(d.backdrop, BACKDROPS, f.backdrop),
    shout: asText(d.shout, f.shout, 40),
    title: asText(d.title, f.title, 24),
    name: asText(d.name, f.name, 16),
    seconds: asInt(d.seconds, f.seconds, 4, 12),
    size: asOneOf(d.size, SIZES, f.size),
    scale: asInt(d.scale, f.scale, 40, 220),
    offset: asInt(d.offset, f.offset, -60, 60),
    ribbons: asInt(d.ribbons, f.ribbons, 0, 5),
    sparkle: asInt(d.sparkle, f.sparkle, 0, 200),
    spin: asBool(d.spin, f.spin),
    flash: asBool(d.flash, f.flash),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<HenshinDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: HenshinDoc) => [d.image?.id];
