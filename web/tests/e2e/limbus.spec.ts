/** 《Limbus Company》相關的五個新工具：畫面上做得到的事、玩家的 HTML 真的玩一次、動畫、視覺回歸 */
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
const root = (page: Page) => page.locator('.pz');
/** 點了之後畫布會變 */
async function changes(page: Page, id: string, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, id);
  await act();
  await expect.poll(async () => (await canvasPrint(page, id)) !== before, id).toBe(true);
}
/** 預覽在「動畫」時匯出一種格式，回傳檔案 */
async function exportMotion(page: Page, format: 'GIF' | 'APNG' | 'WebP') {
  await radio(page, format);
  await page.getByRole('button', { name: `匯出 ${format}`, exact: true }).click();
  const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
  await expect(link).toBeVisible({ timeout: 60_000 });
  return bytesOf(await download(page, () => link.click()));
}

/* ---------- 指令呼叫器 ---------- */
test('指令呼叫器：改指令、抽一則、畫面跟著變', async ({ page }) => {
  const errors = await openTool(page, 'prescript-pager');
  await radio(page, '這一則');
  await changes(page, 'pager-canvas', () => page.getByTestId('pager-text').fill('不要回頭。'));
  await page.getByTestId('pager-text').blur();
  await page.getByTestId('pager-draw').click();
  await expect(page.getByTestId('pager-text')).not.toHaveValue('不要回頭。');
  await tab(page, '外觀');
  await changes(page, 'pager-canvas', () => radio(page, '黃銅'));
  await radio(page, '解讀到一半');
  await changes(page, 'pager-canvas', () => radio(page, '片假名'));
  expect(errors).toEqual([]);
});

test('指令呼叫器：玩家收指令，完成、違背各記一次，做到最後', async ({ page }) => {
  test.slow();
  await openTool(page, 'prescript-pager');
  await tab(page, '外觀');
  const speed = page.getByRole('spinbutton', { name: '多久變成字' });
  await speed.fill('0.4');
  await speed.blur();
  await openPlayerHtml(page, 'pager-html');
  await button(page, '收下呼叫器').click();
  const answers = [true, false];
  let n = 0;
  for (;;) {
    await button(page, '查看指令').click({ timeout: 20_000 });
    await expect(root(page)).toContainText('指令：', { timeout: 10_000 });
    const yes = answers[n] ?? true;
    await button(page, yes ? '完成' : '違背').click();
    n++;
    await expect(root(page)).toContainText(n > 1 ? `完成：${n - 1} 次` : '完成：1 次');
    const next = button(page, '等下一則');
    await expect(next).toBeVisible();
    await next.click();
    const again = button(page, '從頭再來');
    await expect(again.or(button(page, '查看指令'))).toBeVisible({ timeout: 20_000 });
    if (await again.isVisible()) break;
  }
  expect(n).toBeGreaterThan(2);
  await expect(root(page)).toContainText('違背：1 次');
});

test('指令呼叫器：動畫存成 GIF 與 WebP', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'prescript-pager');
  await radio(page, '動畫');
  await tab(page, '匯出');
  expect((await exportMotion(page, 'GIF')).subarray(0, 6).toString()).toBe('GIF89a');
  expect((await exportMotion(page, 'WebP')).subarray(8, 12).toString()).toBe('WEBP');
  expect(errors).toEqual([]);
});

/* ---------- 硬幣拼點 ---------- */
test('硬幣拼點：改數值勝率跟著變、換一次結果、指定誰贏', async ({ page }) => {
  const errors = await openTool(page, 'coin-clash');
  const line = page.getByTestId('clash-below');
  await expect(line).toContainText('73.5%');
  const base = page.getByRole('spinbutton', { name: '基礎威力' });
  await base.fill('1');
  await base.blur();
  await expect(line).not.toContainText('73.5%');
  await radio(page, '結果');
  await tab(page, '動畫');
  const again = page.getByTestId('clash-again');
  await changes(page, 'clash-canvas', async () => {
    await again.click();
    await again.click();
    await again.click();
  });
  await radio(page, '勝率表');
  await tab(page, '右邊');
  await changes(page, 'clash-canvas', () => box(page, '名字').fill('換個名字'));
  expect(errors).toEqual([]);
});

test('硬幣拼點：讀得到技能卡產生器存的技能', async ({ page }) => {
  await openTool(page, 'skill-card');
  /* 改過才會存檔 */
  const name = page.getByRole('textbox', { name: /名字|名稱/ }).first();
  await name.fill('測試的人');
  await name.blur();
  await page.waitForFunction(() => !!localStorage.getItem('trpg-toolkit:skill-card'));
  await openTool(page, 'coin-clash');
  const pick = page.getByTestId('clash-import');
  await pick.click();
  const option = page.getByRole('option').first();
  const label = (await option.innerText()).trim();
  await option.click();
  const [, power] = /（(\d+)[+-]\d+，\d+ 枚）/.exec(label) ?? [];
  await expect(page.getByRole('spinbutton', { name: '基礎威力' })).toHaveValue(power!);
});

