/**
 * VTT 棋子產生器 2026-12-06：把一段出框藏到外框後面（token-workshop b922955 的 Hide a side；規格 F99、D55 修訂）。
 * - 數學：方向、弧的寬、深、淡進來的範圍；把手的拖曳（寬夾在 20～300°）；讀檔的整理；
 * - 自動邊距、畫布貼合、出框的範圍不算藏起來的點；
 * - 繪製（node-canvas）：那一段出框淡掉、其他不變、沒有打開時和以前逐位元組相同；
 * - 本站嵌進 PNG 的 JSON 只在打開時多 `token.hide`；讀 token-workshop 的 Hide a side（原作做的樣本 tw-b922955-hide.webp）。
 */
import { describe, expect, it } from 'vitest';
import { makeCanvas } from '../../src/core/image';
import { embedJson, readEmbedded, twHide } from '../../src/tools/token-maker/embed';
import {
  bandFraction,
  DEFAULT_HIDE,
  dragHandle,
  type HideSide,
  hideStart,
  normalizeHide,
  sideOf,
  visibleAt,
  wrapAngle,
} from '../../src/tools/token-maker/hide';
import { maskBoundary } from '../../src/tools/token-maker/mask';
import {
  autoPad,
  DEFAULT_LOOK,
  defaultAdjust,
  hiddenTest,
  type Look,
  normalizeLook,
  normalizeState,
  popBounds,
} from '../../src/tools/token-maker/model';
import { renderToken } from '../../src/tools/token-maker/render';
import { nodeCanvas } from '../helpers/nodeCanvas';

const canvasLib = await nodeCanvas();

interface Fs {
  readFile(p: string): Promise<Uint8Array>;
}
const fsName = 'node:fs/promises';
const fs = (await import(/* @vite-ignore */ fsName)) as Fs;
const fixture = async (name: string) =>
  new Uint8Array(await fs.readFile(new URL(`../fixtures/${name}`, import.meta.url).pathname));

const look = (p: Partial<Look> = {}): Look => normalizeLook({ ...DEFAULT_LOOK, ...p });
const bottom: HideSide = { angle: 90, width: 120, depth: 0 };

