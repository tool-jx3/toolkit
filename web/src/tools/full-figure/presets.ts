/** 配色、整套衣服、表情與範例的人（都是本站自己想的） */
import type { Look } from '@/core/flat/parts';
import type { Wear } from './art';
import type { Colors, MoreColorId } from './kit';

/** 人的顏色 */
export const HEAD_COLORS = [
  'skin',
  'hair',
  'shade',
  'streak',
  'line',
  'eyeL',
  'eyeR',
  'pupil',
  'mouth',
] as const;
/** 衣服與東西的顏色 */
export const WEAR_COLORS = [
  'cloth',
  'cloth2',
  'outer',
  'outer2',
  'bottom',
  'bottom2',
  'shoes',
  'socks',
  'gear',
  'gear2',
  'accent',
  'metal',
  'item',
] as const satisfies readonly (MoreColorId | keyof Colors)[];
export type HeadColorId = (typeof HEAD_COLORS)[number];
export type WearColorId = (typeof WEAR_COLORS)[number];
export interface Palette<K extends string> {
  id: string;
  name: string;
  colors: Record<K, string>;
}
const maker =
  <K extends string>(keys: readonly K[]) =>
  (id: string, name: string, list: string): Palette<K> => {
    const v = list.split(' ');
    return {
      id,
      name,
      colors: Object.fromEntries(keys.map((k, i) => [k, v[i]])) as Record<K, string>,
    };
  };
const head = maker(HEAD_COLORS);
const wear = maker(WEAR_COLORS);

