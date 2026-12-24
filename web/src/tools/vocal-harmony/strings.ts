/** 歌聲和聲產生器的介面文字（單一欄位的名稱在 App.tsx） */
import type { Layer } from './arrange';
import type { Ratio, Style } from './model';
import type { Listen, Stage } from './session';

export const S = {
  name: '歌聲和聲產生器',
  usage: [
    '在「歌聲」放一個人清唱的音檔或影片，或按「錄音」用麥克風錄。音檔只在這個瀏覽器裡處理，不會上傳。',
    '工具會找出旋律與調，自己配上一部高的、一部低的和聲，用原本的聲音唱出來。有伴奏的話一起放進來，和弦會配得更準。',
    '預覽下面的「段落」決定哪裡加和聲、加多少。點一段再換，也可以切開、合併、拖曳交界。',
    '再下面是每一個音。點上和聲或下和聲的音，可以往上、往下一階，或讓那個音不唱。',
    '「和聲」調柔和、左右與音量，「聲音」加效果。',
    '「匯出」存成 MP3、WAV（也可以只存上和聲或下和聲），或有畫面的 MP4。',
    '有伴奏、多人合唱或殘響很重的錄音，旋律會找不準。用乾淨的清唱最好。',
  ],
} as const;

export const LAYER_LABEL: Record<Layer, readonly [name: string, hint: string]> = {
  lead: ['只有主唱', '不加和聲。'],
  tail: ['尾音', '上下都加，很小聲，殘響多一點。'],
  thin: ['薄薄的上和聲', '只有上和聲，小聲。'],
  both: ['上下和聲', '兩部都有，不搶主唱。'],
  rise: ['進副歌前', '兩部都有，殘響變大。'],
  full: ['副歌', '兩部都大聲，再各疊一個人。'],
  last: ['結尾', '和副歌一樣厚，殘響拖長。'],
};
export const LISTEN_LABEL: Record<Listen, string> = {
  mix: '加了和聲',
  lead: '原本的歌聲',
  harmony: '只有和聲',
};
export const STAGE_LABEL: Record<Stage, string> = {
  read: '正在讀聲音…',
  analyze: '正在找旋律與和弦…',
  mix: '正在唱和聲…',
};
export const FX_PRESET_LABEL: Record<string, string> = {
  none: '不加',
  basic: '基本',
  clear: '清亮',
  soft: '柔和',
  bright: '流行',
  rock: '搖滾',
};
export const RATIO_LABEL: Record<Ratio, string> = {
  wide: '橫（16：9）',
  tall: '直（9：16）',
  square: '方（1：1）',
};
export const STYLE_LABEL: Record<Style, readonly [name: string, hint: string]> = {
  film: ['餘韻薄膜', '每個音是一團顏色，慢慢融在一起'],
  track: ['方塊追蹤', '聲音變成方塊，被框框追著跑'],
  ribbon: ['絲帶', '三條波形中間拉出薄薄的布'],
  aurora: ['極光', '從波形往外灑的光'],
  ring: ['波紋圓環', '三圈會跟著聲音起伏的圓'],
  lanes: ['三條線', '上和聲、主唱、下和聲各一條'],
  score: ['捲動音符', '一條一條的音符捲過去'],
  choir: ['合唱團', '三個小人一起張嘴唱'],
};
