/** 範例角色、配色、隨機。 */
import type { Hero } from './figure';
import type { Item } from './gear';
import { BEARDS, HAIRS } from './head';
import { dice } from './kit';
import { BUILDS, RACES, type Race, raceOf } from './races';

/** 上色時可以改的顏色；其他的由這些算出來 */
export const COLORS = [
  'skin',
  'hair',
  'eye',
  'main',
  'second',
  'light',
  'leather',
  'metal',
  'trim',
  'wood',
  'glow',
  'base',
  'ground',
] as const;
export type ColorId = (typeof COLORS)[number];
export type Colors = Record<ColorId, string>;

export interface Palette {
  id: string;
  name: string;
  colors: Pick<Colors, 'main' | 'second' | 'light' | 'leather' | 'metal' | 'trim' | 'glow'>;
}
const pal = (id: string, name: string, v: string): Palette => {
  const [main, second, light, leather, metal, trim, glow] = v.split(' ').map((c) => `#${c}`) as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  return { id, name, colors: { main, second, light, leather, metal, trim, glow } };
};
export const PALETTES: readonly Palette[] = [
  pal('royal', '王國藍', '355a94 8c2f39 e9e2d2 6a4930 a3abb5 c8a045 6fd3ee'),
  pal('forest', '森林', '4d6b3a 7a5b36 e4dcc0 5c4229 98a09a b58c3f a6e06a'),
  pal('ember', '餘燼', '8f3326 3b3338 e8d8c0 54382a 8b8f96 cf9640 ff9a3c'),
  pal('violet', '紫夜', '55407f 2f2b45 e6dfee 4b3a52 a7a4b8 c9a85a c58cff'),
  pal('holy', '聖白', 'e9e4d6 b8893a f4efe2 8a6a44 c3c8ce d8b04a ffe38a'),
  pal('shadow', '暗影', '34363f 5a2430 b9b4aa 2f2a29 6d737c 8e8064 7fe0c8'),
  pal('desert', '沙漠', 'c79a55 a4472c f0e3c6 7b5533 b0a48c d9b45c 58c7d8'),
  pal('sea', '海洋', '2f7382 d9cba4 efe9d8 6b4c34 9db0b8 cfae58 7ff0e0'),
  pal('rose', '玫瑰', 'a34b68 5b3a4c f1e3e0 704a40 b3a9b0 d6aa62 ffa8c8'),
  pal('frost', '霜雪', '7fa3bd 40566e eef3f5 66564c b7c6d1 b9c0c8 a8ecff'),
  pal('swamp', '沼澤', '6b6f3c 4a3f2c cfc9a2 4f3d2a 7d8474 9b8a4e c8f05a'),
  pal('bone', '白骨', '6b625a 7b2d2d e3d8bf 54463a 8a8a86 a8925c 9dff8a'),
];
export const paletteOf = (id: string): Palette =>
  PALETTES.find((p) => p.id === id) ?? (PALETTES[0] as Palette);
export const HAIR_COLORS = [
  '#3a2a22',
  '#6a3f24',
  '#a4662f',
  '#d9b36a',
  '#b0402a',
  '#e8e2d6',
  '#8d9299',
  '#24222a',
  '#5b4a86',
  '#2f6f72',
] as const;
const EYES = ['#3b5f8a', '#4b7a4a', '#6b4526', '#8a5fb0', '#b98a2a', '#a33a3a'] as const;
export const GROUND_COLORS = { base: '#3c3f45', ground: '#8a857a', wood: '#7b5a3a' } as const;

