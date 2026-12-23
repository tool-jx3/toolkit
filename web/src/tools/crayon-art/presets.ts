/** 現成的角色與整張的範本（都是本站自己想的） */
import { createRandom } from '@/core/vector/kit';
import {
  BLUSH_IDS,
  BODY_IDS,
  EAR_IDS,
  EYE_IDS,
  HAIR_IDS,
  HAT_IDS,
  type Look,
  MOUTH_IDS,
  NECK_IDS,
  PATTERN_IDS,
  TAIL_IDS,
  WEAR_IDS,
} from './animal';
import type { DoodleId } from './doodles';
import { ITEM_IDS, type ItemId, itemSpec } from './items';
import {
  type ArtDoc,
  BASE_LOOK,
  emptyDoc,
  make,
  newItem,
  type Obj,
  type Place,
  type Thing,
} from './model';

type Some = Partial<Look>;
/** 拿東西時配它原本的顏色 */
const look = (k: Some): Look => ({
  ...BASE_LOOK,
  ...(k.hold && k.hold !== 'none' ? { holdColor: itemSpec(k.hold).a } : {}),
  ...k,
});

/* ---------- 角色 ---------- */

export const CHARACTERS = {
  /* 動物 */
  rabbit: ['白兔', look({ ears: 'rabbit', tail: 'puff', second: '#ffffff' })],
  lop: ['垂耳兔', look({ ears: 'lop', tail: 'puff', main: '#ecd2b6', second: '#fff6ea' })],
  cat: [
    '橘貓',
    look({ ears: 'cat', tail: 'cat', main: '#f7c98f', second: '#e89a57', pattern: 'stripes' }),
  ],
  calico: [
    '三花貓',
    look({ ears: 'cat', tail: 'cat', pattern: 'calico', second: '#efa968', nose: 'pink' }),
  ],
  blackcat: [
    '黑貓',
    look({
      ears: 'cat',
      tail: 'cat',
      main: '#77707f',
      second: '#f5ead8',
      eyes: 'shine',
      neck: 'bell',
    }),
  ],
  tabby: [
    '灰虎斑',
    look({
      ears: 'catFold',
      tail: 'catCurl',
      main: '#d5d3da',
      second: '#a19fae',
      pattern: 'stripes',
      nose: 'whisker',
    }),
  ],
  bear: [
    '小熊',
    look({
      ears: 'bear',
      tail: 'none',
      main: '#d4a27c',
      second: '#f8e3c8',
      nose: 'bear',
      pattern: 'belly',
    }),
  ],
  polar: [
    '白熊',
    look({
      ears: 'bear',
      body: 'snow',
      main: '#fdfbf6',
      second: '#f4ece2',
      nose: 'bear',
      pink: '#f7b7ae',
    }),
  ],
  panda: [
    '熊貓',
    look({
      ears: 'bear',
      body: 'round',
      main: '#fffaf2',
      second: '#6b6470',
      pink: '#7b7480',
      pattern: 'panda',
      blush: 'none',
      nose: 'dot',
    }),
  ],
  fox: [
    '狐狸',
    look({ ears: 'fox', tail: 'fox', main: '#f3a765', second: '#fff4e4', pattern: 'mask' }),
  ],
  shiba: [
    '柴犬',
    look({
      ears: 'shiba',
      tail: 'dog',
      main: '#eeb374',
      second: '#fff4e4',
      pattern: 'shiba',
      nose: 'dot',
    }),
  ],
  dog: [
    '小狗',
    look({
      ears: 'dog',
      tail: 'cat',
      main: '#fff2de',
      second: '#c99468',
      nose: 'dot',
      mouth: 'tongue',
    }),
  ],
  mouse: [
    '老鼠',
    look({ body: 'mochi', ears: 'mouse', tail: 'mouse', main: '#cfcad3', nose: 'pink' }),
  ],
  hamster: [
    '倉鼠',
    look({
      body: 'round',
      ears: 'bear',
      main: '#f6cf9c',
      second: '#fff8ec',
      pattern: 'mask',
      hold: 'strawberry',
      nose: 'pink',
    }),
  ],
  penguin: [
    '企鵝',
    look({
      body: 'egg',
      ears: 'none',
      main: '#7d93b8',
      second: '#fffaf2',
      pattern: 'penguin',
      nose: 'beak',
      hands: 'side',
    }),
  ],
  chick: [
    '小雞',
    look({
      body: 'round',
      ears: 'bird',
      main: '#fbdf85',
      second: '#f7c65f',
      nose: 'beak',
      tail: 'none',
      hands: 'side',
    }),
  ],
  duck: [
    '鴨子',
    look({
      body: 'mochi',
      ears: 'none',
      tail: 'bird',
      main: '#fffaf0',
      nose: 'duck',
      hands: 'side',
    }),
  ],
  sheep: [
    '綿羊',
    look({
      body: 'round',
      ears: 'sheep',
      main: '#fdf6ea',
      second: '#d9b48c',
      pattern: 'wool',
      tail: 'puff',
    }),
  ],
  cow: [
    '乳牛',
    look({
      ears: 'cow',
      main: '#fffaf2',
      second: '#8d7b74',
      pattern: 'spots',
      nose: 'pig',
      neck: 'bell',
      neckColor: '#7fa7d2',
    }),
  ],
  pig: [
    '小豬',
    look({
      body: 'round',
      ears: 'dog',
      main: '#f9c9c3',
      second: '#f3aca6',
      nose: 'pig',
      tail: 'mouse',
    }),
  ],
  deer: [
    '小鹿',
    look({
      ears: 'deer',
      main: '#dcae82',
      second: '#fff0da',
      pattern: 'belly',
      nose: 'dot',
      tail: 'puff',
    }),
  ],
  frog: [
    '青蛙',
    look({
      body: 'mochi',
      ears: 'none',
      main: '#b4d79a',
      second: '#f3f6d8',
      pattern: 'belly',
      mouth: 'smile',
      hat: 'frog',
    }),
  ],
  squirrel: [
    '松鼠',
    look({
      ears: 'shiba',
      tail: 'squirrel',
      main: '#d99a6a',
      second: '#fff0da',
      pattern: 'belly',
      hold: 'mushroom',
    }),
  ],
  axolotl: [
    '六角恐龍',
    look({
      body: 'mochi',
      ears: 'axolotl',
      tail: 'fish',
      main: '#fbd3d3',
      second: '#ef9a9f',
      mouth: 'smile',
    }),
  ],
  capybara: [
    '水豚',
    look({
      body: 'loaf',
      ears: 'bear',
      main: '#c99b75',
      second: '#b98660',
      nose: 'bear',
      eyes: 'sleepy',
      hat: 'leafTop',
    }),
  ],
  /* 怪物與奇幻 */
  slime: [
    '史萊姆',
    look({
      body: 'drop',
      ears: 'none',
      main: '#a9dcd2',
      second: '#ffffff',
      pattern: 'jelly',
      hands: 'none',
      mouth: 'smile',
    }),
  ],
  ghost: [
    '幽靈',
    look({
      body: 'ghost',
      ears: 'none',
      main: '#fbfaff',
      second: '#e2dcf4',
      pattern: 'fade',
      mouth: 'open',
      hands: 'up',
    }),
  ],
  dragon: [
    '小龍',
    look({
      ears: 'dragon',
      tail: 'dragon',
      back: 'bat',
      main: '#a4cfae',
      second: '#f3dfa4',
      pattern: 'belly',
      nose: 'snout',
      mouth: 'fang',
    }),
  ],
  devil: [
    '小惡魔',
    look({
      ears: 'devil',
      tail: 'devil',
      back: 'bat',
      main: '#c9a4d6',
      second: '#7d5f8f',
      mouth: 'fang',
      eyes: 'shine',
    }),
  ],
  angel: [
    '小天使',
    look({
      ears: 'none',
      hair: 'curly',
      hairColor: '#f2d08a',
      back: 'angel',
      hat: 'halo',
      main: '#fde6d4',
      wear: 'robe',
      wearColor: '#fffaf0',
      eyes: 'happy',
    }),
  ],
  unicorn: [
    '獨角獸',
    look({
      ears: 'unicorn',
      tail: 'squirrel',
      main: '#fffafc',
      second: '#f6d27f',
      hair: 'none',
      eyes: 'lash',
      neck: 'longBow',
      neckColor: '#c9b4e6',
    }),
  ],
  oni: [
    '小鬼',
    look({
      ears: 'oni',
      hair: 'spiky',
      hairColor: '#7a90b8',
      main: '#f5b0a4',
      second: '#fbe9b8',
      mouth: 'fang',
      wear: 'polka',
      wearColor: '#e6b04e',
    }),
  ],
  eyeball: [
    '獨眼怪',
    look({
      body: 'round',
      ears: 'antenna',
      main: '#b8a6de',
      second: '#f6d27f',
      eyes: 'oneeye',
      mouth: 'teeth',
      tail: 'dragon',
    }),
  ],
  tentacle: [
    '觸手怪',
    look({
      body: 'ghost',
      ears: 'antenna',
      main: '#8fc0a9',
      second: '#dff0c8',
      eyes: 'sleepy',
      mouth: 'wave',
      pattern: 'spots',
      back: 'fairy',
    }),
  ],
  sprout: [
    '樹苗精靈',
    look({
      body: 'egg',
      ears: 'sprout',
      tail: 'leaf',
      main: '#dcebc0',
      second: '#fbfbe8',
      pattern: 'belly',
      eyes: 'happy',
    }),
  ],
  galaxy: [
    '星空史萊姆',
    look({
      body: 'drop',
      ears: 'none',
      main: '#7f86bf',
      second: '#fbe9a6',
      pattern: 'stars',
      hands: 'none',
      eyes: 'sleep',
      mouth: 'smile',
    }),
  ],
  /* 冒險者（小人） */
  mage: [
    '魔法師',
    look({
      ears: 'none',
      hair: 'long',
      hairColor: '#b7a0d8',
      hat: 'witch',
      hatColor: '#6f6aa6',
      main: '#fde4d0',
      wear: 'robe',
      wearColor: '#6f6aa6',
      hold: 'staff',
      hands: 'front',
    }),
  ],
  knight: [
    '騎士',
    look({
      ears: 'none',
      hair: 'short',
      hairColor: '#e7c078',
      hat: 'helmet',
      main: '#fde4d0',
      wear: 'armor',
      wearColor: '#e8756a',
      hold: 'sword',
      hatColor: '#e8756a',
    }),
  ],
  ranger: [
    '弓箭手',
    look({
      ears: 'elf',
      hair: 'braid',
      hairColor: '#dcb67a',
      main: '#fde4d0',
      wear: 'vest',
      wearColor: '#8fb07a',
      hold: 'bow',
      back: 'capeBack',
    }),
  ],
  cleric: [
    '祭司',
    look({
      ears: 'none',
      hair: 'bob',
      hairColor: '#f1dba4',
      hat: 'tiara',
      main: '#fde4d0',
      wear: 'robe',
      wearColor: '#fffaf0',
      hold: 'openBook',
      eyes: 'happy',
    }),
  ],
  detective: [
    '偵探',
    look({
      ears: 'none',
      hair: 'side',
      hairColor: '#8b6a58',
      hat: 'detective',
      hatColor: '#c9a47a',
      main: '#fde4d0',
      wear: 'coat',
      wearColor: '#c9a47a',
      hold: 'magnifier',
    }),
  ],
  student: [
    '學生',
    look({
      ears: 'none',
      hair: 'twin',
      hairColor: '#8b6a58',
      main: '#fde4d0',
      wear: 'sailor',
      wearColor: '#6f8fc0',
      hold: 'openBook',
    }),
  ],
  miko: [
    '和服的人',
    look({
      ears: 'none',
      hair: 'hime',
      hairColor: '#6d5a5c',
      hat: 'flowerPin',
      main: '#fde4d0',
      wear: 'kimono',
      wearColor: '#e58a8a',
      hold: 'dango',
    }),
  ],
  chef: [
    '廚師',
    look({
      ears: 'none',
      hair: 'pony',
      hairColor: '#c98a5a',
      hat: 'chef',
      main: '#fde4d0',
      wear: 'apron',
      wearColor: '#a9c7de',
      hold: 'cake',
      mouth: 'open',
    }),
  ],
  gm: [
    '主持人',
    look({
      ears: 'cat',
      hair: 'ahoge',
      hairColor: '#9a8fa8',
      main: '#fde4d0',
      tail: 'cat',
      wear: 'suit',
      wearColor: '#6d6577',
      hold: 'd20',
      mouth: 'catOpen',
    }),
  ],
} satisfies Record<string, readonly [string, Look]>;
export type CharacterId = keyof typeof CHARACTERS;
export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];

