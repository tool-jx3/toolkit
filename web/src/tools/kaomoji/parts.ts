/** 顏文字的零件：本站自己挑、自己分類的（原作沒有開放授權，素材與組合不沿用） */
export const MOODS = [
  'happy',
  'love',
  'shy',
  'cry',
  'angry',
  'shock',
  'sleepy',
  'smug',
  'blank',
] as const;
export type Mood = (typeof MOODS)[number];
/** 零件適合哪些心情（一個字母一種，寫起來短） */
const MOOD_KEY: Record<string, Mood> = {
  h: 'happy',
  l: 'love',
  s: 'shy',
  c: 'cry',
  a: 'angry',
  w: 'shock',
  z: 'sleepy',
  g: 'smug',
  b: 'blank',
};
const moods = (keys: string): Mood[] => [...keys].map((k) => MOOD_KEY[k]!);

/* ---------- 眼睛、嘴巴 ---------- */
export const EYE_GROUPS = ['dot', 'smile', 'tear', 'mad', 'odd', 'retro'] as const;
export type EyeGroup = (typeof EYE_GROUPS)[number];
export interface Eyes {
  l: string;
  r: string;
  group: EyeGroup;
  moods: Mood[];
}
/** 每一筆：左眼 右眼 心情 */
const EYE_TABLE: Record<EyeGroup, string> = {
  dot: `˙ ˙ hsb|• • hsb|. . hsb|･ ･ hsb|° ° wb|ᵒ ᵒ wb|◦ ◦ hb|ㅇ ㅇ wb|● ● wb|˚ ˚ sb|о о wb|0 0 w|▪ ▪ b|' ' hb`,
  smile: `ᵔ ᵔ hl|ˆ ˆ hlg|◜ ◝ hl|˃ ˂ hls|› ‹ hls|> < hsw|ᴗ ᴗ hzs|ᵕ ᵕ hlz|˘ ˘ lzs|◡ ◡ hlz|ᴖ ᴖ hl|ˊ ˋ hs|ꈍ ꈍ lsz|^ ^ hl|- - zb|– – zb|ー ー zb`,
  tear: `ㅠ ㅠ c|ㅜ ㅜ c|T T c|ᵕ̩ ᵕ̩ c|•̥ •̥ c|߹ ߹ c|╥ ╥ c|; ; c|ಥ ಥ c|˃̣ ˂̣ c|இ இ c|༎ຶ ༎ຶ c|ɵ̷ ɵ̷ c`,
  mad:
    `•̀ •́ ag|ò ó a|•́ •̀ cs|ˋ ˊ ag|` +
    '` ´ a|' +
    `¬ ¬ abg|≖ ≖ ag|ಠ ಠ aw|ˇ ˇ ag|눈 눈 ab|◣ ◢ a|⇀ ↼ a|╬ಠ ಠ a|⌐■ ■ g`,
  odd: `♡ ♡ l|♥ ♥ l|★ ★ hg|☆ ☆ hw|✧ ✧ hg|◕ ◕ hlw|◉ ◉ w|⊙ ⊙ w|◎ ◎ w|⚆ ⚆ w|@ @ w|× × zw|ⓧ ⓧ zw|$ $ gh|⁰ ⁰ w|◔ ◔ bg|￢ ￢ gb|• ‹ hg|ˆ – hg|⊙ ˇ wg`,
  retro: `＾ ＾ hl|￣ ￣ gbz|＞ ＜ hsa|´ ｀ hls|｀ ´ ag|・ ・ hbs|≧ ≦ hl|ﾟ ﾟ wb|Ｔ Ｔ c|； ； c|＋ ＋ g|○ ○ w|⌒ ⌒ hl|＠ ＠ w|－ － zb|￣ ・ g`,
};
export const EYES: readonly Eyes[] = EYE_GROUPS.flatMap((group) =>
  EYE_TABLE[group].split('|').map((row) => {
    const [l = '', r = '', keys = ''] = row.split(' ');
    return { l, r, group, moods: moods(keys) };
  }),
);

