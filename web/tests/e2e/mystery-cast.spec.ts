/**
 * 謀殺之謎配役（建置產物 tools/mystery-cast/）的端對端測試：
 * - 開頁沒有錯誤、頁尾的靈感來源、空的時候的提示；範例的總名次最小（唯一的配法）、摘要、希望一覽；
 * - 角色：新增、介紹、性別、必選、貼上清單、上下移與 Alt＋↑／↓、刪除（有人排時確認）、復原；
 * - 排希望：按鈕（下移、移出、排進希望、不想要）、焦點跟著走、Alt＋↑／↓、拖曳把手（整次拖曳一步復原）；鎖定與結果表的鎖頭；
 * - 配不出來時的說明（每個角色都要有人演、角色比玩家多、必選）；
 * - 公平隨機（順序、第一個挑的拿到第 1 希望）、種子與重抽、重新整理後一樣；
 * - 收集希望：填寫連結 → 填寫頁（沒有 GM 備註與必選）→ 回覆碼（複製、草稿）→ 貼回 GM（新加、更新、沒有變動、別份配役）；
 *   讀不出來的連結、「我是 GM」；
 * - 輸出：純文字、Discord、不附第幾希望、圖片（PNG 的尺寸）、專案檔（存、重設、開啟）；
 * - 390／360／320 寬沒有橫向捲動；1280／390 視覺基準。
 */
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { getTool, outputDir } from '../../src/registry';

const PAGE = `/${outputDir(getTool('mystery-cast') ?? { id: 'mystery-cast', status: 'next' })}/`;
const KEY = 'trpg-toolkit:mystery-cast';

async function open(page: Page, url = PAGE) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(url);
  await expect(page.getByRole('heading', { level: 1, name: '謀殺之謎配役' })).toBeVisible();
  return errors;
}

const btn = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const tab = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });

async function example(page: Page, seed = 'demo') {
  await btn(page, '載入範例').click();
  await page.getByRole('textbox', { name: '種子', exact: true }).fill(seed);
  await page.getByRole('textbox', { name: '種子', exact: true }).blur();
  await expect(page.getByTestId('cast-table')).toBeVisible();
}

/** 結果表：玩家 → 角色 */
async function castMap(page: Page): Promise<Record<string, string>> {
  return page
    .getByTestId('cast-table')
    .locator('tbody tr')
    .evaluateAll((trs) =>
      Object.fromEntries(
        trs.map((tr) => [
          tr.querySelector('[data-testid="cast-player"]')?.textContent ?? '',
          tr.querySelector('[data-testid="cast-role"]')?.textContent ?? '',
        ]),
      ),
    );
}

const rankedList = (page: Page, who: string) =>
  page.getByRole('list', { name: `${who}的希望順位`, exact: true });
const ranked = (page: Page, who: string) =>
  rankedList(page, who)
    .locator('[data-rank-row]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-rank-row')));
const roleNames = (page: Page) =>
  page
    .getByRole('list', { name: '角色清單' })
    .locator('[data-role-row]')
    .evaluateAll((els) => els.map((e) => (e.querySelector('input') as HTMLInputElement).value));

async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(sw, '不應出現橫向捲動').toBeLessThanOrEqual(cw);
}

const EXAMPLE_OPTIMAL = {
  小林: '家庭醫生',
  阿哲: '管家',
  小雨: '女主人',
  米米: '年輕記者',
  大熊: '新來的園丁',
};

