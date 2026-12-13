/**
 * 房間版面設計（建置產物 next/room-layout/）的端對端測試：
 * - 開頁沒有錯誤、頁尾只有靈感來源、預設的 16:9 寬窗（48×27、2 人）與安全範圍的讀數；
 * - 骨架與窗、人數（一對一／2 人／4 人與先隱藏待機／不限人數）、換骨架保留自己加的部件與標題；
 * - 主題與外框樣式、強調色；前景圖自動壓小、自動配色三組（對比 ≥ 4.5）；時間帶；
 * - 內建部件 9 種、圖片與 APNG（原樣保留、不翻轉）、挖出前景窗的洞（0 px 對齊、翻轉也算）；
 * - 預覽上拖曳移動、控制點改大小、框選、方向鍵、Delete、復原；圖層的顯示切換；
 * - CCFOLIA 介面遮擋（估計）：畫面切換、手機的安全範圍；
 * - PNG（大小、2 倍）、專案檔（JSON／有圖時 ZIP）、原作的作業檔；
 * - 390／360／320 寬沒有橫向捲動。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { decodeApng, decodePng } from '../../src/core/decode/png';
import { ApngEncoder } from '../../src/core/encode/apng';
import { encodePng } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { waitForFileChooser } from '../helpers/fileChooser';

const URL = `/${outputDir(getTool('room-layout') ?? { id: 'room-layout', status: 'next' })}/`;

interface ItemSummary {
  id: string;
  kind: string;
  name: string;
  rect: [number, number, number, number];
  z: number;
  active: boolean;
  tag?: string;
  style?: string;
  flip?: string;
}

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
const board = (page: Page) => page.getByTestId('room-board');
const toast = (page: Page, text: string | RegExp) =>
  page.getByRole('region', { name: /^通知/ }).getByText(text);

async function items(page: Page): Promise<ItemSummary[]> {
  return JSON.parse((await board(page).getAttribute('data-items')) ?? '[]');
}
const kinds = async (page: Page) => (await items(page)).map((i) => i.kind).sort();

async function rects(page: Page): Promise<Record<string, [number, number, number, number]>> {
  await expect(board(page)).toHaveAttribute('data-rects', /\{/);
  return JSON.parse((await board(page).getAttribute('data-rects')) ?? '{}');
}

/** 畫布上某個部件的中央（頁面座標） */
async function centerOf(page: Page, id: string, fx = 0.5, fy = 0.5) {
  const canvas = board(page).locator('canvas').first();
  const box = await canvas.boundingBox();
  const r = (await rects(page))[id];
  if (!box || !r) throw new Error(`找不到 ${id}`);
  return { x: box.x + r[0] + r[2] * fx, y: box.y + r[1] + r[3] * fy };
}

async function download(page: Page, click: () => Promise<unknown>) {
  const [dl] = await Promise.all([page.waitForEvent('download'), click()]);
  const bytes = new Uint8Array(readFileSync((await dl.path()) as string));
  return { name: dl.suggestedFilename(), bytes };
}

const pngSize = (b: Uint8Array) => {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return { w: v.getUint32(16), h: v.getUint32(20) };
};

/** 純色加條紋的圖（RGBA） */
function stripes(w: number, h: number, a: [number, number, number], b: [number, number, number]) {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const c = Math.floor(x / 40) % 3 === 0 ? b : a;
      out[o] = c[0];
      out[o + 1] = c[1];
      out[o + 2] = c[2];
      out[o + 3] = 255;
    }
  return out;
}

function noise(w: number, h: number, seed = 7) {
  let s = seed;
  const out = new Uint8Array(w * h * 4);
  for (let i = 0; i < out.length; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    out[i] = (i & 3) === 3 ? 255 : s >>> 24;
  }
  return out;
}

const pngFile = async (name: string, w: number, h: number, rgba: Uint8Array) => ({
  name,
  mimeType: 'image/png',
  buffer: Buffer.from(await encodePng(rgba, w, h)),
});

async function apngFile(name: string) {
  const W = 96;
  const H = 72;
  const enc = new ApngEncoder({ width: W, height: H, fps: 10, plays: 0, mergeIdentical: false });
  await enc.addFrame(stripes(W, H, [200, 40, 40], [20, 20, 20]), 1);
  await enc.addFrame(stripes(W, H, [40, 200, 40], [20, 20, 20]), 1);
  return { name, mimeType: 'image/png', buffer: Buffer.from((await enc.finish()).bytes) };
}