export interface Mouth {
  text: string;
  moods: Mood[];
  /** 懷舊用的全形嘴巴 */
  retro: boolean;
  /** 動物的嘴巴（隨機產生時人不用） */
  animal: boolean;
}
const ANIMAL_MOUTHS = 'ᴥﻌㅅᆺᜊᵜ';
const mouths = (table: string, retro: boolean): Mouth[] =>
  table.split('|').map((row) => {
    const [text = '', keys = ''] = row.split(' ');
    return { text, moods: moods(keys), retro, animal: ANIMAL_MOUTHS.includes(text) };
  });
export const MOUTHS: readonly Mouth[] = [
  ...mouths(
    'ᵕ hlsz|ᴗ hlsz|◡ hlg|⩊ hlg|ᗜ hw|﹏ csw|ᴖ ca|⌓ cw|˕ bz|- bza|_ baz|· bs|. bs|֊ sb|‿ hlg|³ ls|₃ lsz|ヮ hw|ᗢ hw|⌒ ca|~ sbg|ㅁ wc|o wz|О w|ᯅ ca|ʌ ac|‸ ac|﹃ zl|ᴥ hlbzca|ﻌ hlbzwc|ㅅ bhsc|ᆺ hbgw|x bs|ε ls|︿ ca|益 a|⌣ hs|﹀ hl|< a|ₒ wz|⤙ ca|Θ wa|︵ c|ᵌ hg|ʖ g|' +
      'ᜊ hlsb|౿ bsg|v hlg|꒳ hlsz|ꈊ bwh|Ⱉ wca|꒫ scg|ᗝ hw|ㅂ hwa|⌂ bw|⏠ cab|▾ hb|з lsz|⍢ whb|' +
      'ᗨ hlg|ᗣ wca|ꇴ hwl|᎑ hsbz|ᗩ wca|▿ hls|◠ cab|∩ cab|⩌ hl|∪ hlz|ᨓ csw|⌄ hlsg|ᐞ bsz|⌔ bsz|ᗕ gah|ᵜ hsb',
    false,
  ),
  ...mouths(
    'ω hlsb|▽ hlg|∀ hlg|Д wac|ー bg|□ wc|皿 a|△ cw|◇ wh|ロ w|へ ab|ｏ wz|。 bz|人 b|∇ hg|ρ z|ц bs',
    true,
  ),
];

/* ---------- 臉頰、耳朵、輪廓 ---------- */
export interface Pair {
  /** 存檔用的名字（平常就是左邊的符號） */
  key: string;
  l: string;
  r: string;
  label: string;
}
const pair = (l: string, r: string, label: string, key = l): Pair => ({ key, l, r, label });
export const NO_PAIR = pair('', '', '沒有');
export const CHEEKS: readonly Pair[] = [
  NO_PAIR,
  pair('⸝⸝', '⸝⸝', '淡淡的紅暈'),
  pair('˶', '˶', '小紅暈'),
  pair('//', '//', '害羞的斜線'),
  pair('〃', '〃', '漫畫的紅暈'),
  pair('*', '*', '紅點'),
  pair('｡', '｡', '小圓點'),
  pair('๑', '๑', '圓臉頰'),
  pair('⑅', '⑅', '小花'),
  pair('✿', '✿', '花朵'),
  pair('≡', '≡', '鬍鬚'),
  pair('♡', '♡', '愛心'),
  pair('๑', '', '單邊圓臉頰', '๑-'),
  pair('✿', '', '單邊的花', '✿-'),
];
/** 在輪廓裡面的耳朵 */
export const EARS: readonly Pair[] = [
  NO_PAIR,
  pair('ᐢ', 'ᐢ', '兔子'),
  pair('ᐡ', 'ᐡ', '狗狗'),
  pair('^', '^', '貓'),
  pair('=^', '^=', '貓和鬍鬚'),
  pair('ミ', 'ミ', '長鬍鬚'),
  pair('՞', '՞', '翹起來的耳朵'),
  pair('∩', '∩', '熊'),
  pair('ᵔ', 'ᵔ', '小熊'),
  pair('ᕬ', 'ᕬ', '折耳兔'),
  pair('ᓀ', 'ᓂ', '精靈'),
];
export const SHELLS: readonly Pair[] = [
  pair('(', ')', '圓臉'),
  pair('₍', '₎', '小圓臉'),
  pair('（', '）', '全形圓臉'),
  pair('꒰', '꒱', '軟軟的臉'),
  pair('૮', 'ა', '垂耳的臉'),
  pair('ʕ', 'ʔ', '熊臉'),
  pair('[', ']', '方臉'),
  pair('{', '}', '捲捲的臉'),
  pair('|', '|', '門縫'),
  NO_PAIR,
];
/** 臉上面多一行的耳朵、帽子 */
export const TOPS = [
  { text: '', label: '沒有' },
  { text: '∧＿∧', label: '貓耳' },
  { text: '/)＿/)', label: '兔耳' },
  { text: '∩＿∩', label: '熊耳' },
  { text: 'ᕱ ᕱ', label: '兔耳（小）' },
  { text: 'へ　へ', label: '狗耳' },
  { text: '◢◣', label: '尖帽子' },
  { text: '♔', label: '王冠' },
  { text: '✿❀✿', label: '花圈' },
  { text: '｡･ﾟ･', label: '冒泡泡' },
] as const;

