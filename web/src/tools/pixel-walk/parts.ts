/** 角色的零件：有哪些可以選（名稱在 strings.ts，畫法在 art/） */

export const COLOR_KEYS = [
  'skin',
  'hair',
  'tip',
  'eye',
  'main',
  'sub',
  'accent',
  'bottom',
  'legs',
  'shoes',
  'hat',
  'back',
  'item',
] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];
export type Colors = Record<ColorKey, string>;

export const HEIGHTS = ['small', 'normal', 'tall'] as const;
export type HeightId = (typeof HEIGHTS)[number];

export const BANGS = [
  'spiky',
  'straight',
  'swept',
  'side',
  'center',
  'between',
  'strands',
  'wolf',
  'hime',
  'cover',
  'short',
  'slick',
  'curly',
  'none',
] as const;
export type BangsId = (typeof BANGS)[number];

export const BACK_HAIRS = [
  'crop',
  'short',
  'shaggy',
  'bob',
  'long',
  'straight',
  'wavy',
  'veryLong',
  'ponytail',
  'lowtail',
  'sidetail',
  'twintails',
  'lowtwins',
  'braid',
  'twinbraids',
  'bun',
  'twinbuns',
  'drills',
  'topknot',
  'mohawk',
  'afro',
  'none',
] as const;
export type BackHairId = (typeof BACK_HAIRS)[number];
export const HAIR_TIPS = ['none', 'ends', 'all'] as const;
export type HairTipId = (typeof HAIR_TIPS)[number];

export const EYES = [
  'round',
  'sharp',
  'droopy',
  'calm',
  'sleepy',
  'happy',
  'angry',
  'dot',
  'blank',
  'spiral',
] as const;
export type EyesId = (typeof EYES)[number];
export const MOUTHS = ['small', 'smile', 'open', 'cat', 'frown', 'flat', 'fang', 'none'] as const;
export type MouthId = (typeof MOUTHS)[number];
export const FACE_EXTRAS = [
  'none',
  'blush',
  'glasses',
  'roundGlasses',
  'shades',
  'monocle',
  'eyepatch',
  'mask',
  'foxMask',
  'plague',
  'bandage',
  'scar',
  'freckles',
  'beard',
  'moustache',
  'paint',
] as const;
export type FaceExtraId = (typeof FACE_EXTRAS)[number];

export const EARS = [
  'none',
  'cat',
  'fox',
  'wolf',
  'rabbit',
  'lop',
  'bear',
  'mouse',
  'elf',
  'demon',
  'ram',
  'dragon',
  'deer',
  'robot',
] as const;
export type EarsId = (typeof EARS)[number];
export const HATS = [
  'none',
  'headband',
  'ribbon',
  'flower',
  'hairpin',
  'maid',
  'tiara',
  'crown',
  'halo',
  'headphones',
  'goggles',
  'bandana',
  'beret',
  'cap',
  'fedora',
  'deerstalker',
  'topHat',
  'straw',
  'witch',
  'hood',
  'nurse',
  'officer',
  'helmet',
  'knight',
  'miko',
  'santa',
] as const;
export type HatId = (typeof HATS)[number];

export const TOPS = [
  'tee',
  'shirt',
  'sweater',
  'hoodie',
  'vest',
  'sailor',
  'blazer',
  'gakuran',
  'suit',
  'jacket',
  'trench',
  'lab',
  'dress',
  'maid',
  'idol',
  'gothic',
  'qipao',
  'kimono',
  'miko',
  'leather',
  'armor',
  'robe',
  'cassock',
  'tank',
] as const;
export type TopId = (typeof TOPS)[number];
export const BOTTOMS = [
  'pants',
  'shorts',
  'baggy',
  'pleated',
  'skirt',
  'puffy',
  'longSkirt',
  'hakama',
] as const;
export type BottomId = (typeof BOTTOMS)[number];
export const LEGS = [
  'socks',
  'knee',
  'thigh',
  'tights',
  'bare',
  'boots',
  'longBoots',
  'greaves',
  'sandals',
] as const;
export type LegsId = (typeof LEGS)[number];

export const BACKS = [
  'none',
  'cape',
  'tornCape',
  'scarf',
  'backpack',
  'satchel',
  'quiver',
  'swordBack',
  'guitar',
  'angel',
  'bat',
  'fairy',
  'dragonWings',
  'bow',
] as const;
export type BackId = (typeof BACKS)[number];
export const TAILS = [
  'none',
  'cat',
  'fox',
  'nine',
  'wolf',
  'rabbit',
  'demon',
  'dragon',
  'mouse',
] as const;
export type TailId = (typeof TAILS)[number];

export const ITEMS = [
  'none',
  'sword',
  'greatsword',
  'katana',
  'rapier',
  'dagger',
  'axe',
  'hammer',
  'spear',
  'scythe',
  'staff',
  'wand',
  'broom',
  'bow',
  'pistol',
  'rifle',
  'bat',
  'umbrella',
  'fan',
  'flag',
  'mic',
  'magnifier',
  'flashlight',
  'torch',
  'lantern',
  'fish',
] as const;
export type ItemId = (typeof ITEMS)[number];
export const OFFHANDS = [
  'none',
  'shield',
  'kite',
  'book',
  'orb',
  'lantern',
  'torch',
  'dagger',
  'pistol',
  'bag',
  'teddy',
  'bouquet',
  'potion',
  'balloon',
] as const;
export type OffhandId = (typeof OFFHANDS)[number];

export interface Look {
  height: HeightId;
  bangs: BangsId;
  hair: BackHairId;
  ahoge: boolean;
  tips: HairTipId;
  eyes: EyesId;
  mouth: MouthId;
  extra: FaceExtraId;
  ears: EarsId;
  hat: HatId;
  top: TopId;
  bottom: BottomId;
  legs: LegsId;
  back: BackId;
  tail: TailId;
  item: ItemId;
  off: OffhandId;
  colors: Colors;
}

export const ACTIONS = [
  'walk',
  'idle',
  'run',
  'jump',
  'attack',
  'cast',
  'guard',
  'hurt',
  'down',
  'wave',
  'cheer',
  'talk',
  'sit',
  'sleep',
] as const;
export type ActionId = (typeof ACTIONS)[number];
