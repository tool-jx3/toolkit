/**
 * 房間版面設計的房間 ZIP（第二批，規格 F100～F122、D26～D35）的端對端測試：
 * - 預設版面：匯出前的檢查表、下載、checkRoomZip 讀回來、只用本站驗證過的欄位值；
 * - 時間帶的場景組（一開始的場景）、探索地圖場景（補透明邊、只在地圖的部件、封面的裝飾）；
 * - PNG 格式（照片 JPEG）；加圖後馬上建立要等存檔、動態 PNG 原樣；窄畫面沒有橫向捲動。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { checkRoomZip } from '../../src/ccfolia';
import { ApngEncoder } from '../../src/core/encode/apng';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { waitForFileChooser } from '../helpers/fileChooser';

const URL = `/${outputDir(getTool('room-layout') ?? { id: 'room-layout', status: 'next' })}/`;

type Json = Record<string, unknown> & {
  // biome-ignore lint/suspicious/noExplicitAny: 讀回來的房間資料
  entities: any;
  resources: Record<string, { type: string }>;
};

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
  await expect(page.getByRole('heading', { level: 1, name: '房間版面設計' })).toBeVisible();
  return errors;
}

const btn = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });

function stripes(w: number, h: number, a: [number, number, number], b: [number, number, number]) {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const c = Math.floor(x / 40) % 3 === 0 ? b : a;
      out.set([c[0], c[1], c[2], 255], o);
    }
  return out;
}

const pngFile = async (name: string, w: number, h: number, rgba: Uint8Array) => ({
  name,
  mimeType: 'image/png',
  buffer: Buffer.from(await encodePng(rgba, w, h)),
});

/** 建立房間 ZIP，等檢查表出來 */
async function buildZip(page: Page) {
  await page.getByTestId('build-zip').click();
  await expect(page.getByTestId('zip-summary')).toBeVisible({ timeout: 60_000 });
}

/** 下載並解開；checkRoomZip 讀回來 */
async function downloadZip(page: Page) {
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('download-zip').click(),
  ]);
  const bytes = new Uint8Array(readFileSync((await dl.path()) as string));
  const check = await checkRoomZip(bytes);
  const files = unzipSync(bytes);
  const data = JSON.parse(strFromU8(files['__data.json'])) as Json;
  return { name: dl.suggestedFilename(), bytes, check, files, data };
}

/** 在頁面裡解碼一張圖：寬高與幾個點的不透明度 */
async function decode(page: Page, bytes: Uint8Array, mime: string, points: [number, number][]) {
  return page.evaluate(
    async ({ b64, mime, points }) => {
      const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bmp = await createImageBitmap(new Blob([raw], { type: mime }));
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = c.getContext('2d') as OffscreenCanvasRenderingContext2D;
      ctx.drawImage(bmp, 0, 0);
      const alpha = points.map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[3]);
      return { width: bmp.width, height: bmp.height, alpha };
    },
    { b64: Buffer.from(bytes).toString('base64'), mime, points },
  );
}

const values = <T>(o: Record<string, T>) => Object.values(o);

