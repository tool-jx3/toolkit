/**
 * 劇本主持台：寫與存、卡片複製與送到 Discord、主持模式、小視窗、搜尋取代、流程圖、匯入（docx、PDF、備份）、
 * 匯出（備份、劇本文字、網頁）、劇本庫、手機寬度。Discord 用假的伺服器。
 */
import { expect, type Page, test } from '@playwright/test';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { columnPages, placedTextPdf } from '../helpers/pdfFixtures';
import { bytesOf, download, openTool, visualTests } from './docToolHelpers';

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
const dialog = (page: Page, name: string) => page.getByRole('dialog', { name });
const facts = (page: Page) => page.getByTestId('desk-facts');
const body = (page: Page) => page.getByRole('textbox', { name: '內文' });
const row = (page: Page, title: string) =>
  page.locator('[data-page-row]').filter({ hasText: title });
const current = (page: Page) => page.locator('[data-page-row] [aria-current="page"]');
const go = async (page: Page, title: string) => {
  await row(page, title).first().getByText(title, { exact: true }).click();
  await expect(current(page)).toContainText(title);
};
const saved = (page: Page) => page.waitForTimeout(900);

async function open(page: Page): Promise<string[]> {
  const errors = await openTool(page, 'scenario-desk');
  await expect(row(page, '山下的車站')).toBeVisible({ timeout: 20_000 });
  return errors;
}
async function fresh(page: Page) {
  await button(page, '劇本庫').click();
  await dialog(page, '劇本庫').getByRole('button', { name: '新的劇本', exact: true }).click();
  await expect(row(page, '第一頁')).toBeVisible();
  await expect(page.locator('[data-page-row]')).toHaveCount(1);
}
async function importFile(page: Page, name: string, bytes: Uint8Array) {
  await button(page, '匯入').click();
  await dialog(page, '匯入')
    .locator('input[type=file]')
    .setInputFiles({ name, mimeType: 'application/octet-stream', buffer: Buffer.from(bytes) });
}

