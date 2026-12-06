/**
 * VTT 棋子產生器 2026-12-06 跟進 token-workshop b922955 的端對端測試（規格 F97～F99、D55 修訂、D57～）：
 * - 自動的四個選項：按「自動」先找（什麼都不套用）、四張卡片（最可能、原本的自動）、點一張套用＝一步復原、
 *   原本的找不到東西時說明、整張透明時和以前一樣通知找不到並切到魔術棒、
 *   「不套用」與 Esc 不改；原本的那張和以前的「自動」結果相同；390 寬沒有橫向捲動；
 * - 磁性套索（E）：手抖地沿著頭描一圈也貼著邊（比套索準）；一下一下點、完成、退一點、取消、Esc；
 * - 把一段出框藏到外框後面：下／左／右／上、拖外框上的把手（一步復原）、匯出的 PNG 那一段透明、嵌入與自動儲存、
 *   讀 token-workshop 的 Hide a side（原作做的樣本）。
 * 測試圖片都由程式產生。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { encodePng, readPngText } from '../../src/core/encode/png';
import { getTool, outputDir } from '../../src/registry';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';

const URL = `/${outputDir(getTool('token-maker') ?? { id: 'token-maker', status: 'next' })}/`;
const N = 1024;

test.use({ viewport: { width: 1280, height: 900 } });

const fixture = (name: string) =>
  readFileSync(new globalThis.URL(`../fixtures/${name}`, import.meta.url));

type Rgba = [number, number, number, number];
const GREEN: Rgba = [40, 160, 60, 255];
const SKIN: Rgba = [240, 200, 160, 255];
const BLUE: Rgba = [40, 80, 220, 255];
const PURPLE: Rgba = [130, 40, 160, 255];

/** 400 × 400 不透明：綠底、膚色的頭（中心 200, 160、半徑 90）、藍色的帽子（x 150～250、y 10～70）、紫色的身體 */
async function heroPng(): Promise<Buffer> {
  const w = 400;
  const h = 400;
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c =
        x >= 150 && x < 250 && y >= 10 && y < 70
          ? BLUE
          : (x - 200) ** 2 + (y - 160) ** 2 < 90 ** 2
            ? SKIN
            : y > 280 && Math.abs(x - 200) < 150
              ? PURPLE
              : GREEN;
      px.set(c, (y * w + x) * 4);
    }
  return Buffer.from(await encodePng(px, w, h));
}

const file = (name: string, buffer: Buffer, mimeType = 'image/png') => ({ name, mimeType, buffer });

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
  await expect(page.getByRole('heading', { level: 1, name: 'VTT 棋子產生器' })).toBeVisible();
  return errors;
}

interface Hide {
  angle: number;
  width: number;
  depth: number;
}
interface Token {
  id: string;
  image: { id: string; name: string; width: number; height: number } | null;
  view: { x: number; y: number; zoom: number; rotate: number; flip: boolean };
  mask: { id: string; width: number; height: number } | null;
  popOn: boolean;
  halo?: number;
  hide?: Hide;
}
interface Doc {
  look: Record<string, unknown>;
  tokens: Token[];
  current: string | null;
}
type Hook = {
  __tokenMaker: {
    doc: () => Doc;
    pad: () => number;
    maskStats: () => { zero: number; full: number; partial: number } | null;
    mask: () => { width: number; height: number; data: number[] } | null;
    ui: () => { busy: string | null };
    canUndo: () => boolean;
  };
};
const doc = (page: Page): Promise<Doc> =>
  page.evaluate(() => (window as never as Hook).__tokenMaker.doc());
const cur = async (page: Page) => {
  const d = await doc(page);
  return d.tokens.find((t) => t.id === d.current) as Token;
};
const padOf = (page: Page): Promise<number> =>
  page.evaluate(() => (window as never as Hook).__tokenMaker.pad());
const maskOf = (page: Page) => page.evaluate(() => (window as never as Hook).__tokenMaker.mask());
const stats = (page: Page) =>
  page.evaluate(() => (window as never as Hook).__tokenMaker.maskStats());

const dropInput = (page: Page) =>
  page.getByRole('group', { name: '圖片載入區' }).locator('input[type=file]');
const layer = (page: Page) => page.getByTestId('token-interaction');
const tab = (page: Page, name: '圖片' | '出框' | '外框' | '匯出') =>
  page.getByRole('tab', { name });
const toolbar = (page: Page) => page.getByRole('toolbar', { name: '預覽的工具' });
const toolBtn = (page: Page, name: '移動' | '魔術棒' | '套索' | '磁性套索' | '筆刷') =>
  toolbar(page).getByRole('button', { name, exact: true });
