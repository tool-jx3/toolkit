/** 塗的地方：畫出來、變成遮罩 */
import { type Canvas, ctxOf, sheet } from './canvas';
import type { Stroke } from './model';

/** 照順序畫：塗＝加上去、擦＝挖掉。scale＝畫布像素 ÷ 圖的像素；ox、oy 是左上角在圖上的位置 */
export function drawMarks(
  g: CanvasRenderingContext2D,
  marks: readonly Stroke[],
  color: string,
  scale = 1,
  ox = 0,
  oy = 0,
): void {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.fillStyle = color;
  g.strokeStyle = color;
  for (const s of marks) {
    g.globalCompositeOperation = s.m === 'r' ? 'destination-out' : 'source-over';
    g.lineWidth = s.s * scale;
    const at = (i: number): [number, number] => [
      (s.p[i]! - ox) * scale,
      (s.p[i + 1]! - oy) * scale,
    ];
    g.beginPath();
    if (s.p.length < 4) {
      g.arc(...at(0), (s.s * scale) / 2, 0, Math.PI * 2);
      g.fill();
      continue;
    }
    g.moveTo(...at(0));
    for (let i = 2; i < s.p.length; i += 2) g.lineTo(...at(i));
    g.stroke();
  }
  g.restore();
}
/** 遮罩：塗到的像素是 1 */
export function maskOf(c: Canvas): Uint8Array {
  const { data } = ctxOf(c, true).getImageData(0, 0, c.width, c.height);
  const out = new Uint8Array(c.width * c.height);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3]! > 100 ? 1 : 0;
  return out;
}
export function marksMask(
  marks: readonly Stroke[],
  w: number,
  h: number,
  scale = 1,
  ox = 0,
  oy = 0,
): Uint8Array {
  const c = sheet(w, h);
  drawMarks(ctxOf(c, true), marks, '#000', scale, ox, oy);
  return maskOf(c);
}