/** 「換成動物」用的整組 */
export interface Animal {
  label: string;
  ears: string;
  shell: string;
  top?: string;
  mouth?: string;
}
export const ANIMALS: readonly Animal[] = [
  { label: '人', ears: '', shell: '(' },
  { label: '兔子', ears: 'ᐢ', shell: '₍' },
  { label: '兔子', ears: 'ᐢ', shell: '(' },
  { label: '大耳兔', ears: '', shell: '(', top: '/)＿/)' },
  { label: '小兔子', ears: '', shell: '꒰', top: 'ᕱ ᕱ' },
  { label: '貓', ears: '^', shell: '₍' },
  { label: '貓', ears: '=^', shell: '(' },
  { label: '大耳貓', ears: '', shell: '（', top: '∧＿∧' },
  { label: '狗狗', ears: 'ᐡ', shell: '(' },
  { label: '狗狗', ears: '՞', shell: '૮' },
  { label: '大耳狗', ears: '', shell: '(', top: 'へ　へ' },
  { label: '熊', ears: '', shell: 'ʕ', mouth: 'ᴥ' },
  { label: '大耳熊', ears: '', shell: '(', top: '∩＿∩' },
  { label: '老鼠', ears: 'ミ', shell: '(' },
  { label: '精靈', ears: 'ᓀ', shell: '(' },
  { label: '魔女', ears: '', shell: '(', top: '◢◣' },
  { label: '國王', ears: '', shell: '(', top: '♔' },
];

