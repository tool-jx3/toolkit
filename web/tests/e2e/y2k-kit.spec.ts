/** Y2K 裝飾素材：圖案、自己調、版面、質感與顏色、自己的圖、會動的、匯出、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'y2k-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const choose = (page: Page, group: string, name: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
const pick = async (page: Page, label: string, name: string | RegExp) => {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name, exact: typeof name === 'string' }).click();
};
/** 按下去之後畫面真的換了（只比對，不把整張圖寫進失敗訊息） */
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(async () => (await canvasPrint(page, ID)) !== before).toBe(true);
}
const pixel = (page: Page, x: number, y: number) =>
  page.getByTestId(ID).evaluate(
    (e, [u, v]) => {
      const c = e as HTMLCanvasElement;
      const at = [Math.floor(c.width * u!), Math.floor(c.height * v!)] as const;
      return [...c.getContext('2d')!.getImageData(at[0], at[1], 1, 1).data];
    },
    [x, y],
  );
const slide = (page: Page, name: string, key: 'Home' | 'End') =>
  page.getByRole('slider', { name, exact: true }).press(key);

test('圖案：換種類、變形與排列、每種質感、風格、底', async ({ page }) => {
  const errors = await openTool(page, 'y2k-kit');
  expect((await pixel(page, 0.01, 0.01))[3]).toBe(0);
  await pick(page, '種類', /^尖刺刺青/);
  await changes(page, () => choose(page, '圖案', '後腰刺青'));
  await expect(page.getByTestId('y2k-below')).toContainText('後腰刺青');
  await page.getByRole('button', { name: '變形與排列', exact: true }).click();
  await changes(page, () => slide(page, '寬', 'End'));
  await changes(page, () => slide(page, '傾斜', 'End'));
  for (const name of ['左右一對', '排一圈', '排一排', '越來越小'])
    await changes(page, () => choose(page, '排列', name));
  await changes(page, () => slide(page, '幾個', 'Home'));
  await changes(page, () => slide(page, '間隔', 'Home'));
  await changes(page, () =>
    page.getByRole('button', { name: '回到原本的樣子', exact: true }).click(),
  );
  await tab(page, '質感與顏色');
  for (const name of ['實心', '漸層', '空心', '多一圈線', '一圈一圈', '立體', '橫條'])
    await changes(page, () => choose(page, '質感', name));
  for (const name of ['網點', '網格', '錯位', '果凍', '發光', '像素', '鉻金屬'])
    await changes(page, () => choose(page, '質感', name));
  await changes(page, () => choose(page, '金屬的顏色', '金'));
  await changes(page, () => slide(page, '鼓起來的厚度', 'End'));
  await changes(page, () => slide(page, '光從哪裡來', 'Home'));
  await changes(page, () => slide(page, '外圍的邊', 'End'));
  await changes(page, () => choose(page, '現成風格', '電光迴圈'));
  await changes(page, () => choose(page, '轉角', '尖的'));
  await changes(page, () => page.getByRole('switch', { name: '鋪底色' }).click());
  for (const name of ['單色', '漸層', '網格', '網點', '放射', '網格地板', '掃描線', '星空'])
    await changes(page, () => pick(page, '底', name));
  const f = page.getByRole('spinbutton', { name: '長邊', exact: true });
  await f.fill('400');
  await f.blur();
  await expect(page.getByTestId('y2k-below')).toContainText('400');
  await tab(page, '做什麼');
  await changes(page, () => page.getByTestId('y2k-shuffle').click());
  expect(errors).toEqual([]);
});

test('自己調：七種形狀、滑桿、隨機、換一種長相、回到預設', async ({ page }) => {
  const errors = await openTool(page, 'y2k-kit');
  await changes(page, () => radio(page, '自己調'));
  await changes(page, () => slide(page, '幾個角', 'End'));
  await changes(page, () => page.getByRole('button', { name: '回到預設', exact: true }).click());
  for (const name of ['軌道', '地球', '尖刺圈', '尖刺刺青', '速度線', '融在一起的水滴'])
    await changes(page, () => choose(page, '形狀', name));
  await changes(page, () => page.getByTestId('y2k-again').click());
  await changes(page, () => page.getByTestId('y2k-roll').click());
  await expect(page.getByTestId('y2k-below')).toContainText('融在一起的水滴');
  expect(errors).toEqual([]);
});

