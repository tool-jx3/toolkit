/** 規則書職業頁：填職業與技能、換風格與細節、放立繪與拖曳、接頁與跨頁、PDF、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'rule-canvas';
const FONT = fileURLToPath(
  new URL('../../src/core/fonts/files/cubic-11/Cubic_11.woff2', import.meta.url),
);
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const choose = (page: Page, group: string, name: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function pick(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}
const below = (page: Page) => page.getByTestId('rule-below');

test('職業：改文字、加、複製、刪、換頁', async ({ page }) => {
  const errors = await openTool(page, 'rulebook-page');
  await expect(below(page)).toContainText('第 6 頁，一共 4 頁');
  await changes(page, () => page.getByTestId('rule-name').fill('守燈人'));
  await changes(page, () => page.getByTestId('rule-stats').fill('體力 20\n運氣：3'));
  await button(page, '第 8 頁：鐘樓信使').click();
  await expect(page.getByTestId('rule-name')).toHaveValue('鐘樓信使');
  await expect(below(page)).toContainText('第 8 頁');
  await button(page, '複製這個職業').click();
  await expect(below(page)).toContainText('第 9 頁，一共 5 頁');
  await button(page, '刪掉選取的').click();
  await expect(below(page)).toContainText('一共 4 頁');
  await button(page, '加一個職業').click();
  await expect(page.getByTestId('rule-name')).toHaveValue('新職業');
  await expect(below(page)).toContainText('第 10 頁，一共 5 頁');
  expect(errors).toEqual([]);
});

test('技能：改內容、貼上試算表、換欄位、接到下一頁', async ({ page }) => {
  const errors = await openTool(page, 'rulebook-page');
  await tab(page, '技能');
  await changes(page, () => page.getByTestId('rule-skill-name').fill('點亮'));
  await changes(page, () => page.getByTestId('rule-skill-effect').fill('**全部**的燈都亮了。'));
  await button(page, '貼上試算表').click();
  const rows = Array.from({ length: 30 }, (_, i) => `技能${i}\t主要\t${i}\t近\t效果${i}\t敘述`);
  await page.getByTestId('rule-paste').fill(rows.join('\n'));
  await button(page, '加 30 個在後面').click();
  await expect(page.getByTestId('rule-skills').locator('[data-drag-handle]')).toHaveCount(35);
  await expect(below(page)).not.toContainText('一共 4 頁');
  await page.getByTestId('rule-paste').fill('名稱\t效果\n只有這個\t做一件事');
  await button(page, '換掉原本的').click();
  await expect(page.getByTestId('rule-skills').locator('[data-drag-handle]')).toHaveCount(1);
  await expect(below(page)).toContainText('一共 4 頁');
  await changes(page, () => pick(page, '現成的欄位', '施法'));
  await expect(page.getByLabel('環階', { exact: true })).toBeVisible();
  await changes(page, () => button(page, '拿掉第 1 欄').click());
  await expect(page.getByRole('combobox', { name: '現成的欄位', exact: true })).toContainText(
    '自訂',
  );
  expect(errors).toEqual([]);
});

test('風格與細節：整套、混搭、配色、版面、名字、技能表、紙面', async ({ page }) => {
  const errors = await openTool(page, 'rulebook-page');
  await tab(page, '風格');
  for (const name of ['古老典籍', '終端機', '漫畫'])
    await changes(page, () => choose(page, '整套風格', name));
  await changes(page, () => page.getByTestId('rule-mix').click());
  await changes(page, () => choose(page, '整套風格', '黑白同人誌'));
  await changes(page, () => pick(page, '現成的配色', '森林'));
  await changes(page, () => page.getByRole('radio', { name: '單色', exact: true }).click());
  await changes(page, () => page.getByRole('slider', { name: '白邊' }).press('End'));
  await tab(page, '細節');
  for (const name of ['立繪在旁邊', '橫幅', '立繪在中間', '圖鑑', '淡底立繪', '純文字', '立繪滿版'])
    await changes(page, () => choose(page, '版面', name));
  await changes(page, () => choose(page, '名字的畫法', '一字一格'));
  await changes(page, () => choose(page, '現成的技能表', '票券'));
  await changes(page, () => pick(page, '外框', '雙線框'));
  await expect(
    page.getByRole('radiogroup', { name: '現成的技能表' }).getByRole('radio', { checked: true }),
  ).toHaveCount(0);
  await changes(page, () => choose(page, '紙面的圖樣', '方格紙'));
  await changes(page, () => page.getByRole('slider', { name: '「方格紙」的濃淡' }).press('End'));
  expect(errors).toEqual([]);
});

test('放立繪、拖曳、復原、放回原位', async ({ page }) => {
  const errors = await openTool(page, 'rulebook-page');
  const image = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 800;
    const g = c.getContext('2d')!;
    g.fillStyle = '#d03030';
    g.beginPath();
    g.arc(200, 400, 190, 0, 7);
    g.fill();
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await changes(page, () =>
    page
      .locator('input[type=file]')
      .first()
      .setInputFiles({
        name: '立繪.png',
        mimeType: 'image/png',
        buffer: Buffer.from(image, 'base64'),
      }),
  );
  await expect(page.getByText('立繪.png（400 × 800）')).toBeVisible();
  await expect(below(page)).not.toContainText('處理中');
  const handle = button(page, '移動名字');
  const from = (await handle.boundingBox())!;
  const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 30, { steps: 6 });
  await page.mouse.up();
  await expect
    .poll(async () => Math.round((await handle.boundingBox())!.x - from.x))
    .toBeGreaterThan(36);
  const to = (await handle.boundingBox())!;
  expect(Math.abs(to.x - from.x - 40)).toBeLessThan(3);
  expect(Math.abs(to.y - from.y - 30)).toBeLessThan(3);
  await button(page, '立繪和名字放回原位').click();
  await expect
    .poll(async () => Math.round((await handle.boundingBox())!.x))
    .toBe(Math.round(from.x));
  await button(page, '移動立繪').focus();
  await changes(page, () => page.keyboard.press('Shift+ArrowRight'));
  await button(page, '拿掉').click();
  await expect(page.getByRole('combobox', { name: '範例立繪' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('跨頁：立繪頁和技能頁在同一面，前面補空白頁', async ({ page }) => {
  const errors = await openTool(page, 'rulebook-page');
  await page.getByRole('radio', { name: '跨頁', exact: true }).click();
  const w = await page.getByTestId(ID).evaluate((c: HTMLCanvasElement) => c.width / c.height);
  expect(w).toBeGreaterThan(1.3);
  await tab(page, '細節');
  await changes(page, () => choose(page, '版面', '跨頁'));
  await expect(below(page)).toContainText('第 6 頁，一共 8 頁');
  await tab(page, '紙張');
  const first = page.getByRole('spinbutton', { name: '從第幾頁開始', exact: true });
  await first.fill('7');
  await first.blur();
  await expect(button(page, '第 7 頁：空白')).toBeVisible();
  await expect(below(page)).toContainText('第 8 頁，一共 9 頁');
  await pick(page, '紙的大小', '正方（182 × 182）');
  await expect
    .poll(() => page.getByTestId(ID).evaluate((c: HTMLCanvasElement) => c.width / c.height))
    .toBeCloseTo(2, 1);
  expect(errors).toEqual([]);
});

test('PDF：頁數、紙張、出血、只存一頁；純文字', async ({ page }) => {
  const errors = await openTool(page, 'rulebook-page');
  /* Google 字型換成 repo 裡的像素字型，不用連網路 */
  const font = await readFile(FONT);
  const cors = { 'access-control-allow-origin': '*' };
  await page.route(/fonts\.gstatic\.com/, (r) =>
    r.fulfill({ body: font, contentType: 'font/woff2', headers: cors }),
  );
  await page.route(/fonts\.googleapis\.com/, (r) =>
    r.fulfill({
      contentType: 'text/css',
      headers: cors,
      body: "@font-face{font-family:'x';src:url(https://fonts.gstatic.com/x.woff2) format('woff2');}",
    }),
  );
  await tab(page, '匯出');
  await choose(page, '圖的解析度', '200 dpi');
  const save = async () =>
    PDFDocument.load(
      await bytesOf(await download(page, () => page.getByTestId('rule-pdf').click())),
      {
        updateMetadata: false,
      },
    );
  const all = await save();
  expect(all.getPageCount()).toBe(4);
  expect(all.getTitle()).toBe('霧港職業手冊');
  const mm = (v: number) => (v * 72) / 25.4;
  expect(all.getPage(0).getWidth()).toBeCloseTo(mm(182), 0);
  await choose(page, '哪幾頁', '這一頁');
  await choose(page, '出血', '3 mm');
  await expect(page.getByTestId('rule-pdf')).toContainText('1 頁');
  const one = await save();
  expect(one.getPageCount()).toBe(1);
  expect(one.getPage(0).getWidth()).toBeCloseTo(mm(188), 0);
  expect(one.getPage(0).getTrimBox().width).toBeCloseTo(mm(182), 0);
  await expect(page.getByRole('textbox', { name: '「點燈人」的純文字' })).toHaveValue(
    /^職業／點燈人（LAMPLIGHTER）/,
  );
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('rulebook-page', async (page) => {
    await expect(below(page)).not.toContainText(/中。$/);
  });
});
