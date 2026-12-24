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

export const TOOL_ID = 'finisher';
export const KINDS = ['beam', 'arrows', 'storm', 'burst', 'slash'] as const;
export type Kind = (typeof KINDS)[number];
export const AIMS = ['right', 'left', 'front'] as const;
export type Aim = (typeof AIMS)[number];
export const BACKDROPS = ['none', 'night', 'speed', 'bright'] as const;
export type Backdrop = (typeof BACKDROPS)[number];
export const CASTERS = ['none', 'builtin', 'image'] as const;
export type Caster = (typeof CASTERS)[number];
export const SIZES = ['1280x720', '960x540', '640x360', '800x800'] as const;
export type SizeId = (typeof SIZES)[number];
export interface FinisherDoc {
  kind: Kind;
  aim: Aim;
  backdrop: Backdrop;
  main: string;
  sub: string;
  charm: CharmId;
  /** 招式名、英文、喊的話；空的就不寫 */
  name: string;
  english: string;
  shout: string;
  caster: Caster;
  image: AssetImageRef | null;
  hair: HairId;
  hairColor: string;
  dress: DressPick;
  weapon: WeaponId;
  /** 人物大小（%） */
  scale: number;
  seconds: number;
  size: SizeId;
  /** 威力：光束的粗細、箭的數量…（%） */
  power: number;
  circles: number;
  shake: boolean;
  flash: boolean;
  seed: number;
}
export const initialDoc = (): FinisherDoc => ({
  kind: 'beam',
  aim: 'right',
  backdrop: 'night',
  main: '#f2719f',
  sub: '#8b5fd6',
  charm: 'star',
  name: '流星終曲',
  english: 'METEOR FINALE',
  shout: '把這份願望，全部交給你！',
  caster: 'builtin',
  image: null,
  hair: 'twin',
  hairColor: '#f7b6cb',
  dress: 'auto',
  weapon: 'staff',
  scale: 100,
  seconds: 5,
  size: '1280x720',
  power: 100,
  circles: 3,
  shake: true,
  flash: true,
  seed: 1,
});
export function normalize(raw: unknown): FinisherDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    kind: asOneOf(d.kind, KINDS, f.kind),
    aim: asOneOf(d.aim, AIMS, f.aim),
    backdrop: asOneOf(d.backdrop, BACKDROPS, f.backdrop),
    main: asHex(d.main, f.main),
    sub: asHex(d.sub, f.sub),
    charm: asOneOf(d.charm, CHARM_IDS, f.charm),
    name: asText(d.name, f.name, 16),
    english: asText(d.english, f.english, 32),
    shout: asText(d.shout, f.shout, 40),
    caster: asOneOf(d.caster, CASTERS, f.caster),
    image: asImageRef(d.image),
    hair: asOneOf(d.hair, HAIRS, f.hair),
    hairColor: asHex(d.hairColor, f.hairColor),
    dress: asOneOf(d.dress, DRESS_PICKS, f.dress),
    weapon: asOneOf(d.weapon, WEAPONS, f.weapon),
    scale: asInt(d.scale, f.scale, 40, 220),
    seconds: asInt(d.seconds, f.seconds, 3, 10),
    size: asOneOf(d.size, SIZES, f.size),
    power: asInt(d.power, f.power, 40, 200),
    circles: asInt(d.circles, f.circles, 1, 4),
    shake: asBool(d.shake, f.shake),
    flash: asBool(d.flash, f.flash),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<FinisherDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: FinisherDoc) => [d.image?.id];
