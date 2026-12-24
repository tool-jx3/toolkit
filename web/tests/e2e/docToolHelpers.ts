/** 2026-12-22 一批新工具（密碼謎題、拼圖、路線圖、錄音道具、光束機關、星域圖）共用的端對端測試小工具 */
import { readFile } from 'node:fs/promises';
import { type Download, expect, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

/** 工具的網址；併進別的工具的部分是那一頁的 `#<部分的 id>` */
export function toolUrl(id: string): string {
  const tool = getTool(id);
  if (!tool) throw new Error(`registry 沒有 ${id}`);
  return `/${outputDir(tool)}/${tool.id === id ? '' : `#${id}`}`;
}

export async function openTool(page: Page, id: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(toolUrl(id));
  await expect(page.getByRole('heading', { level: 1, name: getTool(id)?.name })).toBeVisible();
  return errors;
}

export async function download(page: Page, click: () => Promise<unknown>): Promise<Download> {
  const [d] = await Promise.all([page.waitForEvent('download'), click()]);
  return d;
}
export const bytesOf = async (d: Download): Promise<Buffer> => readFile(await d.path());

/** 0.4 秒內的變更會併成一步復原；要分成兩步時先等一下 */
export const nextStep = (page: Page) => page.waitForTimeout(450);

/** 1280 與 390 的視覺回歸；390 不可以橫向捲動 */
export function visualTests(id: string, prepare?: (page: Page) => Promise<unknown>) {
  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ] as const)
    test(`視覺回歸 ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const errors = await openTool(page, id);
      await prepare?.(page);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over).toBeLessThanOrEqual(0);
      await expect(page).toHaveScreenshot(`${id}-${width}.png`, { fullPage: true });
      expect(errors).toEqual([]);
    });
}

/** 按「玩家的 HTML」下載，開成一個獨立的網頁；回傳 HTML */
export async function openPlayerHtml(page: Page, testId: string): Promise<string> {
  await page.getByRole('tab', { name: '匯出', exact: true }).click();
  await page.getByTestId(testId).click();
  const save = page.getByTestId(`${testId}-dialog`).getByRole('button', { name: '下載 HTML' });
  await expect(save).toBeEnabled({ timeout: 20_000 });
  const html = await readFile(await (await download(page, () => save.click())).path(), 'utf8');
  await page.route('**/player.html', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }),
  );
  await page.goto('/player.html');
  return html;
}

/** 畫布的內容（換了設定之後是不是真的重畫） */
export const canvasPrint = (page: Page, testId: string): Promise<string> =>
  page.getByTestId(testId).evaluate((e) => (e as HTMLCanvasElement).toDataURL('image/jpeg', 0.4));
