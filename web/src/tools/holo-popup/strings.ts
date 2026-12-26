import type { ClosingId, FrameId, IdleId, OpeningId, PatternId, RatioId, SlotId } from './model';

export const FRAME_LABEL: Record<FrameId, string> = {
  cut: '切角',
  window: '視窗',
  bracket: '四角括號',
  tab: '標籤頁',
  double: '雙線',
  notch: '缺口',
  hex: '六角',
  bars: '彩條',
  glass: '圓角玻璃',
  circuit: '電路',
  warn: '警示條',
  scope: '準星',
};
export const PATTERN_LABEL: Record<PatternId, string> = {
  none: '沒有',
  grid: '方格',
  dots: '點',
  plus: '十字',
  hex: '蜂巢',
  lines: '橫線',
  slant: '斜線',
  rain: '資料雨',
};
export const SLOT_LABEL: Record<SlotId, string> = {
  none: '不放圖',
  image: '自己的圖',
  finger: '指紋',
  radar: '雷達',
  contour: '等高線地圖',
  wave: '聲波',
  pulse: '心電圖',
  body: '人體掃描',
  dna: 'DNA',
  globe: '地球',
  target: '瞄準鎖定',
  matrix: '資料方格',
  lock: '鎖',
  city: '城市',
};
export const RATIO_LABEL: Record<RatioId, string> = {
  auto: '剛好包住內容',
  '3:4': '3:4',
  '1:1': '1:1',
  '4:3': '4:3',
  '16:9': '16:9',
  '9:16': '9:16',
};
export const OPENING_LABEL: Record<OpeningId, string> = {
  beam: '上下展開',
  side: '左右拉開',
  scan: '由上往下掃出來',
  frame: '四角拉開',
  blocks: '方格拼出來',
  shutter: '百葉窗',
  glitch: '訊號不良',
  project: '由下往上投影',
  iris: '圓形擴散',
  zoom: '衝到眼前',
};
export const IDLE_LABEL: Record<IdleId, string> = {
  none: '不動',
  sweep: '光掃過',
  flicker: '忽明忽暗',
  breath: '慢慢亮暗',
  roll: '掃描線捲動',
};
export const CLOSING_LABEL: Record<ClosingId, string> = {
  stay: '留著不關',
  back: '照打開的樣子收回去',
  off: '像關掉螢幕',
  glitch: '訊號斷掉',
  fade: '淡出',
};
export const S = {
  name: '科幻彈出視窗',
  usage: [
    '在「內容」直接打字做面板，或一次放好幾張自己做好的圖；每一張都會套同一種彈出效果。',
    '「範本」只換外觀與動態，不會動到你打的字。',
    '內文可以用 **兩個星號** 標出重點、行首打 ! 變成警告、# 是小標、- 是項目、--- 是分隔線。',
    '自己的圖要去背才會照著輪廓發光；四周透明的邊會自動裁掉。',
    '當螢幕面板用：存成播一次的 WebP，在 CCFOLIA 把圖換上去就會彈出來，最後停在成品。',
    '當切入用：打開「一直重播」，把打包時附的無聲 MP3 設成切入的音效，播完一次就會自己消失。',
    '展開時有白光與雜訊會閃，怕閃光的人在場時把「動態」的雜訊、紅藍錯位調低，展開方式不要選「訊號不良」。',
  ],
  roomNote: '在 CCFOLIA 的房間設定讀入，只會多出這些，其他設定不變。',
  panelNote: '每一張各放一個螢幕面板，排在盤面中間；給大家看的標記面板要在 CCFOLIA 自己換上圖。',
  cutinNote: '聊天打 @ 加標題就會播。房間 ZIP 不能放聲音，無聲 MP3 在上面的整批打包裡。',
} as const;
