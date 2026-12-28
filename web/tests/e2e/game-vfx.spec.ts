/** 遊戲大招特效：挑、調整、怎麼演、鏡頭、背景、匯出、載不到的時候、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 20_000 });
/* 沒有顯示卡時畫一格要零點幾秒，換特效還要編譯著色程式 */
const SLOW = { timeout: 45_000 };
const ID = 'fx-canvas';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const pick = (page: Page, group: string, name: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
const card = (page: Page, name: string) => page.locator('button', { hasText: name }).first();
const spin = (page: Page, name: string) => page.getByRole('spinbutton', { name, exact: true });
async function setNumber(page: Page, name: string, value: number) {
  await spin(page, name).fill(String(value));
  await spin(page, name).blur();
}
const ready = (page: Page) => expect(page.getByText(/^正在準備「/)).toBeHidden(SLOW);
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await ready(page);
  await expect.poll(() => canvasPrint(page, ID), SLOW).not.toBe(before);
}
/** 停在時間軸的幾分之幾 */
async function stopAt(page: Page, part: number) {
  await ready(page);
  const stop = button(page, '暫停');
  if (await stop.count()) await stop.click();
  const b = (await page.getByRole('slider', { name: '時間軸' }).boundingBox())!;
  await page.mouse.click(b.x + b.width * part, b.y + b.height / 2);
}
/** 停住、改小：沒有顯示卡的機器也畫得快 */
async function open(page: Page, at = 0.5, width = 200, height = 200) {
  const errors = await openTool(page, 'game-vfx');
  await stopAt(page, at);
  await tab(page, '畫面');
  await setNumber(page, '寬', width);
  await setNumber(page, '高', height);
  return errors;
}
async function wear(page: Page, name: string) {
  await tab(page, '特效');
  await changes(page, () => card(page, name).click());
}
/** 有東西的比例 */
const painted = (page: Page) =>
  page.getByTestId(ID).evaluate((e) => {
    const c = e as HTMLCanvasElement;
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]! > 8) n++;
    return (4 * n) / d.length;
  });
const undo = (page: Page) => page.getByRole('button', { name: '復原' }).first().click();
const total = async (page: Page) =>
  Number(
    /／\s*([\d.]+)\s*秒/.exec(
      (await page
        .getByText(/／.*秒$/)
        .first()
        .textContent())!,
    )![1],
  );

test('挑特效：屬性、用字找、換上去、復原', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await open(page);
  await expect.poll(() => painted(page), SLOW).toBeGreaterThan(0.05);
  expect(await painted(page)).toBeLessThan(0.98);
  await tab(page, '特效');
  const cards = page.getByRole('list', { name: '特效' }).getByRole('button');
  await expect(cards).toHaveCount(107);
  await page
    .getByRole('group', { name: '屬性' })
    .or(page.getByRole('radiogroup', { name: '屬性' }))
    .first()
    .getByText('冰霜', { exact: true })
    .click();
  await expect.poll(() => cards.count()).toBeLessThan(60);
  await page.getByLabel('找特效').first().fill('霜 光束');
  await expect.poll(() => cards.count()).toBeLessThan(10);
  await page.getByLabel('找特效').first().fill('冰');
  await changes(page, () => cards.first().click());
  await undo(page);
  await tab(page, '調整');
  await expect(page.getByRole('heading', { name: '暗黑重力球' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('調整：自己的設定、還原、整份換色', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await open(page);
  await wear(page, '療光法陣');
  await tab(page, '調整');
  const restore = button(page, '還原這種特效');
  await expect(restore).toBeDisabled();
  const color = page.getByRole('textbox', { name: /主要顏色/ }).first();
  await changes(page, async () => {
    await color.fill('#ff3030');
    await color.blur();
  });
  await changes(page, () => restore.click());
  await expect(restore).toBeDisabled();
  await changes(page, () => setNumber(page, '轉色相', 120));
  await nextStep(page);
  await changes(page, () => undo(page));
  await expect(spin(page, '轉色相')).toHaveValue('0');
  expect(errors).toEqual([]);
});

test('怎麼演：循環、維持多久、只播一段、速度、鏡頭跟著飛、藏劍、換一種排法', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  const loop = page.getByRole('radio', { name: '一直循環', exact: true });
  await expect(loop).toBeDisabled();
  const whole = await total(page);
  await setNumber(page, '速度', 2);
  await expect.poll(() => total(page)).toBeCloseTo(whole / 2, 1);
  await setNumber(page, '速度', 1);
  await setNumber(page, '從第幾秒', 1);
  await expect.poll(() => total(page)).toBeCloseTo(whole - 1, 1);

  await wear(page, '療光法陣');
  await tab(page, '畫面');
  const once = await total(page);
  await setNumber(page, '維持多久', (await spin(page, '維持多久').inputValue().then(Number)) + 1);
  await expect.poll(() => total(page)).toBeCloseTo(once + 1, 1);
  await loop.click();
  await expect(page.getByText('頭尾會自動接好，可以一直播下去。')).toBeVisible();
  await setNumber(page, '播一次繞幾圈', 0.5);
  await expect(page.getByText(/接起來會跳一下/)).toBeVisible();

  await wear(page, '熾焰火球');
  await tab(page, '畫面');
  await page.getByRole('radio', { name: '從出現到消失', exact: true }).click();
  await stopAt(page, 0.2);
  await changes(page, () => page.getByRole('switch', { name: '鏡頭跟著飛' }).click());

  await wear(page, '蒼刃迴斬');
  await stopAt(page, 0.3);
  await tab(page, '畫面');
  await changes(page, () => page.getByRole('switch', { name: '顯示示範用的劍' }).click());

  await wear(page, '強烈三連斬');
  await stopAt(page, 0.3);
  await tab(page, '調整');
  await changes(page, () => button(page, '換一種排法').click());
  expect(errors).toEqual([]);
});

test('鏡頭與背景：拖曳、滾輪、鍵盤、現成的角度、重設、背景不透明', async ({ page }) => {
  test.setTimeout(150_000);
  const errors = await open(page);
  const pad = page.getByTestId('camera-pad');
  const box = (await pad.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await changes(page, async () => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 90, y + 20, { steps: 4 });
    await page.mouse.up();
  });
  await expect(spin(page, '轉到哪裡')).not.toHaveValue('0');
  await nextStep(page);
  await undo(page);
  await expect(spin(page, '轉到哪裡')).toHaveValue('0');
  await page.mouse.move(x, y);
  await page.mouse.wheel(0, -300);
  await expect(spin(page, '放大')).not.toHaveValue('100');
  await pad.focus();
  await page.keyboard.press('ArrowRight');
  await expect(spin(page, '轉到哪裡')).not.toHaveValue('0');
  await changes(page, () => button(page, '正上方').click());
  await expect(spin(page, '從多高看')).toHaveValue('89');
  await button(page, '重設').first().click();
  await expect(spin(page, '放大')).toHaveValue('100');

  expect(await painted(page)).toBeLessThan(0.98);
  await changes(page, () => pick(page, '背景', '一個顏色'));
  await expect.poll(() => painted(page), SLOW).toBe(1);
  await pick(page, '背景', '一張圖');
  await page
    .locator('input[type=file][accept*=image]')
    .first()
    .setInputFiles({
      name: 'back.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGP4z8AARAwQCgAf7gP9i18U1AAAAABJRU5ErkJggg==',
        'base64',
      ),
    });
  await expect.poll(() => painted(page), SLOW).toBe(1);
  expect(errors).toEqual([]);
});

