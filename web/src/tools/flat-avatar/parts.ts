/** 每一類零件有哪些（純資料；畫法在 face.ts、hair.ts、wear.ts、stickers.ts） */
export const FACES = ['round', 'slim', 'soft'] as const;
export const EARS = ['none', 'human', 'elf'] as const;
export const LASHES = ['soft', 'bold', 'cat', 'droop', 'spiky', 'sharp'] as const;
export const EYES = ['open', 'wide', 'half', 'closed', 'happy', 'squeeze', 'glare'] as const;
export const PUPILS = [
  'oval',
  'round',
  'slit',
  'heart',
  'star',
  'cross',
  'ring',
  'diamond',
  'none',
] as const;
export const BROWS = ['none', 'flat', 'soft', 'angry', 'worried', 'raised', 'short'] as const;
export const MOUTHS = [
  'none',
  'open',
  'smile',
  'laugh',
  'grin',
  'smirk',
  'flat',
  'small',
  'frown',
  'wobble',
  'cat',
  'fang',
  'tongue',
  'shout',
] as const;
export const MARKS = [
  'blush',
  'shy',
  'freckles',
  'mole',
  'tears',
  'sweat',
  'scar',
  'stitches',
  'plaster',
  'warpaint',
] as const;
export const BANGS = [
  'full',
  'blunt',
  'center',
  'swept',
  'curtain',
  'middle',
  'spiky',
  'choppy',
  'oneeye',
  'heavy',
  'slick',
  'none',
] as const;
export const SIDES = ['none', 'short', 'long', 'blunt', 'curl', 'tied', 'outward'] as const;
export const BACKS = [
  'none',
  'short',
  'bob',
  'wolf',
  'long',
  'wavy',
  'twin',
  'lowtwin',
  'pony',
  'buns',
  'braids',
  'drill',
] as const;
export const TOPS = ['none', 'ahoge', 'double', 'tuft'] as const;
export const HATS = [
  'none',
  'beanie',
  'cap',
  'beret',
  'fedora',
  'witch',
  'hood',
  'helmet',
  'bonnet',
  'tophat',
  'straw',
  'nurse',
  'crown',
  'veil',
] as const;
export const HORNS = [
  'none',
  'cat',
  'fox',
  'rabbit',
  'dog',
  'bear',
  'horns',
  'ram',
  'antlers',
  'halo',
] as const;
export const GEARS = [
  'none',
  'headphones',
  'bow',
  'sidebow',
  'clips',
  'flower',
  'headband',
  'goggles',
  'pins',
] as const;
export const FACEWEAR = [
  'none',
  'round',
  'square',
  'shades',
  'monocle',
  'patch',
  'medpatch',
  'mask',
  'blackmask',
  'blindfold',
  'fox',
] as const;
export const CLOTHES = [
  'tee',
  'turtleneck',
  'shirt',
  'suit',
  'sailor',
  'hoodie',
  'kimono',
  'armor',
  'cape',
  'ruffle',
  'coat',
  'fur',
] as const;
export const NECKS = ['none', 'choker', 'bell', 'pendant', 'pearls', 'scarf', 'ribbon'] as const;
export const HANDS = ['none', 'point', 'peace', 'fist', 'wave', 'cover', 'chin'] as const;
export const STICKERS = [
  'star',
  'heart',
  'butterfly',
  'fire',
  'sparkle',
  'flower',
  'bow',
  'drop',
  'bolt',
  'note',
  'moon',
  'skull',
  'stitch',
  'bang',
  'question',
  'anger',
  'dash',
  'bubble',
  'emblem',
  'text',
  'image',
] as const;
export const SHAPES = ['circle', 'square', 'hex', 'shield', 'none'] as const;

export type FaceId = (typeof FACES)[number];
export type EarId = (typeof EARS)[number];
export type LashId = (typeof LASHES)[number];
export type EyeId = (typeof EYES)[number];
export type PupilId = (typeof PUPILS)[number];
export type BrowId = (typeof BROWS)[number];
export type MouthId = (typeof MOUTHS)[number];
export type MarkId = (typeof MARKS)[number];
export type BangsId = (typeof BANGS)[number];
export type SideId = (typeof SIDES)[number];
export type BackId = (typeof BACKS)[number];
export type TopId = (typeof TOPS)[number];
export type HatId = (typeof HATS)[number];
export type HornId = (typeof HORNS)[number];
export type GearId = (typeof GEARS)[number];
export type FacewearId = (typeof FACEWEAR)[number];
export type ClothesId = (typeof CLOTHES)[number];
export type NeckId = (typeof NECKS)[number];
export type HandId = (typeof HANDS)[number];
export type StickerId = (typeof STICKERS)[number];
export type ShapeId = (typeof SHAPES)[number];

/** 顏色（#rrggbb） */
export const COLORS = [
  'skin',
  'hair',
  'shade',
  'streak',
  'line',
  'eyeL',
  'eyeR',
  'pupil',
  'mouth',
  'cloth',
  'cloth2',
  'gear',
  'gear2',
  'accent',
  'back',
  'ring',
  'edge',
] as const;
export type ColorId = (typeof COLORS)[number];
export type Colors = Record<ColorId, string>;

/** 一個人的長相與穿著 */
export interface Look {
  face: FaceId;
  ear: EarId;
  lash: LashId;
  /** 畫面左邊、右邊的眼睛 */
  eyeL: EyeId;
  eyeR: EyeId;
  pupil: PupilId;
  brow: BrowId;
  mouth: MouthId;
  marks: MarkId[];
  bangs: BangsId;
  side: SideId;
  backHair: BackId;
  top: TopId;
  /** 挑染 */
  streak: boolean;
  hat: HatId;
  horn: HornId;
  gear: GearId;
  wear: FacewearId;
  clothes: ClothesId;
  neck: NeckId;
}
