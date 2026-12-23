/** 動畫風特效：動作、圖案、情境、顏色、拖曳、匯出、專案檔、視覺回歸 */
import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const ID = 'fx-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const pick = (page: Page, group: string, name: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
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
  const b = (await page.getByRole('slider', { name: '時間軸' }).boundingBox())!;
  await page.mouse.click(b.x + b.width * part, b.y + b.height / 2);
}
const painted = (page: Page) =>
  page.getByTestId(ID).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
    return n / (d.length / 4);
  });

test('12 種動作都畫得出來；換圖案、自己打字、方向、換排法', async ({ page }) => {
  const errors = await openTool(page, 'anime-fx');
  await stopAt(page, 0.4);
  const kinds = page.getByRole('radiogroup', { name: '動作', exact: true }).getByRole('radio');
  await expect(kinds).toHaveCount(12);
  for (let i = 1; i < 12; i++) {
    await changes(page, () => kinds.nth(i).click());
    await expect.poll(() => painted(page)).toBeGreaterThan(0.001);
  }
  await expect(page.getByRole('slider', { name: '方向' })).toHaveCount(0);
  await pick(page, '動作', '噴泉');
  await changes(page, () => setNumber(page, '方向', 90));
  await changes(page, () => pick(page, '圖案', '星星'));
  await changes(page, () => pick(page, '圖案', '自己打字'));
  await changes(page, () => page.getByRole('textbox', { name: '要放的字' }).fill('怒'));
  await changes(page, () => button(page, '換一種排法').click());
  expect(errors).toEqual([]);
});

test('普普、軟煙、液體：每一種都畫得出來，混入圖案、方向、影子、光暈', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = await openTool(page, 'anime-fx');
  await stopAt(page, 0.35);
  const kinds = page.getByRole('radiogroup', { name: '動作', exact: true }).getByRole('radio');
  for (const [group, n] of [
    ['軟煙', 4],
    ['液體', 5],
    ['普普', 8],
  ] as const) {
    await changes(page, () => pick(page, '種類', group));
    await expect(kinds).toHaveCount(n);
    await expect(kinds.first()).toBeChecked();
    for (let i = 1; i < n; i++) {
      await changes(page, () => kinds.nth(i).click());
      await expect.poll(() => painted(page)).toBeGreaterThan(0.001);
    }
  }
  /* 圖案用不到就不顯示，混入時才出現 */
  await expect(page.getByRole('radiogroup', { name: '圖案', exact: true })).toHaveCount(0);
  await pick(page, '動作', '長條劃過');
  await changes(page, () => setNumber(page, '方向', 60));
  await changes(page, () => page.getByRole('switch', { name: '混入圖案' }).click());
  await changes(page, () => pick(page, '圖案', '星星'));
  await tab(page, '樣子');
  const plain = await painted(page);
  await changes(page, () => page.getByRole('switch', { name: '影子' }).click());
  const shaded = await painted(page);
  expect(shaded).toBeGreaterThan(plain);
  await changes(page, () => setNumber(page, '影子的距離', 300));
  await changes(page, () => page.getByRole('switch', { name: '光暈' }).click());
  expect(await painted(page)).toBeGreaterThan(shaded);
  await changes(page, () => setNumber(page, '光暈的大小', 300));
  expect(errors).toEqual([]);
});

test('情緒、閃亮、衝擊、狀態、怪異、轉場：每一種都畫得出來', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await openTool(page, 'anime-fx');
  await stopAt(page, 0.3);
  const kinds = page.getByRole('radiogroup', { name: '動作', exact: true }).getByRole('radio');
  for (const [group, n] of [
    ['情緒', 18],
    ['閃亮', 8],
    ['衝擊', 7],
    ['狀態', 11],
    ['怪異', 8],
    ['轉場', 5],
  ] as const) {
    await changes(page, () => pick(page, '種類', group));
    await expect(kinds).toHaveCount(n);
    for (let i = 1; i < n; i++) {
      await changes(page, () => kinds.nth(i).click());
      await expect.poll(() => painted(page)).toBeGreaterThan(0.001);
    }
  }
  /* 轉場的中間蓋滿；圖案蓋滿可以換圖案 */
  await expect(page.getByRole('radio', { name: '圖案蓋滿', exact: true })).toBeChecked();
  await changes(page, () => pick(page, '圖案', '貓'));
  await stopAt(page, 0.51);
  await expect.poll(() => painted(page)).toBe(1);
  expect(errors).toEqual([]);
});

