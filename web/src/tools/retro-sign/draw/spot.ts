/** 上照的燈：招牌上面伸出來的琺瑯燈罩（一盞或好幾盞），光往下照在招牌與牆上。 */
import type { Beam } from './job';
import { type Box, linear, radial, sheet } from './kit';

/** 燈具比招牌高多少（單位） */
export const SPOT_RISE = 168;
const WARM = [255, 214, 152] as const;

/** box 是要照的招牌；base 是燈具固定的高度（null＝招牌上面的牆）；on＝開著燈的樣子 */
export function spotLamps(box: Box, area: Box, k: number, base: number | null, on: boolean): Beam {
  const count = Math.max(1, Math.round(box.w / 620));
  const xs = Array.from({ length: count }, (_, i) => box.x + (box.w * (i + 0.5)) / count);
  const y = box.y - 84;
  const foot = base ?? y - 62;
  const lamp = sheet({ x: box.x, y: box.y - SPOT_RISE, w: box.w, h: SPOT_RISE }, k, false);
  const { ctx } = lamp;
  for (const x of xs) {
    /* 彎管：從牆上的座往上繞出來，正面看是一根直的 */
    ctx.strokeStyle = '#2b2d2c';
    ctx.lineCap = 'round';
    ctx.lineWidth = 9;
    ctx.beginPath();
    if (base !== null) {
      ctx.moveTo(x + 66, foot);
      ctx.lineTo(x + 66, y - 26);
      ctx.quadraticCurveTo(x + 60, y - 58, x, y - 40);
    } else ctx.moveTo(x, foot);
    ctx.lineTo(x, y - 20);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(210,214,208,.3)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (base === null) {
      ctx.fillStyle = radial(ctx, x - 5, foot - 5, 24, [
        [0, '#6a6d6a'],
        [1, '#262827'],
      ]);
      ctx.beginPath();
      ctx.arc(x, foot, 17, 0, Math.PI * 2);
      ctx.fill();
    }
    /* 燈罩：上面一截管頭，下面張開的碗 */
    ctx.fillStyle = '#23332c';
    ctx.fillRect(x - 13, y - 32, 26, 22);
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 13);
    ctx.quadraticCurveTo(x - 34, y - 4, x - 64, y + 30);
    ctx.quadraticCurveTo(x, y + 47, x + 64, y + 30);
    ctx.quadraticCurveTo(x + 34, y - 4, x + 15, y - 13);
    ctx.closePath();
    ctx.fillStyle = linear(ctx, x - 64, 0, x + 64, 0, [
      [0, '#1c3a2e'],
      [0.28, '#5a8a74'],
      [0.42, '#35614c'],
      [1, '#142a21'],
    ]);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y + 31, 64, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = on ? '#fff3d6' : '#cfc8b4';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = on ? '#ffe2a6' : '#8d8878';
    ctx.stroke();
    if (on) {
      ctx.fillStyle = radial(ctx, x, y + 33, 30, [
        [0, 'rgba(255,255,255,1)'],
        [1, 'rgba(255,244,214,0)'],
      ]);
      ctx.fillRect(x - 34, y + 12, 68, 44);
    }
  }
  /* 光：燈下最亮，往下、往兩旁散開 */
  const light = sheet(area, Math.min(k, 0.16));
  const img = light.ctx.createImageData(light.w, light.h);
  const deep = Math.max(420, box.h * 1.15);
  for (let row = 0; row < light.h; row++)
    for (let i = 0; i < light.w; i++) {
      const px = (light.px + i + 0.5) / light.k;
      const py = (light.py + row + 0.5) / light.k;
      const dy = py - (y + 26);
      let v = 0;
      for (const x of xs) {
        const spread = 120 + Math.max(0, dy) * 0.82;
        const side = (px - x) / spread;
        const cone = Math.exp(-side * side * 1.15);
        const fall = dy < 0 ? Math.exp(-((dy / 26) ** 2)) * 0.5 : 1 / (1 + (dy / deep) ** 2 * 1.5);
        v += cone * fall * (dy < 0 ? 1 : Math.min(1, 0.5 + dy / 80));
      }
      const a = 1 - Math.exp(-v * 1.5);
      const p = (row * light.w + i) * 4;
      img.data[p] = WARM[0];
      img.data[p + 1] = WARM[1];
      img.data[p + 2] = WARM[2];
      img.data[p + 3] = a * 255;
    }
  light.ctx.putImageData(img, 0, 0);
  return { lamp, light };
}
