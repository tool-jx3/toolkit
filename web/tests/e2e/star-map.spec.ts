/** 星域圖：加星系、改名、搬移、接航線、航程、玩家版、打包、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'star-map';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const editor = (page: Page) => page.getByTestId('star-editor');
const cells = (page: Page, empty: boolean) =>
  editor(page)
    .getByRole('button')
    .evaluateAll(
      (els, e) =>
        els
          .map((x) => x.getAttribute('aria-label') ?? '')
          .filter((t) => t.endsWith(' 空的') === e)
          .map((t) => t.slice(0, 4)),
      empty,
    );
const cell = (page: Page, at: string) =>
  editor(page).getByRole('button', { name: new RegExp(`^${at} `) });

test('加兩個星系、改名、搬移、接航線、算航程', async ({ page }) => {
  const errors = await openTool(page, ID);
  const [one, two, three] = (await cells(page, true)) as [string, string, string];
  for (const [at, name] of [
    [one, '甲星'],
    [two, '乙星'],
  ] as const) {
    await cell(page, at).click();
    await page.getByRole('button', { name: '在這裡加一個星系' }).click();
    await page.getByTestId('star-name').fill(name);
    await expect(cell(page, at)).toHaveAttribute('aria-label', `${at} ${name}`);
  }
  await radio(page, '搬移');
  await cell(page, two).click();
  await cell(page, three).click();
  await expect(cell(page, three)).toHaveAttribute('aria-label', `${three} 乙星`);
  await expect(cell(page, two)).toHaveAttribute('aria-label', `${two} 空的`);
  await radio(page, '接航線');
  await cell(page, one).click();
  await cell(page, three).click();
  await expect(page.getByText('接上航線：甲星－乙星').first()).toBeVisible();
  await tab(page, '航程');
  await page.getByRole('combobox', { name: '從' }).click();
  await page.getByRole('option', { name: `${one} 甲星` }).click();
  await page.getByRole('combobox', { name: '到' }).click();
  await page.getByRole('option', { name: `${three} 乙星` }).click();
  await expect(page.getByTestId('star-trip')).toContainText('甲星、乙星。共 1 段');
  /* 重新整理後還在 */
  await page.waitForTimeout(900);
  await page.reload();
  await expect(cell(page, three)).toHaveAttribute('aria-label', `${three} 乙星`);
  expect(errors).toEqual([]);
});

test('鍵盤：方向鍵換格、Enter 選取；玩家不知道的星系在玩家的檔案裡沒有資料', async ({ page }) => {
  const errors = await openTool(page, ID);
  const at = (await cells(page, false))[0]!;
  const x = Number(at.slice(0, 2));
  const y = Number(at.slice(2));
  await cell(page, '0101').focus();
  for (let i = 1; i < x; i++) await page.keyboard.press('ArrowRight');
  for (let i = 1; i < y; i++) await page.keyboard.press('ArrowDown');
  await expect(cell(page, at)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('star-name')).toBeVisible();
  await radio(page, '有一顆星');
  await radio(page, '玩家版');
  await radio(page, '星系檔案');
  await expect(page.getByTestId('star-card')).toHaveAttribute('height', '600');
  expect(errors).toEqual([]);
});

test('產生新的星域可以復原；打包有兩張圖、星系檔案與手冊', async ({ page }) => {
  const errors = await openTool(page, ID);
  const labels = () =>
    editor(page)
      .getByRole('button')
      .evaluateAll((els) => els.map((x) => x.getAttribute('aria-label')).join('|'));
  const before = await labels();
  await page.getByTestId('star-generate').click();
  await expect.poll(labels).not.toBe(before);
  await page.getByRole('button', { name: '復原' }).click();
  await expect.poll(labels).toBe(before);
  await tab(page, '匯出');
  const zip = await download(page, () => page.getByRole('button', { name: /全部打包/ }).click());
  const files = unzipSync(new Uint8Array(await bytesOf(zip)));
  const names = Object.keys(files);
  expect(names).toContain('1-玩家版.png');
  expect(names).toContain('2-主持人版.png');
  expect(names.filter((n) => n.startsWith('星系檔案-')).length).toBeGreaterThan(5);
  expect(strFromU8(files['主持人手冊.txt']!)).toContain('【勢力】');
  expect(errors).toEqual([]);
});

visualTests(ID);
