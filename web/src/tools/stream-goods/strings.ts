import type { BadgeShape, Kind, Lang, Layout, Move, Ramp, SizeId } from './model';

export const LAYOUT_LABEL: Record<Layout, string> = {
  rows: '一列一天',
  grid: '格子',
  columns: '直欄',
};
export const SIZE_LABEL: Record<SizeId, string> = {
  wide: '橫的 16:9',
  square: '方的 1:1',
  tall: '直的 4:5',
};
export const LANG_LABEL: Record<Lang, string> = { zh: '週一', en: 'MON', ja: '月' };
export const KIND_LABEL: Record<Kind, string> = {
  follow: '追隨',
  sub: '訂閱',
  gift: '送訂閱',
  cheer: '贊助',
  raid: '揪團',
  member: '加入會員',
};
export const MOVE_LABEL: Record<Move, string> = {
  pop: '彈出來',
  slide: '滑過去',
  unroll: '往兩邊展開',
  drop: '掉下來',
  flip: '翻開',
};
export const BADGE_LABEL: Record<BadgeShape, string> = {
  circle: '圓形',
  shield: '盾牌',
  star: '星星',
  heart: '愛心',
  gem: '寶石',
  flower: '小花',
  ribbon: '緞帶獎章',
};
export const RAMP_LABEL: Record<Ramp, string> = {
  theme: '照樣子的顏色',
  metal: '銅、銀、金',
  rainbow: '彩虹',
};
export const S = {
  name: '直播小物',
  views: { sheet: '時間表', panels: '資訊面板', badges: '訂閱徽章', motion: '提示動畫' },
  usage: [
    '在「樣子」選一種風格，時間表、資訊面板、提示動畫、訂閱徽章會一起換。',
    '在「時間表」填這週哪幾天開台，可以放角色的圖；存成圖片貼到社群。',
    '「資訊面板」是放在頻道頁下面的標題圖，寬 320 px（存成兩倍大）。',
    '「提示動畫」是有人追隨、訂閱、贊助時跳出來的動畫：存成 GIF 或 WebP，放進 StreamElements、Streamlabs 的提示設定。名字由那些服務寫上去時，把第二行清空。',
    '「訂閱徽章」每一級存成 72、36、18 px 三種大小，就是 Twitch 要的尺寸。',
    '「匯出」可以只存現在看的這一張，或把全部的圖放進一個 ZIP。',
    '開場、休息、結尾的畫面用「直播畫面包產生器」，會動的角色用「說話立繪」。',
  ],
} as const;