const beast = (id: CharacterId, more: Some = {}): Thing => ({
  kind: 'animal',
  look: look({ ...CHARACTERS[id][1], ...more }),
});

/* ---------- 整張的範本 ---------- */

type Put = readonly [Thing, string, Partial<Place>];
interface Scene {
  name: string;
  set: Partial<Omit<ArtDoc, 'objs' | 'name'>>;
  put: readonly Put[];
}
const A = (
  id: CharacterId,
  x: number,
  y: number,
  scale = 100,
  more: Some = {},
  at: Partial<Place> = {},
): Put => [beast(id, more), CHARACTERS[id][0], { x, y, scale, ...at }];
const I = (
  id: ItemId,
  x: number,
  y: number,
  scale = 100,
  at: Partial<Place> = {},
  a?: string,
  b?: string,
): Put => {
  const t = newItem(id);
  if (t.kind === 'item') {
    t.a = a ?? t.a;
    t.b = b ?? t.b;
  }
  return [t, itemSpec(id).name, { x, y, scale, ...at }];
};
const T = (
  text: string,
  x: number,
  y: number,
  size = 110,
  more: Partial<Extract<Thing, { kind: 'text' }>> = {},
  at: Partial<Place> = {},
): Put => [
  {
    kind: 'text',
    text,
    font: 'pixel',
    size,
    color: '#ffffff',
    wobble: false,
    edge: false,
    ...more,
  },
  text.slice(0, 12),
  { x, y, ...at },
];
const SNOWY: DoodleId[] = ['star', 'starLine', 'snow', 'snowFine', 'dot', 'ring'];

