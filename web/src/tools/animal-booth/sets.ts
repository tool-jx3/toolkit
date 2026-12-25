/** 成套造型、開頭的文件要用的小工廠：一件衣服、一隻玩偶、一格。 */
import { ANIMAL_LIST, type AnimalId } from './animals';
import { BACK_LIST, type BackId } from './backdrop';
import { itemOf } from './catalog';
import type { Print } from './materials';
import {
  type Act,
  type CutDoc,
  type DollDoc,
  type Shot,
  SLOTS,
  type Slot,
  type Wear,
} from './types';

/** 編號:主色:第二色:第三色:花樣（後面的都可以不寫，用預設） */
export function wearOf(slot: string, code: string): Wear | null {
  const [id = '', a, b, c, print] = code.split(':');
  const it = itemOf(slot, id);
  if (!it) return null;
  const pick = (v: string | undefined, f: string) => (v ? `#${v}` : f);
  return {
    id,
    a: pick(a, it.ink[0]),
    b: pick(b, it.ink[1]),
    c: pick(c, it.ink[2]),
    print: (print || 'plain') as Print,
    size: 1,
  };
}
type Codes = Partial<Record<Slot | 'prop', string>>;
export interface OutfitSet {
  label: string;
  wear: Codes;
}
const O = (label: string, wear: Codes): OutfitSet => ({ label, wear });
export const SET_LIST = {
  /* 冒險與調查 */
  detective: O('偵探', {
    top: 'shirt',
    bottom: 'pants:7a6048',
    outer: 'trench:c9a777:a98356',
    neck: 'tie:8a4a3c',
    head: 'detective',
    feet: 'loafers',
    prop: 'magnifier',
  }),
  reporter: O('記者', {
    top: 'stripetee',
    bottom: 'jeans',
    outer: 'waistcoat:8f7a5c',
    head: 'beret:6b5a48:5a4a3a',
    neck: 'camera',
    feet: 'boots',
    prop: 'mic',
  }),
  professor: O('教授', {
    top: 'shirt',
    bottom: 'pants:6b5a48',
    outer: 'blazer:8a7355:6f5a40',
    neck: 'bowtie:9c3a40',
    eyes: 'round',
    feet: 'loafers',
    prop: 'openbook',
  }),
  scholar: O('神祕學者', {
    top: 'turtleneck:3f3a4c',
    bottom: 'pants:35313f',
    outer: 'cloak:4a3f6b:b79ae0',
    eyes: 'monocle',
    feet: 'boots:3a3440',
    prop: 'grimoire',
  }),
  nurse: O('醫師', {
    top: 'scrubs',
    bottom: 'pants:6fbcb4',
    outer: 'labcoat',
    neck: 'lanyard',
    feet: 'sneakers:9ad8c8',
    eyes: 'thin',
  }),
  scientist: O('科學家', {
    top: 'turtleneck:6f83b8',
    bottom: 'pants:4a4a58',
    outer: 'labcoat',
    head: 'none',
    eyes: 'goggles',
    feet: 'loafers:4a4048',
    prop: 'potion:7fe0a0',
  }),
  priest: O('神父', { top: 'priest', neck: 'cross', feet: 'loafers:35313f', prop: 'candle' }),
  nun: O('修女', { top: 'nun', head: 'nun', feet: 'maryjane', prop: 'lantern' }),
  explorer: O('探險家', {
    top: 'shirt:d9c193:c2a878',
    bottom: 'shorts:a5895c:8f744a',
    neck: 'bandana:c8553f',
    head: 'bucket:c2a878:a5895c',
    back: 'backpack:8f6a45:6b4c30',
    feet: 'boots',
    prop: 'scroll',
  }),
  knight: O('騎士', {
    top: 'armor',
    head: 'knight',
    back: 'cape:3f5fa8',
    paws: 'gauntlets',
    prop: 'sword',
  }),
  princessknight: O('姬騎士', {
    top: 'armor:e9e3ee:c46a86:e9bd55',
    head: 'tiara',
    back: 'cape:c46a86',
    prop: 'shield:c46a86',
  }),
  wizard: O('魔法師', { top: 'robe', head: 'wizard', feet: 'boots:3f3470', prop: 'staff' }),
  witch: O('小魔女', {
    top: 'gothic:4c3f78:f4eef6:f0a93d',
    head: 'witch',
    feet: 'maryjane',
    prop: 'broom',
  }),
  ranger: O('弓箭手', {
    top: 'tee:b8a878:8f7f55',
    bottom: 'pants:6b5a42',
    outer: 'cloak:4f7a4c',
    back: 'quiver',
    feet: 'boots',
    prop: 'bowarrow',
  }),
  thief: O('盜賊', {
    top: 'turtleneck:4a4456',
    bottom: 'cargo:3f3a48:35313f:2a2730',
    outer: 'leather',
    neck: 'bandana:7a3344',
    head: 'ninja:4a4456',
    feet: 'boots:3a3440',
    prop: 'key',
  }),
  bard: O('吟遊詩人', {
    top: 'blouse:fff6ee:ffffff:5f8a5a',
    bottom: 'bloomers:7a9a5c:e9bd55',
    outer: 'waistcoat:5f8a5a',
    head: 'beret:5f8a5a:4a6e46',
    feet: 'longboots:8a5a3c:5f3c27',
    prop: 'guitar',
  }),
  cleric: O('聖職者', {
    top: 'robe:fdf8ee:e9bd55:c9b98f',
    neck: 'stole',
    back: 'angel',
    head: 'halo',
    prop: 'staff:e9e0cc:ffe48a',
  }),
  pirate: O('海盜船長', {
    top: 'stripetee:fffdf8:c8353f',
    bottom: 'pants:3a3440',
    outer: 'pirate',
    head: 'pirate',
    eyes: 'patch',
    feet: 'longboots:4a3a38:2f2526',
    prop: 'chest',
  }),
  viking: O('維京戰士', {
    top: 'tee:9a7a5a:7a5c3f',
    bottom: 'pants:6b5440',
    outer: 'vest:7a5c3f:e9d9bd',
    neck: 'snood:d9c4a3',
    head: 'viking',
    feet: 'boots',
    prop: 'axe',
  }),
  samurai: O('武士', {
    top: 'kimono:3f4a6b:e8e0cc:a8323c',
    bottom: 'hakama:33384f:e8e0cc:262a3c',
    head: 'kabuto',
    feet: 'geta',
    prop: 'sword',
  }),
  ninja: O('忍者', { top: 'ninja', head: 'ninja', back: 'swords', feet: 'socks:3d4260:9aa3c7' }),
  reaper: O('死神', {
    top: 'robe:35313f:8a8396:262330',
    head: 'cathood:35313f:5a5468',
    prop: 'scythe',
  }),
  /* 日常與學校 */
  casual: O('帽 T 牛仔褲', { top: 'hoodie', bottom: 'jeans', feet: 'sneakers' }),
  overalls: O('吊帶褲', {
    top: 'stripetee',
    bottom: 'overalls',
    head: 'straw',
    feet: 'boots',
    prop: 'carrot',
  }),
  sailor: O('水手服', {
    top: 'sailor',
    bottom: 'pleats:3f5687:ffffff:33466f',
    feet: 'loafers:5a4038',
    back: 'randoseru',
  }),
  school: O('學院風', {
    top: 'shirt',
    bottom: 'pleats:8a4a55:e9d3a8:6d3a44',
    outer: 'vest:5a6b8a:f3e2c8',
    neck: 'tie:8a4a55',
    feet: 'kneesocks:46527c:fffdf8',
  }),
  office: O('上班族', {
    top: 'shirt',
    bottom: 'pants:3f4358',
    outer: 'blazer:4a4f68:3a3f56',
    neck: 'tie:c8553f',
    eyes: 'square',
    feet: 'loafers:3a3440',
    prop: 'coffee',
  }),
  barista: O('咖啡師', {
    top: 'shirt',
    bottom: 'pants:4a3a34',
    outer: 'waistcoat:5f7a62',
    neck: 'bowtie:5a3a30',
    head: 'cap:5f7a62:f3e6d3',
    prop: 'coffee',
  }),
  chef: O('廚師', {
    top: 'shirt:ffffff:e8e4ee:c8553f',
    bottom: 'pants:5b6178',
    neck: 'bandana:d9534f',
    head: 'chef',
    feet: 'loafers:3a3440',
    prop: 'ramen',
  }),
  maid: O('女僕', { top: 'maid', head: 'maid', feet: 'maryjane', prop: 'cake' }),
  butler: O('執事', {
    top: 'shirt',
    bottom: 'pants:35323f',
    outer: 'tailcoat',
    neck: 'bowtie',
    paws: 'gloves',
    feet: 'loafers:2f2a33',
    prop: 'cake',
  }),
  painter: O('畫家', {
    top: 'sweat:fff6ea:f0e0c8:f2647c',
    bottom: 'overalls:7fa38a:648a70',
    head: 'beret',
    prop: 'brush',
  }),
  rain: O('下雨天', {
    top: 'stripetee',
    bottom: 'shorts',
    outer: 'raincoat',
    head: 'frog',
    feet: 'rainboots',
    prop: 'umbrella:9ad0f0',
  }),
  winter: O('冬天出門', {
    top: 'knit',
    bottom: 'jeans',
    outer: 'duffle',
    neck: 'scarf',
    head: 'beanie',
    paws: 'mittens',
    feet: 'boots',
  }),
  sport: O('網球社', {
    top: 'polo:ffffff:4f86c6',
    bottom: 'pleats:ffffff:4f86c6:4f86c6',
    head: 'headband',
    feet: 'sneakers:4f86c6',
    prop: 'racket',
  }),
  soccer: O('足球員', {
    top: 'number',
    bottom: 'shorts:fffdf8:e2624f',
    feet: 'stripesocks:e2624f',
    prop: 'ball',
  }),
  boxer: O('拳擊手', {
    top: 'tank:d9434f',
    bottom: 'shorts:d9434f:ffffff',
    paws: 'boxing',
    neck: 'medal',
    feet: 'boots:fffdf8:d9434f:ffffff',
  }),
  beach: O('海邊', { top: 'swim', neck: 'lei', head: 'straw', eyes: 'sun', prop: 'icecream' }),
  diver: O('潛水員', {
    top: 'wetsuit',
    eyes: 'goggles:2f3a4c:8fe0f0:4fc3c9',
    back: 'jetpack:f3c23f:e2574c:8fe0f0',
    prop: 'fish',
  }),
  sleep: O('睡衣派對', {
    top: 'pajama',
    bottom: 'pants:bcd4f5',
    head: 'sleepcap',
    feet: 'slippers',
    prop: 'teddy',
  }),
  /* 舞台與可愛 */
  idol: O('偶像', {
    top: 'idol',
    head: 'sidebow:ffd45e',
    paws: 'cuffs:fffdf8:6f6be0',
    feet: 'longboots',
    prop: 'mic',
  }),
  band: O('樂團', {
    top: 'tee:33303c:e2574c:e2574c',
    bottom: 'jeans:4a4658:8a869c',
    outer: 'leather',
    eyes: 'star',
    feet: 'boots:3a3440',
    prop: 'guitar:e2574c',
  }),
  magical: O('魔法少女', {
    top: 'magical',
    head: 'bows:ff9cc0',
    paws: 'cuffs:fffdf8:ff9cc0',
    feet: 'longboots:fff6fa:ff9cc0',
    prop: 'wand',
  }),
  princess: O('公主', {
    top: 'gown',
    head: 'crown',
    neck: 'necklace',
    paws: 'gloves',
    prop: 'rose',
  }),
  prince: O('王子', {
    top: 'blouse:fffdf8:ffffff:5b7fc4',
    bottom: 'pants:e8e4ee',
    outer: 'military:5b7fc4:e9bd55:fffdf8',
    head: 'crown',
    back: 'cape:b83a44',
    feet: 'longboots:4a3a38:2f2526',
  }),
  gothic: O('哥德', {
    top: 'gothic',
    head: 'tophat',
    neck: 'cross',
    back: 'bat',
    feet: 'maryjane',
    prop: 'umbrella:3b3444:9d3247',
  }),
  bride: O('婚紗', {
    top: 'gown:fffdf8:fff3f0:f6d9c0',
    head: 'veil',
    paws: 'gloves',
    prop: 'bouquet',
  }),
  groom: O('新郎', {
    top: 'shirt',
    bottom: 'pants:e9e4ee',
    outer: 'tailcoat:f3eff6:dcd6e4',
    neck: 'bowtie:b9a0d8',
    head: 'none',
    feet: 'loafers:fffdf8:e2dcd4',
    prop: 'letter',
  }),
  ballet: O('芭蕾', { top: 'tutu', head: 'tiara', feet: 'ballet' }),
  fairy: O('花仙子', {
    top: 'frill:bfe3b4:fdf3d8:f8b6c5',
    head: 'flowers',
    back: 'fairy',
    feet: 'ballet:bfe3b4:8fc56b',
    prop: 'sunflower',
  }),
  angel: O('天使', {
    top: 'dress:fffdf8:fff3c9:ffe48a',
    head: 'halo',
    back: 'angel',
    feet: 'socks',
    prop: 'heart',
  }),
  devil: O('小惡魔', {
    top: 'dress:4a3458:e2574c:b3323f',
    head: 'horns',
    back: 'bat',
    feet: 'stripesocks:4a3458:b3323f',
    prop: 'lollipop',
  }),
  cheer: O('啦啦隊', {
    top: 'number:ffd45e:f2647c',
    bottom: 'pleats:f2647c:ffffff:d9546c',
    head: 'bow',
    feet: 'sneakers:f2647c',
    prop: 'pompoms',
  }),
  astronaut: O('太空人', { top: 'space', head: 'space', prop: 'flag' }),
  /* 節日與各國 */
  santa: O('聖誕老人', {
    top: 'santa',
    bottom: 'pants:d2404a',
    head: 'santa',
    feet: 'boots:3a3238:2a2428:fffdf8',
    paws: 'mittens:fffdf8:d2404a',
    prop: 'gift',
  }),
  santagirl: O('聖誕洋裝', {
    top: 'santadress',
    head: 'antlers',
    feet: 'boots:d2404a:a82f38:fffdf8',
    prop: 'candycane',
  }),
  halloween: O('萬聖南瓜', {
    top: 'pumpkin',
    head: 'pumpkin',
    feet: 'stripesocks:4a3470:f0913d',
    prop: 'lollipop:f0913d',
  }),
  birthday: O('壽星', { top: 'giftbox:8fc4f5:fff0a8', head: 'party', prop: 'birthday' }),
  kimono: O('新年和服', { top: 'kimono::::flowers', head: 'flowerpin', feet: 'geta', prop: 'fan' }),
  yukata: O('夏日祭典', {
    top: 'yukata::::stars',
    head: 'flowerpin:ff9fb6',
    feet: 'geta',
    prop: 'uchiwa',
  }),
  hanfu: O('漢服', {
    top: 'hanfu',
    head: 'flowerpin:d9717c',
    feet: 'ballet:fdf6e6:e9bd55',
    prop: 'fan:e8f4ef:8fc7bd',
  }),
  hanbok: O('韓服', { top: 'hanbok', head: 'sidebow:d9717c', feet: 'ballet:fdf6e6:6d8fd6' }),
  qipao: O('旗袍', {
    top: 'qipao',
    head: 'flowerpin:ffd3de:e9bd55',
    feet: 'ballet:cf3a48:e9bd55',
    prop: 'fan:fff3e2:cf3a48',
  }),
  tang: O('過年唐裝', {
    top: 'tang',
    bottom: 'pants:3a3238',
    feet: 'loafers:3a3238',
    head: 'orange',
    prop: 'letter:d9434f:e9bd55:b8323f',
  }),
  graduate: O('畢業典禮', {
    top: 'robe:33323f:e9bd55:26252f',
    head: 'graduate',
    neck: 'medal',
    prop: 'bouquet',
  }),
  onesie: O('動物連身睡衣', {
    top: 'onesie',
    head: 'bear:f6dfae:fff8e8',
    paws: 'paws:f6dfae',
    prop: 'star',
  }),
  dino: O('小恐龍', { top: 'onesie:7fc48f:f3f7d8:f7c95c', head: 'dino', prop: 'bone' }),
  shark: O('小鯊魚', { top: 'onesie:6f93b8:fffdf8:4f7298', head: 'shark', prop: 'fish' }),
} as const satisfies Record<string, OutfitSet>;
export type SetId = keyof typeof SET_LIST;
export const SETS = Object.keys(SET_LIST) as SetId[];