const PLAIN: Hero = {
  race: 'human',
  form: 'm',
  build: 'normal',
  pose: 'stand',
  hair: 'short',
  beard: 'none',
  hat: 'none',
  top: 'tunic',
  bottom: 'pants',
  shoes: 'boots',
  gloves: 'none',
  shoulders: 'none',
  belt: 'belt',
  back: 'none',
  right: 'none',
  left: 'none',
  emblem: 'none',
};
export interface Sample {
  id: string;
  name: string;
  hero: Hero;
  colors: Colors;
  ground: string;
}
const make = (
  id: string,
  name: string,
  palette: string,
  hair: string,
  ground: string,
  over: Partial<Hero>,
  tint: Partial<Colors> = {},
): Sample => {
  const hero = { ...PLAIN, ...over };
  return {
    id,
    name,
    hero,
    ground,
    colors: {
      ...paletteOf(palette).colors,
      ...GROUND_COLORS,
      skin: raceOf(hero.race).skin,
      hair,
      eye: '#3b5f8a',
      ...tint,
    },
  };
};
export const SAMPLES: readonly Sample[] = [
  make('knight', '王國騎士', 'royal', '#6a3f24', 'slab', {
    pose: 'guard',
    top: 'plate',
    bottom: 'tasset',
    shoes: 'plate',
    gloves: 'gauntlet',
    shoulders: 'plate',
    back: 'cape',
    right: 'sword',
    left: 'kite',
    emblem: 'lion',
  }),
  make('mage', '見習法師', 'violet', '#d9b36a', 'circle', {
    form: 'f',
    race: 'elf',
    pose: 'cast',
    hair: 'long',
    top: 'robe',
    bottom: 'gown',
    shoes: 'shoes',
    belt: 'sash',
    right: 'staff',
    left: 'flame',
    hat: 'circlet',
  }),
  make('smith', '矮人鐵匠', 'ember', '#b0402a', 'cobble', {
    race: 'dwarf',
    pose: 'two-mid',
    hair: 'bald',
    beard: 'braided',
    hat: 'horned',
    top: 'chain',
    bottom: 'tabard',
    shoes: 'furred',
    gloves: 'bracer',
    shoulders: 'fur',
    right: 'greataxe',
  }),
  make('rogue', '暗巷盜賊', 'shadow', '#24222a', 'cobble', {
    form: 'f',
    pose: 'sneak',
    hair: 'bob',
    hat: 'hood',
    top: 'leather',
    shoes: 'tall',
    gloves: 'gloves',
    belt: 'pouches',
    right: 'dagger',
    left: 'dagger',
  }),
  make('ranger', '森林遊俠', 'forest', '#a4662f', 'grass', {
    form: 'f',
    race: 'elf',
    pose: 'bow',
    hair: 'braid',
    top: 'vest',
    shoes: 'tall',
    gloves: 'bracer',
    back: 'quiver',
    belt: 'pouches',
    left: 'bow',
  }),
  make('barbarian', '獸人狂戰士', 'bone', '#24222a', 'rock', {
    race: 'orc',
    build: 'strong',
    pose: 'charge',
    hair: 'mohawk',
    top: 'bare',
    bottom: 'pelt',
    shoes: 'furred',
    gloves: 'wraps',
    shoulders: 'spiked',
    belt: 'skulls',
    right: 'axe',
    left: 'round',
  }),
  make('cleric', '祭司', 'holy', '#a4662f', 'ruin', {
    pose: 'raise',
    hair: 'swept',
    beard: 'full',
    top: 'scale',
    bottom: 'gown',
    shoes: 'boots',
    shoulders: 'round',
    right: 'mace',
    left: 'book',
    back: 'cape',
  }),
  make(
    'warlock',
    '魔裔術士',
    'ember',
    '#24222a',
    'circle',
    {
      race: 'horned',
      form: 'f',
      pose: 'show',
      hair: 'wavy',
      top: 'coat',
      bottom: 'skirt',
      shoes: 'tall',
      belt: 'belt',
      right: 'wand',
      left: 'orb',
    },
    { glow: '#ff7a5a', eye: '#d9a62a' },
  ),
  make('bard', '吟遊詩人', 'rose', '#d9b36a', 'wood', {
    pose: 'lute',
    hair: 'swept',
    beard: 'goatee',
    hat: 'brim',
    top: 'vest',
    bottom: 'loose',
    shoes: 'tall',
    shoulders: 'cloth',
    belt: 'sash',
    left: 'lute',
  }),
  make('dragon', '龍裔守衛', 'desert', '#24222a', 'ruin', {
    race: 'dragon',
    pose: 'rest',
    top: 'scale',
    bottom: 'tasset',
    shoes: 'plate',
    gloves: 'gauntlet',
    shoulders: 'round',
    back: 'cape',
    right: 'great',
  }),
  make(
    'goblin',
    '哥布林斥候',
    'swamp',
    '#24222a',
    'cobble',
    {
      race: 'goblin',
      pose: 'raise',
      hair: 'topknot',
      top: 'wrap',
      bottom: 'shorts',
      shoes: 'bare',
      gloves: 'wraps',
      belt: 'rope',
      right: 'torch',
      left: 'dagger',
    },
    { eye: '#b98a2a' },
  ),
  make('wizard', '老巫師', 'sea', '#e8e2d6', 'wood', {
    pose: 'plant',
    build: 'slim',
    hair: 'long',
    beard: 'long',
    hat: 'wizard',
    top: 'robe',
    bottom: 'gown',
    shoes: 'shoes',
    belt: 'rope',
    right: 'crook',
    left: 'lantern',
  }),
  make('pirate', '海盜船長', 'ember', '#24222a', 'wood', {
    pose: 'point',
    hair: 'wavy',
    beard: 'braided',
    hat: 'tricorn',
    top: 'coat',
    bottom: 'loose',
    shoes: 'tall',
    belt: 'sash',
    right: 'pistol',
    left: 'rapier',
  }),
  make(
    'monk',
    '貓族武者',
    'desert',
    '#a4662f',
    'slab',
    {
      race: 'cat',
      form: 'f',
      pose: 'dual',
      hair: 'ponytail',
      top: 'wrap',
      bottom: 'loose',
      shoes: 'bare',
      gloves: 'wraps',
      belt: 'sash',
      right: 'katana',
      left: 'katana',
    },
    { eye: '#4b7a4a' },
  ),
  make('bones', '骸骨衛兵', 'bone', '#24222a', 'grave', {
    race: 'bones',
    pose: 'guard',
    hat: 'cap',
    top: 'chain',
    bottom: 'pants',
    shoes: 'bare',
    back: 'torn',
    right: 'sword',
    left: 'round',
    emblem: 'skull',
  }),
  make('angel', '有翼的騎士', 'holy', '#d9b36a', 'ruin', {
    form: 'f',
    pose: 'summon',
    hair: 'long',
    hat: 'winged',
    top: 'plate',
    bottom: 'skirt',
    shoes: 'plate',
    gloves: 'gauntlet',
    back: 'feather',
    right: 'spear',
    left: 'flame',
  }),
  make('scout', '半身人冒險家', 'forest', '#6a3f24', 'grass', {
    race: 'halfling',
    pose: 'cheer',
    hair: 'spiky',
    top: 'vest',
    bottom: 'shorts',
    shoes: 'boots',
    back: 'pack',
    belt: 'pouches',
    right: 'mug',
  }),
  make(
    'scythe',
    '收割者',
    'shadow',
    '#e8e2d6',
    'grave',
    {
      pose: 'shoulder',
      form: 'f',
      hair: 'twin',
      hat: 'none',
      top: 'coat',
      bottom: 'skirt',
      shoes: 'tall',
      gloves: 'gloves',
      back: 'bat',
      right: 'scythe',
    },
    { eye: '#a33a3a' },
  ),
];

