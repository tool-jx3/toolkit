/**
 * 大圖分割器（建置產物 next/image-split/）的端對端測試：
 * - 開頁沒有錯誤、頁尾只有靈感來源、空白預覽；不是圖片、SVG、太大的圖的通知；
 * - PNG：切法預覽、切割、ZIP（檔名、位置清單）、每塊解碼後拼回去和原圖逐像素相同、補邊完全透明、單塊下載；
 * - 依大小多切：雜訊圖每塊都小於 1,000 KB；
 * - APNG：每塊的格數、延遲、播放次數照原檔，每一格逐像素相同；動態 WebP：格數與毫秒數；JPG：存成 JPG、大小在上限內；
 * - 房間 ZIP：新的場景（共用標記）與螢幕面板的位置、大小、圖片；
 * - 復原、結果失效、自動儲存（重新整理後圖片與設定還在、可以再切）、專案檔；
 * - 窄畫面沒有橫向捲動；視覺基準 1280／390；
 * - 8,000 × 8,000（@serial）：時間與記憶體。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { decodeApng } from '../../src/core/decode/png';
import { parseWebpInfo } from '../../src/core/decode/webp';
import { ApngEncoder } from '../../src/core/encode/apng';
import { encodePng } from '../../src/core/encode/png';
import { assembleAnimatedWebp, frameBitstream } from '../../src/core/encode/webp';
import { getTool, outputDir } from '../../src/registry';

const URL = `/${outputDir(getTool('image-split') ?? { id: 'image-split', status: 'next' })}/`;
const STORAGE_KEY = 'trpg-toolkit:image-split';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1, name: '大圖分割器' })).toBeVisible();
  return errors;
}

const toast = (page: Page, text: string | RegExp) =>
  page.getByRole('region', { name: /^通知/ }).getByText(text);
const file = (name: string, buffer: Buffer, mimeType = 'image/png') => ({ name, mimeType, buffer });

/** 放進圖片：沒有圖時是「選擇圖片」，有圖時是縮小的拖放區上的「換一張」（都是同一個選檔欄） */
async function setImage(page: Page, f: { name: string; mimeType: string; buffer: Buffer }) {
  await page.getByLabel(/^(選擇圖片|換一張)$/).setInputFiles(f);
}

/** 放進圖片並等它讀好 */
async function loadImage(
  page: Page,
  f: { name: string; mimeType: string; buffer: Buffer },
  timeout = 30_000,
) {
  await setImage(page, f);
  await expect(page.getByTestId('image-info')).toContainText(f.name, { timeout });
  await expect(page.getByTestId('image-pending')).toHaveCount(0, { timeout });
}

async function split(page: Page, timeout = 60_000) {
  await page.getByTestId('split').click();
  await expect(page.getByTestId('results')).toBeVisible({ timeout });
}

async function download(page: Page, click: () => Promise<unknown>) {
  const dl = page.waitForEvent('download');
  await click();
  const d = await dl;
  return {
    name: d.suggestedFilename(),
    bytes: new Uint8Array(readFileSync((await d.path()) as string)),
  };
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

async function stored(page: Page) {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? 'null')?.state?.data,
    STORAGE_KEY,
  );
}

/** 漸層＋格線（含半透明的一角） */
function mapRgba(w: number, h: number, alpha = true): Uint8Array {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const line = x % 50 === 0 || y % 50 === 0;
      out[o] = line ? 20 : (x * 255) / w;
      out[o + 1] = line ? 20 : (y * 255) / h;
      out[o + 2] = line ? 20 : ((x + y) * 7) & 255;
      out[o + 3] = alpha && x < 120 && y < 80 ? 40 + ((x + y) % 200) : 255;
    }
  return out;
}

/** 雜訊（壓不小） */
function noiseRgba(w: number, h: number, seed = 1): Uint8Array {
  let s = seed;
  const out = new Uint8Array(w * h * 4);
  for (let i = 0; i < out.length; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    out[i] = (i & 3) === 3 ? 255 : s >>> 24;
  }
  return out;
}

const png = async (w: number, h: number, rgba: Uint8Array) =>
  Buffer.from(await encodePng(rgba, w, h));

