/** 線索卡與盤面：打字、換主題與零件、比較、整批貼上、背面、盤面拖曳與對齊、房間 ZIP；視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const CANVAS = 'evidence-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const view = (page: Page, name: string) =>
  page.getByRole('radio', { name, exact: true }).first().click();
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
const layer = (page: Page) => page.getByTestId('evidence-board-layer');
/** 盤面上的東西（疊在下面的在前面） */
const placed = (page: Page) => layer(page).getByRole('button');
const box = async (page: Page, n: number) => (await placed(page).nth(n).boundingBox())!;
async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 4 });
  await page.mouse.move(...to, { steps: 4 });
  await page.mouse.up();
}

test('打字、內文加粗、自由文字、復原', async ({ page }) => {
  const errors = await openTool(page, 'evidence-cards');
  await changes(page, () => page.getByTestId('evidence-name').fill('停住的\n時鐘'));
  await expect(page.getByTestId('evidence-list')).toContainText('停住的 時鐘');
  const body = page.getByRole('textbox', { name: '內文', exact: true });
  await nextStep(page);
  await changes(page, async () => {
    await body.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('指針停在兩點十三分。');
  });
  await changes(page, async () => {
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('ControlOrMeta+b');
  });
  await button(page, /^自由文字/).click();
  await changes(page, () => button(page, '加一段文字').click());
  expect(errors).toEqual([]);
});

test('主題、零件、比較、六種方案、套用到全部', async ({ page }) => {
  const errors = await openTool(page, 'evidence-cards');
  await tab(page, '外觀');
  await pick(page, '種類', '奇幻與魔法');
  await changes(page, () => page.getByTestId('evidence-themes').getByRole('button').nth(1).click());
  await nextStep(page);
  await changes(page, () => pick(page, '外框', '回紋'));
  await page.getByTestId('evidence-compare-head').click();
  const all = page.getByTestId('evidence-compare').getByRole('button');
  expect(await all.count()).toBeGreaterThan(20);
  await nextStep(page);
  await changes(page, () => all.nth(5).click());
  await nextStep(page);
  await changes(page, () => page.getByTestId('evidence-six').getByRole('button').nth(3).click());
  /* 指定過的零件不會被編號換掉 */
  await expect(page.getByRole('combobox', { name: '外框', exact: true })).toContainText('回紋');
  await view(page, '全部卡片');
  await changes(page, () => page.getByTestId('evidence-apply-all').click());
  expect(errors).toEqual([]);
});

test('整批貼上、背面、存自己的外觀', async ({ page }) => {
  const errors = await openTool(page, 'evidence-cards');
  await button(page, /^貼上一整批/).click();
  await page
    .getByTestId('evidence-paste')
    .fill('懷錶\t停在*兩點*\t線索 07\t花園\n手帕\t繡著 K\t線索 08\t車庫');
  await button(page, '加 2 張').click();
  await expect(page.getByTestId('evidence-list')).toContainText('手帕');
  await expect(button(page, /^8 張卡片/)).toBeVisible();
  await pick(page, '背面放什麼', '標題與內文');
  await view(page, '背面');
  await changes(page, () => page.getByTestId('evidence-back-name').fill('真相'));
  await tab(page, '外觀');
  await page.getByRole('textbox', { name: '外觀的名字' }).fill('我的山莊');
  await page.getByTestId('evidence-save').click();
  await expect(page.getByTestId('evidence-saved')).toContainText('我的山莊');
  expect(errors).toEqual([]);
});