/** 職業：隨機時先選一種，裝備才會搭 */
interface Kind {
  tops: readonly Hero['top'][];
  bottoms: readonly Hero['bottom'][];
  shoes: readonly Hero['shoes'][];
  gloves: readonly Hero['gloves'][];
  shoulders: readonly Hero['shoulders'][];
  belts: readonly Hero['belt'][];
  backs: readonly Hero['back'][];
  hats: readonly Hero['hat'][];
  /** 姿勢、右手、左手 */
  acts: readonly (readonly [string, readonly Item[], readonly Item[]])[];
}
const ONE: readonly Item[] = ['sword', 'axe', 'mace', 'hammer', 'katana'];
const TWO: readonly Item[] = ['great', 'greataxe', 'maul', 'halberd'];
const POLE: readonly Item[] = ['staff', 'crook', 'crystal'];
const SHIELD: readonly Item[] = ['round', 'kite', 'tower'];
const NO: readonly Item[] = ['none'];
const KINDS: readonly Kind[] = [
  {
    tops: ['plate', 'scale', 'chain'],
    bottoms: ['tasset', 'tabard', 'pants'],
    shoes: ['plate', 'boots', 'tall'],
    gloves: ['gauntlet', 'bracer', 'gloves'],
    shoulders: ['plate', 'round', 'spiked', 'none'],
    belts: ['belt', 'pouches', 'none'],
    backs: ['none', 'cape', 'torn', 'none'],
    hats: ['none', 'none', 'cap', 'great', 'winged', 'horned', 'crown'],
    acts: [
      ['guard', ONE, SHIELD],
      ['two-mid', TWO, NO],
      ['two-high', TWO, NO],
      ['rest', ['great', 'katana'], NO],
      ['charge', ONE, SHIELD],
      ['raise', ['sword', 'banner', 'spear'], SHIELD],
      ['kneel', ['sword', 'spear'], NO],
    ],
  },
  {
    tops: ['robe', 'robe', 'coat', 'shirt'],
    bottoms: ['gown', 'gown', 'skirt'],
    shoes: ['shoes', 'boots'],
    gloves: ['none', 'none', 'wraps'],
    shoulders: ['none', 'cloth', 'fur', 'none'],
    belts: ['sash', 'rope', 'belt', 'pouches'],
    backs: ['none', 'cape', 'scroll', 'none', 'feather', 'bat'],
    hats: ['none', 'wizard', 'hood', 'circlet', 'crown', 'none'],
    acts: [
      ['cast', [...POLE, 'wand'], ['flame', 'orb']],
      ['plant', POLE, ['lantern', 'orb', 'skull', 'none']],
      ['summon', ['flame', 'orb'], ['flame', 'orb', 'none']],
      ['show', ['wand', 'staff', 'none'], ['book', 'potion', 'orb']],
    ],
  },
  {
    tops: ['leather', 'vest', 'tunic', 'wrap', 'coat'],
    bottoms: ['pants', 'loose', 'shorts', 'pants'],
    shoes: ['tall', 'boots', 'boots'],
    gloves: ['gloves', 'bracer', 'wraps', 'none'],
    shoulders: ['none', 'leather', 'cloth', 'none'],
    belts: ['pouches', 'sash', 'belt'],
    backs: ['none', 'quiver', 'pack', 'blade', 'cape'],
    hats: ['none', 'none', 'hood', 'bandana', 'brim', 'tricorn'],
    acts: [
      ['bow', NO, ['bow']],
      ['sneak', ['dagger', 'crossbow'], ['dagger', 'potion', 'lantern']],
      ['dual', ['sword', 'katana', 'dagger', 'axe'], ['sword', 'katana', 'dagger', 'axe']],
      ['point', ['pistol', 'rapier', 'crossbow'], ['none', 'dagger', 'pistol']],
      ['shoulder', ['spear', 'scythe', 'katana', 'axe'], NO],
      ['cheer', ['mug', 'potion'], NO],
      ['lute', NO, ['lute']],
      ['stand', ['rapier', 'torch'], ['lantern', 'none']],
    ],
  },
  {
    tops: ['fur', 'wrap', 'bare', 'leather'],
    bottoms: ['pelt', 'loose', 'pants', 'shorts'],
    shoes: ['furred', 'boots', 'bare'],
    gloves: ['wraps', 'bracer', 'none'],
    shoulders: ['fur', 'spiked', 'none', 'leather'],
    belts: ['skulls', 'rope', 'belt'],
    backs: ['none', 'torn', 'blade', 'pack'],
    hats: ['none', 'none', 'none', 'horned', 'bandana'],
    acts: [
      ['charge', ['axe', 'hammer', 'mace'], ['round', 'axe', 'torch']],
      ['two-high', ['greataxe', 'maul'], NO],
      ['shoulder', ['greataxe', 'maul', 'spear'], NO],
      ['guard', ['axe', 'spear'], ['round', 'none']],
      ['folded', NO, NO],
    ],
  },
];
const GROUND_OF = [
  'slab',
  'cobble',
  'wood',
  'grass',
  'rock',
  'sand',
  'ruin',
  'grave',
  'circle',
  'snow',
  'water',
] as const;

