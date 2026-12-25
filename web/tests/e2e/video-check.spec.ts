/** 影片交件檢查：範例、放影片、記要改的、重新整理後接回、新的一版、設定圖、檔名、匯出、視覺回歸 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { encodePng } from '../../src/core/encode/png';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const ID = 'video-check';
const tab = (page: Page, name: string) =>
  page.getByRole('tab', { name: new RegExp(`^${name}`) }).click();
const view = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const btn = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** v1：0–2 秒、2–4 秒（第 3 秒閃一格黃的）、4–6 秒（第 5 秒後停住）；2–4.4 秒沒有聲音。v2 沒有閃 */
const clip = async (v: 1 | 2, name = '霧港_c001.webm') => ({
  name,
  mimeType: 'video/webm',
  buffer: await readFile(path.join(import.meta.dirname, `fixtures/video-check-v${v}.webm`)),
});
const put = async (page: Page, ...files: Awaited<ReturnType<typeof clip>>[]) =>
  page.locator('input[type=file][multiple][accept*="mkv"]').first().setInputFiles(files);
const done = (page: Page) =>
  expect(page.getByTestId('check-info')).toBeVisible({ timeout: 30_000 });
const codes = (page: Page) =>
  page.getByTestId('finding').evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.code));
async function sample(page: Page) {
  await btn(page, '用範例影片試試').click();
  await done(page);
}

test('範例：八個鏡頭，故意放的問題都挑出來', async ({ page }) => {
  const errors = await openTool(page, ID);
  await sample(page);
  await tab(page, '該看的');
  expect(await codes(page)).toEqual(
    expect.arrayContaining(['freeze', 'bright', 'flash', 'black', 'short', 'jump']),
  );
  await view(page, '鏡頭');
  await expect(page.getByTestId('shot')).toHaveCount(8);
  await view(page, '接點');
  await expect(page.getByTestId('joint')).toHaveCount(7);
  expect(errors).toEqual([]);
});

