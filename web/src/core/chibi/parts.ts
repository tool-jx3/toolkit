/** 零件的清單與型別。加新的零件：這裡加 id、strings.ts 加名字、同名的檔畫圖。規格：docs/refactor/specs/chibi-sticker.md */

/* ---------- 角色（整組貼圖共用） ---------- */
export const FACES = ['round', 'mochi', 'slim', 'boxy', 'chin'] as const;
export const EARS = ['none', 'human', 'elf', 'fin'] as const;
export const SHAPES = ['round', 'tall', 'wide', 'droop', 'cat', 'lid', 'bean', 'square'] as const;
export const IRISES = [
  'duo',
  'plain',
  'layers',
  'shiny',
  'pupil',
  'slit',
  'ring',
  'star',
  'heart',
  'flower',
  'cross',
  'button',
] as const;
export const LASHES = ['none', 'crease', 'wing', 'three', 'under', 'bold'] as const;
export const DETAILS = [
  'mole',
  'freckles',
  'plaster',
  'scar',
  'stitch',
  'whiskers',
  'paintheart',
  'paintstar',
  'painttri',
  'barcode',
  'nose',
  'beard',
] as const;

export const BANGS = [
  'center',
  'full',
  'blunt',
  'sweep',
  'sweep2',
  'part',
  'seven',
  'short',
  'spiky',
  'fluffy',
  'long',
  'oneeye',
  'curly',
  'crop',
  'back',
  'messy',
  'cross',
  'none',
] as const;
export const SIDES = [
  'none',
  'short',
  'long',
  'curl',
  'wave',
  'tied',
  'braid',
  'hime',
  'puff',
  'drill',
  'spike',
] as const;
export const BACKS = [
  'none',
  'short',
  'bob',
  'flip',
  'wolf',
  'fluffy',
  'long',
  'verylong',
  'wavy',
  'twin',
  'lowtwin',
  'pony',
  'sidepony',
  'bun',
  'buns',
  'braids',
  'drills',
  'loops',
] as const;
export const TOPS = ['none', 'curl', 'two', 'sprout', 'heart', 'bolt', 'flame', 'wave'] as const;
export const SHINES = ['none', 'band', 'spots', 'ring'] as const;

export const HATS = [
  'none',
  'witch',
  'wizard',
  'cap',
  'beret',
  'beanie',
  'straw',
  'fedora',
  'deerstalker',
  'tophat',
  'crown',
  'nurse',
  'santa',
  'party',
  'sailor',
  'chef',
  'grad',
  'knight',
  'hood',
  'frog',
] as const;
export const HORNS = [
  'none',
  'cat',
  'fox',
  'rabbit',
  'lop',
  'dog',
  'bear',
  'mouse',
  'demon',
  'oni',
  'ram',
  'dragon',
  'antlers',
  'unicorn',
  'antenna',
  'wings',
  'halo',
] as const;
export const GEARS = [
  'none',
  'bow',
  'sidebow',
  'clips',
  'flower',
  'headband',
  'headphones',
  'goggles',
  'tiara',
  'wreath',
  'maid',
  'bandage',
  'kanzashi',
  'star',
] as const;
export const GLASSES = [
  'none',
  'round',
  'square',
  'half',
  'shades',
  'hearts',
  'monocle',
  'patch',
  'blindfold',
  'mask',
  'fox',
] as const;
export const CLOTHES = [
  'vest',
  'tee',
  'hoodie',
  'shirt',
  'suit',
  'sailor',
  'blazer',
  'knit',
  'trench',
  'kimono',
  'miko',
  'maid',
  'dress',
  'robe',
  'armor',
  'lab',
  'jersey',
  'cape',
  'overalls',
  'qipao',
  'priest',
  'bandages',
] as const;
export const NECKS = [
  'none',
  'scarf',
  'choker',
  'bell',
  'necklace',
  'tie',
  'ribbon',
  'muffler',
] as const;
export const BEHINDS = [
  'none',
  'angel',
  'devil',
  'fairy',
  'cattail',
  'foxtail',
  'dragontail',
  'sword',
  'staff',
  'backpack',
] as const;

