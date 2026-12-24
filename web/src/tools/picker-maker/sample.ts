/** 內建的範例：用本站的 Q 版零件（`@/core/chibi`）拆成一個一個部位 */
import { arms, behind, legs, neckwear, outfit, straps } from '@/core/chibi/body';
import { group, type Pen } from '@/core/chibi/brush';
import { colorsOf, makeLook, makeMood } from '@/core/chibi/character';
import { brows, ears, eyes, face, mouth } from '@/core/chibi/face';
import { backHair, bangs, sides } from '@/core/chibi/hair';
import { gear, glasses, hat, horns } from '@/core/chibi/head';
import {
  BACK,
  BANG,
  BEHIND,
  BROW,
  CLOTHES,
  EYE,
  GEAR,
  GLASSES,
  HAT,
  HORN,
  MOUTH,
  NECK,
  SIDE,
} from '@/core/chibi/names';
import type { Look, Mood } from '@/core/chibi/parts';
import type { Shape } from '@/core/vector';
import type { Item, Part, Piece } from './model';

export const SAMPLE = {
  width: 1000,
  height: 1200,
  menu: [
    'skin',
    'eyes',
    'brows',
    'mouth',
    'bangs',
    'sides',
    'back',
    'wear',
    'hat',
    'horns',
    'gear',
    'glasses',
    'neck',
    'behind',
  ],
};
const HAIRS = [
  '#3d4056',
  '#6f4836',
  '#9a6a50',
  '#e0a93a',
  '#ffe08a',
  '#f2f4fa',
  '#ffbccb',
  '#d8485a',
  '#b9a2ee',
  '#5b7be0',
  '#5bb9a4',
  '#7fa56a',
];
const SKINS = ['#fff3ea', '#fbe0cc', '#efc3a0', '#cf9468', '#9a6242', '#cfe3d0', '#cfd8f2'];
const IRISES = [
  '#3fae8c',
  '#3c8ed8',
  '#6b59d3',
  '#e8587a',
  '#c43d52',
  '#d9932b',
  '#7a5236',
  '#6b7280',
];
const CLOTHS = [
  '#e8604c',
  '#d9932b',
  '#5d8f5a',
  '#4cb0a6',
  '#5a86d8',
  '#4a3a78',
  '#f29bb0',
  '#7a5236',
  '#3b3f58',
  '#f4f1ea',
];

const colors = colorsOf('cocoa');
const pen: Pen = { c: colors, o: 13 };
const look = (o: Partial<Look>): Look => makeLook({ clothes: 'tee', ...o });
const PLAIN = makeMood();
const draws: Record<string, (v: string) => Shape[]> = {
  behind: (v) => behind(pen, look({ behind: v as Look['behind'] })),
  hatback: (v) => [...(hat(pen, look({ hat: v as Look['hat'] })).back ?? [])],
  back: (v) => backHair(pen, look({ backHair: v as Look['backHair'] })),
  wear: (v) => {
    const l = look({ clothes: v as Look['clothes'] });
    const o = outfit(pen, l);
    return [
      ...legs(pen, l, o),
      ...arms(pen, l, 'down', false).low,
      ...(o.skirt ?? []),
      ...o.body,
      ...straps(pen, l),
    ];
  },
  neck: (v) => neckwear(pen, look({ neck: v as Look['neck'] })),
  horns: (v) => horns(pen, look({ horn: v as Look['horn'] })),
  skin: (v) => {
    const l = look({ ear: v as Look['ear'] });
    return [...ears(pen, l), ...face(pen, l, PLAIN, 0)];
  },
  eyes: (v) => {
    const [shape, mood = 'open'] = v.split('-');
    const m = makeMood({ eyeL: mood as Mood['eyeL'], eyeR: mood as Mood['eyeR'] });
    return eyes(pen, look({ shape: shape as Look['shape'] }), m, 0, 1);
  },
  mouth: (v) => mouth(pen, makeMood({ mouth: v as Mood['mouth'] }), 0),
  sides: (v) => sides(pen, look({ side: v as Look['side'] })),
  bangs: (v) => bangs(pen, look({ bangs: v as Look['bangs'] }), null),
  brows: (v) => brows(pen, makeMood({ brow: v as Mood['brow'] }), 0),
  glasses: (v) => glasses(pen, look({ glasses: v as Look['glasses'] }), 0),
  hat: (v) => [...hat(pen, look({ hat: v as Look['hat'] })).front],
  gear: (v) => gear(pen, look({ gear: v as Look['gear'] })),
};
/** 範例的一張圖（整張畫布的座標） */
export function sampleShapes(key: string): Shape[] {
  const [part = '', v = ''] = key.split(':');
  const items = draws[part]?.(v) ?? [];
  return items.length ? [group(items, { x: 500, y: 590, scale: 0.94 })] : [];
}

