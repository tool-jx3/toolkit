/** 沒有放立繪時的範例人物（2026-12-23，角色檔案劇場、立繪加手與道具、日誌對話劇共用） */
import { HEROINE_BOX, type HeroineLook, heroine } from './heroine';
import type { Picture } from './index';

export const HEROINE_SAMPLES: readonly HeroineLook[] = [
  {
    hair: 'twin',
    hairColor: '#f39ab8',
    main: '#e8527f',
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
    hairColor: '#f3cd6c',
    main: '#ee8f35',
    sub: '#fff0c4',
    charm: 'star',
    weapon: 'bow',
  },
  {
    hair: 'pony',
    hairColor: '#7cba8c',
    main: '#2b8f6c',
    sub: '#def3e4',
    charm: 'heart',
    weapon: 'book',
  },
  {
    hair: 'curl',
    hairColor: '#9a7be0',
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