describe('把一段出框藏到外框後面：數學', () => {
  it('下：外框外面的下方藏起來，上方與右邊照樣（同原作的測試）', () => {
    const band = 0.11;
    expect(visibleAt(bottom, band, 0, 1.05)).toBe(0);
    expect(visibleAt(bottom, band, 0, -1.05)).toBe(1);
    expect(visibleAt(bottom, band, 1.05, 0)).toBe(1);
    const left = { ...bottom, angle: 180 };
    expect(visibleAt(left, band, -1.05, 0)).toBe(0);
    expect(visibleAt(left, band, 0, 1.05)).toBe(1);
  });

  it('從外框寬的內緣開始藏（深 0）；深越大越晚開始；往內 0.016 R 慢慢淡進來', () => {
    const band = 0.11;
    expect(hideStart(bottom, band)).toBeCloseTo(0.89, 10);
    expect(hideStart({ ...bottom, depth: 100 }, band)).toBeCloseTo(1, 10);
    expect(hideStart({ ...bottom, depth: 50 }, band)).toBeCloseTo(0.945, 10);
    /* 開口裡（r0 − 0.016 以內）完全不動 */
    expect(visibleAt(bottom, band, 0, 0.87)).toBe(1);
    expect(visibleAt(bottom, band, 0, 0.5)).toBe(1);
    /* r0 之後完全藏起來；中間是平滑的過渡 */
    expect(visibleAt(bottom, band, 0, 0.891)).toBe(0);
    const mid = visibleAt(bottom, band, 0, 0.89 - 0.008);
    expect(mid).toBeGreaterThan(0.2);
    expect(mid).toBeLessThan(0.8);
  });

  it('弧的兩端 0.06 R（弧長）慢慢淡進來；弧外面照樣', () => {
    const band = 0.11;
    const at = (deg: number, r = 1.2) => {
      const a = (deg * Math.PI) / 180;
      return visibleAt(bottom, band, Math.cos(a) * r, Math.sin(a) * r);
    };
    /* 弧是 30°～150° */
    expect(at(90)).toBe(0);
    expect(at(40)).toBe(0);
    expect(at(25)).toBe(1);
    expect(at(155)).toBe(1);
    /* 端點附近（0.06 R ÷ 1.2 R ≈ 2.9° 的範圍）：在 0 與 1 之間 */
    const edge = at(31);
    expect(edge).toBeGreaterThan(0);
    expect(edge).toBeLessThan(1);
  });

  it('角度換算到 (−180, 180]；四個方向；自訂角度', () => {
    expect(wrapAngle(270)).toBe(-90);
    expect(wrapAngle(-180)).toBe(180);
    expect(wrapAngle(540)).toBe(180);
    expect(sideOf(bottom)).toBe('bottom');
    expect(sideOf({ ...bottom, angle: -90 })).toBe('top');
    expect(sideOf({ ...bottom, angle: 180 })).toBe('left');
    expect(sideOf({ ...bottom, angle: 0.5 })).toBe('right');
    expect(sideOf({ ...bottom, angle: 45 })).toBeNull();
  });

  it('拖把手：另一端不動，寬夾在 20～300°（取整數）', () => {
    /* 下、120°：兩端是 30° 與 150° */
    let h = dragHandle(bottom, 'end', 180);
    expect(h.width).toBe(150);
    expect(h.angle).toBeCloseTo(105, 6);
    h = dragHandle(bottom, 'start', 60);
    expect(h.width).toBe(90);
    expect(h.angle).toBeCloseTo(105, 6);
    /* 拖過頭：最小 20°（另一端不動） */
    h = dragHandle(bottom, 'end', 35);
    expect(h.width).toBe(20);
    expect(h.angle).toBeCloseTo(40, 6);
    /* 最大 300° */
    h = dragHandle(bottom, 'end', 20);
    expect(h.width).toBe(300);
  });

  it('讀檔的整理：不是物件或少了方向、寬時沒有；夾在範圍裡', () => {
    expect(normalizeHide(null)).toBeNull();
    expect(normalizeHide({ angle: 90 })).toBeNull();
    expect(normalizeHide({ angle: 'x', width: 120 })).toBeNull();
    expect(normalizeHide({ angle: 450, width: 999, depth: -3 })).toEqual({
      angle: 90,
      width: 300,
      depth: 0,
    });
    expect(normalizeHide({ angle: -90, width: 5 })).toEqual({ angle: -90, width: 20, depth: 0 });
    expect(bandFraction({ frame: 'plain', width: 11, customInner: 78 })).toBeCloseTo(0.11, 10);
    expect(bandFraction({ frame: 'custom', width: 11, customInner: 78 })).toBeCloseTo(0.22, 10);
  });

  it('棋子的存檔：打開時留著、關著時沒有這個欄位（和以前相同）', () => {
    const st = normalizeState({
      tokens: [
        { id: 'a', hide: { angle: 90, width: 120, depth: 0 } },
        { id: 'b' },
        { id: 'c', hide: { angle: 'bad' } },
      ],
    });
    expect(st.tokens[0].hide).toEqual({ angle: 90, width: 120, depth: 0 });
    expect('hide' in st.tokens[1]).toBe(false);
    expect('hide' in st.tokens[2]).toBe(false);
    expect(JSON.stringify(st.tokens[1])).not.toContain('hide');
  });
});