async function addImages(page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) {
  await tab(page, '部件').click();
  const chooser = await waitForFileChooser(page, () => btn(page, '選擇圖片').click());
  await chooser.setFiles(files);
}

async function saveProject(page: Page) {
  await btn(page, '專案').click();
  return download(page, () => page.getByRole('menuitem', { name: '存成專案檔…' }).click());
}

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

test('開頁：預設的 16:9 寬窗、2 人、安全範圍的讀數、頁尾的靈感來源（F01～F03、F10、F84）', async ({
  page,
}) => {
  const errors = await open(page);
  await expect(board(page)).toHaveAttribute('data-field', '48x27');
  expect(await kinds(page)).toEqual(['frame', 'memo', 'rules', 'standee', 'standee', 'title']);
  const list = await items(page);
  expect(list.find((i) => i.kind === 'frame')?.rect).toEqual([-40, -22, 80, 45]);
  expect(list.filter((i) => i.kind === 'standee').map((i) => i.tag)).toEqual(['PC1', 'PC2']);
  await expect(page.getByTestId('safe-readout')).toContainText(
    '安全範圍 61.4 × 39.3 格（X -32.19～29.19、Y -16.75～22.5）',
  );
  await expect(page.getByTestId('safe-readout')).toContainText('估計');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'KIIN／Room Atelier' })).toHaveAttribute(
    'href',
    'https://room-atelier.pages.dev/',
  );
  expect(errors).toEqual([]);
});

test('骨架、窗、人數：格數照原作；換骨架保留自己加的部件與標題（F10～F16）', async ({ page }) => {
  const errors = await open(page);
  /* 自己加一個拍立得、改標題 */
  await tab(page, '部件').click();
  await page.locator('[data-part="polaroid"]').click();
  const title = (await items(page)).find((i) => i.kind === 'title') as ItemSummary;
  await page.mouse.click(...(Object.values(await centerOf(page, title.id)) as [number, number]));
  await tab(page, '圖層').click();
  const titleBox = page
    .getByTestId('inspector')
    .getByRole('textbox', { name: '標題', exact: true });
  await titleBox.fill('霧鎖港的燈');
  await titleBox.blur();
  await tab(page, '版面').click();
  await page.locator('[data-skeleton="portrait"]').click();
  await expect(board(page)).toHaveAttribute('data-field', '50x86');
  let list = await items(page);
  expect(list.find((i) => i.kind === 'frame')?.rect).toEqual([-37, -44, 75, 88]);
  expect(list.filter((i) => i.kind === 'polaroid')).toHaveLength(1);
  await page.getByRole('radio', { name: '玻璃（55×99）' }).click();
  await expect(board(page)).toHaveAttribute('data-field', '55x30');
  list = await items(page);
  expect(list.find((i) => i.kind === 'frame')?.rect).toEqual([-27, -36, 55, 99]);
  await page.locator('[data-skeleton="mapMix"]').click();
  await expect(board(page)).toHaveAttribute('data-field', '24x16');
  list = await items(page);
  expect(list.find((i) => i.kind === 'mapSlot')?.rect).toEqual([14, -14, 24, 24]);
  /* 標題的文字留著 */
  const t2 = list.find((i) => i.kind === 'title') as ItemSummary;
  await page.mouse.click(...(Object.values(await centerOf(page, t2.id)) as [number, number]));
  await tab(page, '圖層').click();
  await expect(
    page.getByTestId('inspector').getByRole('textbox', { name: '標題', exact: true }),
  ).toHaveValue('霧鎖港的燈');
  await tab(page, '版面').click();
  /* 人數 */
  const players = page.getByRole('radiogroup', { name: '參加人數' });
  await players.getByRole('radio', { name: '4 人' }).click();
  list = await items(page);
  expect(list.filter((i) => i.kind === 'standee').map((i) => [i.tag, i.rect, i.active])).toEqual([
    ['HO1', [-36, 24, 15, 30], true],
    ['HO2', [-17, 24, 15, 30], true],
    ['HO3', [2, 24, 15, 30], true],
    ['HO4', [21, 24, 15, 30], true],
  ]);
  await page.getByRole('switch', { name: '先隱藏待機' }).click();
  expect((await items(page)).filter((i) => i.kind === 'standee').every((i) => !i.active)).toBe(
    true,
  );
  await players.getByRole('radio', { name: '不限人數' }).click();
  list = await items(page);
  expect(list.filter((i) => i.kind === 'standee')).toHaveLength(0);
  expect(list.find((i) => i.name === '角色自由擺放區')?.rect).toEqual([-36, 24, 72, 12]);
  await players.getByRole('radio', { name: '一對一' }).click();
  list = await items(page);
  expect(list.filter((i) => i.kind === 'standee').map((i) => [i.tag, i.rect])).toEqual([
    ['KPC', [-38, -10, 11, 24]],
    ['PC', [-26, -10, 11, 24]],
  ]);
  /* 復原回到不限人數 */
  await page.keyboard.press('Control+z');
  expect((await items(page)).filter((i) => i.kind === 'standee')).toHaveLength(0);
  expect(errors).toEqual([]);
});