/** 哪些部分換掉 */
export type RollPart = 'all' | 'look' | 'gear' | 'color';
export interface Look {
  hero: Hero;
  colors: Colors;
  ground: string;
}
export function rollLook(seed: number, now: Look, part: RollPart = 'all'): Look {
  const r = dice(seed);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)] as T;
  const out: Look = structuredClone(now);
  const { hero, colors } = out;
  if (part === 'all' || part === 'look') {
    /* 人類、精靈多一點 */
    const race: Race = r() < 0.4 ? pick(['human', 'elf'] as const) : pick(RACES);
    hero.race = race;
    hero.form = r() < 0.5 ? 'm' : 'f';
    hero.build = r() < 0.5 ? 'normal' : pick(BUILDS);
    hero.hair = pick(HAIRS.filter((h) => h !== 'bald' || hero.form === 'm'));
    hero.beard =
      hero.form === 'm' && r() < (race === 'dwarf' ? 1 : 0.4) ? pick(BEARDS.slice(1)) : 'none';
    colors.skin = raceOf(race).skin;
    colors.hair = pick(HAIR_COLORS);
    colors.eye = pick(EYES);
    if (hero.form === 'f' && hero.top === 'bare') hero.top = 'wrap';
  }
  if (part === 'all' || part === 'gear') {
    const k = pick(KINDS);
    hero.top = pick(k.tops.filter((t) => t !== 'bare' || hero.form === 'm'));
    hero.bottom = pick(k.bottoms);
    hero.shoes = pick(k.shoes);
    hero.gloves = pick(k.gloves);
    hero.shoulders = pick(k.shoulders);
    hero.belt = pick(k.belts);
    hero.hat = pick(k.hats);
    const [pose, right, left] = pick(k.acts);
    hero.pose = pose;
    hero.right = pick(right);
    hero.left = pick(left);
    hero.back = pick(k.backs.filter((b) => pose === 'bow' || b !== 'quiver'));
    hero.emblem = pick([
      'none',
      'cross',
      'star',
      'moon',
      'lion',
      'tree',
      'skull',
      'flame',
    ] as const);
  }
  if (part === 'all' || part === 'color') Object.assign(colors, pick(PALETTES).colors);
  if (part === 'all') out.ground = pick(GROUND_OF);
  return out;
}