const ratio = (page: Page) => page.getByTestId('selection-ratio');
const ratioNum = async (page: Page) =>
  Number((await ratio(page).textContent())?.match(/[\d.]+/)?.[0] ?? 0);

async function loadImage(page: Page, buffer: Buffer, name = 'hero.png') {
  await dropInput(page).setInputFiles(file(name, buffer));
  await expect(page.getByTestId('image-info')).toContainText(name);
  await expect(layer(page)).toBeVisible();
  await expect.poll(async () => (await cur(page))?.image?.name).toBe(name);
}

/** 圖片的 px → 螢幕座標（依目前的擺放與邊距） */
async function imageToScreen(page: Page, u: number, v: number) {
  const t = await cur(page);
  const pad = await padOf(page);
  const img = t.image as NonNullable<Token['image']>;
  const R = N * (0.5 - pad);
  const s = ((2 * R) / Math.min(img.width, img.height)) * t.view.zoom;
  const lx = (u - img.width / 2) * s * (t.view.flip ? -1 : 1);
  const ly = (v - img.height / 2) * s;
  const a = (t.view.rotate * Math.PI) / 180;
  const x = N / 2 + t.view.x * R + lx * Math.cos(a) - ly * Math.sin(a);
  const y = N / 2 + t.view.y * R + lx * Math.sin(a) + ly * Math.cos(a);
  const b = await layer(page).boundingBox();
  if (!b) throw new Error('找不到預覽');
  return { x: b.x + (x / N) * b.width, y: b.y + (y / N) * b.height };
}

/** 外框上（R 為單位）的點 → 螢幕座標 */
async function ringToScreen(page: Page, X: number, Y: number) {
  const pad = await padOf(page);
  const R = N * (0.5 - pad);
  const b = await layer(page).boundingBox();
  if (!b) throw new Error('找不到預覽');
  return { x: b.x + ((N / 2 + X * R) / N) * b.width, y: b.y + ((N / 2 + Y * R) / N) * b.height };
}

const suggestDialog = (page: Page) => page.getByRole('dialog', { name: '自動：選一個出框' });
const cards = (page: Page) => suggestDialog(page).getByTestId('suggest-card');

async function openAuto(page: Page) {
  await toolbar(page).getByRole('button', { name: '自動' }).click();
  await expect(suggestDialog(page)).toBeVisible();
  await expect(cards(page)).toHaveCount(4, { timeout: 30_000 });
}

function readPng(bytes: Uint8Array) {
  const chunks = parseChunks(bytes);
  const ihdr = readIhdr(chunks);
  const idat = chunks.filter((c) => c.type === 'IDAT').map((c) => c.data);
  const all = new Uint8Array(idat.reduce((n, d) => n + d.length, 0));
  let o = 0;
  for (const d of idat) {
    all.set(d, o);
    o += d.length;
  }
  const px = decodePixels(all, ihdr.width, ihdr.height, ihdr.colorType);
  return {
    width: ihdr.width,
    at: (x: number, y: number) => {
      const k = (y * ihdr.width + x) * 4;
      return [px[k], px[k + 1], px[k + 2], px[k + 3]];
    },
  };
}

async function downloadPng(page: Page) {
  await tab(page, '匯出').click();
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '下載 PNG' }).click(),
  ]);
  return new Uint8Array(readFileSync((await dl.path()) as string));
}

/* ---------- 自動的四個選項 ---------- */

