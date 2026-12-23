/** 劇本判定 cut-in：範本、文字、外觀、演出、全部一起看、整套與房間 ZIP；視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const CANVAS = 'verdict-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, CANVAS);
  await act();
  await expect.poll(async () => (await canvasPrint(page, CANVAS)) !== before).toBe(true);
}
async function pick(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}
async function setNumber(page: Page, name: string, value: number) {
  const f = page.getByRole('spinbutton', { name, exact: true });
  await f.fill(String(value));
  await f.blur();
}
/** 停在時間軸的幾分之幾 */
async function stopAt(page: Page, part: number) {
  const stop = button(page, '暫停');
  if (await stop.count()) await stop.click();
  const line = page.getByRole('slider', { name: '時間軸' });
  const b = (await line.boundingBox())!;
  await page.mouse.click(b.x + b.width * part, b.y + b.height / 2);
}
/** 畫布上有東西的比例（0～1） */
const inked = (page: Page) =>
  page.getByTestId(CANVAS).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i]! > 8) n++;
    return n / (px.length / 4);
  });
const zipOf = async (page: Page, id: string) => {
  const [d] = await Promise.all([
    page.waitForEvent('download', { timeout: 100_000 }),
    page.getByTestId(id).click(),
  ]);
  return { name: d.suggestedFilename(), files: unzipSync(await bytesOf(d)) };
};
/** 縮短、縮小，匯出快一點 */
async function quick(page: Page) {
  await tab(page, '文字');
  await button(page, '理智檢定').click();
  await tab(page, '演出');
  await setNumber(page, '全長', 1.5);
}

