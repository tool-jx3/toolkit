/** 材料表：口味、每一層的種類、上面的配料。只有資料，不碰 3D（形狀在 kitchen.ts）。 */
import type { EmblemId } from '@/core/vector/emblems';

/* ---------- 口味 ---------- */

/** [名字, 奶油的顏色, 果凍與果醬的顏色] */
const RAW_FLAVORS = {
  milk: ['牛奶', '#fff8ea', '#fdf3dc'],
  vanilla: ['香草', '#fbe9bd', '#f6d480'],
  strawberry: ['草莓', '#f7a9b4', '#e2263c'],
  raspberry: ['覆盆子', '#e8809a', '#c21246'],
  cherry: ['櫻桃', '#ef9aa4', '#b00f2a'],
  sakura: ['櫻花', '#fbd3dc', '#f59ab4'],
  rose: ['玫瑰', '#f2b6c4', '#e2527e'],
  peach: ['白桃', '#fcd3bd', '#ffa07a'],
  orange: ['柳橙', '#fdc88c', '#ff8a1e'],
  mandarin: ['蜜柑', '#ffd3a0', '#ff9d2e'],
  mango: ['芒果', '#fdc862', '#ffa91f'],
  pineapple: ['鳳梨', '#fbe08c', '#ffd12e'],
  lemon: ['檸檬', '#fdf0a6', '#ffe14a'],
  honey: ['蜂蜜', '#f6d694', '#f2a51c'],
  corn: ['玉米', '#fae39a', '#f8c93a'],
  pear: ['洋梨', '#eef0c0', '#dfe37a'],
  melon: ['哈密瓜', '#cfe8a8', '#86cf5a'],
  matcha: ['抹茶', '#a9bd72', '#5d8a2c'],
  pistachio: ['開心果', '#c5d29a', '#93b04c'],
  mint: ['薄荷', '#b6e6d2', '#3ecfa4'],
  kiwi: ['奇異果', '#cfe08a', '#8cc63a'],
  muscat: ['麝香葡萄', '#dcebb2', '#b4dc6a'],
  ramune: ['彈珠汽水', '#bfe3f4', '#4fc0ee'],
  sea: ['海鹽', '#cfe6ea', '#3aa3c8'],
  blue: ['藍柑', '#a9c8f2', '#1f6be0'],
  blueberry: ['藍莓', '#a9a4d6', '#4b3aa6'],
  lavender: ['薰衣草', '#d3c2ea', '#9a6fd8'],
  taro: ['芋頭', '#c3a8cf', '#8e5fae'],
  grape: ['葡萄', '#b394c8', '#6a1f8e'],
  ube: ['紫薯', '#a077bd', '#6b3a9c'],
  butterfly: ['蝶豆花', '#b8b6ee', '#3a3fd0'],
  chocolate: ['巧克力', '#7a4a34', '#4a2214'],
  dark: ['黑巧克力', '#472a20', '#2a120a'],
  milktea: ['奶茶', '#d8b28c', '#a8652c'],
  coffee: ['咖啡', '#b98d68', '#5e2f12'],
  caramel: ['焦糖', '#dba766', '#c26a14'],
  hojicha: ['焙茶', '#c39a78', '#8a4a22'],
  peanut: ['花生', '#dcb98a', '#b98444'],
  chestnut: ['栗子', '#c9a27c', '#93602e'],
  sesame: ['芝麻', '#8d8784', '#55504e'],
  charcoal: ['竹炭', '#4c4a50', '#232228'],
  squid: ['墨魚', '#35323c', '#17151f'],
  blood: ['血橙', '#e88a78', '#a80a14'],
  poison: ['毒蘋果', '#b9d86a', '#6fc21a'],
  silver: ['月光', '#e4e8f2', '#aebfe2'],
} as const satisfies Record<string, readonly [string, string, string]>;
export type FlavorId = keyof typeof RAW_FLAVORS;
export const FLAVORS = Object.keys(RAW_FLAVORS) as FlavorId[];
export const flavorName = (id: FlavorId): string => RAW_FLAVORS[id][0];
export const creamOf = (id: FlavorId): string => RAW_FLAVORS[id][1];
export const juiceOf = (id: FlavorId): string => RAW_FLAVORS[id][2];

