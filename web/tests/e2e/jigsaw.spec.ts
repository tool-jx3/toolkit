/** 拼圖線索：切法、先不給的片、試玩、玩家的 HTML（真的拼完、記住進度）、單片 ZIP、切線 SVG、自己的圖、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { cutPuzzle } from '../../src/tools/jigsaw/cut';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const ID = 'jigsaw';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();

async function setSize(page: Page, cols: number, rows: number) {
  await tab(page, '切割');
  for (const [name, v] of [
    ['欄', cols],
    ['列', rows],
  ] as const) {
    await page.getByRole('spinbutton', { name, exact: true }).fill(String(v));
    await page.getByRole('spinbutton', { name, exact: true }).press('Enter');
  }
  await expect(page.getByTestId('jigsaw-count')).toContainText(`共 ${cols * rows} 片`);
}

test('玩家的 HTML：打散、拖到外框裡會固定、拼好顯示文字、重新整理後還是拼好的', async ({
  page,
}) => {
  const errors = await openTool(page, ID);
  await setSize(page, 2, 2);
  await tab(page, '匯出');
  await page.getByTestId('jigsaw-html').click();
  const dialog = page.getByTestId('jigsaw-html-dialog');
  await expect(dialog.getByRole('button', { name: '下載 HTML' })).toBeEnabled();
  const file = await download(page, () =>
    dialog.getByRole('button', { name: '下載 HTML' }).click(),
  );
  const html = await readFile(await file.path(), 'utf8');
  await page.route('**/player.html', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.goto('/player.html');
  const root = page.locator('.jg');
  await expect(root).toHaveAttribute('data-ready', 'yes');
  await expect(root).toHaveAttribute('data-groups', '4');
  await page.getByRole('button', { name: '重新打散' }).click();
  /* 工具的預設切法（model.ts 的 initialDoc），改成 2 × 2 */
  const cut = cutPuzzle({
    cols: 2,
    rows: 2,
    layout: 'grid',
    tab: 'round',
    jitter: 40,
    tabSize: 100,
    seed: 1,
    width: 1200,
    height: 900,
  });
  const saved = () =>
    page.evaluate(() => {
      const k = Object.keys(localStorage).find((x) => x.includes('jigsaw:progress')) ?? '';
      return JSON.parse(localStorage.getItem(k) ?? 'null') as { p: number[][] };
    });
  const box = await page.locator('.jg-canvas').boundingBox();
  if (!box) throw new Error('沒有畫布');
  const k = box.width / (1200 * 1.8);
  const ox = 1200 * 0.4;
  const oy = (900 * 0.35) / 2;
  for (let i = 0; i < 4; i++) {
    const piece = cut.pieces[i]!;
    const [dx, dy] = (await saved()).p[i]!;
    const to = [box.x + (piece.cx + ox) * k, box.y + (piece.cy + oy) * k] as const;
    await page.mouse.move(to[0] + dx! * k, to[1] + dy! * k);
    await page.mouse.down();
    await page.mouse.move(to[0] + 5, to[1] - 4, { steps: 4 });
    await page.mouse.up();
  }
  await expect(root).toHaveAttribute('data-done', '');
  await expect(page.getByText('拼好的海圖上')).toBeVisible();
  await page.reload();
  await expect(root).toHaveAttribute('data-done', '');
  expect(errors).toEqual([]);
});

test('先不給的片、不規則的切法、單片 ZIP 與切線 SVG', async ({ page }) => {
  const errors = await openTool(page, ID);
  await setSize(page, 4, 3);
  await page.getByRole('radio', { name: '不規則' }).click();
  await page.getByRole('button', { name: 'B2', exact: true }).click();
  await expect(page.getByTestId('jigsaw-missing')).toContainText('B2，共 1 片');
  await tab(page, '匯出');
  const zip = await download(page, () =>
    page.getByRole('button', { name: /單片透明 PNG/ }).click(),
  );
  const names = Object.keys(unzipSync(new Uint8Array(await bytesOf(zip))));
  expect(names.filter((n) => n.startsWith('拼片/'))).toHaveLength(11);
  expect(names).toContain('先不給的片/B2.png');
  expect(names).toContain('主持人/編號對照.png');
  const svg = await download(page, () => page.getByRole('button', { name: /切線 SVG/ }).click());
  expect((await bytesOf(svg)).toString()).toContain('width="20cm" height="15cm"');
  /* 試玩裡少一片 */
  await page.getByRole('radio', { name: '試玩' }).click();
  await expect(page.locator('.jg')).toHaveAttribute('data-groups', '11');
  expect(errors).toEqual([]);
});

test('自己的圖：放進來、重新整理後還在、拿掉改回範例', async ({ page }) => {
  const errors = await openTool(page, ID);
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 800;
    c.height = 400;
    const x = c.getContext('2d')!;
    x.fillStyle = '#2a7';
    x.fillRect(0, 0, 800, 400);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: '房間.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect(page.getByText('房間.png（800 × 400）')).toBeVisible();
  await expect(page.getByTestId('jigsaw-canvas')).toHaveAttribute('width', '800');
  await page.waitForTimeout(700);
  await page.reload();
  await expect(page.getByText('房間.png（800 × 400）')).toBeVisible();
  await page.getByRole('button', { name: '拿掉' }).click();
  await expect(page.getByTestId('jigsaw-canvas')).toHaveAttribute('width', '1200');
  expect(errors).toEqual([]);
});

visualTests(ID);
