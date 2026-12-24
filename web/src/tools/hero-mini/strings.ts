/** 介面文字與選項的名稱 */
import type { BaseShape, Ground } from './base';
import type { Form } from './body';
import type { Emblem, Item } from './gear';
import type { Beard, Hair } from './head';
import type { ColorId, RollPart } from './presets';
import type { Build, Race } from './races';
import type { Back, Belt, Bottom, Gloves, Hat, Shoes, Shoulders, Top } from './wear';

export const RACE_LABEL: Record<Race, string> = {
  human: '人類',
  elf: '精靈',
  dwarf: '矮人',
  halfling: '半身人',
  gnome: '地侏',
  orc: '獸人',
  goblin: '哥布林',
  horned: '魔裔',
  dragon: '龍裔',
  cat: '貓族',
  giant: '巨人',
  bones: '骸骨',
};
export const FORM_LABEL: Record<Form, string> = { m: '男性', f: '女性' };
export const BUILD_LABEL: Record<Build, string> = {
  slim: '纖細',
  normal: '一般',
  strong: '壯碩',
  stout: '圓潤',
};
export const HAIR_LABEL: Record<Hair, string> = {
  short: '短髮',
  swept: '往後梳',
  bob: '鮑伯頭',
  long: '長直髮',
  wavy: '長捲髮',
  ponytail: '馬尾',
  braid: '麻花辮',
  twin: '雙馬尾',
  bun: '盤髮',
  mohawk: '龐克頭',
  spiky: '刺蝟頭',
  topknot: '髮髻',
  side: '側分',
  bald: '光頭',
};
export const BEARD_LABEL: Record<Beard, string> = {
  none: '沒有',
  stubble: '鬍渣',
  mustache: '八字鬍',
  goatee: '山羊鬍',
  full: '落腮鬍',
  long: '長鬍子',
  braided: '編辮的鬍子',
};
export const HAT_LABEL: Record<Hat, string> = {
  none: '沒有',
  hood: '兜帽',
  wizard: '巫師帽',
  brim: '寬邊帽',
  tricorn: '三角帽',
  cap: '頭盔',
  great: '全罩頭盔',
  horned: '有角的頭盔',
  winged: '有翼的頭盔',
  crown: '王冠',
  circlet: '額飾',
  bandana: '頭巾',
};
export const TOP_LABEL: Record<Top, string> = {
  tunic: '短袖上衣',
  shirt: '長袖上衣',
  vest: '背心',
  leather: '皮甲',
  scale: '鱗甲',
  chain: '鎖子甲',
  plate: '板甲',
  robe: '寬袖長袍',
  coat: '長外套',
  fur: '毛皮背心',
  wrap: '斜肩布衣',
  bare: '打赤膊',
};
export const BOTTOM_LABEL: Record<Bottom, string> = {
  pants: '長褲',
  loose: '燈籠褲',
  shorts: '短褲',
  skirt: '及膝裙',
  gown: '長裙襬',
  tabard: '前後布片',
  tasset: '腿甲',
  pelt: '毛皮裙',
};
export const SHOES_LABEL: Record<Shoes, string> = {
  boots: '短靴',
  tall: '長靴',
  plate: '鐵靴',
  shoes: '布鞋',
  furred: '毛皮靴',
  bare: '光腳',
};
export const GLOVES_LABEL: Record<Gloves, string> = {
  none: '沒有',
  gloves: '手套',
  bracer: '護腕',
  gauntlet: '鐵手套',
  wraps: '纏布',
};
export const SHOULDERS_LABEL: Record<Shoulders, string> = {
  none: '沒有',
  leather: '皮肩甲',
  plate: '層層肩甲',
  round: '圓肩甲',
  spiked: '帶刺肩甲',
  fur: '毛皮',
  cloth: '蓬袖',
};
export const BELT_LABEL: Record<Belt, string> = {
  none: '沒有',
  belt: '皮帶',
  pouches: '小包',
  sash: '布腰帶',
  rope: '繩子',
  skulls: '骷髏腰帶',
};
export const BACK_LABEL: Record<Back, string> = {
  none: '沒有',
  cape: '披風',
  torn: '破披風',
  pack: '背包',
  quiver: '箭袋',
  blade: '背著劍',
  feather: '羽翼',
  bat: '蝠翼',
  scroll: '卷軸',
};
export const ITEM_LABEL: Record<Item, string> = {
  none: '沒有',
  sword: '長劍',
  great: '巨劍',
  katana: '太刀',
  rapier: '細劍',
  dagger: '匕首',
  axe: '斧頭',
  greataxe: '雙刃巨斧',
  hammer: '戰鎚',
  maul: '巨鎚',
  mace: '釘頭錘',
  spear: '長矛',
  halberd: '戟',
  scythe: '大鐮刀',
  staff: '寶珠法杖',
  crook: '木杖',
  crystal: '水晶法杖',
  wand: '魔杖',
  bow: '弓',
  crossbow: '弩',
  pistol: '手槍',
  round: '圓盾',
  kite: '鳶盾',
  tower: '塔盾',
  book: '魔法書',
  orb: '寶珠',
  flame: '魔法火焰',
  torch: '火把',
  lantern: '提燈',
  potion: '藥水',
  mug: '酒杯',
  lute: '魯特琴',
  skull: '頭骨',
  banner: '旗幟',
};
export const EMBLEM_LABEL: Record<Emblem, string> = {
  none: '沒有',
  cross: '十字',
  star: '星星',
  moon: '月亮',
  lion: '獅子',
  tree: '樹',
  skull: '骷髏',
  flame: '火焰',
};
export const BASE_LABEL: Record<BaseShape, string> = {
  round: '圓形',
  square: '方形',
  hex: '六角形',
  tall: '展示台',
  none: '只有腳下',
};
export const GROUND_LABEL: Record<Ground, string> = {
  plain: '平的',
  slab: '石板',
  cobble: '鵝卵石',
  wood: '木板',
  grass: '草地',
  rock: '岩石',
  sand: '沙地',
  snow: '雪地',
  water: '水面',
  ruin: '遺跡',
  grave: '墓地',
  circle: '魔法陣',
};
export const COLOR_LABEL: Record<ColorId, string> = {
  skin: '皮膚',
  hair: '頭髮',
  eye: '眼睛',
  main: '主色（衣服）',
  second: '副色（褲子、披風）',
  light: '淺色（內衣、毛皮）',
  leather: '皮革',
  metal: '金屬',
  trim: '邊與裝飾',
  wood: '木頭',
  glow: '魔法、寶石',
  base: '底座',
  ground: '地面',
};
export const ROLL_LABEL: Record<RollPart, string> = {
  all: '隨機一個',
  look: '只換長相',
  gear: '只換裝備與姿勢',
  color: '只換配色',
};
export const S = {
  file: '冒險者棋子',
  canvas: '棋子的立體預覽：拖曳轉動、滾輪縮放',
  noWebgl: '這個瀏覽器沒辦法顯示 3D 畫面，請換一個瀏覽器，或打開硬體加速。',
  building: '正在做模型…',
  failed: '這個組合做不出模型，請換一個零件再試。',
  usage: [
    '從「開始」挑一個範例，或按「隨機一個」，再到「人物」「衣服」「裝備」「姿勢」一樣一樣換。',
    '在預覽上拖曳可以轉，滾輪或兩指縮放。',
    '「底座」選形狀、大小、地面，可以刻名字、留磁鐵洞。',
    '要印出來：到「匯出」選身高，存成 STL，放進切片軟體。整個棋子是一塊封閉的模型，不用再修。',
    '手、武器、披風下面是懸空的，切片時要打開支撐。光固化（樹脂）印得比較細；用線材印建議把身高設到 54 mm 以上。',
    '「顏色」只影響畫面、圖片和 GLB；STL 沒有顏色。',
    '圖片存成 PNG、關掉底色，可以直接當 CCFOLIA 的棋子。',
  ],
} as const;
