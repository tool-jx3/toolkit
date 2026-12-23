/** 《Limbus Company》相關第二批的六個新工具：畫面上做得到的事、玩家的 HTML 真的玩一次、動畫、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import {
  bytesOf,
  canvasPrint,
  download,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

test.use({ actionTimeout: 15_000 });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
const spin = (page: Page, name: string) => page.getByRole('spinbutton', { name, exact: true });
const root = (page: Page) => page.locator('.pz');
async function fill(page: Page, name: string, value: string) {
  await spin(page, name).fill(value);
  await spin(page, name).blur();
}
/** 點了之後畫布會變 */
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(async () => (await canvasPrint(page, id)) !== before, id).toBe(true);
}
/** 開玩家的 HTML，裡面的 Math.random 固定成一個數（0 是最好的結果） */
async function openFixed(page: Page, testId: string, value: number) {
  await page.addInitScript((v) => {
    if (location.pathname === '/player.html') Math.random = () => v;
  }, value);
  return openPlayerHtml(page, testId);
}
async function gif(page: Page, view = '動畫') {
  await radio(page, view);
  await tab(page, '匯出');
  await radio(page, 'GIF');
  await button(page, '匯出 GIF').click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 90_000 });
  const bytes = await bytesOf(await download(page, () => link.click()));
  expect(bytes.subarray(0, 6).toString()).toBe('GIF89a');
}

/* ---------- 抽取演出 ---------- */
test('抽取演出：換一次結果、改名字、換想抽的，圖和機率跟著變', async ({ page }) => {
  const errors = await openTool(page, 'gacha-pull');
  await radio(page, '結果');
  await changes(page, 'gacha-canvas', () => page.getByTestId('gacha-again').click());
  const line = page.getByTestId('gacha-below');
  const before = await line.innerText();
  await page.getByTestId('gacha-target').click();
  await page.getByRole('option').first().click();
  await expect(line).not.toHaveText(before);
  await expect(line).toContainText('平均');
  await tab(page, '抽取池');
  await radio(page, '機率表');
  await changes(page, 'gacha-canvas', () => box(page, '名稱').fill('換個名字'));
  await tab(page, '機率');
  await changes(page, 'gacha-canvas', () => fill(page, '第 4 級的機率', '30'));
  expect(errors).toEqual([]);
});

test('抽取演出：玩家抽 1 次、抽 10 次、全部翻開，次數用完可以從頭再來', async ({ page }) => {
  test.slow();
  await openTool(page, 'gacha-pull');
  await fill(page, '玩家最多抽幾次', '11');
  await openPlayerHtml(page, 'gacha-html');
  await button(page, '抽 1 次').click();
  const cards = root(page).locator('.gp-card');
  await expect(cards).toHaveCount(1, { timeout: 10_000 });
  await cards.click();
  await expect(root(page)).toContainText('【');
  await button(page, '抽 10 次').click();
  await expect(cards).toHaveCount(10, { timeout: 10_000 });
  await button(page, '全部翻開').click();
  await expect(root(page).locator('.gp-card[data-open]')).toHaveCount(10, { timeout: 10_000 });
  await expect(button(page, '抽 1 次')).toBeDisabled();
  await root(page).locator('summary').click();
  expect(await root(page).locator('.gp-log li').count()).toBeGreaterThan(0);
  await button(page, '從頭再來').click();
  await expect(button(page, '抽 10 次')).toBeEnabled();
});

/* ---------- 抉擇事件 ---------- */
test('抉擇事件：改文字、成功率的寫法、畫面', async ({ page }) => {
  const errors = await openTool(page, 'event-choice');
  await changes(page, 'event-canvas', () => page.getByTestId('event-text').fill('井是空的。'));
  await page.getByTestId('event-text').blur();
  await tab(page, '事件');
  await changes(page, 'event-canvas', () => radio(page, '幾 %'));
  await changes(page, 'event-canvas', () => radio(page, '故事書'));
  await radio(page, '主持人');
  await tab(page, '選項');
  await changes(page, 'event-canvas', () =>
    page.getByRole('button', { name: /加一個選項/ }).click(),
  );
  expect(errors).toEqual([]);
});

