import type { BoxId } from './model';
import type { Side } from './script';

export const BOX_LABEL: Record<BoxId, string> = {
  glass: '深色玻璃',
  paper: '舊紙',
  wa: '和風金框',
  candy: '粉紅圓角',
  terminal: '終端機',
  film: '電影字幕（沒有框）',
  gothic: '暗紅歌德',
};
export const SIDE_LABEL: Record<Side, string> = {
  auto: '自動',
  left: '左邊',
  center: '中間',
  right: '右邊',
};
export const CHANNEL_NAMES = { main: '主要', info: '情報', other: '閒聊', '': '其他' };
export const S = {
  name: '日誌對話劇',
  usage: [
    '在「日誌」放 CCFOLIA 匯出的 HTML 日誌，選要哪些分頁，按「做成台本」。',
    '台本一行一句，可以直接改；@背景、@登場、@效果 這些指令控制畫面。',
    '在「角色」放立繪與表情，在「背景與音樂」放圖與音檔。',
    '「匯出」下載一個 HTML，大家用瀏覽器打開就能看：自動播放、快轉、回顧、章節都有。',
  ],
  help: [
    ['茜：台詞', '說話。沒有「：」的行是旁白'],
    ['茜（生氣）：台詞', '換成叫「生氣」的表情'],
    ['@背景 圖書館', '換背景；「@背景 沒有」是全黑'],
    ['@登場 茜 左', '不說話也站上去；左、中、右可以不寫'],
    ['@退場 茜', '離開；「@退場 全部」清空'],
    ['@表情 茜 生氣', '不說話只換表情'],
    ['@音樂 夜晚', '換音樂；「@音樂 停止」'],
    ['@效果 震動', '震動、閃光、黑幕、白幕、模糊、變紅'],
    ['@章節 第一夜', '中間的大字，也是章節選單'],
    ['@等待 2', '停幾秒'],
    ['⏎', '台詞中間換行'],
    ['// 備註', '不會出現'],
  ],
} as const;
