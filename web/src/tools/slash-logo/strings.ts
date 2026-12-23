import type {
  Arrange,
  CharCut,
  Cut,
  Decor,
  Icon,
  LineAlign,
  LogoLook,
  Motion,
  PaintKind,
} from './model';

export const S = {
  name: '斜切標題 Logo',
  usage: [
    '打上劇本或團名，每個字會換成向量的外框，照設定傾斜、修角，再斜斜切開、一部分塗上漸層色。',
    '先在「範本」挑一個樣子，再到「顏色」調切法與配色；按「換一種」會重新配顏色、切法與角度。',
    '點預覽上的字，可以單獨改它的大小、切法、顏色，或把筆畫往旁邊拉長；直接拖曳就能移動，方向鍵也可以（Shift 走大步）。',
    '繁體中文、日文、韓文、英文都能打。選的字型沒有的字會換成思源黑體，並且在預覽下面說明。',
    '背景設成透明，存 PNG 就能疊在海報、場景或影片上；存 SVG 則是真的外框，可以在繪圖軟體裡繼續改，電腦不用裝字型。',
    '切到「登場動畫」可以把 Logo 存成 GIF、WebP 或 APNG；最後一格是完成的樣子。',
    '字型的授權各自不同：要印成商品或商業使用前，先看那個字型的說明。',
  ],
  loading: '正在載入字的外框…',
  failed: '這個字型讀不到，先用思源黑體代替。電腦字型要允許瀏覽器讀取；網路字型要連線。',
  offline: '字型下載不了，字畫不出來。請檢查網路，或到「字」選本站字型、上傳自己的字型。',
  borrowed: (chars: string) => `這個字型沒有「${chars}」，用思源黑體代替。`,
  missing: (chars: string) => `「${chars}」沒有字型可以畫，先空著。`,
  empty: '先打上標題。',
  pickChar: '點預覽上的字，或在這裡選一個。',
  stretchHint: '往左右拉長橫的筆畫、往上下拉長直的筆畫；那一邊沒有合適的筆畫時不會變。',
} as const;
export const ARRANGE_LABEL: Record<Arrange, string> = {
  flat: '平排',
  step: '一路往上',
  wave: '一高一低',
  grow: '越來越大',
  arch: '兩頭大',
};
export const CUT_LABEL: Record<Cut, string> = {
  sweep: '從腳到頭（左邊切下面、右邊切上面）',
  bottom: '每個字的下面',
  top: '每個字的上面',
  turns: '上下輪流',
  sides: '左右輪流',
  mixed: '每個字不一樣',
  line: '一刀切過整個標題',
  stripes: '斜條紋',
  first: '只有第一個字',
  none: '不切',
};
export const CHAR_CUT_LABEL: Record<CharCut, string> = {
  auto: '跟著整體',
  bottom: '下面',
  top: '上面',
  left: '左邊',
  right: '右邊',
  both: '上下兩頭',
  whole: '整個字',
  none: '不切',
};
export const PAINT_LABEL: Record<PaintKind, string> = { flow: '整排漸層', each: '一字一色' };
export const CORNER_LABEL: Record<LogoLook['corner'], string> = {
  round: '修圓',
  chamfer: '切角',
};
export const ICON_LABEL: Record<Icon, string> = { none: '不放', play: '播放鍵', emblem: '圖案' };
export const DECOR_LABEL: Record<Decor, string> = {
  none: '不加',
  underline: '底線',
  sides: '兩側斜槓',
  speed: '速度線',
};
export const MOTION_LABEL: Record<Motion, string> = {
  slide: '上下滑入再合起來',
  slash: '一刀切出顏色',
  wipe: '斜斜擦出來',
};
export const ALIGN_LABEL: Record<LineAlign, string> = {
  left: '靠頭',
  center: '置中',
  right: '靠尾',
};