test('抉擇事件：玩家選人檢定成功，走到下一個場面，再走到結束', async ({ page }) => {
  await openTool(page, 'event-choice');
  await openFixed(page, 'event-html', 0);
  await button(page, '開始').click();
  await page.getByRole('button', { name: /問他要借什麼/ }).click();
  await expect(root(page)).toContainText('誰去做');
  await page.getByRole('button', { name: /老周/ }).click();
  await expect(root(page)).toContainText('一把生鏽的鑰匙', { timeout: 10_000 });
  await button(page, '繼續').click();
  await expect(root(page)).toContainText('鑰匙上刻著');
  await root(page).locator('.ev-choice').last().click();
  const next = button(page, '繼續');
  await expect(next).toBeVisible({ timeout: 10_000 });
  await next.click();
  await expect(root(page)).toContainText('事件結束');
  await button(page, '從頭再來').click();
  await expect(button(page, '開始')).toBeVisible();
});

test('抉擇事件：檢定失敗，回到選項重新選', async ({ page }) => {
  await openTool(page, 'event-choice');
  await openFixed(page, 'event-html', 0.999);
  await button(page, '開始').click();
  await page.getByRole('button', { name: /問他要借什麼/ }).click();
  await page.getByRole('button', { name: /阿光/ }).click();
  await expect(root(page)).toContainText('你問太多了', { timeout: 10_000 });
  await button(page, '重新選擇').click();
  await expect(root(page).locator('.ev-choice')).toHaveCount(3);
});

/* ---------- 收容作業 ---------- */
test('收容作業：做一次多一行紀錄，重擲、拿掉最後一次', async ({ page }) => {
  const errors = await openTool(page, 'work-shift');
  await radio(page, '結果');
  const rows = page.getByTestId('shift-list').getByRole('listitem');
  const n = await rows.count();
  await box(page, '誰去作業').fill('老周');
  await box(page, '誰去作業').blur();
  await radio(page, '壓制');
  await changes(page, 'shift-canvas', () => page.getByTestId('shift-run').click());
  await expect(rows).toHaveCount(n + 1);
  await expect(page.getByTestId('shift-list')).toContainText('老周');
  await changes(page, 'shift-canvas', () => button(page, '這次重擲').click());
  await button(page, '拿掉最後一次').click();
  await expect(rows).toHaveCount(n);
  await radio(page, '待命');
  await tab(page, '對象');
  await changes(page, 'shift-canvas', () => box(page, '名稱').fill('換個名字'));
  expect(errors).toEqual([]);
});

test('收容作業：玩家做到目標就過關', async ({ page }) => {
  test.slow();
  await openTool(page, 'work-shift');
  await tab(page, '規則');
  await fill(page, '目標', '20');
  await openFixed(page, 'shift-html', 0);
  await button(page, '開始值班').click();
  for (let i = 0; i < 2; i++) {
    await root(page).locator('.ws-work').first().click();
    const next = button(page, '下一次作業');
    await expect(next).toBeVisible({ timeout: 20_000 });
    await expect(root(page).locator('.ws-top')).toContainText(`${16 * (i + 1)}／20 格`);
    await next.click();
  }
  await expect(button(page, '重新值班')).toBeVisible();
  await expect(root(page)).toContainText('32');
});

test('收容作業：玩家一直失敗，計數器歸零就暴走', async ({ page }) => {
  test.slow();
  await openTool(page, 'work-shift');
  await openFixed(page, 'shift-html', 0.999);
  await button(page, '開始值班').click();
  const alarm = root(page).locator('.ws-alarm');
  for (let i = 0; i < 6 && !(await alarm.isVisible()); i++) {
    await root(page).locator('.ws-work').first().click();
    const next = button(page, '下一次作業');
    await expect(next.or(alarm)).toBeVisible({ timeout: 20_000 });
    if (await next.isVisible()) await next.click();
  }
  await expect(alarm).toBeVisible();
  await button(page, '重新值班').click();
  await expect(button(page, '開始值班')).toBeVisible();
});