/** 字型一律換成站上附的像素字型（測試不連網路）；沒接的話圖上沒有字 */
async function fakeFonts(page: Page) {
  const headers = { 'access-control-allow-origin': '*' };
  await page.route(/fonts\.googleapis\.com/, (r) =>
    r.fulfill({
      status: 200,
      contentType: 'text/css',
      headers,
      body: '@font-face{font-family:"y2k-test";src:url(https://fonts.gstatic.com/test.woff2)}',
    }),
  );
  await page.route(/fonts\.gstatic\.com/, (r) =>
    r.fulfill({
      status: 200,
      contentType: 'font/woff2',
      headers,
      path: 'src/core/fonts/files/cubic-11/Cubic_11.woff2',
    }),
  );
}
test('版面：字型下載不到時會說', async ({ page }) => {
  await openTool(page, 'y2k-kit');
  await radio(page, '版面');
  await expect(page.getByText('字型下載不到', { exact: false })).toBeVisible();
});

test('版面：九種、文字、點綴、自己的圖；質感可以存 SVG', async ({ page }) => {
  const errors = await openTool(page, 'y2k-kit');
  await fakeFonts(page);
  await changes(page, () => radio(page, '版面'));
  await expect(page.getByTestId('y2k-below')).toContainText('1600 × 900');
  await changes(page, () => page.getByTestId('y2k-title').fill('最後\n一班車'));
  await changes(page, () => page.getByRole('switch', { name: '標題外面繞一圈' }).click());
  await changes(page, () => slide(page, '傾斜', 'Home'));
  /* 測試的字型都是同一個，畫面不會變 */
  await choose(page, '小字的字型', '像素');
  await changes(page, () => slide(page, '多少', 'End'));
  await changes(page, () => pick(page, '點綴的質感', '實心'));
  await changes(page, () => choose(page, '主角', '自己調的形狀'));
  for (const name of [
    '海報',
    '角色名牌',
    '圓形棋子框',
    '光碟貼',
    '分隔線',
    '素材表',
    '無縫底紋',
    '立繪框',
  ])
    await changes(page, () => choose(page, '版面', name));
  await expect(page.getByTestId('y2k-title')).toHaveValue('最後\n一班車');
  /* 窗是透明的，放了圖就看得到圖 */
  await expect.poll(async () => (await pixel(page, 0.4, 0.4))[3]).toBe(0);
  const photo = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 200;
    c.height = 300;
    const g = c.getContext('2d')!;
    g.fillStyle = '#20a040';
    g.fillRect(0, 0, 200, 300);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: '立繪.png',
      mimeType: 'image/png',
      buffer: Buffer.from(photo, 'base64'),
    });
  await expect.poll(() => pixel(page, 0.4, 0.4)).toEqual([32, 160, 64, 255]);
  await choose(page, '版面', '標題');
  await tab(page, '匯出');
  await expect(page.getByRole('radio', { name: 'SVG', exact: true })).toHaveCount(0);
  await tab(page, '質感與顏色');
  await choose(page, '現成風格', '橘色厚字');
  await tab(page, '匯出');
  await radio(page, 'SVG');
  await page.getByRole('button', { name: '匯出 SVG', exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /\.svg$/);
  const svg = (await bytesOf(await download(page, () => link.click()))).toString('utf8');
  expect(svg).toContain('<path');
  expect(svg).not.toMatch(/<image|<text/);
  expect(errors).toEqual([]);
});

test('會動的：五種都會動，存成 GIF', async ({ page }) => {
  const errors = await openTool(page, 'y2k-kit');
  await radio(page, '會動的');
  const moves = async () => {
    const seen = new Set<string>();
    await expect
      .poll(async () => seen.add(await canvasPrint(page, 'y2k-motion')).size)
      .toBeGreaterThan(2);
  };
  await moves();
  await tab(page, '質感與顏色');
  for (const name of ['一閃一閃', '轉圈', '翻面', '漂浮']) {
    await pick(page, '會動的方式', name);
    await moves();
  }
  await choose(page, '現成風格', '酸性綠');
  await pick(page, '會動的方式', '流光');
  await moves();
  await tab(page, '匯出');
  await page.getByRole('button', { name: '匯出 GIF', exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /環星閃光\.gif$/, { timeout: 30_000 });
  const gif = await bytesOf(await download(page, () => link.click()));
  expect(gif.subarray(0, 4).toString()).toBe('GIF8');
  expect(errors).toEqual([]);
});

test('打包：每種風格、每種質感', async ({ page }) => {
  const errors = await openTool(page, 'y2k-kit');
  await tab(page, '匯出');
  for (const [name, count] of [
    ['每一種風格', 18],
    ['每一種質感', 14],
  ] as const) {
    await pick(page, '要打包什麼', name);
    const zip = await download(page, () =>
      page.getByRole('button', { name: `打包${name}（ZIP）`, exact: true }).click(),
    );
    expect(Object.keys(unzipSync(await bytesOf(zip)))).toHaveLength(count);
  }
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('y2k-kit');
});
