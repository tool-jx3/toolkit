/** 滑鼠游標產生器：換角色與零件、點格子改游標、試用、自己的圖、各種下載、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { bytesOf, canvasPrint, download, openTool, visualTests } from './docToolHelpers';

const ID = 'cursor-set';
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const choose = (page: Page, group: string, name: string) =>
  page
    .getByRole('radiogroup', { name: group, exact: true })
    .getByRole('radio', { name, exact: true })
    .click();
const section = async (page: Page, name: string) => {
  const b = page.getByRole('button', { name, exact: true });
  if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
};
/** 停在第一格，字型也載好了 */
async function still(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('button', { name: /^回到開頭/ }).click();
  const pause = page.getByRole('button', { name: /^暫停/ });
  if (await pause.count()) await pause.click();
  await expect(page.getByRole('button', { name: /^播放/ })).toBeVisible();
}
async function open(page: Page) {
  const errors = await openTool(page, 'cursor-maker');
  await still(page);
  return errors;
}
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, ID);
  await act();
  await expect.poll(() => canvasPrint(page, ID)).not.toBe(before);
}

test('角色：範例、抽一個、換零件、換顏色', async ({ page }) => {
  const errors = await open(page);
  await changes(page, () => page.getByRole('button', { name: '小魔女', exact: true }).click());
  await expect(page.getByTestId('cursor-name')).toHaveValue('小魔女');
  await changes(page, () => choose(page, '帽子與頭飾', '王冠'));
  await section(page, '衣服');
  await changes(page, () => choose(page, '衣服', '鎧甲'));
  await changes(page, () => page.getByTestId('cursor-roll-all').click());
  await changes(page, () => page.getByTestId('cursor-roll-acts').click());
  await tab(page, '顏色');
  await changes(page, () => choose(page, '整組配色', '薄荷奶油'));
  await changes(page, () => page.getByRole('switch', { name: '左右翻轉', exact: true }).click());
  await tab(page, '展示圖');
  await changes(page, () => page.getByTestId('cursor-title').fill('我的游標'));
  await changes(page, () => page.getByRole('radio', { name: '棋盤', exact: true }).click());
  expect(errors).toEqual([]);
});

test('點格子就改那個游標；一整組的安排；符號', async ({ page }) => {
  const errors = await open(page);
  await page.getByTestId('cursor-cell-busy').click();
  await expect(page.getByTestId('cursor-selected')).toContainText('忙碌');
  await expect(page.getByTestId('cursor-role')).toContainText('忙碌');
  await expect(
    page
      .getByRole('radiogroup', { name: '表情', exact: true })
      .getByRole('radio', { checked: true }),
  ).toHaveAccessibleName('睡著');
  await changes(page, () => choose(page, '表情', '愛心眼'));
  await changes(page, () => choose(page, '抱在前面的東西', '蛋糕'));
  await changes(page, () => page.getByRole('switch', { name: '放小人', exact: true }).click());
  await changes(page, () => choose(page, '一整組的安排', '慶祝派對'));
  await tab(page, '符號');
  await changes(page, () => choose(page, '箭頭', '劍'));
  await changes(page, () => choose(page, '符號的配色', '血月'));
  await changes(page, () => choose(page, '小臉', '青蛙'));
  await changes(page, () => page.getByRole('switch', { name: /^說明、背景工作/ }).click());
  expect(errors).toEqual([]);
});

test('試用：游標跟著滑鼠，每一格換一種', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('radio', { name: '試用', exact: true }).click();
  const area = page.getByTestId('cursor-try');
  const cursor = area.locator('canvas');
  await expect(cursor).toBeHidden();
  const print = () => cursor.evaluate((e) => (e as HTMLCanvasElement).toDataURL());
  await area.locator('[data-role=text]').hover();
  await expect(cursor).toBeVisible();
  const text = await print();
  const box = (await area.locator('[data-role=no]').boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 30);
  await expect.poll(print).not.toBe(text);
  /* 熱點（9, 9）對到滑鼠的位置 */
  const at = (await cursor.boundingBox())!;
  expect(at.x).toBeCloseTo(Math.round(box.x + 40) - 9, 0);
  expect(at.y).toBeCloseTo(Math.round(box.y + 30) - 9, 0);
  await page.getByRole('radio', { name: '128 px', exact: true }).click();
  await expect(cursor).toHaveAttribute('width', '128');
  expect(errors).toEqual([]);
});

