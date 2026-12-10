/**
 * core/image 的 Lanczos-3 縮放（resizeLanczos）：和 Pillow 的 `Image.resize(…, Image.LANCZOS, box=…)`（在預乘的 RGBa 上縮，
 * 再轉回 RGBA）逐值相同。參考值 fixtures/lanczos-pillow.json 由本站自己寫的 Python 腳本用 Pillow 13.0 產生
 * （四張 23×17、40×9、6×31、12×47 的雜訊圖，含透明、半透明；18 組 box 與輸出尺寸：縮小、放大、小數的 box、只縮一個方向、
 * 先縱向再橫向）。Pillow 10 以前一律先橫向；原作的 requirements.txt 沒有鎖版本，照現在的 Pillow。
 */
import { describe, expect, it } from 'vitest';
import { lanczosAxis, lanczosKernel, lanczosWindow, resizeLanczos } from '@/core/image/lanczos';
import ref from './fixtures/lanczos-pillow.json';

interface Img {
  w: number;
  h: number;
  rgba: string;
}
interface Case {
  image: number;
  box: [number, number, number, number];
  w: number;
  h: number;
  rgba: string;
}
const fixture = ref as unknown as { source: string; images: Img[]; cases: Case[] };
const u8 = (b64: string) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
const boxOf = ([x0, y0, x1, y1]: number[]) => ({ x0, y0, x1, y1 });

function firstDiff(a: ArrayLike<number>, b: ArrayLike<number>) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return { i, got: a[i], want: b[i] };
  return null;
}

describe('core/image：Lanczos-3（Pillow 的 LANCZOS）', () => {
  it('核心：0 為 1、整數為 0、範圍 [−3, 3)', () => {
    expect(lanczosKernel(0)).toBe(1);
    for (const x of [-2, -1, 1, 2]) expect(Math.abs(lanczosKernel(x))).toBeLessThan(1e-15);
    expect(lanczosKernel(3)).toBe(0);
    expect(lanczosKernel(-3)).not.toBe(Number.NaN);
    expect(lanczosKernel(0.5)).toBeCloseTo(0.6079271, 6);
  });

  it('權重表：每個輸出位置的權重總和是 2²²（±取整的誤差）；縮小時核心放寬', () => {
    const up = lanczosAxis(10, 0, 10, 25);
    const down = lanczosAxis(100, 0, 100, 10);
    expect(up.ksize).toBe(7);
    expect(down.ksize).toBe(61);
    for (const ax of [up, down])
      for (let i = 0; i < ax.start.length; i++) {
        let s = 0;
        for (let k = 0; k < ax.count[i]; k++) s += ax.weights[i * ax.ksize + k];
        expect(Math.abs(s - 2 ** 22)).toBeLessThanOrEqual(ax.count[i]);
      }
  });

  it.each(fixture.cases.map((c, i) => [i, c] as const))('和 Pillow 逐值相同：第 %i 組', (_i, c) => {
    const img = fixture.images[c.image];
    const box = boxOf(c.box);
    const got = resizeLanczos({ data: u8(img.rgba), width: img.w, height: img.h }, c.w, c.h, box);
    expect(firstDiff(got, u8(c.rgba))).toBeNull();
  });

  it('順序：整張圖的高度縮小量 > 寬度縮小量 × 2 時先縱向（參考值裡有這種情形，而且兩個方向都要縮）', () => {
    const vf = fixture.cases.filter((c) => {
      const img = fixture.images[c.image];
      return img.h - c.h > 0 && img.h - c.h > (img.w - c.w) * 2 && img.w !== c.w;
    });
    expect(vf.length).toBeGreaterThanOrEqual(6);
  });

  it('只給用到的那一塊（lanczosWindow）結果相同', () => {
    for (const c of fixture.cases) {
      const img = fixture.images[c.image];
      const all = u8(img.rgba);
      const box = boxOf(c.box);
      const win = lanczosWindow(img.w, img.h, c.w, c.h, box);
      expect(win.x).toBeGreaterThanOrEqual(0);
      expect(win.x + win.width).toBeLessThanOrEqual(img.w);
      const part = new Uint8Array(win.width * win.height * 4);
      for (let y = 0; y < win.height; y++)
        part.set(
          all.subarray(
            ((win.y + y) * img.w + win.x) * 4,
            ((win.y + y) * img.w + win.x + win.width) * 4,
          ),
          y * win.width * 4,
        );
      const got = resizeLanczos(
        {
          data: part,
          width: win.width,
          height: win.height,
          x: win.x,
          y: win.y,
          fullWidth: img.w,
          fullHeight: img.h,
        },
        c.w,
        c.h,
        box,
      );
      expect(firstDiff(got, u8(c.rgba))).toBeNull();
    }
  });

  it('透明處的顏色不會滲進來：白色不透明＋黑色全透明縮小後，不透明的像素仍是白色', () => {
    const w = 20;
    const h = 20;
    const data = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 10; x < w; x++) data.set([255, 255, 255, 255], (y * w + x) * 4);
    const out = resizeLanczos({ data, width: w, height: h }, 10, 10, {
      x0: 5,
      y0: 5,
      x1: 15,
      y1: 15,
    });
    for (let i = 0; i < out.length; i += 4)
      if (out[i + 3] === 255) expect([out[i], out[i + 1], out[i + 2]]).toEqual([255, 255, 255]);
  });

  it('同尺寸、整數位移：只複製（半透明的顏色照 Pillow 的預乘來回，可能差 1）', () => {
    const data = new Uint8Array([10, 20, 30, 255, 100, 50, 30, 128, 1, 2, 3, 0, 9, 9, 9, 255]);
    const out = resizeLanczos({ data, width: 4, height: 1 }, 4, 1);
    expect(Array.from(out)).toEqual([10, 20, 30, 255, 99, 49, 29, 128, 0, 0, 0, 0, 9, 9, 9, 255]);
  });
});
