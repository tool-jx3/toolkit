/** 科幻彈出視窗：範本、內容、一次放多張圖、外觀、動態、整批打包、房間 ZIP；視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const CANVAS = 'popup-canvas';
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
/** 畫布的大小、有東西的比例、中央的顏色 */
const look = (page: Page) =>
  page.getByTestId(CANVAS).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const g = c.getContext('2d')!;
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i]! > 8) n++;
    const mid = [...g.getImageData(c.width >> 1, c.height >> 1, 1, 1).data];
    return { w: c.width, h: c.height, inked: n / (px.length / 4), mid };
  });
/** 去背的圖：中間一塊綠色長方形，四周透明 */
const picture = (page: Page) =>
  page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 400;
    const g = c.getContext('2d')!;
    g.fillStyle = '#20a040';
    g.fillRect(100, 150, 200, 100);
    return c.toDataURL('image/png').split(',')[1]!;
  });
const png = (name: string, data: string) => ({
  name,
  mimeType: 'image/png',
  buffer: Buffer.from(data, 'base64'),
});
const zipOf = async (page: Page, id: string) => {
  const [d] = await Promise.all([
    page.waitForEvent('download', { timeout: 100_000 }),
    page.getByTestId(id).click(),
  ]);
  return { name: d.suggestedFilename(), files: unzipSync(await bytesOf(d)) };
};
/** 縮小、縮短，匯出快一點 */
async function quick(page: Page) {
  await tab(page, '外觀');
  await setNumber(page, '寬度', 300);
  await tab(page, '動態');
  await setNumber(page, '停多久', 0.3);
}

test('範本：只換外觀，不動內容；復原', async ({ page }) => {
  const errors = await openTool(page, 'holo-popup');
  await stopAt(page, 0.9);
  await tab(page, '內容');
  await changes(page, () => page.getByTestId('popup-title').fill('自己的標題'));
  await nextStep(page);
  await tab(page, '範本');
  for (const name of ['紅色警報', '毛玻璃', '彩條控制台', '白色研究所']) {
    await nextStep(page);
    await changes(page, () => radio(page, name).click());
  }
  await tab(page, '內容');
  await expect(page.getByTestId('popup-title')).toHaveValue('自己的標題');
  await tab(page, '範本');
  await button(page, /^復原/).click();
  await expect(radio(page, '彩條控制台')).toBeChecked();
  expect(errors).toEqual([]);
});

