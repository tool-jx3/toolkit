/** 工具之間共用的部分（2026-12-25 第三批）：帶入一團、我的隨機表、當場去背、對準臉、可以轉的網頁 */
import { expect, type Page, test } from '@playwright/test';
import { bytesOf, download, openTool } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });

const saved = (page: Page, id: string) =>
  page.evaluate((k) => localStorage.getItem(`trpg-toolkit:${k}`) ?? '', id);
const seed = (page: Page, all: Record<string, unknown>) =>
  page.addInitScript((v) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    for (const [k, data] of Object.entries(v))
      localStorage.setItem(`trpg-toolkit:${k}`, JSON.stringify({ state: { data }, version: 1 }));
  }, all);
/** 按鈕可能在別的分頁：一頁一頁找 */
async function reach(page: Page, name: string) {
  const button = page.getByRole('button', { name, exact: true }).filter({ visible: true }).first();
  const tabs = page.getByRole('tab').filter({ visible: true });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  for (let i = 0; i < (await tabs.count()) && !(await button.count()); i++) {
    await tabs.nth(i).click();
    await page.waitForTimeout(150);
  }
  await button.click();
}
/** 白底、中間一個有頭有身體的人 */
async function person(page: Page, clear = false): Promise<Buffer> {
  const url = await page.evaluate((none) => {
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 800;
    const g = c.getContext('2d')!;
    if (!none) {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, 400, 800);
    }
    g.fillStyle = '#c03040';
    g.beginPath();
    g.arc(260, 130, 70, 0, 7);
    g.fill();
    g.fillRect(245, 190, 30, 40);
    g.fillRect(170, 225, 180, 540);
    return c.toDataURL('image/png');
  }, clear);
  return Buffer.from(url.split(',')[1]!, 'base64');
}
const put = async (page: Page, clear = false) => {
  await page
    .locator('input[type=file][accept*="image"]')
    .first()
    .setInputFiles({
      name: '艾莉絲.png',
      mimeType: 'image/png',
      buffer: await person(page, clear),
    });
};

/* ---------- 帶入一團 ---------- */
const LOG = {
  'session-log': {
    rows: [
      {
        id: 'r1',
        scenario: '霧中的燈塔',
        system: 'coc7',
        gm: '小夏',
        players: '阿司、小岬',
        dates: ['2026-11-07'],
        time: '4',
      },
    ],
  },
};
for (const id of [
  'recruit-post',
  'session-poster',
  'stream-pack',
  'review-grid',
  'countdown-clock',
])
  test(`帶入一團：${id}`, async ({ page }) => {
    await seed(page, LOG);
    const errors = await openTool(page, id);
    await reach(page, '帶入一團');
    await page.getByRole('dialog').getByText('霧中的燈塔').first().click();
    /* 一次可以挑好幾團的，挑完自己關 */
    if (id === 'review-grid') await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect.poll(() => saved(page, id)).toContain('霧中的燈塔');
    expect(errors).toEqual([]);
  });

/* ---------- 我的隨機表 ---------- */
const TABLES = {
  'solo-oracle': {
    tables: [{ id: 'x1', name: '路上的怪事', list: '烏鴉擋路 x3\n月亮變紅\n鞋帶斷了' }],
  },
  'table-buttons': {
    tables: [
      {
        id: 'x2',
        name: '酒館傳聞',
        dice: '1d4',
        rows: [
          { id: 'a', range: '1-2', text: '礦坑有歌聲' },
          { id: 'b', range: '3', text: '村長換了人' },
          { id: 'c', range: '4', text: '井水變甜' },
        ],
      },
    ],
  },
};
for (const [tool, key, from] of [
  ['coc-dice', 'any-dice', 'solo-oracle'],
  ['solo-oracle', 'solo-oracle', 'table-buttons'],
  ['spin-wheel', 'spin-wheel', 'solo-oracle'],
  ['hex-flower', 'hex-flower', 'solo-oracle'],
  ['table-buttons', 'table-buttons', 'solo-oracle'],
  ['explore-turns', 'explore-turns', 'table-buttons'],
  ['fantasy-gen', 'fantasy-gen', 'solo-oracle'],
] as const)
  test(`我的隨機表：${tool}`, async ({ page }) => {
    const { [from]: only } = TABLES;
    await seed(page, { [from]: only });
    const errors = await openTool(page, tool);
    if (tool === 'coc-dice') {
      await page
        .getByRole('navigation', { name: /的功能$/ })
        .getByRole('link', { name: '各種系統', exact: true })
        .click();
      await page.getByRole('tab', { name: '自己的表', exact: true }).click();
    }
    if (tool === 'fantasy-gen') {
      await page.getByRole('button', { name: '新增產生器' }).click();
    }
    await reach(page, '我的隨機表');
    const word = from === 'solo-oracle' ? '烏鴉擋路' : '礦坑有歌聲';
    await page
      .getByRole('dialog')
      .getByRole('button', { name: from === 'solo-oracle' ? '用「路上的怪事」' : '用「酒館傳聞」' })
      .click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect.poll(() => saved(page, key)).toContain(word);
    expect(errors).toEqual([]);
  });

