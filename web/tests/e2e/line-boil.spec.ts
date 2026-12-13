/**
 * 線條抖動產生器（建置產物 next/line-boil/）的端對端測試：
 * 開頁與範例圖、張與張之間真的不同、模式與預設集、換一組亂數、長邊上限、固定筆刷（塗、復原、全部清除、重建的遮罩相同）、
 * 一張一張看、洋蔥皮、按住看原圖、六種匯出（解開檢查）、專案檔、390 寬沒有橫向捲動、視覺基準圖。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { getTool, outputDir } from '../../src/registry';
import { parseGif } from '../helpers/gif';
import { decodePixels, parseApng, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('line-boil') ?? { id: 'line-boil', status: 'next' })}/`;

interface Hook {
  settings(): {
    seed: number;
    backdrop: string;
    maxSide: number;
    preset: string | null;
    strokes: unknown[];
    params: { mode: string; frames: number; fps: number; wobble: number };
  };
  status(): { work: string; boiler: { pending: number; error: string | null } };
  work(): { width: number; height: number; pad: number } | null;
  frameHashes(): Promise<string[]>;
  frameDiff(i: number, j: number): Promise<number>;
  framePixel(i: number, x: number, y: number): Promise<number[]>;
  maskHash(): string | null;
  maskAt(i: number): number;
}

declare global {
  interface Window {
    __lineBoil?: unknown;
  }
}

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '線條抖動產生器' })).toBeVisible();
  return errors;
}

/** 等作業圖與這一組的每一張都畫好 */
async function settled(page: Page) {
  await page.waitForFunction(
    () => {
      const h = window.__lineBoil as Hook | undefined;
      const s = h?.status();
      return s?.work === 'ready' && s.boiler.pending === 0;
    },
    null,
    { timeout: 30_000 },
  );
}

async function withSample(page: Page) {
  await page.getByRole('button', { name: '用範例圖' }).first().click();
  await settled(page);
}

/* 測試掛鉤：張與遮罩只傳雜湊、平均差、單一像素（整張的陣列很大，傳一次要好幾秒） */
const workOf = (page: Page) => page.evaluate(() => (window.__lineBoil as Hook).work());
const settings = (page: Page) => page.evaluate(() => (window.__lineBoil as Hook).settings());
const frameHashes = (page: Page) => page.evaluate(() => (window.__lineBoil as Hook).frameHashes());
const frameDiff = (page: Page, i: number, j: number) =>
  page.evaluate(([a, b]) => (window.__lineBoil as Hook).frameDiff(a, b), [i, j] as const);
const framePixel = (page: Page, i: number, x: number, y: number) =>
  page.evaluate(([a, b, c]) => (window.__lineBoil as Hook).framePixel(a, b, c), [i, x, y] as const);
const maskHash = (page: Page) => page.evaluate(() => (window.__lineBoil as Hook).maskHash());
const maskAt = (page: Page, i: number) =>
  page.evaluate((k) => (window.__lineBoil as Hook).maskAt(k), i);

/** 關掉通知、滑鼠移開（視覺基準不受停留的樣子影響） */
async function closeToasts(page: Page) {
  for (const b of await page.getByRole('button', { name: '關閉通知' }).all()) await b.click();
  await expect(page.getByRole('button', { name: '關閉通知' })).toHaveCount(0);
  await page.mouse.move(0, 0);
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

/** 視覺基準圖裡每次不同的字：產生一組的時間、頁首的自動儲存時間 */
const volatile = (page: Page) => [
  page.getByTestId('boil-status'),
  page.getByRole('status').filter({ hasText: '自動儲存' }),
];

function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

async function chooseFormat(page: Page, label: string) {
  await page.getByRole('combobox', { name: '格式' }).click();
  await page.getByRole('option', { name: label, exact: true }).click();
}

/** 按匯出、等結果卡出現後下載 */
async function exportFile(page: Page, label: string) {
  await page.getByRole('button', { name: `匯出 ${label}` }).click();
  const card = page.getByTestId('export-result').first();
  await expect(card).toBeVisible({ timeout: 60_000 });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    card.getByRole('link', { name: '下載' }).click(),
  ]);
  const bytes = new Uint8Array(readFileSync((await download.path()) as string));
  return { name: download.suggestedFilename(), bytes };
}

