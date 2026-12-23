/** 反應範本、整套場景。都是本站自己想的，沒有用到 Typing Pet 或別人角色包的圖 */
import type { Caption, Prop } from '@/core/chibi/character';
import type { MotionId } from '@/core/chibi/motion';
import type { Mood, PropId } from '@/core/chibi/parts';
import type { CritterId, DeskId, DeviceId, FxId, ItemId, PetPose } from './parts';

type P = readonly [PropId, number, number, number, Partial<Prop>?];
export interface ActTemplate {
  name: string;
  /** 建議的按鍵 */
  key?: string;
  mood?: Partial<Mood>;
  pose?: PetPose;
  flip?: boolean;
  fx?: FxId;
  fxColor?: string;
  props?: readonly P[];
  caption?: Partial<Caption>;
  motion?: MotionId;
  tilt?: number;
  turn?: number;
}
const eye = (e: Mood['eyeL'], over: Partial<Mood> = {}): Partial<Mood> => ({
  eyeL: e,
  eyeR: e,
  ...over,
});
const say = (text: string, color: string, over: Partial<Caption> = {}): Partial<Caption> => ({
  text,
  color,
  ...over,
});

export const REACTIONS: readonly ActTemplate[] = [
  /* 打字 */
  {
    name: '用力送出',
    key: 'Enter',
    mood: eye('squeeze', { mouth: 'shout', brow: 'angry' }),
    pose: 'slam',
    fx: 'smash',
    motion: 'none',
  },
  {
    name: '刪掉',
    key: 'Backspace',
    mood: eye('line', { mouth: 'wavy', brow: 'worried' }),
    pose: 'poke',
    fx: 'sweat',
    motion: 'none',
  },
  {
    name: '哼歌',
    key: 'Space',
    mood: eye('closed', { mouth: 'kiss' }),
    fx: 'notes',
    motion: 'sway',
  },
  {
    name: '存檔成功',
    key: 'Ctrl+S',
    mood: eye('happy', { mouth: 'laugh' }),
    pose: 'thumb',
    fx: 'stars',
    motion: 'nod',
    caption: say('存好了', '#3fae6c'),
  },
  {
    name: '後悔',
    key: 'Ctrl+Z',
    mood: eye('teary', { mouth: 'cry', brow: 'worried' }),
    pose: 'facepalm',
    fx: 'gloom',
    motion: 'shake',
  },
  {
    name: '複製',
    key: 'Ctrl+C',
    mood: eye('glare', { mouth: 'smirk' }),
    pose: 'peace',
    motion: 'tilt',
    props: [['bulb', 640, 90, 110, {}]],
  },
  {
    name: '貼上',
    key: 'Ctrl+V',
    mood: eye('star', { mouth: 'grin' }),
    pose: 'both',
    fx: 'letters',
    motion: 'bounce',
  },
  {
    name: '大叫',
    key: 'CapsLock',
    mood: eye('white', { mouth: 'shout', brow: 'angry' }),
    pose: 'cheer',
    fx: 'speed',
    motion: 'shake',
    caption: say('啊啊啊', '#f0475b', { size: 92 }),
  },
  {
    name: '逃走',
    key: 'Escape',
    mood: eye('wide', { mouth: 'none', brow: 'worried' }),
    pose: 'hide',
    fx: 'sweat',
    motion: 'none',
  },
  {
    name: '按滑鼠',
    key: 'Mouse1',
    mood: eye('half', { mouth: 'flat' }),
    pose: 'mouse',
    motion: 'breathe',
    turn: 40,
  },
  {
    name: '等很久',
    key: 'F5',
    mood: eye('sleepy', { mouth: 'pout', brow: 'flat' }),
    pose: 'chin',
    motion: 'breathe',
    props: [['dots', 600, 120, 120]],
  },
  {
    name: '睡著',
    key: 'Idle',
    mood: eye('closed', { mouth: 'drool', brow: 'none' }),
    pose: 'flop',
    motion: 'breathe',
    props: [['zzz', 590, 170, 140]],
  },
  {
    name: '翻桌',
    key: 'Delete',
    mood: eye('white', { mouth: 'shout', brow: 'angry' }),
    pose: 'flip',
    fx: 'keys',
    motion: 'shake',
  },
  {
    name: '狂打',
    key: 'Shift',
    mood: eye('spiral', { mouth: 'zigzag', brow: 'angry' }),
    pose: 'both',
    fx: 'keys',
    motion: 'shake',
  },
  {
    name: '爆氣',
    key: 'Alt',
    mood: eye('glare', { mouth: 'teeth', brow: 'angry', blush: 'heavy' }),
    pose: 'fists',
    fx: 'fire',
    motion: 'shake',
    props: [['anger', 560, 110, 120]],
  },
  {
    name: '頭上冒煙',
    key: 'F12',
    mood: eye('squeeze', { mouth: 'puff', brow: 'angry', blush: 'heavy' }),
    pose: 'fists',
    fx: 'steam',
    motion: 'shake',
  },
  {
    name: '寫筆記',
    key: 'Tab',
    mood: eye('half', { mouth: 'tongue' }),
    pose: 'write',
    motion: 'nod',
  },
  {
    name: '左顧右盼',
    key: 'Left',
    mood: eye('open', { mouth: 'o' }),
    pose: 'chins',
    motion: 'tilt',
    turn: -90,
  },
  /* 心情 */
  {
    name: '開心',
    mood: eye('happy', { mouth: 'laugh' }),
    pose: 'cheer',
    fx: 'confetti',
    motion: 'bounce',
  },
  {
    name: '戀愛了',
    mood: eye('heart', { mouth: 'open', blush: 'both' }),
    pose: 'cheeks',
    fx: 'hearts',
    motion: 'sway',
  },
  {
    name: '大哭',
    mood: eye('squeeze', { mouth: 'cry', brow: 'worried', marks: ['stream'] }),
    pose: 'rest',
    fx: 'rain',
    motion: 'shake',
  },
  {
    name: '靈感來了',
    mood: eye('sparkle', { mouth: 'open' }),
    pose: 'point',
    fx: 'rays',
    motion: 'zoom',
    props: [['bulb', 400, 52, 110]],
  },
  {
    name: '沒靈感',
    mood: eye('dead', { mouth: 'flat', brow: 'worried', marks: ['gloom'] }),
    pose: 'flop',
    fx: 'gloom',
    motion: 'breathe',
  },
  {
    name: '看不懂',
    mood: eye('dot', { mouth: 'triangle' }),
    pose: 'think',
    fx: 'question',
    motion: 'tilt',
  },
  {
    name: '沒電了',
    mood: eye('x', { mouth: 'wavy', marks: ['soul'] }),
    pose: 'flop',
    motion: 'none',
  },
  {
    name: '喝口茶',
    mood: eye('happy', { mouth: 'cat' }),
    pose: 'cup',
    motion: 'breathe',
  },
  {
    name: '看手機',
    mood: eye('half', { mouth: 'smirk' }),
    pose: 'phone',
    motion: 'breathe',
  },
  {
    name: '吃點心',
    mood: eye('closed', { mouth: 'chew' }),
    pose: 'rest',
    motion: 'nod',
    props: [
      ['sparkle', 580, 130, 90],
      ['heart', 226, 130, 80],
    ],
  },
  {
    name: '拜託',
    mood: eye('teary', { mouth: 'wavy', brow: 'worried' }),
    pose: 'pray',
    motion: 'nod',
    caption: say('拜託', '#ff8fb3'),
  },
  {
    name: '得意',
    mood: eye('glare', { mouth: 'grin', brow: 'up' }),
    pose: 'fold',
    fx: 'stars',
    motion: 'nod',
  },
  {
    name: '害羞',
    mood: eye('line', { mouth: 'wavy', blush: 'heavy' }),
    pose: 'cover',
    fx: 'petals',
    motion: 'sway',
  },
  {
    name: '好冷',
    mood: eye('squeeze', { mouth: 'zigzag', brow: 'worried', marks: ['gloom'] }),
    pose: 'fold',
    fx: 'snow',
    motion: 'shake',
  },
  {
    name: '發呆',
    mood: eye('dot', { mouth: 'o', brow: 'none' }),
    pose: 'chins',
    fx: 'bubbles',
    motion: 'breathe',
  },
  {
    name: '趕稿',
    mood: eye('spiral', { mouth: 'wavy', brow: 'worried', marks: ['gloom'] }),
    pose: 'both',
    fx: 'fire',
    fxColor: '#6f86ff',
    motion: 'shake',
    caption: say('截稿日', '#f0475b'),
  },
  {
    name: '打招呼',
    mood: eye('happy', { mouth: 'open' }),
    pose: 'wave',
    motion: 'sway',
    caption: say('嗨', '#ff9a3c'),
  },
  {
    name: '不可以',
    mood: eye('glare', { mouth: 'frown', brow: 'angry' }),
    pose: 'stop',
    motion: 'tilt',
  },
  /* 跑團 */
  {
    name: '大成功',
    key: 'F1',
    mood: eye('star', { mouth: 'laugh' }),
    pose: 'cheer',
    fx: 'rays',
    motion: 'bounce',
    caption: say('大成功', '#ff9a3c', { size: 84, y: 60 }),
  },
  {
    name: '大失敗',
    key: 'F2',
    mood: eye('white', { mouth: 'gasp', brow: 'worried', marks: ['shadow'] }),
    pose: 'rest',
    fx: 'thunder',
    fxColor: '#8f7bd6',
    motion: 'shake',
    caption: say('大失敗', '#6a62a8', { size: 84, y: 60 }),
  },
  {
    name: '擲骰子',
    key: 'F3',
    mood: eye('sparkle', { mouth: 'open' }),
    pose: 'dice',
    fx: 'dice',
    motion: 'bounce',
  },
  {
    name: '理智歸零',
    key: 'F4',
    mood: eye('spiral', { mouth: 'drool', brow: 'none' }),
    pose: 'shrug',
    fx: 'eyes',
    motion: 'sway',
  },
  {
    name: '有東西來了',
    key: 'F6',
    mood: eye('wide', { mouth: 'gasp', brow: 'worried' }),
    pose: 'cheeks',
    fx: 'tentacles',
    motion: 'shake',
  },
  {
    name: '施法',
    key: 'F7',
    mood: eye('closed', { mouth: 'open' }),
    pose: 'both',
    fx: 'magic',
    motion: 'float',
  },
  {
    name: '找到線索',
    key: 'F8',
    mood: eye('open', { mouth: 'o', brow: 'up' }),
    pose: 'loupe',
    motion: 'tilt',
    props: [['bang', 640, 110, 100]],
  },
  {
    name: '開燈找路',
    key: 'F9',
    mood: eye('wide', { mouth: 'wavy', brow: 'worried' }),
    pose: 'light',
    motion: 'shake',
  },
  {
    name: '翻規則書',
    key: 'F10',
    mood: eye('half', { mouth: 'flat' }),
    pose: 'book',
    motion: 'nod',
  },
  {
    name: '角色退場',
    key: 'F11',
    mood: eye('x', { mouth: 'o', marks: ['soul'] }),
    pose: 'flop',
    fx: 'souls',
    motion: 'float',
  },
  {
    name: '聚光燈',
    mood: eye('closed', { mouth: 'smile' }),
    pose: 'salute',
    fx: 'spotlight',
    motion: 'breathe',
  },
  {
    name: '心碎',
    mood: eye('dead', { mouth: 'frown', brow: 'worried' }),
    pose: 'chin',
    fx: 'crack',
    fxColor: '#8d93a8',
    motion: 'breathe',
    props: [['broken', 600, 150, 120]],
  },
  {
    name: '開團囉',
    mood: eye('happy', { mouth: 'shout' }),
    pose: 'sign',
    motion: 'bounce',
    caption: { text: '開團囉', style: 'plain', color: '#e2475a', x: 400, y: 432, size: 64 },
  },
];
/** 一開始就有的反應 */
export const DEFAULT_REACTIONS = [
  '用力送出',
  '刪掉',
  '哼歌',
  '存檔成功',
  '後悔',
  '大叫',
  '逃走',
  '睡著',
  '翻桌',
  '大成功',
  '大失敗',
  '擲骰子',
] as const;