test('自動：先找出四個選項（什麼都不套用）、點一張套用＝一步復原；不套用與 Esc 不改；原本的那張和以前相同', async ({
  page,
}) => {
  const errors = await open(page);
  await loadImage(page, await heroPng());
  await openAuto(page);
  /* 還沒套用 */
  await expect(ratio(page)).toHaveText('還沒有選取');
  /* 第一張「最可能」、剛好一張「原本的自動」；四張的名稱與種類都不同 */
  await expect(cards(page).first()).toContainText('最可能');
  await expect(suggestDialog(page).locator('[data-original="true"]')).toHaveCount(1);
  const labels = await cards(page).allTextContents();
  expect(new Set(labels).size).toBe(4);
  const kinds = await cards(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-kind')));
  expect(kinds).toContain('pop');
  /* 縮圖夠大 */
  const box = await cards(page).first().locator('canvas').boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(150);
  /* 不套用：關掉、不改 */
  await suggestDialog(page).getByRole('button', { name: '不套用' }).click();
  await expect(suggestDialog(page)).toBeHidden();
  await expect(ratio(page)).toHaveText('還沒有選取');
  /* Esc 也一樣 */
  await openAuto(page);
  await page.keyboard.press('Escape');
  await expect(suggestDialog(page)).toBeHidden();
  await expect(ratio(page)).toHaveText('還沒有選取');
  expect((await cur(page)).mask).toBeNull();

  /* 原本的自動：背景單純 → 軟選取（和以前一樣約 42%，打開去光暈） */
  await openAuto(page);
  const original = suggestDialog(page).locator('[data-original="true"]');
  await expect(original).toContainText('原本的自動');
  await expect(original).toContainText('單純的背景');
  await original.click();
  await expect(suggestDialog(page)).toBeHidden();
  await expect(page.getByText('已套用「單純的背景」（全身）').first()).toBeVisible();
  await expect.poll(() => ratioNum(page)).toBeGreaterThan(38);
  expect(await ratioNum(page)).toBeLessThan(46);
  expect((await cur(page)).halo).toBe(100);
  /* 一步復原 */
  await page.locator('body').click({ position: { x: 5, y: 880 } });
  await page.keyboard.press('Control+z');
  await expect(ratio(page)).toHaveText('還沒有選取');

  /* 只有頭與頭髮的選項：比全身小 */
  await openAuto(page);
  await suggestDialog(page).locator('[data-kind="pop"]').first().click();
  await expect(page.getByText(/^已套用「.+」（只有頭與頭髮）$/).first()).toBeVisible();
  await expect.poll(() => ratioNum(page)).toBeGreaterThan(3);
  expect(await ratioNum(page)).toBeLessThan(38);
  expect(errors).toEqual([]);
});

test('自動的四個選項：390 寬也排得下（沒有橫向捲動、卡片在畫面裡）', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = await open(page);
  await loadImage(page, await heroPng());
  await openAuto(page);
  const over = await suggestDialog(page).evaluate((el) => {
    const content = el.querySelector('[data-testid="suggest-list"]') as HTMLElement;
    return {
      scroll: content.scrollWidth - content.clientWidth,
      right: Math.max(
        ...[...el.querySelectorAll('button')].map((b) => b.getBoundingClientRect().right),
      ),
    };
  });
  expect(over.scroll).toBeLessThanOrEqual(0);
  expect(over.right).toBeLessThanOrEqual(390);
  const box = await cards(page).first().boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(120);
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});

/** w × h 每個像素都是 rgba 的 PNG */
async function solidPng(w: number, h: number, rgba: Rgba): Promise<Buffer> {
  const px = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) px.set(rgba, i * 4);
  return Buffer.from(await encodePng(px, w, h));
}