/* ---------- 動作 ---------- */
export const POSE_GROUPS = ['hand', 'move', 'trpg', 'body', 'duo'] as const;
export type PoseGroup = (typeof POSE_GROUPS)[number];
/** 手和東西放在哪裡：臉的外面（before、after）、輪廓裡面（inL、inR）、兩個人中間（mid）、下面一行（low） */
export interface Pose {
  id: string;
  label: string;
  group: PoseGroup;
  before: string;
  inL: string;
  inR: string;
  after: string;
  mid: string;
  low: string;
  moods: Mood[];
}
const pose = (
  group: PoseGroup,
  id: string,
  label: string,
  keys: string,
  at: Partial<Pick<Pose, 'before' | 'inL' | 'inR' | 'after' | 'mid' | 'low'>>,
): Pose => ({
  id,
  label,
  group,
  before: '',
  inL: '',
  inR: '',
  after: '',
  mid: '',
  low: '',
  ...at,
  moods: moods(keys),
});
const ALL = 'hlscawzgb';
export const POSES: readonly Pose[] = [
  pose('hand', 'none', '站著', ALL, {}),
  pose('hand', 'wave', '揮手', 'hlsb', { after: 'ノ' }),
  pose('hand', 'bye', '掰掰', 'hscb', { after: 'ノシ' }),
  pose('hand', 'hooray', '好耶', 'hlw', { before: 'ヽ', after: 'ノ' }),
  pose('hand', 'banzai', '萬歲', 'hwg', { before: '＼', after: '／' }),
  pose('hand', 'cheer', '加油', 'hag', { before: '٩', after: 'و' }),
  pose('hand', 'open', '張開手', 'hlc', { before: '⊂', after: '⊃' }),
  pose('hand', 'hug', '抱抱', 'hlsc', { inL: 'づ', after: 'づ' }),
  pose('hand', 'fist', '握拳', 'ag', { inL: 'ง ', after: 'ง' }),
  pose('hand', 'muscle', '秀肌肉', 'gah', { before: 'ᕙ', after: 'ᕗ' }),
  pose('hand', 'salute', '敬禮', 'hgb', { after: 'ゞ' }),
  pose('hand', 'point', '指著', 'ghwa', { after: 'σ' }),
  pose('hand', 'thumb', '讚', 'hg', { after: 'b' }),
  pose('hand', 'pray', '拜託', 'csl', { after: '人' }),
  pose('hand', 'clap', '拍手', 'hl', { after: 'ﾉﾉﾞ☆' }),
  pose('hand', 'hide', '遮臉', 'scw', { inL: '∩', inR: '∩' }),
  pose('hand', 'wipe', '擦眼淚', 'c', { inL: 'っ', inR: 'ｃ' }),
  pose('hand', 'shrug', '攤手', 'gba', { before: '┐', after: '┌' }),

  pose('move', 'heart', '送愛心', 'hls', { after: 'っ♡' }),
  pose('move', 'hold', '抱著愛心', 'lhs', { after: 'っ♡ｃ' }),
  pose('move', 'flower', '送花', 'hls', { after: 'ノ✿' }),
  pose('move', 'tea', '請喝茶', 'hbz', { after: 'っ旦' }),
  pose('move', 'cake', '請吃蛋糕', 'hl', { after: 'っ🍰' }),
  pose('move', 'gift', '送禮物', 'hls', { after: 'っ🎁' }),
  pose('move', 'run', '跑過來', 'hwl', { before: 'ε=ε=', after: 'ノ' }),
  pose('move', 'charge', '衝', 'agh', { before: '≡≡', after: 'っ' }),
  pose('move', 'spin', '轉圈圈', 'hl', { before: '～', after: '～' }),
  pose('move', 'flop', '趴著', 'zcb', { before: '⊂⌒', after: 'つ' }),
  pose('move', 'nap', '睡著了', 'z', { after: ' zZ' }),
  pose('move', 'desk', '趴在桌上', 'zcb', { before: '_', after: '_' }),
  pose('move', 'flip', '翻桌', 'aw', { inL: '╯', after: '╯︵ ┻━┻' }),
  pose('move', 'tidy', '把桌子放好', 'bh', { before: '┬─┬ノ' }),
  pose('move', 'peek', '躲在牆後', 'sb', { before: '┃' }),
  pose('move', 'huh', '疑惑', 'wb', { after: '？' }),

  pose('trpg', 'dice', '擲骰', ALL, { after: 'っ🎲' }),
  pose('trpg', 'diceAll', '一把骰子', 'hwag', { after: 'ノ⌒🎲🎲🎲' }),
  pose('trpg', 'sword', '拿劍', 'agh', { after: 'っ🗡' }),
  pose('trpg', 'cross', '舉十字架', 'awc', { after: 'っ✝' }),
  pose('trpg', 'shield', '舉盾', 'agw', { before: '🛡⊂' }),
  pose('trpg', 'bow', '射箭', 'ag', { after: 'つ➵' }),
  pose('trpg', 'magic', '施法', 'hgal', { after: 'つ━☆ﾟ.*' }),
  pose('trpg', 'heal', '治療', 'hls', { after: 'っ✚' }),
  pose('trpg', 'potion', '喝藥水', 'hbc', { after: 'っ🧪' }),
  pose('trpg', 'search', '調查', 'bgw', { after: 'っ🔍' }),
  pose('trpg', 'light', '手電筒', 'wsb', { after: 'っ🔦' }),
  pose('trpg', 'note', '記筆記', 'bhg', { before: '_〆' }),
  pose('trpg', 'gm', '翻劇本', 'gbh', { after: 'っ📖' }),
  pose('trpg', 'coin', '付錢', 'cgb', { after: 'っ💰' }),
  pose('trpg', 'down', '倒地', 'zwc', { before: '_', after: '∠)_' }),
  pose('trpg', 'mad', '理智歸零', 'wcs', { before: '〰', after: '〰' }),
  pose('trpg', 'ghost', '變成鬼', 'cbzw', { after: 'ノ👻' }),

  pose('body', 'paws', '小手', 'hlsb', { low: 'っ　ｃ' }),
  pose('body', 'holdLow', '捧著愛心', 'hls', { low: 'っ♡ｃ' }),
  pose('body', 'dieLow', '捧著骰子', ALL, { low: 'っ🎲ｃ' }),
  pose('body', 'openLow', '張開手', 'hwc', { low: '⊂　　⊃' }),
  pose('body', 'sit', '坐著', ALL, { low: 'し＿Ｊ' }),
  pose('body', 'table', '在桌子後面', 'bzwh', { low: '￣￣￣￣' }),
  pose('body', 'blanket', '蓋棉被', 'zcb', { low: '[▒▒▒▒]' }),
  pose('body', 'sign', '舉牌子', ALL, { low: '|　　　|' }),

  pose('duo', 'five', '擊掌', 'hlg', { mid: '人' }),
  pose('duo', 'love', '一起捧愛心', 'hls', { mid: 'っ♡ｃ' }),
  pose('duo', 'hands', '牽手', 'hls', { mid: 'つ⊂' }),
  pose('duo', 'embrace', '抱在一起', 'hlc', { before: '⊂', mid: '⊃⊂', after: '⊃' }),
  pose('duo', 'toast', '乾杯', 'hg', { mid: 'っ🍻ｃ' }),
  pose('duo', 'dance', '一起跳舞', 'h', { before: 'ヽ', mid: 'ノヽ', after: 'ノ' }),
  pose('duo', 'duel', '對決', 'ag', { mid: 'っ⚔ｃ' }),
  pose('duo', 'chase', '追著跑', 'hwa', { before: 'ε=', mid: '　ε=' }),
  pose('duo', 'giveTo', '送給你', 'hls', { mid: 'っ🎁　' }),
  pose('duo', 'poke', '戳', 'ghs', { mid: 'σ' }),
  pose('duo', 'talk', '說悄悄話', 'sgb', { mid: '…' }),
];