test('預設版面的房間 ZIP：檢查表、下載、讀回來、只用驗證過的值（F100～F106、F110）', async ({
  page,
}) => {
  const errors = await open(page);
  const items = JSON.parse(
    (await page.getByTestId('room-board').getAttribute('data-items')) ?? '[]',
  );
  await buildZip(page);
  const summary = page.getByTestId('zip-summary');
  await expect(summary).toContainText('螢幕面板11');
  await expect(summary).toContainText('共用標記0');
  await expect(summary).toContainText('場景沒有（只有房間本身）');
  await expect(summary).toContainText('通過');
  await expect(page.getByTestId('zip-notes')).toContainText('沒有前景圖');
  await expect(page.getByTestId('zip-rows').locator('tr')).toHaveCount(12);
  const z = await downloadZip(page);
  expect(z.name).toMatch(/^房間版面_\d{8}\.zip$/);
  expect(z.check).toMatchObject({ ok: true, sceneCount: 0, imageCount: 12 });
  expect(Object.keys(z.files).slice(0, 2)).toEqual(['__data.json', '.token']);
  expect(strFromU8(z.files['.token'])).toMatch(/^0\.[0-9a-f]{64}$/);
  const room = z.data.entities.room;
  expect([room.fieldWidth, room.fieldHeight, room.fieldObjectFit, room.sceneId]).toEqual([
    48,
    27,
    'cover',
    null,
  ]);
  expect(room.foregroundUrl).toBeNull();
  expect(z.data.resources[room.backgroundUrl].type).toBe('image/webp');
  const panels = values<Record<string, unknown>>(z.data.entities.items).sort(
    (a, b) => (a.order as number) - (b.order as number),
  );
  expect(panels.map((p) => p.order)).toEqual(Array.from({ length: 11 }, (_, i) => i + 1));
  for (const p of panels) {
    expect(p.type).toBe('object');
    expect(typeof p.imageUrl).toBe('string');
  }
  /* 標題與外框的位置＝預覽上的部件；規則帶一項一張 */
  const title = items.find((i: { kind: string }) => i.kind === 'title');
  const frame = items.find((i: { kind: string }) => i.kind === 'frame');
  expect([panels[0].x, panels[0].y, panels[0].width, panels[0].height]).toEqual(title.rect);
  expect([panels[10].x, panels[10].y, panels[10].width, panels[10].height]).toEqual(frame.rect);
  expect(panels.slice(1, 7).map((p) => [p.x, p.width])).toEqual([
    [-24, 8],
    [-16, 8],
    [-8, 8],
    [0, 8],
    [8, 8],
    [16, 8],
  ]);
  /* 裝飾固定＝locked；立繪位（只固定大小）＝freezed（同 cross-section、image-split） */
  expect(panels.map((p) => p.freezed)).toEqual([
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    false,
    true,
    true,
    false,
  ]);
  expect(panels.map((p) => p.locked)).toEqual([
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    true,
    false,
    false,
    true,
  ]);
  /* 透明備忘：1 × 1 的透明 PNG */
  const memo = panels[7];
  expect(z.data.resources[memo.imageUrl as string].type).toBe('image/png');
  const clear = await decode(page, z.files[memo.imageUrl as string], 'image/png', [[0, 0]]);
  expect(clear).toEqual({ width: 1, height: 1, alpha: [0] });
  /* 外框 1920 × 1080、標題 2 倍（48 px） */
  const frameImg = await decode(page, z.files[panels[10].imageUrl as string], 'image/webp', [
    [960, 540],
    [5, 5],
  ]);
  expect([frameImg.width, frameImg.height]).toEqual([1920, 1080]);
  expect(frameImg.alpha).toEqual([0, 255]);
  const titleImg = await decode(page, z.files[panels[0].imageUrl as string], 'image/webp', []);
  expect([titleImg.width, titleImg.height]).toEqual([48 * 48, 7 * 48]);
  for (const [name, data] of Object.entries(z.files)) {
    if (name.endsWith('.webp') || name.endsWith('.png'))
      expect(data.length).toBeLessThan(1_000_000);
  }
  const json = strFromU8(z.files['__data.json']);
  expect(json).not.toContain('"plane"');
  expect(json).not.toContain('"contain"');
  expect(json).not.toContain('"imageUrl":null');
  /* 2 倍關掉時標題是每格 24 px */
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('zip-summary')).toHaveCount(0);
  await page.getByRole('switch', { name: '文字與介面部件 2 倍（每格 48 px）' }).click();
  await buildZip(page);
  await expect(page.getByTestId('zip-rows')).toContainText('1152 × 168');
  expect(errors).toEqual([]);
});

