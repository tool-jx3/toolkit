/**
 * 內建角色（規格 F32、5. D3）：本站自己畫的 8 張插圖與名稱。圖片 id 是 `demo:<序號>`，執行時畫出來，不存檔。
 */
import type { Picture, Shape } from '@/core/vector';
import type { Character } from './model';

interface DemoSpec {
  name: string;
  /** 站在上面的示範人物（`core/figure/people` 的名字） */
  who: string;
  /** 背景的兩個顏色 */
  bg: [string, string];
}

const DEMOS: readonly DemoSpec[] = [
  { name: '蒼月', who: '轉學生', bg: ['#5b8def', '#1b2a6b'] },
  { name: '緋焰', who: '紅龍的後裔', bg: ['#f59e6c', '#7f1d1d'] },
  { name: '翠風', who: '森林的遊俠', bg: ['#a7dcc0', '#065f46'] },
  { name: '琥珀', who: '巷口的偵探', bg: ['#f2c14e', '#6b3a0c'] },
  { name: '紫苑', who: '見習法師', bg: ['#b9a2f5', '#3b1d86'] },
  { name: '白霜', who: '夜間的司祭', bg: ['#38a9dd', '#0b3a5c'] },
  { name: '墨影', who: '月下的吸血鬼', bg: ['#94a3b8', '#1e2433'] },
  { name: '金雀', who: '王國的騎士', bg: ['#e0b03c', '#4f3208'] },
];

export const DEMO_NAMES: readonly string[] = DEMOS.map((d) => d.name);

/** 4 角星（背景的閃光） */
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z`;

/** 第 i 個內建角色的圖（600 × 480）：斜切的底色、光圈，前面站一個人的胸像 */
export async function demoPicture(index: number): Promise<Picture> {
  /* 畫人的程式很大，要用到才載 */
  const { personNamed, personPicture } = await import('@/core/figure/people');
  const d = DEMOS[((index % DEMOS.length) + DEMOS.length) % DEMOS.length]!;
  const who = personPicture(personNamed(d.who), 'bust');
  const k = 500 / who.height;
  const ring = (r: number, width: number, opacity: number): Shape => ({
    type: 'path',
    d: `M${300 - r} 226a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`,
    stroke: '#ffffff',
    width,
    opacity,
  });
  return {
    width: 600,
    height: 480,
    background: d.bg[1],
    items: [
      { type: 'path', d: 'M0 0H440L200 480H0Z', fill: d.bg[0] },
      { type: 'path', d: 'M440 0H600V480H200Z', fill: d.bg[0], opacity: 0.45 },
      ring(176, 14, 0.18),
      ring(208, 4, 0.1),
      {
        type: 'path',
        d: `${sparkle(76, 96, 26)} ${sparkle(528, 130, 18)} ${sparkle(536, 330, 12)}`,
        fill: '#ffffff',
        opacity: 0.55,
      },
      { type: 'group', x: 300 - (who.width * k) / 2, y: -8, scale: k, items: who.items },
    ],
  };
}

export const demoImageId = (index: number) => `demo:${index}`;
export const isDemoImage = (id: string) => id.startsWith('demo:');
export const demoIndexOf = (id: string) => Number(id.slice(5)) || 0;

/** 8 個內建角色 */
export function demoCharacters(): Character[] {
  return DEMOS.map((d, i) => ({
    id: `demo-${i + 1}`,
    name: d.name,
    image: demoImageId(i),
    demo: true,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    moveRangeX: 100,
    moveRangeY: 100,
    mainCrop: null,
    listCrop: null,
  }));
}
