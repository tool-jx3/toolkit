/**
 * VTT 棋子產生器 2026-12-01：讀 token-workshop b922955（2026-11-25 起）「Keep editable」存的棋子（規格 F96、3.8、D54～D56）。
 *
 * 測試資料 `tests/fixtures/tw-b922955-*` 是**原作的程式**在 Playwright 的 Chromium 裡做的
 * （`tests/parity/token-maker/tw-b922955-samples.mjs`：file:// 開原作、只放行 file://；讀一張自己畫的角色圖 → Auto 的第一個建議 →
 * 擺放 → 匯出，再用原作重新開啟）：
 * - crop.webp：WebP、縮放 180%、手動邊距 10%、平移；原圖 1600 × 2000（原作的工作圖 1280 × 1600），只嵌外框附近 1067 × 1067；
 * - tiny.png：PNG（裡面的圖是 WebP）、縮放 10%、圖片幾乎移出畫布，存檔的縮放 0.035（舊的下限 0.1 以下）；
 * - hide.webp：Hide a side（下）；
 * - jpeg.png：模擬存不了 WebP 的瀏覽器（toBlob 退回 PNG）：嵌入的圖是 JPEG，旋轉 20°、鏡像、縮放 220%、平移。
 * `tw-b922955-samples.json` 是原作那邊記下的值：存檔前的擺放與裁切範圍、cropSettings、畫布上幾個點對回原圖的位置（toImg）、
 * 原作 rle8Dec 解出來的遮罩的雜湊與計數、原作重新開啟後的擺放。
 */
import { describe, expect, it } from 'vitest';
import { readEmbedded } from '../../src/tools/token-maker/embed';
import {
  DEFAULT_LOOK,
  fitScaleView,
  geom,
  imageToToken,
  imageTransform,
  type Look,
  normalizeLook,
  normalizeState,
  normalizeView,
  tokenToImage,
  VIEW_ZOOM_MIN,
  zoomFloor,
  zoomViewAt,
} from '../../src/tools/token-maker/model';

/* 單元測試的 tsconfig 沒有 Node 的型別（同 token-maker-edges.test.ts） */
interface Fs {
  readFile(p: string): Promise<Uint8Array>;
}
const fsName = 'node:fs/promises';
const fs = (await import(/* @vite-ignore */ fsName)) as Fs;
const fixture = async (name: string) =>
  new Uint8Array(await fs.readFile(new URL(`../fixtures/${name}`, import.meta.url).pathname));

const look = (p: Partial<Look> = {}): Look => normalizeLook({ ...DEFAULT_LOOK, ...p });

interface Sample {
  file: string;
  before: {
    sw: number;
    sh: number;
    full: [number, number];
    pad: number;
    crop: { x: number; y: number; w: number; h: number };
    cropSettings: { ix: number; iy: number; zoom: number };
    toImg: { canvas: [number, number]; u: number; v: number }[];
  };
  parsed: {
    meta: {
      v: number;
      img: { type: string; crop: { x: number; y: number; w: number; h: number } };
      mask: { w: number; h: number };
      settings: Record<string, unknown>;
      history: string[];
    };
    imgBytes: number;
    mask: { fnv1a: number; nonzero: number; partial: number; length: number };
  };
  after: {
    full: [number, number];
    view: { ix: number; iy: number; zoom: number; rot: number; flip: number };
    hide: { hideOn: boolean };
  };
  errors: string[];
  blocked: string[];
}

const samples = async (): Promise<Record<'crop' | 'tiny' | 'hide' | 'jpeg', Sample>> =>
  JSON.parse(new TextDecoder().decode(await fixture('tw-b922955-samples.json')));

const fnv1a = (m: Uint8Array) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < m.length; i++) h = Math.imul(h ^ m[i], 0x01000193) >>> 0;
  return h;
};

