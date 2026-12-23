import type { DoodleId, FontId, LightId, StyleId, WallId } from './model';

export const STYLE_LABEL: Record<StyleId, string> = {
  block: '立體字',
  bubble: '泡泡字',
  tag: '簽名',
  spray: '噴漆',
  drip: '往下流',
  stencil: '模板字',
  scratch: '刮痕',
  poster: '貼上去的告示',
};
export const DOODLE_LABEL: Record<DoodleId, string> = {
  crown: '王冠',
  heart: '愛心',
  star: '星星',
  arrow: '箭頭',
  smile: '笑臉',
  eye: '眼睛',
  cross: '打叉',
  bolt: '閃電',
  spiral: '漩渦',
  target: '準星',
  tally: '計數的刻線',
  ghost: '幽靈',
  splat: '潑漆',
};
export const WALL_LABEL: Record<WallId, string> = {
  brick: '磚牆',
  concrete: '水泥牆',
  shutter: '鐵捲門',
  train: '電車車廂',
  wood: '木板',
  tile: '瓷磚',
  plaster: '剝落的灰泥',
};
export const LIGHT_LABEL: Record<LightId, string> = {
  day: '白天',
  lamp: '路燈',
  night: '月光',
  torch: '手電筒',
};
export const FONT_LABEL: Record<FontId, string> = {
  auto: '照樣式',
  'Noto Sans TC': '思源黑體（粗）',
  Huninn: '粉圓體',
  Iansui: '芫荽（手寫）',
  'LXGW WenKai TC': '霞鶩文楷',
  'Dela Gothic One': 'Dela Gothic One',
  'Reggae One': 'Reggae One',
  'Mochiy Pop One': 'Mochiy Pop One',
  'Yusei Magic': 'Yusei Magic（麥克筆）',
  'Permanent Marker': 'Permanent Marker（英文）',
  Creepster: 'Creepster（英文）',
};
export const S = {
  name: '塗鴉牆',
  usage: [
    '選一個情境開始，再改主要的塗鴉：字、樣式、顏色、大小，直接在預覽上拖曳換位置。',
    '「背景的舊塗鴉」會自動塗滿整面牆；寫什麼可以自己列（一行一個），角色名、組織名、地名都可以。',
    '「藏暗號」打一句話，會從主要的塗鴉裡依序找出那些字，塗成另一個顏色；預覽切到「暗號的答案」會圈起來並標順序，只給 KP 看。',
    '找不到的字會列出來，把它加進某一個塗鴉裡就好。',
    '清單上面的先噴、下面的後噴，後噴的蓋在上面。',
    '日文與英文字型缺中文字時會換成系統的字，看起來怪怪的就換一種字型。',
  ],
} as const;
