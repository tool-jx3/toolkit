/**
 * 大圖分割器的編碼與切割（encodeTile.ts、run.ts、source.ts 的切塊、room.ts），在 Node 跑（PNG／APNG 不需要畫布）：
 * - 每一塊解碼後拼回去和原圖逐像素相同（含半透明、補邊是完全透明）；≤ 256 色用調色盤（仍然無損）；
 * - 動圖：每一塊的格數、每格的延遲（1/30 秒這類）、播放次數照原檔；動態 WebP 的格數與毫秒數；
 * - 依大小多切：每一塊都小於上限（含邊緣不整除的塊），塊數比依尺寸的多；切不了時的錯誤；取消；
 * - 房間 ZIP：讀回來每塊的位置、大小、圖片對得上，自我檢查沒有問題。
 */
import { describe, expect, it } from 'vitest';
import { checkRoomZip, listRoomImageRefs, readRoomZip } from '@/ccfolia';
import { decodeApng, parseWebpInfo } from '@/core/decode';
import { ApngEncoder } from '@/core/encode';
import {
  apngTimebase,
  countColorsUpTo,
  encodeTile,
  type Rgba,
  readApngFractions,
  setApngFractions,
  type TileJob,
} from '@/tools/image-split/encodeTile';
import { gridTiles, initialGrid, originCells, placeTiles } from '@/tools/image-split/grid';
import { mainThreadPool } from '@/tools/image-split/pool';
import { buildSplitRoomZip } from '@/tools/image-split/room';
import { runSplit, SplitError } from '@/tools/image-split/run';
import { cropFrame } from '@/tools/image-split/source';

/** 決定性的亂數（xorshift） */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 0x100000000;
  };
}

/** 雜訊圖（每個像素不同，含半透明） */
function noise(w: number, h: number, seed = 1, alpha = true): Rgba {
  const r = rng(seed);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < out.length; i++) out[i] = Math.floor(r() * 256);
  if (!alpha) for (let i = 3; i < out.length; i += 4) out[i] = 255;
  return out;
}

/** 平滑的漸層（壓得很小） */
function gradient(w: number, h: number, shift = 0): Rgba {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      out[o] = (x + shift) & 255;
      out[o + 1] = y & 255;
      out[o + 2] = ((x + y) >> 1) & 255;
      out[o + 3] = 255;
    }
  return out;
}

/** 把每一塊貼回一張圖（補邊後的大小） */
function assemble(
  tiles: readonly { x: number; y: number; w: number; h: number; rgba: Uint8Array }[],
  W: number,
  H: number,
): Uint8Array {
  const out = new Uint8Array(W * H * 4);
  for (const t of tiles)
    for (let y = 0; y < t.h; y++)
      out.set(t.rgba.subarray(y * t.w * 4, (y + 1) * t.w * 4), ((t.y + y) * W + t.x) * 4);
  return out;
}

/** 從補邊後的圖取出原圖的範圍 */
function cropTo(rgba: Uint8Array, W: number, w: number, h: number): Uint8Array {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) out.set(rgba.subarray(y * W * 4, (y * W + w) * 4), y * w * 4);
  return out;
}

/** 假的單張 WebP：RIFF＋WEBP＋一個 VP8L chunk（封裝只看 chunk，不解碼） */
function riffChunkForTest(w: number, h: number): Uint8Array {
  const payload = new Uint8Array([0x2f, w & 255, h & 255, 0, 0]);
  const body = new Uint8Array(4 + 8 + payload.length + (payload.length & 1));
  body.set([0x57, 0x45, 0x42, 0x50], 0);
  body.set([0x56, 0x50, 0x38, 0x4c], 4);
  new DataView(body.buffer).setUint32(8, payload.length, true);
  body.set(payload, 12);
  const out = new Uint8Array(8 + body.length);
  out.set([0x52, 0x49, 0x46, 0x46], 0);
  new DataView(out.buffer).setUint32(4, body.length, true);
  out.set(body, 8);
  return out;
}

const pngJob = (frames: Rgba[], w: number, h: number, o: Partial<TileJob> = {}): TileJob => ({
  width: w,
  height: h,
  frames,
  delays: frames.map(() => 100),
  loops: 0,
  format: frames.length > 1 ? 'apng' : 'png',
  quality: 1,
  background: [255, 255, 255],
  limit: Number.POSITIVE_INFINITY,
  ...o,
});

