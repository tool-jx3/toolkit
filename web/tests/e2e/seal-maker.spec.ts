/** 印章產生器：六種章、痕跡會變、透明的 PNG、蓋六次的 ZIP、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { download, nextStep, openTool, visualTests } from './docToolHelpers';

const ID = 'seal-maker';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
/** 畫布：四個角與中間的不透明度、總和 */
const look = (page: Page) =>
  page.getByTestId('seal-canvas').evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    for (let i = 3; i < px.length; i += 4) sum += px[i]!;
    return {
      corner: px[3]!,
      sum: Math.round(sum / 255),
      w: c.width,
      h: c.height,
      all: c.toDataURL(),
    };
  });

test('六種章都有墨、角落透明；換痕跡會變，復原回來', async ({ page }) => {
  const errors = await openTool(page, ID);
  const seen = new Set<string>();
  for (const k of ['圓章', '方印', '長條章', '日期章', '郵戳', '火漆']) {
    await page.getByTestId('seal-kind').click();
    await page.getByRole('option', { name: k, exact: true }).click();
    const s = await look(page);
    expect(s.corner, k).toBe(0);
    expect(s.sum, k).toBeGreaterThan(5000);
    seen.add(s.all);
  }
  expect(seen.size).toBe(6);
  await page.getByTestId('seal-kind').click();
  await page.getByRole('option', { name: '方印', exact: true }).click();
  const before = await look(page);
  await tab(page, '痕跡');
  await nextStep(page);
  await page.getByTestId('seal-again').click();
  await expect.poll(async () => (await look(page)).all).not.toBe(before.all);
  await page.getByRole('button', { name: '復原' }).click();
  await expect.poll(async () => (await look(page)).all).toBe(before.all);
  await tab(page, '印面');
  await page.getByRole('switch', { name: '白字' }).click();
  await expect.poll(async () => (await look(page)).sum).toBeGreaterThan(before.sum * 1.3);
  expect(errors).toEqual([]);
});

test('蓋 6 次：六張都不一樣', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '匯出');
  await page.getByRole('radio', { name: 'PNG', exact: true }).click();
  const file = await download(page, () => page.getByRole('button', { name: /蓋 6 次/ }).click());
  const zip = unzipSync(new Uint8Array(await readFile(await file.path())));
  const names = Object.keys(zip);
  expect(names).toHaveLength(6);
  expect(names[0]).toBe('圓章-北谷縣立精神療養院-1.png');
  expect(new Set(names.map((n) => Buffer.from(zip[n]!).toString('base64'))).size).toBe(6);
  expect(errors).toEqual([]);
});

test('換圖案、長的字', async ({ page }) => {
  const errors = await openTool(page, ID);
  const a = await look(page);
  await page.getByTestId('seal-emblem').click();
  await page.getByRole('button', { name: '章魚', exact: true }).click();
  await expect(page.getByTestId('seal-emblem')).toContainText('章魚');
  await expect.poll(async () => (await look(page)).all).not.toBe(a.all);
  await page.getByTestId('seal-top').fill('很長的單位名稱'.repeat(5));
  await expect.poll(async () => (await look(page)).corner).toBe(0);
  expect(errors).toEqual([]);
});

visualTests(ID);
