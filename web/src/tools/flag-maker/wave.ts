/** 飄動：把畫好的旗子一欄一欄上下移動，再照起伏加明暗（直掛的旗子是一列一列左右移動） */
import { drawPicture } from '@/core/vector';
import type { PictureClip } from '@/ui/PictureMotion';
import { flagPicture, flagSize } from './art';
import type { FlagDoc } from './model';

const PERIOD = 2.4;
export function waveClip(d: FlagDoc): PictureClip {
  const { w, h } = flagSize(d);
  const k = 0.6;
  const [fw, fh] = [Math.round(w * k), Math.round(h * k)];
  const amp = (Math.min(fw, fh) * 0.085 * d.wind) / 50;
  const pole = 26;
  const pad = Math.ceil(amp * 1.6) + 16;
  const hang = d.shape === 'banner';
  const width = hang ? fw + pad * 2 : fw + pole + pad;
  const height = hang ? fh + pole + pad : fh + pad * 2 + 40;
  const S = 2;
  const make = (cw: number, ch: number) => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(cw * S);
    c.height = Math.ceil(ch * S);
    return c;
  };
  const flat = make(fw, fh);
  const flatCtx = flat.getContext('2d');
  if (flatCtx) drawPicture(flatCtx, flagPicture(d), k * S);
  const work = make(width, height);
  const wc = work.getContext('2d');
  /** 離旗桿 u（0～1）、時間 t 的位移與斜度 */
  const shift = (u: number, t: number): [number, number] => {
    const a = u * Math.PI * 2 * 1.35 - (t / PERIOD) * Math.PI * 2;
    const g = u ** 0.7;
    return [
      (Math.sin(a) + 0.28 * Math.sin(a * 2 + 1)) * amp * g,
      (Math.cos(a) + 0.56 * Math.cos(a * 2 + 1)) * g * (d.wind / 100),
    ];
  };
  return {
    width,
    height,
    duration: PERIOD,
    loop: true,
    frame: () => flagPicture(d),
    render(ctx, t) {
      if (!wc) return;
      wc.setTransform(1, 0, 0, 1, 0, 0);
      wc.globalCompositeOperation = 'source-over';
      wc.clearRect(0, 0, work.width, work.height);
      const len = hang ? flat.height : flat.width;
      const step = 2;
      const shades: [number, number][] = [];
      for (let i = 0; i < len; i += step) {
        const n = Math.min(step, len - i);
        const [off, slope] = shift(i / len, t);
        if (hang)
          wc.drawImage(flat, 0, i, flat.width, n, (pad + off) * S, pole * S + i, flat.width, n);
        else
          wc.drawImage(flat, i, 0, n, flat.height, pole * S + i, (pad + off) * S, n, flat.height);
        shades.push([i, slope]);
      }
      wc.globalCompositeOperation = 'source-atop';
      for (const [i, s] of shades) {
        wc.fillStyle =
          s > 0
            ? `rgba(255,255,255,${(s * 0.4).toFixed(3)})`
            : `rgba(0,0,20,${(-s * 0.55).toFixed(3)})`;
        if (hang) wc.fillRect(0, pole * S + i, work.width, step);
        else wc.fillRect(pole * S + i, 0, step, work.height);
      }
      ctx.save();
      ctx.drawImage(work, 0, 0, width, height);
      /* 旗桿 */
      const g = hang
        ? ctx.createLinearGradient(0, 8, 0, 24)
        : ctx.createLinearGradient(8, 0, 24, 0);
      g.addColorStop(0, '#6d4a24');
      g.addColorStop(0.4, '#c89a5b');
      g.addColorStop(1, '#4f3315');
      ctx.fillStyle = g;
      if (hang) ctx.fillRect(4, 8, width - 8, 16);
      else ctx.fillRect(10, 16, 16, height - 16);
      ctx.fillStyle = '#d9a62e';
      ctx.beginPath();
      if (hang) {
        ctx.arc(10, 16, 10, 0, 7);
        ctx.moveTo(width, 16);
        ctx.arc(width - 10, 16, 10, 0, 7);
      } else ctx.arc(18, 14, 12, 0, 7);
      ctx.fill();
      ctx.restore();
    },
  };
}
