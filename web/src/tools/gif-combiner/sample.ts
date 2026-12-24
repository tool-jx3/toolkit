/** 還沒有動圖時給人看的範例：六張自己做的小動圖（人輕輕跳、背景的光斑飄動），排成三乘二 */
import { createEncoder } from '@/core/encode';
import { samplePhoto } from '@/core/figure/photo';
import { addFiles, type Notify } from './actions';
import { arrangeSquare, dataNow } from './store';

const [SIZE, FRAMES] = [240, 12];
const CAST: readonly [person: string, back: string, dot: string][] = [
  ['魔法少女', '#ffd3e6', '#ffffff'],
  ['王國的騎士', '#cfe0ff', '#7fa4ea'],
  ['狐仙', '#ffe3c2', '#ff9f5a'],
  ['霓虹街駭客', '#2b2450', '#5ef0e0'],
  ['森林的遊俠', '#d8efcf', '#7dbb6a'],
  ['喝醉的船長', '#cdeaf0', '#4fa6b8'],
];

async function clip([person, back, dot]: (typeof CAST)[number]): Promise<File> {
  const who = await samplePhoto({ width: SIZE, height: SIZE, people: [{ person, size: 0.84 }] });
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const encoder = createEncoder({ format: 'gif', options: { width: SIZE, height: SIZE, fps: 12 } });
  for (let f = 0; f < FRAMES; f++) {
    const t = f / FRAMES;
    const hop = Math.abs(Math.sin(t * Math.PI * 2));
    g.fillStyle = back;
    g.fillRect(0, 0, SIZE, SIZE);
    g.fillStyle = dot;
    for (let i = 0; i < 9; i++) {
      const y = ((i * 0.37 + 1 - t) % 1) * (SIZE + 30) - 15;
      g.beginPath();
      g.arc(((i * 53) % SIZE) + 10, y, 4 + (i % 3) * 3, 0, Math.PI * 2);
      g.fill();
    }
    const squash = 1 - (1 - hop) * 0.04;
    g.drawImage(who, 0, SIZE * (1 - squash) - hop * 22, SIZE, SIZE * squash);
    await encoder.addFrame(g.getImageData(0, 0, SIZE, SIZE).data);
  }
  const { bytes, mime } = await encoder.finish();
  return new File([bytes], `${person}.gif`, { type: mime });
}

export async function loadSample(notify?: Notify): Promise<void> {
  const files: File[] = [];
  for (const row of CAST) files.push(await clip(row));
  if (dataNow().items.length) return;
  await addFiles(files, notify);
  arrangeSquare();
}
