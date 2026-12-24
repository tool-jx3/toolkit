/** 服裝紙型產生器（F01～F23）。規格：docs/refactor/specs/sewing-pattern.md 第 6 節。版型對不對在單元測試，這裡看操作與檔案。 */
import { expect, type Page, test } from '@playwright/test';
import { decodePixels, parseChunks, readIhdr } from '../helpers/png';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'sewing-pattern';
test.describe.configure({ timeout: 90_000 });

interface Hook {
  now(): { who: string; size: string; own: Record<string, number>; d: Record<string, unknown> };
  view(): { tab: string; part: string; look: { yaw: number } };
}
const now = (page: Page) => page.evaluate(() => (window.__sew as Hook).now());
const view = (page: Page) => page.evaluate(() => (window.__sew as Hook).view());
declare global {
  interface Window {
    __sew?: unknown;
  }
}
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
/** 換了設定以後會等一下才開始縫：先等它忙起來 */
async function sewn(page: Page) {
  await page.waitForTimeout(250);
  await expect(page.getByTestId('sew-canvas')).toHaveAttribute('data-ready', 'true', {
    timeout: 60_000,
  });
}
async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, ID);
  await page.waitForFunction(() => !!window.__sew);
  return errors;
}
async function save(page: Page, name: string): Promise<{ name: string; bytes: Buffer }> {
  await page.getByRole('button', { name, exact: true }).last().click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  const d = await download(page, () => link.click());
  return { name: d.suggestedFilename(), bytes: await bytesOf(d) };
}

test('範本、身體、自己的尺寸', async ({ page }) => {
  const errors = await open(page);
  await sewn(page);
  const before = await canvasPrint(page, 'sew-canvas');
  await page.getByTestId('sew-sample-maid').click();
  expect((await now(page)).d).toMatchObject({ collar: 'peter', skirt: 'flare' });
  await sewn(page);
  expect(await canvasPrint(page, 'sew-canvas')).not.toBe(before);
  await expect(
    page.getByTestId('sew-pieces').getByRole('button', { name: '前裙片' }),
  ).toBeVisible();

  await tab(page, '身體');
  const bust = page.getByRole('spinbutton', { name: '胸圍' });
  await bust.fill('92');
  await bust.press('Enter');
  expect((await now(page)).own.bust).toBe(92);
  await tab(page, '開始');
  await page.getByTestId('sew-sample-wizard').click();
  expect(await now(page)).toMatchObject({ who: 'woman', own: { bust: 92 } });
  await tab(page, '身體');
  await page.getByRole('button', { name: '改回參考值' }).click();
  expect((await now(page)).own).toEqual({});
  await radio(page, '娃娃');
  expect((await now(page)).who).toBe('doll');
  expect(errors).toEqual([]);
});

