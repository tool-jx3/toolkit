import type { Design } from './look';

export const S = {
  name: '線索卡與盤面',
  untitled: '（沒有標題）',
  sampleTitle: '山莊事件',
  usage: [
    '「卡片」打標題與內文；選起來的字可以加粗、換顏色、加底線，加底線的字會用重點色。',
    '「外觀」選主題，每一項都可以交給主題決定，也可以自己指定；按「比較」會用這張卡把每一種都畫出來。',
    '換「花樣編號」只會換掉還沒指定的部分。「六種方案」一次看六個編號，喜歡就按下去。',
    '「盤面」把卡片與自己的圖排在一張大圖上，可以直接匯出，也可以存成 CCFOLIA 的房間 ZIP。',
  ],
  localNote: '圖片只留在這台電腦的瀏覽器裡，要換電腦時用右上角的專案選單存成檔案。',
  samples: [
    {
      tag: '線索 01',
      name: '結冰的窗戶',
      body: '二樓走廊的窗戶從*內側*結了一層冰。\n窗框上有一道新的刮痕，鎖卻是關好的。',
      foot: '大廳',
      design: { theme: 'snowlodge' },
    },
    {
      tag: '證物',
      name: '黑貓的項圈',
      body: '內側刻著一行小字：\n「*別讓牠進地下室*」',
      foot: '廚房',
      design: { theme: 'cat' },
    },
    {
      tag: '證詞',
      name: '管家的帳本',
      body: '每個月十三號都有一筆同樣的支出，\n收款人的名字被*墨水蓋掉*了。',
      foot: '書房',
      design: { theme: 'library' },
    },
    {
      tag: '線索 02',
      name: '染血的樂譜',
      body: '第三小節被改成了不存在的音。\n照著彈，會聽見*鎖打開*的聲音。',
      foot: '琴房',
      design: { theme: 'vampire' },
    },
    {
      tag: '占卜',
      name: '倒過來的星星',
      body: '占卜師只翻開一張牌就停手了。\n「*今晚不要關燈*。」',
      foot: '閣樓',
      design: { theme: 'celestial' },
    },
    {
      tag: '監視器',
      name: '02:13 的畫面',
      body: '畫面停住四十秒。\n再亮起來時，走廊上*多了一個人*。',
      foot: '保全室',
      design: { theme: 'cyber' },
    },
  ] as readonly {
    tag: string;
    name: string;
    body: string;
    foot: string;
    design: Partial<Design>;
  }[],
};

/** 外觀零件的名字與說明 */
export const PART_LABEL = {
  finish: '花飾的做法',
  frame: '外框',
  corner: '角落花飾',
  cornerAt: '花飾放在哪幾角',
  sides: '邊線上的圓徽',
  icon: '主題圖案',
  ground: '底紋',
  centre: '中央的淡徽記',
  head: '標題樣式',
  scene: '底邊的風景',
  gradient: '底色漸層',
  texture: '底的質感',
  scatter: '飄的光與小東西',
  plate: '內文後面的底',
} as const;
export const FINISH_LABEL = {
  metal: '金屬浮雕',
  flat: '平塗',
  line: '線稿',
  neon: '霓虹',
} as const;
export const SPOT_LABEL = {
  four: '四個角',
  top: '上面兩角',
  bottom: '下面兩角',
  slash: '左上與右下',
  back: '右上與左下',
} as const;
export const SIDE_LABEL = { none: '沒有', x: '左右', y: '上下', four: '四邊' } as const;
export const GRADIENT_LABEL = {
  none: '沒有',
  glow: '中間亮',
  spot: '聚光',
  top: '上面染色',
  bottom: '下面染色',
  slant: '斜的',
  duo: '兩色',
  dusk: '黃昏',
} as const;
export const TEXTURE_LABEL = {
  none: '沒有',
  paper: '紙',
  grain: '細顆粒',
  linen: '布紋',
  parchment: '羊皮紙',
  leather: '皮革',
  concrete: '水泥',
  crumple: '揉過的紙',
  brushed: '髮絲金屬',
  halftone: '印刷網點',
  scratch: '刮痕',
  washi: '和紙纖維',
} as const;
export const SCATTER_LABEL = {
  none: '沒有',
  sparkle: '閃光',
  dust: '光點',
  petal: '花瓣',
  snow: '雪',
  bokeh: '光斑',
  bubble: '泡泡',
  ember: '火星',
  confetti: '彩紙',
  icon: '主題圖案',
  rays: '光束',
} as const;
export const PLATE_LABEL = { none: '沒有', soft: '柔柔的一團', panel: '一塊底板' } as const;
export const SLIDE_LABEL = {
  fine: '花飾細緻',
  rich: '花飾密度',
  orn: '花飾大小',
  band: '外框粗細',
  groundPower: '底紋深淺',
  groundSize: '底紋大小',
  centrePower: '徽記深淺',
  centreSize: '徽記大小',
  scenePower: '風景深淺',
  texturePower: '質感強弱',
  gradientPower: '漸層強弱',
  scatterPower: '飄的東西多少',
  vignette: '四周變暗',
  radius: '圓角',
  titleSize: '標題大小',
  bodySize: '內文大小',
  leading: '行距',
} as const;
export const TONE_LABEL = {
  ground: '底',
  panel: '牌子的底',
  metal: '花飾',
  second: '第二色',
  ink: '內文',
  accent: '重點字',
} as const;
export const LAYOUT_LABEL = { top: '標題在上', centre: '一起置中', left: '靠左' } as const;
export const FX_LABEL = {
  none: '沒有',
  outline: '描邊',
  shadow: '影子',
  glow: '發光',
  emboss: '壓印',
} as const;
export const ALIGN_LABEL = {
  left: '靠左',
  center: '置中',
  right: '靠右',
  justify: '左右對齊',
} as const;
export const VALIGN_LABEL = { top: '上', middle: '中', bottom: '下' } as const;
export const PHOTO_LABEL = {
  top: '標題下面',
  left: '左邊',
  right: '右邊',
  cover: '鋪滿當底',
  whole: '整張都是圖',
} as const;
export const BACK_LABEL = {
  emblem: '大徽記',
  text: '標題與內文',
  image: '自己的圖',
  none: '沒有背面',
} as const;
export const BLEND_LABEL = {
  normal: '一般',
  multiply: '色彩增值',
  screen: '濾色',
  overlay: '覆蓋',
  'soft-light': '柔光',
} as const;
