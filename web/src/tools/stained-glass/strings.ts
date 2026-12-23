import type { LayoutId, WindowId } from './geometry';
import type { LeadId, MedalId, RoomId, TextureId } from './model';

export const WINDOW_LABEL: Record<WindowId, string> = {
  gothic: '尖拱',
  round: '圓窗',
  arch: '圓拱',
  rect: '方窗',
  oval: '橢圓',
  double: '雙窗加圓',
  triple: '三連窗',
  diamond: '菱形',
};
export const LAYOUT_LABEL: Record<LayoutId, string> = {
  rose: '玫瑰窗',
  mosaic: '碎塊',
  shard: '長碎片',
  lattice: '菱格',
  scale: '魚鱗',
  rays: '放射',
  dawn: '山與日出',
  sea: '海',
  picture: '照著圖片',
};
export const LEAD_LABEL: Record<LeadId, string> = {
  plain: '平直',
  wavy: '手工（微抖）',
  thick: '粗鉛條',
  gold: '金邊',
};
export const TEXTURE_LABEL: Record<TextureId, string> = {
  clear: '透明',
  streak: '流紋',
  hammered: '錘紋',
  bubble: '氣泡',
  old: '老舊',
};
export const MEDAL_LABEL: Record<MedalId, string> = {
  none: '只有圖案',
  plain: '描一圈底色',
  round: '圓形底',
  rays: '圓形底加光芒',
};
export const ROOM_LABEL: Record<RoomId, string> = {
  stone: '石牆',
  dark: '黑暗',
  wood: '木板',
  marble: '大理石',
};
export const S = {
  name: '彩繪玻璃',
  usage: [
    '先點一個情境，再換窗戶的形狀、切法與配色；「換一種切法」會用同樣的設定重新切。',
    '在預覽上點任何一片玻璃，可以單獨換它的顏色；換形狀或切法之後，單獨換的顏色會清掉。',
    '切法選「照著圖片」可以放立繪或照片，每一片取那個位置的顏色；片數多一點比較看得出來。',
    '中間可以放紋樣（教團的標誌、家徽），下面可以題字。',
    '「破損」與「裂痕」拉高，就是廢墟裡的窗；可以做成同一扇窗的前後兩張。',
    '預覽切到「房間裡」是掛在牆上、光照到地板的樣子，可以當場景圖；「光在移動」會動，可以循環。',
    '只要窗戶、不要牆就打開「背景透明」，存 SVG 可以在向量軟體裡再改。',
  ],
} as const;