export const SCENES = {
  advent: {
    name: '倒數日曆',
    set: { color: '#f4c7bd', scatterKinds: SNOWY, scatterAmount: 16, seed: 4 },
    put: [
      A('polar', 375, 600, 94, {
        hat: 'santa',
        hatColor: '#e2665c',
        neck: 'scarf',
        neckColor: '#7fae8c',
      }),
      A('penguin', 675, 620, 86, {
        hat: 'santa',
        hatColor: '#e2665c',
        hold: 'present',
        neck: 'none',
      }),
      T('24', 540, 255, 130),
    ],
  },
  winter: {
    name: '下雪天',
    set: {
      color: '#b9d4e6',
      pattern: 'snow',
      ground: 'hill',
      scatterKinds: SNOWY,
      scatterAmount: 8,
      seed: 3,
    },
    put: [
      I('tree', 240, 500, 150),
      A('rabbit', 520, 600, 92, { neck: 'stripeScarf', hat: 'knit', hatColor: '#e8756a' }),
      I('snowman', 765, 640, 118),
    ],
  },
  party: {
    name: '跑團集合',
    set: {
      size: 'wide',
      color: '#f6dfae',
      scatterKinds: ['star', 'starLine', 'd20', 'twinkle', 'dot'],
      scatterAmount: 18,
      scatterSpread: 45,
      seed: 8,
    },
    put: [
      A('knight', 290, 490, 108),
      A('mage', 610, 490, 108),
      A('ranger', 960, 490, 108),
      A('cleric', 1290, 490, 108),
      I('d20', 785, 700, 62),
    ],
  },
  gm: {
    name: '主持人的桌子',
    set: {
      color: '#d8cdea',
      scatterKinds: ['twinkle', 'd20', 'star', 'dot'],
      scatterAmount: 14,
      seed: 2,
    },
    put: [
      A('gm', 500, 510, 104),
      I('d6', 250, 720, 54, { turn: -12 }),
      I('book', 760, 700, 70, { turn: 10 }),
      I('potion', 220, 545, 58, { turn: -6 }, '#f0a0ac'),
    ],
  },
  camp: {
    name: '野營的夜晚',
    set: {
      color: '#7f8db8',
      ground: 'hills',
      groundColor: '#9dbb8f',
      scatterKinds: ['star', 'twinkle', 'dot', 'moon'],
      scatterAmount: 18,
      scatterSpread: 60,
      seed: 11,
    },
    put: [
      I('tent', 285, 560, 170),
      A('fox', 660, 620, 80, { eyes: 'happy', neck: 'bandana', neckColor: '#7fa7d2' }),
      I('campfire', 460, 760, 74),
    ],
  },
  slime: {
    name: '史萊姆出現了',
    set: {
      color: '#dfe9c2',
      ground: 'hill',
      groundColor: '#b9d39a',
      scatterKinds: ['bang', 'plus', 'dot', 'leaf'],
      scatterAmount: 12,
      seed: 5,
    },
    put: [
      A('slime', 280, 660, 62, { main: '#a9d5ef' }),
      A('slime', 520, 580, 100),
      A('slime', 760, 670, 58, { main: '#f8c1c4', eyes: 'happy' }),
    ],
  },
  halloween: {
    name: '萬聖節',
    set: {
      color: '#a99acb',
      scatterKinds: ['bat', 'star', 'candy', 'dot', 'moon'],
      scatterAmount: 15,
      seed: 6,
    },
    put: [
      A('ghost', 330, 520, 80),
      A('blackcat', 630, 560, 84, { hat: 'witch', hatColor: '#6f6090', neck: 'none' }),
      I('jack', 420, 770, 68),
    ],
  },
  birthday: {
    name: '生日快樂',
    set: {
      color: '#f8cfd4',
      scatterKinds: ['confetti', 'heart', 'star', 'twinkle', 'dot'],
      scatterAmount: 16,
      seed: 9,
    },
    put: [
      A('hamster', 500, 590, 104, {
        hat: 'party',
        hatColor: '#7fb3d5',
        hold: 'cake',
        mouth: 'open',
        eyes: 'happy',
      }),
      I('balloon', 225, 440, 110, { turn: -8 }, '#fbd36b'),
      I('balloon', 780, 430, 110, { turn: 8 }, '#a9cfe0'),
      T('生日快樂', 500, 215, 92, { font: 'round', wobble: true }),
    ],
  },
  tea: {
    name: '下午茶',
    set: {
      color: '#f3e0c8',
      pattern: 'check',
      scatterKinds: ['heart', 'flower', 'dot'],
      scatterAmount: 12,
      seed: 7,
    },
    put: [
      A('bear', 370, 530, 84, { neck: 'bow', neckColor: '#e8a05f' }),
      A('lop', 660, 545, 80, { hat: 'flowerCrown', hatColor: '#f3a097' }),
      I('cake', 420, 770, 66),
      I('cup', 590, 770, 62),
    ],
  },
  sakura: {
    name: '賞花',
    set: {
      color: '#f9dbe0',
      ground: 'floor',
      groundColor: '#cfe0b4',
      scatterKinds: ['sakura', 'flower', 'dot'],
      scatterAmount: 24,
      scatterSpread: 70,
      seed: 12,
    },
    put: [
      A('shiba', 390, 570, 88, { eyes: 'happy', hold: 'dango' }),
      A('miko', 675, 560, 84),
      I('sakura', 210, 320, 62),
    ],
  },
  rain: {
    name: '下雨了',
    set: {
      color: '#b7c9d8',
      scatterKinds: ['drop', 'dot', 'ring'],
      scatterAmount: 26,
      scatterSpread: 80,
      seed: 14,
    },
    put: [A('frog', 470, 610, 110, { hold: 'umbrella', holdColor: '#f2c561', hat: 'frog' })],
  },
  night: {
    name: '晚安',
    set: {
      color: '#8f98c6',
      scatterKinds: ['zzz', 'star', 'twinkle', 'moon', 'dot'],
      scatterAmount: 15,
      seed: 15,
    },
    put: [
      I('cloud', 500, 700, 270),
      A('sheep', 500, 545, 84, {
        eyes: 'sleep',
        hat: 'nightcap',
        hatColor: '#a9b9e0',
        hands: 'none',
        mouth: 'smile',
      }),
      I('moon', 760, 280, 78),
    ],
  },
  detective: {
    name: '名偵探',
    set: {
      color: '#cdbfa8',
      scatterKinds: ['ask', 'bang', 'paw', 'dot'],
      scatterAmount: 13,
      seed: 16,
    },
    put: [
      A('detective', 430, 520, 100),
      A('blackcat', 725, 640, 58, { eyes: 'glare' }),
      I('letter', 220, 730, 58, { turn: -10 }),
    ],
  },
  horror: {
    name: '可愛的邪神',
    set: {
      color: '#8fa5a0',
      scatterKinds: ['spiral', 'ask', 'dot', 'wave'],
      scatterAmount: 14,
      seed: 17,
    },
    put: [
      A('tentacle', 500, 520, 104),
      I('tentacle', 225, 650, 100, {}, '#8fc0a9'),
      I('tentacle', 775, 650, 100, { flip: true }, '#8fc0a9'),
      I('candle', 370, 770, 54),
      I('candle', 630, 770, 54),
    ],
  },
  treasure: {
    name: '找到寶箱',
    set: {
      color: '#f3d59c',
      scatterKinds: ['twinkle', 'twinkles', 'star', 'dot'],
      scatterAmount: 16,
      seed: 18,
    },
    put: [
      A('dragon', 600, 530, 92, { hands: 'up', eyes: 'shine' }),
      I('chest', 310, 690, 112),
      I('gem', 250, 500, 40, { turn: -12 }),
      I('gem', 385, 480, 34, { turn: 12 }, '#f0a0ac'),
    ],
  },
  heartful: {
    name: '送你一顆心',
    set: {
      color: '#f7c9c9',
      pattern: 'dots',
      scatterKinds: ['heart', 'heartLine', 'hearts', 'dot'],
      scatterAmount: 14,
      seed: 19,
    },
    put: [
      A('cat', 500, 545, 112, { hold: 'heart', eyes: 'happy', pattern: 'none', blush: 'deep' }),
    ],
  },
  icon: {
    name: '圓形頭像',
    set: {
      size: 'icon',
      backdrop: 'circle',
      outside: 'clear',
      margin: 20,
      color: '#bcdccf',
      scatterKinds: ['star', 'dot', 'twinkle'],
      scatterAmount: 7,
      scatterSize: 120,
      seed: 20,
      pen: 7,
    },
    put: [
      A('fox', 300, 345, 92, {
        hat: 'beret',
        hatColor: '#e07f6d',
        neck: 'scarf',
        neckColor: '#5f8f86',
      }),
    ],
  },
  sticker: {
    name: '透明貼紙',
    set: { backdrop: 'none', scatter: false },
    put: [
      A('duck', 500, 520, 150, { hat: 'straw', hatColor: '#e8756a', mouth: 'w', hold: 'daisy' }),
    ],
  },
  header: {
    name: '招募橫幅',
    set: {
      size: 'header',
      color: '#a9cfd6',
      margin: 26,
      scatterKinds: ['star', 'starLine', 'd20', 'twinkle', 'dot'],
      scatterAmount: 18,
      scatterSpread: 70,
      seed: 21,
      pen: 7,
    },
    put: [
      A('devil', 215, 265, 68),
      A('angel', 1270, 270, 68),
      T('跑團招募中', 742, 215, 128, { font: 'round', wobble: true }),
      T('新手歡迎', 742, 345, 62, { font: 'round' }),
    ],
  },
  greeting: {
    name: '賀卡',
    set: {
      size: 'tall',
      color: '#f6c9ae',
      scatterKinds: ['flower', 'heart', 'dot', 'twinkle'],
      scatterAmount: 18,
      scatterSpread: 40,
      seed: 22,
    },
    put: [
      A('unicorn', 450, 660, 112, { hold: 'bouquet' }),
      T('謝謝你', 450, 280, 130, { font: 'hand', wobble: true }),
    ],
  },
} satisfies Record<string, Scene>;
export type SceneId = keyof typeof SCENES;
export const SCENE_IDS = Object.keys(SCENES) as SceneId[];