const piece = (key: string): Piece => ({
  id: `p-${key}`,
  image: null,
  sample: key,
  x: 0,
  y: 0,
  w: SAMPLE.width,
  h: SAMPLE.height,
  tint: true,
  blend: 'source-over',
});
function part(
  id: string,
  name: string,
  items: readonly (readonly [string, string])[],
  o: Partial<Part>,
): Part {
  return {
    id,
    name,
    items: items.map(
      ([v, label]): Item => ({
        id: `${id}-${v}`,
        name: label,
        pieces: [piece(`${id}:${v}`)],
        hides: [],
      }),
    ),
    need: false,
    multi: false,
    shown: true,
    follow: '',
    colorFrom: '',
    colors: [],
    free: false,
    color: '',
    ...o,
    start: (o.start ?? []).map((v) => `${id}-${v}`),
  };
}
const named = <T extends string>(names: Record<T, string>, ids: readonly NoInfer<T>[]) =>
  ids.map((v) => [v, names[v]] as const);
export function sampleParts(): Part[] {
  const hats = named(HAT, [
    'witch',
    'wizard',
    'cap',
    'beret',
    'straw',
    'deerstalker',
    'crown',
    'knight',
    'hood',
  ]);
  /* 大多數的帽子沒有後面 */
  const backs = hats.filter(([v]) => sampleShapes(`hatback:${v}`).length > 0);
  const parts = [
    part('behind', '背後', named(BEHIND, ['angel', 'devil', 'fairy', 'cattail', 'foxtail']), {
      colors: CLOTHS,
      free: true,
    }),
    part('hatback', '帽子的後面', backs, { shown: false, follow: 'hat', colorFrom: 'hat' }),
    part(
      'back',
      '後髮',
      named(BACK, ['short', 'bob', 'wolf', 'long', 'wavy', 'twin', 'pony', 'buns', 'braids']),
      { start: ['bob'], colorFrom: 'bangs' },
    ),
    part(
      'wear',
      '衣服',
      named(CLOTHES, [
        'vest',
        'hoodie',
        'suit',
        'sailor',
        'trench',
        'kimono',
        'maid',
        'robe',
        'armor',
        'lab',
        'cape',
        'priest',
      ]),
      { need: true, start: ['vest'], colors: CLOTHS, free: true },
    ),
    part('neck', '脖子', named(NECK, ['scarf', 'choker', 'bell', 'necklace', 'ribbon']), {
      colors: CLOTHS,
      free: true,
    }),
    part(
      'horns',
      '獸耳與角',
      named(HORN, ['cat', 'fox', 'rabbit', 'dog', 'demon', 'ram', 'dragon', 'antlers']),
      { colorFrom: 'bangs' },
    ),
    part(
      'skin',
      '臉',
      [
        ['none', '沒有耳朵'],
        ['human', '人耳'],
        ['elf', '尖耳'],
        ['fin', '魚鰭耳'],
      ],
      { need: true, start: ['human'], colors: SKINS, free: true },
    ),
    part(
      'eyes',
      '眼睛',
      [
        ['round', '圓'],
        ['tall', '長'],
        ['droop', '垂眼'],
        ['cat', '貓眼'],
        ['lid', '半睜'],
        ['round-happy', EYE.happy],
        ['round-sparkle', EYE.sparkle],
      ],
      { need: true, start: ['round'], colors: IRISES, free: true },
    ),
    part('mouth', '嘴巴', named(MOUTH, ['cat', 'smile', 'grin', 'open', 'flat', 'pout', 'fang']), {
      need: true,
      start: ['cat'],
    }),
    part('sides', '鬢髮', named(SIDE, ['short', 'long', 'curl', 'tied', 'braid', 'hime']), {
      start: ['long'],
      colorFrom: 'bangs',
    }),
    part(
      'bangs',
      '瀏海',
      named(BANG, [
        'center',
        'full',
        'sweep',
        'part',
        'spiky',
        'fluffy',
        'oneeye',
        'curly',
        'back',
        'messy',
      ]),
      { need: true, start: ['center'], colors: HAIRS, free: true },
    ),
    part('brows', '眉毛', named(BROW, ['soft', 'arc', 'worried', 'angry', 'thick']), {
      start: ['soft'],
    }),
    part('glasses', '眼鏡', named(GLASSES, ['round', 'square', 'monocle', 'patch', 'mask']), {}),
    part('hat', '帽子', hats, { colors: CLOTHS, free: true }),
    part(
      'gear',
      '頭飾',
      named(GEAR, ['bow', 'flower', 'headphones', 'goggles', 'tiara', 'kanzashi']),
      { multi: true, colors: CLOTHS, free: true },
    ),
  ];
  /* 示範「選到它時藏起來」：戴帽子時不畫獸耳 */
  for (const i of parts.find((p) => p.id === 'hat')!.items)
    if (i.name !== HAT.crown) i.hides = ['horns', 'gear'];
  return parts;
}
