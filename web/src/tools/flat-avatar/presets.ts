/** 配色與範例的人（都是本站自己想的） */
import type { Frame, Hand, Sticker } from './model';
import type { Colors, Look } from './parts';

export interface Palette {
  id: string;
  name: string;
  colors: Colors;
}
const make = (id: string, name: string, list: string): Palette => {
  const [
    skin,
    hair,
    shade,
    streak,
    line,
    eyeL,
    eyeR,
    pupil,
    mouth,
    cloth,
    cloth2,
    gear,
    gear2,
    accent,
    back,
    ring,
  ] = list.split(' ');
  return {
    id,
    name,
    colors: {
      skin,
      hair,
      shade,
      streak,
      line,
      eyeL,
      eyeR,
      pupil,
      mouth,
      cloth,
      cloth2,
      gear,
      gear2,
      accent,
      back,
      ring,
      edge: '#fffbf8',
    } as Colors,
  };
};
/* 膚 髮 髮影 挑染 線 左眼 右眼 瞳 嘴 衣 衣2 配件 配件2 點綴 底 框 */
export const PALETTES: readonly Palette[] = [
  make(
    'sea',
    '海風',
    '#ffeee2 #e6effd #aecbee #8f86dd #333a52 #8d83e0 #8d83e0 #fffdfb #f893a6 #4d5878 #7f8fc0 #3a435e #2b3247 #ffd98f #6f8ecb #5f7ebd',
  ),
  make(
    'milk',
    '奶茶',
    '#ffeedd #e8ddd4 #b69c8c #e8bd86 #8f7466 #e2ad62 #e2ad62 #fffdfb #f58fa3 #4a4a5c #8a7a86 #5a5468 #3a394a #e8bd86 #8fb3c9 #7aa0b8',
  ),
  make(
    'ember',
    '餘燼',
    '#ffeee0 #a8abb8 #5d616e #e2813c #363a48 #c22338 #c22338 #f0913f #e0626c #3c404f #c8323f #474c5c #282c36 #f0913f #e8b04c #d5983a',
  ),
  make(
    'berry',
    '莓果',
    '#ffece2 #ff86a5 #d14e7b #ffd1e4 #5a2c4c #4fb6d8 #4fb6d8 #fffdfb #e8547a #fff3f6 #ffb0c8 #7a3a5e #5a2c4c #ffcf5c #9ed7d3 #7cc2be',
  ),
  make(
    'honey',
    '蜂蜜',
    '#fff0e2 #ffdf9f #d9a06c #fff3cf #3a3442 #8fd0e6 #8fd0e6 #fffdfb #f98fa6 #37394a #6c6f8c #37394a #b89a86 #ff9f7a #7d9bd6 #6886c4',
  ),
  make(
    'night',
    '夜色',
    '#ffeee2 #3a3750 #232133 #7a5cc0 #1f1d2c #b195ee #b195ee #2b2440 #e27a92 #2c3140 #6d5a9e #2f3543 #242734 #8a4fd0 #7f93d8 #6a7dc6',
  ),
  make(
    'forest',
    '森林',
    '#f6dcc4 #7fa36b #4e7450 #d9c56a #2e3f35 #d8953a #d8953a #fffdfb #dc7a70 #5d6b48 #b59c62 #6b5236 #3f3426 #e4b84e #d7e0b4 #b9c88e',
  ),
  make(
    'brick',
    '紅磚',
    '#f3cfb0 #b5563a #7d3429 #f0a65e #44222a #4f9a86 #4f9a86 #fffdfb #c94f52 #e9dcc4 #9c4a3a #5b3a33 #3b2730 #e9b04a #83b5ac #679d94',
  ),
  make(
    'mint',
    '薄荷',
    '#fff0e6 #a9e3d3 #62b5ab #ffc7d9 #2f5058 #f08aa8 #f08aa8 #fffdfb #f58a9c #fdfaf2 #8fd3c6 #f7f7f2 #4a7a80 #ff9fbd #ffd6de #f8b7c5',
  ),
  make(
    'ink',
    '水墨',
    '#f7ece2 #4a4e55 #2b2e34 #c9ccd2 #1f2226 #8b939c #8b939c #fffdfb #d77b78 #33383e #7a818a #30353b #565d66 #c8483f #c5ccd3 #a5aeb7',
  ),
  make(
    'grape',
    '葡萄汽水',
    '#ffece6 #c9a6f2 #8a68c9 #7de3e0 #41306b #3fc0c4 #f58ac0 #fffdfb #ef6f98 #5b4596 #a98be0 #5b4596 #3a2d66 #7de3e0 #ffe08f #f4c961',
  ),
  make(
    'dusk',
    '曬黑',
    '#c98f68 #f4ead8 #c7b290 #ff8f5e #4a2d2a #58c0b0 #58c0b0 #fff8ee #c24f55 #2f5d73 #e9c069 #2f5d73 #24404f #ff8f5e #f4a582 #e48a64',
  ),
];

