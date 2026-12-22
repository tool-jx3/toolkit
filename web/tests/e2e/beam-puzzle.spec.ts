/** 光束機關：出題與復原、玩家的 HTML 照解法做會解開、推不動的說明、打包、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { lit, mirrorGrid, replay, trace } from '../../src/tools/beam-puzzle/core';
import { generate } from '../../src/tools/beam-puzzle/generate';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'beam-puzzle';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const KEYS = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
/* 工具打開時的範例題（model.ts 的 OPTIONS） */
const SAMPLE = generate({
  seed: 7,
  cols: 18,
  rows: 12,
  level: 'normal',
  mode: 'mix',
  traps: 2,
  pits: 3,
  decoys: 1,
});

test('玩家的 HTML：照解法推與轉就會解開，檔案裡沒有解答', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '匯出');
  await page.getByTestId('beam-html').click();
  const dialog = page.getByTestId('beam-html-dialog');
  const save = dialog.getByRole('button', { name: '下載 HTML' });
  await expect(save).toBeEnabled();
  const file = await download(page, () => save.click());
  const html = await readFile(await file.path(), 'utf8');
  expect(html).not.toContain('solved":');
  expect(html).not.toContain('"moves":[');
  await page.route('**/player.html', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.goto('/player.html');
  const root = page.locator('.bm');
  await expect(root).toHaveAttribute('data-ready', 'yes');
  await expect(root).not.toHaveAttribute('data-solved', '');
  const steps = replay(SAMPLE);
  let count = 0;
  for (const [i, m] of SAMPLE.moves.entries()) {
    const mirror = page.getByRole('button', { name: `鏡子 ${m.m + 1}`, exact: true });
    await mirror.focus();
    const n = m.type === 'turn' ? 1 : (m.n ?? 1);
    for (let k = 0; k < n; k++) await page.keyboard.press(m.type === 'turn' ? 'r' : KEYS[m.dir!]!);
    count += n;
    await expect(root).toHaveAttribute('data-moves', String(count));
    /* 畫面上的光束和 core.ts 算的一樣 */
    const now = lit(SAMPLE, trace(SAMPLE, mirrorGrid(SAMPLE, steps[i]!.mirrors)));
    expect(await root.evaluate((e) => e.hasAttribute('data-solved'))).toBe(now);
    expect(await root.evaluate((e) => e.hasAttribute('data-trap'))).toBe(steps[i]!.trap >= 0);
  }
  await expect(root).toHaveAttribute('data-solved', '');
  await expect(page.getByText('水晶亮了')).toBeVisible();
  await page.getByRole('button', { name: '退一步' }).click();
  await expect(root).not.toHaveAttribute('data-solved', '');
  await page.getByRole('button', { name: '重來' }).click();
  await expect(root).toHaveAttribute('data-moves', '0');
  /* 只能轉的鏡子推不動 */
  const turn = SAMPLE.start.findIndex((m) => m.kind === 'turn');
  await page.getByRole('button', { name: `鏡子 ${turn + 1}`, exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(root).toHaveAttribute('data-moves', '0');
  await expect(page.getByRole('status')).toContainText('推不動');
  expect(errors).toEqual([]);
});

test('出題：換一題、復原回上一題、重新整理後還在', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '主持人');
  const steps = page.getByTestId('beam-steps');
  const first = await steps.innerText();
  await tab(page, '題目');
  await page.getByRole('radio', { name: '只能轉' }).click();
  await page.getByRole('radio', { name: '困難' }).click();
  await page.getByTestId('beam-generate').click();
  await tab(page, '主持人');
  await expect(steps).not.toHaveText(first, { useInnerText: true, timeout: 15_000 });
  const second = await steps.innerText();
  expect(second).not.toMatch(/往.推/);
  await page.waitForTimeout(900);
  await page.reload();
  await tab(page, '主持人');
  await expect(steps).toHaveText(second, { useInnerText: true });
  expect(errors).toEqual([]);
});

test('復原會回到上一題', async ({ page }) => {
  await openTool(page, ID);
  await tab(page, '主持人');
  const steps = page.getByTestId('beam-steps');
  const first = await steps.innerText();
  await tab(page, '題目');
  await page.getByTestId('beam-generate').click();
  await tab(page, '主持人');
  await expect(steps).not.toHaveText(first, { useInnerText: true, timeout: 15_000 });
  await page.getByRole('button', { name: '復原' }).click();
  await expect(steps).toHaveText(first, { useInnerText: true });
});

test('打包：三張圖與主持人筆記', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '匯出');
  const zip = await download(page, () => page.getByRole('button', { name: /全部打包/ }).click());
  const files = unzipSync(new Uint8Array(await bytesOf(zip)));
  const names = Object.keys(files);
  expect(names.filter((n) => n.endsWith('.png'))).toHaveLength(3);
  const note = names.find((n) => n.endsWith('主持人筆記.txt'))!;
  expect(strFromU8(files[note]!)).toContain('鏡子 2（C5）往右推 5 格');
  expect(errors).toEqual([]);
});

visualTests(ID);