export interface Look {
  face: (typeof FACES)[number];
  ear: (typeof EARS)[number];
  shape: (typeof SHAPES)[number];
  iris: (typeof IRISES)[number];
  lash: (typeof LASHES)[number];
  details: (typeof DETAILS)[number][];
  bangs: (typeof BANGS)[number];
  side: (typeof SIDES)[number];
  backHair: (typeof BACKS)[number];
  top: (typeof TOPS)[number];
  shine: (typeof SHINES)[number];
  hat: (typeof HATS)[number];
  horn: (typeof HORNS)[number];
  gear: (typeof GEARS)[number];
  glasses: (typeof GLASSES)[number];
  clothes: (typeof CLOTHES)[number];
  neck: (typeof NECKS)[number];
  behind: (typeof BEHINDS)[number];
}
/** 縮圖選單用得到的（一次選一個的） */
export type PartKey = Exclude<keyof Look, 'details'>;
export const LISTS: { [K in PartKey]: readonly Look[K][] } = {
  face: FACES,
  ear: EARS,
  shape: SHAPES,
  iris: IRISES,
  lash: LASHES,
  bangs: BANGS,
  side: SIDES,
  backHair: BACKS,
  top: TOPS,
  shine: SHINES,
  hat: HATS,
  horn: HORNS,
  gear: GEARS,
  glasses: GLASSES,
  clothes: CLOTHES,
  neck: NECKS,
  behind: BEHINDS,
};
export const PART_KEYS = Object.keys(LISTS) as PartKey[];

/* ---------- 表情（每一張貼圖自己的） ---------- */
export const EYES = [
  'open',
  'half',
  'glare',
  'sleepy',
  'wide',
  'teary',
  'dead',
  'sparkle',
  'closed',
  'happy',
  'squeeze',
  'line',
  'white',
  'dot',
  'spiral',
  'heart',
  'star',
  'x',
] as const;
export const BROWS = [
  'soft',
  'arc',
  'worried',
  'angry',
  'flat',
  'up',
  'thick',
  'dots',
  'wavy',
  'none',
] as const;
export const MOUTHS = [
  'cat',
  'smile',
  'flat',
  'frown',
  'open',
  'laugh',
  'grin',
  'smirk',
  'fang',
  'tongue',
  'o',
  'pout',
  'wavy',
  'zigzag',
  'shout',
  'gasp',
  'cry',
  'drool',
  'puff',
  'kiss',
  'teeth',
  'chew',
  'triangle',
  'none',
] as const;
export const BLUSHES = ['soft', 'none', 'lines', 'both', 'heavy', 'swirl'] as const;
export const MARKS = ['tear', 'stream', 'gloom', 'shadow', 'nosebleed', 'dirt', 'soul'] as const;

export interface Mood {
  /** 畫面上左邊、右邊的眼睛 */
  eyeL: (typeof EYES)[number];
  eyeR: (typeof EYES)[number];
  brow: (typeof BROWS)[number];
  mouth: (typeof MOUTHS)[number];
  blush: (typeof BLUSHES)[number];
  marks: (typeof MARKS)[number][];
}
export const POSES = [
  'down',
  'behind',
  'hips',
  'cheer',
  'wave',
  'point',
  'peace',
  'thumb',
  'fists',
  'cheeks',
  'think',
  'cover',
  'facepalm',
  'crossed',
  'shrug',
  'salute',
  'pray',
  'heart',
  'stop',
  'sign',
  'dice',
  'book',
  'phone',
  'cup',
  'loupe',
  'light',
  'knife',
] as const;
export type PoseId = (typeof POSES)[number];

/* ---------- 旁邊的小東西 ---------- */
export const PROPS = [
  'sweat',
  'drops',
  'anger',
  'heart',
  'broken',
  'question',
  'bang',
  'both',
  'dots',
  'zzz',
  'note',
  'sparkle',
  'star',
  'bulb',
  'puff',
  'flower',
  'fire',
  'bolt',
  'swirl',
  'skull',
  'd20',
  'd6',
  'coin',
  'ghost',
  'hit',
  'tea',
] as const;
export type PropId = (typeof PROPS)[number];

/* ---------- 顏色 ---------- */
export const COLORS = [
  'hair',
  'shade',
  'skin',
  'blush',
  'eye',
  'eye2',
  'eyeR',
  'eyeR2',
  'mouth',
  'cloth',
  'cloth2',
  'cloth3',
  'hat',
  'hat2',
  'accent',
  'line',
] as const;
export type ColorId = (typeof COLORS)[number];
export type Colors = Record<ColorId, string>;