/** 把 ZIP 裡的每一塊（PNG／APNG）解碼、照位置清單貼回去 */
function reassemble(
  entries: Record<string, Uint8Array>,
  text: string,
  W: number,
  H: number,
  frame = 0,
): Uint8Array {
  const lines = text.split('\n').filter((l) => /^\d+ {2}/.test(l));
  const cell = Number(/1 格＝(\d+) px/.exec(text)?.[1] ?? 24);
  const origin = lines.map((l) => /X (-?[\d.]+) {2}Y (-?[\d.]+)/.exec(l)).filter(Boolean)[0];
  const ox = Number(origin?.[1]);
  const oy = Number(origin?.[2]);
  const out = new Uint8Array(W * H * 4);
  for (const l of lines) {
    const [, name] = l.split('  ');
    const m = /X (-?[\d.]+) {2}Y (-?[\d.]+)/.exec(l);
    const x0 = Math.round((Number(m?.[1]) - ox) * cell);
    const y0 = Math.round((Number(m?.[2]) - oy) * cell);
    const d = decodeApng(entries[name], { minDelayMs: 0, defaultDelayMs: 0 });
    const rgba = d.frames[frame].rgba;
    for (let y = 0; y < d.height; y++)
      out.set(rgba.subarray(y * d.width * 4, (y + 1) * d.width * 4), ((y0 + y) * W + x0) * 4);
  }
  return out;
}

const crop = (rgba: Uint8Array, W: number, w: number, h: number) => {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) out.set(rgba.subarray(y * W * 4, (y * W + w) * 4), y * w * 4);
  return out;
};

const listText = (page: Page) => page.getByRole('textbox', { name: '位置清單' }).inputValue();

/* ---------- 開頁、讀不了的圖 ---------- */

