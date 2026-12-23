/** 像素招式：換招、換範例、改內容、匯出動畫；玩家的 HTML 真的按一次；視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { FORMS, MOVE_IDS } from '../../src/tools/pixel-moves/rules';
import {
  bytesOf,
  canvasPrint,
  download,
  openPlayerHtml,
  openTool,
  visualTests,
} from './docToolHelpers';

const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true });
/** 停下來，再把播放列拉到 k（0～1） */
async function stopAt(page: Page, k: number) {
  const stop = button(page, '暫停');
  if (await stop.isVisible()) await stop.click();
  const bar = page.getByRole('slider', { name: '時間軸' });
  const area = (await bar.boundingBox())!;
  await page.mouse.click(area.x + area.width * k, area.y + area.height / 2);
}
async function changes(page: Page, act: () => Promise<unknown>) {
  const before = await canvasPrint(page, 'moves-motion');
  await act();
  await expect.poll(async () => (await canvasPrint(page, 'moves-motion')) !== before).toBe(true);
}
const said = (page: Page) => page.locator('.pm-said');

test('每一招換過去都畫得出來', async ({ page }) => {
  const errors = await openTool(page, 'pixel-moves');
  await stopAt(page, 0.4);
  for (const id of MOVE_IDS.slice(1)) {
    await changes(page, () => radio(page, FORMS[id].label).click());
    await expect(page.getByTestId('moves-below')).toHaveText(FORMS[id].about);
  }
  expect(errors).toEqual([]);
});

test('範例、清單、訊息、顏色都會改到畫面；換招再換回來還在；復原', async ({ page }) => {
  const errors = await openTool(page, 'pixel-moves');
  await stopAt(page, 0.4);
  await tab(page, '內容');
  await changes(page, () => button(page, '討伐目標').click());
  await expect(page.getByTestId('moves-item-2')).toHaveValue('巫妖');
  await button(page, '加一項').click();
  await expect(page.getByTestId('moves-item-3')).toBeFocused();
  await changes(page, () => page.getByTestId('moves-item-3').fill('幽靈船長'));
  await expect(button(page, '加一項')).toHaveCount(0);
  await button(page, '拿掉第 1 項').click();
  await expect(page.getByTestId('moves-item-0')).toHaveValue('骷髏弓手');
  await expect(page.getByTestId('moves-pick')).toContainText('巫妖');
  await changes(page, () => page.getByTestId('moves-say-0').fill('就決定是{項}了！'));
  await tab(page, '外觀');
  await changes(page, () => radio(page, '深色').click());
  await changes(page, () =>
    page.getByRole('radiogroup', { name: '背景', exact: true }).getByText('透明').click(),
  );
  await tab(page, '招式');
  await radio(page, '打雷').click();
  await radio(page, '破壞光束').click();
  await tab(page, '內容');
  await expect(page.getByTestId('moves-say-0')).toHaveValue('就決定是{項}了！');
  await button(page, '銷毀證物').click();
  await expect(page.getByTestId('moves-item-0')).toHaveValue('沾血的收據');
  await page.getByRole('button', { name: /^復原/ }).click();
  await expect(page.getByTestId('moves-item-0')).toHaveValue('骷髏弓手');
  expect(errors).toEqual([]);
});

for (const [format, head] of [
  ['GIF', 'GIF89a'],
  ['WebP', 'RIFF'],
  ['APNG', '\x89PNG'],
] as const)
  test(`存成 ${format}`, async ({ page }) => {
    test.slow();
    const errors = await openTool(page, 'pixel-moves');
    await tab(page, '匯出');
    await radio(page, format).click();
    await page.getByRole('button', { name: `匯出 ${format}`, exact: true }).click();
    const link = page.getByTestId('export-result').getByRole('link', { name: '下載' });
    await expect(link).toBeVisible({ timeout: 90_000 });
    const got = await download(page, () => link.click());
    expect(got.suggestedFilename()).toMatch(/^破壞光束\./);
    const bytes = await bytesOf(got);
    expect(bytes.subarray(0, head.length).toString('latin1')).toBe(head);
    if (format === 'GIF') {
      expect(bytes.readUInt16LE(6)).toBe(960);
      expect(bytes.readUInt16LE(8)).toBe(528);
    }
    expect(bytes.length).toBeLessThan(3_000_000);
    expect(errors).toEqual([]);
  });

