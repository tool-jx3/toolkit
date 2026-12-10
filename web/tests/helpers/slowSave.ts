import type { Page } from '@playwright/test';

/**
 * 讓背景的存圖變慢（「套用後馬上匯出」的 e2e，2026-12-09）。
 *
 * 裁切、加圖的對話框按下就關，存圖（canvas 轉成檔案、算資產庫的 id、存進 IndexedDB）、解碼、寫進內容在背景跑；
 * 平常只要幾十毫秒，測試很難剛好在這段時間按匯出。installSlowSave 在開頁前裝好，slowSave(page, ms) 打開之後：
 * - canvas 轉成檔案（`HTMLCanvasElement.toBlob`、`OffscreenCanvas.convertToBlob`）、雜湊（`crypto.subtle.digest`）
 *   各多等 ms 毫秒；
 * - 圖片元素設定 data URL 的 `src`（地圖編輯器放上地圖圖片）晚 ms 毫秒才設。
 * 改版前（輸出不等背景的工作）這段時間按匯出一定拿到套用前的內容；改版後匯出、存檔會等它。slowSave(page, 0) 關掉。
 */
export async function installSlowSave(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __slowSaveMs: number };
    w.__slowSaveMs = 0;
    const later = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    const digest = SubtleCrypto.prototype.digest;
    SubtleCrypto.prototype.digest = async function (
      this: SubtleCrypto,
      ...args: Parameters<SubtleCrypto['digest']>
    ) {
      const ms = w.__slowSaveMs;
      if (ms) await later(ms);
      return digest.apply(this, args);
    };

    const convert = OffscreenCanvas.prototype.convertToBlob;
    OffscreenCanvas.prototype.convertToBlob = async function (
      this: OffscreenCanvas,
      options?: ImageEncodeOptions,
    ) {
      const ms = w.__slowSaveMs;
      const blob = await convert.call(this, options);
      if (ms) await later(ms);
      return blob;
    };

    const toBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (
      this: HTMLCanvasElement,
      callback: BlobCallback,
      type?: string,
      quality?: number,
    ) {
      const ms = w.__slowSaveMs;
      toBlob.call(
        this,
        (b) => (ms ? setTimeout(() => callback(b), ms) : callback(b)),
        type,
        quality,
      );
    };

    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    if (src?.set && src.get) {
      const set = src.set;
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        ...src,
        set(this: HTMLImageElement, v: string) {
          const ms = w.__slowSaveMs;
          if (ms && typeof v === 'string' && v.startsWith('data:'))
            setTimeout(() => set.call(this, v), ms);
          else set.call(this, v);
        },
      });
    }
  });
}

/**
 * 讀檔、解碼也變慢（「沒有對話框的加圖」的 e2e，2026-12-10）：拖放、選檔、貼上之後的讀檔（`Blob.arrayBuffer`，
 * 拖放區的 filesInMemory、資產庫的 add）與解碼（`createImageBitmap`）各多等 ms 毫秒。installSlowSave 之後再裝；
 * slowRead(page, ms) 打開、0 關掉。
 */
export async function installSlowRead(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __slowReadMs: number };
    w.__slowReadMs = 0;
    const later = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
    const arrayBuffer = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = async function (this: Blob) {
      const ms = w.__slowReadMs;
      const r = await arrayBuffer.call(this);
      if (ms) await later(ms);
      return r;
    };
    const decode = window.createImageBitmap;
    window.createImageBitmap = async function (
      this: unknown,
      ...args: Parameters<typeof createImageBitmap>
    ) {
      const ms = w.__slowReadMs;
      const r = await (decode as (...a: unknown[]) => Promise<ImageBitmap>).apply(window, args);
      if (ms) await later(ms);
      return r;
    } as typeof createImageBitmap;
  });
}

/** 打開（ms > 0）或關掉（0）讀檔、解碼變慢 */
export async function slowRead(page: Page, ms: number): Promise<void> {
  await page.evaluate((v) => {
    (window as unknown as { __slowReadMs: number }).__slowReadMs = v;
  }, ms);
}

/** 打開（ms > 0）或關掉（0）存圖變慢 */
export async function slowSave(page: Page, ms: number): Promise<void> {
  await page.evaluate((v) => {
    (window as unknown as { __slowSaveMs: number }).__slowSaveMs = v;
  }, ms);
}
