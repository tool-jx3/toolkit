import type { Ground, Look } from './model';

export const LOOK_LABEL: Record<Look, string> = {
  flat: '印上去的',
  snow: '踩進雪裡',
  mud: '泥巴',
  blood: '血',
};
export const GROUND_LABEL: Record<Ground, string> = {
  none: '透明',
  snow: '雪地',
  sand: '沙地',
  wood: '木地板',
  stone: '石板',
  paper: '舊紙',
};
export const S = {
  name: '足跡',
  usage: [
    '在圖上拖圓點就能改路線，腳印會沿著線自己排好。要更彎就按「加一個點」。',
    '一條路線一種腳，可以放好幾條：追人的、被追的、半路加進來的。',
    '「跛腳」會讓一腳跨得近、另一腳跨得遠；打開「拖著腳走」會多一條拖痕。',
    '「越走越淡」很適合血腳印：起點濃，走遠就快看不見。',
    '要疊在 CCFOLIA 的地圖上，地面選「透明」匯出 PNG；也可以放自己的地圖當底圖，匯出時選要不要連底圖。',
  ],
} as const;