test('匯出：動圖、精靈圖、透明影片', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page, 0.5, 120, 120);
  await setNumber(page, '到第幾秒', 1);
  await tab(page, '匯出');
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await button(page, /匯出 WebP/).click();
  await expect(link).toHaveAttribute('download', '遊戲大招特效-暗黑重力球.webp', {
    timeout: 90_000,
  });
  const webp = await bytesOf(await download(page, () => link.click()));
  expect(webp.includes('ANMF')).toBe(true);
  expect(webp.includes('ALPH') || webp.includes('VP8L')).toBe(true);

  await button(page, '精靈圖').click();
  await setNumber(page, '每一格的寬度', 48);
  const save = button(page, '下載精靈圖（PNG 與 JSON）');
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: 90_000 }),
    save.click(),
  ]);
  const sheet = unzipSync(await bytesOf(file));
  const info = JSON.parse(Buffer.from(sheet['遊戲大招特效-暗黑重力球.json']!).toString());
  expect(info).toMatchObject({ frameWidth: 48, frames: 20, loop: false });

  await page.getByRole('radio', { name: '影片', exact: true }).click();
  await button(page, /匯出 WebM/).click();
  await expect(link).toHaveAttribute('download', /\.webm$/, { timeout: 90_000 });
  const webm = await bytesOf(await download(page, () => link.click()));
  /* 透明的那一份 */
  expect(webm.includes(Buffer.from([0x53, 0xc0, 0x81, 0x01]))).toBe(true);
  expect(errors).toEqual([]);
});

test('檔案上限：大型招式壓到 1 MB 以下', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page, 0.5, 360, 360);
  await wear(page, '七彩黑洞');
  await tab(page, '畫面');
  await setNumber(page, '從第幾秒', 3);
  await setNumber(page, '到第幾秒', 5);
  await tab(page, '匯出');
  await page.getByRole('combobox', { name: '檔案上限' }).click();
  await page.getByRole('option', { name: '1 MB', exact: true }).click();
  await button(page, /匯出 WebP/).click();
  const result = page.getByTestId('export-result');
  const link = result.getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 200_000 });
  await expect(result.getByText('自動調整')).toBeVisible();
  expect((await bytesOf(await download(page, () => link.click()))).length).toBeLessThanOrEqual(
    1_000_000,
  );
  expect(errors).toEqual([]);
});

test('特效下載不到：說明原因，換別的就好', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  await tab(page, '特效');
  await page.route(/\.js(\?|$)/, (r) => r.abort());
  await card(page, '熾焰火球').click();
  await expect(page.getByRole('alert').first()).toContainText('特效下載失敗', SLOW);
  await page.unroute(/\.js(\?|$)/);
  await card(page, '電漿尖矢').click();
  await expect(page.getByRole('alert')).toHaveCount(0, SLOW);
  await ready(page);
});

test.describe('畫面', () => {
  test.setTimeout(90_000);
  visualTests('game-vfx', async (page) => {
    await stopAt(page, 0.4);
    await page.waitForTimeout(3000);
  });
});