test('開頁：沒有錯誤、靈感來源、空的時候的提示；範例的總名次最小、摘要、希望一覽', async ({
  page,
}) => {
  const errors = await open(page);
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'azumay-ybk/Madamisu_haiyaku' })).toHaveAttribute(
    'href',
    'https://github.com/azumay-ybk/Madamisu_haiyaku',
  );
  await expect(page.getByText('先到「角色」加角色。', { exact: true })).toBeVisible();
  await example(page);
  expect(await castMap(page)).toEqual(EXAMPLE_OPTIMAL);
  const summary = page.getByTestId('cast-summary').getByRole('listitem');
  await expect(summary).toHaveText(['第 1 希望 4／5 人', '平均名次 1.2', '第 2 希望 1 人']);
  await expect(page.getByTestId('alternative')).toHaveText('這是唯一總名次最小的配法。');
  await expect(page.getByTestId('pref-matrix').locator('td[data-hit]')).toHaveCount(5);
  await expect(page.locator('[data-cast-row][data-status="ng"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('角色：新增、介紹、性別、必選、貼上清單、上下移、Alt＋↑／↓、刪除的確認、復原', async ({
  page,
}) => {
  const errors = await open(page);
  await btn(page, '新增角色').click();
  await expect(page.getByRole('textbox', { name: '角色名字（第 1 個）' })).toBeFocused();
  await page.keyboard.type('甲');
  await page.getByRole('textbox', { name: '一句介紹（甲）' }).fill('第一個角色');
  await page.getByRole('combobox', { name: '性別（甲）' }).click();
  await page.getByRole('option', { name: '性別：女性' }).click();
  await page.getByRole('checkbox', { name: /^必選/ }).click();
  await expect(page.getByRole('checkbox', { name: /^必選/ })).toHaveAttribute(
    'aria-checked',
    'true',
  );

  await btn(page, '貼上清單').click();
  const dialog = page.getByRole('dialog', { name: '貼上角色清單' });
  await dialog.getByRole('textbox', { name: '清單' }).fill('乙｜介紹乙\n\n丙：介紹丙');
  await dialog.getByRole('button', { name: '加入 2 個' }).click();
  expect(await roleNames(page)).toEqual(['甲', '乙', '丙']);
  await expect(page.getByRole('textbox', { name: '一句介紹（丙）' })).toHaveValue('介紹丙');

  await btn(page, '下移「甲」').click();
  expect(await roleNames(page)).toEqual(['乙', '甲', '丙']);
  await page.getByRole('list', { name: '角色清單' }).locator(':scope > li').nth(2).focus();
  await page.keyboard.press('Alt+ArrowUp');
  await expect.poll(() => roleNames(page)).toEqual(['乙', '丙', '甲']);
  await btn(page, /^復原/).click();
  await expect.poll(() => roleNames(page)).toEqual(['乙', '甲', '丙']);

  /* 有玩家排了「甲」：刪除前確認，確認後從希望裡拿掉 */
  await tab(page, '玩家').click();
  await btn(page, '新增玩家').click();
  await page.keyboard.type('阿明');
  await btn(page, '把「甲」排進第 1 希望').click();
  await expect(page.getByTestId('pref-summary')).toHaveText('希望：1 甲');
  await tab(page, '角色').click();
  await btn(page, '刪除「甲」').click();
  const confirm = page.getByRole('alertdialog');
  await expect(confirm).toContainText('有 1 位玩家排了或鎖定這個角色');
  await confirm.getByRole('button', { name: '刪除' }).click();
  expect(await roleNames(page)).toEqual(['乙', '丙']);
  await tab(page, '玩家').click();
  await expect(page.getByText('還沒排希望（每個角色都一樣）')).toBeVisible();
  /* 沒人排的角色直接刪 */
  await tab(page, '角色').click();
  await btn(page, '刪除「丙」').click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  expect(await roleNames(page)).toEqual(['乙']);
  expect(errors).toEqual([]);
});

