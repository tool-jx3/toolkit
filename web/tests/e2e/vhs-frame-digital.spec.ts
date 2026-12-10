/**
 * 錄影帶畫面產生器 2026-12-09：數位攝影在 Worker 裡算（規格 F114、D55）的端對端測試。
 * 「參考」＝測試入口 __vhsFrame.frame()：用同一個狀態在主執行緒算（改版前的算法），PNG 的 data URL 在 Node 解開比較。
 * - 停在關鍵影格間隔的後段（CD-ROM（低畫質）＋擷取寬 720、3.4 秒）：主執行緒沒有長時間卡住、畫面左下角「處理中」，畫好的＝參考（@serial）；
 * - 連續改設定、跳時間、播放再暫停：最後畫上去的是最後一次的設定與時間（＝參考；@serial）；
 * - 匯出 PNG（預覽已經算好時用預覽的、還沒算好時匯出自己算）、APNG（Screen Loop＋數位攝影）：每一格＝參考（@serial）；
 * - 沒有 Worker 的瀏覽器：在主執行緒算，結果照樣＝參考。
 * 和改版前的建置逐位元組比對（PNG、GIF、APNG、暫停的預覽）在對等驗證的腳本做（規格 6.x）。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { composeApng, decodePixels, parseApng, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('vhs-frame') ?? { id: 'vhs-frame', status: 'next' })}/`;

test.use({ viewport: { width: 1280, height: 900 } });

type Doc = Record<string, unknown> & { digital: Record<string, unknown> };

/** 照片：天空的漸層、一塊膚色、下方細的直條紋、一點固定種子的雜訊（w × h） */
async function photoPng(w = 1280, h = 960): Promise<Buffer> {
  const px = new Uint8Array(w * h * 4);
  let seed = 7;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const n = ((seed >>> 24) - 128) / 8;
      const skin = (x - w * 0.35) ** 2 + (y - h * 0.45) ** 2 < (h * 0.18) ** 2;
      const stripe = y > h * 0.6 && x > w * 0.6 && x % 3 === 0;
      const sky = y < h * 0.6;
      const c = skin
        ? [224, 162, 122]
        : stripe
          ? [20, 20, 20]
          : sky
            ? [58 + (y / h) * 300, 111 + (y / h) * 160, 216 - (y / h) * 90]
            : [43, 58, 31];
      px[o] = c[0] + n;
      px[o + 1] = c[1] + n;
      px[o + 2] = c[2] + n;
      px[o + 3] = 255;
    }
  return Buffer.from(await encodePng(px, w, h));
}

async function open(page: Page, { noWorker = false } = {}) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.addInitScript((off) => {
    /* 數位攝影的「更多設定」（擷取寬度）打開 */
    localStorage.setItem('trpg-toolkit:vhs-frame:advanced', '1');
    if (off) (window as unknown as { Worker?: unknown }).Worker = undefined;
  }, noWorker);
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '錄影帶畫面產生器' })).toBeVisible();
  await page.waitForFunction(() => !!(window as unknown as { __vhsFrame?: unknown }).__vhsFrame);
  return errors;
}

const doc = (page: Page): Promise<Doc> =>
  page.evaluate(() => (window as unknown as { __vhsFrame: { doc: () => Doc } }).__vhsFrame.doc());
const canvas = (page: Page) => page.getByTestId('vhs-canvas');
const exportPanel = (page: Page) => page.getByRole('region', { name: '匯出' });
const looks = (page: Page) => page.getByTestId('look-presets');
const frameKey = (t: number) => Math.floor(t * 24 + 1e-6) / 24;

/** 停在錄影帶的某個時間（暫停）；wait＝等畫好全尺寸 */
async function seek(page: Page, t: number, wait = true) {
  await page.evaluate(
    (t) =>
      (
        window as unknown as { __vhsFrame: { seek: (t: number, m: string) => void } }
      ).__vhsFrame.seek(t, 'tape'),
    t,
  );
  if (wait) await settled(page, t);
}

/** 畫好了：這一格、全尺寸、沒有在分段畫或等數位攝影 */
async function settled(page: Page, t: number) {
  await expect(canvas(page)).toHaveAttribute('data-frame', String(frameKey(t)), {
    timeout: 120_000,
  });
  await expect(canvas(page)).toHaveAttribute('data-live', 'false');
  await expect(canvas(page)).toHaveAttribute('data-busy', 'false');
}

async function loadPhoto(page: Page) {
  await page
    .getByRole('group', { name: '照片載入區' })
    .locator('input[type=file]')
    .setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: await photoPng() });
  await expect.poll(async () => (await doc(page)).photo).not.toBeNull();
}

async function openSection(page: Page, title: string) {
  const btn = page.getByRole('button', { name: title, exact: true }).last();
  if ((await btn.getAttribute('aria-expanded')) === 'false') await btn.click();
}

