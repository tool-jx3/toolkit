/** 2026-12-22 一批新工具（密碼謎題、拼圖、路線圖、錄音道具、光束機關、星域圖）共用的端對端測試小工具 */
import { readFile } from 'node:fs/promises';
import { type Download, expect, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

export async function openTool(page: Page, id: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) =>
    r.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  const tool = getTool(id);
  if (!tool) throw new Error(`registry 沒有 ${id}`);
  await page.goto(`/${outputDir(tool)}/`);
  await expect(page.getByRole('heading', { level: 1, name: tool.name })).toBeVisible();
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