test('主題換外框樣式；前景圖自動壓小、自動配色三組的對比 ≥ 4.5；時間帶（F20～F32）', async ({
  page,
}) => {
  const errors = await open(page);
  await page.locator('[data-theme-id="gold"]').click();
  expect((await items(page)).find((i) => i.kind === 'frame')?.style).toBe('double');
  await expect(page.getByRole('textbox', { name: '強調色' })).toHaveValue('#d2ad6b');
  await page.locator('[data-theme-id="noir"]').click();
  expect((await items(page)).find((i) => i.kind === 'frame')?.style).toBe('cinema');
  /* 前景圖：2000 × 1200 的雜訊 PNG（約 7 MB）→ 壓到 1 MB 以下 */
  const big = await pngFile('雜訊.png', 2000, 1200, noise(2000, 1200));
  expect(big.buffer.length).toBeGreaterThan(1_000_000);
  const chooser = await waitForFileChooser(page, () =>
    page.getByRole('button', { name: '選擇照片' }).first().click(),
  );
  await chooser.setFiles(big);
  await expect(page.getByTestId('fg-photo-info')).toContainText('雜訊.png', { timeout: 30_000 });
  const info = (await page.getByTestId('fg-photo-info').textContent()) ?? '';
  const kb = /([\d.]+) (KB|kB|MB)/.exec(info);
  expect(kb).not.toBeNull();
  const bytes = Number(kb?.[1]) * (kb?.[2] === 'MB' ? 1_000_000 : 1000);
  expect(bytes).toBeLessThan(1_000_000);
  /* 換一張有顏色的前景圖，自動配色 */
  const chooser2 = await waitForFileChooser(page, () =>
    page.getByRole('button', { name: '換一張' }).first().click(),
  );
  await chooser2.setFiles(
    await pngFile('暮色.png', 480, 270, stripes(480, 270, [40, 60, 120], [230, 140, 40])),
  );
  await expect(page.locator('[data-harmony="deep"]')).toBeEnabled({ timeout: 20_000 });
  for (const id of ['deep', 'light', 'contrast']) {
    await page.locator(`[data-harmony="${id}"]`).click();
    const text = (await page.getByTestId('palette-contrast').textContent()) ?? '';
    const [t, a] = [...text.matchAll(/([\d.]+)：1/g)].map((m) => Number(m[1]));
    expect(t, `${id} 的字`).toBeGreaterThanOrEqual(4.5);
    expect(a, `${id} 的強調色`).toBeGreaterThanOrEqual(4.5);
  }
  await page.getByRole('button', { name: '回到主題的配色' }).click();
  await expect(page.getByTestId('palette-contrast')).toHaveCount(0);
  /* 時間帶 */
  await page
    .getByRole('radiogroup', { name: '時間帶' })
    .getByRole('radio', { name: '停電' })
    .click();
  await expect(page.getByRole('combobox', { name: '時間帶' })).toContainText('停電');
  expect(errors).toEqual([]);
});

