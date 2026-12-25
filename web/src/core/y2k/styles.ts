/** 十八種現成風格：質感加上搭得起來的底色 */
import { type FinishId, type Look, PLAIN_LOOK, type ToneId } from './finish';

/** 一種風格：質感、底的兩個顏色、小字的顏色 */
export interface Style {
  look: Look;
  /** 底的兩個顏色與小字的顏色 */
  back: string;
  back2: string;
  ink: string;
}
const s = (
  finish: FinishId,
  [main, sub, accent]: readonly [string, string, string],
  [back, back2, ink]: readonly [string, string, string],
  more: Partial<Look> = {},
): Style => ({
  look: { ...PLAIN_LOOK, finish, main, sub, accent, ...more },
  back,
  back2,
  ink,
});
const chrome = (
  tone: ToneId,
  colors: readonly [string, string, string],
  backs: readonly [string, string, string],
  amount = 50,
) => s('chrome', colors, backs, { tone, amount });
export const STYLES: readonly (readonly [name: string, style: Style])[] = [
  [
    '液態銀',
    chrome('silver', ['#dfe6f4', '#8f9bb5', '#6f82ff'], ['#0d0f16', '#39435c', '#e9eefb']),
  ],
  [
    '冰藍金屬',
    chrome('ice', ['#1f5fd8', '#8fd0ff', '#0b1f5c'], ['#dff1ff', '#8cc4f7', '#0b2a6b'], 60),
  ],
  [
    '粉紅金屬',
    chrome('pink', ['#e5489a', '#ffb3da', '#7a124f'], ['#ffe3f2', '#ff9fd0', '#7a124f'], 60),
  ],
  [
    '黃金',
    chrome('gold', ['#b8741a', '#f2c45a', '#4d2503'], ['#2b0d12', '#7c1f2c', '#ffe9a3'], 45),
  ],
  [
    '黑鉻',
    chrome('dark', ['#12151d', '#7d8699', '#d6263b'], ['#e6e8ee', '#b4bac8', '#12151d'], 40),
  ],
  [
    '雷射彩虹',
    chrome('holo', ['#8a63e8', '#7fd8f0', '#ff9fd6'], ['#1b1238', '#5a3fa8', '#f3e9ff'], 60),
  ],
  ['泡泡糖果凍', s('jelly', ['#ff5fa8', '#ffd1e8', '#7fd6ff'], ['#fff0f8', '#ffc3e0', '#c42a78'])],
  ['汽水果凍', s('jelly', ['#1f9bf0', '#b5f0ff', '#b8f34a'], ['#e9f9ff', '#a6e2ff', '#0c4f94'])],
  ['霓虹夜', s('glow', ['#ff3fb4', '#6a3dff', '#35e6ff'], ['#0b0718', '#341a78', '#ffe6f7'])],
  ['酸性綠', s('solid', ['#0c0d0a', '#0c0d0a', '#6d7f00'], ['#c9f731', '#a6d414', '#0c0d0a'])],
  ['藍白印刷', s('dots', ['#1636e0', '#1636e0', '#ff4f2e'], ['#f3f4fb', '#c9d1fa', '#1636e0'])],
  [
    '電光迴圈',
    s('echo', ['#2340ff', '#8fa2ff', '#c4ceff'], ['#f4f6ff', '#d3dbff', '#1a2cc0'], {
      line: 4,
      amount: 34,
    }),
  ],
  [
    '橘色厚字',
    s('extrude', ['#ff7a1a', '#7a1f0a', '#ffd23f'], ['#ffe9c9', '#ffc36b', '#7a1f0a'], {
      angle: 60,
      amount: 42,
    }),
  ],
  ['夕陽橫條', s('slats', ['#ffcf3f', '#ff2f7d', '#7a35ff'], ['#1c0b3a', '#7a1f7e', '#ffe3a8'])],
  [
    '訊號錯位',
    s('glitch', ['#f4f6ff', '#ff2f6a', '#1fe0ff'], ['#101116', '#33363f', '#f4f6ff'], {
      amount: 32,
    }),
  ],
  [
    '線框藍圖',
    s('grid', ['#dff4ff', '#6cc4ff', '#ffd23f'], ['#0a2a8c', '#2f5fe0', '#dff4ff'], {
      line: 4,
      amount: 62,
    }),
  ],
  ['像素桌面', s('pixel', ['#4b7bff', '#1a2f8f', '#ffd23f'], ['#c7f0e6', '#7fd1c4', '#1a2f8f'])],
  [
    '薄荷漸層',
    s('gradient', ['#28e0b0', '#3aa0ff', '#b06bff'], ['#f1fffb', '#bdf3e6', '#1d6a7a'], {
      angle: 45,
    }),
  ],
];