test('盤面：拖曳吸附、多選對齊、拉大小、翻面、鍵盤、從卡片盒放上去', async ({ page }) => {
  const errors = await openTool(page, 'evidence-cards');
  await tab(page, '盤面');
  await expect(placed(page)).toHaveCount(6);
  const a = await box(page, 0);
  await changes(page, () =>
    drag(
      page,
      [a.x + a.width / 2, a.y + a.height / 2],
      [a.x + a.width / 2 + 60, a.y + a.height / 2],
    ),
  );
  /* 左上角落在 40 px 的格線上 */
  const x = page.getByRole('spinbutton', { name: '中心 X' });
  const w = page.getByRole('spinbutton', { name: '寬', exact: true }).first();
  expect((Number(await x.inputValue()) - Number(await w.inputValue()) / 2) % 40).toBe(0);
  /* 右下角拉大：長寬比不變 */
  const b = await box(page, 0);
  await drag(page, [b.x + b.width, b.y + b.height], [b.x + b.width + 40, b.y + b.height + 30]);
  const c = await box(page, 0);
  expect(c.width).toBeGreaterThan(b.width + 10);
  expect(c.width / c.height).toBeCloseTo(b.width / b.height, 1);
  await nextStep(page);
  await changes(page, () => page.getByTestId('evidence-flip').click());
  /* 多選後靠上對齊 */
  await placed(page)
    .nth(3)
    .click({ modifiers: ['Shift'] });
  await expect(button(page, /選到的 2 個/)).toBeVisible();
  await button(page, '靠上對齊').click();
  await expect
    .poll(async () => Math.abs((await box(page, 0)).y - (await box(page, 3)).y))
    .toBeLessThan(1.5);
  /* 鍵盤 */
  await placed(page).nth(5).focus();
  await page.keyboard.press('Enter');
  const before = await box(page, 5);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await box(page, 5)).x).toBeLessThan(before.x - 5);
  await page.keyboard.press('Delete');
  await expect(placed(page)).toHaveCount(5);
  await page.getByTestId('evidence-palette').getByRole('button').first().click();
  await expect(placed(page)).toHaveCount(6);
  /* 從卡片盒拖過去 */
  await page
    .getByTestId('evidence-palette')
    .getByRole('button')
    .nth(1)
    .dragTo(layer(page), { targetPosition: { x: 20, y: 20 } });
  await expect(placed(page)).toHaveCount(7);
  /* 空白處框選 */
  const all = (await layer(page).boundingBox())!;
  await drag(page, [all.x + all.width - 3, all.y + 3], [all.x + 3, all.y + all.height - 3]);
  await expect(button(page, /選到的 7 個/)).toBeVisible();
  await button(page, /^復原/).click();
  await expect(placed(page)).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('盤面：換底、放自己的圖與文字', async ({ page }) => {
  const errors = await openTool(page, 'evidence-cards');
  await tab(page, '盤面');
  await changes(page, () => page.getByRole('switch', { name: '加上主題的外框' }).click());
  await button(page, /^圖片與文字/).click();
  await changes(page, () => button(page, '加一段文字').click());
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 80;
    const g = c.getContext('2d')!;
    g.fillStyle = '#20a040';
    g.fillRect(0, 0, 80, 80);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  await changes(page, () =>
    page
      .getByRole('tabpanel')
      .locator('input[type=file]')
      .first()
      .setInputFiles({
        name: '鑰匙.png',
        mimeType: 'image/png',
        buffer: Buffer.from(png, 'base64'),
      }),
  );
  await expect(placed(page)).toHaveCount(8);
  await expect(placed(page).last()).toHaveAccessibleName(/鑰匙/);
  expect(errors).toEqual([]);
});

test('房間 ZIP：每張一個面板，可以翻面；連底圖時有場景', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, 'evidence-cards');
  const room = async () => {
    const d = await download(page, () => page.getByTestId('evidence-room').click());
    const files = unzipSync(await bytesOf(d));
    return {
      files,
      data: JSON.parse(new TextDecoder().decode(files['__data.json'])) as {
        entities: {
          room: Record<string, unknown>;
          scenes: Record<string, { foregroundUrl: string }>;
          items: Record<
            string,
            { width: number; height: number; imageUrl: string; coverImageUrl: string }
          >;
        };
      },
    };
  };
  await tab(page, '匯出');
  const one = await room();
  const items = Object.values(one.data.entities.items);
  expect(items.length).toBe(6);
  expect(one.data.entities.room).toEqual({});
  for (const i of items) {
    expect(Number.isInteger(i.width) && Number.isInteger(i.height)).toBe(true);
    expect(one.files[i.imageUrl]).toBeTruthy();
    expect(one.files[i.coverImageUrl]).toBeTruthy();
  }
  await page.getByRole('switch', { name: '連底圖一起' }).click();
  const two = await room();
  const scene = Object.values(two.data.entities.scenes)[0]!;
  expect(two.files[scene.foregroundUrl]).toBeTruthy();
  expect(errors).toEqual([]);
});

visualTests('evidence-cards', async (page) => {
  await expect(page.getByTestId('evidence-six').getByRole('button')).toHaveCount(6);
  await page.waitForTimeout(1500);
});
