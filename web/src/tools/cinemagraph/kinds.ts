/** 會動的地方有哪幾種、每一種可以調什麼（規格第 1 節）。設定欄、讀檔的整理、畫面都照這張表。 */

export const KINDS = [
  'rain',
  'fall',
  'steam',
  'screen',
  'blink',
  'water',
  'flow',
  'sway',
  'breathe',
  'fire',
  'light',
  'twinkle',
] as const;
export type Kind = (typeof KINDS)[number];

export interface Param {
  key: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  def: number;
  hint?: string;
  /** 只有這幾種樣子才有 */
  styles?: readonly string[];
}
export interface KindSpec {
  name: string;
  /** 加的時候看到的一句話 */
  lead: string;
  group: '天氣與空氣' | '人與東西' | '水與光';
  /** 範圍：圈一塊、四個角、一條路 */
  area: 'shape' | 'quad' | 'path';
  styles?: readonly { value: string; label: string }[];
  params: readonly Param[];
  /** 顏色：沒有時不顯示；auto＝可以照圖自己取 */
  color?: { label: string; def: string; auto?: boolean };
  color2?: { label: string; def: string; auto?: boolean };
  /** 一開始挑哪些像素 */
  pick?: Pick;
}
export const PICKS = ['all', 'dark', 'bright', 'like', 'unlike'] as const;
export type Pick = (typeof PICKS)[number];

const p = (
  key: string,
  label: string,
  def: number,
  min = 0,
  max = 100,
  more: Partial<Param> = {},
): Param => ({ key, label, def, min, max, unit: '%', ...more });
const angle = (label: string, def: number, more: Partial<Param> = {}) =>
  p('angle', label, def, -180, 180, { unit: '°', step: 5, ...more });
const RAIN_GLASS = ['glass'];