describe('自動邊距與出框的範圍不算藏起來的點', () => {
  /* 圖片 200 × 200、縮放 1（短邊＝外框直徑）：圖片的 px 是 R 的 0.01 倍；出框是正中間的直條，上下都伸出外框 0.5 R */
  const size = { width: 200, height: 200 };
  const view = { x: 0, y: 0, zoom: 1, rotate: 0, flip: false };
  const bar = { width: 200, height: 200, data: new Uint8Array(200 * 200) };
  for (let y = 0; y < 200; y++) for (let x = 90; x < 110; x++) bar.data[y * 200 + x] = 255;
  /* 縮放 1.5：上下伸出外框 */
  const zoomed = { ...view, zoom: 1.5 };
  const b = maskBoundary(bar, null, size, 16);

  it('下面藏起來：範圍只到上面', () => {
    const all = popBounds(b, size, zoomed);
    const hidden = hiddenTest({ hide: bottom }, look());
    const part = popBounds(b, size, zoomed, 1, hidden);
    expect(all?.y1).toBeGreaterThan(1.4);
    expect(part?.y0).toBeCloseTo(all?.y0 ?? 0, 10);
    /* 下面只剩 r0（0.89）以內 */
    expect(part?.y1).toBeLessThan(0.92);
    /* 沒有打開：和以前相同 */
    expect(popBounds(b, size, zoomed, 1, hiddenTest({}, look()))).toEqual(all);
  });

  it('畫布貼合與以前的算法都不算藏起來的點；全部藏起來時外框不縮', () => {
    const hidden = hiddenTest({ hide: bottom }, look());
    const l = look();
    for (const tightFit of [true, false]) {
      const padAll = autoPad(b, size, zoomed, { ...l, tightFit });
      const padHide = autoPad(b, size, zoomed, { ...l, tightFit }, 1, hidden);
      /* 上面還伸出去：邊距還是要留，但不會比全部都算的大 */
      expect(padHide).toBeGreaterThan(0);
      expect(padHide).toBeLessThanOrEqual(padAll + 1e-12);
      /* 沒有打開：和以前逐位元組相同 */
      expect(autoPad(b, size, zoomed, { ...l, tightFit }, 1, null)).toBe(padAll);
    }
    /* 300° 的弧：上面 60° 還露著，上面伸出去的出框照樣要留邊距 */
    const wide = hiddenTest({ hide: { angle: 90, width: 300, depth: 0 } }, l);
    expect(autoPad(b, size, zoomed, { ...l, tightFit: true }, 1, wide)).toBeGreaterThan(0);
    /* 只有上面（往上藏）：直條上下都藏到 → 上下都不算，外框不縮 */
    const both: typeof hidden = (X, Y) =>
      hiddenTest({ hide: { ...bottom, angle: -90 } }, l)?.(X, Y) || !!hidden?.(X, Y);
    expect(autoPad(b, size, zoomed, { ...l, tightFit: true }, 1, both)).toBe(0);
  });

  it('token-workshop 的樣本（Hide a side 下）：自動邊距和原作存檔前的邊距（0.197）差不到 0.002', async () => {
    const e = readEmbedded(await fixture('tw-b922955-hide.webp'), look());
    expect(e?.token.hide).toEqual({ angle: 90, width: 120, depth: 0 });
    if (e?.mask?.kind !== 'pixels') throw new Error('沒有讀到遮罩');
    const m = {
      width: e.mask.width,
      height: e.mask.height,
      data: e.mask.data as Uint8Array<ArrayBuffer>,
    };
    const size = { width: 800, height: 1000 };
    const bnd = maskBoundary(m, null, size, 16);
    const hidden = hiddenTest({ hide: e.token.hide }, e.look);
    const withHide = autoPad(bnd, size, e.token.view, e.look, 1, hidden);
    const without = autoPad(bnd, size, e.token.view, e.look, 1, null);
    expect(e.look.tightFit).toBe(true);
    expect(Math.abs(withHide - 0.19696969696969696)).toBeLessThan(0.002);
    /* 這個樣本的出框只有頭（原作 Auto 的第一個建議），最遠的是上面：藏起來的下面不影響邊距 */
    expect(without).toBe(withHide);
  });
});