/** 套範本：整張換掉，檔名留著；sameIds 給縮圖用（每次畫都一樣） */
export function sceneDoc(id: SceneId, name = '蠟筆插圖', sameIds = false): ArtDoc {
  const s: Scene = SCENES[id];
  return {
    ...emptyDoc(),
    ...s.set,
    name,
    objs: s.put.map(([t, label, at], i): Obj => {
      const o = make(structuredClone(t), label, at);
      return sameIds ? { ...o, id: `${id}${i}` } : o;
    }),
  };
}

/* ---------- 隨機 ---------- */

/** 主色、第二色、耳朵裡與腮紅 */
export const COATS: readonly (readonly [string, string, string, string])[] = [
  ['奶油', '#fff6ea', '#f2c79a', '#f3a097'],
  ['蜂蜜', '#f7c98f', '#fff4e4', '#ef9184'],
  ['可可', '#c99b7c', '#f8e3c8', '#e58f85'],
  ['灰藍', '#b9c9dc', '#fbfaf6', '#f2a8a4'],
  ['薄荷', '#bfe0d0', '#fbfbe8', '#f2a097'],
  ['藤紫', '#cdbfe6', '#fbf3dc', '#ee9bb0'],
  ['櫻粉', '#f9cfd2', '#fff7f0', '#ee8f96'],
  ['檸檬', '#fbe39a', '#fffaf0', '#f3a07c'],
  ['炭灰', '#7e7785', '#f5ead8', '#ea9a96'],
  ['草綠', '#b9d79c', '#f7f6d8', '#f0a08c'],
];
const PAINTS = [
  '#e8756a',
  '#f0a45f',
  '#f2c561',
  '#8fb87f',
  '#7fb3c9',
  '#7f93c9',
  '#b09ad6',
  '#ea93a8',
  '#fffaf0',
  '#8b7166',
];
export function randomLook(seed: number): Look {
  const r = createRandom(`crayon-look-${seed}`);
  const maybe = <V extends string>(ids: readonly V[], chance: number, none: V): V =>
    r.next() < chance ? r.pick(ids) : none;
  const human = r.next() < 0.25;
  const coat = r.pick(COATS);
  const hold = r.next() < 0.45 ? r.pick(ITEM_IDS) : 'none';
  const hat = maybe(HAT_IDS, 0.55, 'none');
  return look({
    body: human ? 'bean' : r.pick(BODY_IDS),
    ears: human ? maybe(EAR_IDS, 0.3, 'none') : r.pick(EAR_IDS),
    tail: maybe(TAIL_IDS, human ? 0.15 : 0.7, 'none'),
    pattern: human ? 'none' : maybe(PATTERN_IDS, 0.6, 'none'),
    hair: human ? r.pick(HAIR_IDS.filter((v) => v !== 'none')) : 'none',
    eyes: r.next() < 0.5 ? 'dot' : r.pick(EYE_IDS.filter((v) => v !== 'oneeye' && v !== 'cross')),
    mouth: r.pick(MOUTH_IDS.filter((v) => v !== 'none')),
    nose: human
      ? 'none'
      : r.pick(['none', 'none', 'pink', 'dot', 'whisker', 'bear', 'beak'] as const),
    blush: r.next() < 0.75 ? 'round' : r.pick(BLUSH_IDS),
    hat,
    neck: maybe(NECK_IDS, 0.45, 'none'),
    wear: human ? r.pick(WEAR_IDS.filter((v) => v !== 'none')) : maybe(WEAR_IDS, 0.25, 'none'),
    hold,
    main: human ? r.pick(['#fde4d0', '#f7d3b8', '#e2b18e', '#c08a68']) : coat[1],
    second: coat[2],
    pink: coat[3],
    hairColor: r.pick([
      '#a5785c',
      '#6d5a5c',
      '#e3bd7f',
      '#b7a0d8',
      '#8fb0d0',
      '#e79aa4',
      '#d98c5f',
      '#efe3d2',
    ]),
    hatColor: r.pick(PAINTS),
    neckColor: r.pick(PAINTS),
    wearColor: r.pick(PAINTS),
  });
}
