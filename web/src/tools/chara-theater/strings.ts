import type { SceneTime } from '@/core/vector/scenery';
import { SCENE_OPTIONS, TIME_LABEL } from '@/core/vector/scenery';
import type { BackId, ThemeId } from './model';

export const THEME_LABEL: Record<ThemeId, string> = {
  night: '星夜',
  paper: '舊書頁',
  tech: '冷色科技',
  gothic: '暗紅歌德',
  candy: '魔法糖果',
};
export const BACK_OPTIONS: { value: BackId; label: string }[] = [
  { value: 'theme', label: '照畫面樣式' },
  { value: 'image', label: '自己的圖' },
  ...SCENE_OPTIONS,
];
export const TIME_NAME: Record<SceneTime, string> = TIME_LABEL;
export const S = {
  name: '角色檔案劇場',
  usage: [
    '在「角色」放立繪、填名字；好幾張立繪可以在畫面上換造型。',
    '在「內容」寫資料、能力、技能、故事與語音，語音可以放音檔。',
    '右邊點角色會說話。故事與語音可以設好感度，點到了才公開。',
    '「匯出」下載玩家的 HTML（一個檔案，圖與聲音都在裡面），或每個角色一張圖。',
  ],
} as const;