export const KIND: Readonly<Record<Kind, KindSpec>> = {
  rain: {
    name: '下雨',
    lead: '窗外的雨、玻璃上的水滴',
    group: '天氣與空氣',
    area: 'shape',
    styles: [
      { value: 'glass', label: '隔著窗' },
      { value: 'open', label: '直接下雨' },
    ],
    params: [
      p('amount', '雨量', 50),
      p('speed', '快慢', 50),
      p('size', '雨絲粗細', 40),
      angle('風', 8, { min: -45, max: 45, step: 1 }),
      p('drops', '玻璃上的水滴', 50, 0, 100, { styles: RAIN_GLASS }),
      p('blur', '玻璃起霧', 30, 0, 100, { styles: RAIN_GLASS }),
      p('bloom', '燈光暈開', 40, 0, 100, { styles: RAIN_GLASS }),
    ],
    color: { label: '雨的顏色', def: '#cfe0f5' },
    pick: 'dark',
  },
  fall: {
    name: '飄東西',
    lead: '雪、花瓣、落葉、光點、火星',
    group: '天氣與空氣',
    area: 'shape',
    styles: [
      { value: 'snow', label: '雪' },
      { value: 'petal', label: '花瓣' },
      { value: 'leaf', label: '落葉' },
      { value: 'dust', label: '光塵' },
      { value: 'firefly', label: '螢火蟲' },
      { value: 'ember', label: '火星' },
      { value: 'bubble', label: '泡泡' },
    ],
    params: [
      p('amount', '數量', 45),
      p('speed', '快慢', 40),
      p('size', '大小', 40),
      angle('風', 10, { min: -60, max: 60 }),
      p('near', '前後的差別', 60),
    ],
    color: { label: '顏色', def: '#ffffff', auto: true },
  },
  steam: {
    name: '熱氣與煙',
    lead: '杯子、熱湯、香菸、煙囪',
    group: '天氣與空氣',
    area: 'path',
    params: [
      p('amount', '濃淡', 55),
      p('speed', '快慢', 40),
      p('size', '寬度', 40),
      p('curl', '彎曲', 50),
      p('soft', '柔軟', 45),
    ],
    color: { label: '顏色', def: '#ffffff' },
  },
  screen: {
    name: '畫面裡的畫面',
    lead: '電視、手機、相框放自己的影片或圖',
    group: '人與東西',
    area: 'quad',
    styles: [
      { value: 'film', label: '影片或動圖' },
      { value: 'image', label: '圖片' },
      { value: 'noise', label: '雜訊' },
      { value: 'wave', label: '波形' },
    ],
    params: [
      p('rate', '播放速度', 1, 0.25, 4, { unit: '倍', step: 0.25, styles: ['film'] }),
      p('start', '從第幾秒開始', 0, 0, 120, { unit: '秒', step: 0.5, styles: ['film'] }),
      p('zoom', '慢慢推近', 0, 0, 100, { styles: ['image'] }),
      p('bright', '亮度', 100, 10, 200),
      p('alpha', '不透明', 100, 5, 100),
      p('blur', '模糊', 0),
      p('lines', '掃描線', 0),
      p('spill', '照亮旁邊', 0),
    ],
    color: { label: '波形的顏色', def: '#5dffa8' },
  },
  blink: {
    name: '眨眼',
    lead: '圈一隻眼睛，偶爾眨一下',
    group: '人與東西',
    area: 'shape',
    styles: [
      { value: 'draw', label: '幫我畫閉眼' },
      { value: 'image', label: '用閉眼的圖' },
    ],
    params: [
      p('every', '幾秒眨一次', 4, 1, 15, { unit: '秒', step: 0.5 }),
      p('length', '眨一次多久', 0.2, 0.08, 0.8, { unit: '秒', step: 0.02 }),
      p('double', '連眨兩下的機會', 25),
      p('line', '線的粗細', 45, 0, 100, { styles: ['draw'] }),
      p('curve', '線的彎度', 40, -100, 100, {
        styles: ['draw'],
        hint: '往右是往下彎，往左是笑眼。',
      }),
      p('low', '線的高低', 62, 20, 95, { styles: ['draw'] }),
      angle('傾斜', 0, { min: -45, max: 45, step: 1, styles: ['draw'] }),
    ],
    color: { label: '皮膚的顏色', def: '#f2cdb8', auto: true },
    color2: { label: '線的顏色', def: '#3a2a2a', auto: true },
  },
  water: {
    name: '水面',
    lead: '湖、海、河、杯子裡的水',
    group: '水與光',
    area: 'shape',
    params: [
      p('amount', '晃動', 40),
      p('speed', '快慢', 35),
      p('size', '波的大小', 40),
      p('depth', '遠近', 60, 0, 100, { hint: '越大，上面的波越細。' }),
      p('shine', '反光', 40),
    ],
  },
  flow: {
    name: '流動',
    lead: '雲、霧、瀑布、河水、銀河',
    group: '天氣與空氣',
    area: 'shape',
    styles: [
      { value: 'line', label: '往一個方向' },
      { value: 'out', label: '往外散開' },
      { value: 'in', label: '往中間收' },
    ],
    params: [
      angle('方向', 0, { styles: ['line'], hint: '0° 往右，90° 往下。' }),
      p('amount', '流多遠', 40),
      p('speed', '快慢', 30),
    ],
  },
  sway: {
    name: '搖擺',
    lead: '頭髮、衣襬、樹枝、窗簾、吊燈',
    group: '人與東西',
    area: 'shape',
    styles: [
      { value: 'top', label: '上面固定' },
      { value: 'bottom', label: '下面固定' },
      { value: 'left', label: '左邊固定' },
      { value: 'right', label: '右邊固定' },
      { value: 'none', label: '都不固定' },
    ],
    params: [
      p('amount', '幅度', 35),
      p('speed', '快慢', 30),
      p('wave', '像波浪', 45, 0, 100, { hint: '0 是整塊一起擺，越大尾端越慢跟上。' }),
      p('gust', '忽大忽小', 40),
    ],
  },
  breathe: {
    name: '呼吸',
    lead: '胸口、睡著的貓、慢慢起伏的東西',
    group: '人與東西',
    area: 'shape',
    params: [
      p('amount', '幅度', 35),
      p('every', '幾秒一次', 4, 1, 10, { unit: '秒', step: 0.5 }),
      angle('往哪裡鼓起', -90, { hint: '-90° 往上，0° 往右。' }),
    ],
  },
  fire: {
    name: '火焰',
    lead: '壁爐、蠟燭、火把、營火',
    group: '水與光',
    area: 'shape',
    params: [
      p('amount', '跳動', 50),
      p('speed', '快慢', 50),
      p('size', '火舌的大小', 45),
      p('flick', '忽明忽暗', 50),
      p('spill', '照亮旁邊', 45),
    ],
    color: { label: '火光的顏色', def: '#ff9a3c' },
  },
  light: {
    name: '燈光',
    lead: '檯燈、霓虹燈、電視照在牆上的光',
    group: '水與光',
    area: 'shape',
    styles: [
      { value: 'candle', label: '搖曳' },
      { value: 'breath', label: '一明一暗' },
      { value: 'neon', label: '接觸不良' },
      { value: 'tv', label: '電視的光' },
    ],
    params: [p('amount', '明暗', 45), p('speed', '快慢', 40), p('spill', '照亮旁邊', 20)],
    color: { label: '光的顏色', def: '#ffd79a' },
  },
  twinkle: {
    name: '閃爍的光點',
    lead: '星星、遠方的燈火、水面的亮點',
    group: '水與光',
    area: 'shape',
    styles: [
      { value: 'dot', label: '圓的光' },
      { value: 'star', label: '十字的光' },
    ],
    params: [
      p('amount', '幾個', 50),
      p('speed', '快慢', 35),
      p('size', '大小', 40),
      p('flick', '明暗差多少', 60),
      p('level', '多亮才算光點', 55, 10, 95),
    ],
    color: { label: '光的顏色', def: '#fff2cf', auto: true },
  },
};

/** 一開始圈在哪裡（圖的寬高＝1） */
export const FIRST_AREA: Readonly<
  Record<KindSpec['area'], readonly (readonly [number, number])[]>
> = {
  shape: [
    [0.35, 0.35],
    [0.65, 0.35],
    [0.65, 0.65],
    [0.35, 0.65],
  ],
  quad: [
    [0.35, 0.35],
    [0.65, 0.35],
    [0.65, 0.6],
    [0.35, 0.6],
  ],
  path: [
    [0.5, 0.62],
    [0.47, 0.48],
    [0.52, 0.32],
  ],
};
export const paramsOf = (kind: Kind, style: string): Param[] =>
  KIND[kind].params.filter((v) => !v.styles || v.styles.includes(style));