/* ---------- 杯子裡的一層 ---------- */

export type Body = 'cream' | 'clear' | 'cake' | 'grain';
/** [名字, 種類, 說明用的類別] */
const RAW_LAYERS = {
  whip: ['鮮奶油', 'cream'],
  mousse: ['慕斯', 'cream'],
  ice: ['冰淇淋', 'cream'],
  jelly: ['果凍', 'clear'],
  sauce: ['果醬', 'clear'],
  soda: ['氣泡飲', 'clear'],
  galaxy: ['星空果凍', 'clear'],
  sponge: ['海綿蛋糕', 'cake'],
  brownie: ['布朗尼', 'cake'],
  flakes: ['玉米片', 'grain'],
  crumb: ['餅乾碎', 'grain'],
  granola: ['堅果脆', 'grain'],
  boba: ['珍珠', 'grain'],
  beans: ['蜜紅豆', 'grain'],
  cubes: ['水果丁', 'grain'],
  crushed: ['碎冰', 'grain'],
  marbles: ['彈珠糖', 'grain'],
} as const satisfies Record<string, readonly [string, Body]>;
export type LayerKind = keyof typeof RAW_LAYERS;
export const LAYER_KINDS = Object.keys(RAW_LAYERS) as LayerKind[];
export const layerName = (k: LayerKind): string => RAW_LAYERS[k][0];
export const layerBody = (k: LayerKind): Body => RAW_LAYERS[k][1];
/** 這幾種的顏色和口味沒有關係 */
export const LAYER_COLOR: Partial<Record<LayerKind, readonly [string, string]>> = {
  sponge: ['#f3d38c', '#c98d48'],
  brownie: ['#4a2a1e', '#2e1810'],
  flakes: ['#eeb04e', '#d98a2b'],
  crumb: ['#c98f55', '#8f5a2c'],
  granola: ['#c89152', '#8a5a34'],
  boba: ['#2c1a16', '#4c2c22'],
  beans: ['#6e2226', '#4c1518'],
  crushed: ['#eef8ff', '#cfe9f8'],
  marbles: ['#8fd0f4', '#ffb3cf'],
};

export const BITS = {
  none: '沒有',
  blueberry: '藍莓',
  cherry: '櫻桃',
  berrySlice: '草莓片',
  grape: '葡萄',
  citrus: '柑橘片',
  kiwi: '奇異果片',
  boba: '珍珠',
  sakura: '櫻花',
  heart: '愛心',
  star: '星星',
  goldLeaf: '金箔',
  gem: '寶石',
  goldfish: '金魚',
  jellyfish: '水母',
  eyeball: '眼球',
  skull: '骷髏',
  d20: '二十面骰',
} as const;
export type BitKind = keyof typeof BITS;
export const BIT_KINDS = Object.keys(BITS) as BitKind[];
export const BIT_COLOR: Record<BitKind, readonly [string, string]> = {
  none: ['#ffffff', '#ffffff'],
  blueberry: ['#2f3a78', '#8d9ccb'],
  cherry: ['#b3122c', '#5a0c18'],
  berrySlice: ['#e0283c', '#fff1e6'],
  grape: ['#a8cf62', '#7fae3e'],
  citrus: ['#ff9a2e', '#f47c12'],
  kiwi: ['#9acb3e', '#8a6a3c'],
  boba: ['#2c1a16', '#4c2c22'],
  sakura: ['#fbd0dc', '#ee7f9f'],
  heart: ['#f25a7e', '#ffffff'],
  star: ['#ffd84d', '#ffffff'],
  goldLeaf: ['#f0bf55', '#ffffff'],
  gem: ['#46b8e8', '#c9f0ff'],
  goldfish: ['#f2542d', '#fff4e6'],
  jellyfish: ['#cfe4ff', '#f3b8e4'],
  eyeball: ['#3f9ad8', '#d8323c'],
  skull: ['#fbf4e4', '#ffffff'],
  d20: ['#8a2be0', '#ffffff'],
};

