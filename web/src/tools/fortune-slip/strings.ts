import type { FortuneDoc } from './model';

export const KIND_LABEL: Record<FortuneDoc['kind'], string> = {
  temple: '籤詩',
  shrine: '御神籤',
  charm: '符咒',
};
export const PAPER_LABEL: Record<FortuneDoc['paper'], string> = {
  pink: '粉紅',
  yellow: '黃',
  white: '白',
};
export const S = {
  name: '籤詩與符咒',
  usage: [
    '先選要做籤詩、御神籤還是符咒。',
    '「抽一支」會從本站寫的 20 支裡隨機抽一支填進去，每個字都可以再改。',
    '「一整筒」匯出 20 支，籤號從 1 排到 20，給玩家真的抽。',
    '符咒的筆畫由編號決定，按「換一種筆畫」就會重畫。',
    '內容都是虛構的，和真的廟宇、神社與信仰無關。',
  ],
} as const;
