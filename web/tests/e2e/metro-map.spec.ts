/** 路線圖：拖車站、加站、插站、接線、轉彎、一次加站、玩家版、匯出、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'metro-map';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const station = (page: Page, name: string) =>
  page.getByRole('button', { name: `車站 ${name}`, exact: true });
const stops = (page: Page, n: number) => page.getByRole('button', { name: `停靠的站（${n}）` });

test('拖車站、復原；加站、插在中間、接線、刪站', async ({ page }) => {
  const errors = await openTool(page, ID);
  const lamp = station(page, '燈塔岬');
  const from = (await lamp.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 40, from.y + from.height / 2 - 40, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByTestId('metro-station-name')).toHaveValue('燈塔岬');
  await expect.poll(async () => (await lamp.boundingBox())!.x).toBeGreaterThan(from.x + 20);
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await lamp.boundingBox())!.x).toBeCloseTo(from.x, 0);

  await tab(page, '路線');
  await expect(stops(page, 8)).toBeVisible();
  await page.getByRole('radio', { name: '加站' }).click();
  /* 燈塔岬和舊漁港之間 */
  const a = (await lamp.boundingBox())!;
  const b = (await station(page, '舊漁港').boundingBox())!;
  await page.mouse.click((a.x + b.x + b.width) / 2, a.y + a.height / 2);
  await tab(page, '路線');
  await expect(stops(page, 9)).toBeVisible();
  await expect(
    page.getByRole('list', { name: '停靠的站' }).getByRole('listitem').nth(1),
  ).toContainText('新站 20');
  await page.getByRole('radio', { name: '接線' }).click();
  await station(page, '機場').click();
  await tab(page, '路線');
  await expect(stops(page, 10)).toBeVisible();
  await station(page, '機場').click();
  await tab(page, '路線');
  await expect(stops(page, 9)).toBeVisible();
  await page.getByRole('radio', { name: '移動' }).click();
  await station(page, '新站 20').focus();
  await page.keyboard.press('Delete');
  await expect(station(page, '新站 20')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('新的線一次貼站名、玩家版看不到不存在的站、搭車、匯出', async ({ page }) => {
  const errors = await openTool(page, ID);
  await page.getByRole('button', { name: '加一條線' }).click();
  await page.getByTestId('metro-names').fill('東站\n倉庫\n水族館');
  await page.getByRole('button', { name: '加站', exact: true }).click();
  await expect(stops(page, 3)).toBeVisible();
  await expect(station(page, '水族館')).toBeVisible();
  await expect(station(page, '零號月台')).toBeVisible();
  await page.getByRole('radio', { name: '玩家版' }).click();
  await expect(station(page, '零號月台')).toHaveCount(0);

  await page.getByRole('radio', { name: '車廂路線條' }).click();
  await expect(page.getByTestId('metro-board')).toBeVisible();
  await page.getByRole('button', { name: '怎麼搭車' }).click();
  await page.getByLabel('從', { exact: true }).click();
  await page.getByRole('option', { name: '燈塔岬' }).click();
  await page.getByLabel('到', { exact: true }).click();
  await page.getByRole('option', { name: '機場' }).click();
  await expect(page.getByTestId('metro-route')).toContainText('轉搭機場快線');

  await tab(page, '匯出');
  const zip = await download(page, () => page.getByRole('button', { name: /全部打包/ }).click());
  const names = Object.keys(unzipSync(new Uint8Array(await bytesOf(zip))));
  expect(names).toContain('1-玩家版.png');
  expect(names.filter((n) => n.startsWith('車廂路線條'))).toHaveLength(5);
  expect(names.some((n) => n.includes('末班線'))).toBe(false);
  expect(errors).toEqual([]);
});

visualTests(ID);