/* 膚 髮 髮影 挑染 線 左眼 右眼 瞳 嘴 */
export const HEADS: readonly Palette<HeadColorId>[] = [
  head('sky', '天藍', '#ffeee2 #e6effd #aecbee #8f86dd #333a52 #8d83e0 #8d83e0 #fffdfb #f893a6'),
  head('black', '黑髮', '#fdeadb #3d3b4c #272533 #6f7fb8 #22202c #7a5a48 #7a5a48 #fffdfb #e58a8f'),
  head('brown', '栗子', '#ffeadb #9a6448 #6c4133 #d9a06c #47302a #6f9a68 #6f9a68 #fffdfb #e98a8a'),
  head('blond', '金髮', '#fff0e2 #ffdf9f #d9a06c #fff3cf #4a3a42 #6fb4dc #6fb4dc #fffdfb #f98fa6'),
  head('silver', '銀髮', '#ffeee4 #dfe2ea #a4a9ba #8f97b0 #3a3d4e #c8455a #c8455a #ffd9d0 #e27a86'),
  head('rose', '玫瑰', '#ffece2 #ff9db5 #d5668a #ffd6e4 #5a2c4c #4fb6d8 #4fb6d8 #fffdfb #e8547a'),
  head('red', '紅髮', '#ffe9da #d2563f #963431 #f3a35c #4a2230 #d99a35 #d99a35 #fffdfb #d9595c'),
  head('moss', '苔綠', '#f8e2cb #86a873 #557a56 #d9c56a #2e3f35 #d8953a #d8953a #fffdfb #dc7a70'),
  head('violet', '紫藤', '#ffece8 #b9a0ea #7e62bb #f0b7e0 #3c2f62 #e0a43c #e0a43c #fffdfb #e8709a'),
  head('dusk', '曬黑', '#c98f68 #f4ead8 #c7b290 #ff8f5e #4a2d2a #58c0b0 #58c0b0 #fff8ee #b8444b'),
  head('cocoa', '可可', '#8f5f46 #35282c #20171c #a8573f #1d1418 #c98a3c #c98a3c #fff3e4 #a83e48'),
  head('olive', '橄欖', '#e2b48c #54433a #382b27 #a87b52 #2c201e #5d8a72 #5d8a72 #fffdfb #c4585a'),
  head('odd', '異色瞳', '#ffeae4 #474459 #2b2938 #d8dbe8 #22202e #e0b23c #5a9be0 #fffdfb #e2728a'),
  head('mint', '薄荷', '#fff0e6 #a9e3d3 #62b5ab #ffc7d9 #2f5058 #f08aa8 #f08aa8 #fffdfb #f58a9c'),
];
/* 上衣 上衣2 外套 外套2 下身 下身2 鞋 襪 配件 配件2 點綴 金屬 手上的 */
export const WARDROBES: readonly Palette<WearColorId>[] = [
  wear(
    'campus',
    '校園',
    '#fbfaf6 #3f5a92 #3c4a72 #d8b45c #4a5b86 #dfe6f4 #5c3b34 #30364f #39405c #6b4a3a #d9505c #cfd5df #6b4a3a',
  ),
  wear(
    'street',
    '街頭',
    '#f4c84e #33363f #3b4556 #f0f2f5 #4c6b99 #dfe8f4 #e05a4a #f7f5f0 #2f333d #596273 #45b0a5 #cdd3dc #33363f',
  ),
  wear(
    'noir',
    '偵探',
    '#f3eee2 #8a6b4f #8d7152 #5f4836 #4b4038 #c8b391 #4a3128 #7b6a58 #4a3128 #6c4c3a #a33b3f #d9b767 #6b4632',
  ),
  wear(
    'knight',
    '騎士',
    '#40507c #e2c26c #32447a #e2c26c #5a6170 #c5cbd8 #5e4433 #e5e0d6 #4a3a34 #6b4d3c #c23f4c #cdd4e0 #3b4f8a',
  ),
  wear(
    'forest',
    '森林',
    '#ece3cb #8a9f5c #5a7a4c #c9b06a #7a5f45 #d8c79c #5a3f2e #d8ccb0 #5e4330 #7a5a3e #d98a3f #c9c2ae #6f8a4a',
  ),
  wear(
    'mage',
    '法師',
    '#e9e4f4 #9a83cf #4b3b7a #d9b75c #39305c #8b76c4 #3a2c44 #5d4a8a #3e3260 #5a4684 #5cc6d8 #dcc27a #5b4690',
  ),
  wear(
    'church',
    '聖職',
    '#fbfaf7 #d6b765 #fdfcf9 #d6b765 #e8e6ee #c9a85a #b89a5c #ffffff #d6b765 #8f7a4c #6aa6d8 #e2c878 #d6b765',
  ),
  wear(
    'gothic',
    '哥德',
    '#33303e #f3eff2 #2c2834 #a83248 #3a3644 #f3eff2 #26232c #f3eff2 #2c2834 #57505f #a83248 #c9ccd6 #7d2438',
  ),
  wear(
    'sweet',
    '甜點',
    '#fff6f4 #ffb8c8 #ffc4d2 #fffaf5 #ffd9df #ffffff #b5655c #fff6f4 #e0798f #b5655c #ff8fa8 #f0cf86 #ff9fb4',
  ),
  wear(
    'sakura',
    '和服',
    '#f7d4d9 #c6485c #45526e #ecc981 #6b3a56 #e8c26a #8a5a3a #fffdf8 #6b3a56 #8a5a3a #d9505c #dcc27a #c6485c',
  ),
  wear(
    'jade',
    '翡翠',
    '#2f8a78 #f1cf72 #f6efdc #2f8a78 #24403f #f1cf72 #2f2a2c #f6efdc #24403f #7a4a34 #d9483f #e2c46a #d9483f',
  ),
  wear(
    'office',
    '上班',
    '#f6f8fb #b4c3dc #3f4654 #5b6474 #3f4654 #6b7484 #2e2a2e #3a3f4a #2e2a2e #5a4138 #3f7fc4 #d3d8e0 #5a4138',
  ),
  wear(
    'sea',
    '海洋',
    '#fbfbf8 #3f74b8 #2f5c9a #f2e9d2 #35507e #ffffff #8a5a3c #fbfbf8 #8a5a3c #c99b5c #e0563f #d9be74 #3f9ab8',
  ),
  wear(
    'desert',
    '沙漠',
    '#efe0bd #c9793f #b9563c #ecc774 #d9bf8f #8c5236 #7a4a32 #e8d9b6 #7a4a32 #a8673f #3f9a94 #dcb65c #a84f38',
  ),
  wear(
    'ruin',
    '廢土',
    '#8c8a6e #4b4a3e #5c5a48 #a89a6c #6a5f50 #3f3d36 #3f352c #a8a08a #4a4034 #6b5a44 #d9763a #a9a9a4 #5a5648',
  ),
  wear(
    'neon',
    '霓虹',
    '#262a3c #35e0d0 #f0f2f8 #35e0d0 #2c3048 #ff4f9a #22253a #3a3f5c #35e0d0 #4a5070 #ff4f9a #aab4cc #ff4f9a',
  ),
  wear(
    'hospital',
    '診間',
    '#cfe3ec #7fb0c4 #fbfcfd #dfe7ec #5a7488 #a9c0cc #f1f3f5 #ffffff #5a7488 #7a8c9a #e0625c #cfd6dd #7fb0c4',
  ),
  wear(
    'hero',
    '英雄',
    '#d8433f #f6d25c #2f62b0 #f6d25c #2f4a86 #f6d25c #d8433f #ffffff #f6d25c #b8862f #ffffff #e8d58a #d8433f',
  ),
];