/* ---------- 戰鬥書頁 ---------- */
test('戰鬥書頁：加一顆骰子、換種類，卡片與勝負跟著變；再打一次、左右對調', async ({ page }) => {
  const errors = await openTool(page, 'combat-page');
  const odds = page.getByText(/^打出的傷害比較多/);
  const before = await odds.innerText();
  await changes(page, 'page-canvas', () => button(page, '加一顆').click());
  await expect(odds).not.toHaveText(before);
  await page.getByTestId('page-kind').click();
  await changes(page, 'page-canvas', () =>
    page.getByRole('option', { name: '防禦', exact: true }).click(),
  );
  await changes(page, 'page-canvas', () => box(page, '書頁的名稱').fill('換個名字'));
  await radio(page, '右邊的書頁');
  await tab(page, '對打');
  await changes(page, 'page-canvas', () => page.getByRole('button', { name: /對調/ }).click());
  await page.getByTestId('page-again').click();
  await radio(page, '勝負表');
  expect(errors).toEqual([]);
});

/* ---------- 狀態層數 ---------- */
test('狀態層數：出手發作、扣體力、次數減少、寫紀錄；全部回合結束；復原', async ({ page }) => {
  const errors = await openTool(page, 'status-stacks');
  await expect(spin(page, '流血的次數')).toHaveValue('4');
  await changes(page, 'stacks-canvas', () => button(page, '出手').click());
  await expect(spin(page, '流血的次數')).toHaveValue('3');
  await expect(spin(page, '體力')).toHaveValue('23');
  await expect(page.getByTestId('stacks-log')).toContainText('流血');
  await page.waitForTimeout(450);
  await changes(page, 'stacks-canvas', () => page.getByTestId('stacks-round').click());
  await expect(page.getByTestId('stacks-log')).toContainText('燒傷');
  await page.getByRole('button', { name: '復原（Ctrl＋Z）' }).click();
  await page.getByRole('button', { name: '復原（Ctrl＋Z）' }).click();
  await expect(spin(page, '流血的次數')).toHaveValue('4');
  /* 從 0 填起：另一個數字補 1 */
  await fill(page, '破裂的強度', '5');
  await expect(spin(page, '破裂的次數')).toHaveValue('1');
  await radio(page, '圖示');
  await tab(page, '樣子');
  await changes(page, 'stacks-canvas', () => radio(page, '圓'));
  expect(errors).toEqual([]);
});

/* ---------- 技能鏈 ---------- */
test('技能鏈：點圖上的技能、下一回合累積資源、退回去還原、用大招', async ({ page }) => {
  const errors = await openTool(page, 'skill-chain');
  await changes(page, 'chain-canvas', () =>
    page
      .getByRole('group', { name: '點技能來選' })
      .getByRole('button', { name: /^阿光：踹開/ })
      .click(),
  );
  await changes(page, 'chain-canvas', () => page.getByTestId('chain-best').click());
  await page.waitForTimeout(450);
  await tab(page, '資源');
  const wrath = page.getByRole('spinbutton', { name: '有幾個憤怒' });
  const before = Number(await wrath.inputValue());
  await tab(page, '這回合');
  await page.getByTestId('chain-next').click();
  await expect(page.getByRole('button', { name: '第 2 回合' })).toBeVisible();
  await tab(page, '資源');
  expect(Number(await wrath.inputValue())).toBeGreaterThan(before);
  await tab(page, '這回合');
  await button(page, '退回上一回合').click();
  await tab(page, '資源');
  await expect(wrath).toHaveValue(String(before));
  /* 資源夠了才能用，用了就扣掉 */
  await radio(page, '資源與大招');
  await expect(page.getByTestId('chain-use')).toBeDisabled();
  for (const s of ['憤怒', '色慾', '怠惰', '暴食', '憂鬱', '傲慢', '嫉妒'])
    await fill(page, `有幾個${s}`, '9');
  await changes(page, 'chain-canvas', () => page.getByTestId('chain-use').click());
  expect(errors).toEqual([]);
});

for (const [id, name] of [
  ['gacha-pull', '抽取演出'],
  ['work-shift', '收容作業'],
  ['combat-page', '戰鬥書頁'],
] as const)
  test(`${name}：動畫存成 GIF`, async ({ page }) => {
    test.slow();
    const errors = await openTool(page, id);
    await gif(page);
    expect(errors).toEqual([]);
  });

for (const [id, view] of [
  ['gacha-pull', '結果'],
  ['event-choice', '選項'],
  ['work-shift', '結果'],
  ['combat-page', '左邊的書頁'],
  ['status-stacks', '場上'],
  ['skill-chain', '這回合'],
] as const)
  test.describe(id, () => visualTests(id, (page) => radio(page, view)));