describe('編一塊', () => {
  it('PNG：解碼後逐像素相同（含半透明）；≤ 256 色用調色盤', async () => {
    const rgba = noise(37, 23, 7);
    const r = await encodeTile(pngJob([rgba], 37, 23));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const d = decodeApng(r.bytes);
    expect(Buffer.from(d.frames[0].rgba).equals(Buffer.from(rgba))).toBe(true);
    /* 4 色 → 調色盤 PNG（IHDR 的 color type 3） */
    const few = new Uint8ClampedArray(40 * 40 * 4);
    for (let i = 0; i < 1600; i++)
      few.set(
        [
          [255, 0, 0, 255],
          [0, 0, 0, 0],
          [0, 9, 0, 128],
          [1, 2, 3, 4],
        ][i % 4],
        i * 4,
      );
    expect(countColorsUpTo([few], 257)).toBe(4);
    const p = await encodeTile(pngJob([few], 40, 40));
    if (!p.ok) throw new Error('should fit');
    expect(p.bytes[25]).toBe(3);
    expect(Buffer.from(decodeApng(p.bytes).frames[0].rgba).equals(Buffer.from(few))).toBe(true);
  });

  it('超過上限：不成功，大小估計不小於上限', async () => {
    const rgba = noise(200, 200, 3);
    const r = await encodeTile(pngJob([rgba], 200, 200, { limit: 50_000 }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.size).toBeGreaterThanOrEqual(50_000);
    /* 剛好的上限：小於才算 */
    const ok = await encodeTile(pngJob([rgba], 200, 200));
    if (!ok.ok) throw new Error('no limit');
    const exact = await encodeTile(pngJob([rgba], 200, 200, { limit: ok.bytes.length }));
    expect(exact.ok).toBe(false);
    const plus1 = await encodeTile(pngJob([rgba], 200, 200, { limit: ok.bytes.length + 1 }));
    expect(plus1.ok).toBe(true);
  });

  it('APNG：格數、延遲、播放次數照原檔', async () => {
    const frames = [
      gradient(30, 20, 0),
      gradient(30, 20, 0),
      noise(30, 20, 5),
      gradient(30, 20, 9),
    ];
    const delays = [1000 / 30, 1000 / 30, 0, 250];
    const r = await encodeTile(pngJob(frames, 30, 20, { delays, loops: 3 }));
    if (!r.ok) throw new Error('should fit');
    const d = decodeApng(r.bytes, { minDelayMs: 0, defaultDelayMs: 0 });
    expect(d.format).toBe('apng');
    expect(d.loops).toBe(3);
    expect(d.frames).toHaveLength(4);
    d.frames.forEach((f, i) => {
      expect(f.delayMs).toBeCloseTo(delays[i], 9);
      expect(Buffer.from(f.rgba).equals(Buffer.from(frames[i]))).toBe(true);
    });
  });

  it('APNG 的時間單位', () => {
    expect(apngTimebase([100, 200])).toEqual({ fps: 10, ticks: [1, 2], exact: true });
    expect(apngTimebase([1000 / 30, 2000 / 30])).toEqual({ fps: 30, ticks: [1, 2], exact: true });
    expect(apngTimebase([0, 40])).toEqual({ fps: 25, ticks: [0, 1], exact: true });
    expect(apngTimebase([1000 / 7919])).toEqual({ fps: 1000, ticks: [0], exact: false });
    expect(apngTimebase([1000 / 997, 1000 / 991]).exact).toBe(false);
  });

  it('APNG：沒有共同的時間單位時，每格照原檔的分子分母寫回（驗證後修正）', async () => {
    const frames = [gradient(30, 20, 0), gradient(30, 20, 7), gradient(30, 20, 14)];
    const fractions = [
      { num: 1, den: 997 },
      { num: 3, den: 991 },
      { num: 7, den: 0 },
    ];
    /* 原圖的延遲（毫秒）：den 0 照 APNG 規範當成 100 */
    const delays = [1000 / 997, 3000 / 991, 70];
    const r = await encodeTile(pngJob(frames, 30, 20, { delays, fractions }));
    if (!r.ok) throw new Error('should fit');
    expect(readApngFractions(r.bytes)).toEqual(fractions);
    const d = decodeApng(r.bytes, { minDelayMs: 0, defaultDelayMs: 0 });
    expect(d.frames.map((f) => f.delayMs)).toEqual(delays);
    d.frames.forEach((f, i) => {
      expect(Buffer.from(f.rgba).equals(Buffer.from(frames[i]))).toBe(true);
    });
    /* 沒有給原檔的分數（例如原圖不是 APNG）：照舊千分之一秒四捨五入 */
    const rounded = await encodeTile(pngJob(frames, 30, 20, { delays }));
    if (!rounded.ok) throw new Error('should fit');
    expect(readApngFractions(rounded.bytes)).toEqual([
      { num: 1, den: 1000 },
      { num: 3, den: 1000 },
      { num: 70, den: 1000 },
    ]);
    /* 有共同的單位時照舊（不用原檔的分數） */
    const common = await encodeTile(
      pngJob(frames, 30, 20, {
        delays: [1000 / 30, 2000 / 30, 100],
        fractions: [
          { num: 2, den: 60 },
          { num: 4, den: 60 },
          { num: 6, den: 60 },
        ],
      }),
    );
    if (!common.ok) throw new Error('should fit');
    expect(readApngFractions(common.bytes)).toEqual([
      { num: 1, den: 30 },
      { num: 2, den: 30 },
      { num: 3, den: 30 },
    ]);
  });

  it('APNG 的分數：讀原檔、寫回（只改延遲，CRC 正確，格數不同時原樣）', async () => {
    const enc = new ApngEncoder({ width: 4, height: 4, fps: 1000, mergeIdentical: false });
    await enc.addFrame(gradient(4, 4, 0), 10);
    await enc.addFrame(gradient(4, 4, 3), 20);
    const png = (await enc.finish()).bytes;
    expect(readApngFractions(png)).toEqual([
      { num: 10, den: 1000 },
      { num: 20, den: 1000 },
    ]);
    const set = setApngFractions(png, [
      { num: 5, den: 7 },
      { num: 65535, den: 65535 },
    ]);
    expect(set.length).toBe(png.length);
    expect(readApngFractions(set)).toEqual([
      { num: 5, den: 7 },
      { num: 65535, den: 65535 },
    ]);
    /* decodeApng 會驗 CRC 以外的結構；改過的檔照樣解得開、畫面不變 */
    const d = decodeApng(set, { minDelayMs: 0 });
    expect(d.frames.map((f) => f.delayMs)).toEqual([5000 / 7, 1000]);
    expect(Buffer.from(d.frames[1].rgba).equals(Buffer.from(gradient(4, 4, 3)))).toBe(true);
    expect(setApngFractions(png, [{ num: 1, den: 1 }])).toBe(png);
  });

  it('動態 WebP：每一格都留下（沒變的格存 1 × 1），毫秒數與播放次數照原檔', async () => {
    const seen: { w: number; h: number }[] = [];
    /* 假的單張 WebP（只有 VP8L chunk；封裝只看 chunk） */
    const webp = async (_rgba: Rgba, w: number, h: number) => {
      seen.push({ w, h });
      return riffChunkForTest(w, h);
    };
    const a = gradient(20, 10);
    const b = new Uint8ClampedArray(a);
    b.set([1, 2, 3, 255], (5 * 20 + 7) * 4);
    const r = await encodeTile(
      { ...pngJob([a, a, b], 20, 10, { delays: [40, 0, 120], loops: 2 }), format: 'webp-anim' },
      { webp },
    );
    if (!r.ok) throw new Error('should fit');
    const info = parseWebpInfo(r.bytes);
    expect(info.animated).toBe(true);
    expect(info.loops).toBe(2);
    expect(info.frames.map((f) => f.durationMs)).toEqual([40, 0, 120]);
    expect(info.frames.map((f) => [f.x, f.y, f.w, f.h])).toEqual([
      [0, 0, 20, 10],
      [0, 0, 1, 1],
      [6, 4, 2, 2],
    ]);
    expect(seen).toEqual([
      { w: 20, h: 10 },
      { w: 1, h: 1 },
      { w: 2, h: 2 },
    ]);
  });
});

describe('切出一塊', () => {
  it('超出圖的地方是完全透明', () => {
    const rgba = noise(10, 10, 2, false);
    const t = cropFrame(rgba, 10, 10, { index: 0, row: 0, col: 0, x: 8, y: 7, w: 4, h: 4 });
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const o = (y * 4 + x) * 4;
        const inside = 8 + x < 10 && 7 + y < 10;
        const px = Array.from(t.subarray(o, o + 4));
        if (inside)
          expect(px).toEqual(
            Array.from(rgba.subarray(((7 + y) * 10 + 8 + x) * 4, ((7 + y) * 10 + 9 + x) * 4)),
          );
        else expect(px).toEqual([0, 0, 0, 0]);
      }
  });
});