test('排希望：按鈕、焦點、Alt＋↑／↓、拖曳（一步復原）；不想要；鎖定與結果表的鎖頭', async ({
  page,
}) => {
  const errors = await open(page);
  await example(page);
  await tab(page, '玩家').click();
  await btn(page, '編輯希望').first().click();
  expect(await ranked(page, '小林')).toEqual(['reporter', 'doctor', 'butler']);

  await btn(page, '下移「年輕記者」').click();
  expect(await ranked(page, '小林')).toEqual(['doctor', 'reporter', 'butler']);
  await btn(page, '把「管家」移出希望').click();
  expect(await ranked(page, '小林')).toEqual(['doctor', 'reporter']);
  await btn(page, '把「新來的園丁」排進第 3 希望').click();
  expect(await ranked(page, '小林')).toEqual(['doctor', 'reporter', 'gardener']);
  /* 按鈕所在的列移走了：焦點交給同一區剩下的按鈕 */
  await expect(btn(page, '把「管家」排進第 4 希望')).toBeFocused();

  await rankedList(page, '小林').locator(':scope > li').nth(2).focus();
  await page.keyboard.press('Alt+ArrowUp');
  await expect.poll(() => ranked(page, '小林')).toEqual(['doctor', 'gardener', 'reporter']);

  /* 拖曳把手：家庭醫生拖到最後（清單捲到畫面中間，不要在固定的頁首底下） */
  await rankedList(page, '小林').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const handle = rankedList(page, '小林').getByRole('button', { name: '拖曳排序：家庭醫生' });
  const last = rankedList(page, '小林').locator(':scope > li').nth(2);
  const h = (await handle.boundingBox()) as { x: number; y: number; width: number; height: number };
  const l = (await last.boundingBox()) as { x: number; y: number; width: number; height: number };
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await page.mouse.down();
  await page.mouse.move(h.x + h.width / 2, l.y + l.height - 4, { steps: 20 });
  await page.mouse.up();
  await expect.poll(() => ranked(page, '小林')).toEqual(['gardener', 'reporter', 'doctor']);
  await btn(page, /^復原/).click();
  await expect.poll(() => ranked(page, '小林')).toEqual(['doctor', 'gardener', 'reporter']);

  await btn(page, '「管家」不想要').click();
  const ngSection = page.getByRole('region', { name: '不想要' }).first();
  await expect(page.locator('[data-ng]')).toHaveCount(2);
  await expect(ngSection).toContainText('管家');
  await expect(page.getByTestId('pref-summary').first()).toHaveText(
    '希望：1 家庭醫生、2 新來的園丁、3 年輕記者不想要：女主人、管家',
  );

  /* 鎖定：小林一定演管家（自己標了不想要：提醒） */
  await page.getByRole('combobox', { name: '鎖定（小林）' }).click();
  await page.getByRole('option', { name: '管家', exact: true }).click();
  expect((await castMap(page)).小林).toBe('管家');
  await expect(page.getByTestId('lock-notes')).toHaveText(
    '「小林」鎖定在自己標了不想要的「管家」。',
  );
  await expect(page.locator('[data-cast-row][data-status="ng"]')).toHaveCount(1);
  /* 結果表的鎖頭：解除，再把阿哲現在的角色鎖起來 */
  await btn(page, '解除鎖定「小林」演「管家」').click();
  await expect(page.getByTestId('lock-notes')).toHaveCount(0);
  const map = await castMap(page);
  await btn(page, `鎖定「阿哲」演「${map.阿哲}」`).click();
  await expect(page.getByRole('combobox', { name: '鎖定（阿哲）' })).toHaveText(map.阿哲);
  /* 別人的鎖定選單上標出「已鎖定給」，選了就換人 */
  await page.getByRole('combobox', { name: '鎖定（小林）' }).click();
  await page.getByRole('option', { name: `${map.阿哲}（已鎖定給 阿哲）` }).click();
  await expect(page.getByRole('combobox', { name: '鎖定（阿哲）' })).toHaveText('不鎖定');
  expect(errors).toEqual([]);
});

test('配不出來時說明卡在哪裡：每個角色都要有人演、角色多時可以不演、必選', async ({ page }) => {
  const errors = await open(page);
  await btn(page, '貼上清單').click();
  await page.getByRole('dialog').getByRole('textbox').fill('A\nB');
  await btn(page, '加入 2 個').click();
  await tab(page, '玩家').click();
  await btn(page, '貼上名單').click();
  await page.getByRole('dialog').getByRole('textbox').fill('X、Y');
  await btn(page, '加入 2 個').click();
  for (const who of ['X', 'Y']) {
    const row = page
      .locator('[data-player-row]')
      .filter({ has: page.locator(`input[value="${who}"]`) });
    await row.getByRole('button', { name: '編輯希望' }).click();
    await row.getByRole('button', { name: '「B」不想要' }).click();
  }
  const issues = page.getByTestId('cast-issues');
  await expect(issues).toContainText('照規則配不出來，下面是最接近的結果：用了 1 個「不想要」');
  await expect(issues).toContainText(
    '「B」：每一位玩家都標了不想要。玩家夠多時每個角色都要有人演。',
  );
  await expect(page.locator('[data-cast-row][data-status="ng"]')).toHaveCount(1);

  /* 角色比玩家多：B 可以沒人演 */
  await tab(page, '角色').click();
  await btn(page, '新增角色').click();
  await page.keyboard.type('C');
  await expect(issues).toHaveCount(0);
  await expect(page.getByTestId('unplayed')).toHaveText('沒人演：B');
  /* B 必選：又配不出來 */
  await page.getByRole('checkbox', { name: /^必選\s*（B）$/ }).click();
  await expect(issues).toContainText('「B」：每一位玩家都標了不想要。');
  await expect(issues).not.toContainText('玩家夠多時');
  await expect(page.getByTestId('unplayed')).toHaveText(/^沒人演：(A|C)$/);
  expect(errors).toEqual([]);
});