test('場景：時間帶的場景組、一開始的場景、探索地圖場景（F113～F122）', async ({ page }) => {
  const errors = await open(page);
  /* 前景圖 */
  const fgChooser = await waitForFileChooser(page, () =>
    page.getByRole('button', { name: '選擇照片' }).first().click(),
  );
  await fgChooser.setFiles(
    await pngFile('前景.png', 960, 540, stripes(960, 540, [40, 60, 120], [230, 140, 40])),
  );
  await expect(page.getByTestId('fg-photo-info')).toContainText('前景.png', { timeout: 30_000 });
  /* 時間帶：黃昏、深夜；一開始用深夜 */
  const bands = page.getByTestId('band-scenes');
  await bands.getByRole('checkbox', { name: '黃昏' }).click();
  await bands.getByRole('checkbox', { name: '深夜' }).click();
  await page.getByRole('combobox', { name: '一開始的場景' }).click();
  await page.getByRole('option', { name: '深夜', exact: true }).click();
  await expect(page.getByTestId('scene-count')).toHaveText('匯出時共 3 個場景');
  /* 探索地圖：直長的圖 → 寬 36 格、高照比例；改成 36 × 27，四周補透明 */
  await page.getByRole('switch', { name: '加探索地圖場景' }).click();
  const mapChooser = await waitForFileChooser(page, () => btn(page, '選擇地圖圖片').click());
  await mapChooser.setFiles(
    await pngFile('地圖.png', 400, 1200, stripes(400, 1200, [220, 220, 200], [60, 60, 60])),
  );
  await expect(page.getByTestId('map-image-info')).toContainText('地圖.png');
  await expect(page.getByRole('spinbutton', { name: '地圖高' })).toHaveValue('108');
  await page.getByRole('spinbutton', { name: '地圖高' }).fill('27');
  await page.getByRole('spinbutton', { name: '地圖高' }).press('Enter');
  await expect(page.getByTestId('scene-count')).toHaveText('匯出時共 4 個場景');
  /* 第一個規則以外的部件：把標題改成只在地圖場景 */
  await tab(page, '圖層').click();
  await page.getByTestId('layer-list').getByRole('button', { name: /標題/ }).first().click();
  await page.getByRole('combobox', { name: '出現的場景' }).click();
  await page.getByRole('option', { name: '只在地圖場景' }).click();

  await buildZip(page);
  await expect(page.getByTestId('zip-summary')).toContainText('一開始的場景深夜');
  const z = await downloadZip(page);
  expect(z.check).toMatchObject({ ok: true, sceneCount: 4 });
  const scenes = values<Record<string, unknown>>(z.data.entities.scenes).sort(
    (a, b) => (a.order as number) - (b.order as number),
  );
  expect(
    scenes.map((s) => [
      s.name,
      s.order,
      s.fieldWidth,
      s.fieldHeight,
      s.fieldObjectFit,
      s.displayGrid,
      Object.keys(s.markers as object).length,
    ]),
  ).toEqual([
    ['封面', 1, 48, 27, 'cover', false, 3],
    ['黃昏', 2, 48, 27, 'cover', false, 3],
    ['深夜', 3, 48, 27, 'cover', false, 3],
    ['探索地圖', 4, 36, 27, 'cover', true, 1],
  ]);
  const room = z.data.entities.room;
  const start = z.data.entities.scenes[room.sceneId];
  expect(start.name).toBe('深夜');
  expect(room.foregroundUrl).toBe(start.foregroundUrl);
  expect(new Set(scenes.map((s) => s.foregroundUrl)).size).toBe(4);
  /* 房間的共用標記＝封面的（外框、兩個立繪位）；同一個部件在每個場景用同一個 id */
  expect(Object.keys(room.markers).sort()).toEqual(Object.keys(scenes[0].markers as object).sort());
  expect(Object.keys(scenes[1].markers as object).sort()).toEqual(Object.keys(room.markers).sort());
  /* 地圖：1600 × 1200（盤面 36 × 27 的比例），左右透明、中間是地圖 */
  const map = await decode(page, z.files[scenes[3].foregroundUrl as string], 'image/webp', [
    [20, 600],
    [800, 600],
    [1580, 600],
  ]);
  expect([map.width, map.height]).toEqual([1600, 1200]);
  expect(map.alpha).toEqual([0, 255, 0]);
  /* 螢幕面板：規則帶 6 項、透明備忘（所有場景） */
  expect(values(z.data.entities.items)).toHaveLength(7);
  const json = strFromU8(z.files['__data.json']);
  expect(json).not.toContain('"contain"');
  expect(errors).toEqual([]);
});

test('PNG 格式：部件 PNG、照片 JPEG；加圖後馬上建立也收進去；動態 PNG 原樣（F101、F107～F109）', async ({
  page,
}) => {
  const errors = await open(page);
  await page.getByRole('radio', { name: 'PNG（照片用 JPEG）' }).click();
  await page.getByRole('radio', { name: '照片', exact: true }).click();
  const bg = await waitForFileChooser(page, () =>
    page.getByRole('button', { name: '選擇照片' }).nth(1).click(),
  );
  await bg.setFiles(
    await pngFile('背景.png', 640, 360, stripes(640, 360, [90, 30, 30], [10, 10, 10])),
  );
  await expect(page.getByTestId('bg-photo-info')).toContainText('背景.png', { timeout: 30_000 });
  /* 動態 PNG：加進去後馬上按建立 */
  const enc = new ApngEncoder({ width: 96, height: 72, fps: 10, plays: 0, mergeIdentical: false });
  await enc.addFrame(stripes(96, 72, [200, 40, 40], [20, 20, 20]), 1);
  await enc.addFrame(stripes(96, 72, [40, 200, 40], [20, 20, 20]), 1);
  const apng = Buffer.from((await enc.finish()).bytes);
  await tab(page, '部件').click();
  const chooser = await waitForFileChooser(page, () => btn(page, '選擇圖片').click());
  await chooser.setFiles({ name: '閃爍.png', mimeType: 'image/png', buffer: apng });
  await page.getByTestId('build-zip').click();
  await expect(page.getByTestId('zip-summary')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('zip-rows')).toContainText('閃爍（動態 PNG）');
  const z = await downloadZip(page);
  expect(z.check.ok).toBe(true);
  const types = new Set(values(z.data.resources).map((r) => r.type));
  expect([...types].sort()).toEqual(['image/jpeg', 'image/png']);
  expect(z.data.resources[z.data.entities.room.backgroundUrl].type).toBe('image/jpeg');
  /* 動態 PNG 逐位元組相同 */
  const raw = Object.entries(z.files).find(
    ([, data]) => Buffer.compare(Buffer.from(data), apng) === 0,
  );
  expect(raw?.[0]).toMatch(/^[0-9a-f]{64}\.png$/);
  expect(errors).toEqual([]);
});

