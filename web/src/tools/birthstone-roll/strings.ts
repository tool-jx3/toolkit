import type { Aspect, Place, SpinId } from './doc';
import type { Mix, Pattern, StoneLook } from './stones';

export const ASPECT_LABEL: Record<Aspect, string> = {
  '9:16': '9:16',
  '3:4': '3:4',
  '1:1': '1:1',
  '4:3': '4:3',
  '16:9': '16:9',
};
export const SPIN_LABEL: Record<SpinId, string> = {
  flip: '翻著轉',
  flat: '平平地轉',
  skew: '斜斜地轉',
  sway: '左右輕輕擺',
  still: '停住不動',
};
export const PLACE_LABEL: Record<Place, string> = {
  bottom: '下面',
  top: '上面',
  left: '左邊（直書）',
  right: '右邊（直書）',
  center: '寶石底下（大字）',
};
export const MIX_LABEL: Record<Mix, string> = {
  one: '一種顏色',
  core: '中心換色',
  ends: '一頭一尾',
  cloud: '像雲一樣',
};
export const PATTERN_LABEL: Record<Pattern, string> = {
  web: '網紋',
  band: '一圈一圈',
  spot: '斑點',
};
export const STAR_LABEL: Record<StoneLook['star'], string> = {
  none: '沒有',
  eye: '貓眼',
  six: '六道星光',
};
export const S = {
  name: '誕生石登場',
  canvas: '寶石滾進來的畫面',
  noWebgl: '這個瀏覽器不能顯示這種畫面（WebGL 2），請換一個瀏覽器或打開硬體加速。',
  hint: '點寶石就選到它，直接拖可以改停在哪裡。停下來時畫面會畫得更清楚。',
  usage: [
    '在「範本」選一個月份，或挑一個情境，再改成自己的。預覽下面的時間軸分成三段：滾進來、浮起來、慢慢轉。',
    '「寶石」換石頭與切工，可以按月份找；最多放 12 顆，在畫面上直接拖就能換停下來的位置。',
    '「登場」有 12 種滾法。翻滾是真的算出來的，按「換一次滾法」同一種方式也會滾得不一樣。',
    '「紙」有三十幾種畫好的底，也可以放自己的圖。「光」決定影子往哪裡、紙上的光斑多亮。',
    '紙上的光斑是照光線穿過每一個切面的方向算出來的，寶石轉的時候會跟著變。',
    '匯出可以選整段、只有登場，或只有慢慢轉的那一圈（頭尾接得起來）。透明背景能疊在立繪或直播畫面上。',
  ],
} as const;
