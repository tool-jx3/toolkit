/** 範本與質感、配色：全部是本站自己配的 */
import type { SlimeDoc } from './model';

type Look = SlimeDoc['look'];
type Face = Look['face'];
/** 只寫和預設不同的 */
export interface SampleData {
  title: string;
  look: Partial<Omit<Look, 'face'>> & { face?: Partial<Face> };
  feel?: Partial<SlimeDoc['feel']>;
  move?: SlimeDoc['move'];
}
export interface Sample {
  id: string;
  name: string;
  description: string;
  data: SampleData;
}

/** 質感：只動這幾個數字，顏色不變 */
export type Skin = Pick<
  Look,
  'clear' | 'gloss' | 'metal' | 'pearl' | 'glow' | 'sparkle' | 'bubbles'
>;
const skin = (
  clear: number,
  gloss: number,
  over: Partial<Omit<Skin, 'clear' | 'gloss'>> = {},
): Skin => ({ clear, gloss, metal: 0, pearl: 0, glow: 0, sparkle: 0, bubbles: 0, ...over });
export const SKINS = {
  jelly: skin(72, 82, { bubbles: 22 }),
  slime: skin(56, 96, { bubbles: 46 }),
  water: skin(98, 100, { bubbles: 14 }),
  candy: skin(84, 62, { sparkle: 14 }),
  mochi: skin(0, 14),
  pudding: skin(16, 66),
  rubber: skin(0, 78),
  ice: skin(90, 90, { sparkle: 34, bubbles: 40 }),
  metal: skin(0, 94, { metal: 100 }),
  pearl: skin(46, 86, { pearl: 92 }),
  galaxy: skin(38, 84, { sparkle: 100, glow: 6 }),
  lava: skin(16, 50, { glow: 46 }),
  ghost: skin(92, 56, { glow: 12 }),
} satisfies Record<string, Skin>;
export type SkinId = keyof typeof SKINS;
export const SKIN_IDS = Object.keys(SKINS) as SkinId[];

export const COLORS: readonly [name: string, a: string, b: string][] = [
  ['草綠', '#5fd36a', '#f5e36b'],
  ['水藍', '#4fb4f0', '#d8f4ff'],
  ['櫻花', '#ffb3c7', '#fff1f4'],
  ['葡萄', '#8a63e0', '#e59af0'],
  ['蜜柑', '#ff9a3d', '#ffe08a'],
  ['莓果', '#e8395c', '#ffb0bd'],
  ['檸檬', '#ffd93d', '#fff8c9'],
  ['薄荷', '#6fdcc0', '#f1fff6'],
  ['毒沼', '#a4d42a', '#5a2f7a'],
  ['深海', '#1f4fa8', '#3fd3d0'],
  ['焦糖', '#ffd97a', '#7a3a12'],
  ['血漿', '#a8142a', '#2a0a14'],
  ['夜空', '#2b3190', '#b04ad0'],
  ['牛奶', '#fff6ea', '#e8c9a8'],
  ['墨汁', '#2c2f3a', '#7f8aa8'],
  ['銀', '#cfd8e6', '#8aa0c0'],
];

