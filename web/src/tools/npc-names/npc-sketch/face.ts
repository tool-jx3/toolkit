/** NPC 的長相：照年代、性別、年紀、做什麼的、長相那一欄，挑出一個人（同一個 NPC 每次一樣） */
import { type Character, colorsOf, makeLook, makeWear } from '@/core/figure/character';
import { fits } from '@/core/figure/fits';
import { OUTFITS, type WARDROBES } from '@/core/figure/presets';
import type { Look } from '@/core/flat/parts';
import { createRandom, type Random } from '@/core/timeline/random';
import type { Era, Gender, Npc } from './model';

type Pick<T extends string> = readonly T[];
type Hat = Look['hat'];
type Clothes = readonly [outfit: string, wardrobe: (typeof WARDROBES)[number]['id']];

const BANGS: Record<Gender, Pick<Look['bangs']>> = {
  male: ['swept', 'parted', 'slick', 'spiky', 'choppy', 'mshape', 'micro', 'middle', 'slant'],
  female: ['full', 'blunt', 'center', 'swept', 'curtain', 'airy', 'parted', 'wave', 'middle'],
};
/** 只給女性：男性後面露出頭髮就像鮑伯頭 */
const BACKS: Pick<Look['backHair']> = [
  'bob',
  'long',
  'wavy',
  'pony',
  'buns',
  'shoulder',
  'onebraid',
  'lowtwin',
  'short',
];
const OLD_BACKS: Pick<Look['backHair']> = ['short', 'bob', 'topbun', 'shoulder'];
/** 頭髮與皮膚：每個年代的比例不一樣 */
const HEADS: Record<Era, readonly string[]> = {
  modern: ['black', 'black', 'black', 'brown', 'olive'],
  twenties: ['black', 'brown', 'brown', 'blond', 'red', 'cocoa', 'olive'],
  fantasy: ['brown', 'blond', 'red', 'moss', 'dusk', 'olive', 'black', 'cocoa'],
  scifi: ['black', 'cocoa', 'mint', 'odd', 'dusk', 'violet', 'olive', 'sky'],
};
const HATS: Record<Era, Record<Gender, Pick<Hat>>> = {
  modern: { male: ['cap', 'beanie', 'bucket'], female: ['beret', 'beanie', 'bucket'] },
  twenties: { male: ['fedora', 'newsboy', 'tophat'], female: ['beret', 'bonnet', 'fedora'] },
  fantasy: { male: ['hood', 'straw', 'kerchief'], female: ['hood', 'kerchief', 'straw'] },
  scifi: { male: ['beanie', 'cap', 'helmet'], female: ['beanie', 'cap', 'helmet'] },
};
/** 戴帽子的機會 */
const HATTED: Record<Era, number> = { modern: 0.16, twenties: 0.5, fantasy: 0.36, scifi: 0.18 };
const CLOTHES: Record<Era, readonly Clothes[]> = {
  modern: [
    ['casual', 'street'],
    ['casual', 'office'],
    ['hoodie', 'street'],
    ['autumn', 'noir'],
    ['autumn', 'forest'],
    ['winter', 'campus'],
    ['blazer', 'office'],
  ],
  twenties: [
    ['suit', 'noir'],
    ['suit', 'office'],
    ['trench', 'noir'],
    ['autumn', 'noir'],
    ['butler', 'gothic'],
    ['barista', 'noir'],
  ],
  fantasy: [
    ['ranger', 'forest'],
    ['nomad', 'desert'],
    ['soldier', 'knight'],
    ['cleric', 'church'],
    ['rogue', 'ruin'],
    ['mage', 'mage'],
  ],
  scifi: [
    ['cyber', 'neon'],
    ['mechanic', 'ruin'],
    ['biker', 'neon'],
    ['wasteland', 'ruin'],
    ['hoodie', 'neon'],
  ],
};
/** 做什麼的裡有這些字，就穿那一行的衣服（由上往下，第一個符合的） */
const JOBS: readonly { has: RegExp; wear?: Clothes; hat?: Hat; face?: Look['wear'] }[] = [
  { has: /警員|警衛|稅吏/, wear: ['officer', 'office'], hat: 'police' },
  { has: /護理師|護士|看護/, wear: ['doctor', 'hospital'], hat: 'nurse' },
  { has: /醫|草藥師|化妝師/, wear: ['doctor', 'hospital'] },
  { has: /便當|麵|餐館|酒館|釀酒/, wear: ['barista', 'noir'], hat: 'chef' },
  { has: /店員|老闆|商/, wear: ['barista', 'forest'] },
  { has: /偵探|記者|調查員/, wear: ['trench', 'noir'], hat: 'fedora' },
  { has: /法師/, wear: ['mage', 'mage'], hat: 'witch' },
  { has: /教會|修道院|解籤|通靈/, wear: ['priest', 'gothic'], hat: 'none' },
  { has: /管家|殯葬|管事|貴族/, wear: ['butler', 'gothic'], hat: 'none' },
  { has: /水電|技師|輪機|維修|鐵匠|補鍋|裝卸|瓦斯/, wear: ['mechanic', 'ruin'] },
  { has: /傭兵|獵狼|退伍/, wear: ['soldier', 'knight'] },
  { has: /船夫|燈塔|釣具/, wear: ['nomad', 'sea'], hat: 'bucket' },
  { has: /車掌|郵差|電梯員/, wear: ['officer', 'jade'], hat: 'police' },
  { has: /薩克斯風|丑角/, wear: ['suit', 'gothic'], hat: 'tophat' },
  { has: /駕駛|導航|飛行/, wear: ['biker', 'ruin'] },
  { has: /老師|助教|學者|抄寫|製圖/, wear: ['autumn', 'forest'], hat: 'none', face: 'round' },
];
const EYES: Pick<Look['eyeL']> = ['open', 'open', 'half', 'sleepy', 'glare', 'wide'];
const MOUTHS: Pick<Look['mouth']> = ['smile', 'flat', 'small', 'smirk', 'laugh', 'frown', 'pout'];