test('開頁：沒有錯誤、空白預覽、頁尾只有靈感來源；不是圖片、SVG、太大的圖的通知（F03、F10、3.1）', async ({
  page,
}) => {
  const errors = await open(page);
  await expect(page.getByText('放進一張大圖，這裡會畫出切法。')).toBeVisible();
  await expect(page.getByTestId('split')).toHaveCount(0);
  const footer = page.locator('footer');
  await expect(footer).toContainText('靈感來源');
  await expect(footer.getByRole('link')).toHaveAttribute(
    'href',
    'https://github.com/chirorutyoco/split-compress-tool',
  );
  await setImage(page, file('a.txt', Buffer.from('hello'), 'text/plain'));
  await expect(toast(page, '「a.txt」不是圖片。')).toBeVisible();
  await setImage(
    page,
    file('a.svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'image/svg+xml'),
  );
  await expect(toast(page, /是 SVG/)).toBeVisible();
  await setImage(page, file('wide.png', await png(16385, 1, new Uint8Array(16385 * 4))));
  await expect(toast(page, /「wide\.png」太大了：16,385 × 1 px/)).toBeVisible();
  await expect(page.getByTestId('image-area')).toHaveAttribute('data-state', 'empty');
  expect(errors).toEqual([]);
});

/* ---------- PNG ---------- */

test('PNG：切法預覽、切割、ZIP 拼回去逐像素相同、補邊完全透明、位置清單、單塊下載（F11、F30～F35、F42、F44）', async ({
  page,
}) => {
  const errors = await open(page);
  const W = 2000;
  const H = 1100;
  const rgba = mapRgba(W, H);
  await loadImage(page, file('城鎮.png', await png(W, H, rgba)));
  await expect(page.getByTestId('image-info')).toContainText('2,000 × 1,100 px｜PNG');
  await expect(page.getByTestId('plan-summary')).toHaveText(
    '依尺寸切成 2 列 × 2 欄，共 4 塊；盤面上 84 × 46 格',
  );
  await expect(page.getByTestId('origin')).toHaveText('整張圖的左上角在 (-42, -23)');
  await split(page);
  await expect(page.getByTestId('tile-row')).toHaveCount(4);
  await expect(page.getByTestId('refined')).toHaveCount(0);
  const text = await listText(page);
  expect(text).toContain('切成 2 列 × 2 欄，共 4 塊（每塊 1280 × 720 px 以內、未滿 1,000 KB）');
  expect(text).toContain('相鄰的塊：往右一欄 X 加 42，往下一列 Y 加 23');
  expect(text).toContain('01  城鎮_01.png  X -42  Y -23  寬 42  高 23');
  expect(text).toContain('04  城鎮_04.png  X 0  Y 0  寬 42  高 23');
  const zip = await download(page, () => page.getByRole('button', { name: '下載 ZIP' }).click());
  expect(zip.name).toBe('城鎮_分割.zip');
  const entries = unzipSync(zip.bytes);
  expect(Object.keys(entries)).toEqual([
    '城鎮_01.png',
    '城鎮_02.png',
    '城鎮_03.png',
    '城鎮_04.png',
    '城鎮_位置.txt',
  ]);
  expect(strFromU8(entries['城鎮_位置.txt'])).toBe(text);
  for (const k of Object.keys(entries).filter((n) => n.endsWith('.png'))) {
    expect(entries[k].length).toBeLessThan(1_000_000);
    const d = decodeApng(entries[k]);
    expect(d.width).toBeLessThanOrEqual(1280);
    expect(d.height).toBeLessThanOrEqual(720);
    expect(d.width % 24).toBe(0);
    expect(d.height % 24).toBe(0);
  }
  const whole = reassemble(entries, text, 2016, 1104);
  expect(Buffer.from(crop(whole, 2016, W, H)).equals(Buffer.from(rgba))).toBe(true);
  let padded = 0;
  let notClear = 0;
  for (let y = 0; y < 1104; y++)
    for (let x = 0; x < 2016; x++)
      if (x >= W || y >= H) {
        const o = (y * 2016 + x) * 4;
        padded++;
        if (whole[o] | whole[o + 1] | whole[o + 2] | whole[o + 3]) notClear++;
      }
  expect(padded).toBe(2016 * 1104 - W * H);
  expect(notClear, '補邊的地方要完全透明').toBe(0);
  /* 單塊下載 */
  const one = await download(page, () =>
    page.getByRole('button', { name: '下載 城鎮_03.png' }).click(),
  );
  expect(one.name).toBe('城鎮_03.png');
  expect(Buffer.from(one.bytes).equals(Buffer.from(entries['城鎮_03.png']))).toBe(true);
  /* 選一塊：清單與預覽一起標出 */
  await page.getByRole('button', { name: '編號 02' }).click();
  await expect(page.getByTestId('tile-row').nth(1)).toHaveAttribute('data-selected', 'true');
  expect(errors).toEqual([]);
});

test('依大小多切：雜訊圖每一塊都小於上限、拼回去逐像素相同（F32）', async ({ page }) => {
  const errors = await open(page);
  const W = 1500;
  const H = 900;
  const rgba = noiseRgba(W, H, 7);
  await loadImage(page, file('noise.png', await png(W, H, rgba)));
  await expect(page.getByTestId('plan-summary')).toContainText('共 4 塊');
  await split(page, 120_000);
  await expect(page.getByTestId('refined')).toContainText('有塊超過 1,000 KB，自動多切成');
  const rows = await page.getByTestId('tile-row').count();
  expect(rows).toBeGreaterThan(4);
  const text = await listText(page);
  const zip = await download(page, () => page.getByRole('button', { name: '下載 ZIP' }).click());
  const entries = unzipSync(zip.bytes);
  const tiles = Object.keys(entries).filter((n) => n.endsWith('.png'));
  expect(tiles).toHaveLength(rows);
  for (const k of tiles) expect(entries[k].length).toBeLessThan(1_000_000);
  const whole = reassemble(entries, text, 1512, 912);
  expect(Buffer.from(crop(whole, 1512, W, H)).equals(Buffer.from(rgba))).toBe(true);
  expect(errors).toEqual([]);
});

/* ---------- 動圖、JPG、WebP ---------- */

test('APNG：每一塊的格數、延遲、播放次數照原檔，每一格逐像素相同（F43）', async ({ page }) => {
  const errors = await open(page);
  const W = 500;
  const H = 300;
  const frames = [mapRgba(W, H), noiseRgba(W, H, 3), mapRgba(W, H, false)];
  const enc = new ApngEncoder({ width: W, height: H, fps: 30, plays: 2, mergeIdentical: false });
  await enc.addFrame(frames[0], 1);
  await enc.addFrame(frames[1], 2);
  await enc.addFrame(frames[2], 15);
  const apng = Buffer.from((await enc.finish()).bytes);
  await loadImage(page, file('anim.png', apng));
  await expect(page.getByTestId('image-info')).toContainText('APNG（3 格、0.60 秒）');
  /* 每塊 240 × 240 以內 */
  await page.getByRole('spinbutton', { name: '寬', exact: true }).fill('240');
  await page.getByRole('spinbutton', { name: '高', exact: true }).fill('240');
  await page.getByRole('spinbutton', { name: '高', exact: true }).blur();
  await expect(page.getByTestId('plan-summary')).toContainText('依尺寸切成 2 列 × 3 欄');
  await split(page);
  const text = await listText(page);
  const zip = await download(page, () => page.getByRole('button', { name: '下載 ZIP' }).click());
  const entries = unzipSync(zip.bytes);
  const tiles = Object.keys(entries).filter((n) => n.endsWith('.png'));
  expect(tiles).toHaveLength(6);
  for (const k of tiles) {
    const d = decodeApng(entries[k], { minDelayMs: 0 });
    expect(d.format).toBe('apng');
    expect(d.loops).toBe(2);
    expect(d.frames.map((f) => f.delayMs)).toEqual([1000 / 30, 2000 / 30, 500]);
  }
  for (let f = 0; f < 3; f++) {
    const whole = reassemble(entries, text, 504, 312, f);
    expect(
      Buffer.from(crop(whole, 504, W, H)).equals(Buffer.from(frames[f])),
      `第 ${f + 1} 格`,
    ).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('JPG 存成 JPG、動態 WebP 存成動態 WebP（格數與毫秒數）；動圖不能選 JPG（F40、F41、F43）', async ({
  page,
}) => {
  const errors = await open(page);
  /* 瀏覽器做一張 JPG 與兩格 WebP 的影像 */
  const made = await page.evaluate(async () => {
    const draw = (w: number, h: number, hue: number) => {
      const c = new OffscreenCanvas(w, h);
      const ctx = c.getContext('2d') as OffscreenCanvasRenderingContext2D;
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, `hsl(${hue} 80% 50%)`);
      g.addColorStop(1, `hsl(${hue + 120} 80% 50%)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      return c;
    };
    const bytes = async (b: Blob) => Array.from(new Uint8Array(await b.arrayBuffer()));
    return {
      jpg: await bytes(
        await draw(1600, 900, 10).convertToBlob({ type: 'image/jpeg', quality: 0.9 }),
      ),
      w1: await bytes(await draw(400, 200, 30).convertToBlob({ type: 'image/webp', quality: 1 })),
      w2: await bytes(await draw(400, 200, 200).convertToBlob({ type: 'image/webp', quality: 1 })),
    };
  });
  await loadImage(page, file('photo.jpg', Buffer.from(made.jpg), 'image/jpeg'));
  await expect(page.getByTestId('image-info')).toContainText('1,600 × 900 px｜JPG');
  await split(page);
  const zip = await download(page, () => page.getByRole('button', { name: '下載 ZIP' }).click());
  const entries = unzipSync(zip.bytes);
  const jpgs = Object.keys(entries).filter((n) => n.endsWith('.jpg'));
  expect(jpgs).toEqual(['photo_01.jpg', 'photo_02.jpg', 'photo_03.jpg', 'photo_04.jpg']);
  for (const k of jpgs) {
    expect([entries[k][0], entries[k][1]]).toEqual([0xff, 0xd8]);
    expect(entries[k].length).toBeLessThan(1_000_000);
  }
  /* 動態 WebP（兩格：120 ms、480 ms，播放 3 次） */
  const webp = assembleAnimatedWebp({
    width: 400,
    height: 200,
    loops: 3,
    hasAlpha: false,
    frames: [
      {
        x: 0,
        y: 0,
        w: 400,
        h: 200,
        durationMs: 120,
        bitstream: frameBitstream(new Uint8Array(made.w1)),
      },
      {
        x: 0,
        y: 0,
        w: 400,
        h: 200,
        durationMs: 480,
        bitstream: frameBitstream(new Uint8Array(made.w2)),
      },
    ],
  });
  await loadImage(page, file('anim.webp', Buffer.from(webp), 'image/webp'));
  await expect(page.getByTestId('image-info')).toContainText('動態 WebP（無損，2 格、0.60 秒）');
  await expect(page.getByRole('radio', { name: 'JPG', exact: true })).toBeDisabled();
  await page.getByRole('spinbutton', { name: '寬', exact: true }).fill('240');
  await page.getByRole('spinbutton', { name: '寬', exact: true }).blur();
  await split(page);
  const zip2 = await download(page, () => page.getByRole('button', { name: '下載 ZIP' }).click());
  const e2 = unzipSync(zip2.bytes);
  const webps = Object.keys(e2).filter((n) => n.endsWith('.webp'));
  expect(webps).toEqual(['anim_01.webp', 'anim_02.webp']);
  for (const k of webps) {
    const info = parseWebpInfo(e2[k]);
    expect(info.animated).toBe(true);
    expect(info.loops).toBe(3);
    expect(info.frames.map((f) => f.durationMs)).toEqual([120, 480]);
  }
  expect(errors).toEqual([]);
});

/* ---------- 房間 ZIP ---------- */

test('房間 ZIP：新的場景（共用標記）與螢幕面板的位置、大小、圖片（F50～F52）', async ({ page }) => {
  const errors = await open(page);
  await loadImage(page, file('地下城.png', await png(1000, 500, mapRgba(1000, 500))));
  await page.getByRole('spinbutton', { name: '寬', exact: true }).fill('480');
  await page.getByRole('spinbutton', { name: '寬', exact: true }).blur();
  await split(page);
  const text = await listText(page);
  const lines = text.split('\n').filter((l) => /^\d+ {2}/.test(l));
  expect(lines).toHaveLength(3);
  const want = lines.map((l) => {
    const m = /X (-?[\d.]+) {2}Y (-?[\d.]+) {2}寬 ([\d.]+) {2}高 ([\d.]+)/.exec(l);
    return { x: Number(m?.[1]), y: Number(m?.[2]), width: Number(m?.[3]), height: Number(m?.[4]) };
  });
  const tiles = unzipSync(
    (await download(page, () => page.getByRole('button', { name: '下載 ZIP' }).click())).bytes,
  );
  const tileBytes = Object.keys(tiles)
    .filter((n) => n.endsWith('.png'))
    .map((n) => tiles[n]);
  const check = async (kind: 'scene' | 'panels') => {
    const room = await download(page, () =>
      page.getByRole('button', { name: '下載房間 ZIP' }).click(),
    );
    expect(room.name).toBe('地下城_房間.zip');
    const entries = unzipSync(room.bytes);
    const data = JSON.parse(strFromU8(entries['__data.json']));
    expect(data.entities.room).toEqual({});
    expect(Object.keys(entries)).toContain('.token');
    const list =
      kind === 'scene'
        ? Object.values(
            (Object.values(data.entities.scenes)[0] as { markers: Record<string, unknown> })
              .markers,
          )
        : Object.values(data.entities.items);
    expect(list).toHaveLength(3);
    (list as Record<string, unknown>[]).forEach((o, i) => {
      expect(o).toMatchObject({ ...want[i], z: 0, locked: true, freezed: true });
      expect(Buffer.from(entries[o.imageUrl as string]).equals(Buffer.from(tileBytes[i]))).toBe(
        true,
      );
    });
    return data;
  };
  const scene = await check('scene');
  expect(Object.values(scene.entities.scenes)[0]).toMatchObject({
    name: '地下城',
    fieldWidth: 42,
    fieldHeight: 22,
  });
  await page.getByRole('radio', { name: '螢幕面板', exact: true }).click();
  /* 放法不影響切割的結果 */
  await expect(page.getByTestId('results')).toBeVisible();
  const panels = await check('panels');
  expect(Object.keys(panels.entities.scenes)).toHaveLength(0);
  expect(errors).toEqual([]);
});

/* ---------- 存檔、復原、失效 ---------- */

test('復原、結果失效、自動儲存：重新整理後圖片與設定還在、可以再切（F04、F06、F33）', async ({
  page,
}) => {
  const errors = await open(page);
  await loadImage(page, file('map.png', await png(1300, 700, mapRgba(1300, 700))));
  const cell = page.getByRole('spinbutton', { name: '1 格＝' });
  await cell.fill('50');
  await cell.blur();
  await expect(page.getByTestId('plan-summary')).toHaveText(
    '依尺寸切成 1 列 × 2 欄，共 2 塊；盤面上 26 × 14 格',
  );
  await page.keyboard.press('Control+z');
  await expect(cell).toHaveValue('24');
  await page.keyboard.press('Control+Shift+z');
  await expect(cell).toHaveValue('50');
  await split(page);
  /* 只改位置與檔名開頭：結果照樣有效 */
  await page.getByRole('radio', { name: '自訂左上角' }).click();
  await expect(page.getByTestId('results')).toBeVisible();
  expect(await listText(page)).toContain('01  map_01.png  X 0  Y 0  寬 13  高 14');
  await page.getByRole('textbox', { name: '檔名開頭' }).fill('村');
  await page.getByRole('textbox', { name: '檔名開頭' }).blur();
  expect(await listText(page)).toContain('01  村_01.png');
  /* 改上限：結果失效 */
  const kb = page.getByRole('spinbutton', { name: '檔案大小未滿' });
  await kb.fill('900');
  await kb.blur();
  await expect(page.getByTestId('stale')).toHaveText('設定改了，請重新切割。');
  await expect(page.getByRole('button', { name: '下載 ZIP' })).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: '回到預設（1280 × 720、未滿 1,000 KB）' }),
  ).toBeVisible();
  /* 重新整理 */
  await page.reload();
  await expect(page.getByTestId('image-info')).toContainText('map.png');
  await expect(cell).toHaveValue('50');
  const s = await stored(page);
  expect(s.settings).toMatchObject({ limit: { kb: 900 }, board: { cellPx: 50, origin: 'custom' } });
  expect(s.image).toMatchObject({ name: 'map.png', width: 1300, height: 700, kind: 'png' });
  await expect(page.getByTestId('split')).toBeEnabled();
  await split(page);
  await expect(page.getByTestId('tile-row')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('專案檔：存成 ZIP（設定＋圖片）、重設、開啟還原；缺圖片的不套用（F05）', async ({ page }) => {
  const errors = await open(page);
  const bytes = await png(300, 200, mapRgba(300, 200));
  await loadImage(page, file('room.png', bytes));
  await page.getByRole('radio', { name: 'JPG', exact: true }).click();
  await page.getByRole('button', { name: '專案' }).click();
  const proj = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  expect(proj.name).toMatch(/^image-split.*\.zip$/);
  const entries = unzipSync(proj.bytes);
  const project = JSON.parse(strFromU8(entries['project.json']));
  expect(project.tool).toBe('image-split');
  expect(project.data.settings.output.format).toBe('jpeg');
  const id = project.data.image.id;
  expect(Buffer.from(entries[`files/${id}.png`]).equals(bytes)).toBe(true);
  /* 重設 */
  await page.getByRole('button', { name: '專案' }).click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await expect(page.getByTestId('image-area')).toHaveAttribute('data-state', 'empty');
  const openZip = async (name: string, zip: Uint8Array) => {
    await page.getByRole('button', { name: '專案' }).click();
    await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
    await (await chooser).setFiles(file(name, Buffer.from(zip), 'application/zip'));
  };
  await openZip('back.zip', proj.bytes);
  await expect(toast(page, /已開啟專案檔/)).toBeVisible();
  await expect(page.getByTestId('image-info')).toContainText('300 × 200 px');
  await expect(page.getByRole('radio', { name: 'JPG', exact: true })).toBeChecked();
  await split(page);
  /* 缺圖片：不套用 */
  const missing = {
    ...project,
    data: { ...project.data, image: { ...project.data.image, id: 'nothere123' } },
  };
  await openZip('missing.zip', zipSync({ 'project.json': strToU8(JSON.stringify(missing)) }));
  await expect(page.getByText('專案檔裡沒有圖片，或圖片讀不了。').first()).toBeVisible();
  expect((await stored(page)).image.id).toBe(id);
  expect(errors).toEqual([]);
});

/* ---------- 驗證後的修正 ---------- */

test('驗證後的修正：有圖時 Ctrl＋V 貼上換圖（可以復原、文字欄裡不搶）；1 格比上限大時不畫切線、沒有錯誤', async ({
  page,
}) => {
  const errors = await open(page);
  await loadImage(page, file('第一張.png', await png(300, 200, mapRgba(300, 200))));
  const second = await png(120, 90, mapRgba(120, 90, false));
  /** 在 target（null＝整頁）送出一個帶圖片檔的貼上事件，回傳有沒有被攔下 */
  const pasteFile = (selector: string | null) =>
    page.evaluate(
      ({ bytes, selector }) => {
        const dt = new DataTransfer();
        dt.items.add(new File([new Uint8Array(bytes)], '貼上的.png', { type: 'image/png' }));
        dt.setData('text/plain', '文字');
        const ev = new ClipboardEvent('paste', {
          clipboardData: dt,
          bubbles: true,
          cancelable: true,
        });
        (selector ? document.querySelector(selector) : document.body)?.dispatchEvent(ev);
        return ev.defaultPrevented;
      },
      { bytes: Array.from(second), selector },
    );
  /* 焦點在文字欄：貼上照舊是文字，不換圖 */
  const prefix = page.getByRole('textbox', { name: '檔名開頭' });
  await prefix.focus();
  await prefix.evaluate((el) => el.setAttribute('data-paste-target', ''));
  expect(await pasteFile('[data-paste-target]')).toBe(false);
  await prefix.blur();
  /* 整頁的貼上：換圖，可以復原 */
  expect(await pasteFile(null)).toBe(true);
  await expect(page.getByTestId('image-info')).toContainText('貼上的.png', { timeout: 30_000 });
  await expect(page.getByTestId('image-info')).toContainText('120 × 90 px');
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('image-info')).toContainText('第一張.png');
  await expect(page.getByTestId('image-info')).toContainText('300 × 200 px');
  /* 1 格比每塊的上限大 */
  await page.getByRole('spinbutton', { name: '寬', exact: true }).fill('64');
  await page.getByRole('spinbutton', { name: '寬', exact: true }).blur();
  const cell = page.getByRole('spinbutton', { name: '1 格＝' });
  await cell.fill('100');
  await cell.blur();
  await expect(page.getByTestId('plan-summary')).toHaveText(
    '1 格比每塊的上限還大，切不了：請把 1 格改小或把上限改大。',
  );
  await expect(page.getByTestId('split')).toBeDisabled();
  await expect(page.getByTestId('preview').locator('svg')).toHaveCount(0);
  await cell.fill('512');
  await cell.blur();
  await page.getByRole('spinbutton', { name: '高', exact: true }).fill('64');
  await page.getByRole('spinbutton', { name: '高', exact: true }).blur();
  await expect(page.getByTestId('split')).toBeDisabled();
  /* 改回來：切線又出現 */
  await cell.fill('24');
  await cell.blur();
  await expect(page.getByTestId('split')).toBeEnabled();
  await expect(page.getByTestId('preview').locator('svg')).toHaveCount(1);
  expect(errors).toEqual([]);
});

/* ---------- 版面 ---------- */

test('窄畫面沒有橫向捲動；1280 與 390 的視覺基準（F60）', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-09T10:00:00+08:00'));
  const errors = await open(page);
  await noHorizontalScroll(page);
  await loadImage(page, file('城鎮地圖.png', await png(2000, 1100, mapRgba(2000, 1100))));
  await split(page);
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot('image-split-1280.png', { fullPage: true });
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await noHorizontalScroll(page);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot('image-split-390.png', { fullPage: true });
  expect(errors).toEqual([]);
});

/* ---------- 大圖 ---------- */

test(
  '8,000 × 8,000 的地圖：時間與記憶體（@serial）',
  { tag: '@serial' },
  async ({ page }, info) => {
    test.setTimeout(600_000);
    const errors = await open(page);
    const W = 8000;
    const H = 8000;
    const rgba = mapRgba(W, H, false);
    const bytes = await png(W, H, rgba);
    const t0 = Date.now();
    await loadImage(page, file('big.png', bytes), 120_000);
    await expect(page.getByTestId('plan-summary')).toBeVisible({ timeout: 120_000 });
    await expect(page.getByTestId('split')).toBeEnabled({ timeout: 120_000 });
    const t1 = Date.now();
    await split(page, 480_000);
    const t2 = Date.now();
    const heap = await page.evaluate(
      () =>
        (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
          ?.usedJSHeapSize ?? 0,
    );
    const text = await listText(page);
    const zip = await download(page, () => page.getByRole('button', { name: '下載 ZIP' }).click());
    const entries = unzipSync(zip.bytes);
    const tiles = Object.keys(entries).filter((n) => n.endsWith('.png'));
    for (const k of tiles) expect(entries[k].length).toBeLessThan(1_000_000);
    const whole = reassemble(entries, text, 8016, 8016);
    expect(Buffer.from(crop(whole, 8016, W, H)).equals(Buffer.from(rgba))).toBe(true);
    info.annotations.push({
      type: '量測',
      description: `原檔 ${(bytes.length / 1e6).toFixed(1)} MB；讀入 ${((t1 - t0) / 1000).toFixed(1)} 秒、切割 ${((t2 - t1) / 1000).toFixed(1)} 秒；${tiles.length} 塊；切完的 JS heap ${(heap / 1e6).toFixed(0)} MB`,
    });
    console.log(info.annotations.at(-1)?.description);
    expect(errors).toEqual([]);
  },
);