test('只播一次、貼紙白邊、爆炸框裡放字', async ({ page }) => {
  const errors = await openTool(page, 'anime-fx');
  await stopAt(page, 0.4);
  await pick(page, '種類', '情緒');
  await pick(page, '動作', '靈光燈泡');
  const once = page.getByRole('switch', { name: '只播一次' });
  await once.click();
  /* 一開始還沒彈出來，中間才是完整的大小 */
  await changes(page, () => stopAt(page, 0.5));
  const plain = await painted(page);
  await stopAt(page, 0.02);
  await expect.poll(() => painted(page)).toBeLessThan(plain * 0.5);
  await changes(page, () => stopAt(page, 0.5));
  await tab(page, '樣子');
  await changes(page, () => page.getByRole('switch', { name: '貼紙白邊' }).click());
  expect(await painted(page)).toBeGreaterThan(plain);
  await changes(page, () => setNumber(page, '白邊的粗細', 250));
  await tab(page, '特效');
  await pick(page, '種類', '衝擊');
  await expect(once).toHaveCount(0);
  await pick(page, '動作', '漫畫爆炸框');
  await changes(page, () => page.getByRole('switch', { name: '混入圖案' }).click());
  await changes(page, () => pick(page, '圖案', '自己打字'));
  await changes(page, () => page.getByRole('textbox', { name: '要放的字' }).fill('碰！'));
  expect(errors).toEqual([]);
});

test('自己打字可以選字型：換了就重畫，重新整理後還是同一套，也能換回預設', async ({ page }) => {
  const errors = await openTool(page, 'anime-fx');
  await stopAt(page, 0.3);
  await pick(page, '圖案', '自己打字');
  await changes(page, () => page.getByRole('textbox', { name: '要放的字' }).fill('BOOM'));
  await nextStep(page);
  const plain = await canvasPrint(page, ID);
  await page.getByRole('button', { name: /預設的黑體/ }).click();
  await page.getByRole('tab', { name: '本站字型' }).click();
  await changes(page, () => page.getByRole('radio', { name: /艙壁體/ }).click());
  await button(page, '完成').click();
  await expect
    .poll(() => page.evaluate(() => [...document.fonts].some((f) => /TK Bulkhead/.test(f.family))))
    .toBe(true);
  await nextStep(page);
  const chosen = await canvasPrint(page, ID);
  await page.reload();
  await stopAt(page, 0.3);
  await expect(page.getByRole('button', { name: /艙壁體/ })).toBeVisible();
  await expect.poll(() => canvasPrint(page, ID)).toBe(chosen);
  await page.getByRole('button', { name: /艙壁體/ }).click();
  await page.getByRole('button', { name: /預設的黑體/ }).click();
  await expect.poll(() => canvasPrint(page, ID)).toBe(plain);
  expect(errors).toEqual([]);
});

test('小圖的底色沒有被挖掉（特效畫在自己的一層）', async ({ page }) => {
  await openTool(page, 'anime-fx');
  const holes = await page
    .getByRole('radiogroup', { name: '動作', exact: true })
    .locator('canvas')
    .evaluateAll((list) =>
      list.map((e) => {
        const c = e as HTMLCanvasElement;
        const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) n++;
        return n;
      }),
    );
  expect(holes).toEqual(Array(12).fill(0));
});

test('切換深淺色：圖案的小圖跟著換成看得清楚的顏色', async ({ page }) => {
  await openTool(page, 'anime-fx');
  const ink = () =>
    page
      .getByRole('radiogroup', { name: '圖案', exact: true })
      .locator('canvas')
      .nth(5)
      .evaluate(
        (e) => (e as HTMLCanvasElement).getContext('2d')!.getImageData(52, 52, 1, 1).data[0]!,
      );
  expect(await ink()).toBeGreaterThan(180);
  await page.getByRole('button', { name: /淺色/ }).first().click();
  await expect.poll(ink).toBeLessThan(80);
});