test('自己的圖：當主角、只給一個游標；存成專案檔會帶著', async ({ page }) => {
  const errors = await open(page);
  const picture = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 400;
    const g = c.getContext('2d')!;
    g.fillStyle = '#20a040';
    g.fillRect(50, 20, 200, 360);
    return c.toDataURL('image/png').split(',')[1]!;
  });
  const file = { name: '立繪.png', mimeType: 'image/png', buffer: Buffer.from(picture, 'base64') };
  const greens = () =>
    page.getByTestId(ID).evaluate((e) => {
      const c = e as HTMLCanvasElement;
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4)
        if (
          Math.abs(d[i]! - 32) < 4 &&
          Math.abs(d[i + 1]! - 160) < 4 &&
          Math.abs(d[i + 2]! - 64) < 4
        )
          n++;
      return n;
    });
  await page.getByTestId('cursor-cell-no').click();
  await section(page, '這個游標自己的圖');
  await page.locator('input[type=file]').first().setInputFiles(file);
  await expect.poll(greens).toBeGreaterThan(5000);
  const one = await greens();
  await tab(page, '角色');
  await page.getByRole('radio', { name: '自己的圖', exact: true }).click();
  await page.locator('input[type=file]').first().setInputFiles(file);
  await expect.poll(greens).toBeGreaterThan(one * 8);
  const most = await greens();
  await page.getByRole('button', { name: '調整大小的游標也放這張圖' }).click();
  await expect.poll(greens).toBeGreaterThan(most);
  await page.getByRole('button', { name: '專案', exact: true }).click();
  const saved = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const names = Object.keys(unzipSync(new Uint8Array(await bytesOf(saved))));
  expect(names.length).toBeGreaterThanOrEqual(2);
  expect(errors).toEqual([]);
});

test('下載：Windows、單一個、CSS、Linux、PNG', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page);
  await page.getByTestId('cursor-cell-hand').click();
  await tab(page, '匯出');
  await page.getByRole('radio', { name: '32～64', exact: true }).click();
  const zip = await download(page, () => page.getByTestId('cursor-windows').click());
  expect(zip.suggestedFilename()).toBe('名偵探-Windows游標.zip');
  const files = unzipSync(new Uint8Array(await bytesOf(zip)));
  expect(Object.keys(files)).toHaveLength(19);
  expect(Object.keys(files)).toEqual(expect.arrayContaining(['install.inf', '使用說明.txt']));
  expect(Buffer.from(files['04-busy.ani']!.subarray(0, 4)).toString()).toBe('RIFF');
  const one = await download(page, () => page.getByTestId('cursor-one').click());
  expect(one.suggestedFilename()).toBe('名偵探-連結選取.ani');
  const css = await download(page, () => page.getByTestId('cursor-css').click());
  expect(css.suggestedFilename()).toBe('名偵探.css');
  const text = (await bytesOf(css)).toString('utf8');
  await page.getByTestId('cursor-css-copy').click();
  await expect(page.getByText('已複製 CSS').first()).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
  /* 真的套得上：瀏覽器讀得懂每一條 */
  const used = await page.evaluate((t) => {
    const s = document.createElement('style');
    s.textContent = t;
    document.head.append(s);
    const a = document.createElement('a');
    a.href = '#';
    document.body.append(a);
    const v = getComputedStyle(a).cursor;
    const rules = [...s.sheet!.cssRules].map((r) => (r as CSSStyleRule).style.cursor);
    s.remove();
    a.remove();
    return { v, empty: rules.filter((r) => !r.startsWith('url(')).length };
  }, text);
  expect(used.v).toMatch(/^url\("data:image\/png.*4 0, pointer$/);
  expect(used.empty).toBe(0);
  await section(page, 'Linux 與圖片');
  const linux = await download(page, () => page.getByTestId('cursor-linux').click());
  expect(linux.suggestedFilename()).toBe('名偵探-Linux游標.tar.gz');
  expect((await bytesOf(linux)).subarray(0, 2).toString('hex')).toBe('1f8b');
  const png = await download(page, () => page.getByTestId('cursor-png').click());
  expect(Object.keys(unzipSync(new Uint8Array(await bytesOf(png))))).toHaveLength(17);
  expect(errors).toEqual([]);
});

test('展示圖：存成 GIF 與停住的 PNG', async ({ page }) => {
  const errors = await open(page);
  await tab(page, '匯出');
  for (const [format, head] of [
    ['GIF', '47494638'],
    ['PNG', '89504e47'],
  ] as const) {
    await page.getByRole('radio', { name: format, exact: true }).click();
    await page.getByRole('button', { name: `匯出 ${format}`, exact: true }).click();
    const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
    await expect(link).toHaveAttribute('download', new RegExp(`\\.${format.toLowerCase()}$`), {
      timeout: 40_000,
    });
    const d = await bytesOf(await download(page, () => link.click()));
    expect(d.subarray(0, 4).toString('hex')).toBe(head);
  }
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('cursor-maker', still);
});
