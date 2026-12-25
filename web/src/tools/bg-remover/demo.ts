/**
 * 範例圖：在瀏覽器裡現畫的內建小人（`core/vector/heroine`，本站自己畫的，不是任何作品的素材）。
 * 兩張：白底（立繪委託常見）、淺綠的純色底。角色身上有和白底同色的地方（白裙子、領巾、手套、眼睛的亮點），
 * 用來示範「只去掉和圖邊相連的背景」。
 */
import { drawPicture } from '@/core/vector';
import { heroineSample } from '@/core/vector/heroineSamples';

export const DEMO_SIZE = { width: 480, height: 640 } as const;

/** 畫一張範例圖：背景色＋第 who 個內建小人 */
function drawDemo(background: string, who: number): HTMLCanvasElement {
  const { width, height } = DEMO_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('canvas');
  const pic = heroineSample(who, { weapon: 'none' });
  const k = Math.min((width - 30) / pic.width, (height - 30) / pic.height);
  drawPicture(g, {
    width,
    height,
    background,
    items: [
      {
        type: 'group',
        x: (width - pic.width * k) / 2,
        y: height - 15 - pic.height * k,
        scale: k,
        items: pic.items,
      },
    ],
  });
  return canvas;
}

/** 背景色與站在上面的人（騎士裝有白裙子、蓬裙有白手套與白襪） */
export const DEMOS = [
  { background: '#ffffff', who: 1 },
  { background: '#a9dcbb', who: 0 },
] as const;

/** 兩張範例圖（PNG） */
export async function demoFiles(names: readonly string[]): Promise<File[]> {
  const out: File[] = [];
  for (let i = 0; i < DEMOS.length; i++) {
    const c = drawDemo(DEMOS[i]!.background, DEMOS[i]!.who);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
    if (!blob) throw new Error('encode');
    out.push(new File([blob], names[i] ?? `demo-${i + 1}.png`, { type: 'image/png' }));
  }
  return out;
}