export const nude = (): Record<Slot, Wear | null> =>
  Object.fromEntries(SLOTS.map((s) => [s, null])) as Record<Slot, Wear | null>;
export function outfit(id: SetId): { wear: Record<Slot, Wear | null>; prop: Wear | null } {
  const codes = SET_LIST[id].wear as Codes;
  const wear = nude();
  for (const s of SLOTS) {
    const c = codes[s];
    if (c && c !== 'none') wear[s] = wearOf(s, c);
  }
  return { wear, prop: codes.prop ? wearOf('prop', codes.prop) : null };
}
const EYES: Partial<Record<AnimalId, string>> = {
  cat: '#4a3a36',
  siamese: '#4a86c8',
  husky: '#4f94cf',
  dragon: '#b8862f',
  owl: '#c88a24',
};
/** 這種動物原本的樣子 */
export function animalOf(id: AnimalId): Pick<DollDoc, 'animal' | 'parts' | 'fur'> {
  const { fur, ears, horns, coat, muzzle, tail, mark } = ANIMAL_LIST[id];
  return { animal: id, parts: { ears, horns, coat, muzzle, tail, mark }, fur: { ...fur } };
}
export function newDoll(id: AnimalId, name = ''): DollDoc {
  const eye = EYES[id] ?? '#3a2526';
  return {
    name,
    ...animalOf(id),
    face: {
      eye: 'bead',
      left: eye,
      right: eye,
      eyeSize: 1,
      gap: 1,
      lift: 0,
      blush: true,
      decos: [],
    },
    size: 1,
    wear: nude(),
  };
}
export const newAct = (
  pose = 'stand',
  mood: Act['mood'] = 'calm',
  more: Partial<Act> = {},
): Act => ({
  pose,
  flip: false,
  moment: 0.25,
  mood,
  gaze: 'front',
  turn: 0,
  x: 0,
  y: 0,
  z: 0,
  prop: null,
  low: false,
  text: '來玩！',
  ink: '#e0507a',
  ...more,
});
export const SHOT: Shot = {
  frame: 'full',
  yaw: 0,
  pitch: 4,
  roll: 0,
  zoom: 1,
  x: 0,
  y: 0,
  wide: false,
};
export const newBack = (id: BackId, a?: string, b?: string) => ({
  id,
  a: a ?? BACK_LIST[id].a,
  b: b ?? BACK_LIST[id].b,
  image: null,
  blur: 0,
});
export const newCut = (
  acts: Act[],
  back: CutDoc['back'],
  more: Partial<Omit<CutDoc, 'shot'>> & { shot?: Partial<Shot> } = {},
): CutDoc => ({
  group: 'row',
  light: 'soft',
  ...more,
  acts,
  back,
  shot: { ...SHOT, ...more.shot },
});
