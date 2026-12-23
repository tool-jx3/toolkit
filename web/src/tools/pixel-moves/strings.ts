import type { Ground, Theme } from './model';
import type { RampChoice } from './rules';

export const S = {
  name: '像素招式',
  usage: [
    '在「招式」選一招，右邊馬上會演一次；滑鼠移到縮圖上可以先看動作。',
    '在「內容」選一個範例，或直接改按鈕、清單與訊息列的字。',
    '「外觀」可以換深色、透明背景與特效的顏色，也可以調整前後停多久。',
    '到「匯出」存成 GIF、WebP 或 APNG 貼進聊天室；要讓玩家自己按，下載「玩家的 HTML」。',
  ],
  player: { again: '再來一次', sound: '聲音', stage: '像素招式' },
} as const;
export const THEME_LABEL: Record<Theme, string> = { light: '淺色', dark: '深色' };
export const GROUND_LABEL: Record<Ground, string> = {
  page: '跟著深淺',
  clear: '透明',
  color: '自己選',
};
export const RAMP_LABEL: Record<RampChoice, string> = {
  auto: '原本的顏色',
  fire: '火焰',
  volt: '電光',
  sun: '日光',
  ward: '結界',
  ice: '冰霜',
  blood: '血色',
  shade: '暗影',
};