export interface Sample {
  name: string;
  palette: string;
  look: Partial<Look>;
  colors?: Partial<Colors>;
  frame?: Partial<Frame>;
  hand?: Partial<Hand>;
  stickers?: readonly (Pick<Sticker, 'kind'> & Partial<Sticker>)[];
}
export const SAMPLES: readonly Sample[] = [
  {
    name: '海邊的店員',
    palette: 'sea',
    look: {
      lash: 'bold',
      bangs: 'swept',
      side: 'long',
      backHair: 'bob',
      hat: 'beret',
      clothes: 'sailor',
      marks: ['blush'],
    },
    frame: { zoom: 134, x: 430, y: 500, tilt: -8, turn: 24 },
    stickers: [
      { kind: 'butterfly', x: 772, y: 610, size: 120, rotate: 16, color: '#ff5c86' },
      { kind: 'butterfly', x: 690, y: 730, size: 86, rotate: -20, color: '#ff5c86' },
    ],
  },
  {
    name: '早起的偵探',
    palette: 'milk',
    look: {
      eyeR: 'closed',
      bangs: 'curtain',
      side: 'long',
      backHair: 'long',
      hat: 'fedora',
      clothes: 'coat',
      neck: 'ribbon',
    },
    frame: { zoom: 122, x: 470, y: 530, tilt: 7, turn: -14 },
    hand: { kind: 'point', x: 170, y: 560, size: 96, rotate: 8, glove: true },
  },
  {
    name: '放火的人',
    palette: 'ember',
    look: {
      lash: 'sharp',
      eyeL: 'glare',
      eyeR: 'glare',
      brow: 'angry',
      mouth: 'none',
      bangs: 'center',
      side: 'long',
      backHair: 'wolf',
      wear: 'blackmask',
      clothes: 'coat',
    },
    frame: { zoom: 150, x: 400, y: 460, tilt: 4, turn: -30 },
    stickers: [{ kind: 'fire', x: 706, y: 590, size: 200, rotate: 6, color: '#ee7f35' }],
  },
  {
    name: '點心鋪的女兒',
    palette: 'honey',
    look: {
      lash: 'cat',
      mouth: 'open',
      bangs: 'full',
      side: 'curl',
      backHair: 'twin',
      gear: 'sidebow',
      clothes: 'ruffle',
      marks: ['mole'],
      streak: true,
    },
    frame: { zoom: 124, x: 440, y: 500, tilt: 6, turn: -20 },
  },
  {
    name: '暗巷情報商',
    palette: 'night',
    look: {
      lash: 'cat',
      pupil: 'slit',
      eyeL: 'half',
      eyeR: 'half',
      mouth: 'smirk',
      bangs: 'oneeye',
      side: 'long',
      backHair: 'long',
      gear: 'pins',
      clothes: 'fur',
      neck: 'choker',
      streak: true,
      brow: 'flat',
    },
    frame: { zoom: 140, x: 420, y: 480, tilt: -10, turn: 34 },
    stickers: [{ kind: 'stitch', x: 790, y: 520, size: 130, rotate: 8, color: '#2b2440' }],
  },
  {
    name: '森林的弓手',
    palette: 'forest',
    look: {
      ear: 'elf',
      lash: 'soft',
      bangs: 'middle',
      side: 'none',
      backHair: 'braids',
      mouth: 'smile',
      clothes: 'cape',
      neck: 'none',
      gear: 'flower',
      marks: ['freckles'],
    },
    frame: { zoom: 112, x: 460, y: 470, tilt: -4, turn: 12 },
  },
  {
    name: '哭出來的新人',
    palette: 'mint',
    look: {
      eyeL: 'closed',
      eyeR: 'closed',
      brow: 'worried',
      mouth: 'wobble',
      bangs: 'blunt',
      side: 'blunt',
      backHair: 'bob',
      hat: 'nurse',
      clothes: 'shirt',
      marks: ['blush', 'tears'],
    },
    frame: { zoom: 134, x: 440, y: 500, tilt: 9 },
  },
  {
    name: '港口的打手',
    palette: 'brick',
    look: {
      face: 'soft',
      ear: 'human',
      lash: 'bold',
      bangs: 'spiky',
      side: 'none',
      backHair: 'short',
      mouth: 'grin',
      brow: 'angry',
      marks: ['scar', 'plaster'],
      clothes: 'suit',
    },
    frame: { zoom: 124, x: 470, y: 490, tilt: -7, turn: -26, eyeSize: 88 },
    hand: { kind: 'fist', x: 190, y: 690, size: 118, rotate: 10 },
  },
  {
    name: '便利商店的魔女',
    palette: 'grape',
    look: {
      lash: 'spiky',
      pupil: 'star',
      mouth: 'cat',
      bangs: 'full',
      side: 'tied',
      backHair: 'wavy',
      hat: 'witch',
      clothes: 'cape',
      marks: ['blush'],
      streak: true,
    },
    frame: { zoom: 108, x: 440, y: 580, tilt: -6, turn: 14 },
    stickers: [
      { kind: 'sparkle', x: 776, y: 560, size: 110, color: '#fff3b8' },
      { kind: 'sparkle', x: 716, y: 676, size: 66, color: '#fff3b8' },
    ],
  },
  {
    name: '神社的狐狸',
    palette: 'berry',
    look: {
      lash: 'droop',
      eyeL: 'happy',
      eyeR: 'happy',
      mouth: 'fang',
      brow: 'short',
      bangs: 'blunt',
      side: 'long',
      backHair: 'long',
      horn: 'fox',
      clothes: 'kimono',
      neck: 'bell',
    },
    frame: { zoom: 108, x: 450, y: 540, tilt: 8 },
    hand: { kind: 'wave', x: 196, y: 640, size: 96, rotate: -8 },
  },
  {
    name: '沙漠的領航員',
    palette: 'dusk',
    look: {
      lash: 'soft',
      mouth: 'laugh',
      bangs: 'choppy',
      side: 'outward',
      backHair: 'pony',
      gear: 'goggles',
      clothes: 'hoodie',
      neck: 'scarf',
      brow: 'raised',
    },
    frame: { zoom: 116, x: 410, y: 510, tilt: -9, turn: 22 },
  },
  {
    name: '值夜班的人',
    palette: 'ink',
    look: {
      face: 'slim',
      ear: 'human',
      lash: 'sharp',
      eyeL: 'half',
      eyeR: 'half',
      mouth: 'small',
      bangs: 'swept',
      side: 'short',
      backHair: 'short',
      wear: 'square',
      gear: 'headphones',
      clothes: 'turtleneck',
      brow: 'flat',
    },
    frame: { zoom: 130, x: 450, y: 490, tilt: 5, turn: -20, eyeSize: 90 },
    stickers: [{ kind: 'dash', x: 176, y: 700, size: 110, color: '#565d66', behind: true }],
  },
];