/* ---------- 裝飾：% 是顏文字的位置 ---------- */
export const DECO_GROUPS = ['spot', 'heart', 'star', 'flower', 'music', 'feel', 'trpg'] as const;
export type DecoGroup = (typeof DECO_GROUPS)[number];
export const NO_DECO = '%';
export const DECOS: Record<DecoGroup, readonly string[]> = {
  spot: [
    '%ﾟ',
    '･%･',
    '% ˖',
    '˖ % ˖',
    '% ₊˚',
    '˚₊ % ₊˚',
    '% ⋅˚',
    '｡ﾟ%ﾟ｡',
    '「%」',
    '【%】',
    '% ///',
    '― % ―',
  ],
  heart: [
    '%♡',
    '♡%',
    '♡%♡',
    '% ♡♡♡',
    '%♥',
    '% ❤︎',
    '♡ % ♥',
    '%₊♡˚',
    '%.｡♡',
    '୨♡୧ %',
    '%  ʚ♡ɞ',
    '❣ % ❣',
  ],
  star: [
    '%☆',
    '☆%☆',
    '%★',
    '% ✩',
    '✩ % ✩',
    '% ✧',
    '✧ % ✧',
    '% ⟡',
    '% ₊⟡˚',
    '%.｡*☆',
    '☆ﾟ.*%*.ﾟ☆',
    '% ☾',
    '☾ % ✩',
    '⊹ % ⊹',
  ],
  flower: [
    '%✿',
    '✿%✿',
    '% ❀',
    '❀ % ❀',
    '% ⚘',
    '% 𓂃',
    '% ☘',
    '% 🌸',
    '🌸%🌸',
    '% ୨୧',
    '୨୧ % ୨୧',
    '𐙚 %',
  ],
  music: ['%♪', '♪%♪', '♬%', '% ♫', '♪ % ♫', '% ♩♪', '～♪ %', '% ♬*ﾟ'],
  feel: [
    '%！',
    '%！？',
    '%…',
    '% 💢',
    '%💦',
    '%;',
    '% zzz',
    '% ᶻ 𝗓',
    '(…) %',
    '% ⚡',
    '％ %',
    '%〜',
    'ｶﾞｰﾝ %',
    '% ﾋﾟｮﾝ',
  ],
  trpg: [
    '🎲 %',
    '% 🎲',
    '% ＜大成功！',
    '% ＜大失敗…',
    '% ＜SAN -1',
    '% ＜過了！',
    '% ＜再骰一次',
    '% ＜輪到我了',
    '% ＜等我一下',
    '% ＜GM 救命',
    '% ＜我有不好的預感',
    '⚔ % ⚔',
    '🕯 % 🕯',
    '🐙 %',
  ],
};
/** 隨機產生時，每種心情常配的裝飾 */
export const MOOD_DECOS: Record<Mood, readonly string[]> = {
  happy: ['%♪', '% ✩', '%☆', '% ₊˚', '%！', '% ✿'],
  love: ['%♡', '♡%♡', '% ❤︎', '%₊♡˚', '% ୨୧'],
  shy: ['% ///', '%…', '%♡', '% ˖', '%💦'],
  cry: ['%…', '%ﾟ', '｡ﾟ%ﾟ｡', '%;'],
  angry: ['% 💢', '%！', '% ⚡', '%…'],
  shock: ['%！？', '%！', '% ⚡', '%💦'],
  sleepy: ['% zzz', '% ᶻ 𝗓', '%…', '% ☾'],
  smug: ['% ✧', '%♪', '%★', '% ⊹'],
  blank: ['%…', '% ˖', '%;'],
};