test('公平隨機：順序、第一個挑的拿到第 1 希望；種子、重抽、重新整理後一樣', async ({ page }) => {
  const errors = await open(page);
  await example(page, 'fair');
  await page.getByRole('radio', { name: '公平隨機' }).click();
  await expect(
    page.getByTestId('cast-table').getByRole('columnheader', { name: '順序' }),
  ).toBeVisible();
  const order = (await page.getByTestId('pick-order').textContent()) ?? '';
  const names = order.replace('挑選順序：', '').split(' → ');
  expect(names.sort()).toEqual(['大熊', '小林', '小雨', '米米', '阿哲']);
  const first = order.replace('挑選順序：', '').split(' → ')[0];
  const firstRow = page.locator('[data-cast-row]').filter({ hasText: first });
  await expect(firstRow.locator('td').first()).toHaveText('1');
  await expect(firstRow).toContainText('第 1 希望');
  const before = await castMap(page);

  await page.reload();
  await expect(page.getByRole('textbox', { name: '種子', exact: true })).toHaveValue('fair');
  expect(await castMap(page)).toEqual(before);
  await expect(page.getByRole('radio', { name: '公平隨機' })).toHaveAttribute(
    'aria-checked',
    'true',
  );

  await btn(page, '重抽種子').click();
  await expect(page.getByRole('textbox', { name: '種子', exact: true })).not.toHaveValue('fair');
  await expect(page.getByRole('textbox', { name: '種子', exact: true })).toHaveValue(
    /^[a-z0-9]{6}$/,
  );
  await btn(page, /^復原/).click();
  await expect(page.getByRole('textbox', { name: '種子', exact: true })).toHaveValue('fair');
  expect(errors).toEqual([]);
});