test('放影片：資訊、切鏡頭、閃一格、停住、沒聲音；可以自己切開與合併', async ({ page }) => {
  const errors = await openTool(page, ID);
  await put(page, await clip(1));
  await done(page);
  await expect(page.getByTestId('check-info')).toContainText('320×180');
  await expect(page.getByTestId('check-info')).toContainText('VP9＋Opus');
  await tab(page, '該看的');
  expect((await codes(page)).sort()).toEqual(['flash', 'freeze', 'silence']);
  await page
    .getByTestId('finding')
    .filter({ hasText: '閃一格' })
    .getByRole('button', { name: /^0:/ })
    .click();
  await expect(page.getByTestId('check-where')).toContainText('0:03.00・第 2 個鏡頭');
  await btn(page, '下一格').click();
  await btn(page, '從這格切開').click();
  await view(page, '鏡頭');
  await expect(page.getByTestId('shot')).toHaveCount(4);
  await btn(page, '併到前一個').nth(1).click();
  await expect(page.getByTestId('shot')).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('連續併兩個、一邊併一邊按「沒問題」：都算數', async ({ page }) => {
  const errors = await openTool(page, ID);
  await sample(page);
  await view(page, '鏡頭');
  await expect(page.getByTestId('shot')).toHaveCount(8);
  /* 同一瞬間按：第二個不會用第一個做完之前的樣子蓋掉 */
  const press = (list: [string, number][]) =>
    page.evaluate((l) => {
      const found = l.map(
        ([name, i]) =>
          [...document.querySelectorAll<HTMLButtonElement>('[data-testid=shot] button')].filter(
            (b) => b.textContent?.trim() === name,
          )[i]!,
      );
      for (const b of found) b.click();
    }, list);
  await press([
    ['併到前一個', 1],
    ['併到前一個', 3],
  ]);
  await expect(page.getByTestId('shot')).toHaveCount(6);
  await press([
    ['併到前一個', 0],
    ['沒問題', 3],
  ]);
  await expect(page.getByTestId('shot')).toHaveCount(5);
  await expect(page.getByTestId('shot').locator('button[aria-pressed=true]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('要改的：從「該看的」記下、圈起來、重新整理後接回同一支、放新的一版', async ({ page }) => {
  await openTool(page, ID);
  await put(page, await clip(1));
  await done(page);
  await tab(page, '該看的');
  await page
    .getByTestId('finding')
    .filter({ hasText: '閃一格' })
    .getByRole('button', { name: '要改' })
    .click();
  await expect(page.getByTestId('note')).toHaveCount(1);
  await page.getByLabel('要怎麼改').fill('拿掉這一格');
  await btn(page, '在畫面上圈起來').click();
  const pad = (await page.getByTestId('check-pad').boundingBox())!;
  await page.mouse.move(pad.x + pad.width * 0.2, pad.y + pad.height * 0.2);
  await page.mouse.down();
  await page.mouse.move(pad.x + pad.width * 0.6, pad.y + pad.height * 0.7, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId('check-box')).toBeVisible();
  await page.waitForTimeout(900);

  await page.reload();
  await expect(page.getByText('再放一次「霧港_c001.webm」')).toBeVisible();
  await page
    .locator('main input[type=file][accept*="mkv"]')
    .last()
    .setInputFiles([await clip(1)]);
  await expect(page.getByTestId('check-video')).toBeVisible();
  await tab(page, '要改的');
  await expect(page.getByTestId('note')).toContainText('拿掉這一格');

  await tab(page, '影片');
  await put(page, await clip(2));
  await expect(page.getByLabel('影片清單')).toContainText('第 2 版');
  await tab(page, '該看的');
  await expect.poll(() => codes(page), { timeout: 30_000 }).not.toContain('flash');
  await tab(page, '要改的');
  await expect(page.getByTestId('note')).toContainText('第 1 版記的');
  await page.getByTestId('note').getByRole('button', { expanded: false }).first().click();
  await expect(page.getByRole('img', { name: '上一版的這一格' })).toBeVisible();
  await btn(page, '改好了').click();
  await expect(page.getByTestId('notes-count')).toHaveText('還有 0 個要改，改好了 1 個。');
});

test('檢查表：過關、不用看、自己加的項目、換一套', async ({ page }) => {
  await openTool(page, ID);
  await sample(page);
  await tab(page, '檢查表');
  const first = page.getByTestId('check-item').first();
  await first.getByRole('button', { name: '過關' }).click();
  await expect(first.getByRole('button', { name: '過關' })).toHaveAttribute('aria-pressed', 'true');
  await first.getByRole('button', { name: '不用看' }).click();
  await expect(first.getByRole('button', { name: '不用看' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await btn(page, '改檢查表的項目').click();
  await btn(page, '加一項').first().click();
  await page.getByLabel('項目', { exact: true }).nth(4).fill('懷錶停在 11 點');
  await page.getByLabel('換成現成的').click();
  await page.getByRole('option', { name: /跑團/ }).click();
  await btn(page, '換').click();
  await btn(page, '改好了').click();
  await expect(page.getByTestId('check-item').filter({ hasText: '懷錶停在 11 點' })).toHaveCount(1);
});

test('設定圖、檔名的跳號、播放與畫面的樣子', async ({ page }) => {
  await openTool(page, ID);
  await put(page, await clip(1), await clip(2, '霧港_c003.webm'));
  await expect(page.getByLabel('影片清單').getByRole('listitem')).toHaveCount(2);
  await done(page);
  await page.getByLabel('檔名的格式').fill('霧港_c###');
  await expect(page.getByLabel('規格和檔名')).toContainText('2');
  const data = new Uint8ClampedArray(40 * 40 * 4).fill(200);
  await page
    .locator('input[type=file][accept*="image"]:not([accept*="mkv"])')
    .first()
    .setInputFiles({
      name: '夜行者.png',
      mimeType: 'image/png',
      buffer: Buffer.from(await encodePng(data, 40, 40)),
    });
  await expect(page.getByLabel('設定圖的名字')).toHaveValue('夜行者');
  await view(page, '對設定圖');
  await expect(page.getByText('夜行者', { exact: true }).first()).toBeVisible();
  await view(page, '播放');
  await page.getByRole('radio', { name: '左右相反' }).click();
  await expect(page.locator('[data-look=mirror]')).toBeVisible();
  await page.getByLabel('參考線').click();
  await page.getByRole('option', { name: /手機/ }).click();
  await expect(page.getByTestId('check-guides')).toBeVisible();
  await btn(page, '下一個鏡頭').click();
  await expect(page.getByTestId('check-where')).toContainText('第 2 個鏡頭');
  await page.keyboard.press('n');
  await expect(page.getByTestId('note')).toHaveCount(1);
});

test('匯出：清單、CSV、字幕檔、畫面、報告與空白檢查表的 PDF', async ({ page }) => {
  await openTool(page, ID);
  await sample(page);
  const before = await (async () => {
    await view(page, '報告');
    return canvasPrint(page, 'report-canvas');
  })();
  await tab(page, '該看的');
  await page.getByTestId('finding').first().getByRole('button', { name: '要改' }).click();
  await expect(page.getByTestId('note')).toHaveCount(1);
  await tab(page, '匯出');
  await page.getByLabel('作品名稱').fill('霧港夜行');
  const save = async (name: string) => {
    const d = await download(page, () => btn(page, name).click());
    return { name: d.suggestedFilename(), data: await bytesOf(d) };
  };
  const csv = await save('表格（CSV）');
  expect(csv.name).toBe('霧港夜行-要改的.csv');
  expect(csv.data.toString('utf8').split('\r\n')).toHaveLength(3);
  expect((await save('字幕檔（SRT）')).data.toString('utf8')).toMatch(/^1\n00:00:\d\d,\d{3} --> /);
  const zip = unzipSync(new Uint8Array((await save('要改的畫面（ZIP）')).data));
  expect(Object.keys(zip)).toHaveLength(1);
  const pdf = await save('報告存成 PDF');
  expect(pdf.name).toBe('霧港夜行-檢查報告.pdf');
  expect(pdf.data.subarray(0, 5).toString()).toBe('%PDF-');
  expect((await save('存成 PDF')).data.subarray(0, 5).toString()).toBe('%PDF-');
  await view(page, '報告');
  await expect.poll(() => canvasPrint(page, 'report-canvas')).not.toBe(before);
});

visualTests(ID, async (page) => {
  await sample(page);
  await tab(page, '該看的');
  await expect(page.getByTestId('finding').first()).toBeVisible();
});
