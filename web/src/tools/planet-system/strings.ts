import type { Aspect, BodyType, Move } from './model';
import type { Family, Scale, StarKind } from './sky';
import type { WorldKind } from './worlds';

export const WORLD_LABEL: Record<WorldKind, string> = {
  earth: '有海有陸',
  ocean: '海洋',
  jungle: '叢林',
  savanna: '草原',
  desert: '沙漠',
  mars: '紅土',
  steppe: '寒原',
  snow: '冰雪',
  crack: '冰裂',
  rock: '岩石',
  moon: '月亮',
  venus: '厚雲',
  toxic: '毒霧',
  lava: '熔岩',
  ash: '灰燼',
  jupiter: '條紋巨星',
  saturn: '淡色巨星',
  neptune: '藍色巨星',
  uranus: '青色巨星',
  hotgas: '熾熱巨星',
  storm: '風暴巨星',
  city: '都市',
  forge: '機械',
  gem: '水晶',
  fungus: '菌林',
  blight: '侵蝕',
  aether: '魔力',
  blood: '血海',
  eye: '眼球',
};
export const WORLD_GROUPS: readonly { label: string; kinds: readonly WorldKind[] }[] = [
  { label: '住得了人', kinds: ['earth', 'ocean', 'jungle', 'savanna', 'steppe', 'snow'] },
  {
    label: '荒涼的',
    kinds: ['desert', 'mars', 'rock', 'moon', 'crack', 'venus', 'toxic', 'lava', 'ash'],
  },
  { label: '氣態巨行星', kinds: ['jupiter', 'saturn', 'neptune', 'uranus', 'hotgas', 'storm'] },
  {
    label: '架空的',
    kinds: ['city', 'forge', 'gem', 'fungus', 'aether', 'blight', 'blood', 'eye'],
  },
];
export const FAMILY_LABEL: Record<Family, string> = {
  land: '陸地與海',
  gas: '氣體',
  crack: '冰裂',
  lava: '熔岩',
  city: '都市',
  gem: '水晶',
  vein: '發光的脈絡',
  eye: '眼球',
};
export const STAR_LABEL: Record<StarKind, string> = {
  star: '恆星',
  giant: '巨星',
  dwarf: '白矮星',
  pulsar: '脈衝星',
  hole: '黑洞',
};
export const TYPE_LABEL: Record<BodyType, string> = {
  world: '行星',
  belt: '小行星帶',
  comet: '彗星',
};
export const SCALE_LABEL: Record<Scale, string> = { show: '看得清楚', real: '真實比例' };
export const ASPECT_LABEL: Record<Aspect, string> = {
  '16:9': '16:9',
  '4:3': '4:3',
  '1:1': '1:1',
  '3:4': '3:4',
  '9:16': '9:16',
};
export const MOVE_LABEL: Record<Move, string> = {
  time: '時間往前',
  around: '鏡頭繞一圈',
  spin: '自轉一圈',
  visit: '從全景飛過去',
  tour: '一顆一顆逛',
};
/** 一秒過幾天 */
export const SPEEDS = [
  { value: 1 / 24, label: '1 小時' },
  { value: 0.25, label: '6 小時' },
  { value: 1, label: '1 天' },
  { value: 7, label: '7 天' },
  { value: 30, label: '30 天' },
  { value: 365.25, label: '1 年' },
  { value: 3652.5, label: '10 年' },
] as const;
export const ALL = '整個恆星系';

export const S = {
  name: '架空恆星系',
  canvas: '恆星系的畫面',
  noWebgl: '這個瀏覽器不能顯示 3D 畫面（WebGL 2），請換一個瀏覽器或打開硬體加速。',
  slow: '畫面有點慢，已經先停住時間',
  noName: '（沒有名字）',
  hint: '點天體飛過去、點兩下地表站上去；拖曳轉動，滾輪或兩指縮放。',
  groundHint:
    '拖曳看四周，滾輪或兩指拉近。月亮和太陽畫得比較大；要實際大小就到「畫面」選真實比例。',
  usage: [
    '在「星系」選一個範本，或按「隨機產生」，再改成自己的設定。右邊點任何一顆天體，鏡頭就會飛過去。',
    '「天體」可以加行星、衛星、小行星帶和彗星，改大小、距離、一天多長；一年、重力、氣溫會自動算出來。',
    '「外觀」換地表的種類，調海、冰、雲、大氣和顏色，也可以放自己畫的世界地圖（長寬 2:1）。',
    '按「站在地面」看那顆星球的天空：會看到幾個月亮、太陽多大。用「時刻」換白天、傍晚和晚上。',
    '「畫面」裡的「真實比例」會照實際的大小和距離畫，行星會變得非常小、非常遠。',
    '「匯出」有圖片、動畫、星系圖卡、設定文字，和玩家可以自己飛的網頁。勾了「只有自己看得到」的天體不會放進玩家的網頁。',
  ],
  player: {
    start: '開始',
    list: '天體',
    close: '關閉',
    prev: '上一顆',
    next: '下一顆',
    all: ALL,
    stand: '站在地面',
    leave: '回到太空',
    play: '播放',
    pause: '停住',
    speed: '時間',
    hour: '時刻',
    info: '說明',
    stage: '恆星系的立體畫面。用方向鍵轉動，加號和減號縮放。',
    hint: '點天體飛過去，拖曳轉動，滾輪或兩指縮放。',
    noWebgl: '這個瀏覽器不能顯示 3D 畫面，請換一個瀏覽器。',
  },
} as const;
