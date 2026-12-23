import type { Band, RadioDoc, StationKind } from './model';

export const BAND_LABEL: Record<Band, string> = { fm: 'FM', am: 'AM', sw: '短波' };
export const KIND_LABEL: Record<StationKind, string> = {
  voice: '播報',
  morse: '摩斯電碼',
  numbers: '數字電台',
  melody: '旋律',
  eerie: '怪聲',
};
export const KIND_HINT: Record<StationKind, string> = {
  voice: '調準之後用瀏覽器的語音唸出內容；調偏時只聽得到含糊的說話聲。',
  morse: '內容用英文字母和數字，會變成滴答聲。',
  numbers: '內容寫數字，每個數字嗶幾聲（0 是十聲），一組一組重播。',
  melody: '選一段音樂盒，或自己寫音名。',
  eerie: '低沉的嗡鳴和呼吸聲，適合配字幕。',
};
export const MELODY_LABEL = {
  lullaby: '搖籃曲',
  carousel: '旋轉木馬',
  dirge: '送葬',
  custom: '自己寫',
};
export const THEME_LABEL: Record<RadioDoc['theme'], string> = {
  wood: '木殼',
  army: '軍用',
  black: '黑色',
};
export const S = {
  name: '收音機謎題',
  usage: [
    '在「電台」加幾個藏在頻率上的電台，右邊打開電源、轉旋鈕就能試聽。',
    '越接近頻率，雜訊越小，螢幕上的字也越清楚。',
    '摩斯電碼和數字電台可以關掉字幕，讓玩家自己用耳朵解。',
    '匯出「玩家的 HTML」是一個不用連網的檔案；「頻率表」是主持人自己看的。',
    '內容寫在玩家的 HTML 的原始碼裡，請玩家不要偷看。',
  ],
  player: {
    power: '電源',
    on: '關掉電源',
    off: '打開電源',
    tune: '選台旋鈕',
    fineDown: '微調往左',
    fineUp: '微調往右',
    volume: '音量',
    signal: '訊號',
    noise: '（雜訊）',
    silent: '收音機是關著的。',
    memo: '記下這個頻率',
    memos: '記下的頻率',
    goTo: '轉到 {f}',
  },
} as const;