/* ---------- 上面的配料 ---------- */

export const GROUPS = [
  { id: 'ice', label: '冰' },
  { id: 'cream', label: '奶油' },
  { id: 'fruit', label: '水果' },
  { id: 'snack', label: '餅乾點心' },
  { id: 'choco', label: '巧克力' },
  { id: 'trpg', label: '跑團' },
  { id: 'deco', label: '花與糖' },
] as const;
export type GroupId = (typeof GROUPS)[number]['id'];

/** 預設放哪裡：正中央、冰淇淋並排、靠外圈、插在後面、插在旁邊 */
export type Spot = 'top' | 'scoop' | 'side' | 'back' | 'stab';
export interface Topping {
  name: string;
  group: GroupId;
  colors: readonly [string, string];
  /** 換口味時跟著變的是哪一種色調；沒有＝顏色和口味無關 */
  tone?: 'cream' | 'juice';
  spot: Spot;
  size?: number;
  tip?: number;
  lean?: number;
  /** 寬寬的一片：放在正後方，抬到冰淇淋上面 */
  crest?: boolean;
  /** 用得到的欄位 */
  uses?: readonly ('emblem' | 'text' | 'image' | 'draw')[];
  emblem?: EmblemId;
  text?: string;
  /** 看不出第二個顏色 */
  plain?: boolean;
  /** 卡片上不接口味的名字 */
  own?: boolean;
}
const t = (
  name: string,
  group: GroupId,
  a: string,
  b: string,
  spot: Spot = 'side',
  more: Partial<Topping> = {},
): Topping => ({ name, group, colors: [a, b], spot, ...more });

