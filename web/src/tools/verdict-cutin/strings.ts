import type {
  ArrivalId,
  BodyId,
  EffectId,
  ExitId,
  OpeningId,
  ParticleId,
  SetId,
  SizeId,
  SurfaceId,
  TitleLayout,
  ToneId,
  TriggerId,
} from './model';

export const BODY_LABEL: Record<BodyId, string> = {
  planet: '行星',
  moon: '月亮',
  eclipse: '日蝕',
  sun: '太陽',
  eye: '眼睛',
  clock: '時鐘',
  gear: '齒輪',
  record: '唱片',
  window: '花窗',
  flower: '花',
  water: '水',
  gem: '寶石',
  vortex: '漩渦',
  circle: '魔法陣',
  snow: '雪花',
  wax: '封蠟',
  web: '蛛網',
  dice: '骰子',
  image: '自己的圖',
};
export const SURFACE_LABEL: Record<SurfaceId, string> = {
  bands: '雲帶',
  marble: '大理石',
  smoke: '煙',
  aurora: '極光',
  ripple: '水波',
  rays: '放射',
  dots: '網點',
  lines: '線條',
  stars: '星雲',
  plain: '素色',
};
export const OPENING_LABEL: Record<OpeningId, string> = {
  crescent: '月牙',
  ring: '細環',
  slit: '睜開',
  rise: '水位',
  iris: '光點',
  blinds: '百葉窗',
};
export const LAYOUT_LABEL: Record<TitleLayout, string> = {
  scatter: '錯落',
  lines: '整齊',
  vertical: '直排',
  arc: '弧形',
};
export const ARRIVAL_LABEL: Record<ArrivalId, string> = {
  drift: '上下飄進來',
  drop: '掉下來',
  zoom: '從近處縮回',
  spread: '從中間散開',
  flip: '翻轉',
  stamp: '一個一個蓋上',
  write: '刷出來',
};
export const EXIT_LABEL: Record<ExitId, string> = {
  fade: '淡出',
  close: '照開頭收起來',
  shrink: '縮小轉走',
  burst: '碎開',
  stay: '停住不消失',
};
export const PARTICLE_LABEL: Record<ParticleId, string> = {
  spark: '火花',
  star: '星星',
  petal: '花瓣',
  feather: '羽毛',
  shard: '碎片',
  bubble: '泡泡',
  flake: '雪花',
  note: '音符',
};
export const TONE_LABEL: Record<ToneId, string> = {
  main: '主色',
  blend: '混合',
  sub: '配色',
  fail: '失敗色',
  dark: '大失敗色',
};
export const EFFECT_LABEL: Record<EffectId, string> = {
  glint: '星光一閃',
  burst: '噴出小東西',
  shock: '衝擊波',
  beams: '光束',
  orbit: '彗星繞行',
  shake: '震動',
  crack: '裂開',
  glitch: '畫面壞掉',
  drip: '往下滴',
  flicker: '忽明忽暗',
};
export const SIZE_LABEL: Record<SizeId, string> = {
  square: '480 × 480（方形）',
  large: '720 × 720（大方形）',
  wide: '800 × 450（16:9）',
  banner: '960 × 480（2:1）',
};
export const SET_LABEL: Record<SetId, string> = {
  coc7: '克蘇魯 7 版',
  coc6: '克蘇魯 6 版',
  sanity: '理智檢定',
  d20: '二十面骰',
  shinobi: '兩顆六面骰',
};
export const TRIGGER_LABEL: Record<TriggerId, string> = {
  dice: '擲骰結果出來就播',
  at: '自己打 @ 叫出來',
};
export const S = {
  name: '劇本判定 cut-in',
  usage: [
    '先在「範本」挑一個接近的，再到「文字」把劇本名、那句話與判定的字換成自己的；劇本名留空就直接亮出結果。',
    '「外觀」換主題形狀、表面花紋與五個顏色：成功類用主色與配色，失敗類各有一個顏色。',
    '「演出」調開頭、字的登場、退場與長度；每一種判定要加什麼特效在「文字」裡各自勾選。',
    '預覽上面可以切換看一種或全部一起看；按一下全部一起看的其中一格，就會選到那一種。',
    '匯出「整套」會自動壓到 CCFOLIA 的 1 MB 以下；房間 ZIP 只會多出這些切入，房間原本的設定不動。',
    '「大失敗」的雜訊與「忽明忽暗」會閃，怕閃光的人在場時拿掉。',
  ],
  roomNote: '在 CCFOLIA 的房間設定讀入，就會多出這些切入，其他設定不變。',
  triggerNote: (word: string) =>
    `訊息以「${word}」結尾時播放。CCFOLIA 的規則沒有官方說明，讀入後請先擲一次試試。`,
} as const;
