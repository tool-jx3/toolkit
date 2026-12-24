/** 合併的工具：切換列、舊網址、共通的設定跟著走、另一個部分的專案檔、首頁的釘選、存檔與備份的清單 */
import { expect, type Page, test } from '@playwright/test';
import { TOOLS } from '../../src/registry';
import { bytesOf, download, openTool } from './docToolHelpers';

const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const num = (page: Page, name: string) => page.getByRole('spinbutton', { name, exact: true });
async function fill(page: Page, name: string, value: string) {
  await box(page, name).fill(value);
  await box(page, name).blur();
}
const part = (page: Page, name: string) =>
  page.getByRole('navigation', { name: /的功能$/ }).getByRole('link', { name, exact: true });
async function goPart(page: Page, name: string) {
  await part(page, name).click();
  await expect(part(page, name)).toHaveAttribute('aria-current', 'page');
}

for (const tool of TOOLS.filter((t) => t.parts))
  test(`${tool.name}：每個部分的舊網址都打開那個部分`, async ({ page }) => {
    for (const p of tool.parts ?? []) {
      await page.goto(`/tools/${p.id}/`);
      await expect(page.getByRole('heading', { level: 1, name: tool.name })).toBeVisible();
      if (p.id === tool.id) await goPart(page, p.name);
      await expect(part(page, p.name)).toHaveAttribute('aria-current', 'page');
      await expect(page).toHaveURL(new RegExp(`/tools/${tool.id}/(#${p.id})?$`));
      await page.waitForLoadState('networkidle');
    }
  });

test('重新整理與上一頁：停在同一個部分', async ({ page }) => {
  const errors = await openTool(page, 'grid-maker');
  await goPart(page, '範圍與狀態標記');
  await page.reload();
  await expect(part(page, '範圍與狀態標記')).toHaveAttribute('aria-current', 'page');
  await goPart(page, '距離量尺');
  await page.goBack();
  await expect(part(page, '範圍與狀態標記')).toHaveAttribute('aria-current', 'page');
  /* 「跳到預覽」是頁內的連結，不會換部分 */
  const skip = page.getByRole('link', { name: '跳到預覽' });
  await skip.focus();
  await skip.click();
  await expect(part(page, '範圍與狀態標記')).toHaveAttribute('aria-current', 'page');
  expect(errors).toEqual([]);
});

test('格子大小：改過的帶過去，沒改過的不動', async ({ page }) => {
  const errors = await openTool(page, 'grid-maker');
  await goPart(page, '範圍與狀態標記');
  await expect(num(page, '格子的大小')).toHaveValue('72');
  await goPart(page, '網格');
  const size = num(page, '格子大小');
  await size.fill('100');
  await size.blur();
  await goPart(page, '範圍與狀態標記');
  await expect(num(page, '格子的大小')).toHaveValue('100');
  await goPart(page, '距離量尺');
  await expect(num(page, '格子大小')).toHaveValue('100');
  expect(errors).toEqual([]);
});

test('擲骰：技能值切到各種系統與機率都在', async ({ page }) => {
  const errors = await openTool(page, 'coc-dice');
  const skill = page.getByLabel('技能值').first();
  await skill.fill('65');
  await skill.blur();
  await goPart(page, '各種系統');
  await expect(page.locator('input[value="CC<=65"]').first()).toBeVisible();
  await goPart(page, '機率');
  await page.getByRole('tab', { name: 'CoC 7 版' }).click();
  await expect(page.getByLabel('技能值').first()).toHaveValue('65');
  expect(errors).toEqual([]);
});

test('名字做成整個人：名字帶過去並留著', async ({ page }) => {
  const errors = await openTool(page, 'npc-names');
  const card = page.getByTestId('name-card').first();
  const name = await card.getByTestId('name-text').innerText();
  await card.getByRole('button', { name: `把「${name}」做成整個人` }).click();
  await expect(part(page, '整個人')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('npc-name')).toHaveValue(name);
  await page.getByTestId('npc-roll').click();
  await expect(page.getByTestId('npc-name')).toHaveValue(name);
  expect(errors).toEqual([]);
});

test('道具的名字與樣子：切到玩具包裝就在盒子裡', async ({ page }) => {
  const errors = await openTool(page, 'magic-wand');
  await radio(page, '懷錶');
  await page.getByRole('tab', { name: '設定卡', exact: true }).click();
  await fill(page, '道具的名字', '晨星懷錶');
  await goPart(page, '玩具包裝');
  await page.getByRole('tab', { name: '文字', exact: true }).click();
  await expect(box(page, '品名')).toHaveValue('晨星懷錶');
  expect(errors).toEqual([]);
});

test('在這個部分開另一個部分的專案檔：切過去打開', async ({ page }) => {
  const errors = await openTool(page, 'combat-page');
  await fill(page, '書頁的名稱', '第二次問話');
  const project = page.getByRole('button', { name: '專案', exact: true });
  await project.click();
  const file = await download(page, () =>
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  );
  const buffer = await bytesOf(file);
  await box(page, '書頁的名稱').fill('別的');
  await page.goto('/tools/coin-clash/#coin-clash');
  await expect(part(page, '硬幣拼點')).toHaveAttribute('aria-current', 'page');
  await project.click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: '開啟專案檔…' }).click(),
  ]);
  await chooser.setFiles({ name: file.suggestedFilename(), mimeType: 'application/json', buffer });
  await expect(part(page, '戰鬥書頁')).toHaveAttribute('aria-current', 'page');
  await page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click();
  await expect(box(page, '書頁的名稱')).toHaveValue('第二次問話');
  expect(errors).toEqual([]);
});

test('首頁：以前釘選、用過的併進來的工具，換成合併後的那一個', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('trpg-toolkit:home-pins', JSON.stringify(['any-dice', 'dice-odds']));
    localStorage.setItem('trpg-toolkit:recent', JSON.stringify(['toy-box']));
  });
  await page.goto('/');
  await expect(page.getByRole('link', { name: /^擲骰與機率/ }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /^變身道具與玩具包裝/ }).first()).toBeVisible();
});