test('內建部件 9 種、圖片與 APNG（原樣保留、不翻轉）、拖曳與控制點、框選、方向鍵、Delete、復原（F40～F54、F60～F66）', async ({
  page,
}) => {
  const errors = await open(page);
  await tab(page, '部件').click();
  const before = (await items(page)).length;
  for (const k of [
    'titleH',
    'titleV',
    'rules',
    'memo',
    'glass',
    'hairline',
    'standee',
    'mapSlot',
    'polaroid',
  ])
    await page.locator(`[data-part="${k}"]`).click();
  expect((await items(page)).length).toBe(before + 9);
  /* APNG */
  const apng = await apngFile('動畫.png');
  await addImages(page, [apng]);
  await expect(toast(page, '已加入 1 張圖片')).toBeVisible();
  await expect(toast(page, /1 張是動態 PNG/)).toBeVisible();
  const img = (await items(page)).find((i) => i.kind === 'image') as ItemSummary;
  expect(img.rect).toEqual([-2, -1, 4, 3]);
  await tab(page, '圖層').click();
  await expect(page.getByTestId('image-info')).toContainText('動態 PNG（原樣保留）');
  await page.getByRole('button', { name: '左右翻轉' }).first().click();
  await expect(toast(page, /動態 PNG 原樣保留，不翻轉/)).toBeVisible();
  expect((await items(page)).find((i) => i.id === img.id)?.flip).toBeUndefined();
  /* 拖曳拍立得往右 2 格 */
  const pol = (await items(page)).find((i) => i.kind === 'polaroid') as ItemSummary;
  const scale = Number(await board(page).getAttribute('data-scale'));
  const c = await centerOf(page, pol.id);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.move(c.x + scale * 1.2, c.y, { steps: 4 });
  await page.mouse.move(c.x + scale * 2.1, c.y + scale * 0.1, { steps: 4 });
  await page.mouse.up();
  await expect
    .poll(async () => (await items(page)).find((i) => i.id === pol.id)?.rect)
    .toEqual([pol.rect[0] + 2, pol.rect[1], pol.rect[2], pol.rect[3]]);
  /* 右下的控制點往右下 3 格 */
  const se = await centerOf(page, pol.id, 1, 1);
  await page.mouse.move(se.x, se.y);
  await page.mouse.down();
  await page.mouse.move(se.x + scale * 3, se.y + scale * 3, { steps: 6 });
  await page.mouse.up();
  await expect
    .poll(async () => (await items(page)).find((i) => i.id === pol.id)?.rect)
    .toEqual([pol.rect[0] + 2, pol.rect[1], pol.rect[2] + 3, pol.rect[3] + 3]);
  /* 方向鍵（Shift 4 格） */
  await board(page).focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Shift+ArrowUp');
  await expect
    .poll(async () => (await items(page)).find((i) => i.id === pol.id)?.rect.slice(0, 2))
    .toEqual([pol.rect[0] + 1, pol.rect[1] - 4]);
  /* 複本與刪除、復原 */
  await page.keyboard.press('Control+d');
  await expect
    .poll(async () => (await items(page)).filter((i) => i.kind === 'polaroid').length)
    .toBe(2);
  await page.keyboard.press('Delete');
  await expect
    .poll(async () => (await items(page)).filter((i) => i.kind === 'polaroid').length)
    .toBe(1);
  await page.keyboard.press('Control+z');
  await expect
    .poll(async () => (await items(page)).filter((i) => i.kind === 'polaroid').length)
    .toBe(2);
  /* 框選：從左上角外面拖到右下角外面 → 全選（一開始顯示的部件） */
  const canvas = board(page).locator('canvas').first();
  const box = (await canvas.boundingBox()) as {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  await page.mouse.move(box.x + 3, box.y + 3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 3, box.y + box.height - 3, { steps: 6 });
  await page.mouse.up();
  const n = (await items(page)).filter((i) => i.active).length;
  await expect(board(page)).toHaveAttribute(
    'data-selected',
    new RegExp(`^([^,]+,){${n - 1}}[^,]+$`),
  );
  /* 圖層的眼睛：一開始顯示 → 隱藏待機 */
  await page.keyboard.press('Escape');
  await tab(page, '圖層').click();
  await page.getByRole('button', { name: /^立繪位（PC1）：一開始顯示/ }).click();
  expect((await items(page)).find((i) => i.tag === 'PC1')?.active).toBe(false);
  expect(errors).toEqual([]);
});

test('挖洞：一鍵挖出和前景窗 0 px 對齊的洞（翻轉也算），存進專案檔（F55～F58、F94）', async ({
  page,
}) => {
  const errors = await open(page);
  /* 1920 × 1080 的外框圖 → 80×45 格，左上角 (−40, −22)，和外框重疊 */
  await addImages(page, [
    await pngFile('外框.png', 1920, 1080, stripes(1920, 1080, [90, 30, 30], [30, 30, 90])),
  ]);
  await expect(toast(page, '已加入 1 張圖片')).toBeVisible();
  const img = (await items(page)).find((i) => i.kind === 'image') as ItemSummary;
  expect(img.rect).toEqual([-40, -22, 80, 45]);
  /* 上下翻轉後挖洞：前景 48×27 在 (−24, −13.5)，對部件是 (16, 8.5) 格＝(384, 204) px、1152 × 648 */
  await tab(page, '圖層').click();
  await page.getByRole('button', { name: '上下翻轉' }).first().click();
  await page.getByTestId('open-cutout').click();
  await expect(page.getByRole('dialog', { name: '挖洞' })).toBeVisible();
  await page.getByTestId('cutout-auto').click();
  await page.getByRole('dialog').getByRole('button', { name: '套用' }).click();
  await expect(toast(page, '已套用挖洞')).toBeVisible();
  await expect(page.getByTestId('image-info')).toContainText('已挖洞');
  const saved = await saveProject(page);
  expect(saved.name).toMatch(/^房間版面_\d{8}\.zip$/);
  const zip = unzipSync(saved.bytes);
  const proj = JSON.parse(strFromU8(zip['project.json']));
  const it = proj.data.items.find((x: { kind: string }) => x.kind === 'image');
  expect(it.flipV).toBe(true);
  const name = Object.keys(zip).find((k) => k.startsWith(`files/${it.edited.id}`)) as string;
  const d = decodeApng(zip[name]);
  const px = d.frames[0].rgba;
  const W = d.width;
  const alpha = (x: number, y: number) => px[(y * W + x) * 4 + 3];
  /* 上下翻轉：洞在原圖上的 y＝1080 − (204 + 648)＝228 */
  expect(W).toBe(1920);
  expect(alpha(384, 228)).toBe(0);
  expect(alpha(1535, 875)).toBe(0);
  expect(alpha(383, 228)).toBe(255);
  expect(alpha(384, 227)).toBe(255);
  expect(alpha(1536, 875)).toBe(255);
  expect(alpha(384, 876)).toBe(255);
  expect(errors).toEqual([]);
});

test('CCFOLIA 介面遮擋（估計）：畫面、人數、手機的安全範圍（F80～F86）', async ({ page }) => {
  const errors = await open(page);
  await btn(page, /CCFOLIA 介面/).click();
  await expect(page.getByTestId('overlay-controls')).toBeVisible();
  await expect(page.getByTestId('safe-readout')).toContainText(
    /有 \d+ 個部件超出安全範圍|部件都在安全範圍裡/,
  );
  await page.getByTestId('overlay-controls').getByRole('combobox').click();
  await page.getByRole('option', { name: '手機直式（390×844）' }).click();
  await expect(page.getByTestId('safe-readout')).toContainText(
    '安全範圍 13.3 × 30.8 格（X -8.13～5.13、Y -13.17～17.58）',
  );
  await expect(page.getByRole('switch', { name: '剛進房間的整頁聊天' })).toBeVisible();
  await page.getByTestId('overlay-controls').getByRole('combobox').click();
  await page.getByRole('option', { name: '筆電（1440×900）' }).click();
  await expect(page.getByTestId('safe-readout')).toContainText('X -22.19～19.19');
  await expect(page.getByRole('switch', { name: '剛進房間的整頁聊天' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

/** PNG 的一個像素 [r, g, b, a] */
function pixelAt(bytes: Uint8Array, x: number, y: number): number[] {
  const img = decodePng(bytes);
  const o = (y * img.width + x) * 4;
  return Array.from(img.rgba.slice(o, o + 4));
}

test('PNG：整個房間合成一張（原尺寸、2 倍）；窗裡是前景，不會被外框的洞挖空（F90～F92）', async ({
  page,
}) => {
  const errors = await open(page);
  await expect(page.getByTestId('png-size')).toHaveText('1920 × 1080 px');
  const one = await download(page, () => page.getByTestId('export-png').click());
  expect(one.name).toMatch(/^房間版面_\d{8}\.png$/);
  expect(pngSize(one.bytes)).toEqual({ w: 1920, h: 1080 });
  /* 窗的中央（盤面原點＝PNG 的 (960, 528)）：佔位插畫，不透明 */
  expect(pixelAt(one.bytes, 960, 528)[3]).toBe(255);
  expect(pixelAt(one.bytes, 500, 300)[3]).toBe(255);
  await page.getByRole('radio', { name: '2 倍（每格 48 px）' }).click();
  await expect(page.getByTestId('png-size')).toHaveText('3840 × 2160 px');
  const two = await download(page, () => page.getByTestId('export-png').click());
  expect(pngSize(two.bytes)).toEqual({ w: 3840, h: 2160 });
  expect(pixelAt(two.bytes, 1920, 1056)[3]).toBe(255);
  /* 放一張純色的前景：窗裡是那個顏色（原尺寸與 2 倍） */
  const red = new Uint8Array(320 * 180 * 4);
  for (let i = 0; i < red.length; i += 4) red.set([200, 40, 40, 255], i);
  const chooser = await waitForFileChooser(page, () =>
    page.getByRole('button', { name: '選擇照片' }).first().click(),
  );
  await chooser.setFiles(await pngFile('紅.png', 320, 180, red));
  await expect(page.getByTestId('fg-photo-info')).toContainText('紅.png', { timeout: 30_000 });
  const twoRed = await download(page, () => page.getByTestId('export-png').click());
  const near = (px: number[], want: number[]) => px.every((v, i) => Math.abs(v - want[i]) <= 3);
  expect(near(pixelAt(twoRed.bytes, 1920, 1056), [200, 40, 40, 255])).toBe(true);
  await page.getByRole('radio', { name: '原尺寸（每格 24 px）' }).click();
  const oneRed = await download(page, () => page.getByTestId('export-png').click());
  expect(near(pixelAt(oneRed.bytes, 960, 528), [200, 40, 40, 255])).toBe(true);
  /* 外框的底（洞的外面）也照畫 */
  expect(pixelAt(oneRed.bytes, 100, 100)[3]).toBe(255);
  /* 4 人：立繪位在外框下面 → 範圍往下長到 y＝56 */
  await page
    .getByRole('radiogroup', { name: '參加人數' })
    .getByRole('radio', { name: '4 人' })
    .click();
  await expect(page.getByTestId('png-size')).toHaveText('1920 × 1872 px');
  expect(errors).toEqual([]);
});

test('專案檔：JSON 存、重設、開啟；重新整理後還原（F93～F95）', async ({ page }) => {
  const errors = await open(page);
  await page.locator('[data-skeleton="compact"]').click();
  await expect(board(page)).toHaveAttribute('data-field', '36x22');
  const saved = await saveProject(page);
  expect(saved.name).toMatch(/^房間版面_\d{8}\.json$/);
  const proj = JSON.parse(strFromU8(saved.bytes));
  expect(proj).toMatchObject({ format: 'trpg-toolkit-project', tool: 'room-layout', version: 1 });
  expect(proj.data.skeleton).toBe('compact');
  await page.reload();
  await expect(board(page)).toHaveAttribute('data-field', '36x22');
  await btn(page, '專案').click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await expect(board(page)).toHaveAttribute('data-field', '48x27');
  await btn(page, '專案').click();
  await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click(),
  ]);
  await chooser.setFiles({
    name: saved.name,
    mimeType: 'application/json',
    buffer: Buffer.from(saved.bytes),
  });
  await expect(board(page)).toHaveAttribute('data-field', '36x22');
  expect(errors).toEqual([]);
});

test('讀原作的作業檔（.kiinroom.json）（F96）', async ({ page }) => {
  const errors = await open(page);
  const fg = Buffer.from(await encodePng(stripes(96, 54, [30, 90, 60], [200, 200, 80]), 96, 54));
  const kiin = {
    schemaVersion: 1,
    skeletonId: 'map_hybrid',
    windowVariant: 'primary',
    playerMode: '4pl',
    standby4pl: true,
    themeId: 'antique_letter',
    accentColor: '#8C2F39',
    customPalette: null,
    extractedHarmonies: [],
    room: {
      fieldWidth: 24,
      fieldHeight: 16,
      bgMode: 'solid',
      bgColor: '#DFD4BE',
      bgPhotoDataUrl: null,
      fgPhotoDataUrl: `data:image/png;base64,${fg.toString('base64')}`,
      fgPhotoName: '測試前景.png',
      fgPlaceholderText: 'X',
    },
    scenePack: { enabledVariants: { sunset: true, midnight: false }, previewVariant: 'sunset' },
    mapScene: { enabled: true, name: '地圖', imageDataUrl: null, fieldWidth: 32, fieldHeight: 24 },
    items: [
      {
        id: 'main_frame',
        kind: 'cutoutFrame',
        name: '外框',
        x: -40,
        y: -22,
        width: 80,
        height: 45,
        z: 1,
        locked: true,
        freezed: true,
        type: 'plane',
        active: true,
        frameStyle: 'antique_letter',
        hasCutout: true,
        showFolio: true,
        folioTop: '上',
        folioBottom: '下',
      },
      {
        id: 'title_block',
        kind: 'title',
        name: '標題',
        x: -20,
        y: -20,
        width: 40,
        height: 6,
        z: 4,
        locked: true,
        freezed: true,
        active: true,
        titleText: '測試用的標題',
        subtitleText: 'SUB',
        fontId: 'gothic',
        vertical: false,
        tracking: 4,
        align: 'center',
        shadow: true,
        stroke: false,
      },
      {
        id: 'rule_bar',
        kind: 'ruleBar',
        name: '規則',
        x: -36,
        y: 17,
        width: 48,
        height: 3,
        z: 5,
        locked: true,
        freezed: true,
        active: true,
        lang: 'jp',
        vectorStyle: 'magazine',
        orientation: 'horizontal',
        rules: [{ key: 'house_rule', enabled: false, memo: '自己寫的房規' }],
      },
      {
        id: 'standee_1',
        kind: 'standeeSlot',
        name: '立繪 1',
        x: -36,
        y: 24,
        width: 15,
        height: 30,
        z: 2,
        locked: false,
        freezed: true,
        active: false,
        tag: 'HO 01',
        subLabel: 'S',
        slotStyle: 'editorial',
      },
      { id: 'weird', kind: 'somethingElse', x: 0, y: 0, width: 1, height: 1, z: 0 },
    ],
  };
  await btn(page, '專案').click();
  await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click(),
  ]);
  await chooser.setFiles({
    name: 'test.kiinroom.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(kiin)),
  });
  await expect(toast(page, '已讀入原作的作業檔')).toBeVisible({ timeout: 20_000 });
  await expect(toast(page, /看不懂的部件 1 個/)).toBeVisible();
  await expect(board(page)).toHaveAttribute('data-field', '24x16');
  const list = await items(page);
  expect(list.map((i) => i.kind)).toEqual(['frame', 'title', 'rules', 'standee']);
  expect(list[0].style).toBe('letter');
  expect(list[3]).toMatchObject({ tag: 'HO 01', active: false, rect: [-36, 24, 15, 30] });
  await expect(page.locator('[data-theme-id="parchment"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('fg-photo-info')).toContainText('測試前景.png');
  await expect(page.getByRole('combobox', { name: '時間帶' })).toContainText('黃昏');
  expect(errors).toEqual([]);
});

for (const width of [390, 360, 320]) {
  test(`${width} 寬：每個分頁沒有橫向捲動（F04）`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const errors = await open(page);
    await btn(page, /CCFOLIA 介面/).click();
    for (const name of ['版面', '部件', '圖層']) {
      await tab(page, name).click();
      await noHorizontalScroll(page);
    }
    const title = (await items(page)).find((i) => i.kind === 'title') as ItemSummary;
    await page.mouse.click(...(Object.values(await centerOf(page, title.id)) as [number, number]));
    await noHorizontalScroll(page);
    expect(errors).toEqual([]);
  });
}
