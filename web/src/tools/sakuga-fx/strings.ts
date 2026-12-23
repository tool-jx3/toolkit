import type { EndId, Flow, Look, Wild } from '@/core/sakugafx';
import { ENDS } from '@/core/sakugafx';
import type { Draw } from './model';

export const S = {
  name: '作畫特效',
  usage: [
    '在「特效」選一種（爆炸、火焰、斬擊、魔法陣……），或直接套一段「演出」；滑鼠移到小圖上會先播給你看。',
    '「演法」可以用固定的，也可以自己組合「從哪裡出來」「怎麼動」「怎麼結束」。',
    '不知道要什麼樣子時按「抽 8 個」，挑一個喜歡的，再用「和現在差不多的」慢慢接近。',
    '「疊加」最多放 6 層，每一層有自己的開始時間、位置與大小；點一下預覽上的特效會出現框：拖曳移動、拉四角縮放、拉上面的把手旋轉，手機上可以用兩指。',
    '疊了好幾層時，匯出可以選「每一層分開」：一層一個檔案，照編號疊回去就和預覽一樣。',
    '「場面轉換」會把整個畫面蓋住再退開。在蓋住的那幾格換掉底下的場景，就是一次轉場。',
    '「手繪火焰轉場」的火從畫面的一邊燒過來，再燒出破洞退掉；從哪裡過來、怎麼退開都可以換，換配色就是青炎、桃色魔力或毒火。',
    '背景是透明的。放進 CCFOLIA 用 WebP 或 APNG；要進影片剪輯軟體就選「連番 PNG」；做遊戲可以用「精靈圖」。',
    '全部在你的瀏覽器裡計算，不會上傳；做出來的圖可以自由使用。',
  ],
} as const;
export const LOOK_LABEL: Record<keyof Look, string> = {
  size: '大小',
  grain: '顆粒的大小',
  power: '力道',
  density: '數量',
  snap: '開頭的速度',
  breakup: '消失的早晚',
  rough: '邊緣的粗糙',
  line: '輪廓線',
  glow: '光暈',
  angle: '方向',
  stretch: '拉長',
  twist: '扭轉',
  spin: '旋轉',
  lift: '往上飄',
};
export const LOOK_HINT: Partial<Record<keyof Look, string>> = {
  breakup: '數字越大越早散掉。',
  stretch: '往右拉寬，往左拉高。',
  lift: '往右會慢慢上升，往左會往下沉。',
};
export const FLOW_LABEL: Record<Flow, string> = {
  normal: '照常',
  windup: '先忍住再爆發',
  burst: '一開始特別快',
  reverse: '倒著播',
  return: '出現後收回去',
  stutter: '一頓一頓',
};
export const STEP_LABEL = [
  '先快後慢（手繪的節奏）',
  '每一格都換',
  '兩格換一張',
  '三格換一張',
  '四格換一張',
] as const;
export const WILD_LABEL: Record<Wild, string> = {
  calm: '小',
  normal: '一般',
  bold: '大',
};
export const DRAW_LABEL: Record<Draw, string> = {
  more: '這種特效的其他樣子',
  near: '和現在差不多的',
  mix: '別種特效',
  echo: '同一種連放幾次',
  stage: '好幾種疊成一段演出',
};
export const DRAW_HINT: Record<Draw, string> = {
  more: '換動作與數值；選中的會換掉目前這一層。',
  near: '只改一點點，適合挑到接近的之後再微調。',
  mix: '從所有種類裡抽，配色也會換。',
  echo: '會把目前的疊加整個換掉。',
  stage: '會把目前的疊加整個換掉。',
};
export const END_OPTIONS = (Object.keys(ENDS) as EndId[]).map((value) => ({
  value,
  label: ENDS[value].name,
}));
