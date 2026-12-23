import type { SceneId } from './fields';
import type { InkId, LookId, SourceId } from './model';
import type { MotionId } from './motion';

export const SOURCE_LABEL: Record<SourceId, string> = {
  scene: '內建畫面',
  image: '圖片或影片',
  emblem: '標誌',
  text: '文字',
};
export const SCENE_LABEL: Record<SceneId, string> = {
  donut: '轉動的環',
  cube: '方塊',
  planet: '星球',
  fire: '火',
  smoke: '煙',
  sea: '夜晚的海',
  rain: '雨',
  aurora: '極光',
  tunnel: '隧道',
  vortex: '漩渦',
  warp: '超光速',
  code: '掉落的字',
  heart: '心跳',
  eye: '眼睛',
};
export const LOOK_LABEL: Record<LookId, string> = {
  chars: '字',
  braille: '點字（最細）',
  blocks: '方塊',
};
export const INK_LABEL: Record<InkId, string> = {
  single: '單色',
  gradient: '漸層',
  original: '原圖的顏色',
};
export const MOTION_LABEL: Record<MotionId, string> = {
  none: '不動（動圖照原本的動）',
  shimmer: '字一直跳動',
  breathe: '一亮一暗',
  wave: '左右起伏',
  scan: '掃描線',
  type: '一行一行打出來',
  rain: '像雨一樣落下成形',
  dissolve: '散開再聚起來',
  glitch: '雜訊故障',
  light: '光繞著照',
};
export const S = {
  name: '會動的字元畫',
  usage: [
    '內建的畫面（轉動的環、火、眼睛、掉落的程式碼…）選了就會動；也可以放立繪、GIF、影片，或選標誌、打字。',
    '影片取前 12 秒，每秒 12 格；檔案都只在你的瀏覽器裡處理。',
    '「用什麼字」選「自己打」可以用角色名或咒語的字，會自動照筆畫的濃淡排好。',
    '照片看不清楚時：先把「一行幾個字」加多，再調對比；深色底的圖通常不用反轉，白底的圖要開「反轉」。',
    '「純文字」可以複製現在這一格，貼進復古終端機或 Discord 的程式碼區塊。',
    '「玩家的 HTML」是真的文字在動，放大都清楚；顏色用上下的漸層，不會有原圖的顏色。',
  ],
} as const;