describe('切割（依大小多切）', () => {
  it('雜訊圖：每塊都小於上限、拼回去逐像素相同', async () => {
    const W = 301;
    const H = 157;
    const rgba = noise(W, H, 11);
    const progress: number[] = [];
    const res = await runSplit({
      src: { width: W, height: H, frames: [rgba], delays: [0], loops: 0 },
      grid: { width: W, height: H, unit: 24, pad: true, maxWidth: 1280, maxHeight: 720 },
      format: { format: 'png', quality: 1 },
      background: [255, 255, 255],
      limit: 40_000,
      pool: mainThreadPool(2),
      onProgress: (p) => progress.push(p.pass),
    });
    expect(res.passes).toBeGreaterThan(1);
    expect(res.tiles.length).toBeGreaterThan(1);
    const total = { w: res.grid.x.total, h: res.grid.y.total };
    expect(total).toEqual({ w: 312, h: 168 });
    const decoded = res.tiles.map((t) => {
      expect(t.bytes.length).toBeLessThan(40_000);
      expect(t.w % 24).toBe(0);
      expect(t.h % 24).toBe(0);
      return { ...t, rgba: new Uint8Array(decodeApng(t.bytes).frames[0].rgba.buffer) };
    });
    const whole = assemble(decoded, total.w, total.h);
    expect(Buffer.from(cropTo(whole, total.w, W, H)).equals(Buffer.from(rgba))).toBe(true);
    /* 補邊的地方完全透明 */
    for (let y = 0; y < total.h; y++)
      for (let x = 0; x < total.w; x++)
        if (x >= W || y >= H)
          expect(whole[(y * total.w + x) * 4 + 3] | whole[(y * total.w + x) * 4]).toBe(0);
    expect(Math.max(...progress)).toBe(res.passes);
  });

  it('不需要多切時一輪就好；動圖每一塊同樣格數', async () => {
    const frames = [gradient(100, 60, 0), gradient(100, 60, 30), gradient(100, 60, 60)];
    const res = await runSplit({
      src: { width: 100, height: 60, frames, delays: [50, 50, 100], loops: 0 },
      grid: { width: 100, height: 60, unit: 10, pad: false, maxWidth: 40, maxHeight: 40 },
      format: { format: 'apng', quality: 1 },
      background: [0, 0, 0],
      limit: 1_000_000,
      pool: mainThreadPool(1),
    });
    expect(res.passes).toBe(1);
    expect(res.tiles.map((t) => [t.x, t.y, t.w, t.h])).toEqual([
      [0, 0, 40, 30],
      [40, 0, 40, 30],
      [80, 0, 20, 30],
      [0, 30, 40, 30],
      [40, 30, 40, 30],
      [80, 30, 20, 30],
    ]);
    for (const t of res.tiles) {
      const d = decodeApng(t.bytes, { minDelayMs: 0 });
      expect(d.frames.map((f) => f.delayMs)).toEqual([50, 50, 100]);
      d.frames.forEach((f, i) => {
        expect(Buffer.from(f.rgba).equals(Buffer.from(cropFrame(frames[i], 100, 60, t)))).toBe(
          true,
        );
      });
    }
  });

  it('切到上限還不行：SplitError', async () => {
    const rgba = noise(96, 96, 4);
    await expect(
      runSplit({
        src: { width: 96, height: 96, frames: [rgba], delays: [0], loops: 0 },
        grid: { width: 96, height: 96, unit: 24, pad: true, maxWidth: 1280, maxHeight: 720 },
        format: { format: 'png', quality: 1 },
        background: [0, 0, 0],
        limit: 1_000,
        pool: mainThreadPool(1),
        maxTiles: 400,
      }),
    ).rejects.toMatchObject({ name: 'SplitError', code: 'impossible' });
    /* 塊數的上限先到：too-many */
    await expect(
      runSplit({
        src: { width: 96, height: 96, frames: [rgba], delays: [0], loops: 0 },
        grid: { width: 96, height: 96, unit: 24, pad: true, maxWidth: 1280, maxHeight: 720 },
        format: { format: 'png', quality: 1 },
        background: [0, 0, 0],
        limit: 1_000,
        pool: mainThreadPool(1),
        maxTiles: 6,
      }),
    ).rejects.toMatchObject({ name: 'SplitError', code: 'too-many' });
    expect(new SplitError('passes')).toBeInstanceOf(SplitError);
  });

  it('APNG 原圖的分數一路傳到每一塊', async () => {
    const frames = [gradient(60, 30, 0), gradient(60, 30, 5)];
    const fractions = [
      { num: 1, den: 997 },
      { num: 2, den: 991 },
    ];
    const res = await runSplit({
      src: { width: 60, height: 30, frames, delays: [1000 / 997, 2000 / 991], loops: 0, fractions },
      grid: { width: 60, height: 30, unit: 1, pad: false, maxWidth: 30, maxHeight: 30 },
      format: { format: 'apng', quality: 1 },
      background: [0, 0, 0],
      limit: 1_000_000,
      pool: mainThreadPool(1),
    });
    expect(res.tiles).toHaveLength(2);
    for (const t of res.tiles) expect(readApngFractions(t.bytes)).toEqual(fractions);
  });

  it('取消', async () => {
    const ac = new AbortController();
    const p = runSplit({
      src: { width: 400, height: 400, frames: [noise(400, 400)], delays: [0], loops: 0 },
      grid: { width: 400, height: 400, unit: 1, pad: false, maxWidth: 50, maxHeight: 50 },
      format: { format: 'png', quality: 1 },
      background: [0, 0, 0],
      limit: 1_000_000,
      pool: mainThreadPool(1),
      signal: ac.signal,
      onProgress: (pr) => {
        if (pr.done === 3) ac.abort();
      },
    });
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('房間 ZIP', () => {
  it('讀回來每塊的位置、大小、圖片對得上；只追加', async () => {
    const W = 100;
    const H = 50;
    const grid = initialGrid({
      width: W,
      height: H,
      unit: 24,
      pad: true,
      maxWidth: 48,
      maxHeight: 48,
    });
    const tiles = gridTiles(grid, 24);
    const rgba = noise(W, H, 9);
    const bytes = await Promise.all(
      tiles.map(async (t) => {
        const r = await encodeTile(pngJob([cropFrame(rgba, W, H, t)], t.w, t.h));
        if (!r.ok) throw new Error('fit');
        return r.bytes;
      }),
    );
    const total = { w: grid.x.total / 24, h: grid.y.total / 24 };
    const origin = originCells(total, { mode: 'center', x: 0, y: 0 });
    const placed = placeTiles(tiles, 24, origin).map((t, i) => ({
      ...t,
      bytes: bytes[i],
      mime: 'image/png',
    }));
    let n = 0;
    for (const kind of ['scene', 'panels'] as const) {
      const built = await buildSplitRoomZip(
        { kind, name: '地圖', tiles: placed, origin, totalCells: total },
        { now: 1_700_000_000_000, newId: () => `id${++n}`, mtime: new Date(2026, 0, 1) },
      );
      expect((await checkRoomZip(built.bytes)).problems).toEqual([]);
      const zip = readRoomZip(built.bytes);
      const json = zip.json as {
        entities: Record<string, Record<string, Record<string, unknown>>>;
      };
      expect(json.entities.room).toEqual({});
      const refs = listRoomImageRefs(zip.json);
      expect(refs).toHaveLength(placed.length);
      const objects =
        kind === 'scene' ? Object.values(json.entities.scenes)[0].markers : json.entities.items;
      const list = Object.values(objects as Record<string, Record<string, unknown>>);
      expect(list).toHaveLength(placed.length);
      list.forEach((o, i) => {
        const t = placed[i];
        expect(o).toMatchObject({
          x: t.cx,
          y: t.cy,
          width: t.cw,
          height: t.ch,
          z: 0,
          locked: true,
          freezed: true,
        });
        const img = zip.images.find((im) => im.path === o.imageUrl);
        expect(img && Buffer.from(img.data).equals(Buffer.from(bytes[i]))).toBe(true);
      });
      if (kind === 'scene') {
        const scene = Object.values(json.entities.scenes)[0];
        expect(scene).toMatchObject({
          name: '地圖',
          order: 1_700_000_000,
          fieldWidth: 6,
          fieldHeight: 4,
        });
        expect(origin).toEqual({ x: -3, y: -2 });
      } else {
        expect(list.map((o) => o.memo)).toEqual([
          '地圖 01',
          '地圖 02',
          '地圖 03',
          '地圖 04',
          '地圖 05',
          '地圖 06',
        ]);
        expect(list.map((o) => o.order)).toEqual([0, 1, 2, 3, 4, 5].map((k) => 1_700_000_000 + k));
      }
    }
  });
});