describe('嵌進 PNG 的設定與 token-workshop 的檔案', () => {
  const base = {
    look: look(),
    token: {
      name: 'a',
      badge: '',
      view: { x: 0, y: 0, zoom: 1, rotate: 0, flip: false },
      popOn: true,
      adjust: defaultAdjust(),
    },
    image: { name: 'a.png', type: 'image/png', bytes: new Uint8Array([1, 2, 3]) },
    mask: null,
  };

  it('沒有打開時 JSON 沒有 hide（和以前逐位元組相同）；打開時寫在 token 的最後', () => {
    const plain = embedJson(base);
    expect(plain).not.toContain('"hide"');
    /* 以前的寫法（token 原樣） */
    expect(plain).toContain(JSON.stringify(base.token));
    const withHide = embedJson({ ...base, token: { ...base.token, halo: 40, hide: bottom } });
    expect(withHide).toContain(JSON.stringify({ ...base.token, halo: 40, hide: bottom }));
  });

  it('TW 的 Hide a side：開著才算；深 0～1 換成 %；沒有的欄位用原作的預設', () => {
    expect(twHide({ hideOn: false, hideA: 0 })).toBeNull();
    expect(twHide({})).toBeNull();
    expect(twHide({ hideOn: true, hideA: 180, hideW: 200, hideD: 0.25 })).toEqual({
      angle: 180,
      width: 200,
      depth: 25,
    });
    expect(twHide({ hideOn: true })).toEqual(DEFAULT_HIDE);
  });

  it('原作做的其他樣本沒有 Hide a side', async () => {
    for (const f of ['tw-b922955-crop.webp', 'tw-b922955-tiny.png', 'tw-b922955-jpeg.png'])
      expect(readEmbedded(await fixture(f), look())?.token.hide).toBeUndefined();
  });
});

describe.runIf(!!canvasLib)('繪製：那一段出框淡掉（node-canvas）', () => {
  type Ctx = CanvasRenderingContext2D;
  const N = 256;
  /* 整張紅色的圖、整張出框：出框蓋滿外框外面 */
  const solid = () => {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d') as Ctx;
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(0, 0, 64, 64);
    return c;
  };
  const white = () => {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d') as Ctx;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 64, 64);
    return c;
  };
  const draw = (hide?: HideSide) => {
    const c = makeCanvas(N, N);
    const ctx = c.getContext('2d') as Ctx;
    const image = solid();
    renderToken(
      ctx,
      {
        N,
        pad: 0.1,
        look: look({ bg: 'none' }),
        token: {
          id: 't',
          view: { x: 0, y: 0, zoom: 1.6, rotate: 0, flip: false },
          popOn: true,
          adjust: defaultAdjust(),
          ...(hide ? { hide } : {}),
        },
        cacheFrame: false,
      },
      { image, size: { width: 64, height: 64 }, popMask: white(), texture: null },
    );
    return ctx.getImageData(0, 0, N, N).data;
  };

  it('下面的出框（外框外面、外框上）藏起來，上面照樣；沒有打開時一樣', () => {
    const off = draw();
    const on = draw(bottom);
    const px = (d: Uint8ClampedArray, x: number, y: number) =>
      Array.from(d.slice((y * N + x) * 4, (y * N + x) * 4 + 4));
    /* R＝256 × 0.4＝102.4；中心 128。下面、外框外面（y＝128＋110）：原本是紅色的出框，現在透明 */
    expect(px(off, 128, 240)).toEqual([255, 0, 0, 255]);
    expect(px(on, 128, 240)[3]).toBe(0);
    /* 下面、外框上（r≈0.95 R）：原本是出框（紅），現在是外框（不是紅） */
    expect(px(off, 128, 128 + 97)).toEqual([255, 0, 0, 255]);
    expect(px(on, 128, 128 + 97)).not.toEqual([255, 0, 0, 255]);
    /* 上面：一樣 */
    expect(px(on, 128, 16)).toEqual(px(off, 128, 16));
    expect(px(on, 128, 128 - 97)).toEqual(px(off, 128, 128 - 97));
    /* 開口裡：一樣 */
    expect(px(on, 128, 128 + 60)).toEqual(px(off, 128, 128 + 60));
    /* 沒有打開：兩次畫出來逐位元組相同 */
    const again = draw();
    let diff = 0;
    for (let i = 0; i < off.length; i++) if (off[i] !== again[i]) diff++;
    expect(diff).toBe(0);
  });
});