/** 整套場景：桌子、桌上的東西、擺設（人物不動；有給 critter 的「換成小動物」） */
export interface SetTemplate {
  name: string;
  desk: readonly [DeskId, color: string, trim: string];
  device: readonly [DeviceId, color: string, trim: string];
  items: readonly (readonly [ItemId, x: number, y: number, size: number, color?: string])[];
}
export const SETS: readonly SetTemplate[] = [
  {
    name: '簡單的書桌',
    desk: ['plain', '#ffffff', '#cfd6e4'],
    device: ['keyboard', '#eef1f7', '#ffffff'],
    items: [
      ['mug', 168, 396, 96],
      ['dice', 640, 400, 92],
    ],
  },
  {
    name: '電競房',
    desk: ['plain', '#33364a', '#ff5f86'],
    device: ['mech', '#232534', '#ffffff'],
    items: [
      ['screen', 148, 390, 130],
      ['can', 646, 396, 88],
      ['mouse', 566, 440, 74, '#4a4d63'],
    ],
  },
  {
    name: '作家的書房',
    desk: ['wood', '#b98052', '#ffe2b0'],
    device: ['typewriter', '#3f6f63', '#fff6df'],
    items: [
      ['lamp', 146, 382, 130, '#3f8f6f'],
      ['books', 654, 400, 110],
    ],
  },
  {
    name: '教室',
    desk: ['school', '#e0b27a', '#aeb7c4'],
    device: ['notebook', '#4f7cc9', '#9fb6dc'],
    items: [
      ['pen', 164, 392, 104],
      ['notes', 640, 408, 84],
    ],
  },
  {
    name: '跑團桌',
    desk: ['velvet', '#3f7f66', '#7a4a34'],
    device: ['dicetray', '#7a4a34', '#a83a4c'],
    items: [
      ['figure', 150, 392, 104],
      ['figure', 206, 416, 84, '#b86a5a'],
      ['chips', 654, 394, 108],
    ],
  },
  {
    name: '主持人的位子',
    desk: ['wood', '#8f5f43', '#ffe2b0'],
    device: ['rulebook', '#a83a4c', '#ffd36b'],
    items: [
      ['candle', 150, 380, 110],
      ['skull', 648, 400, 100],
    ],
  },
  {
    name: '調查員的桌子',
    desk: ['books', '#8a6248', '#43607a'],
    device: ['laptop', '#c9d0dc', '#ffffff'],
    items: [
      ['mic', 160, 384, 112],
      ['notes', 636, 406, 90],
    ],
  },
  {
    name: '魔女的工房',
    desk: ['stone', '#8a8ea6', '#6fd08c'],
    device: ['cauldron', '#3d3f52', '#7fe0a0'],
    items: [
      ['potion', 144, 390, 104],
      ['candle', 210, 400, 80],
      ['potion', 660, 394, 100, '#ff7fae'],
    ],
  },
  {
    name: '占卜攤',
    desk: ['cloth', '#5a4a9a', '#ffd36b'],
    device: ['tarot', '#3b3470', '#ffd36b'],
    items: [
      ['candle', 128, 380, 104, '#ffe0ec'],
      ['candle', 672, 380, 104, '#ffe0ec'],
    ],
  },
  {
    name: '水晶球',
    desk: ['magic', '#3b3668', '#ffd98a'],
    device: ['crystal', '#b9d8ff', '#c08a4a'],
    items: [
      ['skull', 160, 400, 92],
      ['books', 650, 400, 104],
    ],
  },
  {
    name: '被爐',
    desk: ['kotatsu', '#e2606a', '#fff0c8'],
    device: ['mini', '#fff3e0', '#ffffff'],
    items: [
      ['sleepcat', 170, 382, 110],
      ['mug', 636, 382, 88, '#8fc9a8'],
    ],
  },
  {
    name: '深夜的酒吧',
    desk: ['bar', '#6a3f34', '#e0b04a'],
    device: ['mini', '#2f3040', '#ffd36b'],
    items: [
      ['radio', 158, 392, 112],
      ['boba', 644, 388, 104],
    ],
  },
  {
    name: '音樂教室',
    desk: ['wood', '#e3bd8c', '#ffffff'],
    device: ['piano', '#33343f', '#ffffff'],
    items: [
      ['flower', 138, 384, 104],
      ['trophy', 664, 388, 104],
    ],
  },
  {
    name: '敲鼓',
    desk: ['none', '#ffffff', '#ffffff'],
    device: ['bongo', '#c9783c', '#fff0d8'],
    items: [],
  },
  {
    name: '實況台',
    desk: ['glass', '#9fdcf2', '#ffffff'],
    device: ['mixer', '#4a4d63', '#ffffff'],
    items: [
      ['mic', 160, 380, 124, '#ff5f86'],
      ['screen', 650, 384, 128],
    ],
  },
  {
    name: '畫圖中',
    desk: ['plain', '#fff1e2', '#ffd0a0'],
    device: ['tablet', '#4a4d63', '#aeb6cc'],
    items: [
      ['pen', 158, 390, 108],
      ['boba', 646, 388, 100],
    ],
  },
  {
    name: '打電動',
    desk: ['plain', '#dfe9ff', '#8fb0ff'],
    device: ['gamepad', '#f4f6fb', '#5b6178'],
    items: [
      ['can', 158, 394, 92],
      ['pizza', 648, 404, 112],
    ],
  },
  {
    name: '下午茶',
    desk: ['cloth', '#ffffff', '#ff9fb4'],
    device: ['cake', '#ffe3b8', '#ff9fb4'],
    items: [
      ['mug', 146, 392, 104],
      ['flower', 660, 384, 108],
    ],
  },
  {
    name: '摸貓',
    desk: ['kotatsu', '#5b8fc9', '#ffffff'],
    device: ['cat', '#f3a65a', '#ff8fa8'],
    items: [
      ['riceball', 142, 382, 84],
      ['tissue', 660, 380, 96],
    ],
  },
  {
    name: '不可以按的按鈕',
    desk: ['stone', '#a9b0be', '#ffd84d'],
    device: ['button', '#ffd84d', '#f0475b'],
    items: [['duck', 160, 396, 96]],
  },
  {
    name: '記帳',
    desk: ['wood', '#d9b48a', '#ffffff'],
    device: ['calculator', '#4a4d63', '#e9edf5'],
    items: [
      ['notes', 170, 404, 92],
      ['clock', 640, 394, 100],
    ],
  },
  {
    name: '搬家中',
    desk: ['box', '#d9a566', '#b98052'],
    device: ['laptop', '#dfe3ea', '#ff8fa8'],
    items: [
      ['cactus', 156, 388, 104],
      ['tissue', 648, 396, 96],
    ],
  },
  {
    name: '雲上的工作',
    desk: ['cloud', '#ffffff', '#dfeaff'],
    device: ['keyboard', '#cfe3ff', '#ffffff'],
    items: [['duck', 640, 388, 90]],
  },
  {
    name: '草地野餐',
    desk: ['grass', '#9ad27a', '#ffffff'],
    device: ['mini', '#fff0d0', '#ffffff'],
    items: [
      ['riceball', 172, 400, 84],
      ['flower', 640, 380, 100],
    ],
  },
];

/** 一次換掉人物、小動物與整套場景的範例 */
export interface Sample {
  name: string;
  set: string;
  critter?: CritterId;
  /** 範例角色的第幾個 */
  who?: number;
}
export const SAMPLES: readonly Sample[] = [
  { name: '見習偵探', set: '調查員的桌子', who: 0 },
  { name: '黑貓工程師', set: '電競房', critter: 'cat' },
  { name: '圖書館員', set: '作家的書房', who: 1 },
  { name: '骰子主持人', set: '主持人的位子', critter: 'd20' },
  { name: '魔法學徒', set: '魔女的工房', who: 2 },
  { name: '柴犬會計', set: '記帳', critter: 'shiba' },
  { name: '貓耳店員', set: '下午茶', who: 5 },
  { name: '寶箱怪', set: '跑團桌', critter: 'mimic' },
  { name: '小惡魔', set: '不可以按的按鈕', who: 7 },
  { name: '企鵝鋼琴家', set: '音樂教室', critter: 'penguin' },
  { name: '樂團主唱', set: '實況台', who: 13 },
  { name: '占卜章魚', set: '占卜攤', critter: 'octopus' },
];