/** 年紀那一欄裡最大的十位數；看不出來時 30 */
const decade = (age: string): number => {
  const n = age.match(/[一二三四五六七八九]?十/)?.[0];
  return n ? ('一二三四五六七八九'.indexOf(n[0]!) + 1 || 1) * 10 : 30;
};
const chance = (r: Random, p: number): boolean => r.next() < p;

export function npcPerson(n: Npc): Character {
  const r = createRandom(`face-${n.seed}`);
  const age = decade(n.age);
  const [male, old] = [n.gender === 'male', age >= 60];
  const job = JOBS.find((j) => j.has.test(n.job));
  const [outfit, wardrobe] = job?.wear ?? r.pick(CLOTHES[n.era]);
  const says = (words: RegExp): boolean => words.test(n.look);
  const white = old || says(/全白/);
  const hat: Hat = job?.hat ?? (chance(r, HATTED[n.era]) ? r.pick(HATS[n.era][n.gender]) : 'none');
  const eye = r.pick(EYES);
  const marks: Look['marks'] = [];
  if (says(/斷過|缺了一截/)) marks.push('scar');
  if (says(/黑眼圈|睡醒/)) marks.push('tired');
  if (says(/雀斑/) || chance(r, 0.12)) marks.push('freckles');
  if (chance(r, 0.14)) marks.push('mole');
  if (!male && chance(r, 0.4)) marks.push('blush');
  if (old && !marks.includes('tired')) marks.push('tired');
  const glasses: Look['wear'] =
    job?.face ??
    (says(/眼鏡/) || chance(r, old ? 0.45 : 0.18)
      ? r.pick(['round', 'square', 'halfrim'] as const)
      : n.era === 'scifi' && chance(r, 0.25)
        ? 'visor'
        : n.era === 'fantasy' && chance(r, 0.08)
          ? 'patch'
          : 'none');
  const look = makeLook({
    face: says(/圓臉/)
      ? 'round'
      : r.pick(male ? ['slim', 'sharp', 'square'] : ['round', 'soft', 'slim']),
    ear: n.era === 'fantasy' && chance(r, 0.22) ? 'elf' : 'human',
    lash: male ? 'thin' : r.pick(['soft', 'soft', 'droop', 'cat', 'double']),
    eyeL: eye,
    eyeR: eye,
    pupil: r.pick(['oval', 'round']),
    brow: r.pick(male ? ['thick', 'flat', 'angry', 'thick'] : ['soft', 'flat', 'worried', 'thin']),
    mouth: says(/金牙/) ? 'laugh' : says(/一邊嘴角/) ? 'smirk' : r.pick(MOUTHS),
    marks,
    bangs: says(/睡醒/) ? 'choppy' : r.pick(BANGS[n.gender]),
    side: male
      ? r.pick(['none', 'none', 'short'])
      : r.pick(['short', 'long', 'wisp', 'curl', 'none']),
    backHair: male ? 'none' : r.pick(old ? OLD_BACKS : BACKS),
    hat,
    wear: glasses,
    neck: says(/圍巾/) ? 'scarf' : 'none',
    earring: !male && chance(r, 0.35) ? 'stud' : 'none',
  });
  const set = OUTFITS.find((o) => o.id === outfit)!;
  const colors = {
    ...colorsOf(r.pick(HEADS[n.era]), wardrobe),
    ...(white ? { hair: '#d6d7dc', shade: '#a3a6b2', line: '#4a4b57' } : {}),
    ...(white || age < 45 || !chance(r, 0.5) ? {} : { hair: '#8d8b90', shade: '#66646c' }),
  };
  if (!says(/眼珠/)) colors.eyeR = colors.eyeL;
  else colors.eyeR = '#5a9be0';
  return {
    name: n.name,
    look,
    wear: fits(
      makeWear({
        ...set.wear,
        body: says(/像一座山|很高/)
          ? 'big'
          : says(/瘦得/)
            ? 'slim'
            : age < 20
              ? 'teen'
              : male
                ? r.pick(['man', 'man', 'tall'])
                : r.pick(['woman', 'woman', 'slim', 'round']),
      }),
    ),
    colors,
    turn: r.int(-26, 26),
    eyeSize: male ? 74 : old ? 78 : 88,
  };
}
