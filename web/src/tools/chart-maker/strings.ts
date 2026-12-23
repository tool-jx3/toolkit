import type { Cell, Fill, Kind, LookId, SizeId, Stack } from './model';
import type { Curve, Order } from './rules';

export const KIND_LABEL: Record<Kind, string> = {
  bar: '直條',
  hbar: '橫條',
  race: '長條競賽',
  line: '折線',
  area: '面積',
  combo: '直條＋折線',
  pie: '圓餅',
  radar: '雷達',
  radial: '環狀',
  waffle: '方格',
  treemap: '區塊',
  slope: '前後對照',
  heatmap: '熱度',
};
export const KIND_HINT: Record<Kind, string> = {
  bar: '一列一組長條，每一欄一種顏色。',
  hbar: '名稱很長、要排名次時用。',
  race: '一欄是一個時間，長條會自己超車、換名次。',
  line: '一欄一條線，看變化；空白的格子會斷開。',
  area: '線下面填滿；疊起來可以看組成怎麼變。',
  combo: '每一欄自己選畫成長條或折線。',
  pie: '一欄數字各佔多少。',
  radar: '一列一個方向，一欄一個人，比能力用。',
  radial: '一列一圈，看完成多少、還剩多少。',
  waffle: '一百格，一格是 1%；可以換成小人。',
  treemap: '面積就是多少，東西很多時用。',
  slope: '只比第一欄和最後一欄，看誰上去、誰掉下來。',
  heatmap: '每一格用顏色深淺表示大小。',
};
export const LOOK_LABEL: Record<LookId, string> = {
  news: '晚間新聞',
  paper: '報紙',
  parchment: '羊皮紙',
  terminal: '終端機',
  neon: '霓虹',
  slide: '簡報',
  blood: '血色',
  occult: '占星',
  chalk: '黑板',
  blueprint: '藍圖',
};
export const SIZE_LABEL: Record<SizeId, string> = {
  wide: '16:9',
  classic: '4:3',
  square: '方形',
  tall: '直式',
};
export const FILL_LABEL: Record<Fill, string> = {
  solid: '單色',
  gradient: '漸層',
  hatch: '斜線',
  duotone: '雙色',
  cap: '亮邊',
  dots: '網點',
};
export const STACK_LABEL: Record<Stack, string> = {
  group: '並排',
  stack: '疊起來',
  percent: '百分比',
};
export const CURVE_LABEL: Record<Curve, string> = {
  linear: '直線',
  smooth: '平滑',
  step: '階梯',
  bump: '緩坡',
};
export const ORDER_LABEL: Record<Order, string> = {
  forward: '從頭到尾',
  backward: '從尾到頭',
  center: '從中間',
  edges: '從兩邊',
  together: '一起',
};
export const CELL_LABEL: Record<Cell, string> = { square: '方塊', dot: '圓點', person: '小人' };
export const S = {
  name: '動態圖表',
  usage: [
    '先選一種圖表，或從範例開始改；換圖表時數字會留著。',
    '在「資料」填數字：可以從試算表複製一整塊，點一格再貼上，不夠的列和欄會自動加。',
    '打開「過幾秒換成真正的數字」，再切到「真正的」填不一樣的格子，圖表會先照公開的數字長出來，再變成真正的樣子。',
    '選一列「特別標出來」，其他的會變淡，旁邊出現你寫的字。',
    '「動畫」匯出 GIF、WebP、APNG；「完成圖」匯出 PNG、SVG 等停住的圖。把「不要背景」打開就能疊在別的畫面上。',
  ],
} as const;