test('收集希望：填寫連結 → 填寫頁 → 回覆碼 → 貼回 GM', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors = await open(page);
  await example(page);
  await tab(page, '收集希望').click();
  await btn(page, '產生填寫連結').click();
  const dialog = page.getByTestId('form-link-dialog');
  const url = await dialog.getByRole('textbox', { name: '填寫連結' }).inputValue();
  expect(new URL(url).pathname).toBe(PAGE);
  expect(new URL(url).hash).toMatch(/^#f=[A-Za-z0-9_-]+$/);
  expect(url.length).toBeLessThan(2000);
  await page.keyboard.press('Escape');

  /* 玩家：填寫頁（不是 GM 的編輯畫面；GM 備註、必選、其他玩家都不在） */
  const player = await context.newPage();
  const perrors = await open(player, url);
  const form = player.getByTestId('form-view');
  await expect(form.getByRole('heading', { level: 2, name: '霧雨山莊的晚餐會' })).toBeVisible();
  await expect(form).toContainText('請在週五晚上前回覆。');
  await expect(form).not.toContainText('犯人');
  await expect(form).not.toContainText('必選');
  await expect(form).not.toContainText('小林');
  await expect(player.getByRole('tab', { name: '角色' })).toHaveCount(0);
  await expect(form.getByText('先填你的名字，才會產生回覆碼。')).toBeVisible();
  await player.getByRole('textbox', { name: '你的名字' }).fill('小青');
  await btn(player, '把「年輕記者」排進第 1 希望').click();
  await btn(player, '把「管家」排進第 2 希望').click();
  await btn(player, '「新來的園丁」不想要').click();
  await player.getByRole('textbox', { name: '給 GM 的話（可以不填）' }).fill('都可以');
  const replyBox = player.getByRole('textbox', { name: '回覆', exact: true });
  const reply = await replyBox.inputValue();
  expect(reply.split('\n').slice(0, 6)).toEqual([
    '【配役希望】霧雨山莊的晚餐會',
    '名字：小青',
    '第 1 希望：年輕記者',
    '第 2 希望：管家',
    '不想要：新來的園丁',
    '給 GM 的話：都可以',
  ]);
  expect(reply.split('\n')[6]).toMatch(/^回覆碼：`MCR1-[A-Za-z0-9.-]+`$/);
  await btn(player, '複製回覆').click();
  await expect.poll(() => player.evaluate(() => navigator.clipboard.readText())).toBe(reply);
  /* 草稿：重新整理後接著填 */
  await player.reload();
  await expect(player.getByRole('textbox', { name: '你的名字' })).toHaveValue('小青');
  await expect(replyBox).toHaveValue(reply);

  /* GM：貼上 → 新加 */
  const paste = page.getByTestId('reply-paste');
  await paste.fill(`小青：\n${reply}\n謝謝！`);
  await btn(page, '加進玩家清單').click();
  await expect(page.getByTestId('merge-report')).toHaveText('新加 1 位：小青');
  await expect(paste).toHaveValue('');
  await tab(page, '玩家').click();
  const row = page
    .locator('[data-player-row]')
    .filter({ has: page.locator('input[value="小青"]') });
  await expect(row.getByText('已回覆')).toBeVisible();
  await expect(row.getByTestId('pref-summary')).toHaveText(
    '希望：1 年輕記者、2 管家不想要：新來的園丁',
  );
  await expect(row).toContainText('給 GM 的話：都可以');
  await expect(page.locator('[data-cast-row]')).toHaveCount(6);

  /* 玩家改了再傳：更新同一位；同樣的再貼一次：沒有變動 */
  await btn(player, '上移「管家」').click();
  const reply2 = await replyBox.inputValue();
  await tab(page, '收集希望').click();
  await paste.fill(reply2);
  await btn(page, '加進玩家清單').click();
  await expect(page.getByTestId('merge-report')).toHaveText('更新 1 位：小青');
  await paste.fill(reply2);
  await btn(page, '加進玩家清單').click();
  await expect(page.getByTestId('merge-report')).toHaveText('沒有變動：小青');
  await tab(page, '玩家').click();
  await expect(row.getByTestId('pref-summary')).toHaveText(
    '希望：1 管家、2 年輕記者不想要：新來的園丁',
  );
  await expect(page.locator('[data-player-row]')).toHaveCount(6);

  /* 重設之後是新的一份配役：舊連結的回覆不讀；沒有回覆碼時說明 */
  await btn(page, '專案').click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await tab(page, '收集希望').click();
  await paste.fill(reply2);
  await btn(page, '加進玩家清單').click();
  await expect(page.getByTestId('merge-report')).toHaveText(
    '1 個回覆碼不是這份配役的（別的劇本，或重設之前的填寫連結），沒有讀入。',
  );
  await paste.fill('沒有回覆碼的訊息');
  await btn(page, '加進玩家清單').click();
  await expect(page.getByTestId('merge-report')).toHaveText(
    '沒有找到回覆碼（「MCR1-」開頭的一串英數字）。',
  );

  /* 「我是 GM」：回到編輯畫面、網址的 # 清掉 */
  await btn(player, '我是 GM：回到配役').click();
  await expect(tab(player, '角色')).toBeVisible();
  expect(new URL(player.url()).hash).toBe('');
  expect(errors).toEqual([]);
  expect(perrors).toEqual([]);
});

test('讀不出來的填寫連結：通知、照一般開頁', async ({ page }) => {
  const errors = await open(page, `${PAGE}#f=broken`);
  await expect(page.getByText('填寫連結讀不出來', { exact: true }).first()).toBeVisible();
  await expect(tab(page, '角色')).toBeVisible();
  await expect.poll(() => new URL(page.url()).hash).toBe('');
  expect(errors).toEqual([]);
});