/* ---------- 整套衣服 ---------- */
export type Outfit = Pick<
  Wear,
  'top' | 'tucked' | 'outer' | 'bottom' | 'belt' | 'socks' | 'shoes' | 'gloves'
>;
export interface OutfitPreset {
  id: string;
  name: string;
  /** 適合的衣服配色（隨機時用） */
  palettes: readonly string[];
  wear: Outfit;
}
const set = (
  id: string,
  name: string,
  palettes: readonly string[],
  w: Partial<Outfit> & Pick<Outfit, 'top' | 'bottom' | 'shoes'>,
): OutfitPreset => ({
  id,
  name,
  palettes,
  wear: { tucked: false, outer: 'none', belt: 'none', socks: 'none', gloves: 'none', ...w },
});
export const OUTFITS: readonly OutfitPreset[] = [
  set('casual', '平常的衣服', ['street', 'office', 'sea'], {
    top: 'tee',
    bottom: 'jeans',
    shoes: 'sneakers',
  }),
  set('hoodie', '帽T', ['street', 'neon', 'ruin'], {
    top: 'hoodie',
    bottom: 'jogger',
    shoes: 'hightop',
  }),
  set('autumn', '秋天', ['noir', 'forest', 'office'], {
    top: 'turtleneck',
    bottom: 'midi',
    shoes: 'boots',
    outer: 'cardigan',
    socks: 'tights',
    tucked: true,
  }),
  set('sailor', '水手服', ['campus', 'sea'], {
    top: 'sailor',
    bottom: 'pleated',
    shoes: 'loafers',
    socks: 'knee',
  }),
  set('blazer', '西裝制服', ['campus', 'noir'], {
    top: 'shirt',
    bottom: 'slacks',
    shoes: 'loafers',
    outer: 'blazer',
    tucked: true,
  }),
  set('gakuran', '立領制服', ['gothic', 'office'], {
    top: 'gakuran',
    bottom: 'slacks',
    shoes: 'oxford',
  }),
  set('gym', '運動服', ['street', 'hero', 'campus'], {
    top: 'jersey',
    bottom: 'jogger',
    shoes: 'sneakers',
    socks: 'ankle',
  }),
  set('suit', '西裝', ['office', 'noir', 'gothic'], {
    top: 'vest',
    bottom: 'slacks',
    shoes: 'oxford',
    outer: 'suit',
    tucked: true,
  }),
  set('trench', '偵探', ['noir', 'office'], {
    top: 'vest',
    bottom: 'slacks',
    shoes: 'oxford',
    outer: 'trench',
    tucked: true,
    gloves: 'short',
  }),
  set('doctor', '醫師與研究員', ['hospital', 'office'], {
    top: 'shirt',
    bottom: 'slacks',
    shoes: 'loafers',
    outer: 'labcoat',
    tucked: true,
  }),
  set('biker', '騎士皮衣', ['gothic', 'neon', 'ruin'], {
    top: 'tank',
    bottom: 'slim',
    shoes: 'combat',
    outer: 'leather',
    belt: 'chain',
    gloves: 'fingerless',
  }),
  set('maid', '女僕', ['gothic', 'campus', 'sweet'], {
    top: 'maid',
    bottom: 'midi',
    shoes: 'mary',
    socks: 'tights',
    belt: 'ribbon',
    tucked: true,
  }),
  set('butler', '管家', ['gothic', 'office'], {
    top: 'vest',
    bottom: 'slacks',
    shoes: 'oxford',
    outer: 'tailcoat',
    gloves: 'cuffs',
    tucked: true,
  }),
  set('lolita', '蘿莉塔', ['sweet', 'gothic', 'sea'], {
    top: 'lolita',
    bottom: 'layered',
    shoes: 'mary',
    socks: 'knee',
    tucked: true,
  }),
  set('gown', '禮服', ['sweet', 'mage', 'church', 'gothic'], {
    top: 'offshoulder',
    bottom: 'bell',
    shoes: 'heels',
    gloves: 'long',
    tucked: true,
  }),
  set('kimono', '袴', ['sakura', 'mage', 'jade'], {
    top: 'kimono',
    bottom: 'hakama',
    shoes: 'geta',
    socks: 'tabi',
    tucked: true,
  }),
  set('haori', '羽織', ['sakura', 'gothic', 'noir'], {
    top: 'kimono',
    bottom: 'hakama',
    shoes: 'geta',
    socks: 'tabi',
    outer: 'haori',
    tucked: true,
  }),
  set('qipao', '旗袍', ['jade', 'sakura', 'gothic'], {
    top: 'qipao',
    bottom: 'midi',
    shoes: 'cloth',
    tucked: true,
  }),
  set('kungfu', '功夫', ['jade', 'gothic', 'office'], {
    top: 'tang',
    bottom: 'wide',
    shoes: 'cloth',
    belt: 'sash',
    gloves: 'bandage',
  }),
  set('knight', '全身鎧甲', ['knight', 'gothic', 'church'], {
    top: 'armor',
    bottom: 'greaves',
    shoes: 'sabatons',
    outer: 'cape',
    belt: 'swordbelt',
    gloves: 'gauntlet',
  }),
  set('soldier', '鎖子甲', ['knight', 'forest'], {
    top: 'chain',
    bottom: 'slim',
    shoes: 'boots',
    belt: 'belt',
    gloves: 'gauntlet',
  }),
  set('ranger', '遊俠', ['forest', 'ruin', 'desert'], {
    top: 'tunic',
    bottom: 'slim',
    shoes: 'boots',
    outer: 'hooded',
    belt: 'pouches',
    gloves: 'fingerless',
  }),
  set('mage', '法師', ['mage', 'church', 'gothic'], {
    top: 'tunic',
    bottom: 'long',
    shoes: 'pointy',
    outer: 'robe',
    belt: 'potions',
  }),
  set('cleric', '神官', ['church', 'mage'], {
    top: 'priest',
    bottom: 'long',
    shoes: 'boots',
    outer: 'capelet',
    belt: 'sash',
  }),
  set('priest', '神父', ['gothic', 'office'], {
    top: 'priest',
    bottom: 'slacks',
    shoes: 'oxford',
    outer: 'coat',
  }),
  set('rogue', '盜賊', ['gothic', 'ruin', 'desert'], {
    top: 'turtleneck',
    bottom: 'slim',
    shoes: 'tallboots',
    outer: 'hooded',
    belt: 'cross',
    gloves: 'fingerless',
  }),
  set('pirate', '海盜', ['sea', 'gothic', 'desert'], {
    top: 'blouse',
    bottom: 'cropped',
    shoes: 'boots',
    outer: 'uniform',
    belt: 'sash',
  }),
  set('officer', '軍官', ['knight', 'gothic', 'jade'], {
    top: 'shirt',
    bottom: 'slim',
    shoes: 'tallboots',
    outer: 'uniform',
    gloves: 'short',
    tucked: true,
  }),
  set('nomad', '旅人', ['desert', 'forest', 'ruin'], {
    top: 'tunic',
    bottom: 'pumpkin',
    shoes: 'boots',
    outer: 'poncho',
    belt: 'pouches',
  }),
  set('wasteland', '拾荒者', ['ruin', 'desert'], {
    top: 'rolled',
    bottom: 'cargo',
    shoes: 'combat',
    outer: 'vestfur',
    belt: 'holster',
    gloves: 'fingerless',
  }),
  set('cyber', '駭客', ['neon', 'gothic'], {
    top: 'bodysuit',
    bottom: 'cargo',
    shoes: 'hightop',
    outer: 'bomber',
    belt: 'holster',
    gloves: 'fingerless',
  }),
  set('magical', '魔法少女', ['sweet', 'sea', 'mage', 'hero'], {
    top: 'sailor',
    bottom: 'layered',
    shoes: 'wings',
    socks: 'over',
    gloves: 'short',
    belt: 'ribbon',
    tucked: true,
  }),
  set('mechanic', '修理工', ['street', 'ruin', 'sea'], {
    top: 'tee',
    bottom: 'overalls',
    shoes: 'combat',
    gloves: 'fingerless',
    tucked: true,
  }),
  set('barista', '店員', ['noir', 'office', 'forest'], {
    top: 'rolled',
    bottom: 'slacks',
    shoes: 'loafers',
    outer: 'apron',
    tucked: true,
  }),
  set('rain', '下雨天', ['street', 'sea', 'sweet'], {
    top: 'sweater',
    bottom: 'shorts',
    shoes: 'boots',
    outer: 'raincoat',
    socks: 'crew',
  }),
  set('winter', '冬天', ['campus', 'noir', 'gothic', 'church'], {
    top: 'sweater',
    bottom: 'slim',
    shoes: 'fur',
    outer: 'fur',
    gloves: 'short',
  }),
];

