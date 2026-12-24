import type { Back, Kind, Light } from './model';

export const KIND_LABEL: Record<Kind, string> = {
  rain: '雨',
  storm: '雷雨',
  snow: '雪',
  petals: '花瓣',
  leaves: '落葉',
  embers: '火星',
  fireflies: '螢火蟲',
  fog: '霧',
  dust: '光塵',
  bubbles: '泡泡',
  confetti: '彩紙',
  meteors: '流星',
  prism: '稜鏡碎光',
  glass: '玻璃碎片',
  frost: '鑽石塵',
  gold: '金粉',
  bokeh: '光斑',
  stars: '星芒',
  lightpetals: '光花瓣',
};
export const KIND_COLOR: Record<Kind, string> = {
  rain: '#c9dcf2',
  storm: '#b9cbe6',
  snow: '#ffffff',
  petals: '#f7b6cb',
  leaves: '#d9792b',
  embers: '#ff8a2a',
  fireflies: '#d9f26a',
  fog: '#dfe6ee',
  dust: '#ffe7b0',
  bubbles: '#bfe9ff',
  confetti: '#f2b632',
  meteors: '#e8f1ff',
  prism: '#8b78ff',
  glass: '#8fcbff',
  frost: '#9cc4ff',
  gold: '#ffc45a',
  bokeh: '#ff86c0',
  stars: '#ffe29a',
  lightpetals: '#ff86bd',
};
export const LIGHT_SECOND: Record<Light, string> = {
  prism: '#ff7f3f',
  glass: '#d9c8ff',
  frost: '#e0c4ff',
  gold: '#ff8f2a',
  bokeh: '#6fa8ff',
  stars: '#9fbcff',
  lightpetals: '#b98aff',
};
/** 一開始往哪裡飄（度，0 往上、順時針） */
export const LIGHT_ANGLE: Record<Light, number> = {
  prism: 340,
  glass: 172,
  frost: 200,
  gold: 25,
  bokeh: 10,
  stars: 30,
  lightpetals: 140,
};
/** 彩光一按就換的兩個顏色 */
export const PALETTES: readonly { name: string; color: string; second: string }[] = [
  { name: '極光', color: '#5ce0c0', second: '#8f7bff' },
  { name: '冰藍', color: '#7fc4ff', second: '#c8e6ff' },
  { name: '暮光', color: '#ff8a5c', second: '#a35cff' },
  { name: '櫻色', color: '#ff9ccb', second: '#ffd0a8' },
  { name: '香檳金', color: '#ffd27a', second: '#fff0cc' },
  { name: '血月', color: '#ff4a3d', second: '#ff9a3d' },
  { name: '銀白', color: '#e6ecff', second: '#ffffff' },
];
export const BACK_LABEL: Record<Back, string> = {
  none: '透明',
  black: '黑',
  color: '單色',
  image: '自己的圖',
};
export const S = {
  name: '天氣與彩光粒子',
  usage: [
    '選一種，調多寡、大小、快慢和風向；右邊看到的就是一輪，頭尾接得起來。',
    '背景是透明的。在「匯出」選 WebP（檔案小）或 APNG，GIF 的半透明會變成有或沒有。',
    '放到 CCFOLIA 的前景：上傳 WebP，尺寸設成和場景一樣大。直播用 OBS 的「圖片」來源。',
    '彩光的柔光多，檔案比較大。放 CCFOLIA 建議選 APNG、256 色、尺寸 50%，一輪 6 秒大約 1.5 MB。',
    '檔案太大時：縮小尺寸、縮短秒數、減少數量，或把每秒張數調低。',
    '「彩光」的粒子會發光，邊緣有像稜鏡一樣分開的顏色。色散調多開，景深調遠近的模糊。',
    '剪影片時在「匯出」選 MP4：底是黑的，剪輯軟體把混合模式設成「濾色」就只剩下光。透明的用 WebM。',
    '底選「自己的圖」可以直接疊在圖上一起存。',
    '雷雨會閃光，怕閃光的玩家在場時請改用「雨」。',
  ],
} as const;
