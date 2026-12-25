/** 「我的角色」（2026-12-25 第四批）：別的工具裡做過的角色，帶進十個工具 */
import { expect, type Page, test } from '@playwright/test';
import { openTool } from './docToolHelpers';

test.use({ actionTimeout: 15_000 });

const saved = (page: Page, id: string) =>
  page.evaluate((k) => localStorage.getItem(`trpg-toolkit:${k}`) ?? '', id);

/** 先在身高表放一位有立繪的角色（真的走介面），再加一張角色卡、一張關係圖 */
async function prepare(page: Page) {
  /* 第一次開頁的操作導覽另外測，這裡當成看過了 */
  await page.addInitScript(() => localStorage.setItem('trpg-toolkit:height-board:tour-seen', '1'));
  const errors = await openTool(page, 'height-board');
  const url = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 300;
    c.height = 700;
    const g = c.getContext('2d')!;
    g.fillStyle = '#c03040';
    g.beginPath();
    g.arc(150, 90, 60, 0, 7);
    g.fill();
    g.fillRect(70, 150, 160, 540);
    return c.toDataURL('image/png');
  });
  const chooser = page.waitForEvent('filechooser');
  await page.locator('[data-tour="add"]').click();
  await (await chooser).setFiles({
    name: '林默.png',
    mimeType: 'image/png',
    buffer: Buffer.from(url.split(',')[1]!, 'base64'),
  });
  const box = page.getByRole('dialog');
  await box.locator('input[type=number]').fill('172');
  await box.locator('input[type=number]').press('Enter');
  await expect.poll(() => saved(page, 'height-board')).toContain('林默');
  await page.evaluate(() => {
    const put = (id: string, data: unknown) =>
      localStorage.setItem(`trpg-toolkit:${id}`, JSON.stringify({ state: { data }, version: 1 }));
    put('coc-sheet', {
      sheets: [
        {
          info: { name: '林 默', player: '小夏', occupation: '記者', age: '27' },
          stats: { STR: 50, CON: 60 },
          hp: { max: 12 },
        },
      ],
    });
    put('relation-chart', { sheets: [{ chars: [{ name: '林默', color: '#aa3344' }] }] });
  });
  return errors;
}

/** 工具、帶過去之後存檔裡要有的字 */
const TOOLS: [string, string[]][] = [
  ['pc-roster', ['記者', '#aa3344', '"STR":50', '"height":172']],
  ['character-select', []],
  ['token-maker', []],
  ['char-cutin', ['#aa3344']],
  ['relation-chart', []],
  ['height-board', []],
  ['chara-theater', ['身高：172 cm', 'STR：50']],
  ['session-report', ['小夏']],
  ['combat-tracker', ['"maxHp":12']],
];
for (const [tool, also] of TOOLS)
  test(`我的角色：${tool}`, async ({ page }) => {
    await prepare(page);
    /* 自己的角色不列：身高表、關係圖要看別的工具裡的那一位 */
    if (tool === 'relation-chart')
      await page.evaluate(() => localStorage.removeItem('trpg-toolkit:relation-chart'));
    if (tool === 'height-board')
      await page.evaluate(() => localStorage.removeItem('trpg-toolkit:height-board'));
    const errors = await openTool(page, tool);
    const button = page
      .getByRole('button', { name: '我的角色', exact: true })
      .filter({ visible: true })
      .first();
    const tabs = page.getByRole('tab').filter({ visible: true });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (let i = 0; i < (await tabs.count()) && !(await button.count()); i++) {
      await tabs.nth(i).click();
      await page.waitForTimeout(150);
    }
    await button.click();
    const box = page.getByRole('dialog', { name: '我的角色' });
    const who = box.getByRole('button', { name: /^用「林 ?默」$/ });
    if (tool === 'height-board') {
      /* 只剩沒有圖的：要有圖的工具不能挑 */
      await expect(who).toBeDisabled();
      return;
    }
    await who.click();
    await expect(page.getByText(/「林 ?默」拿過來了/).first()).toBeVisible();
    await box.getByRole('button', { name: '挑好了' }).click();
    await expect(box).toHaveCount(0);
    for (const word of also) await expect.poll(() => saved(page, tool)).toContain(word);
    await expect.poll(() => saved(page, tool)).toMatch(/林 ?默/);
    expect(errors).toEqual([]);
  });

test('我的角色：線上跑團桌', async ({ page }) => {
  await prepare(page);
  const errors = await openTool(page, 'online-table');
  await page.getByTestId('create-room').click();
  await page.getByRole('tab', { name: '棋子', exact: true }).click();
  await page.getByRole('button', { name: '我的角色', exact: true }).click();
  const box = page.getByRole('dialog', { name: '我的角色' });
  await box.getByRole('button', { name: /^用「林 ?默」$/ }).click();
  await expect(page.getByText(/「林 ?默」拿過來了/).first()).toBeVisible();
  await box.getByRole('button', { name: '挑好了' }).click();
  await expect(page.getByTestId('add-piece')).toBeVisible();
  await expect(page.getByText('林 默', { exact: true }).first()).toBeVisible();
  expect(errors).toEqual([]);
});