test('款式：換一樣、配不上的讓開、改到的紙型變色、抽皺的公分數', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '款式');
  await radio(page, '水手領');
  expect((await now(page)).d).toMatchObject({ collar: 'sailor', neck: 'v' });
  await expect(page.getByText(/也換成：.*V 領/).first()).toBeVisible();
  await radio(page, '圓領');
  expect((await now(page)).d).toMatchObject({ collar: 'none', neck: 'round' });

  await page.getByTestId('sew-part-skirt').click();
  await radio(page, '抽皺裙');
  await expect(page.getByTestId('sew-gather')).toContainText(
    /裙子的腰：[\d.]+ 公分縮成 [\d.]+ 公分/,
  );
  await page.waitForTimeout(1700);
  const board = await canvasPrint(page, 'sew-board');
  await page.getByRole('slider', { name: '裙長' }).press('ArrowRight');
  await expect.poll(() => canvasPrint(page, 'sew-board')).not.toBe(board);

  await page.getByTestId('sew-pieces').getByRole('button', { name: '前裙片' }).click();
  await expect(page.getByTestId('sew-piece-info')).toContainText(
    /前裙片：.*寬 [\d.]+、長 [\d.]+ 公分/,
  );

  await radio(page, '褲子');
  await radio(page, '燈籠褲');
  expect((await now(page)).d).toMatchObject({ kind: 'pants', legs: 'bloomer' });
  await expect(
    page.getByTestId('sew-pieces').getByRole('button', { name: '前褲片' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('立體預覽：背面、鍵盤、點袖子就去改袖子', async ({ page }) => {
  const errors = await open(page);
  await sewn(page);
  await page.getByRole('button', { name: '背面', exact: true }).click();
  expect((await view(page)).look.yaw).toBe(180);
  const canvas = page.getByTestId('sew-canvas');
  await canvas.press('Home');
  await canvas.press('ArrowRight');
  expect((await view(page)).look.yaw).toBeCloseTo(32, 0);
  await canvas.press('Home');
  await page.waitForTimeout(300);
  /* 上臂的中間 */
  const r = (await canvas.boundingBox())!;
  await page.mouse.click(r.x + r.width * 0.73, r.y + r.height * 0.36);
  expect(await view(page)).toMatchObject({ tab: 'style', part: 'sleeve' });

  await tab(page, '布料');
  const plain = await canvasPrint(page, 'sew-canvas');
  await radio(page, '格紋');
  await expect.poll(() => canvasPrint(page, 'sew-canvas')).not.toBe(plain);
  expect(errors).toEqual([]);
});

test('提醒、縫製順序、布與材料、邊長檢查', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '款式');
  await radio(page, '沒有領子');
  await page.getByTestId('sew-part-open').click();
  await radio(page, '套頭');
  await expect(page.getByTestId('sew-notes')).toContainText('套不進去');
  await page.getByRole('button', { name: '改成前開拉鍊' }).click();
  await expect(page.getByTestId('sew-notes')).toHaveCount(0);

  await expect(page.getByTestId('sew-steps').getByRole('listitem').first()).toContainText('剪布');
  await expect(page.getByTestId('sew-steps')).toContainText('裝拉鍊');
  await tab(page, '布與材料');
  await expect(page.getByTestId('sew-cutting')).toContainText(/寬 110、長 \d+ 公分/);
  await expect(page.getByTestId('sew-cutting')).toContainText('拉鍊');
  await tab(page, '邊長檢查');
  const rows = page.getByTestId('sew-check').getByRole('row');
  expect(await rows.count()).toBeGreaterThan(5);
  for (const t of await page
    .getByTestId('sew-check')
    .locator('tbody tr td:last-child')
    .allTextContents())
    expect(Number(t)).toBeLessThan(0.06);
  expect(errors).toEqual([]);
});

test('匯出：分頁 PDF、整張 PDF、SVG、正面背面', async ({ page }) => {
  const errors = await open(page);
  await sewn(page);
  await tab(page, '匯出');
  await expect(page.getByTestId('sew-pages')).toContainText(/紙型 \d+ 張/);
  const pdf = await save(page, '匯出 PDF（分頁）');
  expect(pdf.name).toBe('基本襯衫_A4.pdf');
  expect(pdf.bytes.subarray(0, 5).toString()).toBe('%PDF-');
  await radio(page, 'PDF（整張）');
  expect((await save(page, '匯出 PDF（整張）')).name).toBe('基本襯衫_整張.pdf');
  await radio(page, 'SVG');
  const svg = (await save(page, '匯出 SVG')).bytes.toString('utf8');
  expect(svg).toMatch(/^<svg [^>]*width="[\d.]+mm"/);
  expect(svg).toContain('<title>前片</title>');

  await page.getByRole('button', { name: '圖片', exact: true }).click();
  const png = await save(page, '匯出 正面背面 PNG').catch(() => null);
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' }).last();
  const bytes = png?.bytes ?? (await bytesOf(await download(page, () => link.click())));
  const chunks = parseChunks(bytes);
  const head = readIhdr(chunks);
  expect([head.width, head.height]).toEqual([1800, 1200]);
  const idat = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  const px = decodePixels(new Uint8Array(idat), head.width, head.height, head.colorType);
  const alpha = (u: number, v: number) =>
    px[(Math.floor(v * head.height) * head.width + Math.floor(u * head.width)) * 4 + 3];
  expect(alpha(0.01, 0.02)).toBe(0);
  expect([alpha(0.25, 0.35), alpha(0.75, 0.35)]).toEqual([255, 255]);
  expect(errors).toEqual([]);
});

visualTests(ID, async (page) => {
  await sewn(page);
  await page.waitForTimeout(400);
});