test.describe('一般操作', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 1280, height: 900 } });

  test('開頁：空的預覽、預設值、頁尾；用範例圖之後每一張都不同', async ({ page }) => {
    const errors = await open(page);
    await expect(page.getByText('先放一張圖：')).toBeVisible();
    await expect(page.locator('footer')).toHaveText('靈感來源：Midori Tatsuta／LINE BOIL STUDIO');
    await expect(page.locator('footer a')).toHaveAttribute('href', 'https://x.com/midori_tatsuta');
    await expect(page.getByRole('radio', { name: '輪廓優先' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.getByRole('button', { name: /^輕抖輪廓/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('seed')).toHaveText('亂數 #2026');
    await withSample(page);
    const w = await workOf(page);
    /* 範例圖 640 × 640 是去背的圖：四周各留 12 px */
    expect(w).toMatchObject({ width: 664, height: 664, pad: 12 });
    await expect(page.getByTestId('image-info')).toHaveText('範例・原圖 640 × 640 px');
    expect(await frameHashes(page)).toHaveLength(3);
    expect(await frameDiff(page, 0, 1)).toBeGreaterThan(0.3);
    expect(await frameDiff(page, 1, 2)).toBeGreaterThan(0.3);
    /* 沒有播放（減少動態效果）：停在第 1 張 */
    await expect(page.getByTestId('boil-canvas')).toHaveAttribute('data-frame', '0');
    expect(errors).toEqual([]);
  });

  test('模式：改了就不再算預設集、張的內容改變；線稿化才有墨色與門檻', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    const before = await frameHashes(page);
    await page.getByRole('radio', { name: '全體抖動' }).click();
    await settled(page);
    expect((await settings(page)).preset).toBeNull();
    await expect(page.getByRole('button', { name: /^輕抖輪廓/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect((await frameHashes(page))[0]).not.toBe(before[0]);
    await expect(page.getByRole('slider', { name: '線稿門檻' })).toHaveCount(0);
    await page.getByRole('radio', { name: '線稿化' }).click();
    await expect(page.getByRole('slider', { name: '線稿門檻' })).toBeVisible();
    await expect(page.getByRole('button', { name: '墨色 #243b6b' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('預設集：鉛筆原畫換成線稿化、紙色、4 張', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    await page.getByRole('button', { name: /^鉛筆原畫/ }).click();
    const s = await settings(page);
    expect(s.params.mode).toBe('lineart');
    expect(s.params.frames).toBe(4);
    expect(s.backdrop).toBe('paper');
    expect(s.preset).toBe('pencil');
    await expect(page.getByRole('radio', { name: '紙色' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('button', { name: '第 4 張' })).toBeVisible();
    await settled(page);
    expect(await frameHashes(page)).toHaveLength(4);
    expect(errors).toEqual([]);
  });

  test('換一組亂數、回到預設、復原', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    await page.getByRole('radio', { name: '手繪色偏' }).click();
    await page.getByRole('button', { name: '換一組亂數' }).click();
    let s = await settings(page);
    expect(s.seed).not.toBe(2026);
    expect(s.seed).toBeGreaterThanOrEqual(1000);
    expect(s.seed).toBeLessThanOrEqual(9999);
    await expect(page.getByTestId('seed')).toHaveText(`亂數 #${s.seed}`);
    const seed = s.seed;
    await page.getByRole('button', { name: '回到預設' }).click();
    s = await settings(page);
    expect(s.seed).toBe(2026);
    expect(s.params.mode).toBe('outline');
    expect(s.backdrop).toBe('clear');
    expect(s.preset).toBe('soft');
    /* 復原回到亂數換過的狀態 */
    await page.getByRole('button', { name: /^復原/ }).click();
    s = await settings(page);
    expect(s.seed).toBe(seed);
    expect(s.params.mode).toBe('split');
    expect(errors).toEqual([]);
  });

  test('長邊上限：512 → 作業大小 536（含留白）', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    await page.getByTestId('max-side').click();
    await page.getByRole('option', { name: '512 px（貼圖、輕量）' }).click();
    await settled(page);
    expect(await workOf(page)).toMatchObject({ width: 536, height: 536 });
    await expect(page.getByText('作業大小 536 × 536 px')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('固定筆刷：塗了的地方不抖；復原、全部清除', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    await page.getByRole('switch', { name: '在預覽上塗' }).click();
    await expect(page.getByTestId('mask-overlay')).toBeVisible();
    const box = (await page.getByTestId('brush-layer').boundingBox())!;
    const k = box.width / 664;
    /* 左眼附近（範例圖 (192, 285) ＋留白 12） */
    const at = (x: number, y: number) => [box.x + (x + 12) * k, box.y + (y + 12) * k] as const;
    await page.mouse.move(...at(170, 285));
    await page.mouse.down();
    await page.mouse.move(...at(200, 285), { steps: 4 });
    await page.mouse.move(...at(220, 290), { steps: 4 });
    await page.mouse.up();
    await expect(page.getByTestId('stroke-count')).toHaveText('已塗 1 筆。');
    await settled(page);
    const eye = (285 + 12) * 664 + 200 + 12;
    expect(await maskAt(page, eye)).toBe(255);
    expect(await maskAt(page, 12 * 664 + 12)).toBe(0);
    /* 塗滿的中心：每一張都和原圖相同 */
    const p0 = await framePixel(page, 0, 212, 297);
    expect(p0[3]).toBe(255);
    expect(await framePixel(page, 1, 212, 297)).toEqual(p0);
    expect(await framePixel(page, 2, 212, 297)).toEqual(p0);
    await page.getByRole('button', { name: /^復原/ }).click();
    await expect(page.getByTestId('stroke-count')).toHaveText('還沒有固定的範圍。');
    await page.getByRole('button', { name: /^重做/ }).click();
    await expect(page.getByTestId('stroke-count')).toHaveText('已塗 1 筆。');
    await page.getByRole('button', { name: '全部清除' }).click();
    await expect(page.getByTestId('stroke-count')).toHaveText('還沒有固定的範圍。');
    expect(await maskHash(page)).toBeNull();
    expect(errors).toEqual([]);
  });

  test('固定筆刷：畫的當下、復原再重做、重新整理之後的遮罩與每一張逐位元組相同', async ({
    page,
  }) => {
    const errors = await open(page);
    await withSample(page);
    await page.getByRole('switch', { name: '在預覽上塗' }).click();
    const box = (await page.getByTestId('brush-layer').boundingBox())!;
    const k = box.width / 664;
    /* 不是整數的座標 */
    const at = (x: number, y: number) => [box.x + x * k + 0.37, box.y + y * k + 0.61] as const;
    /* 第一筆：塗（柔邊 75 %） */
    await page.mouse.move(...at(150, 300));
    await page.mouse.down();
    await page.mouse.move(...at(260, 320), { steps: 7 });
    await page.mouse.move(...at(330, 280), { steps: 5 });
    await page.mouse.up();
    /* 第二筆：擦、柔邊 0 % */
    await page.getByRole('radio', { name: '擦' }).click();
    await page.getByRole('slider', { name: '柔邊' }).focus();
    await page.keyboard.press('Home');
    await page.mouse.move(...at(200, 250));
    await page.mouse.down();
    await page.mouse.move(...at(240, 360), { steps: 6 });
    await page.mouse.up();
    await expect(page.getByTestId('stroke-count')).toHaveText('已塗 2 筆。');
    await settled(page);
    const mask = await maskHash(page);
    const frames = await frameHashes(page);
    expect(mask).not.toBeNull();
    await page.getByRole('button', { name: /^復原/ }).click();
    await expect(page.getByTestId('stroke-count')).toHaveText('已塗 1 筆。');
    await page.getByRole('button', { name: /^重做/ }).click();
    await expect(page.getByTestId('stroke-count')).toHaveText('已塗 2 筆。');
    await settled(page);
    expect(await maskHash(page)).toBe(mask);
    await page.reload();
    await settled(page);
    expect(await maskHash(page)).toBe(mask);
    expect(await frameHashes(page)).toEqual(frames);
    expect(errors).toEqual([]);
  });

  test('一張一張看、洋蔥皮、按住看原圖、空白鍵播放', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    const canvas = page.getByTestId('boil-canvas');
    await page.getByRole('button', { name: '第 2 張' }).click();
    await expect(canvas).toHaveAttribute('data-frame', '1');
    await expect(page.getByRole('button', { name: '第 2 張' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByRole('button', { name: '洋蔥皮' }).click();
    await expect(page.getByRole('button', { name: '洋蔥皮' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const hold = page.getByTestId('hold-original');
    await hold.hover();
    await page.mouse.down();
    await expect(canvas).toHaveAttribute('data-frame', 'original');
    await page.mouse.up();
    await expect(canvas).toHaveAttribute('data-frame', '1');
    /* 快捷鍵：. 下一張 */
    await page.locator('body').click({ position: { x: 5, y: 600 } });
    await page.keyboard.press('.');
    await expect(canvas).toHaveAttribute('data-frame', '2');
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: '暫停' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('匯出：GIF、APNG、WebP、連番 PNG、精靈圖（解開檢查）', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    const gif = await exportFile(page, 'GIF');
    expect(gif.name).toBe('範例_線條抖動.gif');
    const g = parseGif(gif.bytes);
    expect([g.width, g.height, g.frames.length, g.loopCount]).toEqual([664, 664, 3, 0]);
    /* 每秒 8 張：1/8 秒累計成 1/100 秒（13、12、13） */
    expect(g.frames.map((f) => f.delayCs).reduce((a, b) => a + b, 0)).toBe(38);

    await chooseFormat(page, 'APNG');
    const apng = await exportFile(page, 'APNG');
    expect(apng.name).toBe('範例_線條抖動.png');
    const a = parseApng(apng.bytes);
    expect([a.ihdr.width, a.ihdr.height, a.numFrames, a.numPlays]).toEqual([664, 664, 3, 0]);

    await chooseFormat(page, 'WebP');
    const webp = await exportFile(page, 'WebP');
    expect(new TextDecoder().decode(webp.bytes.subarray(8, 12))).toBe('WEBP');

    await chooseFormat(page, '連番 PNG（ZIP）');
    const zip = await exportFile(page, '連番 PNG（ZIP）');
    expect(zip.name).toBe('範例_線條抖動_3.zip');
    const entries = unzipSync(zip.bytes);
    const pngs = Object.keys(entries).filter((n) => n.endsWith('.png'));
    expect(pngs).toHaveLength(3);
    const first = parseChunks(entries[pngs[0]]);
    expect(readIhdr(first)).toMatchObject({ width: 664, height: 664 });

    await chooseFormat(page, '精靈圖');
    const sheet = await exportFile(page, '精靈圖');
    expect(sheet.name).toBe('範例_精靈圖_3.png');
    const chunks = parseChunks(sheet.bytes);
    const ihdr = readIhdr(chunks);
    expect([ihdr.width, ihdr.height]).toEqual([664 * 3, 664]);
    /* 精靈圖的第 2 格＝第 2 張 */
    const zdata = concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
    const px = decodePixels(zdata, ihdr.width, ihdr.height, ihdr.colorType);
    const j = (300 * 664 * 3 + 664 + 300) * 4;
    expect(Array.from(px.slice(j, j + 4))).toEqual(await framePixel(page, 1, 300, 300));
    expect(errors).toEqual([]);
  });

  test('匯出影片：MP4（不能編時 WebM），寬高是偶數', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    await chooseFormat(page, '影片');
    await page.getByRole('combobox', { name: '影片長度' }).click();
    await page.getByRole('option', { name: '3 秒' }).click();
    const v = await exportFile(page, '影片');
    expect(v.name).toMatch(/^範例_線條抖動_3秒\.(mp4|webm)$/);
    if (v.name.endsWith('.mp4'))
      expect(new TextDecoder().decode(v.bytes.subarray(4, 8))).toBe('ftyp');
    else expect(Array.from(v.bytes.subarray(0, 4))).toEqual([0x1a, 0x45, 0xdf, 0xa3]);
    expect(errors).toEqual([]);
  });

  test('專案檔：存了再開，設定、筆畫與圖都回來', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    await page.getByRole('radio', { name: '手繪色偏' }).click();
    await page
      .getByRole('radiogroup', { name: '背景', exact: true })
      .getByRole('radio', { name: '白' })
      .click();
    await page.getByRole('switch', { name: '在預覽上塗' }).click();
    const box = (await page.getByTestId('brush-layer').boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.4);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.45, { steps: 5 });
    await page.mouse.up();
    await expect(page.getByTestId('stroke-count')).toHaveText('已塗 1 筆。');
    await settled(page);
    const saved = await settings(page);
    const savedMask = await maskHash(page);
    await page.getByRole('button', { name: '專案' }).click();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('menuitem', { name: /存成專案檔/ }).click(),
    ]);
    const file = (await download.path()) as string;
    await page.getByRole('button', { name: '專案' }).click();
    await page.getByRole('menuitem', { name: /全部重來/ }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '全部重來' }).click();
    await expect(page.getByText('先放一張圖：')).toBeVisible();
    await page.getByRole('button', { name: '專案' }).click();
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByRole('menuitem', { name: /開啟專案檔/ }).click(),
    ]);
    await chooser.setFiles(file);
    await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
    await settled(page);
    const back = await settings(page);
    expect(back.params).toEqual(saved.params);
    expect(back.backdrop).toBe('white');
    expect(back.strokes).toEqual(saved.strokes);
    expect(await maskHash(page)).toBe(savedMask);
    await expect(page.getByTestId('stroke-count')).toHaveText('已塗 1 筆。');
    expect(errors).toEqual([]);
  });

  test('視覺回歸：1280 寬', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    await closeToasts(page);
    await expect(page).toHaveScreenshot('line-boil-1280.png', {
      fullPage: true,
      mask: volatile(page),
    });
    expect(errors).toEqual([]);
  });
});

test.describe('窄畫面', () => {
  for (const width of [390, 360, 320]) {
    test.describe(`${width} 寬`, () => {
      test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width, height: 800 } });
      test('沒有橫向捲動', async ({ page }) => {
        const errors = await open(page);
        await noHorizontalScroll(page);
        await withSample(page);
        await noHorizontalScroll(page);
        await page.getByRole('switch', { name: '在預覽上塗' }).click();
        await page.getByRole('radio', { name: '線稿化' }).click();
        await page
          .getByRole('radiogroup', { name: '背景', exact: true })
          .getByRole('radio', { name: '指定顏色' })
          .click();
        await noHorizontalScroll(page);
        expect(errors).toEqual([]);
      });
    });
  }

  test.describe('390 寬的視覺基準', () => {
    test.use({
      contextOptions: { reducedMotion: 'reduce' },
      viewport: { width: 390, height: 800 },
    });
    test('視覺回歸：390 寬', async ({ page }) => {
      const errors = await open(page);
      await withSample(page);
      await closeToasts(page);
      await expect(page).toHaveScreenshot('line-boil-390.png', {
        fullPage: true,
        mask: volatile(page),
      });
      expect(errors).toEqual([]);
    });
  });
});