test('地圖等照片壓到 1 MB 以下：品質由高往低試、再縮小（F104、F118）', async ({ page }) => {
  const errors = await open(page);
  let seed = 11;
  const rgba = new Uint8Array(1600 * 1200 * 4);
  for (let i = 0; i < rgba.length; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    rgba[i] = (i & 3) === 3 ? 255 : seed >>> 24;
  }
  const map = await pngFile('雜訊地圖.png', 1600, 1200, rgba);
  expect(map.buffer.length).toBeGreaterThan(5_000_000);
  await page.getByRole('switch', { name: '加探索地圖場景' }).click();
  const chooser = await waitForFileChooser(page, () => btn(page, '選擇地圖圖片').click());
  await chooser.setFiles(map);
  await expect(page.getByTestId('map-image-info')).toContainText('雜訊地圖.png');
  await buildZip(page);
  const row = page.locator('[data-zip-row="map"]');
  await expect(row).toContainText('探索地圖（36 × 27 格）');
  const text = (await row.textContent()) ?? '';
  /* 1600 × 1200 的雜訊：品質 90～55 都超過，縮成 ×0.78 再試 */
  expect(text).toContain('1248 × 936');
  expect(text).toContain('縮小過');
  const z = await downloadZip(page);
  const scene = Object.values(
    z.data.entities.scenes as Record<string, { foregroundUrl: string }>,
  )[1];
  expect(z.files[scene.foregroundUrl].length).toBeLessThan(1_000_000);
  expect(errors).toEqual([]);
});

test('原圖比格數大的圖片部件也壓到 1 MB 以下（每格 24 px 也一樣；WebP 與 PNG）（F104）', async ({
  page,
}) => {
  test.slow();
  const errors = await open(page);
  /* 2400 × 1600 的雜訊：加進來是 80 × 54 格（50 格以上 → 每格 24 px） */
  let seed = 5;
  const rgba = new Uint8Array(2400 * 1600 * 4);
  for (let i = 0; i < rgba.length; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    rgba[i] = (i & 3) === 3 ? 255 : seed >>> 24;
  }
  await tab(page, '部件').click();
  const chooser = await waitForFileChooser(page, () => btn(page, '選擇圖片').click());
  await chooser.setFiles(await pngFile('雜訊大圖.png', 2400, 1600, rgba));
  for (const format of ['WebP（建議）', 'PNG（照片用 JPEG）']) {
    await page.getByRole('radio', { name: format }).click();
    await buildZip(page);
    const row = page
      .getByTestId('zip-rows')
      .locator('tr')
      .filter({ hasText: '雜訊大圖（80 × 54 格）' });
    await expect(row).toContainText('每格 24 px');
    await expect(row).toContainText('縮小過');
    await expect(row).not.toContainText('1 MB 以上');
    const z = await downloadZip(page);
    expect(z.check.ok).toBe(true);
    const panel = Object.values(
      z.data.entities.items as Record<string, { width: number; imageUrl: string }>,
    ).find((p) => p.width === 80);
    expect(z.files[panel?.imageUrl as string].length, format).toBeLessThan(950_000);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('zip-summary')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

for (const width of [390, 320]) {
  test(`${width} 寬：場景與房間 ZIP 沒有橫向捲動（F04）`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const errors = await open(page);
    await page.getByRole('switch', { name: '加探索地圖場景' }).click();
    await expect(page.getByRole('textbox', { name: '場景名稱' })).toBeVisible();
    await buildZip(page);
    const [sw, cw] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect(sw).toBeLessThanOrEqual(cw);
    expect(errors).toEqual([]);
  });
}
