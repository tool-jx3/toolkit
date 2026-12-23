/** Roll20 角色卡匯入：讀入、改、三種貼法、提醒、存檔、視覺回歸 */
import { expect, type Page, test } from '@playwright/test';
import { nextStep, openTool, visualTests } from './docToolHelpers';

test.use({ actionTimeout: 15_000, permissions: ['clipboard-read', 'clipboard-write'] });
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const rows = (page: Page) => page.getByTestId('r20-out').locator('li');
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true }).click();
const pick = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).click();
const chooseSheet = async (page: Page, name: string) => {
  await page.getByRole('combobox', { name: 'Roll20 的角色卡' }).click();
  await page.getByRole('option', { name, exact: true }).click();
};
const TABLE = '姓名\t職業\tSTR\t偵查\t亂寫的\n小夜\t記者\t45\t60\t嗯\n老貓\t\t70\t\t';

test('貼試算表，改一個，貼進繁中角色卡', async ({ page }) => {
  const errors = await openTool(page, 'roll20-import');
  await page.getByTestId('r20-paste').fill(TABLE);
  await page.getByTestId('r20-add').click();
  await expect(rows(page)).toHaveCount(2);
  await expect(page.getByTestId('r20-ignored')).toContainText('亂寫的');
  await rows(page).first().getByRole('button', { name: '小夜', exact: true }).click();
  await expect(page.getByTestId('r20-f-str')).toHaveValue('45');
  await page.getByTestId('r20-f-luck').fill('55');
  await page.getByTestId('r20-skills').fill('偵查 65\n攝影 50\n很會游泳');
  await expect(rows(page).first()).toContainText('技能看不懂');
  await page.getByRole('button', { name: '複製「小夜」' }).click();
  const [got] = JSON.parse(await clipboard(page));
  expect(got).toMatchObject({
    name: '小夜',
    str: '45',
    luck: '55',
    spot_hidden: '65',
    otherskill1_name: '攝影',
    listen: '20',
  });
  await page.getByTestId('r20-written').click();
  await expect(page.getByRole('row', { name: /偵查.*65.*spot_hidden/ })).toBeVisible();
  await page.reload();
  await expect(rows(page)).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('英文角色卡：整批複製、指令碼、ChatSetAttr、復原', async ({ page }) => {
  const errors = await openTool(page, 'roll20-import');
  await page.getByTestId('r20-samples').click();
  await expect(rows(page)).toHaveCount(3);
  await expect(page.getByRole('radio', { name: '貼進角色卡' })).toBeVisible();
  await chooseSheet(page, 'CoC 7 版（英文）');
  await expect(page.getByRole('radio', { name: '貼進角色卡' })).toHaveCount(0);
  await page.getByTestId('r20-script').click();
  await expect.poll(() => clipboard(page)).toContain("on('chat:message'");
  await page.getByTestId('r20-copy-all').click();
  await expect.poll(() => clipboard(page)).toMatch(/^(!coc-import [\w-]+\n?){3}$/);
  await pick(page, 'ChatSetAttr');
  await page.getByRole('button', { name: '複製「羅巡佐」' }).click();
  await expect
    .poll(() => clipboard(page))
    .toMatch(/^!setattr --name 羅巡佐 .*--hgun_weapon1_name\|/);
  await nextStep(page);
  await pick(page, '選取的棋子');
  await page.getByRole('button', { name: '複製「羅巡佐」' }).click();
  await expect.poll(() => clipboard(page)).toMatch(/^!setattr --sel /);
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('radio', { name: '同名的', exact: true })).toBeChecked();
  expect(errors).toEqual([]);
});

test('CoC NPC 產生器的 NPC、6 版換 7 版、空白表格、武器', async ({ page }) => {
  await page.goto('tools/coc-npc/');
  await page
    .getByLabel('NPC 名稱')
    .or(page.getByPlaceholder('NPC 名稱'))
    .first()
    .fill('隔壁的 NPC');
  await page.waitForTimeout(600);
  const errors = await openTool(page, 'roll20-import');
  await page.getByTestId('r20-npcs').click();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('隔壁的 NPC');
  await page.getByTestId('r20-paste').fill('姓名,STR,CON,SIZ,POW\n老派,12,11,13,14');
  await page.getByTestId('r20-replace').click();
  await expect(rows(page)).toHaveCount(1);
  await page.getByTestId('r20-seventh').click();
  await expect(page.getByTestId('r20-seventh')).toHaveCount(0);
  await tab(page, '角色');
  await expect(page.getByTestId('r20-f-str')).toHaveValue('60');
  await page.getByRole('button', { name: '加一把武器' }).click();
  await page.getByTestId('r20-w-damage').fill('1D8+DB');
  await page.getByRole('button', { name: '複製「老派」' }).click();
  await expect
    .poll(async () => JSON.parse(await clipboard(page))[0])
    .toMatchObject({ hp: '12', weapon1_damage: '1D8', weapon1_db: '+@{damage_bonus}' });
  await page.getByTestId('r20-copy-table').click();
  await expect.poll(() => clipboard(page)).toMatch(/^姓名\tSTR 力量/);
  await tab(page, '讀入');
  await page.getByTestId('r20-template').click();
  await expect.poll(() => clipboard(page)).toContain('武器1 名稱');
  expect(errors).toEqual([]);
});

test.describe('roll20-import 的畫面', () => {
  visualTests('roll20-import', async (page) => {
    await page.getByTestId('r20-samples').click();
    await expect(rows(page)).toHaveCount(3);
    await chooseSheet(page, 'CoC 7 版（英文）');
    await tab(page, '角色');
    await expect(page.getByText(/已加入/)).toHaveCount(0, { timeout: 15_000 });
  });
});