/** CD-ROM（低畫質）＋擷取寬 720（關鍵影格 44 格；3.4 秒是第 40 格） */
async function cdrom720(page: Page) {
  await looks(page).getByRole('button', { name: 'CD-ROM（低畫質）' }).click();
  await openSection(page, '數位攝影');
  await page.getByRole('slider', { name: '擷取寬度' }).focus();
  await page.keyboard.press('End');
  await expect
    .poll(async () => (await doc(page)).digital)
    .toMatchObject({
      codec: 'video1',
      width: 720,
      fps: 12,
      keyframe: 37,
    });
}

/** PNG 的 RGBA（data URL 或檔案的位元組） */
function pngPixels(src: string | Uint8Array): { width: number; height: number; data: Uint8Array } {
  const bytes =
    typeof src === 'string' ? new Uint8Array(Buffer.from(src.split(',')[1], 'base64')) : src;
  const chunks = parseChunks(bytes);
  const ihdr = readIhdr(chunks);
  const idat = chunks.filter((c) => c.type === 'IDAT').map((c) => c.data);
  const all = new Uint8Array(idat.reduce((s, d) => s + d.length, 0));
  let o = 0;
  for (const d of idat) {
    all.set(d, o);
    o += d.length;
  }
  return {
    width: ihdr.width,
    height: ihdr.height,
    data: decodePixels(all, ihdr.width, ihdr.height, ihdr.colorType),
  };
}

const fnv = (d: ArrayLike<number>) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < d.length; i++) {
    h ^= d[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
};

/** 參考：主執行緒算的一格（'png'：錄影帶 t 秒、PNG 的大小；'anim'：動畫的第 at 格） */
async function reference(page: Page, kind: 'png' | 'anim', at: number) {
  const url = await page.evaluate(
    ([k, a]) =>
      (
        window as unknown as {
          __vhsFrame: { frame: (k: string, a: number) => Promise<string> };
        }
      ).__vhsFrame.frame(k as string, a as number),
    [kind, at] as const,
  );
  return pngPixels(url);
}

/** 預覽畫布的像素（大小與雜湊） */
const previewHash = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector('[data-testid="vhs-canvas"]') as HTMLCanvasElement;
    const d = (c.getContext('2d') as CanvasRenderingContext2D).getImageData(
      0,
      0,
      c.width,
      c.height,
    ).data;
    let h = 0x811c9dc5;
    for (let i = 0; i < d.length; i++) {
      h ^= d[i];
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return `${c.width}x${c.height}:${h.toString(16)}`;
  });

async function expectPreviewIsReference(page: Page, t: number) {
  const ref = await reference(page, 'png', frameKey(t));
  expect(await previewHash(page)).toBe(`${ref.width}x${ref.height}:${fnv(ref.data)}`);
}

/** 開始記錄主執行緒的長工作（> 50 ms）；回傳讀取「最長一段」的函式 */
async function watchLongTasks(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __long: number[]; __obs?: PerformanceObserver };
    w.__obs?.disconnect();
    w.__long = [];
    w.__obs = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.__long.push(e.duration);
    });
    w.__obs.observe({ type: 'longtask' });
  });
  return () =>
    page.evaluate(() =>
      Math.round(Math.max(0, ...(window as unknown as { __long: number[] }).__long)),
    );
}

async function exportFile(page: Page, format: 'PNG' | 'APNG') {
  const panel = exportPanel(page);
  await panel.getByRole('radio', { name: format, exact: true }).click();
  await panel.getByRole('button', { name: `匯出 ${format}` }).click();
  const result = page.getByTestId('export-result');
  await expect(result).toBeVisible({ timeout: 180_000 });
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    result.getByRole('link', { name: '下載' }).click(),
  ]);
  const bytes = new Uint8Array(readFileSync((await dl.path()) as string));
  await panel.getByRole('radio', { name: 'PNG', exact: true }).click();
  return bytes;
}

test('停在關鍵影格間隔的後段：主執行緒不卡、左下角「處理中」，畫好的和主執行緒算的逐像素相同', {
  tag: '@serial',
}, async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  await seek(page, 0, false);
  await loadPhoto(page);
  await cdrom720(page);
  await settled(page, 0);
  const longest = await watchLongTasks(page);
  const t0 = Date.now();
  await seek(page, 3.4, false);
  /* 算的時候：保留上一張、畫布 aria-busy、左下角寫算到哪一格（同一個時間點一起看）；頁面照樣可以操作 */
  const seen = await (
    await page.waitForFunction(() => {
      const b = document.querySelector('[data-testid="digital-busy"]');
      const c = document.querySelector('[data-testid="vhs-canvas"]');
      if (!b || !c) return null;
      return {
        text: b.textContent ?? '',
        ariaBusy: c.getAttribute('aria-busy'),
        frame: c.getAttribute('data-frame'),
      };
    })
  ).jsonValue();
  expect(seen?.text).toMatch(/^數位攝影處理中/);
  expect(seen?.ariaBusy).toBe('true');
  expect(seen?.frame).toBeNull();
  const busy = page.getByTestId('digital-busy');
  await openSection(page, '日期戳記');
  await expect(page.getByRole('switch', { name: /日期戳記/ }).first()).toBeVisible();
  await settled(page, 3.4);
  const ms = Date.now() - t0;
  await expect(busy).toHaveCount(0);
  await expect(canvas(page)).not.toHaveAttribute('aria-busy');
  /* 改版前：整段在主執行緒算（這台約 1～1.5 秒、驗證者 12.4 秒的一個工作）；現在只剩畫一格 */
  const max = await longest();
  test.info().annotations.push({ type: 'perf', description: `${ms} ms、最長的工作 ${max} ms` });
  expect(max).toBeLessThan(500);
  await expectPreviewIsReference(page, 3.4);
  /* 往回拉一點：途中算好的格在快取裡，馬上畫好 */
  await seek(page, 3.0);
  await expectPreviewIsReference(page, 3.0);
  expect(errors).toEqual([]);
});