test('輸出：純文字、Discord、不附第幾希望、圖片（PNG）、專案檔', async ({ page }) => {
  const errors = await open(page);
  await example(page);
  const text = page.getByRole('textbox', { name: '文字', exact: true });
  await expect(text).toHaveValue(
    [
      '【配役結果】霧雨山莊的晚餐會',
      '小林 → 家庭醫生（第 2 希望）',
      '阿哲 → 管家（第 1 希望）',
      '小雨 → 女主人（第 1 希望）',
      '米米 → 年輕記者（第 1 希望）',
      '大熊 → 新來的園丁（第 1 希望）',
      '第 1 希望 4／5 人｜平均名次 1.2',
    ].join('\n'),
  );
  await page.getByRole('radio', { name: 'Discord' }).click();
  await expect(text).toHaveValue(
    /^\*\*【配役結果】霧雨山莊的晚餐會\*\*\n- 小林 → \*\*家庭醫生\*\*（第 2 希望）/,
  );
  await page.getByRole('checkbox', { name: '附上第幾希望與摘要' }).click();
  await expect(text).not.toHaveValue(/希望/);

  await page.getByRole('radio', { name: '圖片' }).click();
  const canvas = page.getByTestId('cast-image');
  await expect(canvas).toHaveAttribute('data-painted', /\d/);
  const [dl] = await Promise.all([page.waitForEvent('download'), btn(page, '下載 PNG').click()]);
  expect(dl.suggestedFilename()).toBe('霧雨山莊的晚餐會_配役.png');
  const png = readFileSync((await dl.path()) as string);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(png.readUInt32BE(16)).toBe(1440);
  expect(png.readUInt32BE(20)).toBe(Number(await canvas.getAttribute('data-height')) * 2);

  /* 專案檔：存、重設、開啟 */
  await btn(page, '專案').click();
  const [pf] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: '存成專案檔…' }).click(),
  ]);
  expect(pf.suggestedFilename()).toMatch(/^霧雨山莊的晚餐會_配役_\d{8}\.json$/);
  const projectPath = (await pf.path()) as string;
  const project = JSON.parse(readFileSync(projectPath, 'utf8'));
  expect(project).toMatchObject({
    format: 'trpg-toolkit-project',
    tool: 'mystery-cast',
    version: 1,
  });
  expect(project.data.roles).toHaveLength(5);
  expect(project.data.players).toHaveLength(5);
  await btn(page, '專案').click();
  await page.getByRole('menuitem', { name: '重設…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: '重設' }).click();
  await expect(page.getByText('先到「角色」加角色。', { exact: true })).toBeVisible();
  await btn(page, '專案').click();
  await page.getByRole('menuitem', { name: '開啟專案檔…' }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('alertdialog').getByRole('button', { name: '開啟' }).click(),
  ]);
  await chooser.setFiles(projectPath);
  await page.getByRole('radio', { name: '文字' }).click();
  await expect(page.getByRole('textbox', { name: '劇本名' })).toHaveValue('霧雨山莊的晚餐會');
  expect(await castMap(page)).toEqual(EXAMPLE_OPTIMAL);
  /* 自動儲存 */
  await page.waitForFunction((k) => (localStorage.getItem(k) ?? '').includes('霧雨山莊'), KEY);
  await page.reload();
  expect(await castMap(page)).toEqual(EXAMPLE_OPTIMAL);
  expect(errors).toEqual([]);
});

test.describe('窄畫面', () => {
  for (const width of [390, 360, 320]) {
    test(`${width} 寬：每個分頁與填寫頁都沒有橫向捲動`, async ({ page, context }) => {
      await page.setViewportSize({ width, height: 800 });
      const errors = await open(page);
      await example(page);
      await noHorizontalScroll(page);
      await tab(page, '玩家').click();
      await btn(page, '編輯希望').first().click();
      await noHorizontalScroll(page);
      await tab(page, '收集希望').click();
      await noHorizontalScroll(page);
      await page.getByRole('radio', { name: '圖片' }).click();
      await noHorizontalScroll(page);
      await btn(page, '產生填寫連結').click();
      const url = await page.getByTestId('form-link-dialog').getByRole('textbox').inputValue();
      const player = await context.newPage();
      await player.setViewportSize({ width, height: 800 });
      await open(player, url);
      await player.getByRole('textbox', { name: '你的名字' }).fill('名字很長很長的玩家');
      await btn(player, '把「新來的園丁」排進第 1 希望').click();
      await noHorizontalScroll(player);
      expect(errors).toEqual([]);
    });
  }

  test('視覺回歸：390 寬', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors = await open(page);
    await example(page);
    await tab(page, '玩家').click();
    await btn(page, '編輯希望').first().click();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page).toHaveScreenshot('mystery-cast-390.png', {
      fullPage: true,
      mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
    });
    expect(errors).toEqual([]);
  });
});

test('視覺回歸：1280 寬', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const errors = await open(page);
  await example(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page).toHaveScreenshot('mystery-cast-1280.png', {
    mask: [page.getByRole('status').filter({ hasText: '自動儲存' })],
  });
  expect(errors).toEqual([]);
});
