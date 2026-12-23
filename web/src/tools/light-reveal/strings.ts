import type { Light, Mark, Scene } from './model';

export const LIGHT_LABEL: Record<Light, string> = {
  torch: '手電筒',
  uv: '紫外線燈',
  candle: '蠟燭',
};
export const SCENE_LABEL: Record<Scene, string> = {
  room: '客房的牆',
  cellar: '石頭地窖',
  plaster: '斑駁的白牆',
  image: '自己的圖',
};
export const KIND_LABEL: Record<Mark['kind'], string> = {
  text: '字',
  emblem: '圖案',
  prints: '腳印',
};
export const S = {
  name: '手電筒線索',
  usage: [
    '玩家打開「玩家的 HTML」，畫面是暗的，燈跟著滑鼠或手指走，照到哪裡才看得到那裡的痕跡。',
    '在預覽上拖曳痕跡擺位置，也可以用方向鍵移動（按住 Shift 走大步）。',
    '紫外線燈照到的痕跡會發光；手電筒和蠟燭看到的是平常的顏色。',
    '每個痕跡可以寫一句說明，照到之後會列在下面；全部找到會出現最後那段話。',
    '「沒照到的地方」調成 0 就是全黑。答案寫在 HTML 的原始碼裡，請玩家不要偷看。',
  ],
  player: {
    start: '開燈',
    hint: '移動滑鼠或手指來照亮；也可以點一下畫面再用方向鍵。',
    found: '找到 {n} / {all}',
    board: '黑暗的畫面，用方向鍵移動燈光',
  },
} as const;
