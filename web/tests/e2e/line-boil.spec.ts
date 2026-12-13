/**
 * 線條抖動產生器（建置產物 next/line-boil/）的端對端測試：
 * 開頁與範例圖、張與張之間真的不同、模式與預設集、換一組亂數、長邊上限、固定筆刷（塗、復原、全部清除）、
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
  frames(): Promise<number[][]>;
  mask(): number[] | null;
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

const workOf = (page: Page) => page.evaluate(() => (window.__lineBoil as Hook).work());
const maskOf = (page: Page) => page.evaluate(() => (window.__lineBoil as Hook).mask());
const settings = (page: Page) => page.evaluate(() => (window.__lineBoil as Hook).settings());
const frames = (page: Page) => page.evaluate(() => (window.__lineBoil as Hook).frames());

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

/** 兩張 RGBA 的平均差 */
function meanDiff(a: number[], b: number[]) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
  return s / a.length;
}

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
    const f = await frames(page);
    expect(f).toHaveLength(3);
    expect(meanDiff(f[0], f[1])).toBeGreaterThan(0.3);
    expect(meanDiff(f[1], f[2])).toBeGreaterThan(0.3);
    /* 沒有播放（減少動態效果）：停在第 1 張 */
    await expect(page.getByTestId('boil-canvas')).toHaveAttribute('data-frame', '0');
    expect(errors).toEqual([]);
  });

  test('模式、張數、預設集（鉛筆原畫換成紙色）、換一組亂數、回到預設', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    const before = await frames(page);
    await page.getByRole('radio', { name: '全體抖動' }).click();
    await settled(page);
    expect((await settings(page)).preset).toBeNull();
    expect(meanDiff((await frames(page))[0], before[0])).toBeGreaterThan(0);
    /* 線稿化才有墨色與門檻 */
    await expect(page.getByRole('slider', { name: '線稿門檻' })).toHaveCount(0);
    await page.getByRole('button', { name: /^鉛筆原畫/ }).click();
    await expect(page.getByRole('slider', { name: '線稿門檻' })).toBeVisible();
    let s = await settings(page);
    expect(s.params.mode).toBe('lineart');
    expect(s.params.frames).toBe(4);
    expect(s.backdrop).toBe('paper');
    await expect(page.getByRole('radio', { name: '紙色' })).toHaveAttribute('aria-checked', 'true');
    await settled(page);
    expect(await frames(page)).toHaveLength(4);
    await expect(page.getByRole('button', { name: '第 4 張' })).toBeVisible();
    /* 換一組亂數 */
    const seed = s.seed;
    await page.getByRole('button', { name: '換一組亂數' }).click();
    s = await settings(page);
    expect(s.seed).not.toBe(seed);
    expect(s.seed).toBeGreaterThanOrEqual(1000);
    await expect(page.getByTestId('seed')).toHaveText(`亂數 #${s.seed}`);
    await page.getByRole('button', { name: '回到預設' }).click();
    s = await settings(page);
    expect(s.seed).toBe(2026);
    expect(s.params.mode).toBe('outline');
    expect(s.backdrop).toBe('clear');
    expect(s.preset).toBe('soft');
    /* 復原回到亂數換過的狀態 */
    await page.getByRole('button', { name: /^復原/ }).click();
    expect((await settings(page)).seed).not.toBe(2026);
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

  test('固定筆刷：塗了的地方不抖、可以復原、全部清除', async ({ page }) => {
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
    const mask = (await maskOf(page))!;
    const eye = (285 + 12) * 664 + 200 + 12;
    expect(mask[eye]).toBe(255);
    expect(mask[12 * 664 + 12]).toBe(0);
    /* 塗滿的中心：每一張都和原圖相同 */
    const f = await frames(page);
    for (const fr of f) expect(fr[eye * 4 + 3]).toBe(255);
    expect(f[0].slice(eye * 4, eye * 4 + 4)).toEqual(f[1].slice(eye * 4, eye * 4 + 4));
    await page.getByRole('button', { name: /^復原/ }).click();
    await expect(page.getByTestId('stroke-count')).toHaveText('還沒有固定的範圍。');
    await page.getByRole('button', { name: /^重做/ }).click();
    await expect(page.getByTestId('stroke-count')).toHaveText('已塗 1 筆。');
    await page.getByRole('button', { name: '全部清除' }).click();
    await expect(page.getByTestId('stroke-count')).toHaveText('還沒有固定的範圍。');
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
    const f = await frames(page);
    const i = (300 * 664 + 300) * 4;
    const j = (300 * 664 * 3 + 664 + 300) * 4;
    expect(Array.from(px.slice(j, j + 4))).toEqual(f[1].slice(i, i + 4));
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
    const saved = await settings(page);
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
    await expect(page.getByTestId('stroke-count')).toHaveText('已塗 1 筆。');
    expect(errors).toEqual([]);
  });

  test('視覺回歸：1280 寬', async ({ page }) => {
    const errors = await open(page);
    await withSample(page);
    await closeToasts(page);
    await expect(page).toHaveScreenshot('line-boil-1280.png', {
      fullPage: true,
      /* 產生一組的時間每次不同 */
      mask: [page.getByTestId('boil-status')],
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
        mask: [page.getByTestId('boil-status')],
      });
      expect(errors).toEqual([]);
    });
  });
});