/* ---------- 表情 ---------- */
export type Face = Partial<Pick<Look, 'eyeL' | 'eyeR' | 'brow' | 'mouth' | 'marks'>>;
export const EXPRESSIONS = [
  { id: 'own', name: '平常', face: {} },
  { id: 'smile', name: '微笑', face: { eyeL: 'open', eyeR: 'open', brow: 'soft', mouth: 'smile' } },
  {
    id: 'laugh',
    name: '開心',
    face: { eyeL: 'happy', eyeR: 'happy', brow: 'soft', mouth: 'laugh', marks: ['blush'] },
  },
  {
    id: 'smug',
    name: '得意',
    face: { eyeL: 'half', eyeR: 'half', brow: 'raised', mouth: 'smirk' },
  },
  {
    id: 'wink',
    name: '眨眼',
    face: { eyeL: 'open', eyeR: 'happy', brow: 'soft', mouth: 'open', marks: ['blush'] },
  },
  {
    id: 'angry',
    name: '生氣',
    face: { eyeL: 'glare', eyeR: 'glare', brow: 'angry', mouth: 'shout' },
  },
  {
    id: 'annoyed',
    name: '不滿',
    face: { eyeL: 'glare', eyeR: 'glare', brow: 'angry', mouth: 'pout' },
  },
  {
    id: 'sad',
    name: '難過',
    face: { eyeL: 'half', eyeR: 'half', brow: 'worried', mouth: 'frown' },
  },
  {
    id: 'cry',
    name: '哭',
    face: {
      eyeL: 'teary',
      eyeR: 'teary',
      brow: 'worried',
      mouth: 'wobble',
      marks: ['tears', 'blush'],
    },
  },
  {
    id: 'surprised',
    name: '驚訝',
    face: { eyeL: 'wide', eyeR: 'wide', brow: 'raised', mouth: 'whistle' },
  },
  {
    id: 'scared',
    name: '害怕',
    face: { eyeL: 'wide', eyeR: 'wide', brow: 'worried', mouth: 'clench', marks: ['sweat'] },
  },
  {
    id: 'shy',
    name: '害羞',
    face: { eyeL: 'open', eyeR: 'open', brow: 'worried', mouth: 'small', marks: ['shy'] },
  },
  {
    id: 'troubled',
    name: '困擾',
    face: { eyeL: 'happy', eyeR: 'happy', brow: 'worried', mouth: 'wobble', marks: ['sweat'] },
  },
  {
    id: 'calm',
    name: '閉眼',
    face: { eyeL: 'closed', eyeR: 'closed', brow: 'flat', mouth: 'flat' },
  },
  {
    id: 'blank',
    name: '失神',
    face: { eyeL: 'blank', eyeR: 'blank', brow: 'flat', mouth: 'small', marks: ['tired'] },
  },
  {
    id: 'dizzy',
    name: '昏頭',
    face: { eyeL: 'spiral', eyeR: 'spiral', brow: 'worried', mouth: 'wobble', marks: ['sweat'] },
  },
] as const satisfies readonly { id: string; name: string; face: Face }[];
export type ExpressionId = (typeof EXPRESSIONS)[number]['id'];
export const EXPRESSION_IDS = EXPRESSIONS.map((e) => e.id) as readonly ExpressionId[];

