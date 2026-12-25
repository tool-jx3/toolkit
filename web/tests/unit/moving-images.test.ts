/** 動圖放在時間軸上：數格數、太大時縮小、照時間取格（core/decode/film、core/assets/moving） */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { frameAt, movingSeconds } from '@/core/assets';
import { attachFrames, closeFrames } from '@/core/assets/moving';
import { decodeApng, decodeGif } from '@/core/decode';
import { FILM_PIXELS, filmInfo, filmShrink } from '@/core/decode/film';
import { keepFrame } from '@/core/decode/types';
import { ApngEncoder, encodePng, GifEncoder } from '@/core/encode';

const W = 6;
const H = 4;
const solid = (r: number, g: number, b: number, a = 255) => {
  const out = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) out.set([r, g, b, a], i * 4);
  return out;
};
const COLORS = [solid(255, 0, 0), solid(0, 255, 0), solid(0, 0, 255)];
async function gif() {
  const enc = new GifEncoder({ width: W, height: H, fps: 10, plays: 0 });
  for (const f of COLORS) await enc.addFrame(f);
  return (await enc.finish()).bytes;
}
async function apng() {
  const enc = new ApngEncoder({ width: W, height: H, fps: 10, plays: 0, deflate: 'fflate' });
  for (const f of COLORS) await enc.addFrame(f);
  return (await enc.finish()).bytes;
}

describe('數格數（不解碼）', () => {
  it('GIF、APNG 是檔案裡的格數，一般 PNG 是 1', async () => {
    expect(filmInfo(await gif())).toEqual({ frames: 3, width: W, height: H });
    expect(filmInfo(await apng())).toEqual({ frames: 3, width: W, height: H });
    const still = await encodePng(COLORS[0]!, W, H);
    expect(filmInfo(still).frames).toBe(1);
  });
  it('檔案不完整時也會停下來', async () => {
    const bytes = await gif();
    expect(filmInfo(bytes.subarray(0, bytes.length - 20)).frames).toBeLessThanOrEqual(3);
  });
});

describe('太大時縮小', () => {
  it('全部影格加起來在上限內就不縮；超過時縮到放得下', () => {
    expect(filmShrink(60, 1000, 1000)).toBe(1);
    const n = filmShrink(300, 1200, 1200);
    expect(n).toBeGreaterThan(1);
    expect((300 * 1200 * 1200) / (n * n)).toBeLessThanOrEqual(FILM_PIXELS);
  });
  it('平均時透明的像素不影響顏色', () => {
    const src = new Uint8ClampedArray([200, 0, 0, 255, 0, 0, 0, 0, 200, 0, 0, 255, 0, 0, 0, 0]);
    expect([...keepFrame(src, 2, 2, { shrink: 2 })]).toEqual([200, 0, 0, 128]);
  });
  it('解碼時每一格都縮好，格數與時間不變', async () => {
    for (const a of [
      decodeGif(await gif(), { shrink: 2 }),
      decodeApng(await apng(), { shrink: 2 }),
    ]) {
      expect([a.width, a.height, a.frames.length]).toEqual([3, 2, 3]);
      expect(a.frames[1]!.delayMs).toBe(100);
      expect([...a.frames[1]!.rgba.slice(0, 4)]).toEqual([0, 255, 0, 255]);
    }
  });
});

describe('照時間取格', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('重播、停在最後一格；不會動的圖原樣傳回', async () => {
    vi.stubGlobal(
      'ImageData',
      class {
        constructor(readonly data: Uint8ClampedArray) {}
      },
    );
    vi.stubGlobal('createImageBitmap', async (d: { data: Uint8ClampedArray }) => ({
      color: [...d.data.slice(0, 3)].indexOf(255),
    }));
    const first = { color: 'still' } as unknown as ImageBitmap;
    const at = (t: number, loop?: boolean) =>
      (frameAt(first, t, loop) as unknown as { color: number }).color;
    expect(at(0.15)).toBe('still');
    expect(movingSeconds(first)).toBe(0);
    await attachFrames(first, new Blob([(await gif()) as Uint8Array<ArrayBuffer>]));
    expect(movingSeconds(first)).toBeCloseTo(0.3, 5);
    expect([0, 0.05, 0.1, 0.25, 0.3, 0.45].map((t) => at(t))).toEqual([0, 0, 1, 2, 0, 1]);
    expect(at(9, false)).toBe(2);
    expect(at(-1, false)).toBe(0);
    closeFrames(first);
    expect(at(0.15)).toBe('still');
  });
});
