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

test('從首頁打開、切換一次：按一次上一頁就回到剛才的部分', async ({ page }) => {
  const errors = await openTool(page, 'grid-maker');
  await goPart(page, '距離量尺');
  await page.goBack();
  await expect(part(page, '網格')).toHaveAttribute('aria-current', 'page');
  await page.goForward();
  await expect(part(page, '距離量尺')).toHaveAttribute('aria-current', 'page');
  /* 上次看的是別的部分時，沒有寫部分的網址打開的是它，上一頁也回到它 */
  await page.goto('/tools/grid-maker/');
  await expect(part(page, '距離量尺')).toHaveAttribute('aria-current', 'page');
  await goPart(page, '範圍與狀態標記');
  await page.goBack();
  await expect(part(page, '距離量尺')).toHaveAttribute('aria-current', 'page');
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

test('立繪只放一次：裁好的圖接著命名，差分名留著', async ({ page }) => {
  const errors = await openTool(page, 'ccfolia-cropper');
  const [a, b] = await page.evaluate(() =>
    ['#28c850', '#c85028'].map((color) => {
      const c = document.createElement('canvas');
      c.width = 200;
      c.height = 400;
      const x = c.getContext('2d')!;
      x.fillStyle = color;
      x.fillRect(60, 40, 80, 340);
      return c.toDataURL().split(',')[1]!;
    }),
  );
  await page
    .locator('main input[type=file]')
    .first()
    .setInputFiles([
      { name: '小夜_笑顏.png', mimeType: 'image/png', buffer: Buffer.from(a!, 'base64') },
      { name: '小夜_生氣.png', mimeType: 'image/png', buffer: Buffer.from(b!, 'base64') },
    ]);
  const names = page.getByRole('list', { name: '差分清單' }).getByRole('listitem');
  /* 直接切過去：原圖跟著走 */
  await goPart(page, '命名與打包');
  await expect(names).toHaveCount(2);
  const variant = page.getByLabel('第 2 張的差分名', { exact: true });
  await variant.fill('發怒');
  await variant.blur();
  await goPart(page, '裁切');
  const all = page.getByRole('button', { name: '全部接著命名與打包', exact: true });
  await expect(all).toBeEnabled({ timeout: 20_000 });
  await all.click();
  await expect(part(page, '命名與打包')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('status-text').filter({ visible: true })).toHaveText(
    /換成處理好的 2 張圖/,
  );
  await expect(names).toHaveCount(2);
  await expect(variant).toHaveValue('發怒');
  await goPart(page, '裁切');
  await expect(all).toBeEnabled();
  await goPart(page, '統一尺寸');
  await expect(page.getByRole('list', { name: '已載入的立繪' }).getByRole('listitem')).toHaveCount(
    2,
  );
  expect(errors).toEqual([]);
});

test('抉擇事件接著寫成遊戲書：可以復原', async ({ page }) => {
  const errors = await openTool(page, 'event-choice');
  await page.getByRole('tab', { name: '事件', exact: true }).click();
  await fill(page, '標題', '井邊的約定');
  const grow = page.getByRole('button', { name: '接著寫成遊戲書' });
  await grow.click();
  await expect(part(page, '遊戲書')).toHaveAttribute('aria-current', 'page');
  await page.getByRole('tab', { name: '這本書', exact: true }).click();
  await expect(page.getByTestId('gamebook-title')).toHaveValue('井邊的約定');
  await goPart(page, '抉擇事件');
  await grow.click();
  /* 遊戲書已經有內容：先問 */
  await page.getByRole('alertdialog').getByRole('button', { name: '取消' }).click();
  await expect(part(page, '抉擇事件')).toHaveAttribute('aria-current', 'page');
  await goPart(page, '遊戲書');
  await page.getByRole('button', { name: /^復原/ }).first().click();
  await expect(page.getByTestId('gamebook-title')).toHaveValue('末班車之後');
  expect(errors).toEqual([]);
});

test('資訊卡片放進主持台：切換之後編輯器還能寫', async ({ page }) => {
  const errors = await openTool(page, 'scenario-cards');
  const source = page.getByRole('textbox', { name: '劇本內文', exact: true });
  await source.fill('霧港的燈塔\n霧很濃，燈還亮著。');
  await source.selectText();
  await page.getByRole('button', { name: '用選取的內容建立卡片' }).click();
  await page.getByRole('button', { name: '放進劇本主持台' }).click();
  const dialog = page.getByRole('dialog', { name: '放進劇本主持台' });
  await expect(dialog.getByRole('radio', { name: '另開一份' })).toBeChecked();
  await dialog.getByRole('button', { name: '放進去' }).click();
  await expect(part(page, '主持台')).toHaveAttribute('aria-current', 'page');
  const pages = page.getByRole('navigation', { name: '頁面' });
  await expect(pages.getByText('資訊卡片', { exact: true })).toBeVisible();
  await pages.getByText('資訊卡片', { exact: true }).click();
  const editor = page.locator('.ProseMirror');
  await expect(editor).toContainText('霧很濃，燈還亮著。');
  await goPart(page, '資訊卡片');
  await expect(source).toHaveValue(/霧港的燈塔/);
  await goPart(page, '主持台');
  await editor.locator('p').last().click();
  await page.keyboard.type('接著寫');
  await expect(editor).toContainText('接著寫');
  await page.waitForTimeout(900);
  await page.reload();
  await expect(page.locator('.ProseMirror')).toContainText('接著寫');
  expect(errors).toEqual([]);
});

test('場景轉換與輕量小圖：顏色、方向、時長共用', async ({ page }) => {
  const errors = await openTool(page, 'apng-wipe');
  const hex = page.getByLabel('色碼', { exact: true });
  await radio(page, '方向擦除');
  await hex.fill('#7a1f2b');
  await hex.blur();
  await radio(page, '揭開');
  await goPart(page, '場景轉換');
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('trpg-toolkit:scene-transition') ?? '{}').state?.data,
      ),
    )
    .toMatchObject({ color: '#7a1f2b', mode: 'reveal' });
  await goPart(page, '輕量小圖');
  await expect(hex).toHaveValue('#7a1f2b');
  expect(errors).toEqual([]);
});

test('變身與必殺技：角色設一次，自己的立繪也跟著走', async ({ page }) => {
  const errors = await openTool(page, 'henshin');
  await box(page, '髮色').first().fill('#4060c0');
  await box(page, '髮色').first().blur();
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 80;
    c.height = 160;
    c.getContext('2d')!.fillRect(20, 10, 40, 140);
    return c.toDataURL().split(',')[1]!;
  });
  await page
    .locator('main input[type=file]')
    .first()
    .setInputFiles({
      name: '小夜.png',
      mimeType: 'image/png',
      buffer: Buffer.from(png, 'base64'),
    });
  const hair = page.getByText('髮型', { exact: true }).filter({ visible: true });
  await expect(hair).toHaveCount(0);
  await goPart(page, '必殺技');
  await page.getByRole('tab', { name: '角色', exact: true }).click();
  await expect(page.getByRole('radio', { name: '自己的立繪', exact: true })).toBeChecked();
  await radio(page, '內建小人');
  await expect(box(page, '髮色').first()).toHaveValue('#4060c0');
  await goPart(page, '變身');
  /* 必殺技改用內建小人，變身這邊的立繪不會不見 */
  await expect(hair).toHaveCount(0);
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