test('試玩：在頁面上按一次', async ({ page }) => {
  const errors = await openTool(page, 'pixel-moves');
  await radio(page, '試玩').click();
  const play = page.getByTestId('moves-play');
  await play.getByRole('radio', { name: '借書證' }).click();
  await play.getByRole('button', { name: '破壞光束' }).click();
  await expect(said(page)).toHaveText('借書證化成了灰。', { timeout: 15_000 });
  await expect(play.getByRole('radio')).toHaveCount(3);
  await play.getByRole('button', { name: '再來一次' }).click();
  await expect(play.getByRole('radio')).toHaveCount(4);
  expect(errors).toEqual([]);
});

/** 換到一招，下載玩家的 HTML 並打開 */
async function player(page: Page, move: string) {
  const errors = await openTool(page, 'pixel-moves');
  await radio(page, move).click();
  const html = await openPlayerHtml(page, 'moves-html');
  expect(html.length).toBeLessThan(120_000);
  return errors;
}
test('玩家的 HTML：結界要打對字才會打開', async ({ page }) => {
  const errors = await player(page, '結界');
  await box(page, '咒語').fill('我是店長');
  await box(page, '咒語').press('Enter');
  await expect(said(page)).toHaveText('「我是店長」被彈開了。', { timeout: 15_000 });
  await box(page, '咒語').fill('芝麻開門');
  await button(page, '念出來').click();
  await expect(said(page)).toHaveText('門緩緩打開了。', { timeout: 15_000 });
  await expect(box(page, '咒語')).toHaveCount(0);
  expect(errors).toEqual([]);
});
test('玩家的 HTML：幽靈按鈕只用鍵盤', async ({ page }) => {
  const errors = await player(page, '幽靈按鈕');
  const last = page.getByRole('checkbox', { name: '七個人到齊' });
  await button(page, '開始儀式').press('Enter');
  await expect(said(page)).toHaveText('還少一個人……', { timeout: 15_000 });
  await last.press('Space');
  await expect(last).toBeChecked();
  await expect(said(page)).toHaveText('人到齊了。', { timeout: 15_000 });
  await button(page, '開始儀式').press('Enter');
  await expect(said(page)).toHaveText('儀式開始了。');
  expect(errors).toEqual([]);
});
test('玩家的 HTML：日光束太早放開會退回去，按夠久才放出去', async ({ page }) => {
  const errors = await player(page, '日光束');
  const go = button(page, '淨化');
  const state = page.locator('[data-state]');
  await go.focus();
  await page.keyboard.down('Space');
  await page.waitForTimeout(400);
  await page.keyboard.up('Space');
  await expect(state).toHaveAttribute('data-state', 'rest', { timeout: 10_000 });
  await go.focus();
  await page.keyboard.down('Space');
  await expect(said(page)).toHaveText('淨化！', { timeout: 15_000 });
  await page.keyboard.up('Space');
  await expect(said(page)).toHaveText('枯掉的庭院開出了花。', { timeout: 15_000 });
  expect(errors).toEqual([]);
});
test('玩家的 HTML：衝浪拉到哪裡就到哪裡', async ({ page }) => {
  const errors = await player(page, '衝浪');
  await page.getByRole('slider', { name: '水位' }).fill('95');
  await expect(said(page)).toHaveText('水位升到 95%！', { timeout: 15_000 });
  await page.getByRole('slider', { name: '水位' }).fill('5');
  await expect(said(page)).toHaveText('水位退到 5%。', { timeout: 15_000 });
  expect(errors).toEqual([]);
});

test.describe('畫面', () => {
  visualTests('pixel-moves', (page) => stopAt(page, 0.45));
});
