/** 像素圖示：挑、找、換色、改格子、AI 的回答、排成一張、存檔、整組打包 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'pixel-icon';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const see = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: '預覽', exact: true }).getByRole('radio', { name }).click();
const print = (page: Page) => canvasPrint(page, 'icon-canvas');
/** 做了這件事之後圖有變 */
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await print(page);
  await act();
  await expect.poll(() => print(page)).not.toBe(before);
}
const cell = async (page: Page, x: number, y: number) => {
  const b = (await page.getByTestId('icon-editor').boundingBox())!;
  return [b.x + ((x + 0.5) * b.width) / 28, b.y + ((y + 0.5) * b.height) / 28] as const;
};

test('挑一個、用名字找、換配色、只換這個圖示的顏色', async ({ page }) => {
  const errors = await openTool(page, ID);
  const list = page.getByRole('group', { name: '圖示', exact: true });
  await changes(page, () => list.getByRole('button', { name: '甜甜圈', exact: true }).click());
  await page.getByRole('textbox', { name: '找名字' }).fill('藥水');
  await changes(page, () => list.getByRole('button', { name: '治療藥水', exact: true }).click());
  await page.getByRole('textbox', { name: '找名字' }).fill('沒有這種');
  await expect(page.getByText('沒有名字裡有「沒有這種」的圖示。')).toBeVisible();
  await tab(page, '顏色');
  await changes(page, () => page.getByRole('button', { name: '霓虹夜', exact: true }).click());
  await changes(page, () => page.getByRole('button', { name: '莓紅換成藍' }).click());
  await changes(page, () => page.getByRole('button', { name: '還原這個圖示的顏色' }).click());
  expect(errors).toEqual([]);
});

test('改格子：拖曳是一步復原，站上附的圖示不會被改掉', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '自己畫');
  const editor = page.getByTestId('icon-editor');
  await expect(editor).toBeVisible();
  await page.getByRole('button', { name: '藍（本色）' }).click();
  const [x0, y0] = await cell(page, 2, 2);
  const [x1, y1] = await cell(page, 25, 2);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  await page.mouse.move(x1, y1, { steps: 4 });
  await page.mouse.up();
  const name = page.getByRole('textbox', { name: '名字' });
  await expect(name).toHaveValue('草莓蛋糕（改）');
  const pixel = (x: number, y: number) =>
    editor.evaluate(
      (e, [i, j]) => [
        ...(e as HTMLCanvasElement).getContext('2d')!.getImageData(i! * 20 + 10, j! * 20 + 10, 1, 1)
          .data,
      ],
      [x, y],
    );
  for (const x of [2, 13, 25]) expect(await pixel(x, 2)).toEqual([118, 197, 251, 255]);
  await page.getByRole('button', { name: /^復原/ }).click();
  await expect(name).toHaveCount(0);
  await expect.poll(() => pixel(2, 2)).toEqual([0, 0, 0, 0]);
  /* 鍵盤：從空白開始，往右一格畫一點 */
  await page.getByTestId('icon-blank').click();
  await editor.focus();
  for (const k of ['ArrowRight', 'ArrowRight', 'Space']) await page.keyboard.press(k);
  await expect.poll(() => pixel(14, 13)).toEqual([118, 197, 251, 255]);
  expect(errors).toEqual([]);
});

test('AI 的回答貼回來變成圖示，自動加外框', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '自己畫');
  await page.getByRole('button', { name: '請 AI 畫' }).click();
  await page.getByRole('textbox', { name: '想畫什麼' }).fill('紅色方塊');
  await expect(page.getByRole('textbox', { name: '給 AI 的提示詞' })).toHaveValue(/紅色方塊/);
  const answer = page.getByTestId('icon-answer');
  await answer.fill('我不會畫');
  await expect(page.getByText(/裡面找不到圖/)).toBeVisible();
  await expect(page.getByTestId('icon-read')).toBeDisabled();
  const row = `......${'f'.repeat(16)}......`;
  await answer.fill(`好的！\n\`\`\`\n${`${row}\n`.repeat(16)}\`\`\``);
  await page.getByTestId('icon-read').click();
  await expect(page.getByRole('textbox', { name: '名字' })).toHaveValue('紅色方塊');
  await see(page, '圖示');
  await changes(page, async () => {
    await see(page, '改格子');
    await page.getByTestId('icon-outline').click();
    await page.getByTestId('icon-shade').click();
    await see(page, '圖示');
  });
  expect(errors).toEqual([]);
});

test('排成一張：放進、拿掉、四種排法', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '排成一張');
  await expect(page.getByTestId('icon-below')).toHaveText('12 個');
  const list = page.getByRole('group', { name: '放進這一張' });
  await changes(page, () => list.getByRole('button', { name: '布丁', exact: true }).click());
  await expect(page.getByTestId('icon-below')).toHaveText('13 個');
  await list.getByRole('button', { name: '布丁', exact: true }).click();
  await expect(page.getByTestId('icon-below')).toHaveText('12 個');
  for (const name of ['圖鑑卡', '連續花紋', '整齊排'])
    await changes(page, () => page.getByRole('radio', { name, exact: true }).click());
  expect(errors).toEqual([]);
});

test('存 SVG 是向量、整類打包、動圖', async ({ page }) => {
  const errors = await openTool(page, ID);
  await tab(page, '匯出');
  await page.getByRole('radio', { name: 'SVG', exact: true }).click();
  await page.getByRole('button', { name: /^匯出 SVG/ }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  const svg = (await bytesOf(await download(page, () => link.click()))).toString('utf8');
  expect(svg).toContain('viewBox="0 0 320 320"');
  expect(svg).toContain('<path');
  expect(svg).not.toContain('<image');
  await page.getByRole('radio', { name: 'PNG', exact: true }).click();
  const zip = await download(page, () =>
    page.getByRole('button', { name: '打包下載 35 個（ZIP）' }).click(),
  );
  const files = unzipSync(new Uint8Array(await bytesOf(zip)));
  expect(Object.keys(files)).toHaveLength(35);
  expect(Object.keys(files)).toContain('003-草莓蛋糕.png');
  await see(page, '會動的');
  await page.getByRole('button', { name: /匯出 GIF/ }).click();
  await expect(link).toBeVisible({ timeout: 60_000 });
  const gif = await bytesOf(await download(page, () => link.click()));
  expect(gif.subarray(0, 6).toString('latin1')).toBe('GIF89a');
  expect(errors).toEqual([]);
});

visualTests(ID, (page) => tab(page, '排成一張'));