export const TOPPINGS = {
  /* 冰 */
  scoop: t('冰淇淋球', 'ice', '#fbe9bd', '#4a2a1c', 'scoop', { tone: 'cream', plain: true }),
  scoopSmall: t('小冰淇淋球', 'ice', '#f7a9b4', '#4a2a1c', 'scoop', { tone: 'cream', plain: true }),
  scoopChip: t('脆片冰淇淋', 'ice', '#b6e6d2', '#3a1f16', 'scoop', { tone: 'cream' }),
  scoopRipple: t('果醬紋冰淇淋', 'ice', '#fff8ea', '#c21246', 'scoop', { tone: 'cream' }),
  scoopSeed: t('香草籽冰淇淋', 'ice', '#fbe9bd', '#2b1c14', 'scoop', { tone: 'cream' }),
  bearScoop: t('熊熊冰淇淋', 'ice', '#c39a78', '#f3c9b0', 'scoop', { tone: 'cream' }),
  catScoop: t('貓貓冰淇淋', 'ice', '#8d8784', '#f5b3bf', 'scoop', { tone: 'cream' }),
  bunnyScoop: t('兔兔冰淇淋', 'ice', '#fff8ea', '#f7b6c4', 'scoop', { tone: 'cream' }),
  ghostScoop: t('幽靈冰淇淋', 'ice', '#fdfbf6', '#fdfbf6', 'scoop', { tone: 'cream', plain: true }),
  softServe: t('霜淇淋', 'ice', '#fff8ea', '#fff8ea', 'top', { tone: 'cream' }),
  shaved: t('刨冰', 'ice', '#f43b5a', '#f4fbff', 'top', { tone: 'juice' }),
  popsicle: t('冰棒', 'ice', '#ff8fb4', '#8fd6f6', 'back', { tone: 'juice', lean: 14 }),
  /* 奶油 */
  creamStar: t('星形擠花', 'cream', '#fffaf0', '#fffaf0', 'top', { tone: 'cream' }),
  creamTall: t('高高的擠花', 'cream', '#fffaf0', '#fffaf0', 'top', { tone: 'cream' }),
  creamRound: t('圓形擠花', 'cream', '#fffaf0', '#fffaf0', 'side', { tone: 'cream' }),
  creamDot: t('小擠花', 'cream', '#fffaf0', '#fffaf0', 'side', { tone: 'cream', size: 80 }),
  creamRose: t('玫瑰擠花', 'cream', '#f7c9d2', '#e8879d', 'top', { tone: 'cream', tip: -28 }),
  quenelle: t('橄欖形奶油', 'cream', '#fbe9bd', '#fbe9bd', 'side', { tone: 'cream', plain: true }),
  cottonCandy: t('棉花糖雲', 'cream', '#fbc4d8', '#c5dcf8', 'top', { own: true }),
  marshmallow: t('棉花糖', 'cream', '#fffaf4', '#d49a5c', 'side', { own: true }),
  /* 水果 */
  strawberry: t('草莓', 'fruit', '#d81f33', '#fbd9cf', 'side', { own: true }),
  strawberryHalf: t('草莓切片', 'fruit', '#d81f33', '#fff0e8', 'side', { own: true, lean: -12 }),
  cherry: t('櫻桃', 'fruit', '#b3122c', '#6d8a3c', 'top', { own: true, plain: true }),
  cherryPair: t('雙生櫻桃', 'fruit', '#b3122c', '#6d8a3c', 'side', { own: true, plain: true }),
  blueberry: t('藍莓', 'fruit', '#2f3a78', '#8d9ccb', 'side', { own: true }),
  berries: t('藍莓堆', 'fruit', '#2f3a78', '#8d9ccb', 'side', { own: true }),
  raspberry: t('覆盆子', 'fruit', '#c8143c', '#ea4a68', 'side', { own: true }),
  blackberry: t('黑莓', 'fruit', '#2a1430', '#54284f', 'side', { own: true }),
  currant: t('紅醋栗', 'fruit', '#d3121e', '#5d8f3a', 'side', { own: true, plain: true, lean: 20 }),
  grape: t('麝香葡萄', 'fruit', '#a8cf62', '#dcebb2', 'side', { own: true }),
  orange: t('柳橙片', 'fruit', '#ff9a2e', '#f47c12', 'back', { own: true, lean: 10 }),
  lemon: t('檸檬片', 'fruit', '#ffe45c', '#f7cf1e', 'back', { own: true, size: 82, lean: 10 }),
  orangeHalf: t('柳橙角', 'fruit', '#ff9a2e', '#f47c12', 'side', { own: true, tip: 180, lean: 14 }),
  kiwi: t('奇異果片', 'fruit', '#8cc63a', '#7d5c34', 'back', { own: true, lean: 10 }),
  banana: t('香蕉片', 'fruit', '#fbeab4', '#8a6a3c', 'side', { own: true, tip: -50 }),
  peach: t('水蜜桃', 'fruit', '#ffc98a', '#ef6a5a', 'side', { own: true }),
  mango: t('芒果', 'fruit', '#ffb02e', '#ffa01a', 'side', { own: true }),
  melonBall: t('哈密瓜球', 'fruit', '#a5d678', '#a5d678', 'side', { own: true, plain: true }),
  watermelon: t('西瓜', 'fruit', '#ee3a44', '#2f7a38', 'back', { own: true, lean: 10 }),
  fig: t('無花果', 'fruit', '#5a2f55', '#c4344e', 'side', { own: true }),
  appleBunny: t('兔子蘋果', 'fruit', '#fff4cf', '#d42430', 'side', { own: true }),
  /* 餅乾點心 */
  macaron: t('馬卡龍', 'snack', '#f3a3b5', '#fff3e2', 'side', { tone: 'cream', tip: 70 }),
  cookie: t('巧克力豆餅乾', 'snack', '#cf924f', '#3a1f16', 'back', { own: true, tip: -82 }),
  sandwich: t('夾心餅乾', 'snack', '#33241f', '#fffaf0', 'back', { own: true, tip: -82 }),
  wafer: t('捲心酥', 'snack', '#e6b978', '#7a4526', 'stab', { own: true, lean: 18 }),
  pocky: t('巧克力棒', 'snack', '#4a2a1c', '#e2ae66', 'stab', { own: true, lean: 14 }),
  cone: t('甜筒帽', 'snack', '#dca35a', '#dca35a', 'top', { own: true, plain: true, lean: 12 }),
  waffle: t('格子鬆餅', 'snack', '#dca04e', '#dca04e', 'back', {
    own: true,
    plain: true,
    lean: 12,
  }),
  pretzel: t('蝴蝶餅', 'snack', '#9a5524', '#fff8ec', 'back', { own: true }),
  donut: t('甜甜圈', 'snack', '#f59ab6', '#d79a52', 'back', { tone: 'cream', tip: -78 }),
  pudding: t('布丁', 'snack', '#fbd77a', '#6e3010', 'top', { own: true }),
  mochi: t('麻糬', 'snack', '#fbd3dc', '#fbd3dc', 'side', { tone: 'cream', plain: true }),
  dango: t('三色糰子', 'snack', '#f7a9b9', '#a9bd72', 'stab', { own: true, lean: 16 }),
  pancake: t('小鬆餅', 'snack', '#c98238', '#ffe08a', 'top', { own: true, size: 90 }),
  popcorn: t('爆米花', 'snack', '#fff6dc', '#f2bc4e', 'side', { own: true }),
  croissant: t('可頌', 'snack', '#d18a3a', '#d18a3a', 'side', { own: true, plain: true }),
  cakeSlice: t('切片蛋糕', 'snack', '#f7b9c4', '#fffaf0', 'side', { tone: 'cream' }),
  emblemCookie: t('圖案餅乾', 'snack', '#d9a05a', '#fffaf0', 'back', {
    own: true,
    uses: ['emblem'],
    emblem: 'crescent',
    lean: 8,
  }),
  picCookie: t('圖片餅乾', 'snack', '#e2b06c', '#fffaf0', 'back', {
    own: true,
    uses: ['image', 'text'],
    plain: true,
    lean: 6,
  }),
  /* 巧克力 */
  plaque: t('文字巧克力片', 'choco', '#4a2a1c', '#fff3dc', 'back', {
    own: true,
    uses: ['text'],
    text: '調查員',
    lean: 6,
  }),
  drawn: t('自己畫的巧克力', 'choco', '#4a2a1c', '#4a2a1c', 'back', {
    own: true,
    uses: ['draw'],
    plain: true,
    lean: 4,
    crest: true,
  }),
  emblemChoco: t('圖案巧克力', 'choco', '#4a2a1c', '#4a2a1c', 'back', {
    own: true,
    uses: ['emblem'],
    emblem: 'key',
    plain: true,
    lean: 6,
  }),
  bar: t('板狀巧克力', 'choco', '#54301f', '#54301f', 'back', { own: true, plain: true, lean: 12 }),
  curl: t('巧克力捲', 'choco', '#4a2a1c', '#f2dcc0', 'stab', { own: true, lean: 14 }),
  ringChoco: t('巧克力圈', 'choco', '#4a2a1c', '#4a2a1c', 'back', { own: true, plain: true }),
  shard: t('巧克力碎片', 'choco', '#5b8f3e', '#e9f0cf', 'back', { own: true, lean: 6 }),
  truffle: t('松露巧克力', 'choco', '#4a2a1c', '#fff3e0', 'side', { own: true }),
  catEars: t('貓耳', 'choco', '#3a2622', '#f5b3bf', 'back', { own: true, crest: true }),
  bunnyEars: t('兔耳', 'choco', '#fff6ee', '#f7b6c4', 'back', { own: true, crest: true }),
  horns: t('惡魔角', 'choco', '#3a0d18', '#d8323c', 'back', { own: true, crest: true }),
  batWings: t('惡魔翅膀', 'choco', '#2c1c2c', '#6a2a50', 'back', {
    own: true,
    crest: true,
    size: 85,
  }),
  angelWings: t('天使翅膀', 'choco', '#ffffff', '#e6ddea', 'back', {
    own: true,
    crest: true,
    size: 95,
  }),
  butterfly: t('蝴蝶', 'choco', '#5fb4ea', '#1c2a5a', 'side', { own: true, lean: 14 }),
  circleRune: t('魔法陣', 'choco', '#4a2a1c', '#f0bf55', 'back', { own: true, crest: true }),
  /* 跑團 */
  d20: t('二十面骰糖', 'trpg', '#7a2be0', '#fff4d6', 'top', { own: true }),
  d12: t('十二面骰糖', 'trpg', '#1f9a78', '#fff4d6', 'side', { own: true, size: 85 }),
  d10: t('十面骰糖', 'trpg', '#d6264a', '#fff4d6', 'side', { own: true, size: 85 }),
  d8: t('八面骰糖', 'trpg', '#2a6fe0', '#fff4d6', 'side', { own: true, size: 85 }),
  d6: t('六面骰糖', 'trpg', '#f7f1e4', '#3a2622', 'side', { own: true, size: 80 }),
  d4: t('四面骰糖', 'trpg', '#f09a1a', '#fff4d6', 'side', { own: true, size: 85 }),
  skull: t('骷髏糖', 'trpg', '#fbf4e4', '#fbf4e4', 'side', { own: true, plain: true }),
  eyeball: t('眼球果凍', 'trpg', '#3f9ad8', '#d8323c', 'side', { own: true }),
  tentacle: t('觸手', 'trpg', '#5d3a86', '#e6b4d0', 'back', { own: true, lean: 6 }),
  ghost: t('幽靈蛋白霜', 'trpg', '#fdfbf6', '#fdfbf6', 'top', { own: true, plain: true }),
  slime: t('史萊姆', 'trpg', '#4fb4ee', '#4fb4ee', 'top', { own: true, plain: true }),
  potion: t('小藥水瓶', 'trpg', '#d8203c', '#b98a58', 'side', { own: true }),
  gem: t('寶石糖', 'trpg', '#3fb0e6', '#d6f4ff', 'side', { own: true }),
  amber: t('琥珀糖', 'trpg', '#b9a4f0', '#f7c3dc', 'side', { own: true }),
  mushroom: t('毒菇', 'trpg', '#cf2030', '#fff8ec', 'side', { own: true }),
  pumpkin: t('南瓜燈', 'trpg', '#f08a1c', '#f08a1c', 'side', { own: true, plain: true }),
  spider: t('蜘蛛', 'trpg', '#241a20', '#e02838', 'side', { own: true, size: 80 }),
  paw: t('貓掌麻糬', 'trpg', '#fffaf4', '#f59fb2', 'side', { own: true, lean: -14 }),
  bone: t('骨頭餅乾', 'trpg', '#f5e4bd', '#f5e4bd', 'stab', { own: true, plain: true, lean: 14 }),
  tomb: t('墓碑餅乾', 'trpg', '#a8a29c', '#3a3632', 'back', {
    own: true,
    uses: ['text'],
    text: 'R.I.P.',
    lean: 5,
  }),
  coffin: t('棺材巧克力', 'trpg', '#3a2320', '#e0b04a', 'back', { own: true, lean: 6 }),
  book: t('魔導書', 'trpg', '#5a1f2a', '#e0b04a', 'side', { own: true, size: 85, lean: -10 }),
  pick: t('圖案插籤', 'trpg', '#e8b64c', '#e8b64c', 'stab', {
    own: true,
    uses: ['emblem'],
    emblem: 'sword',
    lean: 10,
  }),
  flag: t('小旗子', 'trpg', '#d8323c', '#f0bf55', 'stab', {
    own: true,
    uses: ['text', 'image'],
    text: '存活',
    lean: 6,
  }),
  parasol: t('小陽傘', 'trpg', '#ef5a7a', '#fff3e0', 'stab', { own: true, lean: 24 }),
  planet: t('行星糖', 'trpg', '#e8935a', '#f7d9a0', 'top', { own: true }),
  goldfish: t('金魚', 'trpg', '#f2542d', '#fff4e6', 'side', { own: true }),
  jellyfish: t('水母', 'trpg', '#cfe4ff', '#f3b8e4', 'top', { own: true }),
  /* 花與糖 */
  mint: t('薄荷葉', 'deco', '#4f9a44', '#4f9a44', 'side', { own: true, plain: true }),
  rosemary: t('迷迭香', 'deco', '#5f8a5a', '#5f8a5a', 'stab', { own: true, plain: true, lean: 16 }),
  pansy: t('三色堇', 'deco', '#b98be0', '#5b2a8a', 'side', { own: true, tip: 60 }),
  sakura: t('櫻花', 'deco', '#fcdbe4', '#ee7f9f', 'side', { own: true, tip: -55 }),
  rose: t('玫瑰', 'deco', '#d11f3a', '#7a0a1c', 'side', { own: true, tip: -48 }),
  spiderLily: t('彼岸花', 'deco', '#d8141e', '#8f0a14', 'stab', { own: true, lean: 10 }),
  maple: t('楓葉', 'deco', '#f2a02c', '#d2361e', 'back', { own: true, lean: 6 }),
  plume: t('羽毛', 'deco', '#ffffff', '#bcd4f0', 'stab', { own: true, lean: 14 }),
  ribbon: t('緞帶', 'deco', '#ef5a7a', '#ffffff', 'side', { own: true }),
  goldLeaf: t('金箔', 'deco', '#f0bf55', '#f0bf55', 'top', { own: true, plain: true }),
  lace: t('糖網', 'deco', '#e2a24a', '#e2a24a', 'back', { own: true, crest: true, plain: true }),
  pearls: t('銀珠', 'deco', '#e8eaf0', '#f0c76a', 'side', { own: true }),
  konpeito: t('金平糖', 'deco', '#ffc3d6', '#bfe3f4', 'side', { own: true }),
  heart: t('愛心糖', 'deco', '#f0486e', '#f0486e', 'side', { own: true, plain: true }),
  cube: t('果凍方塊', 'deco', '#5cc4ee', '#5cc4ee', 'side', { tone: 'juice', plain: true }),
  candle: t('蠟燭', 'deco', '#ffffff', '#f28aa8', 'stab', { own: true }),
  sparkler: t('仙女棒', 'deco', '#ffc94a', '#ffc94a', 'stab', { own: true, plain: true, lean: 8 }),
} satisfies Record<string, Topping>;
export type ToppingKind = keyof typeof TOPPINGS;
export const TOPPING_KINDS = Object.keys(TOPPINGS) as ToppingKind[];
export const toppingOf = (k: ToppingKind): Topping => TOPPINGS[k];

/* ---------- 淋醬、灑粉 ---------- */

export const SYRUPS = {
  none: '沒有',
  zigzag: '來回淋',
  spiral: '繞圈淋',
  drip: '從上面流下來',
} as const;
export type SyrupKind = keyof typeof SYRUPS;
export const SPRINKLES = {
  none: '沒有',
  rods: '彩色糖針',
  beads: '糖珠',
  stars: '星星糖',
  hearts: '愛心糖',
  nuts: '堅果碎',
  gold: '金箔屑',
} as const;
export type SprinkleKind = keyof typeof SPRINKLES;