describe('token-workshop b922955 的「Keep editable」（裁過的圖、WebP、新的擺放範圍）', () => {
  it('四個樣本都是原作做的：原作那邊沒有錯誤、沒有連到外部', async () => {
    const all = await samples();
    for (const s of Object.values(all)) {
      expect(s.errors).toEqual([]);
      expect(s.blocked).toEqual([]);
      expect(s.parsed.meta.v).toBe(3);
    }
    expect(all.crop.parsed.meta.img.type).toBe('image/webp');
    expect(all.tiny.parsed.meta.img.type).toBe('image/webp');
    expect(all.jpeg.parsed.meta.img.type).toBe('image/jpeg');
    /* 縮放很小的樣本：存檔的縮放在舊的下限 0.1 以下 */
    expect(all.tiny.before.cropSettings.zoom).toBeLessThan(0.1);
    /* 裁切真的發生了（不是整張原圖） */
    expect(all.crop.before.crop.w).toBeLessThan(all.crop.before.sw);
    expect(all.jpeg.before.crop.w).toBeLessThan(all.jpeg.before.sw);
  });

  for (const key of ['crop', 'tiny', 'hide', 'jpeg'] as const)
    it(`${key}：讀得進來；圖片、遮罩（原作 rle8Dec 的結果）、擺放都和原作相同`, async () => {
      const s = (await samples())[key];
      const e = readEmbedded(await fixture(s.file), look());
      expect(e?.source).toBe('token-workshop');
      if (!e) return;
      const meta = s.parsed.meta;
      expect(e.image.type).toBe(meta.img.type);
      expect(e.image.bytes.length).toBe(s.parsed.imgBytes);
      const head = Array.from(e.image.bytes.subarray(0, 12));
      if (meta.img.type === 'image/webp') {
        expect(String.fromCharCode(...head.slice(0, 4))).toBe('RIFF');
        expect(String.fromCharCode(...head.slice(8, 12))).toBe('WEBP');
      } else expect(head.slice(0, 3)).toEqual([0xff, 0xd8, 0xff]);
      /* 遮罩：裁過的範圍、32 階，逐值和原作解出來的一樣（雜湊） */
      expect(e.mask?.kind).toBe('pixels');
      if (e.mask?.kind !== 'pixels') return;
      expect([e.mask.width, e.mask.height]).toEqual([meta.mask.w, meta.mask.h]);
      expect(e.mask.data.length).toBe(s.parsed.mask.length);
      expect(fnv1a(e.mask.data)).toBe(s.parsed.mask.fnv1a);
      expect(e.mask.data.filter((v) => v > 0).length).toBe(s.parsed.mask.nonzero);
      expect(e.mask.data.filter((v) => v > 0 && v < 255).length).toBe(s.parsed.mask.partial);
      /* 擺放：和原作重新開啟後的值相同（縮放沒有被夾到 10%） */
      const a = s.after.view;
      expect(e.token.view.x).toBeCloseTo(a.ix, 12);
      expect(e.token.view.y).toBeCloseTo(a.iy, 12);
      expect(e.token.view.zoom).toBeCloseTo(a.zoom, 12);
      expect(e.token.view.rotate).toBeCloseTo((a.rot * 180) / Math.PI, 9);
      expect(e.token.view.flip).toBe(a.flip === -1);
      /* 編輯紀錄（history）不讀：本站沒有這個欄位 */
      expect(meta.history.length).toBeGreaterThan(0);
      expect(JSON.stringify(e)).not.toContain(meta.history[0]);
    });

  it('畫在棋子上的位置和原作存檔前一樣：原作的原圖上的點畫到棋子（1024 px）上，誤差在 0.5 px 以內', async () => {
    const all = await samples();
    for (const s of Object.values(all)) {
      const e = readEmbedded(await fixture(s.file), look());
      if (!e) throw new Error(`${s.file} 讀不出來`);
      const b = s.before;
      /* 原作存檔前：S＝1024、邊距 pad 的棋子，toImg 是原圖的工作圖（sw × sh）上的位置 */
      const g = geom(1024, b.pad);
      /* 本站：裁過的圖（原作重新開啟時的大小）照讀進來的擺放畫 */
      const size = { width: s.after.full[0], height: s.after.full[1] };
      const t = imageTransform(g, size, e.token.view);
      /*
       * 原作的原圖（工作圖）的 px → 裁過的圖的 px（裁切範圍在工作圖上；裁過的圖是原尺寸的那一塊，寬高各自四捨五入，
       * 所以兩個方向的倍率可能差一點點：tiny 的 561 ÷ 449 和 2000 ÷ 1600）
       */
      const kx = size.width / b.crop.w;
      const ky = size.height / b.crop.h;
      for (const p of b.toImg) {
        const q = imageToToken(t, size, (p.u - b.crop.x) * kx, (p.v - b.crop.y) * ky);
        expect(Math.abs(q.x - p.canvas[0])).toBeLessThan(0.5);
        expect(Math.abs(q.y - p.canvas[1])).toBeLessThan(0.5);
        /* 反方向：棋子上的點 → 裁過的圖 */
        const r = tokenToImage(t, size, p.canvas[0], p.canvas[1]);
        expect(Math.abs(r.u / kx + b.crop.x - p.u) * t.scale * kx).toBeLessThan(0.5);
        expect(Math.abs(r.v / ky + b.crop.y - p.v) * t.scale * ky).toBeLessThan(0.5);
      }
    }
  });

  it('Hide a side：讀的時候略過並註明（unsupported），其他樣本沒有', async () => {
    const all = await samples();
    expect(all.hide.after.hide.hideOn).toBe(true);
    const hide = readEmbedded(await fixture(all.hide.file), look());
    expect(hide?.unsupported).toEqual(['hide']);
    for (const k of ['crop', 'tiny', 'jpeg'] as const)
      expect(readEmbedded(await fixture(all[k].file), look())?.unsupported).toBeUndefined();
  });
});

