import type { CaptionStyle, FilmKey, Last, Mode, Move, Ratio, Tone } from './model';

export const S = {
  name: '走馬燈影片',
  usage: [
    '在「照片」一次放好幾張圖，每張寫一句字幕；拖曳可以換順序。',
    '在「放映」選照片怎麼出現：一張一張、底片流過、照片疊起來、走馬燈、記憶碎片。',
    '「底片」是舊照片的顏色與刮痕，「文字」有開頭、結尾、字幕，「彈幕」會自己飛過去。',
    '「音樂」用內建的配樂，或放自己的音檔。按播放聽聽看。',
    '在「匯出」存成有聲音的 MP4，或沒有聲音的動圖。',
  ],
} as const;
export const MODE_LABEL: Record<Mode, string> = {
  dissolve: '一張一張',
  strip: '底片流過',
  pile: '照片疊起來',
  lantern: '走馬燈',
  drift: '記憶碎片',
};
export const MOVE_LABEL: Record<Move, string> = {
  auto: '自動',
  in: '推近',
  out: '拉遠',
  left: '往左',
  right: '往右',
  up: '往上',
  down: '往下',
  still: '不動',
};
export const RATIO_LABEL: Record<Ratio, string> = {
  wide: '16:9',
  old: '4:3',
  square: '1:1',
  tall: '9:16',
};
export const TONE_LABEL: Record<Tone, string> = {
  color: '原本的',
  faded: '褪色',
  sepia: '泛黃',
  mono: '黑白',
  cold: '冷色',
  red: '紅色',
};
export const CAPTION_LABEL: Record<CaptionStyle, string> = {
  bottom: '下面的字幕',
  center: '中間大字',
  side: '旁邊直書',
  type: '打字機',
  none: '不要',
};
export const LAST_LABEL: Record<Last, string> = {
  fade: '變黑',
  white: '變白',
  burn: '底片燒掉',
  cut: '突然斷掉',
};
export const FILM_LABEL: Record<FilmKey, string> = {
  grain: '顆粒',
  scratch: '刮痕與灰塵',
  leak: '漏光',
  flicker: '閃爍與晃動',
  vignette: '四周變暗',
  gate: '黑色圓角框',
  specks: '飄浮的光點',
};
/** 自動的彈幕（本站自己寫的） */
export const AUTO_CHAT = [
  '啊',
  '來了',
  '開始了',
  '這是誰的記憶',
  '等等我還沒準備好',
  '哭了',
  '嗚嗚嗚嗚',
  '不要走',
  '面紙自己拿',
  '原來那時候就⋯⋯',
  '伏筆回收',
  '前方有刀',
  '好懷念',
  '這張好好看',
  '888888',
  '我不接受',
  '騙人的吧',
  '那天的風好大',
  '原來你都記得',
  'KP 出來面對',
  '骰子還我',
  '理智已經歸零',
  '大失敗的那一晚',
  '笑著笑著就哭了',
  '這裡是名場面',
  '永遠的神',
  '抱緊處理',
  '請把他還給我',
  '有人在切洋蔥',
  '不是說好要一起回家',
  '背景音樂犯規',
  '重看第三次',
  '到這裡都還是笑的',
  '⋯⋯',
  '謝謝你們',
  '下次還要一起跑團',
  '辛苦了',
  '保重',
  '晚安',
  '再見',
] as const;