/* ---------- 範例 ---------- */
export interface Sample {
  name: string;
  head: string;
  clothes: string;
  outfit: string;
  look: Partial<Look>;
  wear: Partial<Wear>;
  colors?: Partial<Colors>;
  turn?: number;
}
export const SAMPLES: readonly Sample[] = [
  {
    name: '見習法師',
    head: 'violet',
    clothes: 'mage',
    outfit: 'mage',
    turn: 14,
    look: {
      bangs: 'swept',
      side: 'long',
      backHair: 'none',
      hat: 'witch',
      mouth: 'open',
      marks: ['blush'],
      lash: 'doll',
    },
    wear: { armL: 'hip', armR: 'hold', itemR: 'staff', hairLength: 'waist', legs: 'stand' },
  },
  {
    name: '巷口的偵探',
    head: 'brown',
    clothes: 'noir',
    outfit: 'trench',
    turn: -18,
    look: {
      bangs: 'parted',
      side: 'short',
      backHair: 'short',
      hat: 'fedora',
      mouth: 'smirk',
      lash: 'sharp',
      brow: 'raised',
      neck: 'none',
    },
    wear: { body: 'man', armL: 'pocket', armR: 'hold', itemR: 'magnifier', legs: 'relax' },
  },
  {
    name: '王國的騎士',
    head: 'blond',
    clothes: 'knight',
    outfit: 'knight',
    look: {
      bangs: 'center',
      side: 'short',
      backHair: 'short',
      mouth: 'flat',
      lash: 'bold',
      brow: 'thick',
    },
    wear: {
      body: 'man',
      armL: 'relax',
      armR: 'hold',
      itemL: 'shield',
      itemR: 'sword',
      legs: 'wide',
      belt: 'belt',
    },
  },
  {
    name: '轉學生',
    head: 'black',
    clothes: 'campus',
    outfit: 'sailor',
    turn: -10,
    look: { bangs: 'full', side: 'hime', backHair: 'none', mouth: 'smile', lash: 'soft' },
    wear: {
      body: 'teen',
      armL: 'relax',
      armR: 'raise',
      itemL: 'briefcase',
      hairLength: 'waist',
      legs: 'close',
    },
  },
  {
    name: '森林的遊俠',
    head: 'moss',
    clothes: 'forest',
    outfit: 'ranger',
    turn: 20,
    look: {
      bangs: 'swept',
      side: 'braid',
      backHair: 'pony',
      ear: 'elf',
      mouth: 'smile',
      lash: 'cat',
    },
    wear: { body: 'slim', armL: 'hold', armR: 'hip', itemL: 'bow', pack: 'quiver', legs: 'relax' },
  },
  {
    name: '夜間的司祭',
    head: 'silver',
    clothes: 'church',
    outfit: 'cleric',
    look: {
      bangs: 'curtain',
      side: 'long',
      backHair: 'long',
      gear: 'none',
      mouth: 'small',
      lash: 'droop',
      neck: 'cross',
      eyeL: 'half',
      eyeR: 'half',
    },
    wear: { armL: 'chest', armR: 'hold', itemR: 'lantern', legs: 'close' },
  },
  {
    name: '宅邸的女僕',
    head: 'mint',
    clothes: 'gothic',
    outfit: 'maid',
    turn: 8,
    look: {
      bangs: 'blunt',
      side: 'blunt',
      backHair: 'bob',
      gear: 'maid',
      mouth: 'smile',
      lash: 'doll',
    },
    wear: { armL: 'relax', armR: 'carry', itemL: 'broom', itemR: 'cup', legs: 'close' },
  },
  {
    name: '廢墟拾荒者',
    head: 'olive',
    clothes: 'ruin',
    outfit: 'wasteland',
    turn: -22,
    look: {
      bangs: 'choppy',
      side: 'none',
      backHair: 'wolf',
      gear: 'goggles',
      mouth: 'grin',
      lash: 'thin',
      marks: ['plaster'],
    },
    wear: {
      body: 'big',
      armL: 'hold',
      armR: 'hip',
      itemL: 'hammer',
      pack: 'backpack',
      legs: 'wide',
    },
  },
  {
    name: '月下的吸血鬼',
    head: 'silver',
    clothes: 'gothic',
    outfit: 'butler',
    turn: 16,
    look: {
      bangs: 'slick',
      side: 'short',
      backHair: 'short',
      ear: 'elf',
      mouth: 'vampire',
      lash: 'sharp',
      pupil: 'slit',
      behind: 'devil',
    },
    wear: {
      body: 'man',
      armL: 'behind',
      armR: 'carry',
      itemR: 'glass',
      outer: 'cape',
      legs: 'cross',
    },
  },
  {
    name: '魔法少女',
    head: 'rose',
    clothes: 'sweet',
    outfit: 'magical',
    turn: -12,
    look: {
      bangs: 'full',
      side: 'curl',
      backHair: 'none',
      gear: 'sidebow',
      mouth: 'laugh',
      lash: 'doll',
      pupil: 'star',
      eyeR: 'happy',
    },
    wear: {
      body: 'teen',
      armL: 'hip',
      armR: 'up',
      itemR: 'magicwand',
      hairLength: 'twinlong',
      legs: 'step',
      pack: 'bigbow',
    },
  },
  {
    name: '大正的讀書人',
    head: 'black',
    clothes: 'sakura',
    outfit: 'kimono',
    turn: 10,
    look: {
      bangs: 'parted',
      side: 'wisp',
      backHair: 'none',
      gear: 'sidebow',
      wear: 'round',
      mouth: 'smile',
    },
    wear: {
      armL: 'hold',
      armR: 'relax',
      itemL: 'book',
      shoes: 'boots',
      hairLength: 'braidlong',
      legs: 'close',
    },
  },
  {
    name: '紅龍的後裔',
    head: 'red',
    clothes: 'desert',
    outfit: 'nomad',
    turn: 18,
    look: {
      bangs: 'spiky',
      side: 'none',
      backHair: 'hedgehog',
      horn: 'dragon',
      mouth: 'fang',
      lash: 'spiky',
      brow: 'angry',
      marks: ['scales'],
    },
    wear: { armL: 'hip', armR: 'carry', itemR: 'flame', pack: 'dragontail', legs: 'wide' },
  },
  {
    name: '值夜班的醫師',
    head: 'odd',
    clothes: 'hospital',
    outfit: 'doctor',
    turn: -8,
    look: {
      bangs: 'mshape',
      side: 'short',
      backHair: 'short',
      wear: 'square',
      mouth: 'flat',
      eyeL: 'half',
      eyeR: 'half',
      marks: ['tired'],
      lash: 'thin',
    },
    wear: { body: 'slim', armL: 'pocket', armR: 'hold', itemR: 'clipboard', legs: 'stand' },
  },
  {
    name: '喝醉的船長',
    head: 'dusk',
    clothes: 'sea',
    outfit: 'pirate',
    turn: 24,
    look: {
      bangs: 'slant',
      side: 'wave',
      backHair: 'none',
      hat: 'pirate',
      wear: 'patch',
      mouth: 'grin',
      lash: 'bold',
      earring: 'hoop',
    },
    wear: {
      body: 'tall',
      armL: 'hold',
      armR: 'raise',
      itemL: 'rapier',
      itemR: 'none',
      hairLength: 'wavylong',
      legs: 'relax',
    },
  },
  {
    name: '霓虹街駭客',
    head: 'cocoa',
    clothes: 'neon',
    outfit: 'cyber',
    turn: -20,
    look: {
      bangs: 'oneeye',
      side: 'outward',
      backHair: 'mullet',
      neck: 'headphones',
      wear: 'visor',
      mouth: 'smirk',
      streak: true,
    },
    wear: { armL: 'pocket', armR: 'hold', itemR: 'phone', legs: 'relax' },
    colors: { streak: '#ff4f9a' },
  },
  {
    name: '迷路的小朋友',
    head: 'brown',
    clothes: 'street',
    outfit: 'rain',
    look: {
      bangs: 'airy',
      side: 'short',
      backHair: 'short',
      mouth: 'wobble',
      brow: 'worried',
      eyeL: 'teary',
      eyeR: 'teary',
      marks: ['blush'],
    },
    wear: {
      body: 'child',
      armL: 'raise',
      armR: 'chest',
      itemL: 'balloon',
      itemR: 'plush',
      legs: 'close',
    },
  },
  {
    name: '狐仙',
    head: 'silver',
    clothes: 'sakura',
    outfit: 'haori',
    turn: 12,
    look: {
      bangs: 'center',
      side: 'hime',
      backHair: 'none',
      horn: 'fox',
      mouth: 'cat',
      lash: 'cat',
      behind: 'foxtails',
      marks: ['eyeshadow'],
    },
    wear: { armL: 'carry', armR: 'relax', itemL: 'fan', hairLength: 'hip', legs: 'close' },
  },
  {
    name: '巷子裡的拳師',
    head: 'olive',
    clothes: 'jade',
    outfit: 'kungfu',
    turn: -14,
    look: {
      bangs: 'none',
      side: 'none',
      backHair: 'topbun',
      mouth: 'grin',
      brow: 'thick',
      lash: 'bold',
      marks: ['scar'],
    },
    wear: { body: 'big', armL: 'chest', armR: 'out', legs: 'wide', palmL: 'fist', palmR: 'open' },
  },
];
