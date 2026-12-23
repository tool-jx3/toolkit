/** 沒有放立繪時的範例人物（2026-12-23，角色檔案劇場、立繪加手與道具、日誌對話劇共用） */
import { HEROINE_BOX, type HeroineLook, heroine } from './heroine';
import type { Picture } from './index';

export const HEROINE_SAMPLES: readonly HeroineLook[] = [
  {
    hair: 'twin',
    hairColor: '#e58aa8',
    main: '#d94c73',
    sub: '#ffe3ec',
    charm: 'heart',
    weapon: 'staff',
  },
  {
    hair: 'long',
    hairColor: '#3c3f63',
    main: '#3a62b8',
    sub: '#dfe9ff',
    charm: 'star',
    weapon: 'sword',
  },
  {
    hair: 'bob',
    hairColor: '#e3b352',
    main: '#c98a1b',
    sub: '#fff2cf',
    charm: 'star',
    weapon: 'bow',
  },
  {
    hair: 'pony',
    hairColor: '#6a9e6c',
    main: '#2f8059',
    sub: '#def3e4',
    charm: 'heart',
    weapon: 'book',
  },
  {
    hair: 'curl',
    hairColor: '#8b6bd0',
    main: '#6b3fb0',
    sub: '#ece2ff',
    charm: 'star',
    weapon: 'parasol',
  },
  {
    hair: 'long',
    hairColor: '#c9ccd6',
    main: '#50586c',
    sub: '#eef1f7',
    charm: 'heart',
    weapon: 'none',
  },
];
/** 全身、透明底；n 超過就從頭輪 */
export function heroineSample(n: number, change: Partial<HeroineLook> = {}): Picture {
  const b = HEROINE_BOX;
  const pad = 14;
  return {
    width: b.right - b.left + pad * 2,
    height: b.bottom - b.top + pad * 2,
    items: [
      {
        type: 'group',
        x: pad - b.left,
        y: pad - b.top,
        items: heroine({ ...HEROINE_SAMPLES[n % HEROINE_SAMPLES.length]!, ...change }),
      },
    ],
  };
}