test('內容：每一格都會畫、加現成的、換一張、刪掉', async ({ page }) => {
  const errors = await openTool(page, 'holo-popup');
  await stopAt(page, 0.9);
  await tab(page, '內容');
  for (const [label, text] of [
    ['小標', '別的小標'],
    ['資料', '名稱：值\n第二行：值'],
    ['內文', '# 小標\n- 項目\n!警告\n---\n**重點**'],
    ['按鈕', '一｜二｜三'],
    ['最下面的小字', '小字'],
  ] as const)
    await changes(page, () => page.getByLabel(label, { exact: true }).fill(text));
  await changes(page, () => pick(page, '圖', '指紋'));
  await changes(page, () => button(page, '通訊來電').click());
  await expect(radio(page, '未知的號碼')).toBeChecked();
  await button(page, '加一張面板').click();
  await expect(radio(page, '標題')).toBeChecked();
  await changes(page, () => radio(page, '第七區已經封鎖').click());
  await button(page, '刪掉這一張').click();
  await expect(radio(page, '第七區已經封鎖')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('一次放多張圖：透明的邊裁掉，各自一張；光照著圖展開', async ({ page }) => {
  const errors = await openTool(page, 'holo-popup');
  await tab(page, '外觀');
  await setNumber(page, '四周留的邊', 0);
  await stopAt(page, 0.99);
  await tab(page, '內容');
  const data = await picture(page);
  await page
    .getByTestId('popup-list')
    .locator('xpath=..')
    .locator('input[type=file]')
    .first()
    .setInputFiles([png('甲.png', data), png('乙.png', data)]);
  await expect(radio(page, '甲')).toBeChecked();
  await expect(radio(page, '乙')).toBeVisible();
  /* 200 × 100 的那一塊，不會放大 */
  await expect.poll(async () => (await look(page)).mid).toEqual([32, 160, 64, 255]);
  const full = await look(page);
  expect([full.w, full.h]).toEqual([200, 100]);
  expect(full.inked).toBe(1);
  /* 展開到一半：上下還是空的 */
  await stopAt(page, 0.18);
  await expect.poll(async () => (await look(page)).inked).toBeLessThan(0.95);
  expect((await look(page)).inked).toBeGreaterThan(0.05);
  expect(errors).toEqual([]);
});

test('外觀與動態：外框、花紋、比例、顏色；打開方式、打字、關掉', async ({ page }) => {
  const errors = await openTool(page, 'holo-popup');
  await stopAt(page, 0.9);
  await tab(page, '外觀');
  const frames = page.getByRole('radiogroup', { name: '外框' });
  for (const name of ['視窗', '六角', '警示條'])
    await changes(page, () => frames.getByRole('radio', { name, exact: true }).click());
  await changes(page, () =>
    page
      .getByRole('radiogroup', { name: '花紋' })
      .getByRole('radio', { name: '蜂巢', exact: true })
      .click(),
  );
  await changes(page, () => pick(page, '面板的比例', '16:9'));
  await expect.poll(async () => (await look(page)).w > (await look(page)).h).toBe(true);
  await changes(page, () => page.getByLabel('主色（光與線）', { exact: true }).fill('#ff8800'));
  await tab(page, '動態');
  await stopAt(page, 0.2);
  const ways = page.getByRole('radiogroup', { name: '怎麼打開' });
  for (const name of ['左右拉開', '方格拼出來', '由下往上投影', '圓形擴散'])
    await changes(page, () => ways.getByRole('radio', { name, exact: true }).click());
  await radio(page, '慢').click();
  await expect(page.getByRole('spinbutton', { name: '自訂速度' })).toHaveValue('50');
  await radio(page, '一般').click();
  await page.getByRole('switch', { name: '字一行一行打出來' }).click();
  await pick(page, '最後', '淡出');
  const line = page.getByRole('slider', { name: '時間軸' });
  await line.press('End');
  await expect.poll(async () => (await look(page)).inked).toBeLessThan(0.02);
  await line.press('Home');
  await expect.poll(async () => (await look(page)).inked).toBe(0);
  await pick(page, '最後', '留著不關');
  await line.press('End');
  await expect.poll(async () => (await look(page)).inked).toBeGreaterThan(0.8);
  expect(errors).toEqual([]);
});

test('整批打包：面板播一次；切入一直重播、1 MB 以下、附無聲 MP3', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'holo-popup');
  await quick(page);
  await tab(page, '內容');
  await button(page, '系統警告').click();
  await tab(page, '匯出');
  const names = ['1-第七區已經封鎖.webp', '2-偵測到未登錄的生命反應.webp'];
  const panel = await zipOf(page, 'popup-all');
  expect(panel.name).toBe('科幻彈出視窗-2 張.zip');
  expect(Object.keys(panel.files)).toEqual(names);
  /* ANIM：長度 4、底色 4、播幾次 2 */
  const plays = (bytes: Uint8Array) => {
    const file = Buffer.from(bytes);
    expect(file.subarray(8, 12).toString()).toBe('WEBP');
    return file.readUInt16LE(file.indexOf('ANIM') + 12);
  };
  for (const n of names) expect(plays(panel.files[n]!)).toBe(1);
  await radio(page, '切入（1 MB）').click();
  await page.getByRole('switch', { name: '一直重播' }).click();
  const cut = await zipOf(page, 'popup-all');
  expect(Object.keys(cut.files).filter((n) => n.endsWith('.webp'))).toEqual(names);
  for (const n of names) {
    expect(plays(cut.files[n]!)).toBe(0);
    expect(cut.files[n]!.length).toBeLessThanOrEqual(1_000_000);
  }
  expect(Object.keys(cut.files).filter((n) => /^無聲-[\d.]+ 秒\.mp3$/.test(n))).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('房間 ZIP：只加螢幕面板，或只加切入', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'holo-popup');
  await quick(page);
  await tab(page, '匯出');
  const read = async () => {
    const { files } = await zipOf(page, 'popup-room');
    const { entities } = JSON.parse(Buffer.from(files['__data.json']!).toString('utf8'));
    expect(entities.room).toEqual({});
    return { files, entities };
  };
  const a = await read();
  const items = Object.values(a.entities.items) as Record<string, number | string>[];
  expect(items).toHaveLength(1);
  expect(items[0]!.memo).toBe('第七區已經封鎖');
  expect(a.files[items[0]!.imageUrl as string]).toBeTruthy();
  for (const k of ['x', 'y', 'width', 'height']) expect(Number.isInteger(items[0]![k])).toBe(true);
  expect(a.entities.effects).toEqual({});
  await radio(page, '切入（1 MB）').click();
  const b = await read();
  const cuts = Object.values(b.entities.effects) as { name: string }[];
  expect(cuts.map((c) => c.name)).toEqual(['@第七區已經封鎖']);
  expect(b.entities.items).toEqual({});
  expect(errors).toEqual([]);
});

test('只存這一張：APNG 會動，PNG 是停住的那一格', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'holo-popup');
  await quick(page);
  await stopAt(page, 0.99);
  await tab(page, '匯出');
  for (const [format, moving] of [
    ['APNG', true],
    ['PNG', false],
  ] as const) {
    await page.getByRole('radio', { name: format, exact: true }).last().click();
    await page.getByRole('button', { name: new RegExp(`^匯出 ${format}`) }).click();
    const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
    await expect(link).toBeVisible({ timeout: 90_000 });
    const got = await download(page, () => link.click());
    expect(got.suggestedFilename()).toContain('第七區已經封鎖');
    expect((await bytesOf(got)).includes('acTL')).toBe(moving);
  }
  expect(errors).toEqual([]);
});

test('系統設定減少動態：不會自己播，停在成品', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await openTool(page, 'holo-popup');
  await expect(button(page, '播放')).toBeVisible();
  await expect.poll(async () => (await look(page)).inked).toBeGreaterThan(0.8);
  expect(errors).toEqual([]);
});

visualTests('holo-popup', async (page) => {
  await stopAt(page, 0.99);
  await page.mouse.move(0, 0);
});