test('連續改設定、跳時間、播放再暫停：畫上去的是最後一次的設定與時間', {
  tag: '@serial',
}, async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  await seek(page, 0, false);
  await loadPhoto(page);
  await cdrom720(page);
  await settled(page, 0);
  /* 不等畫好就接著改：舊的要求在 Worker 裡停下來，舊的結果不會畫上去 */
  await seek(page, 3.9, false);
  await page.getByRole('slider', { name: '畫質', exact: true }).focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft');
  await seek(page, 1.5, false);
  await page.getByRole('slider', { name: '資料遺失', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await seek(page, 2.75, false);
  await expect.poll(async () => (await doc(page)).digital).toMatchObject({ quality: 61, loss: 60 });
  await settled(page, 2.75);
  await expectPreviewIsReference(page, 2.75);
  /* 播放（先用最近算好的格畫）→ 暫停：畫上要的那一格 */
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Space');
  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          (window as unknown as { __vhsFrame: { screen: () => { t: number } } }).__vhsFrame.screen()
            .t,
      ),
    )
    .toBeGreaterThan(3.2);
  await page.keyboard.press('Space');
  const t = await page.evaluate(
    () =>
      (window as unknown as { __vhsFrame: { screen: () => { t: number } } }).__vhsFrame.screen().t,
  );
  await settled(page, t);
  await expectPreviewIsReference(page, t);
  expect(errors).toEqual([]);
});

test('匯出 PNG 與 APNG（Screen Loop＋數位攝影）：每一格和主執行緒算的逐像素相同', {
  tag: '@serial',
}, async ({ page }) => {
  test.setTimeout(300_000);
  const errors = await open(page);
  await seek(page, 0, false);
  await loadPhoto(page);
  await looks(page).getByRole('button', { name: 'Screen Loop', exact: true }).click();
  await openSection(page, '數位攝影');
  await page.getByRole('switch', { name: '先用數位攝影機拍' }).click();
  await page.getByRole('radio', { name: '早期網路影片' }).click();
  await expect
    .poll(async () => (await doc(page)).digital)
    .toMatchObject({ on: true, format: 'web', codec: 'dct' });
  await seek(page, 1.3);
  await expectPreviewIsReference(page, 1.3);
  const png = pngPixels(await exportFile(page, 'PNG'));
  const ref = await reference(page, 'png', frameKey(1.3));
  expect([png.width, png.height]).toEqual([ref.width, ref.height]);
  expect(fnv(png.data)).toBe(fnv(ref.data));
  /* APNG（不減色）：24 格，每一格＝參考（四角透明、還沒鋪黑） */
  const frames = composeApng(parseApng(await exportFile(page, 'APNG')));
  expect(frames).toHaveLength(24);
  for (const f of [0, 1, 5, 6, 11, 23]) {
    const want = await reference(page, 'anim', f);
    expect(fnv(frames[f]), `第 ${f} 格`).toBe(fnv(want.data));
  }
  /* 預覽還在算就匯出 PNG（預覽的快取還沒有：匯出自己開 Worker 算） */
  await seek(page, 2.2, false);
  const early = pngPixels(await exportFile(page, 'PNG'));
  expect(fnv(early.data)).toBe(fnv((await reference(page, 'png', frameKey(2.2))).data));
  expect(errors).toEqual([]);
});

test('沒有 Worker 的瀏覽器：數位攝影在主執行緒算，結果照樣和參考相同', async ({ page }) => {
  const errors = await open(page, { noWorker: true });
  await seek(page, 0, false);
  await loadPhoto(page);
  await looks(page).getByRole('button', { name: 'CD-ROM（低畫質）' }).click();
  await seek(page, 2.2);
  await expectPreviewIsReference(page, 2.2);
  const png = pngPixels(await exportFile(page, 'PNG'));
  expect(fnv(png.data)).toBe(fnv((await reference(page, 'png', frameKey(2.2))).data));
  await expect(page.getByTestId('digital-busy')).toHaveCount(0);
  expect(errors).toEqual([]);
});
