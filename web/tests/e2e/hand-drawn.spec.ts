/** 手繪素材組：圖案、花束、版面、筆觸與顏色、自己的圖、會動的、房間 ZIP、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'drawn-canvas';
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
/** 畫布上一點的顏色（位置是 0～1） */
const pixel = (page: Page, x: number, y: number) =>
  page.getByTestId(ID).evaluate(
    (e, [u, v]) => {
      const c = e as HTMLCanvasElement;
      const at = [Math.floor(c.width * u!), Math.floor(c.height * v!)] as const;
      return [...c.getContext('2d')!.getImageData(at[0], at[1], 1, 1).data];
    },
    [x, y],
  );

test('圖案：換種類、換圖案、筆觸、顏色、墊白、重新畫', async ({ page }) => {
  const errors = await openTool(page, 'hand-drawn');
  expect((await pixel(page, 0.01, 0.01))[3]).toBe(0);
  await page.getByRole('combobox', { name: '種類', exact: true }).click();
  await page.getByRole('option', { name: /^生物/ }).click();
  await changes(page, () => choose(page, '圖案', '黑貓'));
  await expect(page.getByTestId('drawn-below')).toContainText('黑貓');
  await changes(page, () => page.getByTestId('drawn-shuffle').click());
  await tab(page, '筆觸與顏色');
  for (const style of ['色鉛筆', '炭筆', '墨線', '平塗', '剪影', '霓虹燈', '水彩'])
    await changes(page, () => choose(page, '筆觸', style));
  await changes(page, () => page.getByTestId('drawn-again').click());
  await changes(page, () => page.getByRole('slider', { name: '手抖' }).press('End'));
  await changes(page, () => page.getByRole('slider', { name: '顏料的顆粒' }).press('Home'));
  await changes(page, () => page.getByRole('slider', { name: '顏色的濃度' }).press('Home'));
  await changes(page, () => page.getByRole('switch', { name: '底下墊一層白' }).click());
  await page.getByRole('switch', { name: '底下墊一層白' }).click();
  await changes(page, () => page.getByRole('slider', { name: '白邊的粗細' }).press('End'));
  await changes(page, () => pick(page, '現成的配色', '夜色'));
  const f = page.getByRole('spinbutton', { name: '長邊', exact: true });
  await f.fill('400');
  await f.blur();
  await expect(page.getByTestId('drawn-below')).toContainText('400');
  expect(errors).toEqual([]);
});

test('花束：排法、花、葉子、數量、大小、蝴蝶結', async ({ page }) => {
  const errors = await openTool(page, 'hand-drawn');
  await changes(page, () => radio(page, '花束'));
  for (const shape of ['花圈', '角落', '拱門']) await changes(page, () => radio(page, shape));
  await changes(page, () => pick(page, '主要的花', '百合'));
  await changes(page, () => pick(page, '第二種花', '不放'));
  await changes(page, () => pick(page, '配的葉子', '不放'));
  await changes(page, () => page.getByRole('slider', { name: '花的數量' }).press('End'));
  await changes(page, () => page.getByRole('slider', { name: '花的大小' }).press('Home'));
  await expect(page.getByRole('switch', { name: '綁蝴蝶結' })).toHaveCount(0);
  await radio(page, '愛心花環');
  await changes(page, () => page.getByRole('switch', { name: '綁蝴蝶結' }).click());
  expect(errors).toEqual([]);
});

test('版面：九種、文字、紙、自己的圖；數字棋打包', async ({ page }) => {
  const errors = await openTool(page, 'hand-drawn');
  await changes(page, () => radio(page, '版面'));
  await changes(page, () => page.getByTestId('drawn-title').fill('最後一班車'));
  await changes(page, () => radio(page, '花窗'));
  await changes(page, () => page.getByRole('switch', { name: '深色的紙' }).click());
  for (const name of ['唱片房規卡', '播放列', '郵票', '圓章標籤', '網格底板', '房間樣板', '立繪框'])
    await changes(page, () => choose(page, '版面', name));
  await expect(page.getByTestId('drawn-title')).toHaveValue('最後一班車');
  await radio(page, '自己的圖');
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
  await expect.poll(() => pixel(page, 0.5, 0.5)).toEqual([32, 160, 64, 255]);
  await changes(page, () => choose(page, '版面', '數字棋'));
  await changes(page, () => page.getByTestId('drawn-number').fill('12'));
  await changes(page, () => radio(page, '寶石'));
  await changes(page, () => radio(page, '圓點'));
  await tab(page, '匯出');
  await pick(page, '要打包什麼', '數字 1～12');
  const zip = await download(page, () =>
    page.getByRole('button', { name: '打包數字 1～12（ZIP）', exact: true }).click(),
  );
  expect(Object.keys(unzipSync(await bytesOf(zip)))).toHaveLength(12);
  expect(errors).toEqual([]);
});

test('會動的：畫面會換，存成 GIF', async ({ page }) => {
  const errors = await openTool(page, 'hand-drawn');
  await radio(page, '會動的');
  const seen = new Set<string>();
  await expect
    .poll(async () => seen.add(await canvasPrint(page, 'drawn-motion')).size)
    .toBeGreaterThan(2);
  await tab(page, '匯出');
  await page.getByRole('button', { name: '匯出 GIF', exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toHaveAttribute('download', /銀蓮花\.gif$/, { timeout: 20_000 });
  const gif = await bytesOf(await download(page, () => link.click()));
  expect(gif.subarray(0, 4).toString()).toBe('GIF8');
  expect(errors).toEqual([]);
});

test('房間樣板：下載 CCFOLIA 房間 ZIP，背景一張、面板七塊', async ({ page }) => {
  const errors = await openTool(page, 'hand-drawn');
  await radio(page, '版面');
  await choose(page, '版面', '房間樣板');
  await tab(page, '匯出');
  const file = await download(page, () => page.getByTestId('drawn-room').click());
  expect(file.suggestedFilename()).toBe('花開的房間-房間.zip');
  const zip = unzipSync(await bytesOf(file));
  const data = JSON.parse(Buffer.from(zip['__data.json']!).toString('utf8'));
  const items = Object.values(data.entities.items) as { imageUrl: string; memo: string }[];
  expect(items.map((i) => i.memo).sort()).toEqual(
    ['入場券', '唱片', '播放列', '標題', '花', '角落的花', '選單'].sort(),
  );
  for (const i of items) expect(zip[i.imageUrl], i.memo).toBeDefined();
  expect(zip[data.entities.room.backgroundUrl]).toBeDefined();
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('hand-drawn');
});
