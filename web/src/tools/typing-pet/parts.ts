/** 打字桌寵的清單。加新的：這裡加 id、strings.ts 加名字、同名的檔畫圖。規格：docs/refactor/specs/typing-pet.md */
import { POSES, type PoseId } from '@/core/chibi/parts';

/** 誰在打字：拼一個人、小動物、自己的圖 */
export const SOURCES = ['chibi', 'critter', 'image'] as const;
export const CRITTERS = [
  'cat',
  'calico',
  'dog',
  'shiba',
  'rabbit',
  'bear',
  'panda',
  'fox',
  'hamster',
  'sheep',
  'pig',
  'tiger',
  'penguin',
  'chick',
  'owl',
  'frog',
  'shark',
  'dragon',
  'slime',
  'ghost',
  'mimic',
  'd20',
  'octopus',
  'mushroom',
  'pumpkin',
  'skeleton',
  'robot',
  'cthulhu',
] as const;
export type CritterId = (typeof CRITTERS)[number];

export const DESKS = [
  'plain',
  'wood',
  'school',
  'cloth',
  'velvet',
  'stone',
  'kotatsu',
  'bar',
  'box',
  'books',
  'glass',
  'magic',
  'cloud',
  'grass',
  'none',
] as const;
export type DeskId = (typeof DESKS)[number];

/** 桌上正在打的東西 */
export const DEVICES = [
  'keyboard',
  'mech',
  'mini',
  'laptop',
  'typewriter',
  'notebook',
  'tablet',
  'piano',
  'bongo',
  'gamepad',
  'dicetray',
  'rulebook',
  'tarot',
  'cauldron',
  'calculator',
  'button',
  'mixer',
  'cat',
  'cake',
  'crystal',
  'none',
] as const;
export type DeviceId = (typeof DEVICES)[number];

export const ITEMS = [
  'mug',
  'boba',
  'can',
  'potion',
  'plant',
  'cactus',
  'flower',
  'lamp',
  'candle',
  'books',
  'clock',
  'mic',
  'radio',
  'mouse',
  'dice',
  'figure',
  'skull',
  'duck',
  'cake',
  'riceball',
  'chips',
  'pizza',
  'tissue',
  'notes',
  'pen',
  'trophy',
  'screen',
  'sleepcat',
] as const;
export type ItemId = (typeof ITEMS)[number];

export const HANDS = [
  'auto',
  'round',
  'flat',
  'paw',
  'glove',
  'claw',
  'bone',
  'wing',
  'tentacle',
  'none',
] as const;
export type HandId = (typeof HANDS)[number];

/** 手放在桌上的姿勢；其他的手勢和 Q 版貼圖共用 */
export const DESK_POSES = [
  'rest',
  'left',
  'right',
  'both',
  'slam',
  'enter',
  'poke',
  'mouse',
  'write',
  'chin',
  'chins',
  'fold',
  'flop',
  'hide',
  'flip',
] as const;
export type DeskPose = (typeof DESK_POSES)[number];
export const PET_POSES = [
  ...DESK_POSES,
  /* 垂手、插腰、抱胸會被桌子擋住 */
  ...POSES.filter((p) => p !== 'down' && p !== 'hips' && p !== 'crossed'),
] as readonly PetPose[];
export type PetPose = DeskPose | Exclude<PoseId, 'down' | 'hips' | 'crossed'>;
export const isDeskPose = (p: PetPose): p is DeskPose =>
  (DESK_POSES as readonly string[]).includes(p);

export const FXS = [
  'none',
  'tap',
  'smash',
  'keys',
  'letters',
  'speed',
  'rays',
  'fire',
  'thunder',
  'steam',
  'gloom',
  'rain',
  'stars',
  'hearts',
  'notes',
  'confetti',
  'petals',
  'snow',
  'bubbles',
  'sweat',
  'question',
  'dice',
  'magic',
  'spotlight',
  'eyes',
  'tentacles',
  'souls',
  'crack',
] as const;
export type FxId = (typeof FXS)[number];