/* ---------- 種類 ---------- */
export const GENRES = [
  'plain',
  'bare',
  'tiny',
  'soft',
  'sweet',
  'bunny',
  'cat',
  'dog',
  'bear',
  'retro',
  'tall',
  'duo',
  'trpg',
] as const;
export type Genre = (typeof GENRES)[number];
export interface GenreRule {
  /** 左邊的符號（右邊從表裡查） */
  shells: readonly string[];
  ears?: readonly string[];
  cheeks?: readonly string[];
  tops?: readonly string[];
  /** 只用這幾組眼睛 */
  eyes: readonly EyeGroup[];
  mouths?: readonly string[];
  retro?: true | 'both';
  /** 可以用動物的嘴巴 */
  animal?: boolean;
  poses: readonly PoseGroup[];
  /** 站著不動的比例 */
  still: number;
  /** 加裝飾的比例 */
  deco: number;
}
const NEW_EYES: readonly EyeGroup[] = ['dot', 'smile', 'tear', 'mad', 'odd'];
export const GENRE_RULES: Record<Genre, GenreRule> = {
  plain: { shells: ['('], eyes: NEW_EYES, poses: ['hand', 'move'], still: 0.6, deco: 0.2 },
  /* 沒有輪廓，只有眼睛和嘴巴（°꒳°） */
  bare: {
    shells: [''],
    retro: 'both',
    animal: true,
    eyes: NEW_EYES,
    poses: ['hand'],
    still: 1,
    deco: 0,
  },
  tiny: {
    shells: ['₍', '꒰'],
    cheeks: ['', '˶', '｡'],
    eyes: ['dot', 'smile', 'tear', 'mad'],
    poses: ['hand'],
    still: 0.8,
    deco: 0.25,
  },
  soft: {
    shells: ['(', '꒰', '૮'],
    cheeks: ['⸝⸝', '˶', '๑-', '//'],
    eyes: ['dot', 'smile', 'tear', 'mad'],
    poses: ['hand', 'move'],
    still: 0.65,
    deco: 0.3,
  },
  sweet: {
    shells: ['꒰', '(', '₍'],
    ears: ['', 'ᐢ', '՞'],
    cheeks: ['', '⑅', '˶', '✿-', '✿'],
    eyes: ['dot', 'smile', 'tear', 'odd', 'mad'],
    poses: ['move'],
    still: 0.6,
    deco: 0.8,
  },
  bunny: {
    shells: ['₍', '('],
    ears: ['ᐢ', 'ᕬ'],
    cheeks: ['', '', '⸝⸝', '˶'],
    animal: true,
    eyes: NEW_EYES,
    poses: ['hand', 'move'],
    still: 0.65,
    deco: 0.25,
  },
  cat: {
    shells: ['₍', '('],
    ears: ['^', '=^', 'ミ'],
    cheeks: ['', '', '˶', '≡'],
    animal: true,
    eyes: NEW_EYES,
    poses: ['hand', 'move'],
    still: 0.65,
    deco: 0.25,
  },
  dog: {
    shells: ['(', '૮'],
    ears: ['ᐡ', '՞'],
    cheeks: ['', '', '⸝⸝', '｡'],
    animal: true,
    eyes: NEW_EYES,
    poses: ['hand', 'move'],
    still: 0.65,
    deco: 0.25,
  },
  bear: {
    shells: ['ʕ'],
    cheeks: ['', '', '˶', '⸝⸝'],
    eyes: NEW_EYES,
    mouths: ['ᴥ', 'ﻌ'],
    animal: true,
    poses: ['hand', 'move'],
    still: 0.6,
    deco: 0.25,
  },
  retro: {
    shells: ['（', '('],
    cheeks: ['', '', '〃', '*', '//'],
    eyes: ['retro'],
    retro: true,
    poses: ['hand', 'move'],
    still: 0.4,
    deco: 0.35,
  },
  tall: {
    shells: ['(', '（', '꒰'],
    cheeks: ['', '', '⸝⸝', '˶'],
    tops: ['∧＿∧', '/)＿/)', '∩＿∩', 'ᕱ ᕱ', 'へ　へ', '◢◣', '♔'],
    animal: true,
    eyes: NEW_EYES,
    poses: ['body'],
    still: 0.25,
    deco: 0.15,
  },
  duo: {
    shells: ['(', '₍', '꒰'],
    ears: ['', 'ᐢ', '^', 'ᐡ'],
    cheeks: ['', '', '˶'],
    eyes: NEW_EYES,
    poses: ['duo'],
    still: 0,
    deco: 0.1,
  },
  trpg: {
    shells: ['(', '₍'],
    ears: ['', '', '', 'ᐢ', '^', 'ᐡ'],
    eyes: NEW_EYES,
    poses: ['trpg'],
    still: 0.2,
    deco: 0.15,
  },
};
/** 「只有五官」可以整批用同一雙眼睛，只換嘴巴（左眼 右眼，都在 `EYES` 裡） */
export const SAME_EYES = [
  '° °',
  '˙ ˙',
  '• •',
  '^ ^',
  'ᵔ ᵔ',
  '˘ ˘',
  '˃ ˂',
  'T T',
  'ㅠ ㅠ',
  '•̀ •́',
  '◕ ◕',
  '★ ★',
  '♡ ♡',
] as const;
/** 沒有輪廓時特別好看的嘴巴：排在前面 */
export const BARE_BEST = 'ᜊ౿ᴥv꒳ꈊ⌓Ⱉ꒫⩊ᗝヮεoᆺㅂω⌂ᴖ□⏠▾з⍢ᵕᴗ◡▽∀ㅅᗜᗢᗨꇴ᎑';
export type SameEyes = (typeof SAME_EYES)[number];