test('自動：整張同一個顏色時說明原本的找不到（還是四個選項、沒有「原本的自動」）', async ({
  page,
}) => {
  const errors = await open(page);
  await loadImage(page, await solidPng(300, 300, [120, 130, 140, 255]), 'flat.png');
  await openAuto(page);
  await expect(suggestDialog(page).getByTestId('suggest-no-original')).toContainText(
    '原本的「自動」在這張圖找不到明顯的主體',
  );
  await expect(suggestDialog(page).locator('[data-original="true"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(suggestDialog(page)).toBeHidden();
  expect((await cur(page)).mask).toBeNull();
  expect(errors).toEqual([]);
});

test('自動：整張透明時和改版前一樣通知「找不到明顯的主體」、切到魔術棒，沒有選項', async ({
  page,
}) => {
  const errors = await open(page);
  await loadImage(page, await solidPng(300, 300, [0, 0, 0, 0]), 'clear.png');
  await toolbar(page).getByRole('button', { name: '自動' }).click();
  await expect(
    page.getByText('找不到明顯的主體：請用魔術棒點要出框的部分。').first(),
  ).toBeVisible();
  await expect(suggestDialog(page)).toBeHidden();
  await expect(toolBtn(page, '魔術棒')).toHaveAttribute('aria-pressed', 'true');
  expect((await cur(page)).mask).toBeNull();
  expect(errors).toEqual([]);
});

/* ---------- 磁性套索 ---------- */

/** 頭的圓（中心 200, 160、半徑 90；上面接著帽子的藍色，也是邊）和遮罩的重疊（交集 ÷ 聯集） */
async function headIou(page: Page) {
  const m = await maskOf(page);
  if (!m) return 0;
  let a = 0;
  let b = 0;
  for (let y = 0; y < m.height; y++)
    for (let x = 0; x < m.width; x++) {
      const p = m.data[y * m.width + x] >= 128;
      const q = (x + 0.5 - 200) ** 2 + (y + 0.5 - 160) ** 2 < 90 ** 2;
      if (p || q) b++;
      if (p && q) a++;
    }
  return a / b;
}

/** 手抖地沿著頭繞一圈（離邊最多約 9 px） */
const sloppyHead = () =>
  Array.from({ length: 61 }, (_, i) => {
    const t = (i / 60) * Math.PI * 2 + 0.3;
    const r = 90 + Math.sin(i * 1.7) * 6 + Math.cos(i * 0.9) * 3;
    return [200 + Math.cos(t) * r, 160 + Math.sin(t) * r] as [number, number];
  });

async function drag(page: Page, pts: [number, number][]) {
  const first = await imageToScreen(page, pts[0][0], pts[0][1]);
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  for (const [u, v] of pts.slice(1)) {
    const p = await imageToScreen(page, u, v);
    await page.mouse.move(p.x, p.y, { steps: 3 });
  }
  await page.mouse.up();
}

test('磁性套索（E）：手抖地沿著頭描也貼著邊，比套索準；一步復原', async ({ page }) => {
  const errors = await open(page);
  await loadImage(page, await heroPng());
  /* 套索：照手的形狀 */
  await page.keyboard.press('l');
  await drag(page, sloppyHead());
  await expect.poll(async () => (await cur(page)).mask).not.toBeNull();
  const lasso = await headIou(page);
  await page.getByRole('button', { name: '清除', exact: true }).first().click();
  await expect(ratio(page)).toHaveText('還沒有選取');
  /* 磁性套索 */
  await page.keyboard.press('e');
  await expect(toolBtn(page, '磁性套索')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('tool-badge')).toHaveText('磁性套索・加入');
  await drag(page, sloppyHead());
  await expect(page.getByTestId('token-hint')).toHaveText(/圈進了圖片的/);
  await expect.poll(async () => (await cur(page)).mask).not.toBeNull();
  const magnet = await headIou(page);
  expect(magnet).toBeGreaterThan(lasso + 0.01);
  expect(magnet).toBeGreaterThan(0.95);
  await page.keyboard.press('Control+z');
  await expect(ratio(page)).toHaveText('還沒有選取');
  expect(errors).toEqual([]);
});

test('磁性套索：一下一下點、完成；退一點；Esc 先丟掉線、再按一次回到移動；Shift 去掉', async ({
  page,
}) => {
  const errors = await open(page);
  await loadImage(page, await heroPng());
  await page.keyboard.press('e');
  const ring = (n: number) =>
    Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2 + 0.3;
      return [200 + Math.cos(t) * 90, 160 + Math.sin(t) * 90] as [number, number];
    });
  const click = async (u: number, v: number, shift = false) => {
    const p = await imageToScreen(page, u, v);
    if (shift) await page.keyboard.down('Shift');
    await page.mouse.click(p.x, p.y);
    if (shift) await page.keyboard.up('Shift');
  };
  const pts = ring(12);
  for (const [u, v] of pts.slice(0, 4)) await click(u, v);
  /* 點點的模式：完成／退一點／取消 */
  const opts = page.getByTestId('magnet-options');
  await expect(opts.getByRole('button', { name: '完成' })).toBeVisible();
  await opts.getByRole('button', { name: '退一點' }).click();
  /* Esc：丟掉線，工具還是磁性套索 */
  await page.keyboard.press('Escape');
  await expect(opts.getByRole('button', { name: '完成' })).toBeHidden();
  await expect(toolBtn(page, '磁性套索')).toHaveAttribute('aria-pressed', 'true');
  await expect(ratio(page)).toHaveText('還沒有選取');
  /* 再點一圈，按完成 */
  for (const [u, v] of pts) await click(u, v);
  await opts.getByRole('button', { name: '完成' }).click();
  await expect.poll(async () => (await cur(page)).mask).not.toBeNull();
  const added = await ratioNum(page);
  expect(added).toBeGreaterThan(12);
  expect(await headIou(page)).toBeGreaterThan(0.9);
  /* Shift：去掉（點回第一個點收起來） */
  for (const [u, v] of pts) await click(u, v, true);
  await click(pts[0][0], pts[0][1], true);
  await expect.poll(() => ratioNum(page)).toBeLessThan(added * 0.2);
  /* 沒有線時 Esc 回到移動 */
  await page.keyboard.press('Escape');
  await expect(toolBtn(page, '移動')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

/* ---------- 把一段出框藏到外框後面 ---------- */

test('把一段出框藏到外框後面：下／左、拖把手（一步復原）、匯出那一段透明、嵌入與重新整理', async ({
  page,
}) => {
  const errors = await open(page);
  await loadImage(page, await heroPng());
  /* 全部選取：正方形的四個角伸出外框 */
  await page.getByTestId('mask-menu').click();
  await page.getByRole('menuitem', { name: '全部選取' }).click();
  await expect(ratio(page)).toHaveText('已選取圖片的 100%');
  const before = readPng(await downloadPng(page));
  await tab(page, '出框').click();
  const sides = page.getByRole('radiogroup', { name: '藏起來的一邊' });
  await sides.getByRole('radio', { name: '下' }).click();
  await expect
    .poll(async () => (await cur(page)).hide)
    .toEqual({ angle: 90, width: 120, depth: 0 });
  await expect(page.getByRole('spinbutton', { name: '藏起來的弧' })).toHaveValue('120');
  /* 匯出：右下、左下的角（外框外面）透明，左上、右上照樣 */
  const after = readPng(await downloadPng(page));
  const W = before.width;
  const pad = await padOf(page);
  const R = W * (0.5 - pad);
  const at = (img: typeof before, X: number, Y: number) =>
    img.at(Math.round(W / 2 + X * R), Math.round(W / 2 + Y * R));
  expect(at(before, 0.95, 0.95)[3]).toBe(255);
  expect(at(after, 0.95, 0.95)[3]).toBe(0);
  expect(at(after, -0.95, 0.95)[3]).toBe(0);
  expect(at(after, -0.95, -0.95)).toEqual(at(before, -0.95, -0.95));
  expect(at(after, 0.95, -0.95)).toEqual(at(before, 0.95, -0.95));
  /* 嵌進 PNG 的設定有 hide */
  await tab(page, '匯出').click();
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '下載 PNG' }).click(),
  ]);
  const json = JSON.parse(
    readPngText(new Uint8Array(readFileSync((await dl.path()) as string)), 'trpg-toolkit') ?? '{}',
  );
  expect(json.token.hide).toEqual({ angle: 90, width: 120, depth: 0 });

  /* 拖外框上的把手（「出框」分頁時才有）：右邊的把手（30°）拖到 0°＝寬 150°；一步復原 */
  await tab(page, '出框').click();
  const a = (30 * Math.PI) / 180;
  const from = await ringToScreen(page, Math.cos(a), Math.sin(a));
  const to = await ringToScreen(page, 1, 0);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await cur(page)).hide?.width).toBeGreaterThan(140);
  expect((await cur(page)).hide?.angle).toBeLessThan(90);
  await expect(page.getByTestId('hide-custom')).toBeVisible();
  await page.locator('body').click({ position: { x: 5, y: 880 } });
  await page.keyboard.press('Control+z');
  await expect
    .poll(async () => (await cur(page)).hide)
    .toEqual({ angle: 90, width: 120, depth: 0 });

  /* 左 → 不藏（一步一步復原） */
  await sides.getByRole('radio', { name: '左' }).click();
  await expect.poll(async () => (await cur(page)).hide?.angle).toBe(180);
  await sides.getByRole('radio', { name: '不藏' }).click();
  await expect.poll(async () => (await cur(page)).hide).toBeUndefined();
  await page.locator('body').click({ position: { x: 5, y: 880 } });
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await cur(page)).hide?.angle).toBe(180);

  /* 重新整理（自動儲存）之後還在 */
  await page.reload();
  await expect(layer(page)).toBeVisible();
  await expect
    .poll(async () => (await cur(page))?.hide)
    .toEqual({ angle: 180, width: 120, depth: 0 });
  expect(errors).toEqual([]);
});

test('讀 token-workshop 的 Hide a side（原作做的樣本）：讀進來、沒有「略過」的說明', async ({
  page,
}) => {
  const errors = await open(page);
  await dropInput(page).setInputFiles(
    file('tw-hide.webp', fixture('tw-b922955-hide.webp'), 'image/webp'),
  );
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟成棋子' }).click();
  await expect.poll(async () => (await cur(page))?.image?.name).toBe('tw-hide');
  expect((await cur(page)).hide).toEqual({ angle: 90, width: 120, depth: 0 });
  await expect(page.getByText('已開啟 1 個嵌了設定的棋子').first()).toBeVisible();
  await expect(page.getByText(/略過/)).toHaveCount(0);
  await expect.poll(async () => (await stats(page))?.partial ?? 0).toBeGreaterThan(0);
  /* 「出框」分頁：選的是「下」 */
  await tab(page, '出框').click();
  await expect(
    page.getByRole('radiogroup', { name: '藏起來的一邊' }).getByRole('radio', { name: '下' }),
  ).toHaveAttribute('aria-checked', 'true');
  expect(errors).toEqual([]);
});
