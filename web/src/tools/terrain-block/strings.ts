import type { Brush, Form, Outline } from './land';
import type { Aspect, Fall, LabelLook, Liquid, Move, Plant, ThingKind, Time, Town } from './model';

export const FORM_LABEL: Record<Form, string> = {
  valley: '河谷',
  coast: '海岸',
  island: '海島',
  isles: '群島',
  canyon: '峽谷',
  alpine: '高山',
  dunes: '沙丘',
  volcano: '火山',
  lake: '湖泊',
  delta: '濕地',
  mesa: '台地',
  crater: '隕石坑',
  plain: '平原',
  flat: '空白平地',
};
export const OUTLINE_LABEL: Record<Outline, string> = {
  square: '方塊',
  circle: '圓形',
  hexagon: '六角',
  floating: '浮空島',
};
export const BRUSH_LABEL: Record<Brush, string> = {
  up: '堆高',
  down: '挖低',
  flat: '整平',
  soft: '柔化',
  rugged: '崎嶇',
  road: '畫路',
  forest: '種樹',
  clear: '清空',
};
export const BRUSH_HINT: Record<Brush, string> = {
  up: '按住不放會一直堆高；按著 Shift 變成挖低。',
  down: '挖到水面以下就會有水；按著 Shift 變成堆高。',
  flat: '刷過的地方變成和下筆那一點一樣高。',
  soft: '把太尖、太陡的地方磨圓。',
  rugged: '加上高高低低的石頭地。',
  road: '畫出一條土路，路上不長樹、不蓋房子。',
  forest: '刷過的地方長出樹林，種類在「自然」那一頁選。',
  clear: '拿掉刷過的樹、石頭、房子和路。',
};
export const LIQUID_LABEL: Record<Liquid, string> = {
  none: '沒有',
  water: '水',
  ice: '冰',
  lava: '岩漿',
  swamp: '毒沼',
};
export const PLANT_LABEL: Record<Plant, string> = {
  mixed: '混合林',
  conifer: '針葉樹',
  broad: '闊葉樹',
  palm: '椰子樹',
  dead: '枯樹',
  cactus: '仙人掌',
  bamboo: '竹子',
  mushroom: '大蘑菇',
  crystal: '水晶',
};
export const TOWN_LABEL: Record<Town, string> = {
  none: '沒有',
  village: '紅瓦村莊',
  north: '北國木屋',
  japan: '和風村落',
  desert: '沙漠土屋',
  stone: '石造城鎮',
  camp: '帳篷營地',
  ruins: '古代遺跡',
};
export const THING_LABEL: Record<ThingKind, string> = {
  castle: '城堡',
  tower: '高塔',
  church: '教堂',
  lighthouse: '燈塔',
  windmill: '風車',
  house: '大房子',
  well: '水井',
  bridge: '拱橋',
  torii: '鳥居',
  pagoda: '寶塔',
  pyramid: '金字塔',
  obelisk: '方尖碑',
  stones: '巨石陣',
  temple: '神殿遺跡',
  graves: '墓地',
  tent: '帳篷',
  campfire: '營火',
  flag: '旗子',
  boat: '小船',
  ship: '帆船',
  cave: '洞口',
  portal: '傳送門',
  crystal: '大水晶',
  bigtree: '巨樹',
  bones: '巨獸骨骸',
  witchhut: '女巫小屋',
};
export const THING_GROUP: readonly { label: string; kinds: readonly ThingKind[] }[] = [
  {
    label: '建築',
    kinds: ['castle', 'tower', 'church', 'lighthouse', 'windmill', 'house', 'witchhut'],
  },
  { label: '和風', kinds: ['torii', 'pagoda'] },
  { label: '古代', kinds: ['pyramid', 'obelisk', 'stones', 'temple', 'graves'] },
  { label: '路上', kinds: ['bridge', 'well', 'tent', 'campfire', 'flag', 'cave'] },
  { label: '水上', kinds: ['boat', 'ship'] },
  { label: '奇幻', kinds: ['portal', 'crystal', 'bigtree', 'bones'] },
];
export const TIME_LABEL: Record<Time, string> = {
  dawn: '清晨',
  day: '白天',
  dusk: '黃昏',
  night: '夜晚',
};
export const FALL_LABEL: Record<Fall, string> = {
  none: '沒有',
  rain: '雨',
  snow: '雪',
  petal: '花瓣',
  leaf: '落葉',
  ash: '灰燼',
  spark: '火星',
};
export const LABEL_LOOK_LABEL: Record<LabelLook, string> = {
  sign: '牌子',
  flag: '旗子',
  pin: '圖釘',
  plain: '只有字',
};
export const ASPECT_LABEL: Record<Aspect, string> = {
  '1:1': '1:1',
  '4:3': '4:3',
  '16:9': '16:9',
  '3:4': '3:4',
  '9:16': '9:16',
};
export const MOVE_LABEL: Record<Move, string> = {
  still: '鏡頭不動',
  turn: '轉一圈',
  sway: '左右擺',
};

export const S = {
  name: '立體地形沙盤',
  file: '地形',
  canvas: '立體地形',
  noWebgl:
    '這個瀏覽器不能顯示 3D（WebGL 沒有打開），換 Chrome、Edge、Firefox 或 Safari 的新版本再試。',
  slow: '這台裝置畫得比較慢，先把水和天氣的動畫停住了。匯出不受影響。',
  tooMany: '雕刻的筆畫太多了。先復原幾筆，或存好圖片後從新的地形開始。',
  usage: [
    '在「地形」選一種地形或範本，按「換一個」會產生新的樣子；用起伏、侵蝕、水面調整。',
    '到「雕刻」直接在畫面上拖曳：堆高、挖低、整平、畫路、種樹。雕刻時用滑鼠右鍵（手機用兩指）轉動。',
    '「自然」決定樹、石頭和村莊；「地標」把城堡、塔、橋放到想要的地方；「地名」插上牌子。',
    '「光線」換時間、天氣和顏色；右上角的箭頭可以復原。',
    '「匯出」可以存成這個角度的圖片、有格線的俯視地圖、會動的 GIF 與影片，或 3D 檔（GLB、可以列印的 STL）。',
  ],
} as const;
