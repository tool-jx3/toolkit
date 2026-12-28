import type { Element, Kind } from './rules';
import { ELEMENTS, KINDS } from './rules';

export const S = {
  name: '遊戲大招特效',
  usage: [
    '在「特效」挑一種：火球、雷射、隕石、黑洞、龍捲風、護盾……共 107 種，可以照屬性篩選，也可以打字找。',
    '「調整」是這種特效自己的設定：顏色、大小、數量、長短，每一種能調的不一樣。改壞了按「還原這種特效」。',
    '在預覽上拖曳可以轉鏡頭、滾輪放大。特效是立體的，從哪個角度看都可以；「畫面」裡可以讓鏡頭自己繞圈。',
    '光束、法陣、護盾、龍捲風這類會維持的特效可以「一直循環」，頭尾會自動接好；其他的可以只留中間一段。',
    '背景是透明的，也可以放一個顏色或自己的圖。會折射、會把畫面變成黑白墨線的特效，放了圖才看得出效果。',
    '放進 CCFOLIA 用 WebP 或 APNG，檔案太大時在匯出選「檔案上限」；OBS 用透明 WebM；做遊戲可以用精靈圖。',
    '第一次用一種特效時要下載一下。重的特效在沒有顯示卡的電腦上播起來會慢，匯出不受影響，只是要等久一點。',
    '全部在你的瀏覽器裡計算，不會上傳；做出來的圖可以自由使用。這些特效沒有聲音。',
  ],
} as const;
export const KIND_LABEL = Object.fromEntries(KINDS) as Record<Kind, string>;
export const ELEMENT_LABEL = Object.fromEntries(ELEMENTS) as Record<Element, string>;