test('範本：換一個、保留現在的文字、復原', async ({ page }) => {
  const errors = await openTool(page, 'verdict-cutin');
  await stopAt(page, 0.65);
  for (const id of ['eye', 'clock', 'window', 'snow'])
    await changes(page, () => page.getByTestId(`preset-${id}`).click());
  await expect(page.getByTestId('preset-snow')).toHaveAttribute('aria-pressed', 'true');
  await tab(page, '文字');
  await page.getByTestId('scenario-title').fill('自己的\n劇本');
  await nextStep(page);
  await tab(page, '範本');
  await page.getByRole('switch', { name: '保留現在的文字' }).click();
  await changes(page, () => page.getByTestId('preset-sea').click());
  await tab(page, '文字');
  await expect(page.getByTestId('scenario-title')).toHaveValue('自己的\n劇本');
  await button(page, /^復原/).click();
  await tab(page, '範本');
  await expect(page.getByTestId('preset-snow')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('文字：改字、換一整套、加一種、特效與顏色；全部一起看點一格', async ({ page }) => {
  const errors = await openTool(page, 'verdict-cutin');
  await stopAt(page, 0.65);
  await tab(page, '文字');
  await changes(page, () => page.getByTestId('verdict-title').fill('神蹟'));
  await expect(radio(page, '神蹟')).toBeVisible();
  await changes(page, () => radio(page, '失敗色').click());
  await changes(page, () => page.getByRole('group', { name: '特效' }).getByText('裂開').click());
  await button(page, '加一種').click();
  await expect(page.getByTestId('verdict-title')).toHaveValue('新的判定');
  await expect(radio(page, '新的判定')).toBeVisible();
  await button(page, '克蘇魯 6 版').click();
  await expect(radio(page, '決定性成功')).toBeVisible();
  await changes(page, () => radio(page, '全部一起看').click());
  await button(page, '改「致命失敗」').click();
  await expect(page.getByTestId('verdict-title')).toHaveValue('致命失敗');
  await expect(radio(page, '全部一起看')).not.toBeChecked();
  /* 劇本名：前段才看得到 */
  await stopAt(page, 0.33);
  await changes(page, () => page.getByTestId('scenario-title').fill('別的\n名字'));
  await changes(page, () => radio(page, '直排').click());
  expect(errors).toEqual([]);
});

test('外觀與演出：形狀、花紋、自己的圖；開頭、登場、退場；頭尾是空的', async ({ page }) => {
  const errors = await openTool(page, 'verdict-cutin');
  await stopAt(page, 0.65);
  await tab(page, '外觀');
  const shapes = page.getByRole('radiogroup', { name: '主題形狀' });
  for (const name of ['齒輪', '花窗', '骰子'])
    await changes(page, () => shapes.getByRole('radio', { name, exact: true }).click());
  await changes(page, () =>
    page
      .getByRole('radiogroup', { name: '表面花紋' })
      .getByRole('radio', { name: '網點', exact: true })
      .click(),
  );
  await shapes.getByRole('radio', { name: '自己的圖', exact: true }).click();
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 200;
    const g = c.getContext('2d')!;
    g.fillStyle = '#20a040';
    g.fillRect(0, 0, 200, 200);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await changes(page, () =>
    page
      .locator('input[type=file][accept*="image"]')
      .first()
      .setInputFiles({ name: '圖.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }),
  );
  await tab(page, '演出');
  await stopAt(page, 0.2);
  await changes(page, () => pick(page, '開頭', '睜開'));
  await stopAt(page, 0.5);
  await changes(page, () => pick(page, '判定的字怎麼進來', '從近處縮回'));
  await stopAt(page, 0.94);
  await changes(page, () => pick(page, '退場', '碎開'));
  await stopAt(page, 0.65);
  expect(await inked(page)).toBeGreaterThan(0.3);
  await page.getByRole('slider', { name: '時間軸' }).press('End');
  await expect.poll(() => inked(page)).toBe(0);
  await page.getByRole('slider', { name: '時間軸' }).press('Home');
  await expect.poll(() => inked(page)).toBeLessThan(0.02);
  expect(errors).toEqual([]);
});

test('整套 ZIP：每種一張、播一次、都在 1 MB 以下', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'verdict-cutin');
  await quick(page);
  await tab(page, '匯出');
  await radio(page, 'WebP').first().click();
  const { name, files } = await zipOf(page, 'verdict-set');
  expect(name).toMatch(/-判定\.zip$/);
  expect(Object.keys(files)).toEqual([
    '1-理智守住.webp',
    '2-理智動搖.webp',
    '3-臨時瘋狂.webp',
    '4-不定性瘋狂.webp',
  ]);
  for (const bytes of Object.values(files)) {
    const file = Buffer.from(bytes);
    expect(file.length).toBeLessThanOrEqual(1_000_000);
    expect(file.subarray(8, 12).toString()).toBe('WEBP');
    /* ANIM：長度 4、底色 4、播幾次 2 */
    expect(file.readUInt16LE(file.indexOf('ANIM') + 12)).toBe(1);
  }
  expect(errors).toEqual([]);
});

test('房間 ZIP：只有切入，名稱照選的方式', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'verdict-cutin');
  await quick(page);
  await tab(page, '匯出');
  await pick(page, '什麼時候播', '自己打 @ 叫出來');
  const { files } = await zipOf(page, 'verdict-room');
  const data = JSON.parse(Buffer.from(files['__data.json']!).toString('utf8'));
  expect(data.entities.room).toEqual({});
  const cuts = Object.values(data.entities.effects) as { name: string; imageUrl: string }[];
  expect(cuts.map((c) => c.name)).toEqual(['@理智守住', '@理智動搖', '@臨時瘋狂', '@不定性瘋狂']);
  for (const c of cuts) {
    const file = Buffer.from(files[c.imageUrl]!);
    expect(file.length).toBeLessThanOrEqual(1_000_000);
    /* acTL：格數、播幾次 */
    expect(file.readUInt32BE(file.indexOf('acTL') + 8)).toBe(1);
  }
  expect(errors).toEqual([]);
});

test('只存正在看的這一種', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'verdict-cutin');
  await quick(page);
  await tab(page, '匯出');
  await page.getByRole('button', { name: /^匯出 APNG/ }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const got = await download(page, () => link.click());
  expect(got.suggestedFilename()).toContain('理智守住');
  expect((await bytesOf(got)).includes('acTL')).toBe(true);
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('verdict-cutin', (page) => stopAt(page, 0.65));
});