/* ---------- 當場去背、對準臉 ---------- */
test('去背：白底的圖按一下就去掉，換回欄位；去過的不再出現按鈕', async ({ page }) => {
  const errors = await openTool(page, 'holo-card');
  await put(page);
  await expect(page.getByRole('button', { name: '對準臉' })).toHaveCount(0);
  await page.getByRole('button', { name: '去背', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '去背' });
  const result = dialog.getByTestId('cutout-result');
  await expect(result).toBeVisible();
  await expect(dialog.getByRole('radio', { name: '純色背景' })).toBeChecked();
  const alphas = await result.evaluate((e) => {
    const i = e as HTMLImageElement;
    const c = document.createElement('canvas');
    c.width = i.naturalWidth;
    c.height = i.naturalHeight;
    const g = c.getContext('2d')!;
    g.drawImage(i, 0, 0);
    return [g.getImageData(5, 5, 1, 1).data[3], g.getImageData(260, 500, 1, 1).data[3]];
  });
  expect(alphas).toEqual([0, 255]);
  await dialog.getByRole('button', { name: '用這張' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('艾莉絲_去背.png')).toBeVisible();
  await expect(page.getByRole('button', { name: '去背', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '對準臉' })).toBeVisible();
  expect(errors).toEqual([]);
});
test('去背：還沒有模型時，AI 找主體先問要不要下載', async ({ page }) => {
  await openTool(page, 'holo-card');
  await put(page);
  await page.getByRole('button', { name: '去背', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '去背' });
  await expect(dialog.getByTestId('cutout-result')).toBeVisible();
  await dialog.getByRole('radio', { name: 'AI 找主體' }).click();
  await expect(dialog.getByRole('button', { name: /下載/ }).first()).toBeVisible();
  await expect(dialog.getByRole('button', { name: '用這張' })).toBeDisabled();
});
test('對準臉：閃卡把頭放大到框裡，裁切視窗也有', async ({ page }) => {
  const errors = await openTool(page, 'holo-card');
  await put(page, true);
  await page.getByRole('button', { name: '對準臉' }).click();
  await expect
    .poll(async () => JSON.parse(await saved(page, 'holo-card')).state.data.zoom)
    .toBeGreaterThan(130);
  const d = JSON.parse(await saved(page, 'holo-card')).state.data;
  /* 頭在圖的右上：圖往左下移 */
  expect(d.px).toBeLessThan(0);
  expect(d.py).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

/* ---------- 可以轉的網頁 ---------- */
for (const [id, tab] of [
  ['mini-room', '匯出'],
  ['terrain-block', '匯出'],
  ['parfait-maker', '匯出'],
  ['hero-mini', '匯出'],
  ['block-title', '匯出'],
  ['figure-viewer', '匯出'],
  ['avatar-studio', '匯出'],
] as const)
  test(`可以轉的網頁：${id} @serial`, async ({ page, context }) => {
    /* 沒有顯示卡的電腦上，立體捏角色一張要好幾秒 */
    test.setTimeout(420_000);
    const errors = await openTool(page, id);
    await page.getByRole('tab', { name: tab, exact: true }).click();
    const views = page.getByRole('radio', { name: /^(這個角度|畫面|圖片|立繪|圖|動圖)/ });
    if (await views.count()) await views.first().click();
    const button = page.getByTestId('spin-page');
    await expect(button).toBeEnabled({ timeout: 60_000 });
    await page.waitForTimeout(1500);
    await button.click();
    const save = page.getByRole('button', { name: '下載 HTML' });
    await expect(save).toBeEnabled({ timeout: 330_000 });
    const html = (await bytesOf(await download(page, () => save.click()))).toString('utf8');
    expect(html.length).toBeLessThan(9e6);
    const own = await context.newPage();
    own.on('pageerror', (e) => errors.push(e.message));
    await own.route('https://spin.test/', (r) =>
      r.fulfill({ contentType: 'text/html', body: html }),
    );
    await own.goto('https://spin.test/');
    const view = own.locator('.sv-view');
    await expect(own.locator('.sv')).toHaveAttribute('data-shown', 'yes');
    await own.getByRole('button', { name: '暫停' }).click();
    const slider = own.getByRole('slider', { name: '角度' });
    await slider.fill('0');
    const front = await view.screenshot();
    await slider.fill('30');
    await own.waitForTimeout(80);
    const turned = await view.screenshot();
    expect(front.equals(turned)).toBe(false);
    if (process.env.SHOTS) {
      const { writeFileSync } = await import('node:fs');
      writeFileSync(`${process.env.SHOTS}/${id}-0.png`, front);
      writeFileSync(`${process.env.SHOTS}/${id}-30.png`, turned);
      console.log(id, html.length);
    }
    expect(errors).toEqual([]);
  });