test('硬幣拼點：動畫存成 GIF', async ({ page }) => {
  test.slow();
  const errors = await openTool(page, 'coin-clash');
  await tab(page, '匯出');
  expect((await exportMotion(page, 'GIF')).subarray(0, 6).toString()).toBe('GIF89a');
  expect(errors).toEqual([]);
});

/* ---------- 收容檔案 ---------- */
test('收容檔案：原始碼裡沒有答案；密碼一階一階解開，不照順序也可以', async ({ page }) => {
  await openTool(page, 'anomaly-file');
  await tab(page, '段落');
  const parts = page.getByRole('list', { name: '段落' }).getByRole('listitem');
  await parts.last().click();
  await page.getByTestId('file-text').fill('最後的祕密是牠怕鹽。');
  await page.getByTestId('file-text').blur();
  const html = await openPlayerHtml(page, 'file-html');
  for (const s of ['牠怕鹽', 'FERRY', '0717']) expect(html).not.toContain(s);
  await button(page, '打開檔案').click();
  const input = page.getByRole('textbox', { name: '授權碼' });
  const enter = async (code: string) => {
    await input.fill(code);
    await button(page, '輸入').click();
  };
  await expect(root(page)).toContainText('已解開 0／3 階');
  await enter('9999');
  await expect(root(page)).toContainText('授權碼不正確');
  await enter(' ｆerry ');
  await expect(root(page)).toContainText('已解開 1／3 階', { timeout: 10_000 });
  await enter('FERRY');
  await expect(root(page)).toContainText('已經解開了');
  await expect(root(page)).not.toContainText('牠怕鹽');
  await enter('0717');
  await expect(root(page)).toContainText('已解開 2／3 階', { timeout: 10_000 });
  await enter('回家');
  await expect(root(page)).toContainText('牠怕鹽', { timeout: 10_000 });
  await expect(input).toHaveCount(0);
});

test('收容檔案：給玩家的圖是塗黑的，主持人看得到；三種版面', async ({ page }) => {
  const errors = await openTool(page, 'anomaly-file');
  await radio(page, '一開始');
  await changes(page, 'file-canvas', () => radio(page, '主持人'));
  await tab(page, '樣子');
  await changes(page, 'file-canvas', () => radio(page, '終端機'));
  await changes(page, 'file-canvas', () => radio(page, '研究所表單'));
  expect(errors).toEqual([]);
});

/* ---------- 分岔路線圖 ---------- */
test('分岔路線圖：換一張、點圖上的格子改內容', async ({ page }) => {
  const errors = await openTool(page, 'branch-map');
  await radio(page, '主持人');
  await changes(page, 'branch-canvas', () => page.getByTestId('branch-next').click());
  await page.getByRole('group', { name: '選一格來改' }).getByRole('button').nth(3).click();
  await expect(page.getByRole('tab', { name: '帶團', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await changes(page, 'branch-canvas', () => box(page, '這一格的內容').fill('會說話的門'));
  await expect(page.getByRole('button', { name: /會說話的門/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('分岔路線圖：玩家照著路走到頭目，可以退一步', async ({ page }) => {
  await openTool(page, 'branch-map');
  await openPlayerHtml(page, 'branch-html');
  await button(page, '出發').click();
  const near = root(page).locator('button[data-state="near"]');
  await expect(near.first()).toBeEnabled();
  await near.first().click();
  await button(page, '退一步').click();
  await expect(button(page, '退一步')).toHaveCount(0);
  let steps = 0;
  while ((await near.count()) > 0 && steps < 30) {
    await near.first().click();
    steps++;
  }
  /* 中間 8 層＋頭目 */
  expect(steps).toBe(9);
  await expect(root(page)).toContainText('這裡就是終點');
});
/* ---------- LimbusTRPG 角色卡 ---------- */
test('LimbusTRPG 角色卡：改內容、複製成 CCFOLIA 棋子、角色圖', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await openTool(page, 'limbus-sheet');
  await changes(page, 'sheet-canvas', () => box(page, 'PC 名字').fill('測試的人'));
  await tab(page, '戰術');
  await page.getByTestId('sheet-effect').fill('威力 7＋3d4');
  await page.getByTestId('sheet-effect').blur();
  await page.getByTestId('sheet-copy').click();
  await expect(page.getByText(/已複製/).first()).toBeVisible();
  const piece = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(piece.kind).toBe('character');
  expect(piece.data.name).toBe('測試的人');
  expect(piece.data.status.map((s: { label: string }) => s.label)).toEqual(['HP', 'SAN']);
  expect(piece.data.commands).toContain('7+3d4 【');
  await changes(page, 'sheet-canvas', () => radio(page, '背面'));
  await tab(page, 'E.G.O 與物品');
  await changes(page, 'sheet-canvas', () => box(page, '物品').fill('換成別的'));
  expect(errors).toEqual([]);
});

for (const [id, view] of [
  ['prescript-pager', '這一則'],
  ['coin-clash', '勝率表'],
  ['anomaly-file', '1 階'],
  ['branch-map', '主持人'],
  ['limbus-sheet', '正面'],
] as const)
  test.describe(id, () => visualTests(id, (page) => radio(page, view)));