export const SAMPLES: readonly Sample[] = [
  {
    id: 'meadow',
    name: '草原史萊姆',
    description: '最常見的那一種。新手村外面到處都是。',
    data: { title: '草原史萊姆', look: {}, move: 'bounce' },
  },
  {
    id: 'drop',
    name: '水滴史萊姆',
    description: '住在水邊，尖尖的頭會晃。',
    data: {
      title: '水滴史萊姆',
      look: {
        body: 'drop',
        colorA: '#3fb0f0',
        colorB: '#d8f4ff',
        ...SKINS.jelly,
        face: { eyes: 'sparkle', iris: '#7fe0ff', mouth: 'cat', color: '#16304a' },
        backA: '#e8f3fb',
        backB: '#b9dcf2',
      },
      move: 'sway',
    },
  },
  {
    id: 'king',
    name: '史萊姆王',
    description: '戴著王冠，誰摸牠都不高興。',
    data: {
      title: '史萊姆王',
      look: {
        body: 'dome',
        wide: 1.18,
        colorA: '#4a7df0',
        colorB: '#a9c8ff',
        ...SKINS.slime,
        hat: 'crown',
        face: { eyes: 'half', mouth: 'line', cheek: 'none', color: '#141c3a', size: 58 },
        backA: '#eee9fb',
        backB: '#c8bdf0',
      },
      feel: { firm: 48, sag: 34 },
      move: 'breathe',
    },
  },
  {
    id: 'pudding',
    name: '焦糖布丁',
    description: '一碰就晃，好像很好吃。',
    data: {
      title: '焦糖布丁',
      look: {
        body: 'pudding',
        colorA: '#ffd97a',
        colorB: '#7a3a12',
        pattern: 'drip',
        amount: 36,
        ...SKINS.pudding,
        hat: 'cherry',
        hatColor: '#d8203a',
        face: { eyes: 'smile', mouth: 'cat', color: '#4a2410' },
        light: 'warm',
        backA: '#fff4e2',
        backB: '#f6d9a8',
      },
      feel: { firm: 34, damp: 18 },
      move: 'jiggle',
    },
  },
  {
    id: 'mochi',
    name: '貓耳麻糬',
    description: '軟軟白白的，會被捏臉。',
    data: {
      title: '貓耳麻糬',
      look: {
        body: 'cat',
        colorA: '#fff3ef',
        colorB: '#ffc2cf',
        pattern: 'fade',
        amount: 30,
        ...SKINS.mochi,
        face: {
          eyes: 'sleepy',
          mouth: 'cat',
          cheek: 'line',
          cheekColor: '#ff8aa0',
          color: '#5a3540',
        },
        backA: '#ffe9ee',
        backB: '#ffd0da',
      },
      feel: { firm: 26, damp: 42, sag: 36 },
      move: 'poked',
    },
  },
  {
    id: 'swallow',
    name: '吞了劍的方塊',
    description: '地下城走廊裡的透明方塊，上一個冒險者還在裡面。',
    data: {
      title: '吞了劍的方塊',
      look: {
        body: 'cube',
        colorA: '#7fd8a8',
        colorB: '#d6ffe6',
        ...SKINS.water,
        bubbles: 46,
        core: 'sword',
        coreSize: 128,
        face: { eyes: 'none', mouth: 'none', cheek: 'none' },
        light: 'torch',
        backA: '#3a2f2c',
        backB: '#1c1718',
      },
      feel: { firm: 44, damp: 26 },
      move: 'sway',
    },
  },
  {
    id: 'eyeball',
    name: '獨眼凝膠怪',
    description: '一直盯著你看。',
    data: {
      title: '獨眼凝膠怪',
      look: {
        body: 'puddle',
        tall: 1.25,
        colorA: '#8f58cc',
        colorB: '#48d08a',
        pattern: 'spots',
        amount: 28,
        ...SKINS.slime,
        face: {
          eyes: 'one',
          mouth: 'teeth',
          cheek: 'none',
          iris: '#e0b02a',
          color: '#1a0f22',
          size: 64,
        },
        light: 'magic',
        backA: '#2c2342',
        backB: '#120e1e',
      },
      move: 'breathe',
    },
  },
  {
    id: 'lava',
    name: '岩漿怪',
    description: '不要用手戳。',
    data: {
      title: '岩漿怪',
      look: {
        body: 'devil',
        colorA: '#8a1606',
        colorB: '#ffae1f',
        pattern: 'swirl',
        amount: 46,
        ...SKINS.lava,
        face: { eyes: 'angry', mouth: 'fang', cheek: 'none', color: '#1d0705' },
        light: 'torch',
        backA: '#33191a',
        backB: '#120a0c',
      },
      feel: { firm: 56 },
      move: 'cheer',
    },
  },
  {
    id: 'metal',
    name: '液態金屬',
    description: '很稀有，看到人就跑。',
    data: {
      title: '液態金屬',
      look: {
        body: 'drop',
        wide: 0.94,
        colorA: '#cfd8e6',
        colorB: '#8aa0c0',
        ...SKINS.metal,
        face: { eyes: 'tall', mouth: 'grin', cheek: 'none', color: '#141a26' },
        backA: '#dfe6ee',
        backB: '#9fb0c4',
      },
      feel: { firm: 66, damp: 14 },
      move: 'hops',
    },
  },
  {
    id: 'ghost',
    name: '走廊的幽靈',
    description: '半透明的，後面的東西看得見。',
    data: {
      title: '走廊的幽靈',
      look: {
        body: 'ghost',
        colorA: '#cfe4ff',
        colorB: '#8fb4ff',
        pattern: 'fade',
        amount: 30,
        ...SKINS.ghost,
        face: { eyes: 'hollow', mouth: 'ooh', cheek: 'none', iris: '#d8f6ff', color: '#1c2440' },
        light: 'moon',
        shadow: 30,
        backA: '#2a3558',
        backB: '#0e1426',
      },
      feel: { firm: 22, damp: 38, sag: 6 },
      move: 'breathe',
    },
  },
  {
    id: 'galaxy',
    name: '星空凝膠',
    description: '從外面掉下來的，看久了會忘記自己在哪裡。',
    data: {
      title: '星空凝膠',
      look: {
        body: 'octopus',
        colorA: '#2b3190',
        colorB: '#b04ad0',
        pattern: 'swirl',
        amount: 44,
        ...SKINS.galaxy,
        face: { eyes: 'three', mouth: 'none', cheek: 'none', iris: '#58e0ff', color: '#0b0c24' },
        light: 'magic',
        backA: '#1c1c3c',
        backB: '#08081a',
      },
      move: 'sway',
    },
  },
  {
    id: 'bones',
    name: '酸液池',
    description: '裡面有骨頭，還有一把鑰匙的傳聞。',
    data: {
      title: '酸液池',
      look: {
        body: 'puddle',
        wide: 1.05,
        tall: 1.2,
        colorA: '#b4dc2c',
        colorB: '#f2ffb0',
        ...SKINS.water,
        bubbles: 80,
        core: 'bones',
        coreSize: 120,
        face: { eyes: 'none', mouth: 'none', cheek: 'none' },
        light: 'cool',
        backA: '#2f3a30',
        backB: '#141a16',
      },
      feel: { firm: 18, damp: 30, sag: 40 },
      move: 'breathe',
    },
  },
  {
    id: 'bear',
    name: '熊熊軟糖',
    description: '有水果味。',
    data: {
      title: '熊熊軟糖',
      look: {
        body: 'bear',
        colorA: '#ff5468',
        colorB: '#ffd0a8',
        ...SKINS.candy,
        face: { eyes: 'dot', mouth: 'small', cheek: 'none', color: '#5a0f1e', size: 40 },
        backA: '#fff0ec',
        backB: '#ffd6cc',
      },
      feel: { firm: 58, damp: 24 },
      move: 'cheer',
    },
  },
  {
    id: 'bunny',
    name: '兔耳果凍',
    description: '耳朵會跟著甩。',
    data: {
      title: '兔耳果凍',
      look: {
        body: 'bunny',
        colorA: '#ffa6c4',
        colorB: '#fff1f6',
        ...SKINS.jelly,
        hat: 'ribbon',
        hatColor: '#e8506e',
        face: { eyes: 'sparkle', iris: '#ff7fa8', mouth: 'smile', color: '#5a1f38' },
        backA: '#fdeef4',
        backB: '#f8cfe0',
      },
      feel: { firm: 30, damp: 16 },
      move: 'hops',
    },
  },
  {
    id: 'mushroom',
    name: '菇菇怪',
    description: '傘很有彈性，跳上去會彈起來。',
    data: {
      title: '菇菇怪',
      look: {
        body: 'mushroom',
        colorA: '#f6e6cc',
        colorB: '#e2483a',
        pattern: 'fade',
        amount: 42,
        ...SKINS.rubber,
        face: { eyes: 'shine', mouth: 'open', color: '#3a2018' },
        light: 'sunset',
        backA: '#f8e3d6',
        backB: '#d8a99a',
      },
      feel: { firm: 40 },
      move: 'squash',
    },
  },
  {
    id: 'pearl',
    name: '許願珍珠',
    description: '聽說戳對地方就會實現願望。',
    data: {
      title: '許願珍珠',
      look: {
        body: 'heart',
        colorA: '#f4e6ff',
        colorB: '#c8f0ff',
        ...SKINS.pearl,
        core: 'star',
        coreColor: '#ffd34d',
        coreSize: 72,
        hat: 'halo',
        hatColor: '#ffe27a',
        face: { eyes: 'none', mouth: 'none', cheek: 'none' },
        backA: '#f6f1ff',
        backB: '#dccff4',
      },
      move: 'breathe',
    },
  },
];