test('情境、配色、加減顏色、亮點、描邊、份量', async ({ page }) => {
  const errors = await openTool(page, 'anime-fx');
  await stopAt(page, 0.3);
  await changes(page, () => page.getByRole('button', { name: /蝙蝠四散/ }).click());
  await expect(page.getByRole('radio', { name: '蝙蝠', exact: true })).toBeChecked();
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect(page.getByRole('radio', { name: '愛心', exact: true })).toBeChecked();
  /* 情境跟著種類換 */
  await expect(page.getByRole('button', { name: /魔力漩渦/ })).toHaveCount(0);
  await pick(page, '種類', '液體');
  await nextStep(page);
  await changes(page, () => page.getByRole('button', { name: /魔力漩渦/ }).click());
  await expect(page.getByRole('radio', { name: '液體漩渦', exact: true })).toBeChecked();
  await page.getByRole('button', { name: '復原' }).first().click();
  await expect(page.getByRole('radio', { name: '水花濺起', exact: true })).toBeChecked();
  await pick(page, '種類', '圖案');
  await expect(page.getByRole('radio', { name: '愛心', exact: true })).toBeChecked();
  await tab(page, '樣子');
  await changes(page, () => button(page, '彩色').click());
  await expect(button(page, '加一個顏色')).toBeDisabled();
  await changes(page, () => button(page, '拿掉顏色 2').click());
  await expect(button(page, '加一個顏色')).toBeEnabled();
  await changes(page, () => page.getByRole('radio', { name: '不要', exact: true }).click());
  await changes(page, () => page.getByRole('switch', { name: '描邊' }).click());
  await changes(page, () => setNumber(page, '描邊粗細', 240));
  await changes(page, () => setNumber(page, '數量', 250));
  await changes(page, () => setNumber(page, '小圖案的大小', 200));
  await changes(page, () => setNumber(page, '散開的範圍', 60));
  expect(errors).toEqual([]);
});

test('在預覽上拖曳、用方向鍵移動；鋪滿畫面的不用移動', async ({ page }) => {
  await openTool(page, 'anime-fx');
  await stopAt(page, 0.3);
  const handle = button(page, '拖曳移動特效');
  const b = (await handle.boundingBox())!;
  await changes(page, async () => {
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 - 100, b.y + b.height / 2 + 30, { steps: 4 });
    await page.mouse.up();
  });
  await tab(page, '畫面');
  const x = page.getByRole('spinbutton', { name: '左右位置', exact: true });
  const at = Number(await x.inputValue());
  expect(at).toBeLessThan(50);
  await handle.focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(x).toHaveValue(String(at - 2));
  await tab(page, '特效');
  await pick(page, '動作', '落下');
  await expect(handle).toHaveCount(0);
});

test('匯出：會動的 WebP、連番 PNG；專案檔存了再開', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await openTool(page, 'anime-fx');
  await pick(page, '圖案', '音符');
  await tab(page, '畫面');
  await setNumber(page, '寬', 160);
  await setNumber(page, '高', 120);
  await setNumber(page, '一輪幾秒', 1);
  await page.getByRole('radio', { name: '每秒 12 格', exact: true }).click();
  await tab(page, '匯出');
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await page.getByRole('button', { name: /匯出 WebP/ }).click();
  await expect(link).toHaveAttribute('download', '動畫風特效-音符爆開.webp', { timeout: 60_000 });
  const webp = await bytesOf(await download(page, () => link.click()));
  expect(webp.includes('ANMF')).toBe(true);
  await page.getByRole('radio', { name: '連番 PNG', exact: true }).click();
  await page.getByRole('button', { name: /匯出 連番 PNG/ }).click();
  await expect(link).toHaveAttribute('download', /\.zip$/, { timeout: 60_000 });
  const files = Object.keys(unzipSync(await bytesOf(await download(page, () => link.click()))));
  expect(files.filter((f) => f.endsWith('.png'))).toHaveLength(12);

  await nextStep(page);
  await tab(page, '特效');
  const menu = button(page, '專案');
  await menu.click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const buffer = await readFile(await file.path());
  const note = page.getByRole('radio', { name: '音符', exact: true });
  await menu.click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await expect(note).not.toBeChecked();
  await menu.click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  await chooser.setFiles({
    name: file.suggestedFilename(),
    mimeType: 'application/octet-stream',
    buffer,
  });
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  await expect(note).toBeChecked();
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('anime-fx', (page) => stopAt(page, 0.3));
});