test.use({ actionTimeout: 10_000, permissions: ['clipboard-read', 'clipboard-write'] });
const clip = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test('寫一頁、做成卡片、加頁與縮進；重新整理後都在', async ({ page }) => {
  const errors = await open(page);
  await fresh(page);
  await page.getByLabel('這一頁的標題').fill('霧中的碼頭');
  await body(page).click();
  await page.keyboard.type('霧從海上漫過來。');
  await button(page, '卡片').click();
  await page.getByRole('menuitem', { name: /^描寫/ }).click();
  await expect(facts(page)).toContainText('卡片送過 0／1');
  await page.keyboard.press('Control+Enter');
  await page.keyboard.type('等玩家反應。');

  await button(page, '加一頁').click();
  await page.getByLabel('這一頁的標題').fill('倉庫');
  await button(page, '「倉庫」的選單').click();
  await page.getByRole('menuitem', { name: '縮進一層' }).click();
  await expect(button(page, '收起「霧中的碼頭」底下的頁')).toBeVisible();
  await expect(page.getByRole('navigation', { name: '這一頁的位置' })).toContainText('霧中的碼頭');
  await saved(page);

  await page.reload();
  await expect(row(page, '倉庫')).toBeVisible();
  await expect(page.getByLabel('這一頁的標題')).toHaveValue('倉庫');
  await go(page, '霧中的碼頭');
  await expect(body(page)).toContainText('霧從海上漫過來。');
  await expect(body(page)).toContainText('等玩家反應。');
  await expect(body(page).locator('.sd-box')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('主持模式：不能改內文，按一下複製並打勾，進度跟著變；連結點一下就翻頁', async ({ page }) => {
  const errors = await open(page);
  await go(page, '山下的車站');
  await button(page, '主持模式').click();
  await expect(body(page)).toHaveAttribute('contenteditable', 'false');
  await button(page, '複製「月台」').click();
  await expect(page.getByText('已複製，到聊天欄貼上', { exact: true })).toBeVisible();
  expect(await clip(page)).toBe(
    '月台上只剩一盞燈還亮著。\n纜車停在軌道邊，門開著，車廂裡的座椅鋪著褪色（ㄊㄨㄟˋ ㄙㄜˋ）的紅色絨布。',
  );
  await expect(row(page, '山下的車站')).toContainText('1/3');
  await button(page, '「月台」改成還沒送').click();
  await expect(row(page, '山下的車站')).toContainText('0/3');
  await button(page, '「月台」標成送過了').click();
  await saved(page);
  await page.reload();
  await expect(row(page, '山下的車站')).toContainText('1/3');

  await go(page, '先讀這裡');
  await button(page, '主持模式').click();
  await body(page).getByText('山下的車站').click();
  await expect(page.getByRole('heading', { level: 2, name: '山下的車站' })).toBeVisible();
  await page.keyboard.press('Alt+ArrowDown');
  await expect(page.getByRole('heading', { level: 2, name: '車廂裡' })).toBeVisible();
  await button(page, '回到剛才的頁').click();
  await expect(page.getByRole('heading', { level: 2, name: '山下的車站' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Discord：設定 Webhook、測試、用說話者的名字送出；失敗時說原因；換一份劇本不會沿用', async ({
  page,
}) => {
  const got: Record<string, unknown>[] = [];
  let status = 204;
  await page.route('https://discord.com/api/webhooks/**', (r) => {
    if (r.request().method() === 'POST') got.push(r.request().postDataJSON());
    return r.fulfill({
      status: r.request().method() === 'POST' ? status : 200,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': 'content-type',
      },
    });
  });
  await open(page);
  await go(page, '山下的車站');
  await button(page, '劇本設定').click();
  const setup = dialog(page, '劇本設定');
  await setup.getByRole('tab', { name: '送出的地方' }).click();
  const main = setup.getByRole('region', { name: '主要' });
  await main.getByLabel('Discord Webhook 網址').fill('https://example.com/x');
  await expect(main.getByText('這不是 Discord 的 Webhook 網址。')).toBeVisible();
  await main.getByLabel('Discord Webhook 網址').fill('https://discord.com/api/webhooks/1/abc');
  await main.getByRole('button', { name: '測試' }).click();
  await expect(page.getByText(/^送出去了/)).toBeVisible();
  await page.keyboard.press('Escape');

  await button(page, '主持模式').click();
  /* 「情報」沒有設定，還是複製 */
  await expect(button(page, '複製「車掌的制服」')).toBeVisible();
  await expect(button(page, '把「車掌的制服」送到 Discord')).toHaveCount(0);
  await button(page, '把「招呼」送到 Discord').click();
  await expect(page.getByText('已送到 Discord', { exact: true })).toBeVisible();
  expect(got[1]).toEqual({
    content: '「末班車要開了。各位，請往裡面坐。」',
    username: '車掌・何敏',
    allowed_mentions: { parse: [] },
  });
  status = 404;
  await button(page, '把「月台」送到 Discord').click();
  await expect(page.getByText(/^這個 Webhook 已經失效/)).toBeVisible();
  await expect(row(page, '山下的車站')).toContainText('1/3');

  await fresh(page);
  await button(page, '主持模式').click();
  await button(page, '劇本設定').click();
  await setup.getByRole('tab', { name: '送出的地方' }).click();
  await expect(main.getByLabel('Discord Webhook 網址')).toHaveValue('');
  await main.getByRole('button', { name: '用上一份劇本的網址' }).click();
  await expect(main.getByLabel('Discord Webhook 網址')).toHaveValue(/webhooks\/1\/abc$/);
});

test('搜尋、取代與復原；寫法不一致', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('Control+f');
  const d = dialog(page, '搜尋');
  await d.getByLabel('找什麼').fill('車掌');
  await expect(d.getByText('找到 9 個')).toBeVisible();
  await d.getByLabel('換成').fill('站務員');
  await d.getByRole('button', { name: '全部取代' }).click();
  await expect(d.getByText('沒有找到')).toBeVisible();
  await expect(row(page, '和站務員說話')).toHaveCount(1);
  await d.getByRole('button', { name: '復原取代' }).click();
  await expect(d.getByText('找到 9 個')).toBeVisible();
  await d.getByRole('button', { name: /帽子/ }).click();
  await expect(d).toBeHidden();
  await expect(current(page)).toContainText('結局：抵達山頂');

  await button(page, '搜尋').click();
  await d.getByRole('tab', { name: '寫法不一致' }).click();
  await d.getByLabel('自己加的詞').fill('玩家 大家');
  await d.getByRole('button', { name: /都用「玩家」/ }).click();
  await expect(d.getByText(/^換掉了 1 個「大家」/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('流程圖：加格子、拉連線、寫字、復原、按兩下翻頁', async ({ page }) => {
  const errors = await open(page);
  await fresh(page);
  await button(page, '從頁面產生流程圖').click();
  const flow = page.getByRole('region', { name: '流程圖' });
  await expect(flow.locator('.node')).toHaveCount(1);
  await button(page, '加一格').click();
  await expect(flow.locator('.node')).toHaveCount(2);
  await flow.getByLabel('格子上的字').fill('海邊');
  await expect(flow.locator('.sd-flow')).toContainText('海邊');

  /* 從第一格右邊的圓點拉到第二格 */
  const [a, b] = [flow.locator('.node').nth(0), flow.locator('.node').nth(1)];
  await a.click();
  const dot = await flow.locator('[data-handle]').boundingBox();
  const to = await b.boundingBox();
  if (!dot || !to) throw new Error('找不到格子');
  await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(flow.locator('.edge')).toHaveCount(1);
  await page.locator('h1').click();
  await page.keyboard.press('Control+z');
  await expect(flow.locator('.edge')).toHaveCount(0);

  await button(page, '劇本庫').click();
  await dialog(page, '劇本庫')
    .getByRole('button', { name: /^末班纜車/ })
    .click();
  await flow.getByRole('button', { name: '停在半空', exact: true }).dblclick();
  await expect(current(page)).toContainText('停在半空');
  expect(errors).toEqual([]);
});

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const para = (text: string, style = '') =>
  `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}</w:pPr><w:r><w:t>${text}</w:t></w:r></w:p>`;
const docx = zipSync({
  'word/document.xml': strToU8(
    `<w:document ${W}><w:body>${para('第一幕', 'H1')}${para('雨下了一整天。')}${para('書庫', 'H2')}${para('書架倒了。')}</w:body></w:document>`,
  ),
  'word/styles.xml': strToU8(
    `<w:styles ${W}><w:style w:styleId="H1"><w:name w:val="heading 1"/></w:style><w:style w:styleId="H2"><w:name w:val="heading 2"/></w:style></w:styles>`,
  ),
});

test('匯入 Word 與 PDF：先看分頁，開新的或接在後面；讀不了的說明原因', async ({ page }) => {
  const errors = await open(page);
  await importFile(page, '霧港.docx', docx);
  const d = dialog(page, '匯入');
  await expect(d.getByText('會變成 2 頁')).toBeVisible();
  await d.getByRole('radio', { name: '不分頁' }).click();
  await expect(d.getByText('會變成 1 頁')).toBeVisible();
  await d.getByRole('radio', { name: '全部標題' }).click();
  await d.getByRole('button', { name: '開一份新的劇本' }).click();
  await expect(page.getByRole('heading', { level: 2, name: '霧港' })).toBeVisible();
  await expect(page.locator('[data-page-row]')).toHaveCount(2);
  await go(page, '書庫');
  await expect(body(page)).toContainText('書架倒了。');

  await importFile(page, '洋館.pdf', await placedTextPdf(columnPages(1)));
  await expect(d.getByText(/^會變成 \d+ 頁/)).toBeVisible({ timeout: 30_000 });
  await d.getByRole('button', { name: '接在目前這一頁後面' }).click();
  await expect(d).toBeHidden();
  expect(await page.locator('[data-page-row]').count()).toBeGreaterThan(2);

  await importFile(page, 'a.rtf', strToU8('{\\rtf1 hi}'));
  await expect(d.getByText(/讀不了 RTF/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('備份與還原：不含 Webhook；同一份另外存，不蓋掉', async ({ page }) => {
  const errors = await open(page);
  await button(page, '匯出').click();
  const d = await download(page, () => button(page, '存成備份檔').click());
  expect(d.suggestedFilename()).toMatch(/^末班纜車（範例）-\d{8}-\d{4}\.zip$/);
  const bytes = await bytesOf(d);
  const json = new TextDecoder().decode(unzipSync(bytes)['project.json']);
  expect(json).not.toContain('webhook');
  await page.keyboard.press('Escape');

  await importFile(page, '備份.zip', bytes);
  await dialog(page, '匯入').getByRole('button', { name: '放進劇本庫' }).click();
  await expect(
    page.getByRole('heading', { level: 2, name: '末班纜車（範例）（備份）' }),
  ).toBeVisible();
  await button(page, '劇本庫').click();
  await expect(
    dialog(page, '劇本庫').getByRole('button', { name: /^末班纜車（範例）/ }),
  ).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('匯出：CCFOLIA 劇本文字、網頁（給玩家的版本）、複製給劇本排版台', async ({
  page,
  context,
}) => {
  const errors = await open(page);
  await button(page, '匯出').click();
  const d = dialog(page, '匯出');
  await d.getByRole('checkbox', { name: '祕密' }).click();
  await expect(d.getByRole('button', { name: '下載房間 ZIP（12 則）' })).toBeVisible();
  const zip = unzipSync(
    await bytesOf(
      await download(page, () => d.getByRole('button', { name: /^下載房間 ZIP/ }).click()),
    ),
  );
  const room = JSON.parse(new TextDecoder().decode(zip['__data.json']));
  expect(room.entities.room).toEqual({});
  expect(Object.keys(room.entities.notes)).toHaveLength(12);

  await d.getByRole('switch', { name: '給玩家看的版本' }).click();
  const html = (
    await bytesOf(
      await download(page, () => d.getByRole('button', { name: '網頁', exact: true }).click()),
    )
  ).toString('utf8');
  expect(html).not.toContain('最後一班的車掌');
  const view = await context.newPage();
  await view.setContent(html);
  await view.locator('[data-copy]').first().click();
  await expect(view.locator('[data-copy]').first()).toHaveText('已複製');
  await view.close();

  await d.getByRole('button', { name: '複製給劇本排版台' }).click();
  await expect(page.getByText('已複製，到劇本排版台貼上', { exact: true })).toBeVisible();
  expect(await clip(page)).toContain(':::dialog[車掌・何敏]');
  expect(errors).toEqual([]);
});

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const tools = (page: Page) => page.getByRole('toolbar', { name: '內文的格式' });
const press = (page: Page, name: string) =>
  tools(page).getByRole('button', { name, exact: true }).click();
/** 貼上或拖進一張圖 */
const giveImage = (page: Page, type: 'paste' | 'drop', name: string) =>
  body(page).evaluate(
    (el, [kind, file, b64]) => {
      const data = new DataTransfer();
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      data.items.add(new File([bytes], file, { type: 'image/png' }));
      const r = el.getBoundingClientRect();
      const o = { bubbles: true, cancelable: true };
      const at = { clientX: r.left + 60, clientY: r.top + 30 };
      el.dispatchEvent(
        kind === 'paste'
          ? new ClipboardEvent('paste', { ...o, clipboardData: data })
          : new DragEvent('drop', { ...o, ...at, dataTransfer: data }),
      );
    },
    [type, name, PNG.toString('base64')] as const,
  );

test('樣式、注音、表格、圖片：重新整理後都在，備份帶著圖', async ({ page }) => {
  const errors = await open(page);
  await fresh(page);
  await body(page).click();
  await page.keyboard.type('褪色');
  await page.keyboard.press('Control+a');
  await press(page, '粗體');
  await press(page, '文字顏色');
  await page.getByRole('button', { name: '藍', exact: true }).click();
  await press(page, '注音');
  await page.getByLabel('讀音').fill('ㄊㄨㄟˋ ㄙㄜˋ');
  await page.keyboard.press('Enter');
  await expect(body(page).locator('strong')).toHaveText('褪色');
  await body(page).press('Control+End');
  await page.keyboard.press('Enter');
  await press(page, '放一個表格');
  await page.keyboard.type('名字');
  await expect(body(page).locator('th')).toHaveCount(3);
  await page.keyboard.press('Control+End');
  await page.keyboard.press('ArrowDown');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), press(page, '放圖片')]);
  await chooser.setFiles({ name: '月台.png', mimeType: 'image/png', buffer: PNG });
  await expect(body(page).locator('img[alt="月台"]')).toBeVisible();
  await saved(page);
  await page.reload();
  await expect(body(page).locator('[data-tint="blue"]')).toHaveText('褪色');
  await expect(body(page).locator('[data-rt="ㄊㄨㄟˋ ㄙㄜˋ"]')).toHaveText('褪色');
  await expect(body(page).locator('th').first()).toHaveText('名字');
  await expect(body(page).locator('img[alt="月台"]')).toBeVisible();
  await button(page, '匯出').click();
  const zip = unzipSync(
    await bytesOf(await download(page, () => button(page, '存成備份檔').click())),
  );
  expect(Object.keys(zip).filter((n) => n.startsWith('files/'))).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('其他樣式一個一個按過；每一頁各自復原', async ({ page }) => {
  const errors = await open(page);
  await fresh(page);
  await body(page).click();
  await page.keyboard.type('月台');
  await page.keyboard.press('Control+a');
  for (const [name, css] of [
    ['斜體', 'em'],
    ['底線', 'u'],
    ['刪除線', 's'],
    ['引用', 'blockquote'],
    ['項目清單', 'ul li'],
    ['編號清單', 'ol li'],
    ['置中', '[style*="center"]'],
    ['靠右', '[style*="right"]'],
  ] as const) {
    await press(page, name);
    await expect(body(page).locator(css), name).toHaveCount(1);
    await press(page, '復原內文');
    await expect(body(page).locator(css), name).toHaveCount(0);
  }
  await press(page, '螢光筆');
  await page.getByRole('button', { name: '黃', exact: true }).click();
  await expect(body(page).locator('[data-marker="yellow"]')).toHaveText('月台');
  await press(page, '清除格式');
  await expect(body(page).locator('[data-marker]')).toHaveCount(0);
  await tools(page).getByRole('combobox', { name: '段落的樣子' }).click();
  await page.getByRole('option', { name: '大標題' }).click();
  await expect(body(page).locator('h1')).toHaveText('月台');
  await page.keyboard.press('End');
  await press(page, '分隔線');
  await expect(body(page).locator('hr')).toHaveCount(1);

  await button(page, '加一頁').click();
  await body(page).click();
  await page.keyboard.type('第二頁的字');
  await page.keyboard.press('Control+z');
  await expect(body(page)).not.toContainText('第二頁的字');
  await go(page, '第一頁');
  await expect(body(page).locator('h1')).toHaveText('月台');
  await press(page, '復原內文');
  await expect(body(page).locator('hr')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('圖片：貼上、拖進來、改寬度', async ({ page }) => {
  const errors = await open(page);
  await fresh(page);
  await body(page).click();
  await giveImage(page, 'paste', '貼上的.png');
  await expect(body(page).locator('img[alt="貼上的"]')).toBeVisible();
  await giveImage(page, 'drop', '拖進來的.png');
  const img = body(page).locator('img[alt="拖進來的"]');
  await expect(img).toBeVisible();
  await img.click();
  const width = page.getByRole('slider', { name: '圖片的寬度' }).first();
  await width.press('ArrowRight');
  await expect(img).toHaveAttribute('style', /width: 65%/);
  expect(errors).toEqual([]);
});

test('框：五種都放得進去，收起來就看不到內文', async ({ page }) => {
  const errors = await open(page);
  for (const name of ['主持人專用', '檢定', '提示', '注意', '補充']) {
    await fresh(page);
    await body(page).click();
    await page.keyboard.type('只有自己知道');
    await press(page, '框');
    await page.getByRole('menuitem', { name: new RegExp(`^${name}`) }).click();
    await expect(body(page).locator('.sd-box')).toContainText('只有自己知道');
    await button(page, '主持模式').click();
    await expect(body(page).locator('.sd-box')).toContainText(name);
    await button(page, /^收起/).last().click();
    await expect(body(page).getByText('只有自己知道')).toBeHidden();
    await button(page, '主持模式').click();
  }
  expect(errors).toEqual([]);
});

test('頁面清單：拖曳搬動、複製、刪除再復原', async ({ page }) => {
  const errors = await open(page);
  const titles = () =>
    page.locator('[data-page-row] button[class*="flex-col"] > span:first-child').allTextContents();
  const before = await titles();
  const named = (t: string) =>
    page.locator('[data-page-row]').filter({ has: page.getByText(t, { exact: true }) });
  await named('停在半空').dragTo(named('山下的車站'), { targetPosition: { x: 80, y: 3 } });
  const moved = await titles();
  expect(moved.indexOf('停在半空')).toBe(before.indexOf('山下的車站'));
  await page.locator('h1').click();
  await page.keyboard.press('Control+z');
  expect(await titles()).toEqual(before);

  await button(page, '「山下的車站」的選單').click();
  await page.getByRole('menuitem', { name: '複製這一頁' }).click();
  await expect(row(page, '山下的車站（複本）')).toContainText('0/3');
  await button(page, '「車廂裡」的選單').click();
  await page.getByRole('menuitem', { name: '刪除這一頁和底下的' }).click();
  await expect(row(page, '檢查控制箱')).toHaveCount(0);
  await button(page, '復原').click();
  await expect(row(page, '檢查控制箱')).toHaveCount(1);
  await go(page, '檢查控制箱');
  await expect(body(page)).toContainText('CCB<=50');
  expect(errors).toEqual([]);
});

test('劇本庫：資料夾與搜尋；貼上文字先看分頁', async ({ page }) => {
  const errors = await open(page);
  for (const [i, title] of ['霧港', '雪山', '洋館', '溫泉', '車站'].entries()) {
    await button(page, '匯入').click();
    const d = dialog(page, '匯入');
    await d.getByLabel('或貼上文字').fill(`第一章 ${title}\n下雨。\n第二章 結尾\n天亮。`);
    await d.getByRole('button', { name: '看看怎麼分頁' }).click();
    await expect(d.getByText('會變成 2 頁')).toBeVisible();
    await d.getByRole('button', { name: '開一份新的劇本' }).click();
    await button(page, '劇本設定').click();
    const setup = dialog(page, '劇本設定');
    await setup.getByLabel('標題').fill(title);
    await setup.getByLabel('資料夾').fill(i % 2 ? '別人寫的' : '自己寫的');
    await page.keyboard.press('Escape');
    await expect(setup).toBeHidden();
  }
  await button(page, '劇本庫').click();
  const d = dialog(page, '劇本庫');
  await expect(d.getByRole('heading', { level: 3 })).toHaveText([
    '自己寫的',
    '別人寫的',
    '沒有資料夾',
  ]);
  await d.getByRole('searchbox', { name: '找劇本' }).fill('別人');
  await expect(d.getByRole('heading', { level: 3 })).toHaveText(['別人寫的']);
  await expect(d.getByRole('button', { name: /^雪山/ })).toBeVisible();
  await expect(d.getByRole('button', { name: /^霧港/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('列印：列印用的文件有內文、沒有複製鈕', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => {};
  });
  const errors = await open(page);
  await button(page, '匯出').click();
  await button(page, '列印或存成 PDF').click();
  const paper = page.frameLocator('iframe[data-paged-print]');
  await expect(paper.getByRole('heading', { name: '山下的車站' })).toBeAttached();
  await expect(paper.locator('ruby')).toHaveCount(1);
  await expect(paper.locator('button')).toHaveCount(0);
  const srcdoc = await page.locator('iframe[data-paged-print]').getAttribute('srcdoc');
  const sheet = await page.context().newPage();
  await sheet.setContent(srcdoc ?? '');
  const pdf = await sheet.pdf({ preferCSSPageSize: true, path: '/tmp/s/print.pdf' });
  expect(pdf.length).toBeGreaterThan(10_000);
  expect(errors).toEqual([]);
});

test('同一份在兩個分頁打開：先存的那個不會被蓋掉', async ({ page, context }) => {
  await open(page);
  await saved(page);
  const other = await context.newPage();
  await open(other);
  await other.getByLabel('這一頁的標題').fill('另一個分頁改的');
  await saved(other);
  await expect(page.getByText('這個工具在另一個分頁改過了')).toBeVisible();
  await page.getByRole('button', { name: '載入最新的內容' }).click();
  await expect(page.getByLabel('這一頁的標題')).toHaveValue('另一個分頁改的', {
    timeout: 15_000,
  });
});

test('流程圖：形狀、顏色、虛線、連線上的字、拖曳、縮放', async ({ page }) => {
  const errors = await open(page);
  const flow = page.getByRole('region', { name: '流程圖' });
  const node = flow.getByRole('button', { name: '停在半空', exact: true });
  await node.click();
  const shape = node.locator('path.node');
  const before = await shape.getAttribute('d');
  await flow.getByRole('combobox', { name: '形狀' }).click();
  await page.getByRole('option', { name: '方形' }).click();
  await expect(shape).not.toHaveAttribute('d', before ?? '');
  await flow.getByRole('combobox', { name: '格子的顏色' }).click();
  await page.getByRole('option', { name: '藍' }).click();
  await expect(node).toHaveAttribute('data-tint', 'blue');
  const dashed = await shape.getAttribute('stroke-dasharray');
  await flow.getByRole('switch', { name: '虛線' }).click();
  await expect.poll(() => shape.getAttribute('stroke-dasharray')).not.toBe(dashed);

  const x = async () => (await node.locator('text').first().getAttribute('x')) ?? '';
  const from = await x();
  const box = await node.locator('path.node').boundingBox();
  if (!box) throw new Error('找不到格子');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 30, { steps: 5 });
  await page.mouse.up();
  expect(Number(await x())).toBeGreaterThan(Number(from));

  await flow.locator('[data-edge]').first().focus();
  await flow.getByLabel('連線上的字').fill('檢定成功');
  await expect(flow.locator('.edge-label').filter({ hasText: '檢定成功' })).toHaveCount(1);

  const scale = () => flow.locator('svg.sd-flow > g').getAttribute('transform');
  const first = await scale();
  await flow.getByRole('button', { name: '放大' }).click();
  await expect.poll(scale).not.toBe(first);
  await saved(page);
  await page.reload();
  await expect(node).toHaveAttribute('data-tint', 'blue');
  await expect(flow.locator('.edge-label').filter({ hasText: '檢定成功' })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('主持模式的字級；複製時不要名字與注音', async ({ page }) => {
  const errors = await open(page);
  await button(page, '劇本設定').click();
  const setup = dialog(page, '劇本設定');
  await setup.getByRole('tab', { name: '送出的地方' }).click();
  const named = setup.getByRole('switch', { name: '前面加說話者的名字' });
  const was = await named.isChecked();
  await named.click();
  await setup.getByRole('switch', { name: '注音放在括號裡' }).click();
  await page.keyboard.press('Escape');
  await go(page, '山下的車站');
  await button(page, '主持模式').click();
  await button(page, '複製「月台」').click();
  await expect.poll(() => clip(page)).toContain('鋪著褪色的紅色絨布');
  await button(page, '複製「招呼」').click();
  await expect.poll(async () => (await clip(page)).includes('車掌・何敏')).toBe(!was);
  const size = () => body(page).evaluate((el) => getComputedStyle(el).fontSize);
  await page.getByRole('combobox', { name: '字級' }).click();
  await page.getByRole('option', { name: '字級 24' }).click();
  await expect.poll(size).toBe('24px');
  expect(errors).toEqual([]);
});

test('立繪與圖片跟著走：劇本文字的房間 ZIP、備份全部再放回空的瀏覽器', async ({
  page,
  browser,
}) => {
  const errors = await open(page);
  await button(page, '劇本設定').click();
  const setup = dialog(page, '劇本設定');
  await setup.getByRole('tab', { name: '說話者' }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    setup.getByRole('button', { name: '放「車掌・何敏」的立繪' }).click(),
  ]);
  await chooser.setFiles({ name: '何敏.png', mimeType: 'image/png', buffer: PNG });
  await expect(setup.getByRole('button', { name: /^換掉「車掌・何敏」/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await saved(page);
  await button(page, '匯出').click();
  const room = unzipSync(
    await bytesOf(await download(page, () => button(page, /^下載房間 ZIP/).click())),
  );
  const data = JSON.parse(new TextDecoder().decode(room['__data.json']));
  const icons = Object.values<{ iconUrl?: string | null }>(data.entities.notes)
    .map((n) => n.iconUrl)
    .filter((u): u is string => !!u);
  expect(icons.length).toBeGreaterThan(0);
  for (const u of icons) expect(Object.keys(room)).toContain(u);
  await page.keyboard.press('Escape');

  await fresh(page);
  await saved(page);
  await button(page, '劇本庫').click();
  const all = await bytesOf(
    await download(page, () =>
      dialog(page, '劇本庫').getByRole('button', { name: '備份全部' }).click(),
    ),
  );
  const clean = await browser.newContext();
  const other = await clean.newPage();
  await open(other);
  await importFile(other, '全部.zip', all);
  await dialog(other, '匯入').getByRole('button', { name: '放進劇本庫' }).click();
  await button(other, '劇本庫').click();
  const list = dialog(other, '劇本庫');
  await expect(list.getByRole('button', { name: /^末班纜車/ })).toHaveCount(2);
  await expect(list.getByRole('button', { name: /^新的劇本/ })).not.toHaveCount(0);
  await clean.close();
  expect(errors).toEqual([]);
});

test('匯入 Big5 的文字檔', async ({ page }) => {
  const errors = await open(page);
  await importFile(
    page,
    '霧港.txt',
    Buffer.from('ssSkQLO5oUC9WMBZCrBfw/qkRqFDCrLEpEezuaFArdyudwqq+cLqtduhQw==', 'base64'),
  );
  const d = dialog(page, '匯入');
  await expect(d.getByText('會變成 2 頁')).toBeVisible();
  await d.getByRole('button', { name: '開一份新的劇本' }).click();
  await expect(body(page)).toContainText('起霧了。');
  expect(errors).toEqual([]);
});

test('存不進瀏覽器時提醒，還能下載備份', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.getByLabel('這一頁的標題').fill('存不進去的標題');
  await expect(page.getByText(/寫的東西存不進這個瀏覽器/)).toBeVisible();
  const zip = unzipSync(
    await bytesOf(await download(page, () => button(page, '下載備份').first().click())),
  );
  expect(new TextDecoder().decode(zip['project.json'])).toContain('存不進去的標題');
});

test('劇本庫：複製、垃圾桶、還原、過去的版本', async ({ page }) => {
  const errors = await open(page);
  await fresh(page);
  await button(page, '劇本設定').click();
  await dialog(page, '劇本設定').getByLabel('標題').fill('霧港');
  await page.keyboard.press('Escape');
  await saved(page);
  await page.reload();
  await expect(page.getByRole('heading', { level: 2, name: '霧港' })).toBeVisible();
  await button(page, '劇本庫').click();
  const d = dialog(page, '劇本庫');
  await d.getByRole('button', { name: '複製「霧港」' }).click();
  await expect(d.getByRole('button', { name: /^霧港（複本）/ })).toBeVisible();
  await d.getByRole('button', { name: '把「霧港」丟進垃圾桶' }).click();
  await expect(d.getByRole('button', { name: '垃圾桶', exact: true })).toBeVisible();
  await expect(facts(page)).toBeAttached();
  await d.getByRole('button', { name: '垃圾桶', exact: true }).click();
  await d.getByRole('button', { name: '還原「霧港」' }).click();
  await expect(d.getByRole('button', { name: '垃圾桶', exact: true })).toHaveCount(0);
  await d.getByRole('button', { name: '「霧港」過去的版本' }).click();
  await d.getByRole('button', { name: '另開一份' }).first().click();
  await expect(page.getByRole('heading', { level: 2, name: /^霧港（\d{4}/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('小視窗：只有這一頁的卡片，換頁、複製都和主畫面同步', async ({ page, context }) => {
  await page.addInitScript(() => {
    /* 測一般瀏覽器都有的小視窗 */
    Object.defineProperty(window, 'documentPictureInPicture', { value: undefined });
  });
  await open(page);
  await go(page, '山下的車站');
  const [mini] = await Promise.all([context.waitForEvent('page'), button(page, '小視窗').click()]);
  await expect(mini.getByRole('heading', { name: '山下的車站' })).toBeVisible();
  await expect(mini.getByRole('listitem')).toHaveCount(3);
  await mini.getByRole('button', { name: '複製「招呼」' }).click();
  await expect(mini.getByText('已複製，到聊天欄貼上', { exact: true })).toBeVisible();
  await expect(row(page, '山下的車站')).toContainText('1/3');
  await mini.getByRole('button', { name: '下一頁' }).click();
  await expect(current(page)).toContainText('車廂裡');
  await button(page, '小視窗').click();
  await expect.poll(() => mini.isClosed()).toBe(true);
});

test('手機：選頁、主持、複製', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openTool(page, 'scenario-desk');
  await button(page, /^頁面（9）/).click();
  await row(page, '山下的車站').getByText('山下的車站').click();
  await expect(button(page, /^頁面（9）：山下的車站/)).toBeVisible();
  await button(page, '主持模式').click();
  await button(page, '複製「月台」').click();
  await expect(facts(page)).toContainText('卡片送過 1／14');
});

visualTests('scenario-desk', async (page) => {
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00Z'));
  if ((page.viewportSize()?.width ?? 0) < 1024) {
    await button(page, /^頁面（9）/).click();
    await row(page, '山下的車站').getByText('山下的車站').click();
  } else {
    await expect(row(page, '山下的車站')).toBeVisible();
    await go(page, '山下的車站');
  }
  await button(page, '主持模式').click();
  await button(page, '「月台」標成送過了').click();
  await expect(page.locator('.sd-doc')).toContainText('全員上車後');
});