describe('擺放的縮放：存檔的下限 0.5%，手動調整仍是 10%～800%', () => {
  it('normalizeView：0.005～8；10% 以上的值和以前相同', () => {
    expect(normalizeView({ zoom: 0.035 }).zoom).toBe(0.035);
    expect(normalizeView({ zoom: 0.001 }).zoom).toBe(VIEW_ZOOM_MIN);
    expect(normalizeView({ zoom: 0.1 }).zoom).toBe(0.1);
    expect(normalizeView({ zoom: 1.37 }).zoom).toBe(1.37);
    expect(normalizeView({ zoom: 9 }).zoom).toBe(8);
    expect(normalizeView({ x: 5.5, y: -5.9 })).toMatchObject({ x: 5.5, y: -5.9 });
    /* 自動儲存、專案檔讀回來也一樣 */
    const st = normalizeState({
      tokens: [{ id: 'a', view: { x: 1.16, y: 0, zoom: 0.035, rotate: 0, flip: false } }],
    });
    expect(st.tokens[0].view.zoom).toBe(0.035);
  });

  it('滾輪、按鍵、捏合：10% 以下時不會跳到 10%，可以從那裡放大；縮小不比讀進來的更小', () => {
    expect(zoomFloor(1)).toBe(0.1);
    expect(zoomFloor(0.1)).toBe(0.1);
    expect(zoomFloor(0.035)).toBe(0.035);
    expect(zoomFloor(0.001)).toBe(VIEW_ZOOM_MIN);
    const v = { x: 1.2, y: 0, zoom: 0.035, rotate: 0, flip: false };
    const bigger = zoomViewAt(v, 0.035 * 1.1, 0, 0);
    expect(bigger.zoom).toBeCloseTo(0.0385, 12);
    expect(bigger.x).toBeCloseTo(1.32, 12);
    expect(zoomViewAt(v, 0.02, 0, 0)).toEqual(v);
    /* 10% 以上的時候照舊夾在 10% */
    expect(zoomViewAt({ ...v, zoom: 0.2 }, 0.05, 0, 0).zoom).toBe(0.1);
  });

  it('縮小到剛好：10% 以下的縮放不會被拉回 10%', () => {
    const v = { x: 1.2, y: 0, zoom: 0.035, rotate: 0, flip: false };
    const r = fitScaleView(v, { x0: 1, x1: 1.6, y0: -0.2, y1: 0.2 }, 0);
    expect(r?.zoom).toBe(0.035);
    /* 10% 以上照舊 */
    const w = fitScaleView({ ...v, zoom: 1, x: 0 }, { x0: -1.5, x1: 1.5, y0: -1, y1: 1 }, 0);
    expect(w?.zoom).toBeCloseTo(1 / 1.5, 9);
  });
});
